const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { appendCapture, summarizePollResponse } = require("../capture-log");
const policy = require("../public/signalr-policy");
const vm = require("node:vm");

test("a Basic-protected browser request preserves its YouChat login token through the proxy", async () => {
  const browserSource = fs.readFileSync(path.join(__dirname, "../public/app.js"), "utf8");
  const serverSource = fs.readFileSync(path.join(__dirname, "../server.js"), "utf8");
  const proxyContext = vm.createContext({});
  const proxyStart = serverSource.indexOf("const PROXY_STRIPPED_REQUEST_HEADERS =");
  const proxyEnd = serverSource.indexOf("\nfunction getAiChatCompletionsUrl(", proxyStart);
  vm.runInContext(serverSource.slice(proxyStart, proxyEnd), proxyContext);
  let checked = false;
  const browserContext = vm.createContext({
    state: { token: "YouChat test session" }, API_REQUEST_TIMEOUT_MS: 1000,
    apiPath: (value) => `/api${value}`, toFormData: (data) => data,
    parsePayload: JSON.parse, log: () => {}, summarize: (value) => value,
    fetchWithTimeout: async (url, options, _timeout, _label, consume) => {
      assert.equal(url, "/api/Contact/GetContactList");
      assert.equal(options.headers.Authorization, undefined);
      const upstream = proxyContext.sanitizeProxyRequestHeaders({
        authorization: "Basic ingress-credentials",
        "x-youchat-authorization": options.headers["X-YouChat-Authorization"],
        connection: "keep-alive", host: "proxy.example"
      });
      assert.equal(upstream.authorization, "YouChat test session");
      assert.equal(upstream["x-youchat-authorization"], undefined);
      assert.equal(upstream.connection, undefined);
      assert.equal(upstream.host, undefined);
      checked = true;
      return consume({ ok: true, status: 200, text: async () => '{"success":true}' });
    }
  });
  const browserStart = browserSource.indexOf("async function api(");
  const browserEnd = browserSource.indexOf("\nfunction toFormData(", browserStart);
  vm.runInContext(browserSource.slice(browserStart, browserEnd), browserContext);
  assert.equal((await browserContext.api("/Contact/GetContactList")).success, true);
  assert.ok(checked);
  assert.equal(proxyContext.sanitizeProxyRequestHeaders({ authorization: "legacy session" }).authorization, "legacy session");
});

test("successful polls retain counts but omit customer bodies; failures remain available", () => {
  const buffer = Buffer.from(JSON.stringify({ success: true, data: { list: [{ message: "private" }], total: 9000 } }));
  const result = JSON.parse(summarizePollResponse("/api/Contact/GetContactList?p=1", buffer, 200));
  assert.deepEqual(result.data, { count: 1, total: 9000 });
  assert.equal(JSON.stringify(result).includes("private"), false);
  assert.equal(result.responseBytes, buffer.length);
  for (const [url, body, status] of [
    ["/api/Contact/GetContactList", { success: false, message: "DB offline" }, 200],
    ["/api/Contact/GetContactList", { success: true, data: false, message: "Query failed" }, 200],
    ["/api/Contact/GetContactList", { success: true }, 500],
    ["/api/ChatContent/SendMsg", { success: true }, 200]
  ]) assert.equal(summarizePollResponse(url, Buffer.from(JSON.stringify(body)), status), null);
  assert.equal(summarizePollResponse("/api/Contact/GetContactList", Buffer.from("invalid"), 200), null);
  assert.equal(JSON.parse(summarizePollResponse("/api/Contact/GetContactList", Buffer.from('{"success":true,"data":null}'), 200)).data, null);
});

test("capture rotation is bounded, ordered, and leaves oversized legacy evidence intact", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "youchat-log-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "api-capture.ndjson");
  for (let i = 0; i < 20; i += 1) appendCapture(file, { i, text: "x".repeat(30) }, 70, 3);
  assert.equal(fs.readdirSync(dir).length, 4);
  for (let i = 0; i < 4; i += 1) {
    const item = i ? `${file}.${i}` : file;
    assert.equal(JSON.parse(fs.readFileSync(item)).i, 19 - i);
    assert.ok(fs.statSync(item).size <= 70);
  }
  fs.writeFileSync(file, "legacy".repeat(100));
  appendCapture(file, { i: 21 }, 70, 3);
  const legacy = fs.readdirSync(dir).find((name) => name.includes(".legacy-"));
  assert.equal(fs.readFileSync(path.join(dir, legacy), "utf8"), "legacy".repeat(100));
});

test("SignalR accepts only backend Int32 account IDs, never global IDs or login names", () => {
  for (const invalid of ["1556504756803862529", "2074080649250992130", "Boom", "", null, 0, -1, "2e3", "2.1", "2147483648", {}]) {
    assert.equal(policy.normalizeAccountId(invalid), "", String(invalid));
  }
  assert.equal(policy.normalizeAccountId(" 2 "), "2");
  assert.equal(policy.normalizeAccountId(2147483647), "2147483647");
  assert.ok(policy.keepAliveMs < 30000);
});

test("known hub notifications record metadata without forwarding message bodies", () => {
  const handlers = new Map();
  const received = [];
  policy.observe({ on: (name, fn) => handlers.set(name.toLowerCase(), fn) }, (...args) => received.push(args));
  for (const name of ["msgnotice", "allmsgnotice", "timeoutnotice", "accessin"]) {
    assert.ok(handlers.has(name));
    handlers.get(name)({ customer: "private" });
  }
  assert.equal(received.length, 4);
  assert.ok(received.every((args) => args.length === 1 && typeof args[0] === "string"));
});

test("server upload paths map native Tencent COS and Qiniu multipart fields", () => {
  const config = { txHostUrl: "https://example.cos.ap-shanghai.myqcloud.com", txPolicy: "policy",
    txQak: "access-id", txQkeyTime: "100;200", txQsignature: "signature" };
  for (const [file, builder] of [["server.js", "buildOssFormData"], ["lib/oss-uploader.js", "extractOssFieldEntries"]]) {
    if (builder === "extractOssFieldEntries") {
      const { extractOssFieldEntries } = require("../lib/oss-uploader");
      assert.deepEqual(Object.fromEntries(extractOssFieldEntries(config, "test.png")), {
        key: "test.png", policy: "policy", "q-sign-algorithm": "sha1", "q-ak": "access-id",
        "q-key-time": "100;200", "q-signature": "signature", success_action_status: "200"
      });
      assert.deepEqual(Object.fromEntries(extractOssFieldEntries({ qnToken: "test-token" }, "test.png")), {
        key: "test.png", token: "test-token"
      });
      continue;
    }
    const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    const first = (...values) => values.find((value) => value !== undefined && value !== null && value !== "");
    const context = vm.createContext({ FormData, Blob, firstNonEmpty: first, firstValue: first, normalizeUploadEndpoint: (value) => value });
    for (const name of [builder, "extractUploadEndpoint"]) {
      const start = source.indexOf(`function ${name}(`);
      const end = source.indexOf("\nfunction ", start + 1);
      assert.ok(start >= 0 && end > start);
      vm.runInContext(source.slice(start, end), context);
    }
    assert.equal(context.extractUploadEndpoint(config), config.txHostUrl);
    const build = (cfg) => context[builder](cfg, "test.png", "test.png", "image/png", Buffer.from("test"));
    const cos = build(config);
    for (const [name, value] of Object.entries({ key: "test.png", policy: "policy", "q-sign-algorithm": "sha1",
      "q-ak": "access-id", "q-key-time": "100;200", "q-signature": "signature", success_action_status: "200" })) {
      assert.equal(cos.get(name), value, `${file}: ${name}`);
    }
    assert.equal(cos.has("OSSAccessKeyId"), false);
    assert.equal(cos.get("file").name, "test.png");
    const qiniu = build({ qnToken: "test-token" });
    assert.equal(qiniu.get("token"), "test-token");
    assert.equal(qiniu.has("q-signature"), false);
  }
});

test("storage arrears surface as an actionable error, not a generic network failure", () => {
  const source = fs.readFileSync(path.join(__dirname, "../server.js"), "utf8");
  const start = source.indexOf("function describeOssUploadFailure(");
  const end = source.indexOf("\nfunction ", start + 1);
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end), context);
  assert.match(context.describeOssUploadFailure(451, '<Message>account is arrears, recharge</Message>'), /欠费/);
  assert.match(context.describeOssUploadFailure(403, 'AccessDenied'), /403/);
});

test("campaign guide uploads the compressed JPEG with matching name and MIME", async () => {
  const source = fs.readFileSync(path.join(__dirname, "../server.js"), "utf8");
  const start = source.indexOf("async function ensureCampaignGuideUploaded(");
  const end = source.indexOf("\nfunction waitCampaign", start);
  let uploaded = false;
  const context = vm.createContext({
    DEFAULT_API_BASE: "test", CAMPAIGN_GUIDE_FILE: "guide.png", CAMPAIGN_GUIDE_UPLOAD_FILE: "guide.jpg",
    OSS_UPLOAD_TIMEOUT_MS: 60000, crypto: { randomBytes: () => ({ toString: () => "random" }) },
    fs: { existsSync: () => true, readFileSync: (file) => { assert.equal(file, "guide.jpg"); return Buffer.from("jpeg"); } },
    postYouChatApi: async (url, data) => { assert.equal(data.fileName, "campaign-influencer-floor-random.jpg"); return {}; },
    getPayloadData: () => ({}), extractUploadEndpoint: () => "https://storage.test", buildOssObjectKey: (_, file) => file,
    buildOssFormData: (_, key, name, mime) => { assert.equal(key, name); assert.equal(mime, "image/jpeg"); return "form"; },
    fetchWithTimeout: async () => { uploaded = true; return { ok: true, text: async () => "{}" }; },
    parseMaybeJson: JSON.parse, firstNonEmpty: (...args) => args.find(Boolean), extractUploadedUrl: () => "https://storage.test/guide.jpg"
  });
  vm.runInContext(source.slice(start, end), context);
  const state = {};
  assert.equal(await context.ensureCampaignGuideUploaded(state, 48), "https://storage.test/guide.jpg");
  assert.ok(uploaded);
  assert.equal(state.guideImageUrl, "https://storage.test/guide.jpg");
  assert.ok(fs.statSync(path.join(__dirname, "../public/assets/campaign-influencer-floor-guide-upload.jpg")).size < 700 * 1024);
});

test("oss-uploader uses fresh sockets, fails over from stalled Qiniu endpoint, fast-fails 451 arrears, and recovers 614", async (t) => {
  const http = require("node:http");
  const { uploadOssWithFailover, buildOssEndpointCandidates } = require("../lib/oss-uploader");

  // Candidate list includes Qiniu z0 failover clusters cleanly
  const qiniuCandidates = buildOssEndpointCandidates("https://upload.qiniup.com/", { qnToken: "tok" });
  assert.equal(qiniuCandidates[0], "https://up-z0.qiniup.com/");
  assert.ok(qiniuCandidates.every((url) => url.startsWith("https:")));
  assert.ok(qiniuCandidates.includes("https://upload-z0.qiniup.com/"));
  assert.ok(qiniuCandidates.includes("https://up-z0.qiniup.com/"));

  // Server 1 stalls completely; Server 2 accepts multipart payload and echoes uploaded key
  let server1Hits = 0;
  let server2Body = Buffer.alloc(0);
  const openSockets = new Set();
  const s1 = http.createServer((req, _res) => {
    server1Hits += 1;
    req.resume();
    // Intentionally never respond to simulate hung Qiniu VIP
  });
  s1.on("connection", (sock) => {
    openSockets.add(sock);
    sock.once("close", () => openSockets.delete(sock));
  });

  let server2Mode = "ok";
  const s2 = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      server2Body = Buffer.concat(chunks);
      if (server2Mode === "451") {
        res.writeHead(451, { "Content-Type": "application/xml" });
        res.end("<Message>account is arrears</Message>");
        return;
      }
      if (server2Mode === "614") {
        res.writeHead(614, { "Content-Type": "application/json" });
        res.end('{"error":"file exists"}');
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"hash":"ok","key":"abc.jpg"}');
    });
  });

  await Promise.all([
    new Promise((resolve) => s1.listen(0, "127.0.0.1", resolve)),
    new Promise((resolve) => s2.listen(0, "127.0.0.1", resolve))
  ]);
  t.after(() => {
    for (const sock of openSockets) sock.destroy();
    s1.close();
    s2.close();
  });

  const u1 = `http://127.0.0.1:${s1.address().port}/`;
  const u2 = `http://127.0.0.1:${s2.address().port}/`;

  // 1. Stalled server 1 times out fast -> fails over to server 2 -> succeeds
  const resOk = await uploadOssWithFailover({
    primaryEndpoint: u1,
    endpointsOverride: [u1, u2],
    config: { qnToken: "tok-1" },
    objectKey: "abc.jpg",
    fileName: "abc.jpg",
    contentType: "image/jpeg",
    buffer: Buffer.from("JPEGDATA"),
    attemptTimeoutMs: 250,
    totalTimeoutMs: 5000
  });
  assert.equal(server1Hits, 1);
  assert.equal(resOk.ok, true);
  assert.equal(resOk.status, 200);
  assert.equal(resOk.attempts.length, 2);
  assert.ok(server2Body.toString("utf8").includes("tok-1"));
  assert.ok(server2Body.toString("utf8").includes("JPEGDATA"));

  // 2. HTTP 451 billing arrears fast-fails on first hit without retrying next endpoint
  server2Mode = "451";
  const res451 = await uploadOssWithFailover({
    primaryEndpoint: u2,
    endpointsOverride: [u2, u1],
    config: { txHostUrl: u2, txPolicy: "p", txQak: "k", txQkeyTime: "1;2", txQsignature: "s" },
    objectKey: "cos.jpg",
    fileName: "cos.jpg",
    contentType: "image/jpeg",
    buffer: Buffer.from("COS"),
    attemptTimeoutMs: 500
  });
  assert.equal(res451.ok, false);
  assert.equal(res451.status, 451);
  assert.equal(res451.retryable, false);
  assert.equal(res451.attempts.length, 1);

  // 3. Qiniu HTTP 614 ("file exists") recovers when verifyExistingUrl confirms object is live
  server2Mode = "614";
  const res614 = await uploadOssWithFailover({
    primaryEndpoint: u2,
    endpointsOverride: [u2],
    config: { qnToken: "tok-614" },
    objectKey: "abc.jpg",
    fileName: "abc.jpg",
    contentType: "image/jpeg",
    buffer: Buffer.from("JPEGDATA"),
    verifyExistingUrl: async () => true
  });
  assert.equal(res614.ok, true);
  assert.equal(res614.status, 200);
});

test("toWeChatCompatibleOssUrl converts qiniu.yunsert.com HTTPS to HTTP and warmUpOssPublicUrl retries until edge ready", async (t) => {
  const http = require("node:http");
  const { toWeChatCompatibleOssUrl, warmUpOssPublicUrl } = require("../lib/oss-uploader");

  assert.equal(
    toWeChatCompatibleOssUrl("https://qiniu.yunsert.com/bd1a0730.jpg"),
    "http://qiniu.yunsert.com/bd1a0730.jpg"
  );
  assert.equal(
    toWeChatCompatibleOssUrl("https://other-cdn.example.com/a.jpg"),
    "https://other-cdn.example.com/a.jpg"
  );

  let hits = 0;
  const edge = http.createServer((req, res) => {
    hits += 1;
    if (hits === 1) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end('{"error":"not synced yet"}');
      return;
    }
    res.writeHead(206, { "Content-Type": "image/jpeg" });
    res.end(Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
  });
  await new Promise((resolve) => edge.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => edge.close(resolve)));

  const port = edge.address().port;
  const ok = await warmUpOssPublicUrl(`http://127.0.0.1:${port}/test.jpg`, {
    retryDelaysMs: [20, 40],
    timeoutMs: 1000
  });
  assert.equal(ok, true);
  assert.equal(hits, 2);
});

test("image upload does not submit an unavailable CDN URL or retry through the browser", async () => {
  const serverSource = fs.readFileSync(path.join(__dirname, "../server.js"), "utf8");
  const start = serverSource.indexOf("async function handleOssUpload(");
  const end = serverSource.indexOf("\nfunction describeOssUploadFailure(", start);
  let serverResponse;
  const config = { qnDomain: "https://qiniu.yunsert.com" };
  const server = vm.createContext({
    Buffer, CHAT_IMAGE_UPLOAD_BUDGET_MS: 45000, CHAT_IMAGE_UPLOAD_ATTEMPT_MS: 18000,
    readBody: async () => Buffer.from(JSON.stringify({ config, objectKey: "test.jpg", base64: "aW1hZ2U=" })),
    sendJson: (_, status, payload) => { serverResponse = { status, payload }; },
    extractUploadEndpoint: () => "https://up-z0.qiniup.com/", firstNonEmpty: (...items) => items.find(Boolean),
    joinUrl: (base, key) => `${base}/${key}`, parseMaybeJson: JSON.parse,
    extractUploadedUrl: (_, base, key) => `${base}/${key}`, getUploadEndpointHost: () => "up-z0.qiniup.com",
    warmUpOssPublicUrl: async () => false, toWeChatCompatibleOssUrl: () => { throw new Error("unexpected public URL"); },
    uploadOssWithFailover: async () => ({ ok: true, status: 200, text: '{"key":"test.jpg"}' }),
    captureApi: () => {}, summarizeUploadConfig: () => ({}), trimCaptureText: (text) => text
  });
  vm.runInContext(serverSource.slice(start, end), server);
  await server.handleOssUpload({ method: "POST", url: "/local/oss-upload" }, {});
  assert.equal(serverResponse.status, 502);
  assert.equal(serverResponse.payload.url, "");
  assert.equal(serverResponse.payload.warmed, false);

  const browserSource = fs.readFileSync(path.join(__dirname, "../public/app.js"), "utf8");
  const uploads = [];
  const browser = vm.createContext({
    IMAGE_CONFIG_TIMEOUT_MS: 6000, LOCAL_IMAGE_UPLOAD_TIMEOUT_MS: 52000,
    prepareImageForUpload: async (file) => file, createOssUploadFileName: () => "test.jpg",
    setSendingStage: () => {}, api: async () => ({ success: true, data: config }),
    getData: (payload) => payload.data, extractUploadEndpoint: server.extractUploadEndpoint,
    buildOssObjectKey: (_, name) => name, fileToBase64: async () => "aW1hZ2U=",
    log: () => {}, summarize: (item) => item, parsePayload: JSON.parse, getMessage: (item) => item.message,
    fetchWithTimeout: async (url, _options, timeout, _label, consume) => {
      uploads.push(url);
      assert.equal(timeout, 52000);
      return consume({ ok: false, text: async () => JSON.stringify(serverResponse.payload) });
    }
  });
  const uploadStart = browserSource.indexOf("async function uploadChatImage(");
  const uploadEnd = browserSource.indexOf("\nfunction fileToBase64(", uploadStart);
  vm.runInContext(browserSource.slice(uploadStart, uploadEnd), browser);
  await assert.rejects(browser.uploadChatImage({ name: "test.jpg", type: "image/jpeg" }, 42), /外网地址暂不可读取/);
  assert.deepEqual(uploads, ["/local/oss-upload"]);
});

test("oss-uploader recovers Qiniu object when upload timeout happens after persistence", async (t) => {
  const http = require("node:http");
  const { uploadOssWithFailover } = require("../lib/oss-uploader");
  const openSockets = new Set();
  const hungServer = http.createServer((req) => {
    req.resume();
    // Simulate Qiniu receiving body cleanly then stalling before sending HTTP 200
  });
  hungServer.on("connection", (sock) => {
    openSockets.add(sock);
    sock.once("close", () => openSockets.delete(sock));
  });
  await new Promise((resolve) => hungServer.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    for (const sock of openSockets) sock.destroy();
    hungServer.close();
  });

  const url = `http://127.0.0.1:${hungServer.address().port}/`;
  let verifiedKey = "";
  const result = await uploadOssWithFailover({
    primaryEndpoint: url,
    endpointsOverride: [url],
    config: { qnToken: "tok-timeout-recover" },
    objectKey: "recovered.jpg",
    fileName: "recovered.jpg",
    contentType: "image/jpeg",
    buffer: Buffer.from("JPEGDATA"),
    attemptTimeoutMs: 180,
    totalTimeoutMs: 2500,
    verifyExistingUrl: async (key) => {
      verifiedKey = key;
      return true;
    }
  });
  assert.equal(verifiedKey, "recovered.jpg");
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(result.publicUrlVerified, true);
  assert.match(result.text, /recoveredAfterTimeout/);
});

test("handleOssVerify blocks SSRF targets and returns WeChat-compatible HTTP URL only when warmed", async () => {
  const serverSource = fs.readFileSync(path.join(__dirname, "../server.js"), "utf8");
  const start = serverSource.indexOf("async function handleOssVerify(");
  const end = serverSource.indexOf("\nasync function handleOssUpload(", start);
  assert.ok(start >= 0 && end > start);

  let warmResult = true;
  let lastReply = null;
  let captured = null;
  let nextBody = {};
  const ctx = vm.createContext({
    Buffer,
    readBody: async () => Buffer.from(JSON.stringify(nextBody)),
    sendJson: (_, status, payload) => { lastReply = { status, payload }; },
    assertSafeExternalTarget: async (rawUrl) => {
      if (/127\.0\.0\.1/.test(rawUrl)) throw new Error("Blocked internal address");
      return new URL(rawUrl);
    },
    warmUpOssPublicUrl: async () => warmResult,
    toWeChatCompatibleOssUrl: (rawUrl) => rawUrl.replace(/^https:\/\/qiniu\.yunsert\.com/i, "http://qiniu.yunsert.com"),
    captureApi: (entry) => { captured = entry; }
  });
  vm.runInContext(serverSource.slice(start, end), ctx);

  nextBody = { url: "http://127.0.0.1:8080/secret.jpg", objectKey: "secret.jpg" };
  await ctx.handleOssVerify({ method: "POST", url: "/local/oss-verify" }, {});
  assert.equal(lastReply.status, 400);
  assert.match(lastReply.payload.message, /Blocked internal/);

  warmResult = false;
  nextBody = { url: "https://qiniu.yunsert.com/abc.jpg", objectKey: "abc.jpg", endpointHost: "up-z0.qiniup.com" };
  await ctx.handleOssVerify({ method: "POST", url: "/local/oss-verify" }, {});
  assert.equal(lastReply.status, 502);
  assert.equal(lastReply.payload.warmed, false);
  assert.equal(lastReply.payload.url, "");

  warmResult = true;
  await ctx.handleOssVerify({ method: "POST", url: "/local/oss-verify" }, {});
  assert.equal(lastReply.status, 200);
  assert.equal(lastReply.payload.warmed, true);
  assert.equal(lastReply.payload.url, "http://qiniu.yunsert.com/abc.jpg");
  assert.equal(captured.status, 200);
});

test("browser direct Qiniu upload verifies CDN via /local/oss-verify, fast-fails 451, never submits unverified CDN, and falls back to proxy on network error", async () => {
  const browserSource = fs.readFileSync(path.join(__dirname, "../public/app.js"), "utf8");
  const uploadStart = browserSource.indexOf("async function uploadChatImage(");
  const uploadEnd = browserSource.indexOf("\nfunction fileToBase64(", uploadStart);
  assert.ok(uploadStart >= 0 && uploadEnd > uploadStart);

  const qiniuConfig = {
    qnToken: "valid-qn-token",
    qnRegionUrl: "https://upload.qiniup.com",
    qnDomain: "https://qiniu.yunsert.com"
  };

  let xhrMode = "ok";
  let xhrTarget = "";
  let verifyResponse = {
    ok: true,
    status: 200,
    payload: { success: true, warmed: true, url: "http://qiniu.yunsert.com/test.jpg" }
  };
  let proxyResponse = {
    ok: true,
    status: 200,
    payload: { success: true, warmed: true, url: "http://qiniu.yunsert.com/proxy-test.jpg" }
  };
  let fetchedUrls = [];
  let stages = [];

  class MockFormData {
    constructor() { this.fields = []; }
    append(k, v, name) { this.fields.push([k, v, name]); }
  }
  class MockXHR {
    constructor() {
      this.upload = {};
      this.status = 0;
      this.responseText = "";
    }
    open(_method, url) { xhrTarget = url; }
    abort() {}
    send() {
      setTimeout(() => {
        if (xhrMode === "network_error") {
          this.onerror?.(new Error("network"));
          return;
        }
        if (xhrMode === "451") {
          this.status = 451;
          this.responseText = "<Message>account is arrears, recharge</Message>";
          this.onload?.();
          return;
        }
        this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 });
        this.upload.onload?.();
        this.status = 200;
        this.responseText = '{"hash":"h","key":"test.jpg"}';
        this.onload?.();
      }, 10);
    }
  }

  const browser = vm.createContext({
    FormData: MockFormData,
    XMLHttpRequest: MockXHR,
    setTimeout,
    clearTimeout,
    IMAGE_CONFIG_TIMEOUT_MS: 6000,
    LOCAL_IMAGE_UPLOAD_TIMEOUT_MS: 52000,
    DIRECT_IMAGE_UPLOAD_ATTEMPT_MS: 20000,
    DIRECT_IMAGE_UPLOAD_STALL_MS: 12000,
    OSS_VERIFY_TIMEOUT_MS: 10000,
    prepareImageForUpload: async (file) => file,
    createOssUploadFileName: () => "test.jpg",
    setSendingStage: (s) => { stages.push(s); },
    api: async () => ({ success: true, data: qiniuConfig }),
    getData: (payload) => payload.data,
    extractUploadEndpoint: () => "https://upload.qiniup.com/",
    buildOssObjectKey: (_, name) => name,
    fileToBase64: async () => "aW1hZ2U=",
    log: () => {},
    summarize: (item) => item,
    parsePayload: (t) => { try { return JSON.parse(t); } catch { return t; } },
    getMessage: (item) => item?.message || "",
    fetchWithTimeout: async (url, _options, _timeout, _label, consume) => {
      fetchedUrls.push(url);
      if (url === "/local/oss-verify") {
        return consume({ ok: verifyResponse.ok, text: async () => JSON.stringify(verifyResponse.payload) });
      }
      return consume({ ok: proxyResponse.ok, text: async () => JSON.stringify(proxyResponse.payload) });
    }
  });
  vm.runInContext(browserSource.slice(uploadStart, uploadEnd), browser);

  const file = { name: "test.jpg", type: "image/jpeg", size: 100 };

  // Case 1: Happy direct upload + verify
  const okUrl = await browser.uploadChatImage(file, 42);
  assert.equal(xhrTarget, "https://up-z0.qiniup.com/");
  assert.equal(okUrl, "http://qiniu.yunsert.com/test.jpg");
  assert.deepEqual(fetchedUrls, ["/local/oss-verify"]);
  assert.ok(stages.some((s) => /50%/.test(s)));

  // Case 2: Unwarmed CDN after direct upload does NOT submit URL or fall back to proxy
  fetchedUrls = [];
  verifyResponse = {
    ok: false,
    status: 502,
    payload: { success: false, warmed: false, url: "", message: "图片已上传，但外网地址暂不可读取，未提交给客户" }
  };
  await assert.rejects(browser.uploadChatImage(file, 42), /外网地址暂不可读取/);
  assert.deepEqual(fetchedUrls, ["/local/oss-verify"]);

  // Case 3: HTTP 451 billing arrears fast-fails immediately without verify or proxy
  fetchedUrls = [];
  xhrMode = "451";
  await assert.rejects(browser.uploadChatImage(file, 42), /欠费/);
  assert.deepEqual(fetchedUrls, []);

  // Case 4: XHR network error falls back once to /local/oss-upload
  fetchedUrls = [];
  xhrMode = "network_error";
  const fallbackUrl = await browser.uploadChatImage(file, 42);
  assert.equal(fallbackUrl, "http://qiniu.yunsert.com/proxy-test.jpg");
  assert.deepEqual(fetchedUrls, ["/local/oss-upload"]);
});

test("image submission requires a business acknowledgement and retains the original contact on a switch", async () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/app.js"), "utf8");
  const start = source.indexOf("async function sendChatContent(");
  const end = source.indexOf("\nfunction assertActiveContact(", start);
  let reply = { success: true, data: false };
  let calls = 0;
  const original = { id: 42, accountId: 2 };
  const browser = vm.createContext({
    state: { activeContact: { id: 99, accountId: 4 } }, IMAGE_SEND_TIMEOUT_MS: 10000,
    getContactId: (contact) => contact.id, getAccountId: (contact) => contact.accountId,
    toWeChatSendImageUrl: (url) => url, getData: (result) => result?.data,
    getMessage: (result) => result?.message, commitActiveContactFocusWatermark: () => assert.fail("wrong conversation"),
    api: async (route, payload, options) => {
      calls += 1;
      assert.equal(route, "/ChatContent/SendMsg");
      assert.equal(payload.contactId, original.id);
      assert.equal(payload.accountId, original.accountId);
      assert.equal(options.timeoutMs, 10000);
      if (reply instanceof Error) throw reply;
      return reply;
    }
  });
  vm.runInContext(source.slice(start, end), browser);
  const params = { content: "https://cdn.example/test.jpg", contentType: 1, contact: original };
  await assert.rejects(browser.sendChatContent(params), /未确认接收/);
  reply = new Error("request timed out");
  await assert.rejects(browser.sendChatContent(params), /提交结果未知/);
  reply = { success: true, data: true };
  assert.equal(await browser.sendChatContent(params), reply);
  assert.equal(calls, 3);
});
