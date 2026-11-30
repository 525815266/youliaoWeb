const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");

const { createSessionHub } = require("../lib/session-hub");
const { createFocusWatermarkStore, mergeWatermarkRecord } = require("../lib/focus-watermarks");
const knowledgeMatcher = require("../lib/knowledge-matcher");
const campaignManager = require("../lib/campaign-manager");
const focusNavigator = require("../public/js/focus-navigator");
const aiCopilot = require("../public/js/ai-copilot");
const orderAnomaly = require("../public/js/order-anomaly");
const orderMatcher = require("../public/js/order-matcher");
const workbenchUx = require("../public/js/workbench-ux");
const { createOperatorBridge, extractAuthConfigFromInput } = require("../lib/operator-bridge");

const ROOT = path.join(__dirname, "..");

test("session-hub manages multi-device leases, serialization lock, and SSE delivery", async () => {
  let clock = 1000;
  const hub = createSessionHub({ leaseTtlMs: 5000, now: () => clock });
  const key = "http://127.0.0.1:18080/api::2";

  const leaseA = hub.touchLease(key, { clientId: "win-1", deviceLabel: "Windows 桌面端", accountId: "2" });
  const leaseB = hub.touchLease(key, { clientId: "web-2", deviceLabel: "Chrome 浏览器", accountId: "2" });
  assert.equal(leaseA.activeClients, 1);
  assert.equal(leaseB.activeClients, 2);
  assert.deepEqual(hub.listDevices(key).map((d) => d.clientId), ["win-1", "web-2"]);

  // Single-client offline leaves other client online
  const removeA = hub.removeLease(key, "win-1");
  assert.equal(removeA.removed, true);
  assert.equal(removeA.remainingClients, 1);
  assert.equal(hub.getClientCount(key), 1);

  // Lease TTL expiry
  clock += 6000;
  assert.equal(hub.getClientCount(key), 0);

  // Serialized registration deduplication
  let regCalls = 0;
  await Promise.all([
    hub.runLockedRegistration(key, async () => {
      regCalls += 1;
      await new Promise((r) => setTimeout(r, 15));
    }),
    hub.runLockedRegistration(key, async () => {
      regCalls += 1;
    })
  ]);
  assert.equal(regCalls, 1);

  // SSE event stream + broadcast
  const writes = [];
  let closeCb = null;
  const mockReq = { on: (ev, cb) => { if (ev === "close") closeCb = cb; } };
  const mockRes = {
    writableEnded: false,
    destroyed: false,
    writeHead() {},
    write(chunk) { writes.push(chunk); },
    end() { this.writableEnded = true; }
  };
  hub.attachSse(key, mockReq, mockRes, { clientId: "web-sse", deviceLabel: "Edge" });
  const delivered = hub.broadcast(key, "hub_notice", { name: "msgNotice" });
  assert.equal(delivered, 1);
  assert.ok(writes.some((w) => w.includes("event: connected")));
  assert.ok(writes.some((w) => w.includes("event: hub_notice") && w.includes("msgNotice")));
  if (closeCb) closeCb();
  hub.closeAll();
});

test("knowledge-engine filters junk, prevents self-matching, rejects platform mismatch, and cleans learned skills", () => {
  assert.equal(knowledgeMatcher.isJunkKeyword("10:30pm"), true);
  assert.equal(knowledgeMatcher.isJunkKeyword("250412-1234567890123"), true);
  assert.equal(knowledgeMatcher.isJunkKeyword("https://item.taobao.com/item.htm?id=123"), true);
  assert.equal(knowledgeMatcher.isJunkKeyword("你好"), true);
  assert.equal(knowledgeMatcher.isJunkKeyword("jd"), false);
  assert.equal(knowledgeMatcher.isJunkKeyword("达人保底"), false);

  const skills = [
    {
      id: "tb-missing",
      title: "淘宝订单无回馈排查",
      platformKey: "taobao",
      intentKey: "order_missing",
      keywords: ["淘宝查不到", "没同步"],
      replySteps: [{ type: "text", content: "淘宝订单请在下单后等待1-3分钟同步。" }],
      priority: 100
    },
    {
      id: "jd-super-red",
      title: "jd超红红包规则",
      platformKey: "taobao", // mislabeled as taobao!
      source: "learned",
      keywords: ["超红", "京东超红", "10:30pm", "https://u.jd.com/abc", "250412-123456"],
      replySteps: [{ type: "text", content: "京东使用超级红包后返利会扣除对应金额。" }],
      manualOverrides: [
        { prompt: "为什么我京东用超红返利变少了", reply: "使用京东超红下单时会按实付结算哦。", approved: true }
      ],
      priority: 50
    },
    {
      id: "noisy-learned",
      title: "自动收集噪声",
      source: "learned",
      keywords: ["12345678901", "https://foo.com/bar"],
      samples: [],
      priority: 20
    }
  ];

  // Hard platform mismatch: JD message MUST NOT match taobao-only skill
  const jdMatches = knowledgeMatcher.matchKnowledgeEntries(skills, {
    messageText: "我刚在京东下了单怎么查不到",
    platformKey: "jd",
    intentKey: "order_missing"
  });
  assert.equal(jdMatches.some((m) => m.entry.id === "tb-missing"), false);

  // Similarity-gated manualOverride check: unrelated text doesn't falsely gain boost
  const scoredLow = knowledgeMatcher.scoreKnowledgeEntry(skills[1], {
    messageText: "请问支付宝怎么绑定",
    platformKey: "jd"
  });
  assert.equal(scoredLow.matchedOverride, null);

  // Cleanup fixes mislabeled jd platform, removes URLs/timestamps, and disables empty noisy learned item
  const { skills: cleaned, report } = knowledgeMatcher.cleanupSkillsCollection(skills);
  assert.equal(cleaned[1].platformKey, "jd");
  assert.deepEqual(cleaned[1].keywords, ["超红", "京东超红"]);
  assert.equal(cleaned[2].enabled, false);
  assert.equal(report.fixedPlatformCount, 1);
  assert.equal(report.disabledNoisyCount, 1);
});

test("campaign-manager disables global master switch by default and eliminates cross-product false correlation", () => {
  const defaults = campaignManager.defaultCampaignSettings();
  assert.equal(defaults.globalEnabled, false);
  assert.equal(defaults.enabled, false);
  assert.equal(defaults.autoSend, false);

  const forcedChildOn = campaignManager.normalizeCampaignSettings({ globalEnabled: false, enabled: true, autoSend: true });
  assert.equal(forcedChildOn.globalEnabled, false);
  assert.equal(forcedChildOn.enabled, false);
  assert.equal(forcedChildOn.autoSend, false);

  // Cross-product bug regression: ¥8.99 bath mat order MUST NOT inherit ¥699 shoes deposit notice
  const messages = [
    {
      source: "1",
      createDate: "2026-10-20T10:00:00Z",
      content: "百丽切尔西短靴 付: 100 若 699 成交 反: 38.5 单号 998877665544"
    },
    {
      source: "0",
      createDate: "2026-10-21T14:00:00Z",
      content: "为什么这个订单返利只有0.1%"
    }
  ];
  const bathMatOrder = {
    orderNo: "112233445566",
    title: "宜家居家吸水防滑浴室地垫",
    payment: 8.99,
    reUserBal: 0.01,
    createTime: "2026-10-21T13:55:00Z"
  };
  const unmatchedEvidence = campaignManager.correlateCampaignEvidence(messages, bathMatOrder);
  assert.equal(unmatchedEvidence.matchedBy, "none");
  assert.equal(unmatchedEvidence.expectedAmount, 0);

  // Matching order (title overlap >= 2 or exact orderNo) succeeds
  const shoesOrder = {
    orderNo: "998877665544",
    title: "百丽专柜同款切尔西真皮短靴",
    payment: 699,
    reUserBal: 0.7,
    createTime: "2026-10-20T10:05:00Z"
  };
  const shoesEvidence = campaignManager.correlateCampaignEvidence(messages, shoesOrder);
  assert.equal(shoesEvidence.matchedBy, "orderNo");
  assert.equal(shoesEvidence.noticeRebate, 38.5);
  assert.equal(shoesEvidence.expectedAmount, 699);

  const expectedMsg = [
    ...messages,
    { source: "1", createDate: "2026-10-20T09:58:00Z", content: "百丽切尔西短靴 原: 699 反: 38.5 单号 998877665544" }
  ];
  const shoesWithQuery = campaignManager.correlateCampaignEvidence(expectedMsg, shoesOrder);
  assert.equal(shoesWithQuery.expectedRebate, 38.5);

  const sendPayload = campaignManager.resolveCampaignSendPayload(
    { orderNo: "998877665544", customerMessage: "默认模板" },
    { customMessage: "自定义发送文本", includeGuideImage: false }
  );
  assert.deepEqual(sendPayload, { texts: ["自定义发送文本"], includeGuideImage: false });
});

test("focus-navigator remembers focus messages past red-point clearing and cycles newest-first", () => {
  const nav = focusNavigator.createFocusNavigator();
  const contactId = "c-100";
  const messages = [
    { id: "m1", direction: "incoming", content: "系统提示：订单绑定失败，无法识别单号", isRedPoint: true },
    { id: "m2", direction: "incoming", content: "普通聊天内容", isRedPoint: false },
    { id: "m3", direction: "incoming", content: "客服一直没回应 怎么还没到账？", isRedPoint: true }
  ];

  nav.rememberFocusMessages(contactId, messages, (m) => m.id);
  assert.equal(nav.isRemembered(contactId, "m1"), true);
  assert.equal(nav.isRemembered(contactId, "m3"), true);

  // Even after ConsumeMessage clears isRedPoint on reloaded server payload, remembered keys preserve focus
  const reloaded = [
    { id: "m1", direction: "incoming", content: "系统提示：订单绑定失败，无法识别单号", isRedPoint: false },
    { id: "m2", direction: "incoming", content: "普通聊天内容", isRedPoint: false },
    { id: "m3", direction: "incoming", content: "客服一直没回应 怎么还没到账？", isRedPoint: false }
  ];
  nav.rememberFocusMessages(contactId, reloaded, (m) => m.id);
  const newestFirstKeys = nav.collectFocusKeysFromMessages(contactId, reloaded, (m) => m.id);
  assert.deepEqual(newestFirstKeys, ["m3", "m1"]);

  // Cycling: first -> index 0 (newest), next -> index 1 (older), next wraps -> index 0, prev -> index 1
  assert.equal(nav.resolveTargetIndex(contactId, 2, "next"), 0);
  assert.equal(nav.resolveTargetIndex(contactId, 2, "next"), 1);
  assert.equal(nav.resolveTargetIndex(contactId, 2, "next"), 0);
  assert.equal(nav.resolveTargetIndex(contactId, 2, "prev"), 1);
});

test("focus-navigator tracks watermarks, distinguishes human vs robot replies, and avoids repeat traversal", () => {
  const nav = focusNavigator.createFocusNavigator();
  const contactId = "c-202";

  // 1. Human outgoing reply marks earlier focus messages handled; robot reply does NOT.
  const msgs = [
    { id: "m1", direction: "incoming", content: "无法识别单号", isRedPoint: true, sortTime: 1000 },
    { id: "m2", direction: "outgoing", isRobot: true, msgSource: "1", content: "机器人自动回复", sortTime: 2000 },
    { id: "m3", direction: "incoming", content: "还是查不到", isRedPoint: true, sortTime: 3000 },
    { id: "m4", direction: "outgoing", isRobot: false, msgSource: "2", content: "人工已核实处理", sortTime: 4000 },
    { id: "m5", direction: "incoming", content: "又绑定失败了", isRedPoint: true, sortTime: 5000 },
    { id: "m6", direction: "outgoing", isRobot: true, msgSource: "1", content: "机器人兜底", sortTime: 6000 },
    { id: "m7", direction: "incoming", content: "一直没回应 怎么还没到账？", isRedPoint: true, sortTime: 7000 }
  ];
  nav.rememberFocusMessages(contactId, msgs, (m) => m.id);
  assert.equal(msgs[0].isFocusHandled, true);
  assert.equal(msgs[2].isFocusHandled, true);
  assert.equal(msgs[4].isFocusHandled, false);
  assert.equal(msgs[6].isFocusHandled, false);
  assert.deepEqual(nav.collectFocusKeysFromMessages(contactId, msgs, (m) => m.id, { onlyPending: true }), ["m7", "m5"]);

  // 2. Subset commit (visited only m7, leaving m5 unseen) records seenKeys without promoting handledBeforeTime past m5.
  nav.markVisitSeen(contactId, "m7");
  const partialCommit = nav.buildCommitWatermark(contactId, msgs, (m) => m.id, { acknowledgeAll: false, now: 8000 });
  assert.equal(partialCommit.changed, true);
  assert.equal(partialCommit.watermark.handledBeforeTime, 0);
  assert.deepEqual(partialCommit.watermark.seenKeys, ["m7"]);

  nav.rememberFocusMessages(contactId, msgs, (m) => m.id);
  assert.equal(msgs[6].isFocusHandled, true);
  assert.equal(msgs[4].isFocusHandled, false);

  // 3. Covering the remaining pending item promotes handledBeforeTime cleanly.
  const fullCommit = nav.buildCommitWatermark(contactId, msgs, (m) => m.id, {
    extraSeenKeys: ["m5"],
    now: 9000
  });
  nav.clearVisitSeen(contactId);
  assert.equal(fullCommit.changed, true);
  assert.equal(fullCommit.watermark.handledBeforeTime, 7000);

  // 4. Same-second timestamp safety: a new incoming message at exact sortTime === handledBeforeTime remains unhandled!
  const withNewSameSecond = [
    ...msgs,
    { id: "m8", direction: "incoming", content: "提现失败 刚又发了一条", isRedPoint: true, sortTime: 7000 }
  ];
  nav.rememberFocusMessages(contactId, withNewSameSecond, (m) => m.id);
  assert.equal(withNewSameSecond[6].isFocusHandled, true);
  assert.equal(withNewSameSecond[7].isFocusHandled, false);

  // 5. DOM scoping: default "pending" skips handled nodes; "all" allows explicit history review.
  const makeNode = (msg) => {
    const attrs = {
      "data-focus-msg": "true",
      "data-msg-key": msg.id,
      "data-focus-handled": msg.isFocusHandled ? "true" : "false",
      "data-focus-reason": msg.focusReason || "重点消息"
    };
    const classes = new Set();
    return {
      getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
      classList: {
        add: (...names) => names.forEach((n) => classes.add(n)),
        remove: (...names) => names.forEach((n) => classes.delete(n)),
        has: (n) => classes.has(n)
      }
    };
  };
  const domNodes = withNewSameSecond.filter((m) => m.isFocusMessage).map(makeNode);
  const mockListEl = { querySelectorAll: () => domNodes };

  const summary = nav.getSummary(contactId, mockListEl);
  assert.equal(summary.pendingTotal, 1);
  assert.equal(summary.handledTotal, 4);
  assert.equal(summary.allTotal, 5);

  const pendingJump = nav.cycleDomFocus(contactId, mockListEl, "next");
  assert.equal(pendingJump.jumped, true);
  assert.equal(pendingJump.msgKey, "m8");
  assert.deepEqual(nav.getVisitSeenKeys(contactId), ["m8"]);

  const historyJump = nav.cycleDomFocus(contactId, mockListEl, "next", { scope: "all" });
  assert.equal(historyJump.jumped, true);
  assert.equal(historyJump.total, 5);
  assert.equal(historyJump.msgKey, "m8");

  // 6. Non-wrapping traversal stops with exhausted=true instead of looping forever on last conversation
  const cidTwo = "c-nonwrap-2";
  const twoPendingNodes = [
    makeNode({ id: "p1", isFocusMessage: true, isFocusHandled: false, focusReason: "重点消息" }),
    makeNode({ id: "p2", isFocusMessage: true, isFocusHandled: false, focusReason: "重点消息" })
  ];
  const twoListEl = { querySelectorAll: () => twoPendingNodes };

  const step1 = nav.cycleDomFocus(cidTwo, twoListEl, "next", { scope: "pending", wrap: false });
  assert.equal(step1.jumped, true);
  assert.equal(step1.exhausted, false);
  assert.equal(step1.index, 0);
  assert.equal(step1.msgKey, "p2");

  const step2 = nav.cycleDomFocus(cidTwo, twoListEl, "next", { scope: "pending", wrap: false });
  assert.equal(step2.jumped, true);
  assert.equal(step2.exhausted, false);
  assert.equal(step2.index, 1);
  assert.equal(step2.msgKey, "p1");

  const step3 = nav.cycleDomFocus(cidTwo, twoListEl, "next", { scope: "pending", wrap: false });
  assert.equal(step3.jumped, false);
  assert.equal(step3.exhausted, true);
  assert.equal(step3.index, 1);
  assert.equal(step3.total, 2);

  // Explicit default wrap=true still cycles back to index 0 when requested (e.g. pill step button)
  const wrapped = nav.cycleDomFocus(cidTwo, twoListEl, "next", { scope: "pending" });
  assert.equal(wrapped.jumped, true);
  assert.equal(wrapped.exhausted, false);
  assert.equal(wrapped.index, 0);
  assert.equal(wrapped.msgKey, "p2");

  // Single pending item immediately reports exhausted on second non-wrapping step
  const cidOne = "c-nonwrap-1";
  const oneListEl = { querySelectorAll: () => [twoPendingNodes[0]] };
  const single1 = nav.cycleDomFocus(cidOne, oneListEl, "next", { scope: "pending", wrap: false });
  assert.equal(single1.jumped, true);
  assert.equal(single1.exhausted, false);
  assert.equal(single1.total, 1);
  const single2 = nav.cycleDomFocus(cidOne, oneListEl, "next", { scope: "pending", wrap: false });
  assert.equal(single2.jumped, false);
  assert.equal(single2.exhausted, true);
  assert.equal(single2.index, 0);
});

test("focus-watermarks persists monotonically, enforces LRU cap & TTL expiry, and deduplicates seenKeys", () => {
  let clock = 100_000;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "youchat-wm-"));
  const filePath = path.join(tmpDir, "focus-watermarks.json");
  try {
    // Direct mergeWatermarkRecord CRDT properties
    const first = mergeWatermarkRecord(null, { handledBeforeTime: 5000, seenKeys: ["k1", "k2", "k1"] }, { now: () => clock });
    assert.equal(first.changed, true);
    assert.deepEqual(first.watermark, { handledBeforeTime: 5000, seenKeys: ["k1", "k2"], updatedAt: 100_000 });

    // Older / redundant update must not regress or mark changed
    const redundant = mergeWatermarkRecord(first.watermark, { handledBeforeTime: 4000, seenKeys: ["k2"] }, { now: () => clock + 50 });
    assert.equal(redundant.changed, false);
    assert.equal(redundant.watermark.handledBeforeTime, 5000);
    assert.deepEqual(redundant.watermark.seenKeys, ["k1", "k2"]);

    // Disk store persistence, reload, LRU eviction, and TTL pruning
    const store = createFocusWatermarkStore({
      filePath,
      maxContactsPerAccount: 2,
      maxSeenKeys: 3,
      ttlMs: 10_000,
      now: () => clock
    });

    const a1 = store.ackContact("2", "c1", { handledBeforeTime: 1000, seenKeys: ["a", "b", "c", "d"] });
    assert.equal(a1.changed, true);
    assert.deepEqual(a1.watermark.seenKeys, ["a", "b", "c"]);

    // Duplicate ack returns changed: false
    const a1Dup = store.ackContact("2", "c1", { handledBeforeTime: 900, seenKeys: ["b"] });
    assert.equal(a1Dup.changed, false);

    clock += 100;
    store.ackContact("2", "c2", { handledBeforeTime: 2000, seenKeys: ["e"] });
    clock += 100;
    store.ackContact("2", "c3", { handledBeforeTime: 3000, seenKeys: ["f"] });

    // Reload from disk in a fresh store instance -> oldest c1 evicted due to LRU cap = 2
    const reloaded = createFocusWatermarkStore({
      filePath,
      maxContactsPerAccount: 2,
      maxSeenKeys: 3,
      ttlMs: 10_000,
      now: () => clock
    });
    const accState = reloaded.getAccountState("2");
    assert.deepEqual(Object.keys(accState.contacts).sort(), ["c2", "c3"]);
    assert.equal(accState.contacts.c3.handledBeforeTime, 3000);

    // Advance past TTL -> expired contacts pruned
    clock += 20_000;
    const expiredState = reloaded.getAccountState("2");
    assert.deepEqual(expiredState.contacts, {});
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("ai-copilot builds complete structured context and returns full AI options without FAQ displacement", () => {
  const ctx = aiCopilot.buildRichContext({
    contact: { userNick: "小美" },
    contactInfo: { vipName: "黄金会员", balance: "12.50" },
    messages: [
      { direction: "incoming", content: "刚买的鞋子为什么返利少这么多" },
      { source: 1, content: "亲，系统正在帮您查看订单详情。" },
      { direction: "incoming", content: "我是从李佳琦直播间点进去的" }
    ],
    orders: [{ orderNo: "ORD9988", title: "短靴", payment: 699, reUserBal: 0.7, commissionRate: 0.1, statusStr: "已付款" }],
    matchedKnowledge: [{ confidence: 0.86, entry: { id: "k1", title: "达人0.1%保底", replySteps: [{ type: "text", content: "直播间链接触发达人保底。" }] } }],
    faqs: [{ title: "绑定教程", content: "点设置绑定支付宝。" }]
  });
  assert.ok(ctx.includes("[机器人自动回复] 亲，系统正在帮您查看订单详情。"));
  assert.ok(ctx.includes("ORD9988"));
  assert.ok(ctx.includes("达人0.1%保底"));

  const longReply = "非常理解您的心情，刚帮您核实到这笔订单在下单前点过达人直播间链接，系统按平台 0.1% 保底佣金结算；下次可以先领券加入购物车，再直接从购物车结算就不会走达人渠道了。";
  const parsed = aiCopilot.parseCopilotResponse({
    choices: [{
      message: {
        content: JSON.stringify({
          intent: "达人保底解释",
          needReply: true,
          replies: [
            { style: "安抚解释", text: longReply },
            { style: "下次避坑", text: "亲，下次领券后先加购物车，退出直播间再下单即可正常拿高佣。" }
          ]
        })
      }
    }]
  }, [{ confidence: 0.86, entry: { id: "k1", title: "达人0.1%保底", replySteps: [{ type: "text", content: "标准保底说明。" }] } }]);

  assert.equal(parsed.intent, "达人保底解释");
  assert.equal(parsed.needReply, true);
  assert.equal(parsed.options[0].content, longReply);
  assert.equal(parsed.options[0].type, "ai");
  assert.equal(parsed.options.length, 3); // 2 AI options + 1 knowledge option, zero unranked FAQ displacement

  // Handles alternative model JSON keys (`suggestions` + `tone`) and never leaks raw JSON text
  const altParsed = aiCopilot.parseCopilotResponse({
    choices: [{
      message: {
        content: JSON.stringify({
          intent: "返现进度核对",
          suggestions: [
            { tone: "亲切", text: "亲，您的订单预计收货后自动结算返现。" },
            { tone: "简短", text: "请把商品链接发我核对一下。" }
          ]
        })
      }
    }]
  });
  assert.equal(altParsed.intent, "返现进度核对");
  assert.equal(altParsed.options.length, 2);
  assert.equal(altParsed.options[0].style, "亲切");

  const unknownJson = aiCopilot.parseCopilotResponse({
    choices: [{ message: { content: '{"intent":"未知","foo":123}' } }]
  });
  assert.equal(unknownJson.options.length, 0);

  // Handles array content blocks and learnedPatterns + onlineServiceUrl prompt parity
  const arrayCtx = aiCopilot.buildRichContext({
    messages: [{ direction: "incoming", content: "订单为什么没返现" }],
    learnedPatterns: "- 核对订单: 请发我订单号核实哦"
  });
  assert.ok(arrayCtx.includes("【已学习的人工回复参考】"));
  assert.ok(arrayCtx.includes("请发我订单号核实哦"));

  const sysPrompt = aiCopilot.buildSystemPrompt(null, { onlineServiceUrl: "https://example.com/kf" });
  assert.ok(sysPrompt.includes("https://example.com/kf"));

  const arrayBlockParsed = aiCopilot.parseCopilotResponse({
    choices: [{
      message: {
        content: [
          { type: "text", text: '{"intent":"查返现","needReply":true,"replies":[{"style":"直达","text":"发我订单号为您查一下"}]}' }
        ]
      }
    }]
  });
  assert.equal(arrayBlockParsed.intent, "查返现");
  assert.equal(arrayBlockParsed.options[0].content, "发我订单号为您查一下");
});

test("server and browser getMessage & AI error formatting never return [object Object]", () => {
  const serverSource = fs.readFileSync(path.join(ROOT, "server.js"), "utf8");
  const appSource = fs.readFileSync(path.join(ROOT, "public/app.js"), "utf8");
  const trainingSource = fs.readFileSync(path.join(ROOT, "public/skill-training.js"), "utf8");

  const serverCtx = vm.createContext({});
  const sStart = serverSource.indexOf("function getMessage(");
  const sEnd = serverSource.indexOf("\nfunction parseRequestPayload(", sStart);
  assert.ok(sStart >= 0 && sEnd > sStart);
  vm.runInContext(serverSource.slice(sStart, sEnd), serverCtx);

  const fbCtx = vm.createContext({
    URL,
    isCodeBuddyTarget: (url) => /codebuddy|copilot\.tencent\.com/i.test(String(url || "")),
    safeUrlHost: (url) => { try { return new URL(String(url || "")).host.toLowerCase(); } catch { return ""; } },
    getProviderPresetById: () => ({ modelOptions: ["gpt-6-luna", "gpt-5.6-luna", "gpt-6-sol", "gpt-5.4-mini"] }),
    findProviderByBaseUrl: () => null
  });
  const fbStart = serverSource.indexOf("const SUB2_FALLBACK_CHAT_MODELS =");
  const fbEnd = serverSource.indexOf("\nfunction handleAiProvidersConfig(", fbStart);
  assert.ok(fbStart >= 0 && fbEnd > fbStart);
  vm.runInContext(serverSource.slice(fbStart, fbEnd), fbCtx);

  const browserCtx = vm.createContext({});
  const bStart = appSource.indexOf("function getMessage(");
  const bEnd = appSource.indexOf("\nfunction getData(", bStart);
  assert.ok(bStart >= 0 && bEnd > bStart);
  vm.runInContext(appSource.slice(bStart, bEnd), browserCtx);

  const trainCtx = vm.createContext({});
  const tStart = trainingSource.indexOf("function getMessage(");
  const tEnd = trainingSource.indexOf("\nfunction escapeHtml(", tStart);
  assert.ok(tStart >= 0 && tEnd > tStart);
  vm.runInContext(trainingSource.slice(tStart, tEnd), trainCtx);

  const rateLimitPayload = { error: { message: "All available accounts are currently rate-limited. Please retry later.", type: "rate_limit_error" } };
  const codebuddyPayload = { error: { data: { code: 14015, msg: "企业订阅已到期，请联系企业管理员续费。" } } };
  const emptyFailPayload = { success: false, data: [] };

  for (const fn of [serverCtx.getMessage, browserCtx.getMessage, trainCtx.getMessage]) {
    const r1 = fn(rateLimitPayload);
    assert.equal(typeof r1, "string");
    assert.equal(r1.includes("[object Object]"), false);
    assert.equal(r1, "All available accounts are currently rate-limited. Please retry later.");

    const r2 = fn(codebuddyPayload);
    assert.equal(typeof r2, "string");
    assert.equal(r2.includes("[object Object]"), false);
    assert.equal(r2, "企业订阅已到期，请联系企业管理员续费。");

    assert.equal(fn(emptyFailPayload), "");
  }

  const friendly429 = browserCtx.formatAiErrorMessage(rateLimitPayload, 429);
  assert.ok(friendly429.includes("限流") && !friendly429.includes("[object Object]"));
  assert.equal(browserCtx.formatAiErrorMessage(codebuddyPayload, 429), "企业订阅已到期，请联系企业管理员续费。");

  assert.equal(fbCtx.isRetryableAiModelFailure(429, JSON.stringify(rateLimitPayload)), true);
  assert.equal(fbCtx.isRetryableAiModelFailure(429, JSON.stringify(codebuddyPayload)), false);
  assert.equal(fbCtx.isRetryableAiModelFailure(404, '{"error":{"type":"model_not_found"}}'), true);
  const cands = [...fbCtx.getFallbackChatModelsForProxy("sub2", "https://sub2.sn55.cn/", "gpt-5.4-mini")];
  assert.deepEqual(cands, ["gpt-6-luna", "gpt-5.6-luna"]);
});

test("order-anomaly classifies refund/rights, status=3, status=0, deduplicates, builds reply and CSV", () => {
  const refundOrder = {
    orderNo: "TB-REFUND-1",
    platformKey: "taobao",
    platformName: "淘宝",
    title: "维权测试商品标题较长超出二十二个字符的部分截断验证",
    statusStr: "订单已付款",
    reStatusStr: "退款维权中",
    refundCreateTime: 1700000000,
    payment: 199,
    reUserBal: 8.5,
    sortTimestamp: 1700000000000
  };
  const status3Order = {
    orderNo: "TB-INVALID-3",
    platformKey: "taobao",
    platformName: "淘宝",
    title: "失效商品",
    rawStatus: 3,
    status: "订单失效",
    payment: 59,
    sortTimestamp: 1700000100000
  };
  const status0Order = {
    orderNo: "TB-UNACC-0",
    platformKey: "taobao",
    platformName: "淘宝",
    title: "未入账商品",
    status: 0,
    statusName: "订单付款",
    payment: 39,
    sortTimestamp: 1700000200000
  };
  const normalOrder = {
    orderNo: "JD-OK-1",
    platformKey: "jd",
    platformName: "京东",
    title: "正常已结算",
    statusStr: "已结算",
    reStatusStr: "已入账",
    accountdt: 1700005000,
    payment: 88
  };

  assert.equal(orderAnomaly.classifyOrderAbnormality(refundOrder).kind, "rights_refund");
  assert.equal(orderAnomaly.classifyOrderAbnormality(refundOrder).blocksWithdraw, true);
  assert.equal(orderAnomaly.classifyOrderAbnormality(status3Order).kind, "invalid_closed");
  assert.equal(orderAnomaly.classifyOrderAbnormality(status0Order).kind, "unaccounted");
  assert.equal(orderAnomaly.classifyOrderAbnormality(status0Order).blocksWithdraw, false);
  assert.equal(orderAnomaly.classifyOrderAbnormality(normalOrder).abnormal, false);
  // Empty string status must NOT falsely match status=0
  assert.equal(orderAnomaly.classifyOrderAbnormality({ status: "", statusStr: "已收货", accountdt: 1700005000 }).abnormal, false);

  // Deduplication merges detail fields and sorts highest priority (rights_refund=100 -> invalid_closed=80 -> unaccounted=60)
  const dupRefundWithDetail = {
    orderNo: "TB-REFUND-1",
    platformKey: "taobao",
    detailLink: "https://3.52youzai.com/detail/1",
    ym: "2026-11"
  };
  const allAbnormal = orderAnomaly.filterAbnormalOrders(
    [status0Order, normalOrder, refundOrder, dupRefundWithDetail, status3Order],
    "all"
  );
  assert.deepEqual(allAbnormal.map((o) => o.orderNo), ["TB-REFUND-1", "TB-INVALID-3", "TB-UNACC-0"]);
  assert.equal(allAbnormal[0].detailLink, "https://3.52youzai.com/detail/1");

  const rightsOnly = orderAnomaly.filterAbnormalOrders([status0Order, refundOrder, status3Order], "rights_only");
  assert.deepEqual(rightsOnly.map((o) => o.orderNo), ["TB-REFUND-1", "TB-INVALID-3"]);

  const unaccountedOnly = orderAnomaly.filterAbnormalOrders([status0Order, refundOrder, status3Order], "unaccounted");
  assert.deepEqual(unaccountedOnly.map((o) => o.orderNo), ["TB-INVALID-3", "TB-UNACC-0"]);

  const reply = orderAnomaly.buildAbnormalOrderCustomerReply(allAbnormal[0]);
  assert.ok(reply.includes("TB-REFUND-1") && reply.includes("提现"));

  const csv = orderAnomaly.buildOrdersCsvContent([
    { ...allAbnormal[0], title: '包含"引号",逗号的商品' }
  ]);
  assert.equal(csv.startsWith("\uFEFF"), true);
  assert.ok(csv.includes('"包含""引号"",逗号的商品"'));
});

test("operator-bridge extracts auth, masks tokens, and scans status=0/3 with month clamping", async () => {
  const sampleUuid = "12345678-1234-4abc-8def-1234567890ab";
  assert.equal(extractAuthConfigFromInput(`Authorization: ${sampleUuid}`).authorization, sampleUuid);
  assert.equal(extractAuthConfigFromInput(JSON.stringify({ user: JSON.stringify({ token: sampleUuid }) })).authorization, sampleUuid);

  const calls = [];
  const fixedNow = () => new Date(2026, 2, 15, 10, 0, 0); // March 2026
  const bridge = createOperatorBridge({
    now: fixedNow,
    fetchImpl: async (url, opts) => {
      const body = JSON.parse(opts.body);
      calls.push({ url, authorization: opts.headers.authorization, body });
      const st = body.status;
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          code: 200,
          data: {
            pages: 1,
            total: 1,
            records: st === 3 ? [{ parentOrderNo: `ORD-${body.queryStartTime}-3`, status: 3, statusName: "订单维权失效", title: "测试维权单", createdt: Number(body.queryStartTime) + 100 }] : []
          }
        })
      };
    }
  });

  assert.equal(bridge.getStatus().configured, false);
  bridge.saveConfig({ token: sampleUuid, timeType: "paydt" });
  const status = bridge.getStatus();
  assert.equal(status.configured, true);
  assert.equal(status.tokenMask, "1234****90ab");
  assert.equal(JSON.stringify(status).includes(sampleUuid), false);

  // Requesting year 2026 months 1..12 clamps to current month 3 (newest month first: 3, 2, 1 x statuses [0,3] = 6 calls)
  const result = await bridge.queryTbOrders({
    userId: "1556470116676313182",
    year: 2026,
    startMonth: 1,
    endMonth: 12,
    unaccountedOnly: true,
    requestIntervalMs: 0
  });
  assert.equal(result.endMonth, 3);
  assert.equal(result.requestsMade, 6);
  assert.equal(result.records.length, 3);
  assert.equal(result.records[0].ym, "2026-03");
  assert.equal(calls[0].authorization, sampleUuid);
  assert.equal(calls[0].body.queryTimeType, "paydt");
  assert.deepEqual([...new Set(calls.map((c) => c.body.status))].sort(), [0, 3]);
});

test("workbench-ux computes deterministic avatar palettes, extracts standalone order numbers, and searches slash/command items", () => {
  const ux = require("../public/js/workbench-ux.js");
  const p1 = ux.getAvatarPalette("林晚星");
  const p2 = ux.getAvatarPalette("林晚星");
  assert.equal(p1, p2);
  assert.ok(ux.AVATAR_PALETTES.includes(p1));

  const sample = "亲，帮查单号 389102938471029384 和 298371829310 怎么还没返，链接 https://example.com/order/9988776655443322 ，金额 1299.123456789012 ，手机 13812345678";
  const hits = ux.extractOrderNumbersWithOffsets(sample);
  assert.deepEqual(hits.map((h) => h.orderNo), ["389102938471029384", "298371829310"]);
  assert.deepEqual(ux.extractOrderNumbers(sample), ["389102938471029384", "298371829310"]);

  const slash = ux.searchSlashItems({
    query: "提现",
    replySkills: [
      { id: "s1", title: "提现失败维权说明", keywords: ["提现", "维权"], fallback: "存在维权订单暂缓提现。", allowAutoReply: true },
      { id: "s2", title: "无需回复测试", keywords: ["提现"], noReply: true, fallback: "x" },
      { id: "s3", title: "禁用测试", keywords: ["提现"], disabled: true, fallback: "y" }
    ],
    faqs: [
      { id: "f1", title: "满额提现门槛", content: "满1元即可提现到微信。" }
    ]
  });
  assert.equal(slash.length, 2);
  assert.equal(slash[0].id, "skill:s1");

  const palette = ux.searchCommandPalette({
    query: "林晚星",
    contacts: [{ id: "5001", userNick: "林晚星", userRemark: "VIP核查", lastMessage: "帮我查单" }],
    commands: [{ id: "cmd-abnormal", title: "定位异常订单", keywords: "异常 维权", action: "abnormal-orders" }],
    faqs: [],
    replySkills: []
  });
  assert.equal(palette[0].id, "contact:5001");
  assert.equal(palette[0].group, "切换会话");

  assert.equal(ux.getChannelMeta(0).key, "personal");
  assert.equal(ux.getChannelMeta(2).key, "work");
  assert.equal(ux.getChannelMeta(9).key, "work");
  assert.equal(ux.getChannelMeta(6).key, "public");
  assert.equal(ux.getChannelMeta("公众号").label, "公众号");

  const now = Date.UTC(2026, 10, 25, 1, 0, 0);
  const criticalUrg = ux.computeContactUrgency(
    { id: 1, unRead: 2, redDot: 2, lastContent: "提现不了卡住了", lastReceiveTime: new Date(now - 5 * 60000).toISOString() },
    null,
    { now }
  );
  assert.equal(criticalUrg.level, "critical");
  assert.equal(criticalUrg.label, "紧急");
  assert.equal(criticalUrg.waitLabel, "5m");

  const highUrg = ux.computeContactUrgency(
    { id: 2, unRead: 2, redDot: 0, lastContent: "帮忙看看补贴", lastReceiveTime: new Date(now - 15 * 60000).toISOString() },
    null,
    { now }
  );
  assert.equal(highUrg.level, "high");
  assert.equal(highUrg.label, "加急");
  assert.equal(highUrg.waitLabel, "15m");
  assert.equal(ux.formatWaitDuration(90), "1h");
  assert.equal(ux.formatWaitDuration(1500), "1d");

  const todoUrg = ux.computeContactUrgency(
    { id: 3, unRead: 0, redDot: 0, isTodo: true, lastContent: "你好", lastReceiveTime: new Date(now - 2 * 60000).toISOString() },
    null,
    { now }
  );
  assert.equal(todoUrg.level, "medium");
  assert.equal(todoUrg.label, "待办");

  const replyUrg = ux.computeContactUrgency(
    { id: 5, unRead: 1, redDot: 0, isTodo: false, lastContent: "在吗", lastReceiveTime: new Date(now - 2 * 60000).toISOString() },
    null,
    { now }
  );
  assert.equal(replyUrg.level, "medium");
  assert.equal(replyUrg.label, "待回");

  const normalUrg = ux.computeContactUrgency(
    { id: 4, unRead: 0, redDot: 0, lastContent: "谢谢" },
    null,
    { now }
  );
  assert.equal(normalUrg.level, "normal");
  assert.equal(normalUrg.label, "");

  assert.equal(ux.classifyTagTone("维权待核实", true), "risk");
  assert.equal(ux.classifyTagTone("VIP2", true), "member");
  assert.equal(ux.classifyTagTone("高频下单", false), "normal");
  assert.equal(ux.classifyVipTier("超级会员"), "super");
  assert.equal(ux.classifyVipTier("黄金VIP"), "high");
  assert.equal(ux.classifyVipTier("普通会员"), "normal");

  const refNow = new Date(2026, 10, 25, 9, 15, 0).getTime();
  assert.equal(ux.formatCompactContactTime("", new Date(2026, 10, 25, 8, 5, 0).getTime(), refNow), "08:05");
  assert.equal(ux.formatCompactContactTime("", new Date(2026, 10, 24, 21, 30, 0).getTime(), refNow), "昨天");
  assert.equal(ux.formatCompactContactTime("", new Date(2026, 10, 20, 14, 0, 0).getTime(), refNow), "11/20");

  const sortedContacts = ux.sortContactsByUrgency([
    { id: "n", unRead: 0, redDot: 0, isTodo: false, sortTime: refNow - 1000, lastContent: "收到" },
    { id: "m", unRead: 0, redDot: 0, isTodo: true, sortTime: refNow - 2000, lastContent: "待办" },
    { id: "h", unRead: 2, redDot: 0, isTodo: false, sortTime: refNow - 5000, lastContent: "补贴怎么算" },
    { id: "c", unRead: 2, redDot: 2, isTodo: true, sortTime: refNow - 9000, lastContent: "提现不了卡住" }
  ]);
  assert.deepEqual(sortedContacts.map((x) => x.id), ["c", "h", "m", "n"]);
});

test("order-matcher disambiguates Taobao vs Douyin, PDD hyphenated IDs, and mobile numbers", () => {
  // PDD hyphenated extraction in workbench-ux & order-matcher
  const pddText = "亲帮查下拼多多这单 261128-123456789012345 还有手机号 13812345678";
  assert.deepEqual(workbenchUx.extractOrderNumbers(pddText), ["261128-123456789012345"]);
  const pddInfer = orderMatcher.inferPlatformFromMessageContext([{ content: pddText }], 0, "261128-123456789012345");
  assert.equal(pddInfer.primaryPlatformKey, "pdd");
  assert.equal(pddInfer.primaryOrderType, 2);

  // Douyin 69... 19-digit prefix (even without context, as seen in Toyoke screenshot)
  const dyInfer = orderMatcher.inferPlatformFromMessageContext(
    [{ content: "有🎉 6920038293960994239，付:69.9，补:3.28" }],
    0,
    "6920038293960994239"
  );
  assert.equal(dyInfer.primaryPlatformKey, "douyin");
  assert.equal(dyInfer.primaryOrderType, 11);
  assert.equal(dyInfer.candidates[1].platformKey, "taobao");

  // Taobao prefix 25... / 41... vs context override on ambiguous numbers
  const tbPrefixInfer = orderMatcher.inferPlatformFromMessageContext(
    [{ content: "帮看下 2512345678901234567" }],
    0,
    "2512345678901234567"
  );
  assert.equal(tbPrefixInfer.primaryPlatformKey, "taobao");
  assert.equal(tbPrefixInfer.primaryOrderType, 0);

  // Preceding context overrides ambiguous order number (Taobao link followed by order ID)
  const tBase = new Date("2026-11-28T23:50:00+08:00").getTime();
  const ctxMessages = [
    { content: "【淘宝】https://e.tb.cn/h.jpsJk1 「可溯源95白鹅绒羽绒服」", sortTime: tBase },
    { content: "刚拍了单号 4812345678901234567", sortTime: tBase + 30000 }
  ];
  const tbCtxInfer = orderMatcher.inferPlatformFromMessageContext(ctxMessages, 1, "4812345678901234567");
  assert.equal(tbCtxInfer.primaryPlatformKey, "taobao");

  const dyCtxMessages = [
    { content: "分享链接 https://v.douyin.com/iRNBxyz/", sortTime: tBase },
    { content: "刚拍了单号 4812345678901234567", sortTime: tBase + 30000 }
  ];
  const dyCtxInfer = orderMatcher.inferPlatformFromMessageContext(dyCtxMessages, 1, "4812345678901234567");
  assert.equal(dyCtxInfer.primaryPlatformKey, "douyin");
});

test("order-matcher extracts order-number-free payment signals while excluding withdrawals", () => {
  const baseMs = new Date("2026-11-28T23:45:00+08:00").getTime();
  const msgs = [
    {
      id: "m1",
      direction: "incoming",
      content: "【淘宝】https://e.tb.cn/h.jpsJk1 「可溯源95白鹅绒时尚简约羽绒服」",
      sortTime: baseMs
    },
    {
      id: "m2",
      direction: "outgoing",
      isRobot: true,
      content: "付款成功！已为您追踪到订单，付:269.9，补:18.5",
      sortTime: baseMs + 60 * 1000
    },
    {
      id: "m3",
      direction: "outgoing",
      isRobot: true,
      content: "☆☆成·功☆☆ 你申请的44.56已到支付宝，请注意查收",
      sortTime: baseMs + 120 * 1000
    }
  ];

  const sig2 = orderMatcher.extractPaymentSignalFromMessage(msgs[1], msgs, 1);
  assert.equal(sig2.isPaymentNotice, true);
  assert.equal(sig2.isOrderNumberFreePayment, true);
  assert.equal(sig2.payAmount, 269.9);
  assert.equal(sig2.rebateAmount, 18.5);
  assert.equal(sig2.productTitle, "可溯源95白鹅绒时尚简约羽绒服");
  assert.equal(sig2.titleSource, "context");
  assert.equal(sig2.platformHint.primaryPlatformKey, "taobao");

  const sig3 = orderMatcher.extractPaymentSignalFromMessage(msgs[2], msgs, 2);
  assert.equal(sig3.isPaymentNotice, false);
  assert.equal(sig3.isOrderNumberFreePayment, false);
});

test("order-matcher matches repeated buy -> refund -> buy -> succeed chronologically 1-to-1 and classifies lifecycle states", () => {
  const t0 = new Date("2026-11-28T23:40:00+08:00").getTime();
  // Repeated order-number-free flow: customer buys 3 times (1st refund, 2nd refund, 3rd paid/active)
  const messages = [
    { id: "p0", direction: "incoming", content: "https://v.douyin.com/abc 「莱赛尔天丝羊毛舒适百搭直筒微喇裤」", sortTime: t0 },
    { id: "p1", direction: "outgoing", isRobot: true, content: "付款成功，付:69.9，补:3.28", sortTime: t0 + 2 * 60000 },
    { id: "p2", direction: "outgoing", isRobot: true, content: "下单成功，付:69.9，补:3.28", sortTime: t0 + 5 * 60000 },
    { id: "p3", direction: "outgoing", isRobot: true, content: "有订单提醒，付:69.9，补:3.28", sortTime: t0 + 9 * 60000 }
  ];
  const orders = [
    {
      orderNo: "6920038293960994239",
      orderType: 11,
      platformKey: "douyin",
      title: "『莱赛尔天丝羊毛』秋冬季男士710G垂感直筒微喇裤",
      amount: "69.90",
      buyerRebate: "3.28",
      statusStr: "已退款",
      rawStatus: 3,
      sortTimestamp: t0 + 1 * 60000
    },
    {
      orderNo: "6920038293960999999",
      orderType: 11,
      platformKey: "douyin",
      title: "『莱赛尔天丝羊毛』秋冬季男士710G垂感直筒微喇裤",
      amount: "69.90",
      buyerRebate: "3.28",
      statusStr: "仅退款/已退款",
      rawStatus: 3,
      refundCreateTime: t0 + 6 * 60000,
      sortTimestamp: t0 + 4 * 60000
    },
    {
      orderNo: "6920031729402523071",
      orderType: 11,
      platformKey: "douyin",
      title: "『莱赛尔天丝羊毛』秋冬季男士710G垂感直筒微喇裤",
      amount: "69.90",
      buyerRebate: "3.28",
      statusStr: "订单付款/待返利",
      rawStatus: 0,
      sortTimestamp: t0 + 8 * 60000
    }
  ];

  const matched = orderMatcher.matchConversationMessagesToOrders(messages, orders, {
    getMessageKey: (m) => m.id
  });

  assert.equal(matched.byMsgKey.p1.primaryMatch.orderNo, "6920038293960994239");
  assert.equal(matched.byMsgKey.p1.primaryMatch.lifecycle.state, "refunded");
  assert.equal(matched.byMsgKey.p1.attemptIndex, 1);
  assert.equal(matched.byMsgKey.p1.attemptTotal, 3);

  assert.equal(matched.byMsgKey.p2.primaryMatch.orderNo, "6920038293960999999");
  assert.equal(matched.byMsgKey.p2.primaryMatch.lifecycle.state, "refunded");
  assert.equal(matched.byMsgKey.p2.attemptIndex, 2);
  assert.equal(matched.byMsgKey.p2.attemptTotal, 3);

  assert.equal(matched.byMsgKey.p3.primaryMatch.orderNo, "6920031729402523071");
  assert.equal(matched.byMsgKey.p3.primaryMatch.lifecycle.state, "paid");
  assert.equal(matched.byMsgKey.p3.attemptIndex, 3);
  assert.equal(matched.byMsgKey.p3.attemptTotal, 3);

  assert.equal(matched.summary.refundedCount, 2);
  assert.equal(matched.summary.paidCount, 1);

  // Lifecycle taxonomy check for all 7 states
  assert.equal(orderMatcher.classifyOrderLifecycle({ statusStr: "系统扣回", source: "tbPunish" }).state, "reclaimed");
  assert.equal(orderMatcher.classifyOrderLifecycle({ statusStr: "维权处理中" }).state, "rights");
  assert.equal(orderMatcher.classifyOrderLifecycle({ tkStatus: 13 }).state, "refunded");
  assert.equal(orderMatcher.classifyOrderLifecycle({ rawStatus: 3, statusStr: "订单失效" }).state, "invalid");
  assert.equal(orderMatcher.classifyOrderLifecycle({ statusStr: "已结算", accountdt: 1732800000 }).state, "settled");
  assert.equal(orderMatcher.classifyOrderLifecycle({ statusStr: "确认收货/待结算" }).state, "received");
  assert.equal(orderMatcher.classifyOrderLifecycle({ statusStr: "订单付款/待返利", rawStatus: 0 }).state, "paid");
});

test("repository source files contain zero hardcoded secrets or credentials", () => {
  const dirsToScan = [
    "server.js",
    "lib",
    "public/app.js",
    "public/skill-training.js",
    "public/js",
    "desktop/main.js",
    "desktop/preload.js",
    "desktop/capture-preload.js"
  ];
  const files = [];
  for (const rel of dirsToScan) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(full)) {
        if (name.endsWith(".js")) files.push(path.join(full, name));
      }
    } else {
      files.push(full);
    }
  }

  const secretPatterns = [
    /Server=mysql[^;\n]*;\s*[^;\n]*Password=[^;\s"'$\)]+/i,
    /\bsk-[A-Za-z0-9]{20,}\b/,
    /\bcb_[A-Za-z0-9]{12,}\b/,
    /DEFAULT_AI_API_KEY\s*=\s*["'][^"']+["']/
  ];
  const adminToken = "950" + "331";

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const relName = path.relative(ROOT, file);
    for (const pat of secretPatterns) {
      assert.equal(pat.test(content), false, `Potential secret leaked in ${relName} matching ${pat}`);
    }
    assert.equal(content.includes(adminToken), false, `Admin secret leaked in ${relName}`);
  }
});
