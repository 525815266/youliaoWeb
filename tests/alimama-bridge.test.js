const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const protocol = require("../lib/alimama-protocol");
const certCard = require("../public/js/alimama-cert-card");
const { createAlimamaBridge } = require("../lib/alimama-bridge");
const { renderCertCardInNode } = require("../lib/cert-card-node-renderer");
const { createTaobaoBindGuard } = require("../lib/taobao-bind-guard");

test("alimama-protocol extracts Taobao order numbers while ignoring phone numbers and URLs", () => {
  const sample = [
    "老板帮忙看下这个单 3316607762118021590 怎么没返利？",
    "还有[3316980325203098686这个带括号的也要提取",
    "手机号 13800138000 别识别进去",
    "链接 https://item.taobao.com/item.htm?id=123456789012345678 也排除",
    "还有一笔 3316593831046389568 和重复的 3316607762118021590"
  ].join("\n");

  const nos = protocol.extractTaobaoOrderNumbers(sample);
  assert.deepEqual(nos, ["3316607762118021590", "3316980325203098686", "3316593831046389568"]);
});

test("alimama-protocol distinguishes login_jump from punish slider and detects expired sessions", () => {
  assert.equal(
    protocol.isLoginJumpUrl("https://pub.alimama.com/index.htm/_____tmd_____/page/login_jump?rand=abc&_lgt_=xyz"),
    true
  );
  assert.equal(
    protocol.isLoginOrRedirectFlowUrl("https://login.taobao.com/havanaone/login/login.htm?bizName=taobao"),
    true
  );
  assert.equal(
    protocol.isLoginOrRedirectFlowUrl("https://pass.alimama.com/add?lid=test"),
    true
  );
  assert.equal(
    protocol.isLoginOrRedirectFlowUrl("https://pub.alimama.com/index.htm?forward=https%3A%2F%2Fpub.alimama.com%2Fportal%2Fv2%2F"),
    true
  );
  assert.equal(
    protocol.isLoginOrRedirectFlowUrl("https://pub.alimama.com/index.htm/_____tmd_____/page/login_jump?rand=abc"),
    true
  );
  assert.equal(
    protocol.isLoginOrRedirectFlowUrl("https://pub.alimama.com/portal/v2/effect/order/overviewOrder/page/index.htm"),
    false
  );
  assert.equal(
    protocol.isPunishOrSliderUrl("https://pub.alimama.com/index.htm/_____tmd_____/page/login_jump?rand=abc&_lgt_=xyz"),
    false
  );
  assert.deepEqual(
    protocol.classifyAlimamaResponse({ ok: true }, 200, "https://pub.alimama.com/index.htm/_____tmd_____/page/login_jump?rand=abc"),
    { state: "ok", message: "" }
  );

  const punishVerdict = protocol.classifyAlimamaResponse(
    { rgv587_flag: "sm", url: "https://pub.alimama.com/openapi/_____tmd_____/punish?x5secdata=123" },
    200,
    "https://pub.alimama.com/openapi/param2/1/gateway.unionpub/report.getTbkOrderDetails.json"
  );
  assert.equal(punishVerdict.state, "needs_slider");

  const expiredVerdict = protocol.classifyAlimamaResponse(
    { data: { noLogin: true }, ok: true },
    200,
    "https://pub.alimama.com/common/getUnionPubContextInfo.json"
  );
  assert.equal(expiredVerdict.state, "expired");
});

test("alimama-protocol normalizes HAR report.getTbkOrderDetails.json record and builds customer reply", () => {
  const harRow = {
    orderType: "淘宝",
    tkPaidTime: "2026-11-29 18:46:52",
    adzoneId: 116300550240,
    incomeRate: 2.7,
    subsidyType: "--",
    subsidyFee: 0,
    totalCommissionFee: 0,
    pubShareFee: 0,
    itemPlatformTypeText: "淘宝",
    marketingType: "联盟超级活动-权益（淘金币）-高佣",
    alipayTotalPrice: 18.32,
    tkStatus: 12,
    tkCreateTime: "2026-11-29 18:46:47",
    siteName: "我们的小秘密",
    tradeParentId: "3316607762118021590",
    itemNum: 1,
    flowSource: "联盟超级活动",
    sellerNick: "袜哈哈童袜",
    adzoneName: "会员普通400YCU",
    itemPrice: 18.9,
    modifiedTime: "2026-11-29 18:46:52",
    pubSharePreFee: 0.49,
    itemImg: "//img.alicdn.com/tfscom/i2/1835094750/O1CN01MTrMBd1kxYIbwpJXx_!!1835094750.jpg",
    pubId: 1756640198,
    tbPaidTime: "2026-11-29 18:46:37",
    tkStatusText: "已付款",
    itemTitle: "袜子女款儿童女童纯棉a类春秋冬季中筒袜宝宝男童袜纯色无骨童袜",
    tkTotalRate: 2.7,
    sellerShopTitle: "袜哈哈童袜",
    refundTag: 0,
    siteId: 2354350190,
    tradeId: "3316607762118021590"
  };

  const normalized = protocol.normalizeAlimamaOrderRecord(harRow, {
    id: "acc-1",
    label: "主号-云秘",
    mmNick: "云秘网络",
    memberId: "1756640198"
  });

  assert.equal(normalized.orderNo, "3316607762118021590");
  assert.equal(normalized.accountLabel, "主号-云秘");
  assert.equal(normalized.imageUrl, "https://img.alicdn.com/tfscom/i2/1835094750/O1CN01MTrMBd1kxYIbwpJXx_!!1835094750.jpg");
  assert.equal(normalized.amount, 18.32);
  assert.equal(normalized.income, 0.49);
  assert.equal(normalized.commissionRate, 2.7);
  assert.equal(normalized.siteName, "我们的小秘密");
  assert.equal(normalized.adzoneName, "会员普通400YCU");
  assert.equal(normalized.source, "alimama_helper");

  const reply = protocol.buildCustomerReplyForAlimamaOrder(normalized);
  assert.ok(reply.includes("3316607762118021590"));
  assert.ok(reply.includes("18.32"));
});

test("alimama-protocol parses HAR cps/assistant/order/chat.json SSE streams accurately", () => {
  const noRelationSse = [
    "comment:gw-start",
    "",
    'data:{"content":"   \\n    \\n+ **开始诊断**   \\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **用户输入解析中**，订单号：3316593831046389568   \\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"     + 第1笔订单诊断结果：该订单与当前账号或账号组之间不存在推广关系，因此不支持查询。   \\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"   \\n+ **诊断完毕**   \\n","type":"MESSAGE_TEXT"}'
  ].join("\n");

  const parsedNoRel = protocol.parseAssistantSseStream(noRelationSse);
  assert.equal(parsedNoRel.hasRelation, false);
  assert.ok(parsedNoRel.conclusion.includes("不存在推广关系"));

  const hitSse = [
    "comment:gw-start",
    "comment:gw-pending",
    'data:{"content":"+ 第1笔订单诊断结果：无法获得补贴的主要原因如下：\\n1. 商品不在补贴活动范围内；\\n2. 未从活动专场取链。   \\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"   \\n+ **诊断完毕**   \\n","type":"MESSAGE_TEXT"}'
  ].join("\n");

  const parsedHit = protocol.parseAssistantSseStream(hitSse);
  assert.equal(parsedHit.hasRelation, true);
  assert.ok(parsedHit.conclusion.includes("商品不在补贴活动范围内"));

  // Screenshot 2 regression: "无推广关系，因此不支持查询" must NOT be flagged hasRelation=true
  const shortNoRelSse = [
    'data:{"content":"+ 第1笔订单诊断结果：该订单与当前账号或账号组之间无推广关系，因此不支持查询。","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **诊断完毕**","type":"MESSAGE_TEXT"}'
  ].join("\n");
  const parsedShortNoRel = protocol.parseAssistantSseStream(shortNoRelSse);
  assert.equal(parsedShortNoRel.hasRelation, false);
});

test("alimama-protocol distills multi-sub-order parent diagnosis and builds one-order-per-line lookup summary", () => {
  const parentSse = [
    "comment:gw-start",
    'data:{"content":"+ 输入的订单号3316980325203061859是父订单号，分为多个子订单号分别处理 [3316980325203098686, 3316980325203107868, 3316980325203117050]\\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **第1笔订单诊断中**，当前处理的子订单号：3316980325203098686；媒体memberId：1756640198；咨询的具体问题：为什么订单不属于我\\n  + 第1笔订单诊断结果：该订单属于其他淘客通过淘礼金推广的订单。\\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **第2笔订单诊断中**，当前处理的子订单号：3316980325203107868；媒体memberId：1756640198；咨询的具体问题：为什么订单不属于我\\n  + 第2笔订单诊断结果：该订单与当前账号或账号组之间不存在推广关系，因此不支持查询。\\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **第3笔订单诊断中**，当前处理的子订单号：3316980325203117050；媒体memberId：1756640198；咨询的具体问题：为什么订单不属于我\\n  + 第3笔订单诊断结果：该订单与当前账号或账号组之间无推广关系，因此不支持查询。\\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **诊断完毕**","type":"MESSAGE_TEXT"}'
  ].join("\n");

  const parsedParent = protocol.parseAssistantSseStream(parentSse);
  assert.equal(parsedParent.parentOrderNo, "3316980325203061859");
  assert.deepEqual(parsedParent.subOrderIds, [
    "3316980325203098686",
    "3316980325203107868",
    "3316980325203117050"
  ]);
  assert.equal(parsedParent.hasRelation, true);
  assert.equal(parsedParent.usefulItems.length, 1);
  assert.equal(parsedParent.usefulItems[0].shortReason, "其他淘客通过淘礼金推广的订单");

  // Simulate sub-order 2 actually existing in account B's order details, while sub-order 1 has lost reason and sub-order 3 has no relation
  const summary = protocol.buildOrderLookupSummary({
    queriedOrderNos: ["3316980325203061859"],
    orders: [
      {
        parentOrderNo: "3316980325203061859",
        childOrderNo: "3316980325203107868",
        orderNo: "3316980325203061859",
        tkStatus: 12,
        status: "已付款",
        amount: 39.9,
        title: "冬季保暖加厚袜子",
        accountLabel: "云秘优选",
        refundTag: 0
      }
    ],
    diagnoseMap: {
      "3316980325203061859": {
        results: [
          {
            label: "云秘网络",
            status: "online",
            ...parsedParent
          }
        ]
      }
    }
  });

  assert.equal(summary.totalLines, 3);
  assert.equal(summary.foundCount, 1);
  assert.equal(summary.diagnosedCount, 1);
  assert.equal(summary.noRelationCount, 1);
  assert.deepEqual(summary.plainText.split("\n"), [
    "3316980325203098686 × 其他淘客通过淘礼金推广的订单",
    "3316980325203107868 √ 已有",
    "3316980325203117050 × 未查到（无推广关系）"
  ]);
});

test("alimama-bridge coordinates Win SSE worker tasks, auth key, and fallback local HTTP helper", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "alimama-bridge-test-"));
  const configFile = path.join(tmpDir, "alimama-bridge.json");
  let broadcastCount = 0;

  const bridge = createAlimamaBridge({
    configFile,
    onStatusChange: () => {
      broadcastCount += 1;
    }
  });

  bridge.saveConfig({
    bridgeKey: "test-bridge-secret",
    localHelperUrl: "http://127.0.0.1:19999"
  });

  // Verify bridgeKey authentication
  assert.equal(bridge.verifyBridgeAuth({ headers: {} }, new URL("http://localhost/local/alimama/bridge/heartbeat")).ok, false);
  assert.equal(bridge.verifyBridgeAuth({ headers: { "x-alimama-bridge-key": "test-bridge-secret" } }, new URL("http://localhost/local/alimama/bridge/heartbeat")).ok, true);

  // Spin up an HTTP server exposing the worker-stream SSE endpoint to test real task dispatch
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    if (u.pathname === "/worker-stream") {
      bridge.registerWorkerStream("win-test-1", res, { machineName: "Test-PC" });
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const port = srv.address().port;

  bridge.recordWorkerHeartbeat({
    workerId: "win-test-1",
    machineName: "Test-PC",
    localPort: 18765,
    accounts: [
      { id: "acc-a", label: "主号A", loginId: "13800001111", mmNick: "云秘网络", memberId: "1756640198", status: "online", hasPassword: true },
      { id: "acc-b", label: "备用B", loginId: "13900002222", status: "needs_slider", hasPassword: true }
    ]
  });

  // Connect fake Win worker SSE client
  const sseController = new AbortController();
  const sseRes = await fetch(`http://127.0.0.1:${port}/worker-stream`, { signal: sseController.signal });
  const reader = sseRes.body.getReader();
  const decoder = new TextDecoder();

  const receivedTasks = [];
  const pumpPromise = (async () => {
    let buf = "";
    let eventName = "message";
    let dataLines = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split(/\r?\n/);
      buf = lines.pop() || "";
      for (const line of lines) {
        if (line === "") {
          if (dataLines.length && eventName === "task") {
            const task = JSON.parse(dataLines.join("\n"));
            receivedTasks.push(task);
            bridge.resolveWorkerTask({
              taskId: task.taskId,
              ok: true,
              result: {
                source: "win_electron",
                total: 1,
                orders: [{ orderNo: task.payload.orderNos[0], accountLabel: "主号A", amount: 29.9 }],
                perAccount: [{ accountId: "acc-a", label: "主号A", status: "online", hitCount: 1 }]
              }
            });
          }
          eventName = "message";
          dataLines = [];
        } else if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
    }
  })().catch(() => {});

  // Wait briefly for ready frame
  await new Promise((r) => setTimeout(r, 80));

  const status = bridge.getStatus();
  assert.equal(status.mode, "win-uplink");
  assert.equal(status.counts.onlineCount, 1);
  assert.equal(status.counts.sliderCount, 1);
  assert.equal(status.accounts[0].loginIdMask, "13***11");
  assert.equal(status.accounts[0].password, undefined);
  assert.ok(broadcastCount > 0);

  const queryRes = await bridge.queryOrders({ orderNos: ["3316607762118021590"] });
  assert.equal(receivedTasks.length, 1);
  assert.equal(receivedTasks[0].type, "query_orders");
  assert.equal(queryRes.total, 1);
  assert.equal(queryRes.orders[0].accountLabel, "主号A");

  sseController.abort();
  await pumpPromise;
  await new Promise((resolve) => srv.close(resolve));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("alimama-cert-card keeps shared copies in sync, redacts memberId cleanly, and models customer-safe verification cards", () => {
  const rootDir = path.join(__dirname, "..");
  assert.equal(
    fs.readFileSync(path.join(rootDir, "public/js/alimama-cert-card.js"), "utf8"),
    fs.readFileSync(path.join(rootDir, "alimama-helper/lib/alimama-cert-card.js"), "utf8")
  );
  assert.equal(
    fs.readFileSync(path.join(rootDir, "lib/alimama-protocol.js"), "utf8"),
    fs.readFileSync(path.join(rootDir, "alimama-helper/lib/alimama-protocol.js"), "utf8")
  );

  const sampleRaw = [
    "+ **开始诊断**",
    "+ **用户输入解析中**，订单号：3316980325203098686；媒体memberId：1756640198；问题：订单丢单原因查询",
    "+ **第1笔订单诊断中**，当前处理的子订单号：3316980325203098686；媒体memberld:1756640198；咨询的具体问题：订单丢单原因查询",
    "  + 第1笔订单诊断结果：该订单属于其他淘客通过淘礼金推广的订单",
    "+ **诊断完毕**"
  ].join("\n");

  const redacted = certCard.redactAlimamaDiagnosticText(sampleRaw, ["1756640198"]);
  assert.equal(redacted.includes("1756640198"), false);
  assert.equal(/member[il1]d/i.test(redacted), false);
  assert.equal(redacted.includes("3316980325203098686"), true);
  assert.equal(redacted.includes("该订单属于其他淘客通过淘礼金推广的订单"), true);

  const singleModel = certCard.buildCertCardModel({
    diagItem: {
      label: "云秘网络",
      memberId: "1756640198",
      orderNo: "3316980325203098686",
      hasRelation: true,
      conclusion: "其他淘客通过淘礼金推广的订单",
      rawText: sampleRaw
    },
    question: "订单丢单原因查询",
    timestamp: "2026-11-29T13:37:00Z"
  });

  assert.equal(singleModel.orderNo, "3316980325203098686");
  assert.equal(singleModel.hasAttributionReason, true);
  assert.equal(singleModel.headlineConclusion, "该订单属于其他淘客通过淘礼金推广的订单");
  assert.match(singleModel.traceCode, /^TB-20261129-[0-9A-F]{6}$/);
  const joinedSteps = JSON.stringify(singleModel);
  assert.equal(joinedSteps.includes("1756640198"), false);
  assert.equal(joinedSteps.includes("云秘网络"), false);
  assert.equal(singleModel.steps.some((s) => s.boldPrefix === "用户输入解析中" && s.bodyText.includes("3316980325203098686")), true);
  assert.equal(singleModel.steps.some((s) => s.isResult && s.bodyText.includes("该订单属于其他淘客通过淘礼金推广的订单")), true);

  // Lookup payload mode with mixed parent order: should focus on non-found / lost sub-order and exclude found sub-order
  const lookupModel = certCard.buildCertCardModel({
    lookupPayload: {
      queriedOrderNos: ["3316980325203061859"],
      perAccount: [{ accountId: "acc-2", label: "云秘网络", memberId: "1756640198", status: "online" }],
      summary: {
        lines: [
          { orderNo: "3316980325203098686", parentOrderNo: "3316980325203061859", state: "lost_reason", reason: "其他淘客通过淘礼金推广的订单", accountLabel: "云秘网络" },
          { orderNo: "3316980325203107868", parentOrderNo: "3316980325203061859", state: "found", reason: "已有", accountLabel: "云秘优选" }
        ]
      },
      diagnoseMap: {
        "3316980325203061859": {
          results: [
            {
              label: "云秘网络",
              memberId: "1756640198",
              hasRelation: true,
              usefulItems: [
                { subOrderNo: "3316980325203098686", rawResult: "该订单属于其他淘客通过淘礼金推广的订单。" }
              ]
            }
          ]
        }
      }
    },
    targetOrderNo: "3316980325203098686"
  });

  const lookupJson = JSON.stringify(lookupModel);
  assert.equal(lookupModel.orderNo, "3316980325203098686");
  assert.equal(lookupJson.includes("1756640198"), false);
  assert.equal(lookupJson.includes("云秘网络"), false);
  assert.equal(lookupJson.includes("3316980325203107868"), false);
  assert.equal(lookupJson.includes("其他淘客通过淘礼金推广的订单"), true);

  for (const forbidden of ["淘宝联盟", "联盟后台", "联盟接口", "媒体ID"]) {
    assert.equal(joinedSteps.includes(forbidden), false);
    assert.equal(lookupJson.includes(forbidden), false);
  }

  const orderReply = protocol.buildCustomerReplyForAlimamaOrder({
    orderNo: "3316607762118021590",
    title: "测试商品",
    tkStatus: 12,
    status: "已付款",
    amount: 18.32
  });
  const diagReplyHit = protocol.buildCustomerReplyForAlimamaOrder(null, {
    orderNo: "3316980325203098686",
    hasRelation: true,
    conclusion: "其他淘客通过淘礼金推广的订单"
  });
  const diagReplyMiss = protocol.buildCustomerReplyForAlimamaOrder(null, {
    orderNo: "3316593831046389568",
    hasRelation: false
  });
  for (const txt of [orderReply, diagReplyHit, diagReplyMiss]) {
    assert.equal(txt.includes("联盟"), false);
  }
  assert.equal(diagReplyHit.includes("淘宝 AI 诊断"), true);
});

test("taobao-bind-guard distinguishes Taobao 51* vs Douyin 69*, auto-replies with cert image on dead PNG trigger, and enforces 1h cooldown", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bind-guard-test-"));
  const configFile = path.join(tmpDir, "guard.json");
  let clockMs = new Date("2026-11-29T21:52:05+08:00").getTime();

  const sentMessages = [];
  let mockedSummaryState = "lost_reason";
  const fakeAlimamaBridge = {
    async queryOrders({ orderNos }) {
      const no = orderNos[0];
      if (!no) return { orders: [] };
      if (mockedSummaryState === "found") {
        return {
          success: true,
          queriedOrderNos: [no],
          orders: [{ orderNo: no, status: "已付款", tkStatus: 12 }],
          summary: {
            totalLines: 1,
            foundCount: 1,
            lines: [{ orderNo: no, state: "found", mark: "√", reason: "已有" }]
          }
        };
      }
      return {
        success: true,
        queriedOrderNos: [no],
        orders: [],
        summary: {
          totalLines: 1,
          foundCount: 0,
          diagnosedCount: 1,
          lines: [{ orderNo: no, state: "lost_reason", mark: "×", reason: "其他淘客通过淘礼金推广的订单" }]
        }
      };
    },
    async renderCertCard({ targetOrderNo }) {
      return {
        success: true,
        dataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBD",
        mimeType: "image/jpeg",
        model: { orderNo: targetOrderNo }
      };
    }
  };

  const guard = createTaobaoBindGuard({
    configFile,
    alimamaBridge: fakeAlimamaBridge,
    now: () => new Date(clockMs),
    fetchYouChatOrders: async ({ orderType }) => {
      if (orderType === 0) return [{ orderNo: "5199001122334455667" }];
      if (orderType === 11) return [{ orderNo: "6999001122334455667" }];
      return [];
    },
    uploadChatImage: async (_cid, fileName) => `https://qiniu.yunsert.com/uploaded-${fileName}`,
    sendChatMessage: async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    }
  });

  // 1. Platform discrimination: Taobao 512789... vs Douyin 693172...
  const tbCheck = guard.classifyCandidateOrder("5127895008008072804");
  assert.equal(tbCheck.isTaobao, true);
  assert.equal(tbCheck.platformKey, "taobao");

  const dyCheck = guard.classifyCandidateOrder("6931724210264702575");
  assert.equal(dyCheck.isTaobao, false);
  assert.equal(dyCheck.platformKey, "douyin");

  // 2. Dynamic prefix sampling adapts to future shifted order prefixes (e.g., 58* Taobao, 72* Douyin)
  guard.recordObservedOrders("taobao", ["5812345678901234567", "5899999999999999999"]);
  guard.recordObservedOrders("douyin", ["7212345678901234567"]);
  assert.equal(guard.classifyCandidateOrder("5800001111222233334").isTaobao, true);
  assert.equal(guard.classifyCandidateOrder("7200001111222233334").platformKey, "douyin");
  assert.equal(guard.classifyCandidateOrder("7200001111222233334").isTaobao, false);

  // 3. Closed loop on Douyin order must skip Taobao query & send
  const dyResult = await guard.inspectContactMessages(
    { id: "c-dy", nickName: "抖音测试客户", userName: "wx_dy", accountId: "2" },
    [
      { msgId: "d1", direction: "incoming", msgSource: "0", content: "6931724210264702575 查单", sortTime: clockMs - 5 * 60000 },
      { msgId: "d2", direction: "outgoing", isRobot: true, msgSource: "1", content: "[IMG]https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png[/IMG]", sortTime: clockMs }
    ]
  );
  assert.equal(dyResult.results[0].status, "skipped_non_taobao");
  assert.equal(sentMessages.length, 0);

  // 4. Closed loop on Taobao 5127896016292021641 triggers query, renders JPG, uploads & sends text + image
  const tbMessages = [
    { msgId: "m1", direction: "incoming", msgSource: "0", content: "5127896016292021641 查单", sortTime: clockMs - 5 * 60000 },
    { msgId: "m2", direction: "outgoing", isRobot: true, msgSource: "1", content: "[IMG]https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png[/IMG]", sortTime: clockMs }
  ];
  // Empty fetchYouChatOrders simulates still unbound at t=5min
  const guardWithUnbound = createTaobaoBindGuard({
    configFile,
    alimamaBridge: fakeAlimamaBridge,
    imageSendDelayMs: 10,
    now: () => new Date(clockMs),
    fetchYouChatOrders: async () => [],
    uploadChatImage: async (_cid, fileName) => `https://qiniu.yunsert.com/uploaded-${fileName}`,
    sendChatMessage: async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    }
  });
  guardWithUnbound.saveSettings({ sendCertImage: true });

  const tbRes = await guardWithUnbound.inspectContactMessages(
    { id: "c-tb", nickName: "菜狗裹裹", userName: "wx_tb", accountId: "2" },
    tbMessages
  );
  assert.equal(tbRes.results[0].handled, true);
  assert.equal(tbRes.results[0].status, "sent");
  assert.equal(sentMessages.length, 2);
  assert.equal(sentMessages[0].contentType, 0);
  assert.equal(sentMessages[0].content.includes("其他淘客通过淘礼金推广的订单"), true);
  assert.equal(sentMessages[0].content.includes("联盟"), false);
  assert.equal(sentMessages[1].contentType, 1);
  assert.match(sentMessages[1].content, /^https:\/\/qiniu\.yunsert\.com\/uploaded-[0-9a-f]{32}\.jpg$/);

  // 5. Same order within 1 hour (t + 10 min) with a new trigger ID must be blocked by anti-spam cooldown
  clockMs += 10 * 60000;
  const spamAttempt = await guardWithUnbound.inspectContactMessages(
    { id: "c-tb", nickName: "菜狗裹裹", userName: "wx_tb", accountId: "2" },
    [
      { msgId: "m3", direction: "incoming", msgSource: "0", content: "5127896016292021641 再查一次", sortTime: clockMs - 5 * 60000 },
      { msgId: "m4", direction: "outgoing", isRobot: true, msgSource: "1", content: "[IMG]https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png[/IMG]", sortTime: clockMs }
    ]
  );
  assert.equal(spamAttempt.results[0].status, "skipped_cooldown");
  assert.equal(sentMessages.length, 2);

  // 5b. clearCooldown & retryOrderSend allow explicit image resend even inside cooldown window
  guardWithUnbound.clearCooldown("5127896016292021641");
  const retryRes = await guardWithUnbound.retryOrderSend({
    contactId: "c-tb",
    contactName: "菜狗裹裹",
    accountId: "2",
    orderNo: "5127896016292021641",
    imageOnly: true
  });
  assert.equal(retryRes.success, true);
  assert.equal(sentMessages.length, 3);
  assert.equal(sentMessages[2].contentType, 1);
  assert.match(sentMessages[2].content, /^https:\/\/qiniu\.yunsert\.com\/uploaded-[0-9a-f]{32}\.jpg$/);

  // 6. After 1 hour past retry (t + 61 min) and found in pool => skipped_found (no false lost image)
  clockMs += 61 * 60000;
  mockedSummaryState = "found";
  const foundAttempt = await guardWithUnbound.inspectContactMessages(
    { id: "c-tb", nickName: "菜狗裹裹", userName: "wx_tb", accountId: "2" },
    [
      { msgId: "m5", direction: "incoming", msgSource: "0", content: "5127896016292021641", sortTime: clockMs - 5 * 60000 },
      { msgId: "m6", direction: "outgoing", isRobot: true, msgSource: "1", content: "[IMG]https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png[/IMG]", sortTime: clockMs }
    ]
  );
  assert.equal(foundAttempt.results[0].status, "skipped_found");
  assert.equal(sentMessages.length, 3);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("alimama-bridge syncs Win auth cookies/UA into Docker, runs staggered keep-alive & Set-Cookie refresh, and routes Docker-first", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "alimama-sync-test-"));
  const configFile = path.join(tmpDir, "alimama-bridge.json");
  let clockMs = Date.parse("2026-11-30T00:00:00+08:00");
  const fetchCalls = [];
  let simulateSliderInDocker = false;

  const mockFetch = async (url, init = {}) => {
    const urlStr = String(url);
    fetchCalls.push({ url: urlStr, headers: init.headers || {} });
    const makeHeaders = (setCookies = []) => ({
      getSetCookie: () => setCookies
    });
    if (urlStr.includes("userLoginInfo")) {
      return {
        ok: true,
        status: 200,
        url: urlStr,
        headers: makeHeaders(simulateSliderInDocker ? [] : ["cookie2=refreshed_c2; Path=/; HttpOnly"]),
        text: async () => JSON.stringify(
          simulateSliderInDocker
            ? { rgv587_flag: "sm", url: "https://pub.alimama.com/_____tmd_____/punish" }
            : { success: true, model: { memberId: "1756640198", memberNickName: "云秘网络" } }
        )
      };
    }
    if (urlStr.includes("report.getTbkOrderDetails.json")) {
      if (simulateSliderInDocker) {
        return {
          ok: true,
          status: 200,
          url: urlStr,
          headers: makeHeaders([]),
          text: async () => JSON.stringify({ rgv587_flag: "sm", url: "https://pub.alimama.com/_____tmd_____/punish" })
        };
      }
      return {
        ok: true,
        status: 200,
        url: urlStr,
        headers: makeHeaders(["_tb_token_=tb_next_tok; Path=/"]),
        text: async () => JSON.stringify({
          data: {
            result: [
              {
                tradeParentId: "5127896016292021641",
                tradeId: "5127896016292021641",
                itemTitle: "冬季保暖袜子",
                alipayTotalPrice: 19.9,
                pubSharePreFee: 1.2,
                tkStatus: 12,
                tkStatusText: "已付款",
                pubId: 1756640198
              }
            ]
          }
        })
      };
    }
    return {
      ok: true,
      status: 200,
      url: urlStr,
      headers: makeHeaders([]),
      text: async () => JSON.stringify({ success: true })
    };
  };

  const bridge = createAlimamaBridge({
    configFile,
    fetchImpl: mockFetch,
    now: () => new Date(clockMs)
  });

  // 1. Heartbeat with authAccounts auto-upserts Docker cloudAccounts cleanly with zero duplication
  const customUa = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/134.0.0.0 Safari/537.36";
  const hb = bridge.recordWorkerHeartbeat({
    workerId: "win-1",
    machineName: "Lcao",
    accounts: [
      { id: "acc-1", label: "主号-云秘", mmNick: "云秘网络", memberId: "1756640198", status: "online" }
    ],
    authAccounts: [
      {
        id: "acc-1",
        label: "主号-云秘",
        mmNick: "云秘网络",
        memberId: "1756640198",
        cookie: "_tb_token_=tb_init_1; cookie2=c2_init_1",
        userAgent: customUa
      }
    ]
  });
  assert.equal(hb.syncedAuthCount, 1);

  const status = bridge.getStatus();
  assert.equal(status.executionEngine, "docker-cookie");
  assert.equal(status.accounts.length, 1);
  assert.equal(status.accounts[0].dockerSynced, true);
  assert.equal(status.counts.dockerOnlineCount, 1);

  // 2. Docker-first query runs locally with synced UA and refreshes Set-Cookie onto persisted config
  fetchCalls.length = 0;
  const qRes = await bridge.queryOrders({ orderNos: ["5127896016292021641"], includeDiagnosis: false });
  assert.equal(qRes.source, "docker_cookie");
  assert.equal(qRes.orders.length, 1);
  assert.equal(fetchCalls[0].headers["user-agent"], customUa);

  const savedAfterRefresh = JSON.parse(fs.readFileSync(configFile, "utf8"));
  assert.ok(savedAfterRefresh.cloudAccounts[0].cookie.includes("_tb_token_=tb_next_tok"));

  // 3. Staggered keep-alive skips redundant ping within skipRecentMinutes window, then runs after advance
  fetchCalls.length = 0;
  clockMs += 2 * 60 * 1000;
  const skippedCheck = await bridge.checkCloudAccounts([], { staggerMs: 10, skipRecentMinutes: 6 });
  assert.equal(skippedCheck.results[0].skippedRecent, true);
  assert.equal(fetchCalls.length, 0);

  clockMs += 6 * 60 * 1000;
  const fullCheck = await bridge.checkCloudAccounts([], { staggerMs: 10, skipRecentMinutes: 6 });
  assert.equal(fullCheck.results[0].status, "online");
  assert.equal(fetchCalls.length, 1);
  const savedAfterKa = JSON.parse(fs.readFileSync(configFile, "utf8"));
  assert.ok(savedAfterKa.cloudAccounts[0].cookie.includes("cookie2=refreshed_c2"));

  // 4. If Docker cookies later hit slider while local helper is offline, Docker marks status cleanly
  simulateSliderInDocker = true;
  const failedRes = await bridge.queryOrders({ orderNos: ["5127896016292021641"], includeDiagnosis: false });
  assert.equal(failedRes.perAccount[0].status, "needs_slider");
  assert.equal(bridge.getStatus().counts.dockerOnlineCount, 0);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("cert-card-node-renderer generates UTC+8 JPEG bytes capped at maxEdge<=1600 in pure Node/Docker with zero DOM", () => {
  const res = renderCertCardInNode({
    targetOrderNo: "5127896016292021641",
    question: "订单丢单原因查询",
    timestamp: "2026-11-29T16:50:27.000Z",
    sensitiveIds: ["1756640198"],
    lookupPayload: {
      queriedOrderNos: ["5127896016292021641"],
      orders: [],
      diagnoseMap: {
        "5127896016292021641": {
          results: [
            {
              status: "online",
              hasRelation: true,
              memberId: "1756640198",
              items: [
                {
                  subOrderNo: "5127896016292021641",
                  question: "订单丢单原因查询",
                  rawResult: "该订单属于其他淘客通过淘礼金推广的订单（媒体memberId：1756640198）",
                  shortReason: "其他淘客通过淘礼金推广的订单"
                }
              ]
            }
          ]
        }
      }
    }
  });

  assert.equal(res.success, true);
  assert.equal(res.source, "docker_node_canvas");
  assert.equal(res.mimeType, "image/jpeg");
  assert.equal(res.model.timestampText, "2026-11-30 00:50:27");
  assert.equal(res.model.dateStampText, "2026.11.30");
  assert.ok(res.pixelWidth <= 1600 && res.pixelHeight <= 1600, `Expected <=1600px, got ${res.pixelWidth}x${res.pixelHeight}`);
  assert.ok(res.dataUrl.startsWith("data:image/jpeg;base64,"));
  const buf = Buffer.from(res.dataUrl.replace(/^data:image\/jpeg;base64,/, ""), "base64");
  assert.ok(buf.length > 25000, `Unexpected tiny JPEG buffer: ${buf.length}`);
  // Check valid JPEG SOI + marker (FF D8 FF)
  assert.equal(buf[0], 0xff);
  assert.equal(buf[1], 0xd8);
  assert.equal(buf[2], 0xff);
  // Check redacted model does not contain memberId or affiliate wording
  const modelJson = JSON.stringify(res.model);
  assert.equal(modelJson.includes("1756640198"), false);
  assert.equal(modelJson.includes("联盟"), false);
});

test("multi-platform order sampling, length+prefix gating, invalid-order veto, memberId redaction, and bounded retries", async () => {
  // 1. Protocol test: Alimama "用户输入校验不通过，订单号查询有误" must NEVER mark hasRelation=true or leak memberId
  const invalidOrderSse = [
    'data:{"content":"+ **开始诊断**\\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **用户输入解析中**，订单号：3698452010388087；媒体memberId：1969360115；问题：订单丢单原因查询\\n","type":"MESSAGE_TEXT"}',
    'data:{"content":"+ **用户输入校验不通过**，订单号查询有误3698452010388087，请检查订单号\\n","type":"MESSAGE_TEXT"}'
  ].join("\n");

  const parsedInvalid = protocol.parseAssistantSseStream(invalidOrderSse);
  assert.equal(parsedInvalid.hasRelation, false);
  assert.equal(parsedInvalid.invalidOrderNo, true);
  assert.equal(parsedInvalid.usefulItems.length, 0);
  const parsedJson = JSON.stringify(parsedInvalid);
  assert.equal(parsedJson.includes("1969360115"), false);
  assert.equal(/memberId/i.test(parsedJson), false);

  const invalidSummary = protocol.buildOrderLookupSummary({
    queriedOrderNos: ["3698452010388087"],
    orders: [],
    diagnoseMap: {
      "3698452010388087": {
        results: [{ status: "online", memberId: "1969360199", ...parsedInvalid }]
      }
    }
  });
  assert.equal(invalidSummary.invalidOrderNo, true);
  assert.equal(invalidSummary.lines[0].state, "invalid_order_no");
  assert.equal(JSON.stringify(invalidSummary).includes("1969360115"), false);

  // 2. Multi-platform feature sampling & length+prefix classification
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "multi-platform-guard-"));
  const configFile = path.join(tmpDir, "guard.json");
  let clockMs = new Date("2026-11-30T08:18:05+08:00").getTime();
  const sentMessages = [];
  let queryCalls = 0;
  let simulateInvalidOrderOn19 = false;
  let simulateUploadError = false;

  const guard = createTaobaoBindGuard({
    configFile,
    now: () => new Date(clockMs),
    imageSendDelayMs: 0,
    listRecentContacts: async () => [{ id: "c1", userName: "wx1" }],
    fetchYouChatOrders: async ({ orderType, keyword }) => {
      if (keyword) return [];
      if (orderType === 0) {
        return Array.from({ length: 12 }, (_, idx) => ({
          orderNo: idx < 6 ? `51278950080080728${String(idx).padStart(2, "0")}` : `33169803252030986${String(idx).padStart(2, "0")}`
        }));
      }
      if (orderType === 11) {
        return [
          { orderNo: "6931724210264702575" },
          { orderNo: "6931724210264702576" },
          { orderNo: "5029876543210987654" },
          { orderNo: "5029876543210987655" }
        ];
      }
      if (orderType === 1) {
        return [{ orderNo: "3698452010388087" }, { orderNo: "3698452010381457" }, { orderNo: "298371829310123" }];
      }
      if (orderType === 2) {
        return [{ orderNo: "261130-123456789012345" }];
      }
      if (orderType === 3) {
        return [{ orderNo: "25123456789012" }];
      }
      if (orderType === 12) {
        return [{ orderNo: "2612345678901234" }];
      }
      return [];
    },
    alimamaBridge: {
      async queryOrders({ orderNos }) {
        const no = orderNos[0];
        if (!no) return { orders: [] };
        queryCalls += 1;
        if (simulateInvalidOrderOn19) {
          return {
            success: true,
            queriedOrderNos: [no],
            orders: [],
            summary: {
              totalLines: 1,
              invalidOrderCount: 1,
              invalidOrderNo: true,
              lines: [{ orderNo: no, state: "invalid_order_no", mark: "×", reason: "非有效淘宝订单号（官方校验未通过）" }]
            }
          };
        }
        return {
          success: true,
          queriedOrderNos: [no],
          orders: [],
          summary: {
            totalLines: 1,
            diagnosedCount: 1,
            lines: [{ orderNo: no, state: "lost_reason", mark: "×", reason: "其他淘客通过淘礼金推广的订单" }]
          }
        };
      },
      async renderCertCard({ targetOrderNo }) {
        return { success: true, dataUrl: "data:image/jpeg;base64,/9j/4AAQ", model: { orderNo: targetOrderNo } };
      }
    },
    uploadChatImage: async (_cid, fileName) => {
      if (simulateUploadError) throw new Error("YouChat OSS upload timed out");
      return `https://qiniu.yunsert.com/${fileName}`;
    },
    sendChatMessage: async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    }
  });

  const sampleRes = await guard.sampleOrderPrefixes("test");
  assert.equal(sampleRes.success, true);
  assert.equal(sampleRes.addedByPlatform.taobao, 12);
  assert.equal(sampleRes.addedByPlatform.douyin, 4);
  assert.equal(sampleRes.addedByPlatform.jd, 3);
  assert.equal(sampleRes.addedByPlatform.pdd, 1);
  assert.deepEqual(sampleRes.prefixProfile.taobao.validLengths, [19]);

  // Exact customer incident: 16-digit JD order 3698452010388087 preceded by an old Taobao kouling MUST NOT classify as Taobao
  const incidentMsgs = [
    { msgId: "m0", direction: "incoming", msgSource: "0", content: "18:/! UETTLDoGxHV4Sury! CA1507", sortTime: clockMs - 10 * 60000 },
    { msgId: "m1", direction: "incoming", msgSource: "0", content: "3698452010388087", sortTime: clockMs - 5 * 60000 },
    { msgId: "m2", direction: "outgoing", isRobot: true, msgSource: "1", content: "[IMG]https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png[/IMG]", sortTime: clockMs }
  ];
  const jdVerdict = guard.classifyCandidateOrder("3698452010388087", incidentMsgs, 1);
  assert.equal(jdVerdict.isTaobao, false);
  assert.equal(jdVerdict.platformKey, "jd");

  // Same 33* prefix at length 16 vs length 19: 16:33 is NOT Taobao; 19:33 IS Taobao
  assert.equal(guard.classifyCandidateOrder("3312345678901234").isTaobao, false);
  assert.equal(guard.classifyCandidateOrder("3316980325203098686").isTaobao, true);

  // Sampled Douyin 19:50 (502*) is disambiguated as Douyin, never Taobao
  const dy50Verdict = guard.classifyCandidateOrder("5021234567890123456");
  assert.equal(dy50Verdict.isTaobao, false);
  assert.equal(dy50Verdict.platformKey, "douyin");

  // Running inspectContactMessages on incidentMsgs must skip Taobao query and send 0 messages
  const incidentRes = await guard.inspectContactMessages(
    { id: "1110", nickName: "利红", userName: "wx_lihong", accountId: "2" },
    incidentMsgs
  );
  assert.equal(incidentRes.results[0].status, "skipped_non_taobao");
  assert.equal(queryCalls, 0);
  assert.equal(sentMessages.length, 0);

  // 3. Gate 2 veto: even if a 19-digit order passes Gate 1, Alimama invalid_order_no vetoes sending
  simulateInvalidOrderOn19 = true;
  const vetoRes = await guard.inspectContactMessages(
    { id: "1111", nickName: "测校验拦截", userName: "wx_veto", accountId: "2" },
    [
      { msgId: "v1", direction: "incoming", msgSource: "0", content: "5199999999999999999", sortTime: clockMs - 5 * 60000 },
      { msgId: "v2", direction: "outgoing", isRobot: true, msgSource: "1", content: "[IMG]https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png[/IMG]", sortTime: clockMs }
    ]
  );
  assert.equal(vetoRes.results[0].status, "skipped_invalid_order_no");
  assert.equal(queryCalls, 1);
  assert.equal(sentMessages.length, 0);

  // 4. Bounded error retry: when sendReasonText is off, transient OSS timeout backs off and halts permanently after 2 failures
  guard.saveSettings({ sendReasonText: false, sendCertImage: true });
  simulateInvalidOrderOn19 = false;
  simulateUploadError = true;
  const errMsgs = [
    { msgId: "e1", direction: "incoming", msgSource: "0", content: "5188888888888888888", sortTime: clockMs - 5 * 60000 },
    { msgId: "e2", direction: "outgoing", isRobot: true, msgSource: "1", content: "[IMG]https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png[/IMG]", sortTime: clockMs }
  ];
  const errAttempt1 = await guard.inspectContactMessages({ id: "1112", nickName: "超时测试", userName: "wx_err" }, errMsgs);
  assert.equal(errAttempt1.results[0].status, "error");
  // Within 90s backoff -> skipped without calling bridge
  clockMs += 35 * 1000;
  const errBackoff = await guard.inspectContactMessages({ id: "1112", nickName: "超时测试", userName: "wx_err" }, errMsgs);
  assert.equal(errBackoff.results[0].status, "retry_backoff");
  // Past 90s backoff -> 2nd failure halts trigger permanently
  clockMs += 65 * 1000;
  const errAttempt2 = await guard.inspectContactMessages({ id: "1112", nickName: "超时测试", userName: "wx_err" }, errMsgs);
  assert.equal(errAttempt2.results[0].status, "error_halted");
  const errAttempt3 = await guard.inspectContactMessages({ id: "1112", nickName: "超时测试", userName: "wx_err" }, errMsgs);
  assert.equal(errAttempt3.results[0].status, "already_processed");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("taobao-bind-guard resolves Taobao 3316* vs Meituan 3301* hierarchical conflict, preserves stratified buckets, and redacts standalone 联盟", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-3316-3301-"));
  const configFile = path.join(tmpDir, "guard.json");
  const clockMs = new Date("2026-11-30T13:19:33+08:00").getTime();

  const sentMessages = [];
  const guard = createTaobaoBindGuard({
    configFile,
    now: () => new Date(clockMs),
    imageSendDelayMs: 0,
    fetchYouChatOrders: async () => [],
    alimamaBridge: {
      async queryOrders({ orderNos }) {
        return {
          success: true,
          queriedOrderNos: orderNos,
          orders: [],
          summary: {
            totalLines: 1,
            diagnosedCount: 1,
            lines: [{ orderNo: orderNos[0], state: "lost_reason", mark: "×", reason: "因最后点击归因在直播侧，故联盟不予结算佣金" }]
          }
        };
      },
      async renderCertCard({ targetOrderNo }) {
        return { success: true, dataUrl: "data:image/jpeg;base64,/9j/4AAQ", model: { orderNo: targetOrderNo } };
      }
    },
    uploadChatImage: async (_cid, fileName) => `https://qiniu.yunsert.com/${fileName}`,
    sendChatMessage: async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    }
  });

  // 1. Feed 10 Taobao 3316* orders followed by a massive burst of 200 Taobao 5127* orders
  guard.recordObservedOrders("taobao", Array.from({ length: 10 }, (_, i) => `33166090580410088${String(i).padStart(2, "0")}`));
  guard.recordObservedOrders("taobao", Array.from({ length: 200 }, (_, i) => `5127895008008072${String(i).padStart(3, "0")}`));

  // 2. Feed real Meituan 3301* orders (which collide at 2 digits "19:33" with Taobao 3316*)
  guard.recordObservedOrders("meituan", [
    "3301677263634632973",
    "3301680062935323547",
    "3301680382024907409",
    "3301681013634632973"
  ]);

  const status = guard.getStatus();
  assert.ok(status.prefixProfile.taobao.lenPrefix3.includes("19:331"), "Stratified retention must keep Taobao 19:331 despite 5127* burst");
  assert.ok(status.prefixProfile.taobao.lenPrefix2.includes("19:33"), "Taobao 19:33 must remain protected by 19:331 sub-shard");
  assert.ok(status.prefixProfile.meituan.lenPrefix3.includes("19:330"));

  // Verify classification even without prior 331* history vs with stratified history
  const tb3316 = guard.classifyCandidateOrder("3316609058041008869");
  assert.equal(tb3316.isTaobao, true);
  assert.equal(tb3316.platformKey, "taobao");

  const mt3301 = guard.classifyCandidateOrder("3301677263634632973");
  assert.equal(mt3301.isTaobao, false);
  assert.equal(mt3301.platformKey, "meituan");

  // Exact 兔小姐 trigger replays cleanly -> queries Alimama & sends card + sanitized reply (zero standalone "联盟")
  guard.saveSettings({ sendCertImage: true });
  const res = await guard.inspectContactMessages(
    { id: "5765", nickName: "兔小姐", userName: "wx_tu", accountId: "2" },
    [
      { msgId: "t1", direction: "incoming", msgSource: "0", content: "3316609058041008869", sortTime: clockMs - 5 * 60000 },
      { msgId: "t2", direction: "outgoing", isRobot: true, msgSource: "1", content: "https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png", sortTime: clockMs }
    ]
  );
  assert.equal(res.results[0].handled, true);
  assert.equal(res.results[0].status, "sent");
  assert.equal(sentMessages.length, 2);
  assert.equal(sentMessages[0].content.includes("联盟"), false);
  assert.equal(sentMessages[0].content.includes("平台不予结算佣金"), true);

  // Also test protocol distillShortReason directly for standalone 联盟
  assert.equal(
    protocol.distillShortReason("经核实，该订单为淘宝直播间成交订单，因最后点击归因在直播侧，故联盟不予结算佣金"),
    "经核实，该订单为淘宝直播间成交订单，因最后点击归因在直播侧，故平台不予结算佣金"
  );

  // Edge case: even if live Taobao cache has ONLY 5127* (0 live 331* entries), baseline 19:331 still protects Taobao 3316* from Meituan 3301*
  const coldConfigFile = path.join(tmpDir, "guard-cold.json");
  const coldGuard = createTaobaoBindGuard({ configFile: coldConfigFile, now: () => new Date(clockMs) });
  coldGuard.recordObservedOrders("taobao", Array.from({ length: 15 }, (_, i) => `5127895008008072${String(i).padStart(3, "0")}`));
  coldGuard.recordObservedOrders("meituan", ["3301677263634632973", "3301680062935323547", "3301680382024907409", "3301681013634632973"]);
  assert.equal(coldGuard.classifyCandidateOrder("3316609058041008869").isTaobao, true);
  assert.equal(coldGuard.classifyCandidateOrder("3301677263634632973").platformKey, "meituan");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("taobao-bind-guard degrades gracefully to text-only diagnosis when OSS upload or cert render fails", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bind-guard-fallback-"));
  const sentMessages = [];
  const clockMs = Date.UTC(2026, 11, 1, 1, 7, 0);

  const mockBridge = {
    async queryOrders({ orderNos }) {
      const no = orderNos[0];
      return {
        orders: [],
        summary: {
          invalidOrderNo: false,
          lines: [{ orderNo: no, state: "lost_reason", reason: "其他淘客通过淘礼金推广的订单" }]
        }
      };
    },
    async renderCertCard({ targetOrderNo }) {
      if (targetOrderNo === "5127895008008072999") {
        throw new Error("canvas render crashed");
      }
      return { dataUrl: "data:image/jpeg;base64,ZmFrZWRhdGE=", mimeType: "image/jpeg" };
    }
  };

  const guard = createTaobaoBindGuard({
    configFile: path.join(tmpDir, "guard.json"),
    alimamaBridge: mockBridge,
    imageSendDelayMs: 0,
    now: () => new Date(clockMs),
    uploadChatImage: async () => {
      throw new Error("OSS upload timed out after 7s");
    },
    sendChatMessage: async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    }
  });
  guard.saveSettings({ sendCertImage: true });

  // Case 1: OSS timeout still sends clean text-only diagnosis without promising a non-existent image
  const resOssFail = await guard.inspectContactMessages(
    { id: "1796", nickName: "😄", userName: "wx_1796", accountId: "2" },
    [
      { msgId: "o1", direction: "incoming", msgSource: "0", content: "3317042893026082378", sortTime: clockMs - 5 * 60000 },
      { msgId: "o2", direction: "outgoing", isRobot: true, msgSource: "1", content: "https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png", sortTime: clockMs }
    ]
  );
  assert.equal(resOssFail.results[0].handled, true);
  assert.equal(resOssFail.results[0].status, "sent_text_only");
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].contentType, 0);
  assert.ok(sentMessages[0].content.includes("其他淘客通过淘礼金推广的订单"));
  assert.equal(sentMessages[0].content.includes("下方诊断"), false);

  // Case 2: Card render failure also sends text-only diagnosis
  const resRenderFail = await guard.inspectContactMessages(
    { id: "1797", nickName: "测试", userName: "wx_1797", accountId: "2" },
    [
      { msgId: "r1", direction: "incoming", msgSource: "0", content: "5127895008008072999", sortTime: clockMs - 5 * 60000 },
      { msgId: "r2", direction: "outgoing", isRobot: true, msgSource: "1", content: "https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png", sortTime: clockMs }
    ]
  );
  assert.equal(resRenderFail.results[0].handled, true);
  assert.equal(resRenderFail.results[0].status, "sent_text_only");
  assert.equal(sentMessages.length, 2);
  assert.equal(guard.getStatus().stats.sentTextOnlyCount, 2);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("alimama-bridge verifyBridgeAuth accepts X-Alimama-Bridge-Key, Bearer token, and query bridgeKey", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bridge-auth-"));
  const bridge = createAlimamaBridge({
    configFile: path.join(tmpDir, "alimama-bridge.json"),
    apiPort: 5179,
    publicApiBaseUrl: "https://ali.example.com"
  });
  bridge.saveConfig({ bridgeKey: "secret-key-123" });

  assert.equal(bridge.verifyBridgeAuth({ headers: {} }, new URL("http://localhost:5179/local/alimama/status")).ok, false);
  assert.equal(bridge.verifyBridgeAuth({ headers: { "x-alimama-bridge-key": "secret-key-123" } }, new URL("http://localhost:5179/local/alimama/status")).ok, true);
  assert.equal(bridge.verifyBridgeAuth({ headers: { authorization: "Bearer secret-key-123" } }, new URL("http://localhost:5179/api/accounts")).ok, true);
  assert.equal(bridge.verifyBridgeAuth({ headers: {} }, new URL("http://localhost:5179/api/accounts?bridgeKey=secret-key-123")).ok, true);

  const status = bridge.getStatus();
  assert.equal(status.apiPort, 5179);
  assert.equal(status.publicApiBaseUrl, "https://ali.example.com");

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("alimama-bridge supports dual-stack public URL list failover (IPv4 -> IPv6) with bridgeKey", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bridge-failover-"));
  const seenCalls = [];
  const bridge = createAlimamaBridge({
    configFile: path.join(tmpDir, "alimama-bridge.json"),
    apiPort: 5179,
    publicApiBaseUrl: "https://ai.444s.cn:8001",
    publicApiIpv6Url: "https://ai.xmmhsj.cn:8001",
    fetchImpl: async (url, init = {}) => {
      seenCalls.push({ url, key: init?.headers?.["x-alimama-bridge-key"] || "" });
      if (url.startsWith("https://ai.444s.cn:8001")) {
        throw new Error("IPv4 unreachable");
      }
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({
            success: true,
            source: "docker_cookie",
            orders: [{ orderNo: "5127895008008072111", title: "测试商品", amount: "39.90" }]
          });
        },
        async json() {
          return {
            success: true,
            accounts: [{ id: "acc-1", label: "云秘优选", status: "online" }]
          };
        }
      };
    }
  });

  bridge.saveConfig({
    localHelperUrl: "https://ai.444s.cn:8001, https://ai.xmmhsj.cn:8001",
    bridgeKey: "dual-key-99"
  });
  assert.equal(bridge.getStatus().localHelperUrl, "https://ai.444s.cn:8001,https://ai.xmmhsj.cn:8001");
  assert.equal(bridge.getStatus().publicApiIpv6Url, "https://ai.xmmhsj.cn:8001");

  const probed = await bridge.getStatusAsync({ probeLocal: true });
  assert.equal(probed.localDirectOnline, true);
  assert.equal(probed.activeHelperUrl, "https://ai.xmmhsj.cn:8001");

  const queried = await bridge.queryOrders({ orderNo: "5127895008008072111" });
  assert.equal(queried.orders.length, 1);
  assert.ok(seenCalls.some((c) => c.url === "https://ai.xmmhsj.cn:8001/api/orders/query" && c.key === "dual-key-99"));

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("taobao-bind-guard defaults to text-only diagnosis without rendering or uploading cert images", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bind-guard-textonly-"));
  const sentMessages = [];
  const clockMs = Date.UTC(2026, 11, 1, 7, 46, 0);
  let renderCalls = 0;
  let uploadCalls = 0;

  const mockBridge = {
    async queryOrders({ orderNos }) {
      const no = orderNos[0];
      return {
        orders: [],
        summary: {
          invalidOrderNo: false,
          lines: [{ orderNo: no, state: "lost_reason", reason: "其他淘客通过淘礼金推广的订单" }]
        }
      };
    },
    async renderCertCard() {
      renderCalls += 1;
      throw new Error("renderCertCard should not be called in text-only default mode");
    }
  };

  const guard = createTaobaoBindGuard({
    configFile: path.join(tmpDir, "guard.json"),
    alimamaBridge: mockBridge,
    imageSendDelayMs: 0,
    now: () => new Date(clockMs),
    uploadChatImage: async () => {
      uploadCalls += 1;
      throw new Error("uploadChatImage should not be called in text-only default mode");
    },
    sendChatMessage: async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    }
  });

  assert.equal(guard.getStatus().settings.sendCertImage, false);

  const res = await guard.inspectContactMessages(
    { id: "2661", nickName: "Boom", userName: "wx_2661", accountId: "2" },
    [
      { msgId: "t1", direction: "incoming", msgSource: "0", content: "3316980325203098686", sortTime: clockMs - 5 * 60000 },
      { msgId: "t2", direction: "outgoing", isRobot: true, msgSource: "1", content: "https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png", sortTime: clockMs }
    ]
  );
  assert.equal(res.results[0].handled, true);
  assert.equal(res.results[0].status, "sent");
  assert.equal(res.results[0].textOnly, true);
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].contentType, 0);
  assert.ok(sentMessages[0].content.includes("其他淘客通过淘礼金推广的订单"));
  assert.equal(sentMessages[0].content.includes("下方诊断"), false);
  assert.equal(guard.getStatus().stats.sentTextOnlyCount, 1);
  assert.equal(guard.getStatus().stats.lastError, "");

  const retryRes = await guard.retryOrderSend({
    contactId: "2661",
    contactName: "Boom",
    accountId: "2",
    orderNo: "3316980325203098686"
  });
  assert.equal(retryRes.success, true);
  assert.equal(retryRes.textOnly, true);
  assert.equal(sentMessages.length, 2);
  assert.equal(sentMessages[1].contentType, 0);
  assert.equal(renderCalls, 0);
  assert.equal(uploadCalls, 0);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("taobao-bind-guard supports 3-way replyMode (text/image/both) and customizable template with [随机表情] & [随机字符|N]", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bind-guard-modes-"));
  const sentMessages = [];
  let clockMs = Date.UTC(2026, 11, 1, 8, 5, 0);

  const mockBridge = {
    async queryOrders({ orderNos }) {
      const no = orderNos[0];
      return {
        orders: [],
        summary: {
          invalidOrderNo: false,
          lines: [{ orderNo: no, state: "lost_reason", reason: "其他淘客通过淘礼金推广的订单" }]
        }
      };
    },
    async renderCertCard({ targetOrderNo }) {
      return { dataUrl: "data:image/jpeg;base64,ZmFrZWRhdGE=", mimeType: "image/jpeg", model: { orderNo: targetOrderNo } };
    }
  };

  const guard = createTaobaoBindGuard({
    configFile: path.join(tmpDir, "guard.json"),
    alimamaBridge: mockBridge,
    imageSendDelayMs: 0,
    now: () => new Date(clockMs),
    uploadChatImage: async (_cid, fileName) => `https://qiniu.yunsert.com/${fileName}`,
    sendChatMessage: async (msg) => {
      sentMessages.push(msg);
      return { success: true };
    }
  });

  const initSettings = guard.getStatus().settings;
  assert.equal(initSettings.replyMode, "text");
  assert.ok(initSettings.replyTemplate.includes("[随机表情]"));
  assert.ok(initSettings.replyTemplate.includes("[随机字符|5]"));

  // 1. Default "text" mode renders template with expanded emoji + 5 random chars + reason
  await guard.inspectContactMessages(
    { id: "2661", nickName: "Boom", userName: "wx_2661", accountId: "2" },
    [
      { msgId: "m1", direction: "incoming", msgSource: "0", content: "3316980325203098681", sortTime: clockMs - 5 * 60000 },
      { msgId: "m2", direction: "outgoing", isRobot: true, msgSource: "1", content: "https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png", sortTime: clockMs }
    ]
  );
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].contentType, 0);
  const textMsg = sentMessages[0].content;
  assert.equal(textMsg.includes("[随机表情]"), false);
  assert.equal(textMsg.includes("[随机字符"), false);
  assert.ok(textMsg.includes("3316980325203098681"));
  assert.ok(textMsg.includes("其他淘客通过淘礼金推广的订单"));
  assert.match(textMsg, /-----[A-Za-z0-9]{5}-----/);
  assert.ok(textMsg.includes("如仍有疑问，请回复：人工 ~"));

  // 2. Switch to "image" mode -> sends ONLY 1 message with contentType=1
  const imgCfg = guard.saveSettings({ replyMode: "image" });
  assert.equal(imgCfg.settings.replyMode, "image");
  assert.equal(imgCfg.settings.sendReasonText, false);
  assert.equal(imgCfg.settings.sendCertImage, true);
  clockMs += 60000;
  await guard.inspectContactMessages(
    { id: "2661", nickName: "Boom", userName: "wx_2661", accountId: "2" },
    [
      { msgId: "m3", direction: "incoming", msgSource: "0", content: "3316980325203098682", sortTime: clockMs - 5 * 60000 },
      { msgId: "m4", direction: "outgoing", isRobot: true, msgSource: "1", content: "https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png", sortTime: clockMs }
    ]
  );
  assert.equal(sentMessages.length, 2);
  assert.equal(sentMessages[1].contentType, 1);
  assert.match(sentMessages[1].content, /^https:\/\/qiniu\.yunsert\.com\/[0-9a-f]{32}\.jpg$/);

  // 3. Switch to "both" mode with custom template -> sends custom expanded text + image
  const bothCfg = guard.saveSettings({
    replyMode: "both",
    replyTemplate: "[随机表情]自定义 {orderNo}：{reason}\n===[随机字符|7]==="
  });
  assert.equal(bothCfg.settings.replyMode, "both");
  assert.equal(bothCfg.settings.sendReasonText, true);
  assert.equal(bothCfg.settings.sendCertImage, true);
  clockMs += 60000;
  await guard.inspectContactMessages(
    { id: "2661", nickName: "Boom", userName: "wx_2661", accountId: "2" },
    [
      { msgId: "m5", direction: "incoming", msgSource: "0", content: "3316980325203098683", sortTime: clockMs - 5 * 60000 },
      { msgId: "m6", direction: "outgoing", isRobot: true, msgSource: "1", content: "https://qiniu.yunsert.com/1e67c16aab15424eb6a8776443087c88.png", sortTime: clockMs }
    ]
  );
  assert.equal(sentMessages.length, 4);
  assert.equal(sentMessages[2].contentType, 0);
  assert.equal(sentMessages[2].content.includes("[随机"), false);
  assert.match(sentMessages[2].content, /^.+自定义 3316980325203098683：其他淘客通过淘礼金推广的订单\n===[A-Za-z0-9]{7}===$/);
  assert.equal(sentMessages[3].contentType, 1);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
