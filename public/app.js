const DEFAULT_API_BASE = "http://192.168.9.83:18080/api";
const LEGACY_DEFAULT_API_BASES = new Set([
  "https://im.52youzai.com/api",
  "http://127.0.0.1:8080/api",
  "http://localhost:8080/api"
]);
const DEFAULT_AI_BASE_URL = "https://sub2.sn55.cn/";
// AI keys never live in frontend source (this repo is public). The real keys
// stay in gitignored config/ai-providers.json and are injected server-side by
// proxyAi/handleAiModels when the browser sends an empty key. Leave blank.
const DEFAULT_AI_API_KEY = "";
const DEFAULT_AI_MODEL = "gpt-5.4-mini";
const DEFAULT_AI_TEMPERATURE = 0.35;
const DEFAULT_AI_AUTH_TYPE = "bearer";
const AI_PROVIDER_STORAGE_KEY = "youchat.ai.provider";
const AI_PROVIDER_SETTINGS_STORAGE_KEY = "youchat.ai.providers";
const DEFAULT_AI_PROVIDER = "sub2";
const API_REQUEST_TIMEOUT_MS = 45000;
const LOCAL_IMAGE_UPLOAD_TIMEOUT_MS = 52000;
const DIRECT_IMAGE_UPLOAD_ATTEMPT_MS = 20000;
const DIRECT_IMAGE_UPLOAD_STALL_MS = 12000;
const OSS_VERIFY_TIMEOUT_MS = 10000;
const IMAGE_CONFIG_TIMEOUT_MS = 6000;
const IMAGE_SEND_TIMEOUT_MS = 10000;
const MAX_UPLOAD_IMAGE_EDGE = 1600;
const MAX_UPLOAD_IMAGE_BYTES = 320 * 1024;
const IMAGE_UPLOAD_JPEG_QUALITY = 0.84;
const IMAGE_UPLOAD_MIN_JPEG_QUALITY = 0.54;
const POST_SEND_REFRESH_DELAY_MS = 80;
const SIGNALR_KEEP_ALIVE_MS = window.YouChatSignalRPolicy.keepAliveMs;
const SIGNALR_START_TIMEOUT_MS = 12000;
const SERVER_SIGNALR_ONLINE_REFRESH_MS = 60000;
const RECONNECT_LOGIN_REDIRECT_MS = 300000;
const RECONNECT_LOG_LIMIT = 8;
const LOGIN_CONNECT_OPTIONS_TIMEOUT_MS = 10000;
const LOGIN_SOFT_AUTH_TIMEOUT_MS = 3500;
const LOGIN_STRICT_AUTH_TIMEOUT_MS = 12000;
const LOGIN_SIGNALR_WAIT_TIMEOUT_MS = 8000;
const AI_PRESETS = {
  sub2: {
    label: "sub2 中转",
    baseUrl: DEFAULT_AI_BASE_URL,
    apiKey: DEFAULT_AI_API_KEY,
    model: DEFAULT_AI_MODEL,
    authType: "bearer",
    temperature: DEFAULT_AI_TEMPERATURE,
    modelOptions: ["gpt-6-luna", "gpt-5.6-luna", "gpt-6-sol", "gpt-5.4-mini"]
  },
  deepseek: {
    label: "DeepSeek 官方",
    baseUrl: "https://api.deepseek.com",
    apiKey: "",
    model: "deepseek-v4-flash",
    authType: "bearer",
    temperature: DEFAULT_AI_TEMPERATURE,
    modelOptions: ["deepseek-v4-flash", "deepseek-v4-pro", "deepseek-chat", "deepseek-reasoner"]
  },
  codebuddy: {
    label: "CodeBuddy",
    baseUrl: "https://copilot.tencent.com/v2",
    apiKey: "",
    model: "deepseek-v3.1",
    authType: "x-api-key",
    temperature: DEFAULT_AI_TEMPERATURE,
    modelOptions: ["deepseek-v3.1", "deepseek-r1"]
  }
};
const ONLINE_SERVICE_URL = "https://work.weixin.qq.com/kfid/kfcac6535078c49e290";

const ORDER_DEVICE_TYPES = [
  { value: 0, label: "个微" },
  { value: 1, label: "企微" },
  { value: 2, label: "公众号" },
  { value: 3, label: "新公众号" }
];

const ORDER_TYPES = [
  { value: 0, label: "淘宝" },
  { value: 1, label: "京东" },
  { value: 2, label: "拼多多" },
  { value: 3, label: "唯品会" },
  { value: 4, label: "美团" },
  { value: 5, label: "饿了么" },
  { value: 11, label: "抖音" },
  { value: 12, label: "快手" }
];

const SKILL_CATEGORY_CURRENT = "__current__";
const SKILL_CATEGORY_ALL = "__all__";
const SKILL_CATEGORY_UNCATEGORIZED = "__uncategorized__";
const SKILL_PLATFORM_DEFS = [
  {
    key: "taobao",
    label: "淘宝/天猫",
    aliases: ["淘宝", "天猫", "taobao", "tmall", "alicdn", "tbopen", "e.tb.cn", "m.tb.cn", "tb.cn"],
    orderPatterns: [/^[234]\d{17,18}$/, /^\d{16,20}$/]
  },
  {
    key: "jd",
    label: "京东",
    aliases: ["京东", "jd", "jdmobile", "openapp.jdmobile", "3.cn"],
    orderPatterns: [/^\d{11,15}$/]
  },
  {
    key: "pdd",
    label: "拼多多",
    aliases: ["拼多多", "pdd", "多多", "yangkeduo", "pinduoduo"],
    orderPatterns: [/^\d{6,8}-\d{10,16}$/]
  },
  {
    key: "vip",
    label: "唯品会",
    aliases: ["唯品会", "vipshop", "vip.com"],
    orderPatterns: []
  },
  {
    key: "meituan",
    label: "美团",
    aliases: ["美团", "meituan", "大众点评"],
    orderPatterns: []
  },
  {
    key: "eleme",
    label: "饿了么",
    aliases: ["饿了么", "eleme", "ele.me"],
    orderPatterns: []
  },
  {
    key: "douyin",
    label: "抖音",
    aliases: ["抖音", "抖店", "抖音小店", "douyin", "v.douyin.com", "iesdouyin", "aweme", "精选联盟", "抖音商城"],
    orderPatterns: [/^69\d{17}$/, /^68\d{17}$/, /^5\d{18}$/]
  },
  {
    key: "kuaishou",
    label: "快手",
    aliases: ["快手", "kuaishou", "kwai", "gifshow", "ksurl.cn"],
    orderPatterns: []
  }
];
const SKILL_INTENT_DEFS = [
  {
    key: "order_missing",
    label: "订单查不到",
    keywords: ["查不到", "查不出", "没返利", "无返利", "没成功", "订单没有", "不提示", "没绑定", "怎么没绑定"]
  },
  {
    key: "order_waiting",
    label: "下单后没提示",
    keywords: ["还没提示", "怎么还没提示", "还没显示", "怎么还没显示", "没等到订单", "还没跟单", "查了没有", "订单还没出", "怎么还没出"]
  },
  {
    key: "bind_failed",
    label: "绑定失败",
    keywords: ["绑定失败", "绑定不了", "怎么绑定", "未绑定", "绑定方法", "支付宝账号", "绑定支付宝"]
  },
  {
    key: "withdraw_query",
    label: "提现相关",
    keywords: ["提现", "提取", "怎么提现", "可以提现吗", "余额提现", "提现入口", "提现多久到账", "提现审核", "提现到支付宝"]
  },
  {
    key: "rebate_status",
    label: "返利状态",
    keywords: ["什么时候到账", "多久到账", "待返利", "已返利", "返利", "到账没", "到帐没"]
  },
  {
    key: "manual_service",
    label: "转人工",
    keywords: ["在线客服", "联系客服", "人工客服", "客服链接", "客服在哪"]
  },
  {
    key: "general",
    label: "通用",
    keywords: []
  }
];
const ORDER_TYPE_PLATFORM_KEYS = {
  0: "taobao",
  1: "jd",
  2: "pdd",
  3: "vip",
  4: "meituan",
  5: "eleme",
  11: "douyin",
  12: "kuaishou"
};
const SKILL_PLATFORM_LOOKUP = new Map(SKILL_PLATFORM_DEFS.map((item) => [item.key, item]));
const SKILL_INTENT_LOOKUP = new Map(SKILL_INTENT_DEFS.map((item) => [item.key, item]));

const DEFAULT_FAQ_CATEGORIES = [
  { value: "", label: "常用" },
  { value: "", label: "订单问题" },
  { value: "", label: "邀请问题" },
  { value: "", label: "老用户留存" }
];

const FRIEND_STATUS_OPTIONS = [
  { value: "", label: "未处理" },
  { value: "1", label: "已通过" },
  { value: "2", label: "已忽略" },
  { value: "3", label: "未通过" },
  { value: "4", label: "添加失败" }
];

const FRIEND_SOURCE_OPTIONS = [
  { value: "", label: "全部来源" },
  { value: "1", label: "QQ号搜索" },
  { value: "3", label: "搜索微信号" },
  { value: "17", label: "微信卡片" },
  { value: "14", label: "群聊" },
  { value: "30", label: "扫描二维码" }
];
const FRIEND_ALL_SOURCE_VALUES = FRIEND_SOURCE_OPTIONS.map((item) => item.value).filter(Boolean);
const FRIEND_AGGREGATE_SOURCE_PAGE_SIZE = 50;

const KNOWN_SITE_LOGOS = [
  { name: "小红书", label: "小红书", domains: ["xiaohongshu.com", "xhslink.com"], logoUrl: "https://www.xiaohongshu.com/favicon.ico", bg: "#ff2442", fg: "#ffffff" },
  { name: "快手", label: "快手", domains: ["kuaishou.com", "gifshow.com", "ksurl.cn", "kwai.com"], logoUrl: "https://www.kuaishou.com/favicon.ico", bg: "#ff5c00", fg: "#ffffff" },
  { name: "1688", label: "1688", domains: ["1688.com"], logoUrl: "https://www.1688.com/favicon.ico", bg: "#ff6a00", fg: "#ffffff" },
  { name: "得物", label: "得物", domains: ["dewu.com", "poizon.com"], logoUrl: "https://www.dewu.com/favicon.ico", bg: "#111827", fg: "#ffffff" },
  { name: "淘宝", label: "淘宝", domains: ["taobao.com"], logoUrl: "https://www.taobao.com/favicon.ico", bg: "#ff5000", fg: "#ffffff" },
  { name: "天猫", label: "天猫", domains: ["tmall.com"], logoUrl: "https://www.tmall.com/favicon.ico", bg: "#dd2727", fg: "#ffffff" },
  { name: "京东", label: "京东", domains: ["jd.com", "jd.hk"], logoUrl: "https://www.jd.com/favicon.ico", bg: "#e1251b", fg: "#ffffff" },
  { name: "拼多多", label: "拼多多", domains: ["pinduoduo.com", "yangkeduo.com"], logoUrl: "https://www.pinduoduo.com/favicon.ico", bg: "#e02e24", fg: "#ffffff" },
  { name: "抖音", label: "抖音", domains: ["douyin.com", "iesdouyin.com"], logoUrl: "https://www.douyin.com/favicon.ico", bg: "#111111", fg: "#ffffff" },
  { name: "Bilibili", label: "B站", domains: ["bilibili.com", "b23.tv"], logoUrl: "https://www.bilibili.com/favicon.ico", bg: "#00a1d6", fg: "#ffffff" },
  { name: "微博", label: "微博", domains: ["weibo.com", "weibo.cn"], logoUrl: "https://weibo.com/favicon.ico", bg: "#ff8200", fg: "#ffffff" },
  { name: "知乎", label: "知乎", domains: ["zhihu.com"], logoUrl: "https://www.zhihu.com/favicon.ico", bg: "#0066ff", fg: "#ffffff" },
  { name: "美团", label: "美团", domains: ["meituan.com", "dianping.com"], logoUrl: "https://www.meituan.com/favicon.ico", bg: "#ffd100", fg: "#222222" },
  { name: "饿了么", label: "饿了么", domains: ["ele.me", "eleme.cn"], logoUrl: "https://www.ele.me/favicon.ico", bg: "#0089dc", fg: "#ffffff" }
];
const knownSiteLogoCache = {};
const APP_DEEP_LINK_PROFILES = [
  { name: "微视", label: "微视", schemes: ["weishi"], bg: "#1677ff", fg: "#ffffff", mediaKind: "video", status: "视频深链" },
  { name: "微信", label: "微信", schemes: ["weixin", "wx"], bg: "#21bf60", fg: "#ffffff", status: "应用深链" },
  { name: "企业微信", label: "企微", schemes: ["wxwork"], bg: "#168df2", fg: "#ffffff", status: "应用深链" },
  { name: "小红书", label: "小红书", schemes: ["xhsdiscover", "xhs"], bg: "#ff2442", fg: "#ffffff", status: "应用深链" },
  { name: "快手", label: "快手", schemes: ["kwai", "kuaishou"], bg: "#ff5c00", fg: "#ffffff", mediaKind: "video", status: "视频深链" },
  { name: "抖音", label: "抖音", schemes: ["snssdk1128", "aweme"], bg: "#111111", fg: "#ffffff", mediaKind: "video", status: "视频深链" },
  { name: "淘宝", label: "淘宝", schemes: ["tbopen", "taobao"], bg: "#ff5000", fg: "#ffffff", status: "应用深链" },
  { name: "天猫", label: "天猫", schemes: ["tmall"], bg: "#dd2727", fg: "#ffffff", status: "应用深链" },
  { name: "京东", label: "京东", schemes: ["openapp.jdmobile", "jdlogin"], bg: "#e1251b", fg: "#ffffff", status: "应用深链" },
  { name: "拼多多", label: "拼多多", schemes: ["pinduoduo"], bg: "#e02e24", fg: "#ffffff", status: "应用深链" },
  { name: "得物", label: "得物", schemes: ["dewuapp"], bg: "#111827", fg: "#ffffff", status: "应用深链" },
  { name: "美团", label: "美团", schemes: ["imeituan"], bg: "#ffd100", fg: "#222222", status: "应用深链" },
  { name: "饿了么", label: "饿了么", schemes: ["eleme"], bg: "#0089dc", fg: "#ffffff", status: "应用深链" }
];

const MESSAGE_PAGE_SIZE = 30;
const CONTACT_LIST_PAGE_SIZE = 80;
const CONTACT_LIST_AUTOLOAD_THRESHOLD = 140;
const CONTACT_LIST_HISTORY_AUTOLOAD_THRESHOLD = 220;
const HISTORY_PAGE_SIZE = 20;
const DETAIL_PAGE_SIZE = 20;
const READ_STATE_STORAGE_KEY = "youchat.readContactState";
const FOCUS_WATERMARK_STORAGE_KEY = "youchat.focusWatermarks.v1";
const CLEARED_CONTACTS_STORAGE_KEY = "youchat.clearedContactState";
const CONTACT_LIST_ACCOUNT_IDS_STORAGE_KEY = "youchat.contactListAccountIds";
const CLIENT_PAUSED_STORAGE_KEY = "youchat.client.paused";
const SEND_MODE_STORAGE_KEY = "youchat.composer.sendMode";
const INSIGHT_DISMISS_STORAGE_KEY = "youchat.ai.insightDismissals";
const READ_STATE_GRACE_MS = 30000;
const CLEAR_LIST_GRACE_MS = 30000;
const APPLIED_SUGGESTION_TTL_MS = 10 * 60 * 1000;
const INSIGHT_DISMISS_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const WITHDRAW_REFUND_LOOKBACK_MS = 3 * 24 * 60 * 60 * 1000;
const WITHDRAW_REFUND_MIN_COUNT = 3;
const WITHDRAW_REFUND_SCAN_PAGE_SIZE = 50;
const WITHDRAW_REFUND_MAX_SCAN_PAGES = 6;
const WITHDRAW_REFUND_CACHE_MS = 90 * 1000;
const CONTACT_LIST_ACCOUNT_ID_PATTERN = /^[1-9]\d{0,9}$/;
const GLOBAL_SEARCH_PAGE_SIZE = 20;
const CLIENT_NOTICE_PAGE_SIZE = 20;
const DATABASE_DELETE_CONFIRM_TEXT = "我已知晓删除的聊天记录无法恢复";
const CLIENT_OPTIONS_SAVE_ENDPOINT = "/local/client-options/save";
const DATABASE_GUARD_STATUS_ENDPOINT = "/local/fnos/guard";
const CONTACT_AVATAR_FIELDS = [
  "avatar",
  "headImg",
  "headImgUrl",
  "headimgurl",
  "headimg",
  "headUrl",
  "avatarUrl",
  "userAvatar",
  "photo",
  "portrait",
  "faceUrl"
];
const EMOJI_DEFS = [
  { token: "[微笑]", label: "微笑", style: "smiley_0", x: -37.125, y: -37.125 },
  { token: "[撇嘴]", label: "撇嘴", style: "smiley_1", x: -185.625, y: -167.063 },
  { token: "[色]", label: "色", style: "smiley_2", x: -74.25, y: -55.688 },
  { token: "[发呆]", label: "发呆", style: "smiley_3", x: -92.813, y: -74.25 },
  { token: "[得意]", label: "得意", style: "smiley_4", x: -129.938, y: 0 },
  { token: "[流泪]", label: "流泪", style: "smiley_5", x: -55.688, y: -129.938 },
  { token: "[害羞]", label: "害羞", style: "smiley_6", x: -148.5, y: -55.688 },
  { token: "[闭嘴]", label: "闭嘴", style: "smiley_7", x: -92.813, y: -148.5 },
  { token: "[睡]", label: "睡", style: "smiley_8", x: -167.063, y: -55.688 },
  { token: "[大哭]", label: "大哭", style: "smiley_9", x: -37.125, y: -167.063 },
  { token: "[尴尬]", label: "尴尬", style: "smiley_10", x: -55.688, y: -18.563 },
  { token: "[发怒]", label: "发怒", style: "smiley_11", x: -55.688, y: -37.125 },
  { token: "[调皮]", label: "调皮", style: "smiley_12", x: 0, y: -55.688 },
  { token: "[呲牙]", label: "呲牙", style: "smiley_13", x: -18.563, y: -55.688 },
  { token: "[惊讶]", label: "惊讶", style: "smiley_14", x: -37.125, y: -55.688 },
  { token: "[难过]", label: "难过", style: "smiley_15", x: -55.688, y: -55.688 },
  { token: "[冷汗]", label: "冷汗", style: "smiley_17", x: -74.25, y: 0 },
  { token: "[抓狂]", label: "抓狂", style: "smiley_18", x: -74.25, y: -18.563 },
  { token: "[吐]", label: "吐", style: "smiley_19", x: -74.25, y: -37.125 },
  { token: "[偷笑]", label: "偷笑", style: "smiley_20", x: 0, y: -74.25 },
  { token: "[愉快]", label: "愉快", style: "smiley_21", x: -18.563, y: -74.25 },
  { token: "[白眼]", label: "白眼", style: "smiley_22", x: -37.125, y: -74.25 },
  { token: "[傲慢]", label: "傲慢", style: "smiley_23", x: -55.688, y: -74.25 },
  { token: "[困]", label: "困", style: "smiley_25", x: -74.25, y: -74.25 },
  { token: "[流汗]", label: "流汗", style: "smiley_27", x: -92.813, y: -18.563 },
  { token: "[憨笑]", label: "憨笑", style: "smiley_28", x: -92.813, y: -37.125 },
  { token: "[悠闲]", label: "悠闲", style: "smiley_29", x: -92.813, y: -55.688 },
  { token: "[奋斗]", label: "奋斗", style: "smiley_30", x: 0, y: -92.813 },
  { token: "[咒骂]", label: "咒骂", style: "smiley_31", x: -18.563, y: -92.813 },
  { token: "[疑问]", label: "疑问", style: "smiley_32", x: -111.375, y: -55.688 },
  { token: "[嘘]", label: "嘘", style: "smiley_33", x: -18.563, y: -111.375 },
  { token: "[晕]", label: "晕", style: "smiley_34", x: -37.125, y: -111.375 },
  { token: "[衰]", label: "衰", style: "smiley_36", x: -55.688, y: -111.375 },
  { token: "[骷髅]", label: "骷髅", style: "smiley_37", x: -74.25, y: -111.375 },
  { token: "[敲打]", label: "敲打", style: "smiley_38", x: -92.813, y: -111.375 },
  { token: "[再见]", label: "再见", style: "smiley_39", x: -111.375, y: -111.375 },
  { token: "[擦汗]", label: "擦汗", style: "smiley_40", x: -129.938, y: -18.563 },
  { token: "[抠鼻]", label: "抠鼻", style: "smiley_41", x: -129.938, y: -37.125 },
  { token: "[鼓掌]", label: "鼓掌", style: "smiley_42", x: -129.938, y: -55.688 },
  { token: "[坏笑]", label: "坏笑", style: "smiley_44", x: -129.938, y: -74.25 },
  { token: "[左哼哼]", label: "左哼哼", style: "smiley_45", x: -129.938, y: -92.813 },
  { token: "[鄙视]", label: "鄙视", style: "smiley_48", x: -18.563, y: -129.938 },
  { token: "[委屈]", label: "委屈", style: "smiley_49", x: -37.125, y: -129.938 },
  { token: "[快哭了]", label: "快哭了", style: "smiley_50", x: -74.25, y: -129.938 },
  { token: "[阴险]", label: "阴险", style: "smiley_51", x: -92.813, y: -129.938 },
  { token: "[亲亲]", label: "亲亲", style: "smiley_52", x: -111.375, y: -129.938 },
  { token: "[可怜]", label: "可怜", style: "smiley_54", x: -129.938, y: -129.938 },
  { token: "[西瓜]", label: "西瓜", style: "smiley_56", x: -148.5, y: -18.563 },
  { token: "[啤酒]", label: "啤酒", style: "smiley_57", x: -148.5, y: -37.125 },
  { token: "[咖啡]", label: "咖啡", style: "smiley_60", x: -148.5, y: -74.25 },
  { token: "[饭]", label: "饭", style: "smiley_61", x: -148.5, y: -92.813 },
  { token: "[猪头]", label: "猪头", style: "smiley_62", x: -148.5, y: -111.375 },
  { token: "[玫瑰]", label: "玫瑰", style: "smiley_63", x: -148.5, y: -129.938 },
  { token: "[嘴唇]", label: "嘴唇", style: "smiley_65", x: -18.563, y: -148.5 },
  { token: "[爱心]", label: "爱心", style: "smiley_66", x: -37.125, y: -148.5 },
  { token: "[心碎]", label: "心碎", style: "smiley_67", x: -55.688, y: -148.5 },
  { token: "[蛋糕]", label: "蛋糕", style: "smiley_68", x: -74.25, y: -148.5 },
  { token: "[炸弹]", label: "炸弹", style: "smiley_70", x: -111.375, y: -148.5 },
  { token: "[便便]", label: "便便", style: "smiley_74", x: -129.938, y: -148.5 },
  { token: "[月亮]", label: "月亮", style: "smiley_75", x: -148.5, y: -148.5 },
  { token: "[拥抱]", label: "拥抱", style: "smiley_78", x: -167.063, y: -18.563 },
  { token: "[强]", label: "强", style: "smiley_79", x: -167.063, y: -37.125 },
  { token: "[弱]", label: "弱", style: "smiley_80", x: -167.063, y: -74.25 },
  { token: "[握手]", label: "握手", style: "smiley_81", x: -167.063, y: -92.813 },
  { token: "[胜利]", label: "胜利", style: "smiley_82", x: -167.063, y: -111.375 },
  { token: "[抱拳]", label: "抱拳", style: "smiley_83", x: -167.063, y: -129.938 },
  { token: "[勾引]", label: "勾引", style: "smiley_84", x: -167.063, y: -148.5 },
  { token: "[OK]", label: "OK", style: "smiley_89", x: -18.563, y: -167.063 },
  { token: "[跳跳]", label: "跳跳", style: "smiley_92", x: -55.688, y: -167.063 },
  { token: "[发抖]", label: "发抖", style: "smiley_93", x: -74.25, y: -167.063 },
  { token: "[怄火]", label: "怄火", style: "smiley_94", x: -92.813, y: -167.063 },
  { token: "[转圈]", label: "转圈", style: "smiley_95", x: -111.375, y: -167.063 },
  { token: "[嘿哈]", label: "嘿哈", style: "e2_04", x: -129.938, y: -111.375 },
  { token: "[奸笑]", label: "奸笑", style: "e2_02", x: -18.563, y: 0 },
  { token: "[捂脸]", label: "捂脸", style: "e2_05", x: 0, y: -18.563 },
  { token: "[机智]", label: "机智", style: "e2_06", x: -18.563, y: -18.563 },
  { token: "[耶]", label: "耶", style: "e2_11", x: -37.125, y: -18.563 },
  { token: "[红包]", label: "红包", style: "e2_09", x: -37.125, y: 0 },
  { token: "[皱眉]", label: "皱眉", style: "e2_12", x: 0, y: -37.125 },
  { token: "[鸡]", label: "鸡", style: "e2_14", x: -18.563, y: -37.125 },
  { token: "[笑脸]", label: "笑脸", style: "u1F604", x: -185.625, y: -37.125 },
  { token: "[生病]", label: "生病", style: "u1F637", x: -55.688, y: 0 },
  { token: "[破涕为笑]", label: "破涕为笑", style: "u1F602", x: -185.625, y: -18.563 },
  { token: "[吐舌]", label: "吐舌", style: "u1F61D", x: -185.625, y: -92.813 },
  { token: "[脸红]", label: "脸红", style: "u1F633", x: -185.625, y: -129.938 },
  { token: "[恐惧]", label: "恐惧", style: "u1F631", x: -185.625, y: -111.375 },
  { token: "[失望]", label: "失望", style: "u1F614", x: -185.625, y: -74.25 },
  { token: "[无语]", label: "无语", style: "u1F612", x: -185.625, y: -55.688 },
  { token: "[鬼魂]", label: "鬼魂", style: "u1F47B", x: -167.063, y: -167.063 },
  { token: "[合十]", label: "合十", style: "u1F64F", x: -185.625, y: -148.5 },
  { token: "[庆祝]", label: "庆祝", style: "u1F389", x: -148.5, y: -167.063 },
  { token: "[礼物]", label: "礼物", style: "u1F381", x: -129.938, y: -167.063 },
  { token: "[吃瓜]", label: "吃瓜", style: "smiley_313", x: -37.125, y: -92.813 },
  { token: "[加油]", label: "加油", style: "smiley_314", x: -55.688, y: -92.813 },
  { token: "[汗]", label: "汗", style: "smiley_315", x: -74.25, y: -92.813 },
  { token: "[天啊]", label: "天啊", style: "smiley_316", x: -92.813, y: -92.813 },
  { token: "[社会社会]", label: "社会社会", style: "smiley_318", x: -111.375, y: -18.563 },
  { token: "[旺柴]", label: "旺柴", style: "smiley_319", x: -111.375, y: -37.125 },
  { token: "[好的]", label: "好的", style: "smiley_320", x: -111.375, y: -74.25 },
  { token: "[打脸]", label: "打脸", style: "smiley_321", x: -111.375, y: -92.813 }
];
const EMOJI_SHORTCUTS = EMOJI_DEFS.map((item) => item.token);
const EMOJI_LOOKUP = new Map(EMOJI_DEFS.map((item) => [item.token, item]));
const EMOJI_TOKEN_PATTERN = new RegExp(`(${EMOJI_DEFS.map((item) => escapeRegex(item.token)).join("|")})`, "g");
const MOBILE_WORKBENCH_QUERY = "(max-width: 760px)";

const state = {
  apiBase: loadStoredApiBase(),
  token: localStorage.getItem("youchat.token") || sessionStorage.getItem("u-token") || "",
  account: localStorage.getItem("youchat.account") || "Boom666",
  accountId: localStorage.getItem("youchat.accountId") || "",
  contactListAccountIds: loadContactListAccountIds(),
  accountIdResolved: false,
  remember: localStorage.getItem("youchat.remember") !== "false",
  aiEnabled: localStorage.getItem("youchat.ai.enabled") !== "false",
  aiProvider: normalizeAiProviderId(localStorage.getItem(AI_PROVIDER_STORAGE_KEY) || DEFAULT_AI_PROVIDER),
  aiProvidersConfig: loadAiProviderSettings(),
  aiServerKeyProviders: {},
  aiBaseUrl: "",
  aiApiKey: "",
  aiModel: "",
  aiAuthType: DEFAULT_AI_AUTH_TYPE,
  aiTemperature: DEFAULT_AI_TEMPERATURE,
  aiModelOptions: [],
  aiFetchingModels: false,
  aiGenerating: false,
  aiSuggestion: null,
  aiSuggestions: [],
  aiCopilotCollapsed: localStorage.getItem("youchat.ai.copilotCollapsed") === "true",
  aiSuggestionToneIndex: 0,
  aiOptimizeTimer: null,
  aiOptimizeKey: "",
  aiOptimizeAbort: null,
  aiAutoSuggestTimer: null,
  aiAutoSuggestInFlightKey: "",
  lastAutoAiSuggestionKey: "",
  lastSuggestionUsed: false,
  lastAppliedSuggestionFingerprint: "",
  lastAppliedSuggestionSkillId: "",
  lastAppliedSuggestionPromptKey: "",
  lastAppliedSuggestionContactId: "",
  lastAppliedSuggestionAt: 0,
  lastAppliedSuggestionPlatformKey: "",
  lastAppliedSuggestionIntentKey: "",
  lastSkillPromptKey: "",
  replySkills: [],
  replySkillsLoading: false,
  campaignSkill: null,
  campaignSkillLoading: false,
  campaignSkillScanning: false,
  campaignSkillSaving: false,
  skillKeyword: "",
  historyKeyword: "",
  skillCategory: SKILL_CATEGORY_ALL,
  skillAutoReply: localStorage.getItem("youchat.skill.autoReply") === "true",
  skillAutoLearn: localStorage.getItem("youchat.skill.autoLearn") === "true",
  skillAutoSending: false,
  sendingMessage: false,
  sendingStage: "",
  sendMode: normalizeSendMode(localStorage.getItem(SEND_MODE_STORAGE_KEY)),
  lastSkillAutoReplyKey: "",
  emojiOpen: false,
  recentEmojis: loadRecentEmojis(),
  draftImages: [],
  redPackTemplates: [],
  redPackTemplatesLoading: false,
  activeModal: null,
  listTab: "current",
  activeTool: "user",
  mobilePanel: "list",
  toolPaneCollapsed: localStorage.getItem("youchat.ui.toolCollapsed") === "true",
  slashMenu: { open: false, query: "", items: [], activeIndex: 0 },
  commandPalette: { open: false, query: "", items: [], activeIndex: 0 },
  contacts: [],
  contactListPage: 1,
  contactListSnapshotId: "",
  contactListHasMore: false,
  contactListLoading: false,
  contactListAutoLoading: false,
  contactListKeyboardActive: false,
  clearedListUntil: {},
  clearedContactState: loadClearedContactState(),
  messages: [],
  messagePage: 1,
  messageHasMore: false,
  messageLoading: false,
  messageAutoLoading: false,
  messagesFromPreview: false,
  faqs: [],
  faqCategories: [],
  faqCategory: "",
  faqKeyword: "",
  faqPage: 1,
  faqTotal: 0,
  faqLoading: false,
  orders: [],
  orderDeviceType: 0,
  orderType: 0,
  orderKeyword: "",
  orderTotal: 0,
  orderPage: 1,
  orderContactId: null,
  hideRebate: false,
  orderAbnormalOnly: false,
  orderAbnormalSubFilter: "all",
  orderScanCache: {},
  orderScanning: false,
  orderScanProgress: "",
  orderScanRunId: 0,
  highlightedOrderNo: "",
  orderLookupNotice: null,
  orderLookupAiResult: null,
  orderLookupAiLoading: false,
  orderHydrateMeta: {},
  orderHydrateTimer: null,
  operatorBridgeStatus: null,
  alimamaBridgeStatus: null,
  alimamaLookupLoading: false,
  alimamaLookupResults: null,
  alimamaDiagnoseLoading: false,
  alimamaDiagnoseResults: null,
  contactInfo: null,
  contactInfoContactId: null,
  userTypeOptions: [],
  memberTagOptions: [],
  accountDetails: [],
  accountDetailsUserName: "",
  accountDetailTotal: 0,
  accountDetailPage: 1,
  historyMessages: [],
  historyContactId: null,
  historyPage: 1,
  historyTotal: 0,
  historyHasMore: false,
  historyLoading: false,
  historyAutoLoading: false,
  linkPreviewCache: {},
  activeLinkPreview: null,
  withdrawRisk: {
    contactId: "",
    loading: false,
    signal: null,
    dismissOpen: false,
    checkedAt: 0,
    error: ""
  },
  contactInsights: {},
  insightDismissals: loadInsightDismissals(),
  clientPaused: localStorage.getItem(CLIENT_PAUSED_STORAGE_KEY) === "true",
  clientOptions: null,
  clientOptionsLoading: false,
  redPointConfig: null,
  redPointConfigLoading: false,
  redPointConfigError: "",
  globalSearch: {
    keyword: "",
    contacts: "",
    robots: "",
    startTime: "",
    endTime: "",
    page: 1,
    total: 0,
    records: [],
    loading: false,
    error: ""
  },
  clientStats: {
    startTime: "",
    endTime: "",
    data: null,
    records: [],
    loading: false,
    error: ""
  },
  clientNotice: {
    page: 1,
    total: 0,
    unread: 0,
    unreadOnly: false,
    msgType: "",
    warnType: "",
    eventType: "",
    startTime: "",
    endTime: "",
    records: [],
    events: [],
    loading: false,
    error: ""
  },
  databaseDelete: {
    startTime: "",
    endTime: "",
    confirmText: "",
    deleting: false
  },
  databaseRepair: {
    health: null,
    guard: null,
    loading: false,
    repairing: false,
    error: ""
  },
  activeContact: null,
  contextMenu: null,
  totalContacts: 0,
  listCounts: { current: 0, guestbook: 0, history: 0 },
  listServerCounts: { current: 0, guestbook: 0, history: 0 },
  listCountSources: { current: "", guestbook: "", history: "" },
  listUnreadCounts: { current: 0, guestbook: 0, history: 0 },
  pendingUnreadJumpTab: "",
  friendRequests: [],
  friendRequestTotal: 0,
  friendRequestBadgeTotal: 0,
  friendRequestPage: 1,
  friendRequestStatus: "",
  friendRequestKeyword: "",
  friendRequestRobot: "",
  friendRequestSource: "",
  friendSourceCounts: {},
  friendRequestDeviceType: 1,
  friendRequestLoading: false,
  friendRequestDialogOpen: false,
  apiStatus: "未连接",
  signalRConnection: null,
  signalRConnecting: null,
  signalRStatus: "idle",
  signalRUrl: "",
  serverSignalRConnecting: null,
  serverSignalRStatus: "idle",
  serverSignalRKey: "",
  serverSignalRLastRegisteredAt: 0,
  serverSignalRResolvedApiBase: "",
  contactFilter: "all",
  contactChannelFilter: "all",
  contactSortMode: "default",
  globalContactSearch: false,
  redMsgSoundEnabled: localStorage.getItem("youchat.sound.red") !== "false",
  plainMsgSoundEnabled: localStorage.getItem("youchat.sound.plain") === "true",
  sessionDevices: [],
  campaignStatusFilter: "actionable",
  campaignConfigOpen: false,
  databaseModalTab: "repair",
  aiIntentLabel: "",
  unrepliedContactIds: new Set(),
  sseConnected: false,
  reconnect: {
    visible: false,
    startedAt: 0,
    deadlineAt: 0,
    attempt: 0,
    logs: [],
    timer: null,
    lastSource: "",
    lastError: ""
  },
  readContactState: loadReadContactState(),
  logLines: []
};

const el = {};
const focusNavigator = typeof window !== "undefined" && window.YouChatFocusNavigator?.createFocusNavigator
  ? window.YouChatFocusNavigator.createFocusNavigator()
  : null;
const eventStream = typeof window !== "undefined" && window.YouChatDesktopBridge?.createEventStreamManager
  ? window.YouChatDesktopBridge.createEventStreamManager()
  : null;
let sseRefreshTimer = null;
let refreshTimer = null;
let scrollRequestId = 0;
let contactListLoadToken = 0;
let withdrawRiskScanTimer = null;
let withdrawRiskScanToken = 0;
let aiSettingsSnapshot = null;
const scrollRequestIds = new WeakMap();

function $(id) {
  return document.getElementById(id);
}

async function boot() {
  [
    "loginView",
    "reconnectOverlay",
    "reconnectTitle",
    "reconnectSubtitle",
    "reconnectStateBadge",
    "reconnectLog",
    "reconnectManualLogin",
    "workbenchView",
    "loginForm",
    "username",
    "password",
    "serverAddress",
    "serverPort",
    "rememberAccount",
    "connectButton",
    "togglePassword",
    "accountPresetBtn",
    "accountPresetsMenu",
    "versionNote",
    "returnLogin",
    "clientBackendButton",
    "clientGlobalSearchButton",
    "clientStatsButton",
    "clientNoticeButton",
    "clientNoticeBadge",
    "clientSettingsButton",
    "clientSettingsMenu",
    "clientCampaignMenuText",
    "clientPauseMenuText",
    "clientCloseMenuItem",
    "campaignTopChip",
    "aiSettingsButton",
    "aiSettingsOverlay",
    "aiSettingsPanel",
    "closeAiSettings",
    "aiEnabled",
    "skillAutoReply",
    "skillAutoLearn",
    "aiProvider",
    "aiBaseUrl",
    "aiApiKey",
    "aiModel",
    "aiModelCustom",
    "fetchAiModels",
    "aiAuthType",
    "aiTemperature",
    "resetAiSettings",
    "connectionState",
    "topbarUrgencySummary",
    "operatorName",
    "conversationCount",
    "contactSortBtn",
    "friendRequests",
    "friendRequestBadge",
    "refreshContacts",
    "search",
    "clearContactSearch",
    "searchGlobalContacts",
    "contactFilterBar",
    "contactChannelBar",
    "contactList",
    "toolContextStrip",
    "activeAvatar",
    "activeTitle",
    "activeMeta",
    "focusNavPill",
    "focusJumpButton",
    "focusNavText",
    "focusPrevBtn",
    "focusNextBtn",
    "focusAckBtn",
    "mobileBackToList",
    "mobileOpenTools",
    "mobileBackToChat",
    "mobileNavBar",
    "mobileNavUnreadBadge",
    "mobileNavFocusBadge",
    "mobileNavToolBadge",
    "mobileToolTitle",
    "mobileQuickAbnormalBtn",
    "mobileComposerToolsToggle",
    "mobileQuickImageBtn",
    "mobileQuickAiBtn",
    "toolDrawerScrim",
    "messageList",
    "replyText",
    "refreshMessages",
    "aiSuggestionCard",
    "aiSuggestionTitle",
    "aiIntentBadge",
    "aiSuggestionTabs",
    "aiCollapsedPreview",
    "aiSuggestionText",
    "applyAiSuggestion",
    "sendAiSuggestion",
    "refreshAiSuggestion",
    "toggleAiCopilotCollapse",
    "closeAiSuggestion",
    "draftImageTray",
    "sendMode",
    "sendText",
    "useAi",
    "aiSuggest",
    "optimizeDraft",
    "emojiTool",
    "superCommandTool",
    "imageTool",
    "redPackTool",
    "screenshotTool",
    "saveSkillTool",
    "transferAiComposer",
    "imageFileInput",
    "emojiPopover",
    "quickReplyTool",
    "orderTool",
    "abnormalOrderTool",
    "skillReplyTool",
    "withdrawRiskSignal",
    "redOnly",
    "accessIn",
    "inviteScore",
    "transferAi",
    "toolContent",
    "toolModalOverlay",
    "toolModalPanel",
    "toolModalTitle",
    "toolModalBody",
    "toolModalClose",
    "toolModalCancel",
    "toolModalConfirm",
    "linkPreviewOverlay",
    "linkPreviewPanel",
    "linkPreviewTitle",
    "linkPreviewSubtitle",
    "linkPreviewBody",
    "linkPreviewOpen",
    "linkPreviewCopy",
    "linkPreviewClose",
    "commandPaletteBtn",
    "toggleToolPaneBtn",
    "scrollBottomBtn",
    "slashMenuPopover",
    "commandPaletteOverlay",
    "commandPaletteInput",
    "commandPaletteList",
    "themeToggleButton",
    "toastHost"
  ].forEach((id) => {
    el[id] = $(id);
  });

  initThemePreference();
  applyToolPaneCollapsed();
  initPaneSplitters();
  if (el.clientCloseMenuItem && !window.YouChatDesktopBridge?.isDesktop?.()) {
    el.clientCloseMenuItem.classList.add("is-hidden");
  }
  await applyServerRuntimeConfig();
  hydrateLoginFields();
  renderAccountPresetsMenu();
  applyAiProviderState();
  hydrateAiSettingsFields();
  hydrateComposerFields();
  bindEvents();
  syncCampaignTabVisibility();
  renderAll();
  loadReplySkills();
  loadAiProviderPresetsFromServer();
  loadOperatorBridgeStatus({ silent: true });
  loadAlimamaBridgeStatus({ silent: true });
  if (typeof window !== "undefined" && window.YouChatDesktop?.onScreenshotReady) {
    window.YouChatDesktop.onScreenshotReady((dataUrl) => {
      if (!dataUrl || !isWorkbenchActive()) return;
      try {
        const file = dataUrlToFile(dataUrl, `screenshot-${Date.now()}.png`);
        if (state.activeContact && el.replyText) {
          insertInlineImagesAtCursor([file]);
          toast("桌面截图已插入输入框。");
        } else {
          addDraftImages([file], "截图");
        }
      } catch (err) {
        toast(`接收截图失败：${err.message}`, true);
      }
    });
  }
}

async function applyServerRuntimeConfig() {
  try {
    const response = await fetch("/health", { cache: "no-store" });
    if (!response.ok) return;
    const payload = await response.json();
    if (payload?.campaignSkill) {
      applyCampaignSkillPayload({
        settings: {
          ...(state.campaignSkill?.settings || {}),
          globalEnabled: Boolean(payload.campaignSkill.globalEnabled),
          enabled: Boolean(payload.campaignSkill.enabled)
        },
        runtime: {
          running: Boolean(payload.campaignSkill.running),
          progress: payload.campaignSkill.progress || null
        }
      });
    }
    const configuredBase = String(payload?.browserApiBase || "").trim();
    if (!configuredBase) return;
    const normalized = normalizeApiBase(configuredBase);
    if (normalized === state.apiBase) return;
    state.apiBase = normalized;
    localStorage.setItem("youchat.apiBase", normalized);
    log("runtime API base applied", { apiBase: normalized });
  } catch (error) {
    log("runtime config load failed", { error: error.message });
  }
}

function bindEvents() {
  el.loginForm.addEventListener("submit", connect);
  el.reconnectManualLogin.addEventListener("click", handleReconnectManualLogin);
  el.togglePassword.addEventListener("click", togglePassword);
  el.accountPresetBtn?.addEventListener("click", toggleAccountPresetsMenu);
  el.accountPresetsMenu?.addEventListener("click", handleAccountPresetPick);
  el.connectionState?.addEventListener("click", showSessionDevicesModal);
  el.versionNote.addEventListener("click", () => toast("悠聊工作台 v2.0 · 支持 Web 与桌面端同时在线、AI 副驾与焦点循环定位。"));
  el.returnLogin.addEventListener("click", showLogin);
  el.clientBackendButton.addEventListener("click", openStatsBackend);
  el.clientGlobalSearchButton.addEventListener("click", showGlobalSearchModal);
  el.clientStatsButton.addEventListener("click", showClientStatsModal);
  el.clientNoticeButton.addEventListener("click", showClientNoticeModal);
  el.commandPaletteBtn?.addEventListener("click", () => openCommandPalette());
  el.toggleToolPaneBtn?.addEventListener("click", toggleToolPaneCollapsed);
  el.themeToggleButton?.addEventListener("click", toggleThemePreference);
  el.clientSettingsButton.addEventListener("click", toggleClientSettingsMenu);
  el.clientSettingsMenu.addEventListener("click", handleClientSettingsMenuClick);
  el.aiSettingsButton.addEventListener("click", showAiSettings);
  el.closeAiSettings.addEventListener("click", hideAiSettings);
  el.aiSettingsOverlay.addEventListener("click", (event) => {
    if (event.target === el.aiSettingsOverlay) hideAiSettings();
  });
  el.aiSettingsPanel.addEventListener("submit", saveAiSettings);
  el.aiSettingsPanel.addEventListener("click", handleAiPresetClick);
  el.aiProvider.addEventListener("change", handleAiProviderChange);
  el.fetchAiModels.addEventListener("click", fetchAiModelsForActiveProvider);
  el.resetAiSettings.addEventListener("click", resetAiSettings);
  el.friendRequests.addEventListener("click", showFriendRequestsDialog);
  el.contactSortBtn?.addEventListener("click", toggleContactSortMode);
  el.refreshContacts.addEventListener("click", loadContacts);
  el.refreshMessages.addEventListener("click", () => loadMessages(1, "replace", { keepPosition: true }));
  el.search.addEventListener("input", () => {
    el.clearContactSearch?.classList.toggle("is-hidden", !el.search.value.trim());
  });
  el.search.addEventListener("input", debounce(handleContactSearchInput, 350));
  el.clearContactSearch?.addEventListener("click", clearContactSearchInput);
  el.searchGlobalContacts?.addEventListener("click", toggleGlobalContactSearch);
  el.contactFilterBar?.addEventListener("click", handleContactFilterClick);
  el.contactChannelBar?.addEventListener("click", handleContactChannelClick);
  el.topbarUrgencySummary?.addEventListener("click", handleTopbarUrgencyClick);
  el.toolContextStrip?.addEventListener("click", handleToolContextStripClick);
  const handleFocusPillStep = (mode) => {
    const contactId = getContactId(state.activeContact);
    const summary = contactId && el.messageList && focusNavigator
      ? focusNavigator.getSummary(contactId, el.messageList)
      : { pendingTotal: 0 };
    const scope = summary.pendingTotal > 0 ? "pending" : "all";
    jumpFocusInActiveContact(mode, { scope });
  };
  el.focusJumpButton?.addEventListener("click", () => handleFocusPillStep("next"));
  el.focusPrevBtn?.addEventListener("click", () => handleFocusPillStep("next"));
  el.focusNextBtn?.addEventListener("click", () => handleFocusPillStep("prev"));
  el.focusAckBtn?.addEventListener("click", () => {
    commitActiveContactFocusWatermark({ acknowledgeAll: true, updateDom: true });
    toast("已标记当前会话重点消息为已看（多端已同步）");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      commitActiveContactFocusWatermark({ includeVisible: true, keepalive: true });
    }
  });
  window.addEventListener("pagehide", () => {
    commitActiveContactFocusWatermark({ includeVisible: true, keepalive: true });
  });
  el.sendText.addEventListener("click", sendText);
  el.useAi.addEventListener("click", () => useAiSuggestion());
  el.applyAiSuggestion.addEventListener("click", () => useAiSuggestion());
  el.sendAiSuggestion.addEventListener("click", sendCurrentSuggestion);
  el.refreshAiSuggestion.addEventListener("click", refreshAiSuggestion);
  el.toggleAiCopilotCollapse?.addEventListener("click", toggleAiCopilotCollapse);
  el.closeAiSuggestion.addEventListener("click", clearAiSuggestion);
  el.aiSuggestionCard.addEventListener("click", handleAiSuggestionClick);
  el.draftImageTray.addEventListener("click", handleDraftImageClick);
  el.aiSuggest.addEventListener("click", generateAiWithRelay);
  el.optimizeDraft?.addEventListener("click", requestDraftOptimizeFromComposer);
  el.withdrawRiskSignal?.addEventListener("click", handleWithdrawRiskSignalClick);
  el.replyText.addEventListener("input", handleReplyInput);
  el.replyText.addEventListener("keydown", handleReplyKeydown);
  el.replyText.addEventListener("paste", handleReplyPaste);
  el.replyText.addEventListener("dragover", handleReplyDragOver);
  el.replyText.addEventListener("drop", handleReplyDrop);
  el.replyText.addEventListener("click", handleDraftImageClick);
  el.sendMode.addEventListener("change", handleSendModeChange);
  el.emojiTool.addEventListener("click", toggleEmojiPopover);
  el.emojiPopover.addEventListener("click", handleEmojiPick);
  el.superCommandTool.addEventListener("click", showSuperCommandModal);
  el.imageTool.addEventListener("click", pickImageFile);
  el.imageFileInput.addEventListener("change", handleImageFileSelected);
  el.redPackTool.addEventListener("click", showRedPackModal);
  el.screenshotTool.addEventListener("click", captureScreenshot);
  el.saveSkillTool.addEventListener("click", showSaveSkillModal);
  el.transferAiComposer.addEventListener("click", transferAi);
  el.toolModalOverlay.addEventListener("click", (event) => {
    if (event.target === el.toolModalOverlay) closeToolModal();
  });
  el.toolModalClose.addEventListener("click", closeToolModal);
  el.toolModalCancel.addEventListener("click", closeToolModal);
  el.toolModalConfirm.addEventListener("click", confirmToolModal);
  el.toolModalBody.addEventListener("click", handleToolModalBodyClick);
  el.toolModalBody.addEventListener("input", handleToolModalBodyInput);
  el.toolModalBody.addEventListener("change", handleToolModalBodyChange);
  el.toolModalBody.addEventListener("keydown", handleToolModalBodyKeydown);
  el.linkPreviewOverlay.addEventListener("click", (event) => {
    if (event.target === el.linkPreviewOverlay) closeLinkPreview();
  });
  el.linkPreviewClose.addEventListener("click", closeLinkPreview);
  el.linkPreviewOpen.addEventListener("click", openActiveLinkPreview);
  el.linkPreviewCopy.addEventListener("click", copyActiveLinkPreviewUrl);
  el.quickReplyTool.addEventListener("click", () => setToolTab("quick"));
  el.orderTool.addEventListener("click", () => setToolTab("order"));
  el.abnormalOrderTool?.addEventListener("click", openAbnormalOrdersView);
  el.skillReplyTool.addEventListener("click", () => setToolTab("skill"));
  el.redOnly.addEventListener("change", () => {
    state.messageHasMore = false;
    loadMessages(1, "replace", {
      forceBottom: true,
      redOnly: el.redOnly.checked
    });
  });
  el.accessIn.addEventListener("click", accessIn);
  el.inviteScore?.addEventListener("click", inviteContactScore);
  el.transferAi.addEventListener("click", transferAi);
  el.mobileBackToList?.addEventListener("click", () => setMobilePanel("list"));
  el.mobileOpenTools?.addEventListener("click", () => {
    if (isMobileWorkbench()) {
      setMobilePanel("tool");
      loadToolDataForActiveTab();
    } else {
      toggleToolDrawer();
    }
  });
  el.mobileBackToChat?.addEventListener("click", () => {
    if (isMobileWorkbench()) setMobilePanel("chat");
    else toggleToolDrawer(false);
  });
  el.mobileQuickAbnormalBtn?.addEventListener("click", openAbnormalOrdersView);
  el.mobileNavBar?.addEventListener("click", handleMobileNavClick);
  initMobileViewportAndGestures();
  el.toolDrawerScrim?.addEventListener("click", () => toggleToolDrawer(false));
  el.toolContent.addEventListener("click", handleToolClick);
  el.toolContent.addEventListener("input", handleToolInput);
  el.toolContent.addEventListener("keydown", handleToolKeydown);
  el.messageList.addEventListener("click", handleMessageListClick);
  el.messageList.addEventListener("scroll", handleMessageListScroll);
  el.scrollBottomBtn?.addEventListener("click", () => scrollElementToBottom(el.messageList, { force: true, watchImages: true }));
  el.slashMenuPopover?.addEventListener("click", handleSlashMenuClick);
  el.commandPaletteOverlay?.addEventListener("click", (event) => {
    if (event.target === el.commandPaletteOverlay) closeCommandPalette();
  });
  el.commandPaletteInput?.addEventListener("input", handleCommandPaletteInput);
  el.commandPaletteInput?.addEventListener("keydown", handleCommandPaletteKeydown);
  el.commandPaletteList?.addEventListener("click", handleCommandPaletteClick);
  el.contactList.addEventListener("focusin", () => {
    state.contactListKeyboardActive = true;
  });
  el.contactList.addEventListener("mousedown", () => {
    state.contactListKeyboardActive = true;
  });
  el.contactList.addEventListener("click", handleContactListClick);
  el.contactList.addEventListener("keydown", handleContactListKeydown);
  el.contactList.addEventListener("contextmenu", handleContactContextMenu);
  el.contactList.addEventListener("scroll", () => {
    closeContextMenu();
    handleContactListScroll();
  });
  document.addEventListener("error", handleAvatarImageError, true);
  document.addEventListener("click", closeContextMenu);
  document.addEventListener("click", handleContactListFocusOutside);
  document.addEventListener("click", closeAccountPresetsMenuOnOutside);
  document.addEventListener("click", closeClientSettingsMenuOnOutside);
  document.addEventListener("click", closeEmojiOnOutside);
  window.addEventListener("resize", () => {
    closeContextMenu();
    closeEmojiPopover();
    closeSlashMenu();
    updateMobilePanelState();
  });
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k" && isWorkbenchActive()) {
      event.preventDefault();
      if (state.commandPalette.open) closeCommandPalette();
      else openCommandPalette();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.key === "\\" || event.code === "Backslash") && isWorkbenchActive()) {
      event.preventDefault();
      toggleToolPaneCollapsed();
      return;
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey && ["1", "2", "3"].includes(event.key) && isWorkbenchActive() && state.aiSuggestions?.length) {
      const idx = Number(event.key) - 1;
      if (state.aiSuggestions[idx]) {
        event.preventDefault();
        state.aiSuggestion = state.aiSuggestions[idx];
        renderAiSuggestionCard();
        toast(`已切换至候选 ${idx + 1}`);
        return;
      }
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "o" && isWorkbenchActive()) {
      event.preventDefault();
      openAbnormalOrdersView();
      return;
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "r" && isWorkbenchActive()) {
      event.preventDefault();
      if (state.aiSuggestions?.length) refreshAiSuggestion();
      else generateAiWithRelay();
      return;
    }
    if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown") && isWorkbenchActive()) {
      event.preventDefault();
      jumpFocusInActiveContact(event.key === "ArrowUp" ? "next" : "prev", {
        scope: event.shiftKey ? "all" : "pending"
      });
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "p" && isWorkbenchActive()) {
      event.preventDefault();
      requestDraftOptimizeFromComposer();
      return;
    }
    if (handleGlobalContactListKeydown(event)) return;
    if (event.key === "Escape") {
      closeSlashMenu();
      closeCommandPalette();
      closeAccountPresetsMenu();
      closeContextMenu();
      closeClientSettingsMenu();
      closeEmojiPopover();
      closeFriendRequestsDialog();
      closeToolModal();
      closeLinkPreview();
      hideAiSettings();
    }
  });

  document.querySelectorAll("[data-tool-tab]").forEach((button) => {
    button.addEventListener("click", () => setToolTab(button.dataset.toolTab));
  });

  document.querySelectorAll("[data-list-tab]").forEach((button) => {
    button.addEventListener("click", async () => {
      const nextTab = button.dataset.listTab;
      const hasUnread = getListUnreadCount(nextTab) > 0;
      const sameTab = nextTab === state.listTab;
      if (sameTab && nextTab === "current") {
        const activeId = getContactId(state.activeContact);
        const hasOtherUnread = state.contacts.some((c) => (
          String(getContactId(c)) !== String(activeId) && getContactUnreadCount(c) > 0
        ));
        if (state.activeContact && el.messageList) {
          const summary = focusNavigator
            ? focusNavigator.getSummary(activeId, el.messageList)
            : { current: 0, total: 0, pendingTotal: 0 };
          if (summary.pendingTotal > 0 && summary.current >= summary.pendingTotal) {
            commitActiveContactFocusWatermark({ includeVisible: true, updateDom: true });
            if (hasOtherUnread || hasUnread) {
              const jumpedOther = await jumpToUnreadInActiveList("current", { excludeContactId: activeId });
              if (jumpedOther) return;
            }
            confirmContactReadInBackground(state.activeContact);
            renderContacts();
            scheduleMessageListBottom({ force: true, watchImages: true });
            toast("当前会话重点消息已全部看完");
            return;
          }
          if (summary.pendingTotal > 0) {
            const focusRes = await jumpFocusInActiveContact("next", {
              scope: "pending",
              wrap: false,
              silentIfEmpty: hasUnread
            });
            if (focusRes.jumped) return;
            if (focusRes.exhausted) {
              commitActiveContactFocusWatermark({ includeVisible: true, updateDom: true });
            }
          }
        }
        if (hasOtherUnread || hasUnread) {
          commitActiveContactFocusWatermark({ includeVisible: true, updateDom: true });
          const jumpedOther = await jumpToUnreadInActiveList("current", { excludeContactId: activeId });
          if (jumpedOther) return;
        }
        if (state.activeContact) {
          confirmContactReadInBackground(state.activeContact);
          renderContacts();
          scheduleMessageListBottom({ force: true, watchImages: true });
          return;
        }
      }
      state.listTab = nextTab;
      state.contactListPage = 1;
      state.contactListHasMore = false;
      state.contactListAutoLoading = false;
      state.pendingUnreadJumpTab = hasUnread ? nextTab : "";
      renderConversationTabs();
      await loadContacts();
      if (hasUnread) await jumpToUnreadInActiveList(nextTab);
    });
  });
}

function hydrateLoginFields() {
  const parsed = parseApiBase(state.apiBase);
  el.serverAddress.value = parsed.isFull ? parsed.address : (parsed.host || "192.168.9.83");
  el.serverPort.value = parsed.isFull ? "" : (parsed.port || "18080");
  el.username.value = state.account || "Boom666";
  el.rememberAccount.checked = state.remember;
}

function hydrateAiSettingsFields() {
  el.aiEnabled.checked = state.aiEnabled;
  el.skillAutoReply.checked = state.skillAutoReply;
  el.skillAutoLearn.checked = state.skillAutoLearn;
  if (el.aiProvider) el.aiProvider.value = state.aiProvider;
  el.aiBaseUrl.value = state.aiBaseUrl;
  el.aiApiKey.value = state.aiApiKey;
  syncAiModelSelect();
  el.aiAuthType.value = state.aiAuthType;
  el.aiTemperature.value = state.aiTemperature;
  updateAiButtonState();
}

function hydrateComposerFields() {
  if (el.sendMode) el.sendMode.value = state.sendMode;
  updateComposerStatus();
}

function updateComposerStatus() {
  const shortcut = state.sendMode === "ctrl-enter" ? "Ctrl+Enter 发送" : "Enter 发送";
  const charCount = el.replyText ? String(getReplyTextContent() || "").trim().length : 0;
  const parts = [];
  if (charCount > 0) parts.push(`已输入 ${charCount} 字`);
  if (state.draftImages.length) parts.push(`已附加 ${state.draftImages.length} 张图片`);
  parts.push(shortcut);
  if (charCount === 0 && !state.draftImages.length) {
    parts.push("输入 / 唤起话术 · Ctrl+K 快捷指令 · Alt+A 截图");
  } else {
    parts.push("支持拖拽/粘贴图片与 Alt+A 截图");
  }
  if (el.sendMode) el.sendMode.value = state.sendMode;
  const status = document.querySelector(".composer-status");
  if (status) status.textContent = state.sendingMessage && state.sendingStage
    ? state.sendingStage
    : parts.join(" · ");
}

function updateSendControls() {
  const sending = Boolean(state.sendingMessage);
  if (el.sendText) {
    el.sendText.disabled = sending;
    el.sendText.textContent = sending ? "发送中..." : "发送";
  }
  if (el.sendAiSuggestion) el.sendAiSuggestion.disabled = sending || !state.aiSuggestion || Boolean(state.aiSuggestion.noReply);
  if (el.applyAiSuggestion) el.applyAiSuggestion.disabled = sending || !state.aiSuggestion || Boolean(state.aiSuggestion.noReply);
}

function setSendingStage(stage) {
  state.sendingStage = stage || "";
  updateComposerStatus();
}

async function withSendingLock(task) {
  if (state.sendingMessage) {
    toast("消息正在提交，请不要重复点击。", true);
    return null;
  }
  state.sendingMessage = true;
  state.sendingStage = "正在准备发送...";
  updateSendControls();
  updateComposerStatus();
  try {
    return await task();
  } finally {
    state.sendingMessage = false;
    state.sendingStage = "";
    updateSendControls();
    updateComposerStatus();
    renderAiSuggestionCard();
    if (state.activeTool === "skill") renderToolContent();
  }
}

function showAiSettings() {
  aiSettingsSnapshot = {
    aiProvider: state.aiProvider,
    aiBaseUrl: state.aiBaseUrl,
    aiApiKey: state.aiApiKey,
    aiModel: state.aiModel,
    aiAuthType: state.aiAuthType,
    aiTemperature: state.aiTemperature,
    aiModelOptions: [...(state.aiModelOptions || [])],
    aiProvidersConfig: JSON.parse(JSON.stringify(state.aiProvidersConfig || {}))
  };
  hydrateAiSettingsFields();
  el.aiSettingsOverlay.classList.remove("is-hidden");
  window.setTimeout(() => (el.aiProvider || el.aiBaseUrl).focus(), 0);
}

function hideAiSettings() {
  if (aiSettingsSnapshot) {
    state.aiProvider = aiSettingsSnapshot.aiProvider;
    state.aiBaseUrl = aiSettingsSnapshot.aiBaseUrl;
    state.aiApiKey = aiSettingsSnapshot.aiApiKey;
    state.aiModel = aiSettingsSnapshot.aiModel;
    state.aiAuthType = aiSettingsSnapshot.aiAuthType;
    state.aiTemperature = aiSettingsSnapshot.aiTemperature;
    state.aiModelOptions = [...(aiSettingsSnapshot.aiModelOptions || [])];
    state.aiProvidersConfig = JSON.parse(JSON.stringify(aiSettingsSnapshot.aiProvidersConfig || {}));
    aiSettingsSnapshot = null;
  }
  el.aiSettingsOverlay.classList.add("is-hidden");
}

function toggleClientSettingsMenu(event) {
  event.stopPropagation();
  const open = el.clientSettingsMenu.classList.contains("is-hidden");
  if (open) {
    el.clientSettingsMenu.classList.remove("is-hidden");
    el.clientSettingsButton.setAttribute("aria-expanded", "true");
  } else {
    closeClientSettingsMenu();
  }
}

function closeClientSettingsMenu() {
  if (!el.clientSettingsMenu) return;
  el.clientSettingsMenu.classList.add("is-hidden");
  el.clientSettingsButton?.setAttribute("aria-expanded", "false");
}

function closeClientSettingsMenuOnOutside(event) {
  if (!el.clientSettingsMenu || el.clientSettingsMenu.classList.contains("is-hidden")) return;
  if (el.clientSettingsMenu.contains(event.target) || el.clientSettingsButton.contains(event.target)) return;
  closeClientSettingsMenu();
}

function handleClientSettingsMenuClick(event) {
  const target = event.target.closest("[data-client-menu]");
  if (!target) return;
  event.stopPropagation();
  closeClientSettingsMenu();

  const action = target.dataset.clientMenu;
  if (action === "settings") {
    showClientOptionsModal();
  } else if (action === "database") {
    showDatabaseModal();
  } else if (action === "skill-training") {
    window.open("/skill-training.html", "_blank", "noopener,noreferrer");
  } else if (action === "toggle-campaign-global") {
    const currentlyOn = window.YouChatCampaignUI
      ? window.YouChatCampaignUI.isGlobalEnabled(state.campaignSkill)
      : Boolean(state.campaignSkill?.settings?.globalEnabled);
    saveCampaignSkillSettings({ globalEnabled: !currentlyOn });
  } else if (action === "sound-settings") {
    showSoundSettingsModal();
  } else if (action === "session-devices") {
    showSessionDevicesModal();
  } else if (action === "pause") {
    toggleClientPause();
  } else if (action === "switch-account") {
    showLogin({ forceGlobal: false });
  } else if (action === "logout") {
    showLogin({ forceGlobal: false });
    toast("已退出当前终端，其余在线设备不受影响。");
  } else if (action === "logout-global") {
    if (window.confirm("确定要全局下线所有已连接的桌面端和 Web 设备吗？")) {
      showLogin({ forceGlobal: true });
      toast("已发送全局下线指令。");
    }
  } else if (action === "close") {
    closeWorkbenchWindow();
  }
}

function toggleClientPause() {
  state.clientPaused = !state.clientPaused;
  localStorage.setItem(CLIENT_PAUSED_STORAGE_KEY, String(state.clientPaused));
  if (state.clientPaused) {
    stopAutoRefresh();
    stopSignalRConnection().catch((error) => log("SignalR pause stop failed", { error: error.message }));
    toast("已挂起：自动刷新已暂停。");
  } else {
    startAutoRefresh();
    keepServerSignalROnline({ force: true }).catch((error) => log("server SignalR resume failed", { error: error.message }));
    ensureSignalRConnection().catch((error) => log("SignalR resume failed", { error: error.message }));
    toast("已恢复：自动刷新重新开启。");
  }
  updateClientChromeState();
  updateConnectionState(false);
}

function closeWorkbenchWindow() {
  if (window.YouChatDesktop?.closeWindow) {
    window.YouChatDesktop.closeWindow();
    return;
  }
  toast("浏览器标签页需由浏览器右上角关闭，或使用“仅退出本端”返回登录页。");
}

function updateClientChromeState() {
  if (el.clientPauseMenuText) {
    el.clientPauseMenuText.textContent = state.clientPaused ? "恢复" : "挂起";
  }
  if (el.clientSettingsButton) {
    el.clientSettingsButton.classList.toggle("is-paused", state.clientPaused);
  }
}

const CLIENT_OPTION_SKIP = Symbol("client-option-skip");
const CLIENT_SWITCH_TYPE_OPTIONS = [
  { value: 0, label: "显示昵称" },
  { value: 1, label: "显示备注" },
  { value: 2, label: "备注（昵称）" }
];
const CLIENT_DATABASE_TYPE_OPTIONS = [
  { value: 0, label: "自定义数据库" },
  { value: 2, label: "跟随服务端" }
];
const RED_POINT_CONFIG_GROUPS = [
  {
    title: "订单",
    items: [
      ["firstOrder", "首次下单"],
      ["orderSuccess", "下单成功"],
      ["orderNo", "订单号"],
      ["orderInvalid", "订单失效"],
      ["orderBindError", "订单绑定失败"],
      ["orderRefund", "订单维权"],
      ["orderSettle", "订单结算"],
      ["orderReward", "订单奖励"]
    ]
  },
  {
    title: "查券 / 提现",
    items: [
      ["queryCoupon", "查券"],
      ["querySuccess", "查券成功"],
      ["queryError", "查券异常"],
      ["takeBalSuccess", "提现成功"],
      ["takeBalError", "提现失败"],
      ["takeBalCheck", "提现审核"],
      ["firstTakeBal", "首次提现"],
      ["mdExchange", "兑换免单"]
    ]
  },
  {
    title: "指令 / 消息",
    items: [
      ["callKefu", "呼叫客服"],
      ["superCmd", "超级指令"],
      ["otherCmd", "其他指令"],
      ["aiQA", "智能回复"],
      ["voice", "语音"],
      ["redPack", "红包"],
      ["transfer", "转账"],
      ["unsolicitedMsg", "后台主动发送的消息"]
    ]
  },
  {
    title: "消息提示",
    items: [
      ["redPackCard", "红包卡片"],
      ["addFriend", "好友添加"],
      ["groupCard", "群卡片"],
      ["guidePlaceOrder", "催查券/催下单"],
      ["firstQuery", "首次查询"],
      ["firstQueryReward", "首次查询奖励"],
      ["notPromot", "未参加推广"],
      ["unknowMsg", "系统无法识别的消息"]
    ]
  },
  {
    title: "其他",
    items: [
      ["firstOrderReward", "首单奖励"],
      ["signInSuccess", "签到成功"],
      ["signInError", "签到失败"],
      ["shoppingGuide", "购物导购"]
    ]
  }
];
const RED_POINT_KEYWORD_FIELDS = [
  ["fuzzyList", "模糊关键词"],
  ["preciseList", "精准关键词"],
  ["fuzzyMiniTitleList", "小程序标题模糊"],
  ["preciseMiniTitleList", "小程序标题精准"],
  ["fuzzyCardTitleList", "卡片标题模糊"],
  ["preciseCardTitleList", "卡片标题精准"],
  ["fuzzyCardContentList", "卡片内容模糊"],
  ["preciseCardContentList", "卡片内容精准"]
];

async function showClientOptionsModal() {
  state.clientOptionsLoading = true;
  state.clientOptions = null;
  state.redPointConfigLoading = true;
  state.redPointConfig = null;
  state.redPointConfigError = "";
  openToolModal({
    type: "client-options",
    size: "settings",
    title: "系统设置",
    confirmText: "保存",
    body: renderClientOptionsModal(),
    onConfirm: saveClientOptionsFromModal
  });

  const [optionsResult, redPointResult] = await Promise.allSettled([
    api("/System/GetOptions", {}),
    fetchRedPointConfig()
  ]);

  if (optionsResult.status === "fulfilled") {
    const payload = optionsResult.value;
    state.clientOptions = getData(payload) || payload || {};
    log("client options", summarize(state.clientOptions));
  } else {
    state.clientOptions = { __error: optionsResult.reason?.message || String(optionsResult.reason) };
  }

  if (redPointResult.status === "fulfilled") {
    state.redPointConfig = redPointResult.value;
    log("red point config", summarize(state.redPointConfig));
  } else {
    state.redPointConfigError = redPointResult.reason?.message || String(redPointResult.reason);
  }

  state.clientOptionsLoading = false;
  state.redPointConfigLoading = false;
  if (state.activeModal?.type === "client-options") {
    el.toolModalBody.innerHTML = renderClientOptionsModal();
  }
}

async function fetchRedPointConfig() {
  const [accountResult, contactResult] = await Promise.allSettled([
    api("/Account/GetRedPointConfig", {}, { method: "GET" }),
    api("/Contact/GetRedPointConfig", {}, { method: "GET" })
  ]);

  if (accountResult.status !== "fulfilled") {
    throw accountResult.reason;
  }

  const settings = extractRedPointSettings(accountResult.value);
  const msgTypes = contactResult.status === "fulfilled"
    ? extractRedPointMsgTypes(contactResult.value)
    : [];
  return {
    settings,
    msgTypes,
    contactConfigError: contactResult.status === "rejected" ? contactResult.reason?.message || String(contactResult.reason) : ""
  };
}

function extractRedPointSettings(payload) {
  let data = getData(payload) || payload || {};
  if (data && typeof data === "object" && !Array.isArray(data) && data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
    data = data.data;
  }
  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
}

function extractRedPointMsgTypes(payload) {
  const data = getData(payload);
  if (Array.isArray(data)) return data;
  return getRecords(payload);
}

function renderClientOptionsModal() {
  if (state.clientOptionsLoading) {
    return '<div class="client-modal-loading">正在读取 /System/GetOptions...</div>';
  }
  if (state.clientOptions?.__error) {
    return `
      <div class="client-modal-error">
        <strong>设置读取失败</strong>
        <p>${escapeHtml(state.clientOptions.__error)}</p>
      </div>
      <p class="modal-hint">这里直接调用原生接口 /System/GetOptions，接口恢复后再打开即可看到真实配置。</p>
    `;
  }

  const options = state.clientOptions || {};
  const commonOptions = getClientOptionGroup(options, "commonOptions");
  const jobOptions = getClientOptionGroup(options, "jobOptions");
  const aiOptions = getClientOptionGroup(options, "aiOptions");
  const dataBaseOptions = getClientOptionGroup(options, "dataBaseOptions");
  return `
    <div class="client-settings-shell">
      <section class="client-settings-sheet">
        <div class="client-settings-panel">
          ${renderClientRadioSetting({
            label: "会话显示",
            namespace: "commonOptions",
            key: "switchType",
            value: firstValue(commonOptions.switchType, 0),
            options: CLIENT_SWITCH_TYPE_OPTIONS
          })}
          ${renderClientToggleSetting({
            label: "系统提示音",
            hint: "有新消息时播放提示音。",
            namespace: "commonOptions",
            key: "audioNotice",
            checked: Boolean(commonOptions.audioNotice)
          })}
          ${renderClientToggleSetting({
            label: "系统消息弹窗",
            hint: "收到系统提醒时显示弹窗。",
            namespace: "commonOptions",
            key: "alertSysNotice",
            checked: Boolean(commonOptions.alertSysNotice)
          })}
        </div>

        ${renderRedPointConfigSection()}

        <div class="client-settings-divider">
          <span>定时任务</span>
        </div>

        <div class="client-settings-panel">
          ${renderClientToggleSetting({
            label: "开启任务",
            hint: "启用超时检测和自动任务。",
            namespace: "jobOptions",
            key: "runTimeoutCheckJob",
            checked: Boolean(jobOptions.runTimeoutCheckJob)
          })}
          ${renderClientToggleSetting({
            label: "是否开启自动邀评",
            namespace: "jobOptions",
            key: "autoInviteScore",
            checked: Boolean(jobOptions.autoInviteScore)
          })}
          ${renderClientToggleSetting({
            label: "是否开启留言分发",
            namespace: "jobOptions",
            key: "autoLeaveMsg",
            checked: Boolean(jobOptions.autoLeaveMsg)
          })}
          ${renderClientToggleSetting({
            label: "自动关闭会话",
            hint: "已锁定关闭，避免服务端自动关闭当前会话。",
            namespace: "jobOptions",
            key: "autoShutDown",
            checked: false,
            disabled: true,
            locked: true
          })}
          <div class="client-settings-number-list">
            ${renderClientNumberSetting({
              label: "自动关闭时间(分钟)",
              namespace: "jobOptions",
              key: "closeTime",
              value: firstValue(jobOptions.closeTime, 20),
              min: 0
            })}
            ${renderClientNumberSetting({
              label: "回复超时判定时间(分钟)",
              namespace: "jobOptions",
              key: "timeout",
              value: firstValue(jobOptions.timeout, 5),
              min: 0
            })}
            ${renderClientNumberSetting({
              label: "获取多少小时前的聊天记录",
              namespace: "jobOptions",
              key: "getMsgByDate",
              value: firstValue(jobOptions.getMsgByDate, 2),
              min: 0
            })}
          </div>
        </div>

        <details class="client-settings-advanced">
          <summary>高级配置</summary>
          <div class="client-settings-advanced-grid">
            <section class="client-settings-block compact">
              <h4>常规补充</h4>
              ${renderEditableOptionFields(commonOptions, "commonOptions", {
                exclude: ["audioNotice", "alertSysNotice", "switchType"]
              })}
            </section>
            <section class="client-settings-block compact">
              <h4>任务补充</h4>
              ${renderEditableOptionFields(jobOptions, "jobOptions", {
                exclude: ["runTimeoutCheckJob", "autoInviteScore", "autoLeaveMsg", "autoShutDown", "closeTime", "timeout", "getMsgByDate"]
              })}
            </section>
          </div>
        </details>

        <details class="client-settings-advanced">
          <summary>服务端 AI 与数据库</summary>
          <p class="modal-hint">这里是悠聊服务端原生配置，不会覆盖右上角单独的 Web AI 推荐设置。</p>
          <div class="client-settings-advanced-grid">
            <section class="client-settings-block compact">
              <h4>服务端 AI</h4>
              ${renderEditableOptionFields(aiOptions, "aiOptions")}
            </section>
            <section class="client-settings-block compact">
              <h4>数据库</h4>
              ${renderClientRadioSetting({
                label: "数据库模式",
                namespace: "dataBaseOptions",
                key: "databaseType",
                value: firstValue(dataBaseOptions.databaseType, 0),
                options: CLIENT_DATABASE_TYPE_OPTIONS,
                compact: true
              })}
              ${renderEditableOptionFields(dataBaseOptions, "dataBaseOptions", { exclude: ["databaseType"] })}
            </section>
          </div>
        </details>

        <details class="client-settings-advanced">
          <summary>原始配置 JSON</summary>
          <div class="raw-json-box embedded">
            <pre>${escapeHtml(JSON.stringify(options, null, 2))}</pre>
          </div>
        </details>
      </section>
    </div>
  `;
}

function renderRedPointConfigSection() {
  const loading = state.redPointConfigLoading;
  const error = state.redPointConfigError;
  const config = state.redPointConfig?.settings || {};
  const msgTypes = state.redPointConfig?.msgTypes || [];
  const enabledCount = RED_POINT_CONFIG_GROUPS
    .flatMap((group) => group.items)
    .filter(([key]) => Boolean(config[key])).length;
  const totalCount = RED_POINT_CONFIG_GROUPS.flatMap((group) => group.items).length;
  const keywordRows = RED_POINT_KEYWORD_FIELDS
    .map(([key, label]) => [label, normalizeConfigList(config[key])])
    .filter(([, values]) => values.length);

  return `
    <div class="client-settings-divider">
      <span>显示红点</span>
    </div>
    <section class="client-settings-panel red-point-config-panel">
      <div class="red-point-config-head">
        <div>
          <strong>悠聊红点配置</strong>
          <span>勾选类型命中后，消息会在悠聊中显示红点；聊天区勾选“只显示红点消息”时直接按该配置请求服务端。</span>
        </div>
        <em>${loading ? "读取中" : error ? "读取失败" : `已开启 ${enabledCount}/${totalCount}`}</em>
      </div>
      ${loading ? '<div class="client-modal-loading compact">正在读取 /Account/GetRedPointConfig...</div>' : ""}
      ${error ? `<div class="client-modal-error compact"><strong>红点配置读取失败</strong><p>${escapeHtml(error)}</p></div>` : ""}
      ${!loading && !error ? `
        <div class="red-point-group-grid">
          ${RED_POINT_CONFIG_GROUPS.map((group) => renderRedPointConfigGroup(group, config)).join("")}
        </div>
        <div class="red-point-meta">
          <span>msgType: ${msgTypes.length ? escapeHtml(msgTypes.join(" / ")) : "无"}</span>
          ${state.redPointConfig?.contactConfigError ? `<span>Contact 配置读取失败: ${escapeHtml(state.redPointConfig.contactConfigError)}</span>` : ""}
        </div>
        ${keywordRows.length ? `
          <div class="red-point-keywords">
            ${keywordRows.map(([label, values]) => `
              <div>
                <strong>${escapeHtml(label)}</strong>
                <p>${values.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</p>
              </div>
            `).join("")}
          </div>
        ` : ""}
      ` : ""}
      <p class="modal-hint">当前只读取原生红点配置。服务端文档只暴露 GetRedPointConfig，未确认保存接口前不在 Web 里伪造修改。</p>
    </section>
  `;
}

function renderRedPointConfigGroup(group, config) {
  return `
    <div class="red-point-config-group">
      <h4>${escapeHtml(group.title)}</h4>
      <div class="red-point-chip-list">
        ${group.items.map(([key, label]) => {
          const checked = Boolean(config[key]);
          return `
            <label class="red-point-chip ${checked ? "is-on" : "is-off"}" title="${escapeAttr(key)}">
              <input type="checkbox" disabled ${checked ? "checked" : ""}>
              <span>${escapeHtml(label)}</span>
            </label>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function normalizeConfigList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item || "").trim()).filter(Boolean);
  if (value === undefined || value === null || value === "") return [];
  return splitListValue(value).map((item) => String(item || "").trim()).filter(Boolean);
}

function getClientOptionGroup(options, namespace) {
  return options?.[namespace] || options?.[toPascalCase(namespace)] || {};
}

function renderClientRadioSetting({ label, namespace, key, value, options, compact = false }) {
  const inputName = `client-option-${namespace}-${key}`;
  return `
    <div class="client-setting-row ${compact ? "compact" : ""}">
      <div class="client-setting-copy">
        <strong>${escapeHtml(label)}</strong>
      </div>
      <div class="client-radio-group" role="radiogroup" aria-label="${escapeAttr(label)}">
        ${options.map((item) => `
          <label class="client-radio-item">
            <input
              type="radio"
              name="${escapeAttr(inputName)}"
              data-client-option="${escapeAttr(namespace)}.${escapeAttr(key)}"
              data-client-option-value="${escapeAttr(item.value)}"
              ${Number(value) === Number(item.value) ? "checked" : ""}
            >
            <span>${escapeHtml(item.label)}</span>
          </label>
        `).join("")}
      </div>
    </div>
  `;
}

function renderClientToggleSetting({ label, hint = "", namespace, key, checked, disabled = false, locked = false }) {
  return `
    <label class="client-setting-row is-inline ${locked ? "is-locked" : ""}">
      <div class="client-setting-copy">
        <strong>${escapeHtml(label)}</strong>
        ${hint ? `<span>${escapeHtml(hint)}</span>` : ""}
      </div>
      <span class="client-toggle">
        <input type="checkbox" data-client-option="${escapeAttr(namespace)}.${escapeAttr(key)}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}>
        <i aria-hidden="true"></i>
      </span>
    </label>
  `;
}

function renderClientNumberSetting({ label, namespace, key, value, min = 0 }) {
  return `
    <label class="client-setting-number">
      <span>${escapeHtml(label)}</span>
      <input
        type="number"
        min="${escapeAttr(min)}"
        step="1"
        data-client-option="${escapeAttr(namespace)}.${escapeAttr(key)}"
        value="${escapeAttr(value)}"
      >
    </label>
  `;
}

function renderEditableOptionFields(group, namespace, options = {}) {
  const exclude = new Set((options.exclude || []).map(String));
  const entries = Object.entries(group || {})
    .filter(([, value]) => isEditablePrimitive(value))
    .filter(([key]) => !exclude.has(String(key)));
  if (!entries.length) return '<p class="empty-state compact">当前没有额外可编辑字段。</p>';
  return `
    <div class="client-option-fields">
      ${entries.slice(0, 24).map(([key, value]) => `
        <label class="modal-field compact-field">
          <span>${escapeHtml(key)}</span>
          ${typeof value === "boolean"
            ? `<select data-client-option="${escapeAttr(namespace)}.${escapeAttr(key)}"><option value="true" ${value ? "selected" : ""}>true</option><option value="false" ${!value ? "selected" : ""}>false</option></select>`
            : `<input data-client-option="${escapeAttr(namespace)}.${escapeAttr(key)}" value="${escapeAttr(value ?? "")}" />`}
        </label>
      `).join("")}
    </div>
  `;
}

function isEditablePrimitive(value) {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

async function saveClientOptionsFromModal() {
  const original = state.clientOptions || {};
  if (!Object.keys(original).length || original.__error) {
    toast("没有可保存的客户端设置。", true);
    return false;
  }

  const next = clonePlainObject(original);
  el.toolModalBody.querySelectorAll("[data-client-option]").forEach((input) => {
    const nextValue = readClientOptionInputValue(input);
    if (nextValue === CLIENT_OPTION_SKIP) return;
    const [namespace, key] = String(input.dataset.clientOption || "").split(".");
    if (!namespace || !key) return;
    const sourceGroup = original[namespace] || original[toPascalCase(namespace)] || {};
    const targetGroup = next[namespace] || next[toPascalCase(namespace)] || {};
    targetGroup[key] = castLike(nextValue, sourceGroup[key]);
    if (next[namespace]) next[namespace] = targetGroup;
    else next[toPascalCase(namespace)] = targetGroup;
  });

  try {
    const payload = normalizeClientOptionsForSave(next);
    const response = await fetch(CLIENT_OPTIONS_SAVE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        apiBase: state.apiBase
      })
    });
    const result = await response.json();
    if (!response.ok || result.success === false) {
      throw new Error(getMessage(result) || `HTTP ${response.status}`);
    }
    state.clientOptions = result.options || payload;
    if (result.health) state.databaseRepair.health = result.health;
    toast(result.repaired ? "系统设置已保存，并已把数据库切回 MySQL。" : "系统设置已保存，数据库仍为 MySQL。");
    closeToolModal();
    return true;
  } catch (error) {
    toast(`保存系统设置失败：${error.message}`, true);
    return false;
  }
}

function normalizeClientOptionsForSave(options = {}) {
  const dataBaseOptions = {
    ...(options.dataBaseOptions || options.DataBaseOptions || {})
  };
  const commonOptions = {
    ...(options.commonOptions || options.CommonOptions || {})
  };
  const jobOptions = {
    ...(options.jobOptions || options.JobOptions || {})
  };
  const aiOptions = {
    ...(options.aiOptions || options.AiOptions || {})
  };

  dataBaseOptions.databaseType = 0;
  if (!String(dataBaseOptions.connectionString || "").trim()) {
    dataBaseOptions.connectionString = state.databaseRepair.health?.connectionString || "";
  }
  jobOptions.autoShutDown = false;
  if (jobOptions.closeTime === undefined || jobOptions.closeTime === null || jobOptions.closeTime === "") {
    jobOptions.closeTime = 20;
  }
  if (jobOptions.runTimeoutCheckJob === undefined || jobOptions.runTimeoutCheckJob === null) {
    jobOptions.runTimeoutCheckJob = true;
  }

  return {
    dataBaseOptions,
    commonOptions,
    jobOptions,
    aiOptions
  };
}

function readClientOptionInputValue(input) {
  if (!input) return CLIENT_OPTION_SKIP;
  if (input.matches('input[type="radio"]')) {
    return input.checked ? (input.dataset.clientOptionValue ?? input.value) : CLIENT_OPTION_SKIP;
  }
  if (input.matches('input[type="checkbox"]')) {
    return Boolean(input.checked);
  }
  return input.value;
}

function showDatabaseModal() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  state.databaseModalTab = "repair";
  state.databaseDelete = {
    startTime: state.databaseDelete.startTime || toDateInputValue(start),
    endTime: state.databaseDelete.endTime || toDateInputValue(now),
    confirmText: "",
    deleting: false
  };
  openToolModal({
    type: "database",
    title: "数据库管理",
    confirmText: "执行删除",
    hideConfirm: true,
    body: renderDatabaseModal(),
    onConfirm: deleteChatRecordsFromModal
  });
  updateDatabaseDeleteConfirmState();
  loadDatabaseRepairStatus({ silent: true });
}

function renderDatabaseModal() {
  const tab = state.databaseModalTab === "delete" ? "delete" : "repair";
  const confirmLength = String(state.databaseDelete.confirmText || "").length;
  return `
    <section class="database-delete-panel">
      <nav class="database-delete-tabs" aria-label="数据库管理功能">
        <button type="button" data-db-tab="repair" class="${tab === "repair" ? "is-active" : ""}">数据库修复</button>
        <button type="button" data-db-tab="delete" class="${tab === "delete" ? "is-active" : ""}">删除聊天记录</button>
      </nav>
      ${tab === "repair" ? renderDatabaseRepairPanel() : `
        <div class="database-delete-form">
          <label class="modal-field database-date-range">
            <span><i>*</i> 选择日期：</span>
            <div class="date-range-control">
              <input id="databaseDeleteStart" type="date" value="${escapeAttr(state.databaseDelete.startTime)}" />
              <b aria-hidden="true">→</b>
              <input id="databaseDeleteEnd" type="date" value="${escapeAttr(state.databaseDelete.endTime)}" />
            </div>
            <small>*选择要删除的聊天记录日期范围</small>
          </label>
          <label class="modal-field database-confirm-field">
            <span><i>*</i> 确认删除：</span>
            <div class="confirm-input-wrap">
              <input id="databaseDeleteConfirm" maxlength="50" value="${escapeAttr(state.databaseDelete.confirmText)}" placeholder="请输入确认信息" />
              <em>${confirmLength} / 50</em>
            </div>
            <small>*请输入：${escapeHtml(DATABASE_DELETE_CONFIRM_TEXT)}</small>
          </label>
        </div>
      `}
    </section>
  `;
}

function syncDatabaseDeleteFields() {
  state.databaseDelete.startTime = $("databaseDeleteStart")?.value || "";
  state.databaseDelete.endTime = $("databaseDeleteEnd")?.value || "";
  state.databaseDelete.confirmText = $("databaseDeleteConfirm")?.value || "";
}

function updateDatabaseDeleteConfirmState() {
  if (!state.activeModal || state.activeModal.type !== "database") return;
  syncDatabaseDeleteFields();
  const hasValidRange = isValidDatabaseDeleteRange(state.databaseDelete.startTime, state.databaseDelete.endTime);
  const valid = Boolean(
    state.databaseDelete.startTime &&
    state.databaseDelete.endTime &&
    hasValidRange &&
    state.databaseDelete.confirmText === DATABASE_DELETE_CONFIRM_TEXT &&
    !state.databaseDelete.deleting
  );
  el.toolModalConfirm.disabled = !valid;
  el.toolModalConfirm.textContent = state.databaseDelete.deleting ? "删除中..." : "确定";
  const counter = el.toolModalBody.querySelector(".confirm-input-wrap em");
  if (counter) counter.textContent = `${state.databaseDelete.confirmText.length} / 50`;
}

async function deleteChatRecordsFromModal() {
  syncDatabaseDeleteFields();
  if (!state.databaseDelete.startTime || !state.databaseDelete.endTime) {
    toast("请选择要删除的聊天记录日期范围。", true);
    return false;
  }
  if (!isValidDatabaseDeleteRange(state.databaseDelete.startTime, state.databaseDelete.endTime)) {
    toast("开始日期不能晚于结束日期。", true);
    return false;
  }
  const startTime = toLocalDateTimeString(state.databaseDelete.startTime, false);
  const endTime = toLocalDateTimeString(state.databaseDelete.endTime, true);
  if (state.databaseDelete.confirmText !== DATABASE_DELETE_CONFIRM_TEXT) {
    toast("确认信息不正确，无法删除聊天记录。", true);
    return false;
  }

  state.databaseDelete.deleting = true;
  updateDatabaseDeleteConfirmState();
  try {
    await api("/ChatContent/Delete", {
      startTime,
      endTime
    });
    toast("删除聊天记录请求已提交。");
    closeToolModal();
    await Promise.allSettled([
      loadMessages(1, "replace", { forceBottom: true }),
      state.activeTool === "history" ? loadHistoryMessages(1, "replace", { forceBottom: true }) : Promise.resolve()
    ]);
    return true;
  } catch (error) {
    toast(`删除聊天记录失败：${error.message}`, true);
    return false;
  } finally {
    state.databaseDelete.deleting = false;
    updateDatabaseDeleteConfirmState();
  }
}

function isValidDatabaseDeleteRange(startDate, endDate) {
  if (!startDate || !endDate) return false;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T23:59:59`);
  return !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start.getTime() <= end.getTime();
}

function toLocalDateTimeString(dateText, endOfDay = false) {
  const suffix = endOfDay ? "23:59:59" : "00:00:00";
  return `${dateText} ${suffix}`;
}

function openStatsBackend() {
  const backendUrl = getStatsBackendUrl();
  window.open(backendUrl, "_blank", "noopener,noreferrer");
  toast("已打开原生统计后台页面。");
}

function getStatsBackendUrl() {
  try {
    const url = new URL(state.apiBase);
    url.pathname = "/abnormal";
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return "/abnormal";
  }
}

function showGlobalSearchModal() {
  const now = new Date();
  const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  state.globalSearch = {
    ...state.globalSearch,
    startTime: state.globalSearch.startTime || toDateTimeLocal(start),
    endTime: state.globalSearch.endTime || toDateTimeLocal(now),
    page: 1,
    error: ""
  };
  openToolModal({
    type: "global-search",
    size: "xl",
    title: "聊天记录全局搜索",
    confirmText: "查询",
    body: renderGlobalSearchModal(),
    onConfirm: () => runGlobalSearch(1)
  });
  if (!state.globalSearch.records.length) runGlobalSearch(1, { keepModalOpen: true });
}

async function runGlobalSearch(page = state.globalSearch.page, options = {}) {
  syncGlobalSearchFields();
  state.globalSearch.page = page;
  state.globalSearch.loading = true;
  state.globalSearch.error = "";
  renderActiveModalBody();

  try {
    const payload = await api("/ChatContent/SearchList", {
      contacts: splitListValue(state.globalSearch.contacts),
      robots: splitListValue(state.globalSearch.robots),
      keyWord: state.globalSearch.keyword,
      startTime: fromDateTimeLocal(state.globalSearch.startTime),
      endTime: fromDateTimeLocal(state.globalSearch.endTime),
      index: page,
      size: GLOBAL_SEARCH_PAGE_SIZE
    });
    state.globalSearch.records = getRecordsDeep(payload).map(normalizeGlobalSearchRecord);
    state.globalSearch.total = getTotalDeep(payload);
    state.globalSearch.page = page;
  } catch (error) {
    state.globalSearch.records = [];
    state.globalSearch.total = 0;
    state.globalSearch.error = error.message;
  } finally {
    state.globalSearch.loading = false;
    renderActiveModalBody();
    if (!options.keepModalOpen && !state.globalSearch.error) {
      toast("全局聊天记录查询完成。");
    }
  }
  return false;
}

function renderGlobalSearchModal() {
  const search = state.globalSearch;
  const totalText = search.loading ? "查询中" : search.total ? `共 ${search.total} 条` : "无结果";
  return `
    <div class="global-search-layout">
      <div class="global-search-filters">
        <label class="modal-field">
          <span>关键字</span>
          <input id="globalSearchKeyword" value="${escapeAttr(search.keyword)}" placeholder="消息内容、昵称、订单号" />
        </label>
        <label class="modal-field">
          <span>用户昵称 / ID / 备注</span>
          <input id="globalSearchContacts" value="${escapeAttr(search.contacts)}" placeholder="多个用逗号或空格分隔" />
        </label>
        <label class="modal-field">
          <span>机器人 ID</span>
          <input id="globalSearchRobots" value="${escapeAttr(search.robots)}" placeholder="多个用逗号或空格分隔" />
        </label>
        <label class="modal-field">
          <span>开始时间</span>
          <input id="globalSearchStart" type="datetime-local" value="${escapeAttr(search.startTime)}" />
        </label>
        <label class="modal-field">
          <span>结束时间</span>
          <input id="globalSearchEnd" type="datetime-local" value="${escapeAttr(search.endTime)}" />
        </label>
        <div class="modal-inline-actions">
          <button type="button" class="light-button" data-client-modal-action="global-reset">重置</button>
          <button type="button" class="send-button" data-client-modal-action="global-search">查询</button>
        </div>
      </div>
      <div class="client-table-headline">
        <strong>搜索结果</strong>
        <span>${escapeHtml(totalText)}</span>
      </div>
      ${search.error ? `<div class="client-modal-error compact"><strong>查询失败</strong><p>${escapeHtml(search.error)}</p></div>` : ""}
      <div class="client-table-wrap">
        <table class="client-data-table">
          <thead>
            <tr>
              <th>用户</th>
              <th>所属机器人</th>
              <th>来源</th>
              <th>消息内容</th>
              <th>发送时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${search.records.length ? search.records.map(renderGlobalSearchRow).join("") : `<tr><td colspan="6" class="empty-state">${search.loading ? "正在查询真实聊天记录..." : "暂无聊天记录结果。"}</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="pager-row">
        <button class="mini-action" type="button" data-client-modal-action="global-prev" ${search.page <= 1 || search.loading ? "disabled" : ""}>上一页</button>
        <span>第 ${search.page} 页</span>
        <button class="mini-action" type="button" data-client-modal-action="global-next" ${!hasNextGlobalSearchPage() || search.loading ? "disabled" : ""}>下一页</button>
      </div>
    </div>
  `;
}

function renderGlobalSearchRow(row) {
  return `
    <tr>
      <td><strong>${escapeHtml(row.userName || "-")}</strong>${row.contactId ? `<small>${copyButton(row.contactId)}</small>` : ""}</td>
      <td>${escapeHtml(row.robotName || "-")}${row.robotId ? `<small>${copyButton(row.robotId)}</small>` : ""}</td>
      <td>${escapeHtml(row.source || "-")}</td>
      <td class="client-message-cell">${renderSearchContent(row.content)}</td>
      <td>${escapeHtml(row.time || "-")}</td>
      <td>
        <div class="table-row-actions">
          ${row.contactId ? `<button class="mini-action primary" type="button" data-client-modal-action="global-open-contact" data-contact-id="${escapeAttr(row.contactId)}" data-user-name="${escapeAttr(row.userName || "")}">打开会话</button>` : ""}
          <button class="mini-action" type="button" data-copy="${escapeAttr(row.content)}">复制</button>
        </div>
      </td>
    </tr>
  `;
}

function normalizeGlobalSearchRecord(item, index = 0) {
  const contact = item.contact || {};
  const robot = item.robot || {};
  const contactId = firstValue(item.contactId, item.chatId, contact.id, contact.contactId, "");
  return {
    ...item,
    id: firstValue(item.id, item.msgId, item.messageId, `search-${index}`),
    contactId,
    userName: firstValue(item.userNick, item.nickName, item.contactName, item.userName, contact.userNick, contact.userName, contact.remark, "-"),
    robotName: firstValue(item.robotName, robot.robotRemark, robot.robotName, item.accountName, "-"),
    robotId: firstValue(item.robotId, item.robotUniqueId, robot.robotId, robot.robotUniqueId, ""),
    source: firstValue(item.sourceName, item.source, item.msgTypeName, contentTypeName(item.contentType), messageDirectionName(item), "-"),
    content: getMessageContentText(item) || firstValue(item.message, item.text, item.content, ""),
    time: formatFullTime(firstValue(item.sendTime, item.createTime, item.createDate, item.time, item.msgTime, ""))
  };
}

function hasNextGlobalSearchPage() {
  const search = state.globalSearch;
  return search.records.length >= GLOBAL_SEARCH_PAGE_SIZE && (!search.total || search.page * GLOBAL_SEARCH_PAGE_SIZE < search.total);
}

function syncGlobalSearchFields() {
  state.globalSearch.keyword = $("globalSearchKeyword")?.value.trim() || state.globalSearch.keyword || "";
  state.globalSearch.contacts = $("globalSearchContacts")?.value.trim() || state.globalSearch.contacts || "";
  state.globalSearch.robots = $("globalSearchRobots")?.value.trim() || state.globalSearch.robots || "";
  state.globalSearch.startTime = $("globalSearchStart")?.value || state.globalSearch.startTime || "";
  state.globalSearch.endTime = $("globalSearchEnd")?.value || state.globalSearch.endTime || "";
}

function resetGlobalSearchFilters() {
  state.globalSearch = {
    ...state.globalSearch,
    keyword: "",
    contacts: "",
    robots: "",
    startTime: "",
    endTime: "",
    page: 1,
    total: 0,
    records: [],
    error: ""
  };
  showGlobalSearchModal();
}

function showClientStatsModal() {
  const now = new Date();
  const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  state.clientStats = {
    ...state.clientStats,
    startTime: state.clientStats.startTime || toDateTimeLocal(start),
    endTime: state.clientStats.endTime || toDateTimeLocal(now),
    error: ""
  };
  openToolModal({
    type: "client-stats",
    size: "large",
    title: "消息统计面板",
    confirmText: "刷新",
    body: renderClientStatsModal(),
    onConfirm: refreshClientStats
  });
  if (!state.clientStats.data) refreshClientStats({ keepModalOpen: true });
}

async function refreshClientStats(options = {}) {
  syncClientStatsFields();
  state.clientStats.loading = true;
  state.clientStats.error = "";
  renderActiveModalBody();
  try {
    const payload = await api("/Summary/RealTimeSummary", {
      startTime: fromDateTimeLocal(state.clientStats.startTime),
      endTime: fromDateTimeLocal(state.clientStats.endTime)
    });
    const statsData = unwrapPayloadData(payload);
    state.clientStats.data = statsData || payload || {};
    state.clientStats.records = normalizeStatsRecords(statsData);
  } catch (error) {
    state.clientStats.data = null;
    state.clientStats.records = [];
    state.clientStats.error = error.message;
  } finally {
    state.clientStats.loading = false;
    renderActiveModalBody();
    if (!options.keepModalOpen && !state.clientStats.error) toast("消息统计已刷新。");
  }
  return false;
}

function renderClientStatsModal() {
  const stats = state.clientStats;
  const metrics = extractStatsMetrics(stats.data);
  return `
    <div class="client-stats-layout">
      <div class="client-stats-filters">
        <label class="modal-field">
          <span>开始时间</span>
          <input id="clientStatsStart" type="datetime-local" value="${escapeAttr(stats.startTime)}" />
        </label>
        <label class="modal-field">
          <span>结束时间</span>
          <input id="clientStatsEnd" type="datetime-local" value="${escapeAttr(stats.endTime)}" />
        </label>
        <button type="button" class="send-button" data-client-modal-action="stats-refresh">刷新</button>
      </div>
      ${stats.error ? `<div class="client-modal-error compact"><strong>统计读取失败</strong><p>${escapeHtml(stats.error)}</p></div>` : ""}
      <div class="stats-metric-grid">
        ${metrics.length ? metrics.map((metric) => `
          <article class="stats-metric">
            <span>${escapeHtml(metric.label)}</span>
            <strong>${escapeHtml(metric.value)}</strong>
          </article>
        `).join("") : `<p class="empty-state compact">${stats.loading ? "正在读取真实统计..." : "接口未返回可展示指标。"}</p>`}
      </div>
      <div class="stats-chart">
        ${renderStatsChart(stats.records)}
      </div>
      <details class="raw-json-box">
        <summary>查看接口原始返回</summary>
        <pre>${escapeHtml(JSON.stringify(stats.data || {}, null, 2))}</pre>
      </details>
    </div>
  `;
}

function syncClientStatsFields() {
  state.clientStats.startTime = $("clientStatsStart")?.value || state.clientStats.startTime || "";
  state.clientStats.endTime = $("clientStatsEnd")?.value || state.clientStats.endTime || "";
}

function normalizeStatsRecords(data) {
  const records = findFirstArray(unwrapPayloadData(data)) || [];
  return records.map((item, index) => {
    const raw = item && typeof item === "object" ? item : { value: item };
    return {
      label: firstValue(raw.it, raw.time, raw.date, raw.hour, raw.name, raw.title, `${index + 1}`),
      value: toNumber(firstValue(raw.count, raw.total, raw.value, raw.num, 0)),
      raw
    };
  });
}

function extractStatsMetrics(data) {
  const records = normalizeStatsRecords(data);
  if (records.length) {
    const sums = records.reduce((acc, item) => {
      const raw = item.raw || {};
      acc.count += toNumber(raw.count);
      acc.fromUser += toNumber(raw.fromUser);
      acc.fromUserRedpointCount += toNumber(raw.fromUserRedpointCount);
      acc.fromRobot += toNumber(raw.fromRobot);
      acc.fromKefu += toNumber(raw.fromKefu);
      acc.contactCount += toNumber(raw.contactCount);
      acc.maxContactCount = Math.max(acc.maxContactCount, toNumber(raw.contactCount));
      return acc;
    }, {
      count: 0,
      fromUser: 0,
      fromUserRedpointCount: 0,
      fromRobot: 0,
      fromKefu: 0,
      contactCount: 0,
      maxContactCount: 0
    });
    return [
      { label: "消息总量", value: formatStatValue(sums.count) },
      { label: "用户普通消息", value: formatStatValue(sums.fromUser) },
      { label: "用户红点消息", value: formatStatValue(sums.fromUserRedpointCount) },
      { label: "机器人消息", value: formatStatValue(sums.fromRobot) },
      { label: "客服回复", value: formatStatValue(sums.fromKefu) },
      { label: "触达客户", value: formatStatValue(sums.contactCount) },
      { label: "峰值客户", value: formatStatValue(sums.maxContactCount) },
      { label: "时间分段", value: formatStatValue(records.length) }
    ];
  }

  const unwrapped = unwrapPayloadData(data);
  if (!unwrapped || typeof unwrapped !== "object" || Array.isArray(unwrapped)) return [];
  const labels = {
    count: "消息总量",
    fromUser: "用户普通消息",
    fromUserRedpointCount: "用户红点消息",
    fromRobot: "机器人消息",
    fromKefu: "客服回复",
    contactCount: "触达客户",
    userMsgCount: "用户普通消息",
    userRedMsgCount: "用户红点消息",
    robotMsgCount: "机器人消息",
    accountReplyCount: "客服回复",
    userCount: "用户总数",
    total: "总数"
  };
  return Object.entries(unwrapped)
    .filter(([, value]) => value !== "" && value !== null && value !== undefined && !Number.isNaN(Number(value)))
    .slice(0, 8)
    .map(([key, value]) => ({
      label: labels[key] || humanizeKey(key),
      value: formatStatValue(value)
    }));
}

function renderStatsChart(records) {
  const points = (records || [])
    .filter((item) => Number.isFinite(Number(item.value)))
    .map((item) => ({ ...item, value: Number(item.value) }))
    .slice(-36);
  if (!points.length) return '<div class="empty-state compact">暂无可绘制趋势数据。</div>';
  const width = 760;
  const height = 210;
  const padding = { top: 18, right: 22, bottom: 34, left: 44 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const max = Math.max(...points.map((item) => Number(item.value)), 1);
  const step = points.length > 1 ? chartWidth / (points.length - 1) : chartWidth;
  const coords = points.map((item, index) => {
    const x = Math.round(padding.left + index * step);
    const y = Math.round(padding.top + chartHeight - (Number(item.value) / max) * chartHeight);
    return { x, y, item };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${padding.left},${padding.top + chartHeight} ${line} ${padding.left + chartWidth},${padding.top + chartHeight}`;
  const labelIndexes = uniqueNumbers([0, Math.floor((points.length - 1) / 2), points.length - 1]);
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const y = Math.round(padding.top + chartHeight - ratio * chartHeight);
    const value = Math.round(max * ratio);
    return `
      <line x1="${padding.left}" y1="${y}" x2="${padding.left + chartWidth}" y2="${y}" stroke="#e3ebf5" stroke-width="1"></line>
      <text x="${padding.left - 8}" y="${y + 4}" text-anchor="end" fill="#7a8798" font-size="10">${escapeHtml(value)}</text>
    `;
  }).join("");
  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="消息统计趋势">
      <rect x="0" y="0" width="${width}" height="${height}" fill="transparent"></rect>
      ${gridLines}
      <polygon points="${escapeAttr(area)}" fill="rgba(22, 141, 242, 0.1)"></polygon>
      <polyline points="${escapeAttr(line)}" fill="none" stroke="#168df2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
      ${coords.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="4" fill="#0d63c7"><title>${escapeHtml(point.item.label)}：${escapeHtml(point.item.value)}</title></circle>`).join("")}
      ${labelIndexes.map((index) => {
        const point = coords[index];
        return `<text x="${point.x}" y="${height - 10}" text-anchor="${index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}" fill="#68758a" font-size="10">${escapeHtml(point.item.label)}</text>`;
      }).join("")}
    </svg>
  `;
}

function showClientNoticeModal() {
  openToolModal({
    type: "client-notice",
    size: "wide",
    title: "通知",
    confirmText: "刷新",
    body: renderClientNoticeModal(),
    onConfirm: () => loadClientNotices(1)
  });
  loadClientNotices(1, { keepModalOpen: true });
  loadClientNoticeEvents();
}

async function loadClientNoticeEvents() {
  try {
    const payload = await api("/Notice/GetEvents", {
      warnType: state.clientNotice.warnType
    });
    state.clientNotice.events = getRecordsDeep(payload);
    if (state.activeModal?.type === "client-notice") renderActiveModalBody();
  } catch (error) {
    log("notice events failed", { error: error.message });
  }
}

async function loadClientNotices(page = state.clientNotice.page, options = {}) {
  syncClientNoticeFields();
  state.clientNotice.page = page;
  state.clientNotice.loading = true;
  state.clientNotice.error = "";
  renderActiveModalBody();
  try {
    const payload = await api("/Notice/GetList", {
      msgType: state.clientNotice.msgType,
      warnType: state.clientNotice.warnType,
      eventType: state.clientNotice.eventType,
      startTime: fromDateTimeLocal(state.clientNotice.startTime),
      endTime: fromDateTimeLocal(state.clientNotice.endTime),
      accountId: state.accountId || "",
      robotId: "",
      index: page,
      size: CLIENT_NOTICE_PAGE_SIZE
    });
    state.clientNotice.records = getRecordsDeep(payload).map(normalizeNoticeRecord);
    state.clientNotice.total = getTotalDeep(payload);
    state.clientNotice.unread = estimateNoticeUnread(payload, state.clientNotice.records);
    renderClientNoticeBadge();
  } catch (error) {
    state.clientNotice.records = [];
    state.clientNotice.total = 0;
    state.clientNotice.error = error.message;
  } finally {
    state.clientNotice.loading = false;
    renderActiveModalBody();
    if (!options.keepModalOpen && !state.clientNotice.error) toast("通知已刷新。");
  }
  return false;
}

async function loadClientNoticeBadge() {
  try {
    const payload = await api("/Notice/GetList", {
      index: 1,
      size: 50
    });
    const records = getRecordsDeep(payload).map(normalizeNoticeRecord);
    const unreadCount = records.filter((item) => !item.consumed).length;
    state.clientNotice.unread = unreadCount;
    renderClientNoticeBadge();
  } catch (error) {
    log("notice badge failed", { error: error.message });
  }
}

function renderClientNoticeModal() {
  const notice = state.clientNotice;
  const filteredRecords = notice.unreadOnly
    ? (notice.records || []).filter((item) => !item.consumed)
    : (notice.records || []);
  const unconsumedCount = (notice.records || []).filter((item) => !item.consumed).length;
  const totalText = notice.loading
    ? "加载中"
    : notice.unreadOnly
      ? `本页未读 ${filteredRecords.length} 条`
      : notice.total ? `共 ${notice.total} 条` : "暂无通知";
  const eventOptions = normalizeNoticeEvents(notice.events);
  return `
    <div class="client-notice-layout">
      <div class="client-notice-filters">
        <label class="modal-field">
          <span>消息类型</span>
          <input id="clientNoticeMsgType" value="${escapeAttr(notice.msgType)}" placeholder="留空为全部" />
        </label>
        ${renderNoticeFilterField("clientNoticeWarnType", "预警类型", notice.warnType, "warnType")}
        ${eventOptions.length ? `
          <label class="modal-field">
            <span>事件类型</span>
            <select id="clientNoticeEventType">
              <option value="">全部事件</option>
              ${eventOptions.map((event) => `<option value="${escapeAttr(event.value)}" ${String(notice.eventType) === String(event.value) ? "selected" : ""}>${escapeHtml(event.label)}</option>`).join("")}
            </select>
          </label>
        ` : renderNoticeFilterField("clientNoticeEventType", "事件类型", notice.eventType, "eventType")}
        <label class="modal-field">
          <span>开始时间</span>
          <input id="clientNoticeStart" type="datetime-local" value="${escapeAttr(notice.startTime)}" />
        </label>
        <label class="modal-field">
          <span>结束时间</span>
          <input id="clientNoticeEnd" type="datetime-local" value="${escapeAttr(notice.endTime)}" />
        </label>
        <button type="button" class="send-button" data-client-modal-action="notice-search">查询</button>
      </div>
      <div class="client-table-headline">
        <strong>通知列表</strong>
        <div class="client-notice-headline-tools">
          <label class="check-inline">
            <input id="clientNoticeUnreadOnly" type="checkbox" ${notice.unreadOnly ? "checked" : ""} />
            <span>仅看未读</span>
          </label>
          <button class="mini-action" type="button" data-client-modal-action="notice-consume-all" ${unconsumedCount === 0 || notice.loading ? "disabled" : ""}>本页全部已读</button>
          <span>${escapeHtml(totalText)}</span>
        </div>
      </div>
      ${notice.error ? `<div class="client-modal-error compact"><strong>通知读取失败</strong><p>${escapeHtml(notice.error)}</p></div>` : ""}
      <div class="notice-list">
        ${filteredRecords.length ? filteredRecords.map(renderNoticeRow).join("") : `<p class="empty-state">${notice.loading ? "正在读取真实通知..." : notice.unreadOnly ? "本页通知已全部阅读。" : "暂无通知数据。"}</p>`}
      </div>
      <div class="pager-row">
        <button class="mini-action" type="button" data-client-modal-action="notice-prev" ${notice.page <= 1 || notice.loading ? "disabled" : ""}>上一页</button>
        <span>第 ${notice.page} 页</span>
        <button class="mini-action" type="button" data-client-modal-action="notice-next" ${!hasNextNoticePage() || notice.loading ? "disabled" : ""}>下一页</button>
      </div>
    </div>
  `;
}

function renderNoticeRow(item) {
  return `
    <article class="notice-row ${item.consumed ? "is-read" : ""}">
      <span class="notice-dot" aria-hidden="true"></span>
      <div class="notice-main">
        <strong>${escapeHtml(item.title || item.eventName || "通知")}</strong>
        <p>${escapeHtml(item.content || "-")}</p>
        <small>${escapeHtml([item.warnTypeName, item.robotName, item.time].filter(Boolean).join(" / "))}</small>
      </div>
      <div class="notice-actions">
        <button class="mini-action" type="button" data-copy="${escapeAttr(item.content)}">复制</button>
        <button class="mini-action" type="button" data-client-modal-action="notice-consume" data-notice-id="${escapeAttr(item.id)}" ${item.consumed ? "disabled" : ""}>已读</button>
      </div>
    </article>
  `;
}

function normalizeNoticeRecord(item, index = 0) {
  const consumedValue = firstValue(item.isRead, item.consumed, item.isConsumed, item.status === 1 ? true : "");
  return {
    ...item,
    id: firstValue(item.noticeId, item.id, item.warnId, `notice-${index}`),
    title: firstValue(item.title, item.eventName, item.warnName, item.msgTypeName, "通知"),
    content: firstValue(item.content, item.msg, item.message, item.remark, item.description, ""),
    warnTypeName: firstValue(item.warnTypeName, item.warnType, item.eventTypeName, item.eventType, ""),
    eventName: firstValue(item.eventName, item.eventTypeName, ""),
    robotName: firstValue(item.robotName, item.robotRemark, ""),
    time: formatFullTime(firstValue(item.createTime, item.createdAt, item.time, item.noticeTime, item.noticeDate, "")),
    consumed: consumedValue === true || consumedValue === 1 || consumedValue === "1" || consumedValue === "true"
  };
}

function hasNextNoticePage() {
  const notice = state.clientNotice;
  return notice.records.length >= CLIENT_NOTICE_PAGE_SIZE && (!notice.total || notice.page * CLIENT_NOTICE_PAGE_SIZE < notice.total);
}

function syncClientNoticeFields() {
  state.clientNotice.msgType = $("clientNoticeMsgType")?.value.trim() || state.clientNotice.msgType || "";
  state.clientNotice.warnType = $("clientNoticeWarnType")?.value.trim() || state.clientNotice.warnType || "";
  state.clientNotice.eventType = $("clientNoticeEventType")?.value.trim() || state.clientNotice.eventType || "";
  state.clientNotice.startTime = $("clientNoticeStart")?.value || state.clientNotice.startTime || "";
  state.clientNotice.endTime = $("clientNoticeEnd")?.value || state.clientNotice.endTime || "";
}

async function consumeClientNotice(id) {
  if (!id) return;
  try {
    await api("/Notice/ConsumeNotice", { noticeId: id });
    state.clientNotice.records = state.clientNotice.records.map((item) => (
      String(item.id) === String(id) ? { ...item, consumed: true } : item
    ));
    state.clientNotice.unread = Math.max(0, Number(state.clientNotice.unread || 0) - 1);
    renderClientNoticeBadge();
    renderActiveModalBody();
    toast("通知已标记已读。");
  } catch (error) {
    toast(`通知已读失败：${error.message}`, true);
  }
}

async function consumeAllClientNotices() {
  const targets = (state.clientNotice.records || []).filter((item) => item.id && !item.consumed);
  if (!targets.length) return;
  let succeeded = 0;
  const doneIds = new Set();
  for (const item of targets) {
    try {
      await api("/Notice/ConsumeNotice", { noticeId: item.id });
      doneIds.add(String(item.id));
      succeeded += 1;
    } catch (error) {
      log("consumeAllClientNotices failed", { id: item.id, error: error.message });
    }
  }
  if (doneIds.size) {
    state.clientNotice.records = state.clientNotice.records.map((item) => (
      doneIds.has(String(item.id)) ? { ...item, consumed: true } : item
    ));
    state.clientNotice.unread = Math.max(0, Number(state.clientNotice.unread || 0) - doneIds.size);
    renderClientNoticeBadge();
    renderActiveModalBody();
    toast(`已将本页 ${succeeded} 条通知标为已读。`);
  }
}

function renderClientNoticeBadge() {
  if (!el.clientNoticeBadge) return;
  const count = Number(state.clientNotice.unread || 0);
  el.clientNoticeBadge.textContent = count > 99 ? "99+" : String(count);
  el.clientNoticeBadge.dataset.empty = count ? "false" : "true";
}

function saveAiSettings(event) {
  event.preventDefault();
  state.aiEnabled = el.aiEnabled.checked;
  state.skillAutoReply = el.skillAutoReply.checked;
  state.skillAutoLearn = el.skillAutoLearn.checked;
  state.aiProvider = normalizeAiProviderId(el.aiProvider?.value || state.aiProvider);
  state.aiBaseUrl = normalizeAiBaseUrl(el.aiBaseUrl.value);
  state.aiApiKey = el.aiApiKey.value.trim();
  state.aiModel = normalizeAiModel(getAiModelFieldValue());
  state.aiAuthType = normalizeAiAuthType(el.aiAuthType.value);
  state.aiTemperature = clampAiTemperature(el.aiTemperature.value);
  persistActiveAiProviderDraft();
  persistAiSettings();
  aiSettingsSnapshot = null;
  hydrateAiSettingsFields();
  hideAiSettings();
  toast("AI 设置已保存。");
}

function resetAiSettings() {
  state.aiEnabled = true;
  state.skillAutoReply = false;
  state.skillAutoLearn = false;
  state.aiProvidersConfig = loadAiProviderSettings(true);
  applyAiProviderState(state.aiProvider);
  persistAiSettings();
  hydrateAiSettingsFields();
  toast("AI 设置已恢复默认。");
}

function handleAiPresetClick(event) {
  const target = event.target.closest("[data-ai-preset]");
  if (!target) return;
  const providerId = normalizeAiProviderId(target.dataset.aiPreset);
  if (!AI_PRESETS[providerId]) return;
  persistActiveAiProviderDraft();
  state.aiProvider = providerId;
  applyAiProviderState(providerId);
  hydrateAiSettingsFields();
  if (providerId === "deepseek") {
    toast("已填入 DeepSeek 官方端点和模型，请填写 DeepSeek 平台的 API Key。");
  } else if (providerId === "codebuddy") {
    toast("已切换 CodeBuddy：请填写访问密钥、确认平台给出的 API 端点和模型。");
  } else {
    toast("已填入 sub2 中转端点和模型。");
  }
}

function persistAiSettings() {
  localStorage.setItem("youchat.ai.enabled", String(state.aiEnabled));
  localStorage.setItem("youchat.skill.autoReply", String(state.skillAutoReply));
  localStorage.setItem("youchat.skill.autoLearn", String(state.skillAutoLearn));
  localStorage.setItem(AI_PROVIDER_STORAGE_KEY, state.aiProvider);
  localStorage.setItem(AI_PROVIDER_SETTINGS_STORAGE_KEY, JSON.stringify(state.aiProvidersConfig));
  updateAiButtonState();
}

async function loadAiProviderPresetsFromServer() {
  try {
    const response = await fetch("/ai/providers", { cache: "no-store" });
    const payload = parsePayload(await response.text());
    if (!response.ok || payload?.success === false) {
      throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    }
    const providers = payload?.providers;
    if (providers && typeof providers === "object") {
      const serverKeyFlags = {};
      Object.entries(providers).forEach(([providerId, preset]) => {
        if (!AI_PRESETS[providerId] || !preset || typeof preset !== "object") return;
        // Never take a key from the wire; only learn whether the server has one.
        const { hasKey, apiKey, ...presetRest } = preset;
        serverKeyFlags[providerId] = Boolean(hasKey);
        AI_PRESETS[providerId] = {
          ...AI_PRESETS[providerId],
          ...presetRest
        };
      });
      state.aiServerKeyProviders = serverKeyFlags;
      state.aiProvidersConfig = hydrateAiProviderConfigMap(state.aiProvidersConfig || {});
      state.aiProvider = normalizeAiProviderId(payload?.defaultProvider || state.aiProvider);
      applyAiProviderState(state.aiProvider);
      hydrateAiSettingsFields();
    }
  } catch (error) {
    log("load ai providers", { error: error.message });
  }
}

function normalizeAiBaseUrl(value) {
  const trimmed = String(value || "").trim() || DEFAULT_AI_BASE_URL;
  return trimmed.replace(/\/+$/, "/");
}

function normalizeAiProviderId(value) {
  const key = String(value || DEFAULT_AI_PROVIDER).trim().toLowerCase();
  return AI_PRESETS[key] ? key : DEFAULT_AI_PROVIDER;
}

// True when the server has a key configured for this provider (learned from
// /ai/providers hasKey flags). Lets AI run without the browser ever holding
// the key: proxyAi injects it server-side when we send an empty apiKey.
function aiProviderHasServerKey(providerId = state.aiProvider) {
  const key = normalizeAiProviderId(providerId);
  return Boolean(state.aiServerKeyProviders && state.aiServerKeyProviders[key]);
}

// AI is usable when the agent typed a key OR the server holds one for the
// active provider. Guards call this instead of checking state.aiApiKey.
function hasUsableAiKey() {
  return Boolean(String(state.aiApiKey || "").trim()) || aiProviderHasServerKey(state.aiProvider);
}

function normalizeAiModel(value) {
  const model = String(value || "").trim();
  return !model || model === "gpt-4o-mini" ? DEFAULT_AI_MODEL : model;
}

function normalizeAiAuthType(value) {
  const normalized = String(value || DEFAULT_AI_AUTH_TYPE).trim().toLowerCase();
  return normalized === "x-api-key" ? "x-api-key" : DEFAULT_AI_AUTH_TYPE;
}

function cloneAiPresetConfig(providerId) {
  const preset = AI_PRESETS[normalizeAiProviderId(providerId)] || AI_PRESETS[DEFAULT_AI_PROVIDER];
  return {
    label: preset.label,
    baseUrl: normalizeAiBaseUrl(preset.baseUrl || DEFAULT_AI_BASE_URL),
    apiKey: String(preset.apiKey || ""),
    model: normalizeAiModel(preset.model || DEFAULT_AI_MODEL),
    authType: normalizeAiAuthType(preset.authType || DEFAULT_AI_AUTH_TYPE),
    temperature: clampAiTemperature(preset.temperature ?? DEFAULT_AI_TEMPERATURE),
    modelOptions: normalizeAiModelOptions(preset.modelOptions || [preset.model || DEFAULT_AI_MODEL], preset.model || DEFAULT_AI_MODEL)
  };
}

function normalizeAiModelOptions(options, currentModel = "") {
  const list = [];
  const source = Array.isArray(options) ? options : [];
  source.forEach((item) => {
    const model = String(item || "").trim();
    if (model && !list.includes(model)) list.push(model);
  });
  const current = String(currentModel || "").trim();
  if (current && !list.includes(current)) list.unshift(current);
  return list;
}

function loadAiProviderSettings(forceReset = false) {
  if (!forceReset) {
    try {
      const raw = localStorage.getItem(AI_PROVIDER_SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return hydrateAiProviderConfigMap(parsed);
        }
      }
    } catch {
      // Ignore broken local storage and fall back to defaults.
    }

    const legacyBaseUrl = localStorage.getItem("youchat.ai.baseUrl");
    const legacyApiKey = localStorage.getItem("youchat.ai.apiKey");
    const legacyModel = localStorage.getItem("youchat.ai.model");
    const legacyAuthType = localStorage.getItem("youchat.ai.authType");
    const legacyTemperature = localStorage.getItem("youchat.ai.temperature");
    if (legacyBaseUrl || legacyApiKey || legacyModel || legacyAuthType || legacyTemperature) {
      const migrated = hydrateAiProviderConfigMap({
        sub2: {
          baseUrl: legacyBaseUrl || DEFAULT_AI_BASE_URL,
          apiKey: legacyApiKey || DEFAULT_AI_API_KEY,
          model: legacyModel || DEFAULT_AI_MODEL,
          authType: legacyAuthType || DEFAULT_AI_AUTH_TYPE,
          temperature: legacyTemperature ?? DEFAULT_AI_TEMPERATURE
        }
      });
      localStorage.removeItem("youchat.ai.baseUrl");
      localStorage.removeItem("youchat.ai.apiKey");
      localStorage.removeItem("youchat.ai.model");
      localStorage.removeItem("youchat.ai.authType");
      localStorage.removeItem("youchat.ai.temperature");
      localStorage.setItem(AI_PROVIDER_SETTINGS_STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  }
  return hydrateAiProviderConfigMap({});
}

function hydrateAiProviderConfigMap(source = {}) {
  const config = {};
  Object.keys(AI_PRESETS).forEach((providerId) => {
    const preset = cloneAiPresetConfig(providerId);
    const stored = source && typeof source === "object" ? source[providerId] : null;
    const storedModel = String(stored?.model || "").trim();
    config[providerId] = {
      label: preset.label,
      baseUrl: normalizeAiBaseUrl(stored?.baseUrl || preset.baseUrl),
      apiKey: String(stored?.apiKey ?? preset.apiKey ?? ""),
      model: normalizeAiModel(storedModel || preset.model),
      authType: normalizeAiAuthType(stored?.authType || preset.authType),
      temperature: clampAiTemperature(stored?.temperature ?? preset.temperature),
      modelOptions: normalizeAiModelOptions(stored?.modelOptions || preset.modelOptions, storedModel || preset.model)
    };
  });
  return config;
}

function getActiveAiProviderConfig(providerId = state.aiProvider) {
  const key = normalizeAiProviderId(providerId);
  if (!state.aiProvidersConfig || typeof state.aiProvidersConfig !== "object") {
    state.aiProvidersConfig = hydrateAiProviderConfigMap({});
  }
  if (!state.aiProvidersConfig[key]) {
    state.aiProvidersConfig[key] = cloneAiPresetConfig(key);
  }
  return state.aiProvidersConfig[key];
}

function applyAiProviderState(providerId = state.aiProvider) {
  const key = normalizeAiProviderId(providerId);
  const config = getActiveAiProviderConfig(key);
  state.aiProvider = key;
  state.aiBaseUrl = normalizeAiBaseUrl(config.baseUrl);
  state.aiApiKey = String(config.apiKey || "");
  state.aiModel = normalizeAiModel(config.model);
  state.aiAuthType = normalizeAiAuthType(config.authType);
  state.aiTemperature = clampAiTemperature(config.temperature);
  state.aiModelOptions = normalizeAiModelOptions(config.modelOptions, state.aiModel);
}

function persistActiveAiProviderDraft() {
  const key = normalizeAiProviderId(state.aiProvider);
  const config = getActiveAiProviderConfig(key);
  config.baseUrl = normalizeAiBaseUrl(state.aiBaseUrl);
  config.apiKey = String(state.aiApiKey || "");
  config.model = normalizeAiModel(state.aiModel);
  config.authType = normalizeAiAuthType(state.aiAuthType);
  config.temperature = clampAiTemperature(state.aiTemperature);
  config.modelOptions = normalizeAiModelOptions(config.modelOptions, config.model);
  state.aiProvidersConfig[key] = config;
}

function syncAiModelSelect() {
  if (!el.aiModel) return;
  const options = normalizeAiModelOptions(state.aiModelOptions, state.aiModel);
  state.aiModelOptions = options;
  if (!options.length) {
    el.aiModel.innerHTML = `<option value="${escapeAttr(state.aiModel || DEFAULT_AI_MODEL)}">${escapeHtml(state.aiModel || DEFAULT_AI_MODEL)}</option>`;
    el.aiModel.value = state.aiModel || DEFAULT_AI_MODEL;
    if (el.aiModelCustom) el.aiModelCustom.value = "";
    return;
  }
  el.aiModel.innerHTML = options.map((model) => (
    `<option value="${escapeAttr(model)}"${model === state.aiModel ? " selected" : ""}>${escapeHtml(model)}</option>`
  )).join("");
  if (options.includes(state.aiModel)) {
    el.aiModel.value = state.aiModel;
    if (el.aiModelCustom) el.aiModelCustom.value = "";
  } else {
    if (options.length) el.aiModel.value = options[0];
    if (el.aiModelCustom) el.aiModelCustom.value = state.aiModel;
  }
}

function getAiModelFieldValue() {
  const custom = String(el.aiModelCustom?.value || "").trim();
  if (custom) return custom;
  return String(el.aiModel?.value || state.aiModel || DEFAULT_AI_MODEL).trim();
}

function syncAiSettingsDraftFromFields() {
  state.aiProvider = normalizeAiProviderId(el.aiProvider?.value || state.aiProvider);
  state.aiBaseUrl = normalizeAiBaseUrl(el.aiBaseUrl?.value || state.aiBaseUrl);
  state.aiApiKey = String(el.aiApiKey?.value || state.aiApiKey || "").trim();
  state.aiModel = normalizeAiModel(getAiModelFieldValue());
  state.aiAuthType = normalizeAiAuthType(el.aiAuthType?.value || state.aiAuthType);
  state.aiTemperature = clampAiTemperature(el.aiTemperature?.value ?? state.aiTemperature);
}

function handleAiProviderChange(event) {
  syncAiSettingsDraftFromFields();
  persistActiveAiProviderDraft();
  state.aiProvider = normalizeAiProviderId(event.target.value);
  applyAiProviderState(state.aiProvider);
  hydrateAiSettingsFields();
}

async function fetchAiModelsForActiveProvider() {
  if (state.aiFetchingModels) return;
  state.aiProvider = normalizeAiProviderId(el.aiProvider?.value || state.aiProvider);
  state.aiBaseUrl = normalizeAiBaseUrl(el.aiBaseUrl.value);
  state.aiApiKey = el.aiApiKey.value.trim();
  state.aiAuthType = normalizeAiAuthType(el.aiAuthType.value);
  state.aiModel = normalizeAiModel(getAiModelFieldValue());
  state.aiFetchingModels = true;
  updateAiButtonState();
  try {
    const response = await fetch("/ai/models", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        providerId: state.aiProvider,
        baseUrl: state.aiBaseUrl,
        apiKey: state.aiApiKey,
        authType: state.aiAuthType
      })
    });
    const payload = parsePayload(await response.text());
    const models = Array.isArray(payload?.models) ? payload.models : [];
    if (!response.ok) throw new Error(formatAiErrorMessage(payload, response.status));
    if (!models.length) throw new Error(payload?.warning || "未获取到模型列表");
    state.aiModelOptions = normalizeAiModelOptions(models, state.aiModel);
    if (!state.aiModelOptions.includes(state.aiModel)) state.aiModel = state.aiModelOptions[0] || state.aiModel;
    persistActiveAiProviderDraft();
    syncAiModelSelect();
    toast(payload?.source === "upstream" ? "模型列表已更新。" : "已使用服务端预设模型列表。");
  } catch (error) {
    toast(`获取模型失败：${error.message}`, true);
  } finally {
    state.aiFetchingModels = false;
    updateAiButtonState();
  }
}

function getAiRelayBasePayload(temperature = state.aiTemperature) {
  return {
    providerId: state.aiProvider,
    baseUrl: state.aiBaseUrl,
    apiKey: state.aiApiKey,
    model: state.aiModel,
    authType: state.aiAuthType,
    temperature: clampAiTemperature(temperature)
  };
}

function normalizeSendMode(value) {
  return value === "ctrl-enter" ? "ctrl-enter" : "enter";
}

function clampAiTemperature(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return DEFAULT_AI_TEMPERATURE;
  return Math.min(2, Math.max(0, number));
}

function setButtonLabel(button, text) {
  if (!button) return;
  const label = button.querySelector(".btn-label");
  if (label) label.textContent = text;
  else button.textContent = text;
}

function updateAiButtonState() {
  if (el.aiSuggest) {
    el.aiSuggest.disabled = state.aiGenerating || !state.aiEnabled;
    setButtonLabel(el.aiSuggest, state.aiGenerating ? "AI 生成中" : "AI 推荐");
    el.aiSuggest.title = state.aiEnabled ? "" : "AI 推荐已在设置中关闭";
  }
  [el.optimizeDraft, el.optimizeDraftInline].filter(Boolean).forEach((button) => {
    button.disabled = state.aiGenerating || !state.aiEnabled || !hasUsableAiKey();
    setButtonLabel(button, state.aiGenerating ? "润色中..." : "润色文案");
    button.title = state.aiEnabled ? "把当前输入润色成更温和清晰的话术 (Ctrl+Shift+P)" : "AI 已在设置中关闭";
  });
  if (el.fetchAiModels) {
    el.fetchAiModels.disabled = state.aiFetchingModels;
    el.fetchAiModels.textContent = state.aiFetchingModels ? "获取中" : "获取模型";
  }
  if (el.refreshAiSuggestion) {
    el.refreshAiSuggestion.disabled = state.aiGenerating || !state.aiEnabled || !state.aiSuggestion;
    el.refreshAiSuggestion.textContent = state.aiGenerating ? "生成中" : "换一换";
  }
  renderAiSuggestionCard();
}

Object.assign(AI_PRESETS.sub2, cloneAiPresetConfig("sub2"));
Object.assign(AI_PRESETS.deepseek, cloneAiPresetConfig("deepseek"));
Object.assign(AI_PRESETS.codebuddy, cloneAiPresetConfig("codebuddy"));

function loadStoredApiBase() {
  const stored = localStorage.getItem("youchat.apiBase");
  if (!stored) return DEFAULT_API_BASE;
  const normalized = normalizeApiBase(stored);
  if (LEGACY_DEFAULT_API_BASES.has(normalized)) {
    localStorage.setItem("youchat.apiBase", DEFAULT_API_BASE);
    return DEFAULT_API_BASE;
  }
  return normalized;
}

function parseApiBase(value) {
  const normalized = normalizeApiBase(value || DEFAULT_API_BASE);
  try {
    const url = new URL(normalized);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const isFull = url.protocol === "https:" || path !== "/api";
    return {
      address: normalized,
      host: url.hostname,
      port: url.port || (url.protocol === "https:" ? "443" : "80"),
      isFull
    };
  } catch {
    return { address: DEFAULT_API_BASE, host: "192.168.9.83", port: "18080", isFull: false };
  }
}

function buildApiBase() {
  const address = el.serverAddress.value.trim() || DEFAULT_API_BASE;
  const port = el.serverPort.value.trim();
  return normalizeApiBaseFromFields(address, port);
}

function normalizeApiBaseFromFields(address, port) {
  const raw = String(address || DEFAULT_API_BASE).trim();
  if (/^https?:\/\//i.test(raw)) return normalizeApiBase(raw);
  if (raw.includes("/")) return normalizeApiBase(`http://${raw}`);
  const hostMatch = raw.match(/^([^:]+):(\d+)$/);
  const host = hostMatch ? hostMatch[1] : raw;
  const resolvedPort = port || (hostMatch ? hostMatch[2] : "18080");
  return normalizeApiBase(`http://${host}:${resolvedPort}/api`);
}

function normalizeApiBase(value) {
  const raw = String(value || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
  if (!raw) return DEFAULT_API_BASE;
  return (/^https?:\/\//i.test(raw) ? raw : `http://${raw}`).replace(/\/+$/, "");
}

function getSignalRBaseUrl() {
  try {
    const url = new URL(state.apiBase || DEFAULT_API_BASE);
    const apiPath = url.pathname.replace(/\/+$/, "");
    if (apiPath.toLowerCase().endsWith("/api")) {
      url.pathname = apiPath.slice(0, -4) || "/";
    }
    url.search = "";
    url.hash = "";
    return url.toString().replace(/\/+$/, "");
  } catch {
    return String(state.apiBase || DEFAULT_API_BASE).replace(/\/api\/?$/i, "").replace(/\/+$/, "");
  }
}

function getSignalRAccountId() {
  return window.YouChatSignalRPolicy.normalizeAccountId(getContactListAccountId());
}

function buildSignalRUrl() {
  const base = getSignalRBaseUrl();
  const userName = encodeURIComponent(getSignalRAccountId());
  return `${base}/chathub?mode=client&userName=${userName}`;
}

function isSignalRConnected() {
  return Boolean(state.signalRConnection && state.signalRConnection.state === "Connected");
}

function shouldReportBrowserSignalRError(error) {
  if (state.serverSignalRStatus === "connected") return false;
  const message = String(error?.message || error || "");
  return !/HTTPS.*HTTP SignalR|disabled browser direct HTTP SignalR/i.test(message);
}

async function ensureSignalRConnection() {
  if (!window.signalR?.HubConnectionBuilder) {
    throw new Error("SignalR browser client is not loaded");
  }
  if (window.location.protocol === "https:" && /^http:\/\//i.test(getSignalRBaseUrl())) {
    throw new Error("HTTPS 页面已禁用浏览器直连 HTTP SignalR，请使用本地 SignalR 桥");
  }
  const accountId = getSignalRAccountId();
  if (!accountId) {
    throw new Error("missing account id for SignalR registration");
  }
  const targetUrl = buildSignalRUrl();
  if (isSignalRConnected() && state.signalRUrl === targetUrl) {
    return state.signalRConnection;
  }
  if (state.signalRConnecting) return state.signalRConnecting;

  state.signalRConnecting = (async () => {
    if (state.signalRConnection && state.signalRConnection.state !== "Disconnected") {
      try {
        await state.signalRConnection.stop();
      } catch (error) {
        log("SignalR stop before reconnect failed", { error: error.message });
      }
    }

    const builder = new window.signalR.HubConnectionBuilder()
      .withUrl(targetUrl)
      .withKeepAliveInterval(SIGNALR_KEEP_ALIVE_MS)
      .withAutomaticReconnect();
    if (window.signalR.LogLevel) builder.configureLogging(window.signalR.LogLevel.Warning);
    const connection = builder.build();
    window.YouChatSignalRPolicy.observe(connection, (name) => {
      state.signalRLastNotice = { name, at: Date.now() };
    });
    connection.onreconnecting((error) => {
      state.signalRStatus = "reconnecting";
      if (shouldReportBrowserSignalRError(error)) {
        registerReconnectAttempt("浏览器 SignalR", error || new Error("浏览器 SignalR 正在重连"));
      }
    });
    connection.onclose((error) => {
      state.signalRStatus = "closed";
      if (shouldReportBrowserSignalRError(error)) registerReconnectAttempt("浏览器 SignalR", error || new Error("浏览器 SignalR 已断开"));
      log("SignalR closed", { error: error?.message || "" });
    });
    connection.onreconnected((connectionId) => {
      state.signalRStatus = "connected";
      clearReconnectState("browser-signalr");
      log("SignalR reconnected", { connectionId });
      registerSignalRUser(connection, { isReconnect: true }).catch((error) => log("SignalR register after reconnect failed", { error: error.message }));
    });

    state.signalRStatus = "connecting";
    await withTimeout(connection.start(), SIGNALR_START_TIMEOUT_MS, "SignalR start");
    state.signalRConnection = connection;
    state.signalRUrl = targetUrl;
    await registerSignalRUser(connection);
    state.signalRStatus = "connected";
    clearReconnectState("browser-signalr");
    log("SignalR connected", { url: targetUrl, accountId });
    return connection;
  })();

  try {
    return await state.signalRConnecting;
  } catch (error) {
    if (shouldReportBrowserSignalRError(error)) registerReconnectAttempt("浏览器 SignalR", error);
    throw error;
  } finally {
    state.signalRConnecting = null;
  }
}

async function registerSignalRUser(connection = state.signalRConnection, options = {}) {
  if (!connection || connection.state !== "Connected") return;
  const accountId = getSignalRAccountId();
  if (!accountId) return;
  await connection.invoke("RegisterUser", accountId, false, Boolean(options.isReconnect), 0);
  const recoveryWarnings = [];
  try {
    await connection.invoke("SyncClientState", accountId, false);
  } catch (error) {
    recoveryWarnings.push(`SyncClientState: ${error.message}`);
  }
  try {
    await connection.invoke("EnsureRejoinGroup", accountId, 0);
  } catch (error) {
    recoveryWarnings.push(`EnsureRejoinGroup: ${error.message}`);
  }
  log("SignalR user registered", {
    accountId,
    mode: 0,
    isReconnect: Boolean(options.isReconnect),
    recoveryWarnings
  });
}

function buildServerSignalRKey(accountId = getSignalRAccountId()) {
  return `${normalizeApiBase(state.apiBase || DEFAULT_API_BASE)}::${String(accountId || "").trim()}`;
}

async function ensureServerSignalROnline(options = {}) {
  const accountId = getSignalRAccountId();
  if (!accountId) {
    throw new Error("missing account id for server SignalR registration");
  }

  const key = buildServerSignalRKey(accountId);
  const now = Date.now();
  if (
    !options.force &&
    state.serverSignalRStatus === "connected" &&
    state.serverSignalRKey === key &&
    now - Number(state.serverSignalRLastRegisteredAt || 0) < SERVER_SIGNALR_ONLINE_REFRESH_MS
  ) {
    return {
      success: true,
      cached: true,
      source: "node-signalr-online",
      accountId,
      resolvedApiBase: state.serverSignalRResolvedApiBase
    };
  }

  if (state.serverSignalRConnecting && state.serverSignalRKey === key) {
    return state.serverSignalRConnecting;
  }

  state.serverSignalRKey = key;
  state.serverSignalRStatus = "connecting";
  state.serverSignalRConnecting = (async () => {
    const clientId = window.YouChatDesktopBridge?.getClientId?.() || `web-${Date.now()}`;
    const deviceLabel = window.YouChatDesktopBridge?.getDeviceLabel?.() || "Web 工作台";
    const response = await fetchWithTimeout("/local/signalr/online", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiBase: state.apiBase,
        accountId,
        clientId,
        deviceLabel
      })
    }, SIGNALR_START_TIMEOUT_MS + 3000, "local SignalR online");
    const payload = parsePayload(await response.text());
    if (!response.ok || payload?.success === false) {
      throw new Error(getMessage(payload) || payload?.error || `HTTP ${response.status}`);
    }
    state.serverSignalRStatus = "connected";
    state.serverSignalRLastRegisteredAt = Date.now();
    state.serverSignalRResolvedApiBase = payload?.resolvedApiBase || "";
    if (Array.isArray(payload?.devices)) {
      state.sessionDevices = payload.devices;
      updateConnectionState(false);
    }
    clearReconnectState("server-signalr");
    log("server SignalR online registered", {
      accountId,
      resolvedApiBase: state.serverSignalRResolvedApiBase,
      state: payload?.state || ""
    });
    return payload;
  })();

  try {
    return await state.serverSignalRConnecting;
  } catch (error) {
    state.serverSignalRStatus = "error";
    registerReconnectAttempt("服务端 SignalR", error);
    throw error;
  } finally {
    state.serverSignalRConnecting = null;
  }
}

async function keepServerSignalROnline(options = {}) {
  try {
    return await ensureServerSignalROnline(options);
  } catch (error) {
    log("server SignalR online failed", {
      error: error.message,
      accountId: getSignalRAccountId(),
      apiBase: state.apiBase
    });
    return null;
  }
}

async function stopServerSignalROnline(options = {}) {
  const accountId = getSignalRAccountId();
  const shouldNotifyServer = Boolean(accountId && state.serverSignalRKey);
  state.serverSignalRConnecting = null;
  state.serverSignalRStatus = "idle";
  state.serverSignalRKey = "";
  state.serverSignalRLastRegisteredAt = 0;
  state.serverSignalRResolvedApiBase = "";
  if (!shouldNotifyServer) return null;

  try {
    const clientId = window.YouChatDesktopBridge?.getClientId?.() || "";
    const response = await fetchWithTimeout("/local/signalr/offline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiBase: state.apiBase,
        accountId,
        clientId,
        forceGlobal: Boolean(options.forceGlobal)
      })
    }, SIGNALR_START_TIMEOUT_MS + 3000, "local SignalR offline");
    const payload = parsePayload(await response.text());
    if (!response.ok || payload?.success === false) {
      throw new Error(getMessage(payload) || payload?.error || `HTTP ${response.status}`);
    }
    log("server SignalR offline unregistered", { accountId });
    return payload;
  } catch (error) {
    log("server SignalR offline failed", {
      error: error.message,
      accountId,
      apiBase: state.apiBase
    });
    return null;
  }
}

async function stopSignalRConnection(options = {}) {
  state.signalRConnecting = null;
  await stopServerSignalROnline(options);
  const connection = state.signalRConnection;
  state.signalRConnection = null;
  state.signalRUrl = "";
  if (!connection) return;
  try {
    if (connection.state === "Connected") {
      const accountId = getSignalRAccountId();
      if (accountId) {
        try {
          await connection.invoke("UnRegisterUser", accountId);
        } catch (error) {
          log("SignalR unregister failed", { error: error.message });
        }
      }
    }
    await connection.stop();
  } catch (error) {
    log("SignalR stop failed", { error: error.message });
  } finally {
    state.signalRStatus = "idle";
  }
}

function withTimeout(promise, timeoutMs, label) {
  let timer = null;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = window.setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`)), timeoutMs);
    })
  ]).finally(() => window.clearTimeout(timer));
}

function persistLoginConfig() {
  state.apiBase = buildApiBase().replace(/\/+$/, "");
  const previousAccount = state.account;
  state.account = el.username.value.trim();
  state.remember = el.rememberAccount.checked;
  localStorage.setItem("youchat.apiBase", state.apiBase);
  localStorage.setItem("youchat.remember", String(state.remember));

  if (previousAccount && previousAccount !== state.account) {
    state.accountId = "";
    state.accountIdResolved = false;
    state.contactListAccountIds = [];
    localStorage.removeItem("youchat.accountId");
    localStorage.removeItem(CONTACT_LIST_ACCOUNT_IDS_STORAGE_KEY);
  }

  if (state.remember) {
    localStorage.setItem("youchat.account", state.account);
  } else {
    localStorage.removeItem("youchat.account");
  }

  if (state.token) {
    localStorage.setItem("youchat.token", state.token);
    sessionStorage.setItem("u-token", state.token);
  }
}

async function connect(event) {
  event.preventDefault();
  persistLoginConfig();
  setConnectLoading(true, "检测服务节点…");

  try {
    const options = await api("/System/GetOptions", {}, { timeoutMs: LOGIN_CONNECT_OPTIONS_TIMEOUT_MS });
    state.apiStatus = "已连接";
    log("system options", summarize(options));

    setConnectLoading(true, "读取在线客服…");
    state.accountIdResolved = false;
    const existingAccountId = await ensureContactListAccountId({ timeoutMs: 8000 });

    const hasPassword = Boolean(el.password.value.trim());
    let loginOutcome = { skipped: true, ok: true };
    if (hasPassword && existingAccountId) {
      setConnectLoading(true, "校验登录态…");
      loginOutcome = await loginIfPossible({ timeoutMs: LOGIN_SOFT_AUTH_TIMEOUT_MS, softFail: true });
    } else if (hasPassword && !existingAccountId) {
      setConnectLoading(true, "验证账号登录…");
      loginOutcome = await loginIfPossible({ timeoutMs: LOGIN_STRICT_AUTH_TIMEOUT_MS, softFail: false });
      state.accountIdResolved = false;
      await ensureContactListAccountId({ timeoutMs: 8000 });
    }

    setConnectLoading(true, "建立实时通道…");
    await withTimeout(keepServerSignalROnline({ force: true }), LOGIN_SIGNALR_WAIT_TIMEOUT_MS, "SignalR online")
      .catch((error) => log("initial SignalR wait skipped", { error: error.message }));
    connectRealtimeEventStream();
    hydrateFocusWatermarksFromLocalStorage();
    saveRecentAccountPreset();
    setConnectLoading(false);
    showWorkbench();

    await Promise.allSettled([
      loadContacts(),
      loadFaq(),
      loadFriendRequestBadgeTotals(),
      loadClientNoticeBadge(),
      loadCampaignSkill({ silent: true }),
      loadTaobaoBindGuardStatus({ silent: true }),
      syncFocusWatermarksFromServer()
    ]);
    await Promise.allSettled([
      loadMessages(1, "replace", { forceBottom: true }),
      loadContactInfo(),
      loadToolDataForActiveTab()
    ]);
    startAutoRefresh();
    if (loginOutcome?.fallbackReason) {
      toast(`已进入工作台（${loginOutcome.fallbackReason}）`);
    } else {
      toast("已连接工作台，支持多端同时在线接收消息。");
    }
  } catch (error) {
    state.apiStatus = "连接失败";
    updateConnectionState(true);
    toast(`连接失败：${error.message}`, true);
    log("connect error", { error: error.message, apiBase: state.apiBase });
  } finally {
    setConnectLoading(false);
  }
}

function setConnectLoading(loading, label = "") {
  el.connectButton.disabled = loading;
  el.connectButton.textContent = loading ? (label || "连接中…") : "立即连接";
}

async function loginIfPossible(options = {}) {
  const userName = el.username.value.trim();
  const userPsw = el.password.value.trim();
  if (!userName || !userPsw) return { skipped: true, ok: true };

  try {
    const payload = await api("/System/LogIn", { userName, userPsw }, {
      timeoutMs: options.timeoutMs || LOGIN_STRICT_AUTH_TIMEOUT_MS
    });
    const data = getData(payload);
    const token = data?.token || data?.accessToken || data?.access_token || data?.Authorization || payload?.token;
    if (token) {
      state.token = token;
      persistLoginConfig();
    }

    updateAccountIdentity(payload);

    if (payload?.message) {
      log("login message", { message: payload.message, data });
    }

    if (payload?.data === false) {
      const reason = payload?.message || "云端密码校验未通过，已沿用服务端在线状态";
      if (options.softFail) {
        return { ok: false, fallbackReason: reason };
      }
      throw new Error(payload?.message || "账号或密码验证失败");
    }

    return { ok: true };
  } catch (error) {
    if (options.softFail) {
      log("login skipped; reusing online server session", { error: error.message });
      return { ok: false, timedOut: true, fallbackReason: "云端密码校验超时，已直接沿用服务端在线状态" };
    }
    throw error;
  }
}

function updateAccountIdentity(payload) {
  const data = getData(payload) || {};
  const account = data.account || payload?.account || {};
  const accountId = firstValue(
    account.id,
    account.accId,
    data.accId,
    data.id
  );

  if (accountId) {
    state.accountId = String(accountId);
    state.accountIdResolved = false;
    localStorage.setItem("youchat.accountId", state.accountId);
  }
}

function showWorkbench() {
  el.loginView.classList.add("is-hidden");
  el.workbenchView.classList.remove("is-hidden");
  el.operatorName.textContent = `客服 ${state.account || "未登录"}`;
  updateConnectionState(false);
  updateClientChromeState();
  updateMobilePanelState();
}

function showLogin(options = {}) {
  stopAutoRefresh();
  eventStream?.disconnect();
  state.sseConnected = false;
  clearReconnectState("login");
  stopSignalRConnection(options).catch((error) => log("SignalR stop on login view failed", { error: error.message }));
  el.workbenchView.classList.add("is-hidden");
  el.loginView.classList.remove("is-hidden");
  renderAccountPresetsMenu();
  setMobilePanel("list");
}

function isWorkbenchActive() {
  return Boolean(el.workbenchView && !el.workbenchView.classList.contains("is-hidden"));
}

function formatReconnectError(error) {
  const message = String(error?.message || error || "连接失败").trim();
  return message.replace(/\s+/g, " ").slice(0, 180);
}

function startReconnectTimer() {
  if (state.reconnect.timer) return;
  state.reconnect.timer = window.setInterval(renderReconnectDialog, 1000);
}

function stopReconnectTimer() {
  if (state.reconnect.timer) window.clearInterval(state.reconnect.timer);
  state.reconnect.timer = null;
}

function registerReconnectAttempt(source, error) {
  if (!isWorkbenchActive() || state.clientPaused) return;
  const now = Date.now();
  if (!state.reconnect.visible) {
    state.reconnect.visible = true;
    state.reconnect.startedAt = now;
    state.reconnect.deadlineAt = now + RECONNECT_LOGIN_REDIRECT_MS;
    state.reconnect.attempt = 0;
    state.reconnect.logs = [];
  }

  const attempt = state.reconnect.attempt + 1;
  const message = formatReconnectError(error);
  state.reconnect.attempt = attempt;
  state.reconnect.lastSource = source;
  state.reconnect.lastError = message;
  state.reconnect.logs.unshift({
    id: `${now}-${attempt}`,
    attempt,
    source,
    message,
    time: new Date(now).toLocaleTimeString()
  });
  state.reconnect.logs = state.reconnect.logs.slice(0, RECONNECT_LOG_LIMIT);
  state.apiStatus = "重连中";
  updateConnectionState(true);
  startReconnectTimer();
  renderReconnectDialog();
}

function clearReconnectState(reason = "") {
  if (!state.reconnect.visible && !state.reconnect.logs.length) return;
  state.reconnect.visible = false;
  state.reconnect.startedAt = 0;
  state.reconnect.deadlineAt = 0;
  state.reconnect.attempt = 0;
  state.reconnect.logs = [];
  state.reconnect.lastSource = "";
  state.reconnect.lastError = "";
  stopReconnectTimer();
  if (el.reconnectOverlay) el.reconnectOverlay.classList.add("is-hidden");
  if (reason && state.apiStatus === "重连中") {
    state.apiStatus = "已连接";
    updateConnectionState(false);
  }
}

function renderReconnectDialog() {
  if (!el.reconnectOverlay || !state.reconnect.visible) return;
  const remaining = Math.max(0, Math.ceil((Number(state.reconnect.deadlineAt || 0) - Date.now()) / 1000));
  if (remaining <= 0) {
    toast("重连超时，已返回登录页，请重新连接。", true);
    showLogin();
    return;
  }

  el.reconnectOverlay.classList.remove("is-hidden");
  el.reconnectTitle.textContent = `正在重新连接...（${remaining}秒后跳转到登录页）`;
  el.reconnectSubtitle.textContent = state.reconnect.lastSource
    ? `${state.reconnect.lastSource}连接异常，正在等待自动恢复`
    : "正在恢复客服在线状态";
  el.reconnectStateBadge.textContent = `第 ${state.reconnect.attempt || 1} 次`;
  el.reconnectLog.innerHTML = state.reconnect.logs.map((item) => `
    <li>
      <span class="reconnect-dot" aria-hidden="true"></span>
      <div>
        <strong>第 ${escapeHtml(item.attempt)} 次尝试重连...</strong>
        <p>${escapeHtml(item.source)}失败：${escapeHtml(item.message)}</p>
        <small>${escapeHtml(item.time)}</small>
      </div>
    </li>
  `).join("");
}

function handleReconnectManualLogin() {
  toast("已切回登录页，请重新连接服务端。", true);
  showLogin();
}

function updateConnectionState(failed) {
  if (!el.connectionState) return;
  const deviceCount = Array.isArray(state.sessionDevices) ? state.sessionDevices.length : 0;
  let label = state.apiStatus;
  if (state.clientPaused && state.apiStatus === "已连接") {
    label = "已挂起";
  } else if (!failed && state.apiStatus === "已连接") {
    label = deviceCount > 1 ? `在线 · ${deviceCount}端` : "已连接";
  }
  el.connectionState.textContent = label;
  el.connectionState.classList.toggle("offline", Boolean(failed));
  el.connectionState.classList.toggle("is-online", !failed && state.apiStatus === "已连接" && !state.clientPaused);
  el.connectionState.classList.toggle("paused", Boolean(state.clientPaused && !failed));
  updateClientChromeState();
}

function togglePassword() {
  const isPassword = el.password.type === "password";
  el.password.type = isPassword ? "text" : "password";
  el.togglePassword.classList.toggle("is-visible", isPassword);
  el.togglePassword.title = isPassword ? "隐藏密码" : "显示密码";
  el.togglePassword.setAttribute("aria-label", isPassword ? "隐藏密码" : "显示密码");
}

function renderAll() {
  renderContacts();
  renderConversationTabs();
  renderFriendRequestBadge();
  renderActive();
  renderMessages();
  renderToolContent();
  renderWithdrawRiskSignal();
  updateMobilePanelState();
}

function isMobileWorkbench() {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia(MOBILE_WORKBENCH_QUERY).matches;
  }
  return window.innerWidth <= 760;
}

const TABLET_WORKBENCH_QUERY = "(min-width: 761px) and (max-width: 1120px)";

function isTabletWorkbench() {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia(TABLET_WORKBENCH_QUERY).matches;
  }
  return window.innerWidth > 760 && window.innerWidth <= 1120;
}

// 平板/窄笔记本(761-1120px)下工具栏是右侧抽屉，用 data-tool-drawer 开合。
function toggleToolDrawer(open) {
  if (!el.workbenchView) return;
  const next = open === undefined
    ? el.workbenchView.dataset.toolDrawer !== "open"
    : Boolean(open);
  el.workbenchView.dataset.toolDrawer = next ? "open" : "closed";
}

function setMobilePanel(panel) {
  const nextPanel = ["list", "chat", "tool"].includes(panel) ? panel : "list";
  if (state.mobilePanel === "chat" && nextPanel === "list") {
    commitActiveContactFocusWatermark({ includeVisible: true, updateDom: true });
  }
  state.mobilePanel = nextPanel;
  updateMobilePanelState();
}

function updateMobilePanelState() {
  if (!el.workbenchView) return;
  const panel = ["list", "chat", "tool"].includes(state.mobilePanel) ? state.mobilePanel : "list";
  el.workbenchView.dataset.mobilePanel = panel;
  syncMobileChrome();
}

function renderFriendRequestBadge() {
  if (!el.friendRequestBadge) return;
  const count = Number(state.friendRequestBadgeTotal || state.friendSourceCounts.all || state.friendRequestTotal || 0);
  el.friendRequestBadge.textContent = count > 99 ? "99+" : String(count);
  el.friendRequestBadge.dataset.empty = count ? "false" : "true";
}

function renderConversationTabs() {
  let totalUnread = 0;
  document.querySelectorAll("[data-list-tab]").forEach((button) => {
    const tab = button.dataset.listTab;
    const labels = { current: "当前", guestbook: "留言", history: "历史" };
    const count = getConversationTabCount(tab);
    const unread = getListUnreadCount(tab);
    if (tab !== "history") totalUnread += unread;
    button.classList.toggle("is-active", tab === state.listTab);
    button.classList.toggle("has-unread", unread > 0);
    button.setAttribute("aria-label", `${labels[tab] || tab}${count ? ` ${count}` : ""}${unread ? `，${unread} 条未读` : ""}`);
    button.title = "";
    button.innerHTML = `
      <span>${labels[tab] || tab}</span>
      ${unread ? `<i>${unread > 99 ? "99+" : unread}</i>` : (count ? `<em>${formatTabCount(count)}</em>` : "")}
    `;
  });
  window.YouChatDesktopBridge?.syncUnreadCount?.(totalUnread);
  syncMobileChrome();
}

function getConversationTabCount(tab) {
  const total = Number(state.listCounts[tab] || 0);
  if (tab === "history") {
    const serverCount = Number(state.listServerCounts.history || 0);
    if (serverCount || state.listCountSources.history === "server") return serverCount;
  }
  return total;
}

function formatTabCount(value) {
  const count = Number(value || 0);
  return count > 9999 ? "9999+" : String(count);
}

function apiPath(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `/api${normalized}?__target=${encodeURIComponent(state.apiBase)}`;
}

async function fetchWithTimeout(resource, options = {}, timeoutMs = API_REQUEST_TIMEOUT_MS, label = "request", consume) {
  const controller = new AbortController();
  const externalSignal = options.signal;
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromExternal = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", abortFromExternal, { once: true });
  }

  try {
    const response = await fetch(resource, { ...options, signal: controller.signal });
    return consume ? await consume(response) : response;
  } catch (error) {
    if (timedOut) throw new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`);
    if (error?.name === "AbortError") throw new Error(`${label} was canceled`);
    throw error;
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener("abort", abortFromExternal);
  }
}

async function api(path, data = {}, options = {}) {
  const method = options.method || "POST";
  const headers = {};
  // Keep Authorization available for an authenticated reverse proxy.
  if (state.token) headers["X-YouChat-Authorization"] = state.token;
  if (options.headers) Object.assign(headers, options.headers);

  let body;
  if (options.asJson) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(data);
  } else {
    body = toFormData(data);
  }

  const started = Date.now();
  const { response, text } = await fetchWithTimeout(apiPath(path), {
    method,
    headers,
    body: ["GET", "HEAD"].includes(method) ? undefined : body
  }, options.timeoutMs || API_REQUEST_TIMEOUT_MS, `${method} ${path}`, async (response) => ({ response, text: await response.text() }));
  const payload = parsePayload(text);

  log(`${method} ${path}`, {
    status: response.status,
    ms: Date.now() - started,
    request: data,
    response: summarize(payload)
  });

  if (!response.ok) {
    throw new Error(getMessage(payload) || `HTTP ${response.status}`);
  }

  if (payload && payload.success === false) {
    throw new Error(getMessage(payload) || "接口返回失败");
  }

  return payload;
}

function toFormData(data) {
  const form = new FormData();
  Object.entries(data || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== "") form.append(key, item);
      });
      return;
    }
    form.append(key, typeof value === "object" ? JSON.stringify(value) : value);
  });
  return form;
}

function parsePayload(text) {
  if (!text) return null;
  try {
    return JSON.parse(preserveLongIntegers(text));
  } catch {
    return text;
  }
}

function preserveLongIntegers(text) {
  let result = "";
  let inString = false;
  let escaped = false;

  for (let index = 0; index < text.length;) {
    const char = text[index];

    if (inString) {
      result += char;
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === "\"") {
        inString = false;
      }
      index += 1;
      continue;
    }

    if (char === "\"") {
      inString = true;
      result += char;
      index += 1;
      continue;
    }

    if (char === "-" || (char >= "0" && char <= "9")) {
      const previous = previousNonWhitespace(text, index - 1);
      const match = text.slice(index).match(/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      if (match && [":", ",", "["].includes(previous)) {
        const token = match[0];
        const integerPart = token.replace(/^-/, "").split(/[.eE]/)[0];
        const next = nextNonWhitespace(text, index + token.length);
        if (!/[.eE]/.test(token) && integerPart.length >= 16 && [",", "}", "]"].includes(next)) {
          result += `"${token}"`;
          index += token.length;
          continue;
        }
      }
    }

    result += char;
    index += 1;
  }

  return result;
}

function previousNonWhitespace(text, index) {
  for (let cursor = index; cursor >= 0; cursor -= 1) {
    if (!/\s/.test(text[cursor])) return text[cursor];
  }
  return "";
}

function nextNonWhitespace(text, index) {
  for (let cursor = index; cursor < text.length; cursor += 1) {
    if (!/\s/.test(text[cursor])) return text[cursor];
  }
  return "";
}

function getMessage(payload, seen = null) {
  if (!payload) return "";
  if (typeof payload === "string") return payload.trim();
  if (typeof payload !== "object") return "";
  const visited = seen || new Set();
  if (visited.has(payload)) return "";
  visited.add(payload);

  for (const key of ["message", "msg", "error_msg", "detail"]) {
    const val = payload[key];
    if (typeof val === "string" && val.trim()) return val.trim();
    if (val && typeof val === "object") {
      const nested = getMessage(val, visited);
      if (nested) return nested;
    }
  }
  if (payload.error) {
    if (typeof payload.error === "string" && payload.error.trim()) return payload.error.trim();
    if (typeof payload.error === "object") {
      const nested = getMessage(payload.error, visited);
      if (nested) return nested;
      try {
        const serialized = JSON.stringify(payload.error);
        if (serialized && serialized !== "{}" && serialized !== "[]") return serialized.slice(0, 180);
      } catch {
        // Ignore serialization failure.
      }
    }
  }
  if (payload.data && typeof payload.data === "object") {
    for (const key of ["msg", "message", "error_msg", "detail", "error"]) {
      const nested = getMessage(payload.data[key], visited);
      if (nested) return nested;
    }
  }
  return "";
}

function formatAiErrorMessage(parsed, status = 0) {
  const raw = getMessage(parsed);
  const lower = String(raw || "").toLowerCase();
  if (raw && (raw.includes("订阅") || raw.includes("到期"))) {
    return raw;
  }
  if (status === 429 || lower.includes("rate_limit") || lower.includes("rate-limited") || lower.includes("too many requests")) {
    return raw
      ? `当前 AI 模型通道限流，请稍后重试或切换其他模型（${raw}）`
      : "当前 AI 模型通道限流，请稍后重试或在右上角「AI 副驾」设置切换其他模型";
  }
  if (status === 404 || lower.includes("model_not_found") || (status === 400 && lower.includes("not supported"))) {
    return raw
      ? `当前模型暂不可用，请在右上角「AI 副驾」设置切换模型（${raw}）`
      : "当前模型暂不可用，请在右上角「AI 副驾」设置切换其他模型";
  }
  if (status === 401 || status === 403) {
    return raw
      ? `AI 密钥鉴权失败，请检查「AI 副驾」配置（${raw}）`
      : "AI 密钥鉴权失败，请检查「AI 副驾」配置";
  }
  return raw || `HTTP ${status || "未知错误"}`;
}

function getData(payload) {
  if (!payload) return null;
  if (payload.data !== undefined) return payload.data;
  if (payload.result !== undefined) return payload.result;
  if (payload.response !== undefined) return payload.response;
  return payload;
}

function getRecords(payload) {
  const data = getData(payload);
  if (!data || data === 0) return [];
  if (Array.isArray(data)) return data;
  const candidates = [data.records, data.rows, data.list, data.items, data.data, data.result];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = candidate.records || candidate.rows || candidate.list || candidate.items || candidate.data;
      if (Array.isArray(nested)) return nested;
    }
  }
  return [];
}

function getTotal(payload) {
  const data = getData(payload);
  return Number(data?.total || data?.count || getRecords(payload).length || 0);
}

function getExplicitTotal(payload) {
  const data = getData(payload);
  const value = data?.total ?? data?.count ?? payload?.total ?? payload?.count;
  return value === undefined || value === null || value === "" ? null : Number(value);
}

function hasZeroDataPayload(payload) {
  return getData(payload) === 0;
}

function summarize(payload) {
  const text = JSON.stringify(payload);
  if (!text || text.length < 900) return payload;
  return `${text.slice(0, 900)}...`;
}

function getContactListAccountId() {
  return getContactListAccountCandidates()[0] || "";
}

async function getBulkAccessAccountId(contact = state.activeContact) {
  const contactAccountId = firstValue(contact?.accountId, contact?.accId, contact?.csAccountId, contact?.account?.id);
  const candidates = uniqueContactListAccountIds([
    getContactListAccountId(),
    await ensureContactListAccountId(),
    state.accountIdResolved ? state.accountId : "",
    contactAccountId
  ], state.account, { strictShortId: true });
  return candidates[0] || "";
}

function getContactListAccountCandidates() {
  const verified = Array.isArray(state.contactListAccountIds) ? state.contactListAccountIds : [];
  return uniqueContactListAccountIds([
    state.accountIdResolved ? state.accountId : "",
    ...verified,
    verified.includes(String(state.accountId || "")) ? state.accountId : ""
  ], state.account, { strictShortId: true });
}

function buildContactListParams(tab = state.listTab, options = {}) {
  const keyword = options.keyWord ?? options.searchStr ?? el.search?.value?.trim() ?? "";
  const params = {
    pageIndex: options.pageIndex || 1,
    pageSize: options.pageSize || CONTACT_LIST_PAGE_SIZE,
    id: options.id !== undefined ? options.id : 0,
    isGuestbook: false,
    isHistory: false
  };
  if (keyword) params.keyWord = keyword;
  if (tab === "guestbook") params.isGuestbook = true;
  if (tab === "history") params.isHistory = true;
  if (tab === "current" && !options.omitAccountId) {
    const accountId = options.accountIdOverride !== undefined
      ? options.accountIdOverride
      : getContactListAccountId();
    if (accountId) params.accountId = accountId;
  }
  return params;
}

async function ensureContactListAccountId(options = {}) {
  const resolvedAccountId = uniqueContactListAccountIds([state.accountId], state.account, { strictShortId: true })[0] || "";
  if (state.accountIdResolved && resolvedAccountId) return resolvedAccountId;
  const storedCandidate = getContactListAccountId();
  try {
    const payload = await api("/Senstive/GetAccountList", {}, {
      method: "GET",
      timeoutMs: options.timeoutMs || 10000
    });
    const accounts = getRecords(payload);
    const matched = accounts.find((account) => (
      String(account.userName || account.accountName || account.nickName || "") === String(state.account)
    )) || accounts[0];
    rememberContactListAccountIds(accounts, matched);
    const accountId = getContactListAccountCandidates()[0];
    if (accountId) {
      state.accountId = String(accountId);
      state.accountIdResolved = true;
      localStorage.setItem("youchat.accountId", state.accountId);
      return state.accountId;
    }
  } catch (error) {
    log("account list probe failed", { error: error.message });
  }

  if (storedCandidate) return storedCandidate;
  return "";
}

async function fetchContactListWithFallback(tab = state.listTab, options = {}) {
  if (tab !== "current" || options.omitAccountId) {
    return fetchContactListPayload(tab, {
      ...options,
      omitAccountId: tab === "current" ? true : options.omitAccountId
    }, {
      source: tab === "current" ? "global-filtered" : "server"
    });
  }

  let globalResult = null;
  const candidates = getContactListAccountCandidates();
  try {
    if (!candidates.length) globalResult = await fetchContactListPayload(tab, {
      ...options,
      omitAccountId: true
    }, {
      source: "global-filtered"
    });
    if (!candidates.length && isUsefulContactListResult(globalResult)) {
      return globalResult;
    }
  } catch (error) {
    log("contact list client-compatible request failed", { error: error.message });
  }

  const emptyAccountResults = [];
  for (const accountId of candidates) {
    try {
      const result = await fetchContactListPayload(tab, {
        ...options,
        accountIdOverride: accountId
      }, {
        source: "account",
        accountIdUsed: accountId
      });
      if (isUsefulContactListResult(result) || isExplicitEmptyContactListResult(result)) return result;
      emptyAccountResults.push(result);
    } catch (error) {
      log("contact list account filter failed", { accountId, error: error.message });
    }
  }

  if (!globalResult && candidates.length && !emptyAccountResults.length) {
    throw new Error("当前客服会话查询失败，请稍后重试");
  }

  if (globalResult && (isUsefulContactListResult(globalResult) || isExplicitEmptyContactListResult(globalResult) || globalResult.isZeroData)) {
    return {
      ...globalResult,
      source: candidates.length ? "global-fallback" : "global",
      emptyAccountResults
    };
  }

  if (emptyAccountResults.length) {
    return {
      ...emptyAccountResults[0],
      source: "account-empty"
    };
  }
  throw new Error("当前会话列表接口未返回可用数据");
}

async function fetchContactListPayload(tab, options = {}, metadata = {}) {
  const params = buildContactListParams(tab, options);
  const payload = options.ordered
    ? await api("/Contact/GetOrderedContactList", {
      ...params, snapshotId: options.snapshotId || "", prefix: Boolean(options.prefix), selectedId: options.selectedId || ""
    }, { asJson: true, timeoutMs: 60000 })
    : await api("/Contact/GetContactList", params);
  const rawContacts = getRecords(payload).map(normalizeContact).map(applyReadStateToContact);
  const isGlobalCurrent = tab === "current" && String(metadata.source || "").startsWith("global");
  const contacts = sortContacts(isGlobalCurrent ? filterCurrentConversationContacts(rawContacts) : rawContacts);
  const explicitTotal = isGlobalCurrent && !options.ordered ? contacts.length : getExplicitTotal(payload);
  return {
    payload,
    params,
    contacts,
    rawContacts,
    explicitTotal,
    total: isGlobalCurrent && !options.ordered ? contacts.length : getContactListPayloadTotal(payload, contacts),
    snapshotId: payload?.data?.snapshotId || "",
    snapshotReset: Boolean(payload?.data?.snapshotReset),
    hasMore: payload?.data?.hasMore,
    selectedContact: payload?.data?.selectedContact
      ? applyReadStateToContact(normalizeContact(payload.data.selectedContact, 0)) : null,
    isZeroData: hasZeroDataPayload(payload),
    source: metadata.source || "server",
    accountIdUsed: metadata.accountIdUsed || params.accountId || ""
  };
}

function getContactListPayloadTotal(payload, contacts = getRecords(payload)) {
  const explicitTotal = getExplicitTotal(payload);
  if (explicitTotal !== null) return Math.max(0, Number(explicitTotal || 0));
  return hasZeroDataPayload(payload) ? 0 : contacts.length;
}

function getKnownListTotal(tab) {
  return Math.max(
    Number(state.listServerCounts?.[tab] || 0),
    Number(state.listCounts?.[tab] || 0)
  );
}

function shouldPreserveKnownListTotal(tab, result, nextTotal, mode = "replace") {
  if (tab !== "history" || Number(nextTotal || 0) !== 0) return false;
  const knownTotal = getKnownListTotal(tab);
  if (knownTotal <= 0) return false;
  return mode !== "replace" || Boolean(result?.isZeroData) || result?.explicitTotal === null;
}

function isUsefulContactListResult(result) {
  return Boolean(result?.contacts?.length) || Number(result?.explicitTotal || 0) > 0;
}

function isExplicitEmptyContactListResult(result) {
  return result?.explicitTotal === 0 && !result?.isZeroData;
}

function isCurrentConversationContact(contact) {
  if (!contact) return false;
  const conversationId = Number(contact.conversationId || contact.conversation?.id || 0);
  const accountId = Number(contact.accountId || contact.accId || contact.csAccountId || contact.conversation?.accountId || 0);
  return conversationId > 0 && accountId > 0;
}

function filterCurrentConversationContacts(contacts) {
  return (contacts || []).filter(isCurrentConversationContact);
}

function mergeContacts(existingContacts, nextContacts) {
  const merged = new Map();
  [...(existingContacts || []), ...(nextContacts || [])].forEach((contact, index) => {
    const key = String(getContactId(contact) || `contact-${index}`);
    const previous = merged.get(key);
    merged.set(key, previous ? { ...previous, ...contact } : contact);
  });
  return sortContacts([...merged.values()]);
}

function getContactListHasMore({ mode, contacts, pageSize, total, previousHasMore, previousCount, nextCount }) {
  return getPagedHasMore({
    mode,
    records: contacts,
    pageSize,
    total,
    previousHasMore,
    previousCount,
    nextCount
  });
}

function shouldPreserveEmptyContactResult(result, contacts, options = {}) {
  const hasSearch = Boolean(el.search?.value?.trim());
  const existingLooksCurrent = state.contacts.length > 0 && state.contacts.every(isCurrentConversationContact);
  return state.listTab === "current"
    && !hasSearch
    && !options.allowEmpty
    && existingLooksCurrent
    && contacts.length === 0
    && (result?.isZeroData || result?.source === "account-empty");
}

async function loadContactCounts() {
  await ensureContactListAccountId();
  const tabs = ["current", "guestbook", "history"];
  const results = await Promise.allSettled(tabs.map((tab) => (
    fetchContactListWithFallback(tab, { pageSize: 20, keyWord: "" })
  )));

  results.forEach((result, index) => {
    const tab = tabs[index];
    if (result.status !== "fulfilled") {
      if (tab === "current" && state.contacts.length) {
        state.listCounts.current = Math.max(Number(state.listCounts.current || 0), state.contacts.length);
        state.listCountSources.current = "stale";
      }
      log("contact count load failed", { tab, error: result.reason?.message || String(result.reason) });
      return;
    }
    const data = result.value;
    if (tab !== "history" && shouldKeepListLocallyCleared(tab)) {
      state.listServerCounts[tab] = 0;
      state.listCounts[tab] = tab === state.listTab ? state.contacts.length : 0;
      state.listCountSources[tab] = "local-cleared";
      return;
    }
    const existingLooksCurrent = state.contacts.length > 0 && state.contacts.every(isCurrentConversationContact);
    if (tab === "current" && existingLooksCurrent && (data.source === "account-empty" || data.isZeroData)) {
      state.listCounts.current = Math.max(Number(state.listCounts.current || 0), state.contacts.length);
      state.listServerCounts.current = Math.max(Number(state.listServerCounts.current || 0), state.contacts.length);
      state.listCountSources.current = "stale";
      return;
    }
    const normalizedTotal = Math.max(0, Number(data.total || 0));
    const nextTotal = shouldPreserveKnownListTotal(tab, data, normalizedTotal, "count")
      ? getKnownListTotal(tab)
      : normalizedTotal;
    state.listServerCounts[tab] = nextTotal;
    state.listCountSources[tab] = data.source || "server";
    state.listCounts[tab] = nextTotal;
  });
  renderConversationTabs();
}

async function loadContacts(options = {}) {
  const requestedTab = state.listTab;
  const loadToken = ++contactListLoadToken;
  state.contactListLoading = true;
  try {
    await ensureContactListAccountId();
    const mode = options.mode || "replace";
    const page = Number(options.page || (mode === "append" ? (state.contactListPage || 1) + 1
      : mode === "merge" ? state.contactListPage || 1 : 1)) || 1;
    const previousHasMore = state.contactListHasMore;
    const previousCount = state.contacts.length;
    const selectedId = getContactId(state.activeContact);
    const previousContactScrollTop = el.contactList.scrollTop;
    const listAnchor = captureContactListAnchor();
    const previousContactScrollHeight = el.contactList.scrollHeight;
    const previousContactWasNearBottom = isNearBottom(el.contactList, CONTACT_LIST_AUTOLOAD_THRESHOLD);
    const previousToolScrollTop = el.toolContent.scrollTop;
    const previousHistoryList = el.toolContent.querySelector("[data-history-list]");
    const previousHistoryScrollTop = previousHistoryList?.scrollTop || 0;
    const previousHistoryWasNearBottom = isNearBottom(previousHistoryList);
    const preserveScroll = Boolean(options.preserveScroll);
    const result = await fetchContactListWithFallback(requestedTab, {
      pageIndex: page,
      pageSize: options.pageSize || CONTACT_LIST_PAGE_SIZE,
      keyWord: options.keyWord,
      searchStr: options.searchStr,
      omitAccountId: options.omitAccountId,
      accountIdOverride: options.accountIdOverride,
      ordered: true,
      selectedId: preserveScroll ? selectedId : "",
      prefix: mode === "merge",
      snapshotId: mode === "append" ? state.contactListSnapshotId : ""
    });
    if (loadToken !== contactListLoadToken || requestedTab !== state.listTab) {
      log("ignored stale contact list response", {
        requestedTab,
        activeTab: state.listTab,
        mode,
        page
      });
      return;
    }
    let contacts = result.contacts;
    const rawServerTotal = Math.max(0, Number(result.total || 0));
    const serverTotal = shouldPreserveKnownListTotal(requestedTab, result, rawServerTotal, mode)
      ? getKnownListTotal(requestedTab)
      : rawServerTotal;
    state.listServerCounts[requestedTab] = serverTotal;
    state.listCountSources[requestedTab] = result.source || "server";
    let locallyFiltered = false;
    if (requestedTab !== "history") {
      const beforeFilterCount = contacts.length;
      contacts = filterLocallyClearedContacts(requestedTab, contacts);
      locallyFiltered = contacts.length !== beforeFilterCount || shouldKeepListLocallyCleared(requestedTab);
    }

    if (shouldPreserveEmptyContactResult(result, contacts, options)) {
      state.listCountSources.current = "stale";
      state.listUnreadCounts.current = sumContactUnread(state.contacts);
      state.contactListHasMore = false;
      renderConversationTabs();
      renderContacts();
      log("preserved current contacts after ambiguous empty response", {
        source: result.source,
        accountId: result.accountIdUsed,
        fallbackError: result.fallbackError || "",
        previousCount: state.contacts.length
      });
      return;
    }

    const nextContacts = mode === "append" && !result.snapshotReset
      ? mergeContacts(state.contacts, contacts)
      : contacts;
    state.contacts = nextContacts;
    state.contactListSnapshotId = result.snapshotId;
    state.contactListPage = mode === "merge" ? Math.max(state.contactListPage || 1, page) : page;
    state.contactListHasMore = typeof result.hasMore === "boolean" ? result.hasMore : getContactListHasMore({
      mode,
      contacts,
      pageSize: options.pageSize || CONTACT_LIST_PAGE_SIZE,
      total: serverTotal,
      previousHasMore,
      previousCount,
      nextCount: nextContacts.length
    });
    state.totalContacts = requestedTab === "history"
      ? Math.max(nextContacts.length, serverTotal)
      : locallyFiltered
      ? nextContacts.length
      : Math.max(nextContacts.length, serverTotal);
    state.listCounts[requestedTab] = state.totalContacts || state.contacts.length;
    state.listUnreadCounts[requestedTab] = sumContactUnread(state.contacts);
    const previousActiveAvatar = getContactAvatar(state.activeContact);
    state.activeContact = state.contacts.find((contact) => String(getContactId(contact)) === String(selectedId))
      || (preserveScroll ? result.selectedContact : null) || state.contacts[0] || null;
    const activeChanged = String(selectedId || "") !== String(getContactId(state.activeContact) || "");
    const activeAvatarChanged = !activeChanged && previousActiveAvatar !== getContactAvatar(state.activeContact);
    renderConversationTabs();
    renderContacts();
    renderActive();
    if (activeChanged || !state.messages.length) {
      renderMessagesFromContactPreview();
    } else if (activeAvatarChanged) {
      renderMessagesPreservingScroll();
    }
    renderToolContent();
    if (!options.skipCounts) {
      loadContactCounts().catch((error) => log("contact counts failed", { error: error.message }));
    }
    if (mode === "append") {
      restoreContactListAnchor(listAnchor, previousContactScrollTop);
    } else if (preserveScroll) {
      restoreContactListAnchor(listAnchor, previousContactScrollTop);
      el.toolContent.scrollTop = previousToolScrollTop;
      const nextHistoryList = el.toolContent.querySelector("[data-history-list]");
      if (nextHistoryList) {
        if (previousHistoryWasNearBottom) {
          scrollElementToBottom(nextHistoryList, { watchImages: true });
        } else {
          nextHistoryList.scrollTop = previousHistoryScrollTop;
        }
      }
    }
    if (mode !== "append") {
      scheduleContactListViewportFill();
    }
  } catch (error) {
    if (loadToken !== contactListLoadToken || requestedTab !== state.listTab) {
      log("ignored stale contact list failure", {
        requestedTab,
        activeTab: state.listTab,
        error: error.message
      });
      return;
    }
    if (options.preserveScroll && state.contacts.length) {
      state.listCountSources[requestedTab] = "stale";
      renderConversationTabs();
      renderContacts();
      log("contact refresh preserved existing list after failure", { error: error.message });
      return;
    }
    state.contacts = [];
    state.contactListPage = 1;
    state.contactListHasMore = false;
    state.activeContact = null;
    state.messages = [];
    renderAll();
    toast(`会话接口失败：${error.message}`, true);
  } finally {
    if (loadToken === contactListLoadToken) state.contactListLoading = false;
  }
}

function captureContactListAnchor() {
  if (!el.contactList || el.contactList.scrollTop < 1) return null;
  const top = el.contactList.getBoundingClientRect().top;
  const card = [...el.contactList.querySelectorAll("[data-contact-id]")]
    .find((item) => item.getBoundingClientRect().bottom > top);
  return card ? { id: card.dataset.contactId, offset: card.getBoundingClientRect().top - top } : null;
}

function restoreContactListAnchor(anchor, fallback) {
  const card = anchor && el.contactList.querySelector(`[data-contact-id="${CSS.escape(anchor.id)}"]`);
  el.contactList.scrollTop = card
    ? el.contactList.scrollTop + card.getBoundingClientRect().top - el.contactList.getBoundingClientRect().top - anchor.offset
    : fallback;
}

async function showFriendRequestsDialog() {
  state.friendRequestDialogOpen = true;
  await loadFriendRequests(1);
  renderFriendRequestsDialog();
}

async function loadFriendRequests(page = state.friendRequestPage) {
  state.friendRequestLoading = true;
  state.friendRequestPage = page;
  try {
    const result = state.friendRequestSource
      ? await loadFriendRequestsBySource(state.friendRequestSource, page, 10)
      : await loadAllFriendRequestSources(page, 10);
    state.friendRequests = result.records;
    state.friendRequestTotal = result.total;
    if (result.sourceCounts) state.friendSourceCounts = result.sourceCounts;
    if (!state.friendRequestSource) {
      state.friendRequestBadgeTotal = Number(result.sourceCounts?.all ?? result.total ?? 0);
    }
    if (state.friendRequestSource) {
      state.friendSourceCounts = {
        ...state.friendSourceCounts,
        [state.friendRequestSource]: result.total
      };
      state.friendRequestBadgeTotal = Number(state.friendSourceCounts.all || state.friendRequestBadgeTotal || result.total || 0);
    }
    renderFriendRequestBadge();
  } catch (error) {
    state.friendRequests = [];
    state.friendRequestTotal = 0;
    toast(`好友请求接口失败：${error.message}`, true);
  } finally {
    state.friendRequestLoading = false;
  }
}

async function loadFriendRequestBadgeTotals() {
  try {
    const results = await Promise.allSettled(
      FRIEND_ALL_SOURCE_VALUES.map((source) => loadFriendRequestsBySource(source, 1, 1, {
        keyword: "",
        robot: "",
        status: "",
        deviceType: state.friendRequestDeviceType
      }))
    );
    const sourceCounts = {};
    let total = 0;
    results.forEach((result, index) => {
      const source = FRIEND_ALL_SOURCE_VALUES[index];
      if (result.status !== "fulfilled") {
        log("friend badge source load failed", { source, error: result.reason?.message || String(result.reason) });
        return;
      }
      const count = Number(result.value.total || 0);
      sourceCounts[source] = count;
      total += count;
    });
    sourceCounts.all = total;
    state.friendSourceCounts = {
      ...state.friendSourceCounts,
      ...sourceCounts
    };
    state.friendRequestBadgeTotal = total;
    if (!state.friendRequestSource && !state.friendRequestDialogOpen) {
      state.friendRequestTotal = total;
    }
    renderFriendRequestBadge();
  } catch (error) {
    log("friend request badge load failed", { error: error.message });
  }
}

async function loadFriendRequestsBySource(source, page = 1, size = 10, overrides = {}) {
  const scene = source ? Number(source) : "";
  const keyword = overrides.keyword ?? state.friendRequestKeyword;
  const robot = overrides.robot ?? state.friendRequestRobot;
  const deviceType = overrides.deviceType ?? state.friendRequestDeviceType;
  const statusValue = overrides.status ?? state.friendRequestStatus;
  const status = statusValue ? Number(statusValue) : 0;
  const payload = await api("/Contact/GetNewFirend", {
    nickName: keyword,
    robotName: robot,
    deviceTypeValue: deviceType,
    scene,
    scenes: scene || "",
    status,
    index: page,
    current: page,
    size
  });
  return {
    records: getRecords(payload).map(normalizeFriendRequest),
    total: getTotal(payload)
  };
}

async function loadAllFriendRequestSources(page = 1, size = 10) {
  const sourcePageSize = Math.max(size, FRIEND_AGGREGATE_SOURCE_PAGE_SIZE);
  const targetEnd = Math.max(page * size, size);
  const results = await Promise.allSettled(
    FRIEND_ALL_SOURCE_VALUES.map((source) => loadFriendRequestsFromSourceWindow(source, targetEnd, sourcePageSize))
  );
  const records = [];
  let total = 0;
  const sourceCounts = {};

  results.forEach((result, index) => {
    const source = FRIEND_ALL_SOURCE_VALUES[index];
    if (result.status !== "fulfilled") {
      log("friend source load failed", { source, error: result.reason?.message || String(result.reason) });
      return;
    }
    records.push(...result.value.records);
    sourceCounts[source] = Number(result.value.total || 0);
    total += sourceCounts[source];
  });
  sourceCounts.all = total;

  const merged = mergeFriendRequests(records);
  const start = Math.max(0, (page - 1) * size);
  const sliced = merged.slice(start, start + size);
  return {
    records: sliced,
    total: Math.max(total, merged.length),
    sourceCounts
  };
}

async function loadFriendRequestsFromSourceWindow(source, targetEnd, pageSize) {
  const records = [];
  let total = 0;
  const maxPages = Math.max(1, Math.ceil(Math.max(targetEnd, pageSize) / pageSize));

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await loadFriendRequestsBySource(source, page, pageSize);
    total = Number(result.total || total || 0);
    records.push(...result.records);
    const mergedCount = mergeFriendRequests(records).length;
    if (mergedCount >= targetEnd) break;
    if (result.records.length < pageSize) break;
    if (total && records.length >= total) break;
  }

  return {
    records,
    total
  };
}

function mergeFriendRequests(records) {
  const map = new Map();
  records.filter(Boolean).forEach((record) => {
    const key = String(record.id || `${record.robotId || ""}:${record.wxid || ""}:${record.source || ""}`);
    const existing = map.get(key);
    if (!existing || getTimeValue(record.rawReqTime || record.requestTime) >= getTimeValue(existing.rawReqTime || existing.requestTime)) {
      map.set(key, { ...(existing || {}), ...record });
    }
  });
  return [...map.values()].sort((a, b) => getTimeValue(b.rawReqTime || b.requestTime) - getTimeValue(a.rawReqTime || a.requestTime));
}

function normalizeFriendRequest(item, index = 0) {
  return {
    ...item,
    id: firstValue(item.id, item.friendId, item.reqId, item.requestId, `friend-${index}`),
    avatar: item.headImg || item.avatar || item.headImgUrl || "",
    nickName: item.nickName || item.nickname || item.userName || item.wxid || "-",
    wxid: item.wxid || item.userName || "",
    source: item.sceneName || getFriendSourceName(item.scene),
    scene: item.scene,
    requestTime: formatUnixOrDate(item.reqTime || item.requestTime || item.createTime || item.createDate),
    rawReqTime: item.reqTime || item.requestTime || item.createTime || item.createDate,
    robotName: item.deviceRemark || item.deviceName || item.robotName || item.robotRemark || "-",
    robotId: firstValue(item.deviceUniqueId, item.deviceId, item.robotId, item.robotUniqueId, ""),
    deviceTypeValue: Number(firstValue(item.deviceTypeValue, item.deviceType, state.friendRequestDeviceType, 1)),
    status: item.status ?? 0,
    reqMsg: item.reqMsg || item.verifyMsg || ""
  };
}

function getFriendSourceName(scene) {
  const option = FRIEND_SOURCE_OPTIONS.find((item) => String(item.value) === String(scene));
  return option?.label || (scene ? `来源 ${scene}` : "-");
}

function renderFriendRequestsDialog() {
  if (!state.friendRequestDialogOpen) return;
  const overlay = getOrCreateFriendDialog();
  const totalPages = Math.max(1, Math.ceil((state.friendRequestTotal || state.friendRequests.length || 0) / 10));
  overlay.innerHTML = `
    <section class="friend-dialog" role="dialog" aria-modal="true" aria-label="好友请求">
      <header>
        <div class="friend-dialog-title">
          <strong>好友请求</strong>
          <span class="friend-total-chip">${state.friendRequestLoading ? "加载中..." : `共 ${Number(state.friendRequestTotal || state.friendRequests.length || 0)} 条`}</span>
        </div>
        <div class="friend-head-actions">
          <button type="button" class="mini-action" data-friend-action="refresh" ${state.friendRequestLoading ? "disabled" : ""}>刷新</button>
          <button type="button" class="settings-close" data-friend-action="close" aria-label="关闭">${uiIcon("close")}</button>
        </div>
      </header>
      <div class="friend-filters">
        <div class="friend-device-tabs" role="group" aria-label="账号类型">
          <button type="button" data-friend-device="1" class="${state.friendRequestDeviceType === 1 ? "is-active" : ""}">个微</button>
          <button type="button" data-friend-device="2" class="${state.friendRequestDeviceType === 2 ? "is-active" : ""}">企微</button>
        </div>
        <select data-friend-status aria-label="好友申请状态">
          ${FRIEND_STATUS_OPTIONS.map((item) => `<option value="${escapeAttr(item.value)}" ${String(item.value) === String(state.friendRequestStatus) ? "selected" : ""}>${escapeHtml(item.label)}</option>`).join("")}
        </select>
        <div class="friend-source-tags" role="group" aria-label="来源筛选">
          ${FRIEND_SOURCE_OPTIONS.map((item) => `<button type="button" data-friend-source="${escapeAttr(item.value)}" class="${String(item.value) === String(state.friendRequestSource) ? "is-active" : ""}"><span>${escapeHtml(item.label)}</span>${renderFriendSourceCount(item.value)}</button>`).join("")}
        </div>
        <div class="friend-search-controls">
          <input data-friend-keyword value="${escapeAttr(state.friendRequestKeyword)}" placeholder="搜索微信昵称" />
          <input data-friend-robot value="${escapeAttr(state.friendRequestRobot)}" placeholder="搜索所属机器人" />
          <button type="button" class="send-button friend-search-button" data-friend-action="search">查询</button>
        </div>
      </div>
      <div class="friend-table-wrap">
        <table class="friend-table">
          <thead>
            <tr>
              <th>用户</th>
              <th>来源</th>
              <th>状态</th>
              <th>请求时间</th>
              <th>机器人信息</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${state.friendRequests.length ? state.friendRequests.map(renderFriendRequestRow).join("") : `<tr><td colspan="6" class="empty-state">${state.friendRequestLoading ? "加载中..." : "暂无好友请求数据。"}</td></tr>`}
          </tbody>
        </table>
      </div>
      <footer class="friend-pager">
        <button type="button" class="mini-action" data-friend-action="prev" ${state.friendRequestPage <= 1 ? "disabled" : ""}>上一页</button>
        <span>第 ${state.friendRequestPage} / ${totalPages} 页</span>
        <button type="button" class="mini-action" data-friend-action="next" ${state.friendRequestPage >= totalPages ? "disabled" : ""}>下一页</button>
      </footer>
    </section>
  `;
  overlay.classList.remove("is-hidden");
}

function renderFriendSourceCount(source) {
  const key = source || "all";
  const count = Number(state.friendSourceCounts[key] || 0);
  if (!count) return "";
  return `<em class="chip-count">${count > 99 ? "99+" : count}</em>`;
}

function getFriendStatusMeta(status) {
  const num = Number(status);
  if (num === 1) return { label: "已通过", className: "ok" };
  if (num === 2) return { label: "已忽略", className: "muted" };
  return { label: "待处理", className: "warn" };
}

function renderFriendRequestRow(item) {
  const avatar = item.avatar
    ? `<img class="friend-avatar" src="${escapeAttr(getDisplayMediaUrl(item.avatar))}" alt="">`
    : `<span class="friend-avatar">${escapeHtml(getInitial(item.nickName))}</span>`;
  const canOperate = Number(item.status || 0) === 0 || state.friendRequestStatus === "";
  const statusMeta = getFriendStatusMeta(item.status);
  return `
    <tr>
      <td>
        <div class="friend-user-cell">
          ${avatar}
          <div class="friend-user-meta">
            <strong>${escapeHtml(item.nickName)}</strong>
            ${item.wxid ? `<span class="friend-wxid">${copyButton(item.wxid)}</span>` : ""}
            ${item.reqMsg ? `<small class="friend-req-msg">${escapeHtml(item.reqMsg)}</small>` : ""}
          </div>
        </div>
      </td>
      <td><span class="friend-source-pill">${escapeHtml(item.source)}</span></td>
      <td><span class="friend-status-pill ${statusMeta.className}">${escapeHtml(statusMeta.label)}</span></td>
      <td><span class="friend-time">${escapeHtml(item.requestTime || "-")}</span></td>
      <td>
        <div class="friend-robot-cell">
          <span>${escapeHtml(item.robotName || "-")}</span>
          ${item.robotId ? `<small>${copyButton(item.robotId)}</small>` : ""}
        </div>
      </td>
      <td>
        <div class="table-row-actions">
          <button class="mini-action primary" type="button" data-friend-action="accept" data-friend-id="${escapeAttr(item.id)}" data-device-type="${escapeAttr(item.deviceTypeValue)}" ${canOperate ? "" : "disabled"}>通过</button>
          <button class="mini-action ghost" type="button" data-friend-action="ignore" data-friend-id="${escapeAttr(item.id)}" data-device-type="${escapeAttr(item.deviceTypeValue)}" ${canOperate ? "" : "disabled"}>忽略</button>
        </div>
      </td>
    </tr>
  `;
}

function getOrCreateFriendDialog() {
  let overlay = document.getElementById("friendRequestOverlay");
  if (overlay) return overlay;
  overlay = document.createElement("div");
  overlay.id = "friendRequestOverlay";
  overlay.className = "friend-overlay is-hidden";
  overlay.addEventListener("click", handleFriendDialogClick);
  overlay.addEventListener("change", handleFriendDialogChange);
  overlay.addEventListener("keydown", handleFriendDialogKeydown);
  document.body.appendChild(overlay);
  return overlay;
}

function handleFriendDialogClick(event) {
  const overlay = document.getElementById("friendRequestOverlay");
  if (event.target === overlay) {
    closeFriendRequestsDialog();
    return;
  }

  const copyTarget = event.target.closest("[data-copy]");
  if (copyTarget) {
    copyToClipboard(copyTarget.dataset.copy || "");
    return;
  }

  const deviceTarget = event.target.closest("[data-friend-device]");
  if (deviceTarget) {
    state.friendRequestDeviceType = Number(deviceTarget.dataset.friendDevice);
    loadFriendRequests(1).then(renderFriendRequestsDialog);
    return;
  }

  const sourceTarget = event.target.closest("[data-friend-source]");
  if (sourceTarget) {
    state.friendRequestSource = sourceTarget.dataset.friendSource;
    loadFriendRequests(1).then(renderFriendRequestsDialog);
    return;
  }

  const actionTarget = event.target.closest("[data-friend-action]");
  if (!actionTarget) return;
  const action = actionTarget.dataset.friendAction;
  if (action === "close") {
    closeFriendRequestsDialog();
  } else if (action === "refresh") {
    loadFriendRequests(state.friendRequestPage).then(renderFriendRequestsDialog);
  } else if (action === "search") {
    updateFriendRequestFilters();
    loadFriendRequests(1).then(renderFriendRequestsDialog);
  } else if (action === "prev") {
    loadFriendRequests(Math.max(1, state.friendRequestPage - 1)).then(renderFriendRequestsDialog);
  } else if (action === "next") {
    loadFriendRequests(state.friendRequestPage + 1).then(renderFriendRequestsDialog);
  } else if (action === "accept" || action === "ignore") {
    handleFriendRequestDecision(action, actionTarget.dataset.friendId, Number(actionTarget.dataset.deviceType));
  }
}

function handleFriendDialogChange(event) {
  if (event.target.matches("[data-friend-status]")) {
    state.friendRequestStatus = event.target.value;
    loadFriendRequests(1).then(renderFriendRequestsDialog);
  }
}

function handleFriendDialogKeydown(event) {
  if (event.key === "Escape") {
    closeFriendRequestsDialog();
    return;
  }
  if (event.key === "Enter" && (event.target.matches("[data-friend-keyword]") || event.target.matches("[data-friend-robot]"))) {
    updateFriendRequestFilters();
    loadFriendRequests(1).then(renderFriendRequestsDialog);
  }
}

function updateFriendRequestFilters() {
  const overlay = document.getElementById("friendRequestOverlay");
  state.friendRequestKeyword = overlay?.querySelector("[data-friend-keyword]")?.value.trim() || "";
  state.friendRequestRobot = overlay?.querySelector("[data-friend-robot]")?.value.trim() || "";
}

async function handleFriendRequestDecision(action, id, deviceTypeValue) {
  if (!id) return;
  try {
    await api(action === "accept" ? "/Contact/NewFirendAccept" : "/Contact/NewFirendIgnor", {
      deviceTypeValue,
      id
    });
    toast(action === "accept" ? "已通过好友申请。" : "已忽略好友申请。");
    await loadFriendRequests(state.friendRequestPage);
    renderFriendRequestsDialog();
  } catch (error) {
    toast(`${action === "accept" ? "通过" : "忽略"}好友请求失败：${error.message}`, true);
  }
}

function closeFriendRequestsDialog() {
  state.friendRequestDialogOpen = false;
  const overlay = document.getElementById("friendRequestOverlay");
  overlay?.classList.add("is-hidden");
}

function getContactUnreadCount(contact) {
  return [
    contact?.unread,
    contact?.unRead,
    contact?.redDot,
    contact?.unReadCount,
    contact?.redPoint,
    contact?.redpoint
  ].reduce((max, value) => {
    const count = Number(value || 0);
    return Number.isFinite(count) ? Math.max(max, count) : max;
  }, 0);
}

function sumContactUnread(contacts) {
  return contacts.reduce((sum, contact) => sum + getContactUnreadCount(contact), 0);
}

function getListUnreadCount(tab = state.listTab) {
  const stored = Number(state.listUnreadCounts[tab] || 0);
  if (tab === state.listTab) return Math.max(stored, sumContactUnread(state.contacts));
  return stored;
}

function getFirstUnreadContact(contacts = state.contacts, options = {}) {
  const excludeId = String(options?.excludeContactId || "").trim();
  return contacts.find((contact) => {
    if (excludeId && String(getContactId(contact)) === excludeId) return false;
    return getContactUnreadCount(contact) > 0;
  }) || null;
}

function loadClearedContactState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CLEARED_CONTACTS_STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function persistClearedContactState() {
  const now = Date.now();
  const entries = Object.entries(state.clearedContactState || {})
    .filter(([, value]) => Number(value?.expiresAt || 0) > now)
    .slice(-600);
  state.clearedContactState = Object.fromEntries(entries);
  localStorage.setItem(CLEARED_CONTACTS_STORAGE_KEY, JSON.stringify(state.clearedContactState));
}

function loadContactListAccountIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CONTACT_LIST_ACCOUNT_IDS_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? uniqueContactListAccountIds(parsed, "", { strictShortId: true }) : [];
  } catch {
    return [];
  }
}

function persistContactListAccountIds() {
  state.contactListAccountIds = uniqueContactListAccountIds(state.contactListAccountIds || [], state.account, { strictShortId: true });
  localStorage.setItem(CONTACT_LIST_ACCOUNT_IDS_STORAGE_KEY, JSON.stringify(state.contactListAccountIds));
}

function rememberContactListAccountIds(accounts, preferredAccount = null) {
  const accountItems = Array.isArray(accounts) ? accounts : [];
  const preferredIds = preferredAccount ? extractContactListAccountIds(preferredAccount) : [];
  const matched = accountItems.find((account) => (
    String(account.userName || account.accountName || account.nickName || "") === String(state.account)
  ));
  const matchedIds = matched && matched !== preferredAccount ? extractContactListAccountIds(matched) : [];
  const allIds = accountItems.flatMap(extractContactListAccountIds);
  state.contactListAccountIds = uniqueContactListAccountIds([
    ...preferredIds,
    ...matchedIds,
    ...state.contactListAccountIds,
    ...allIds
  ], state.account);
  persistContactListAccountIds();
}

function extractContactListAccountIds(account) {
  const shortAccountId = String(account?.accountId ?? "").trim();
  return uniqueContactListAccountIds([
    account?.id,
    account?.accId,
    CONTACT_LIST_ACCOUNT_ID_PATTERN.test(shortAccountId) ? shortAccountId : ""
  ], state.account, { strictShortId: true });
}

function uniqueContactListAccountIds(values, currentAccount = "", options = {}) {
  const strictShortId = Boolean(options.strictShortId);
  const seen = new Set();
  return (values || [])
    .map((value) => String(value ?? "").trim())
    .filter((value) => value && value !== "0" && value !== String(currentAccount || ""))
    .filter((value) => !strictShortId || CONTACT_LIST_ACCOUNT_ID_PATTERN.test(value))
    .filter((value) => {
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    })
    .slice(0, 12);
}

function rememberAccountIdFromContacts(contacts) {
  if (state.accountIdResolved && state.accountId) return;
  const contact = contacts.find((item) => (
    item?.accountId || item?.accId || item?.csAccountId || item?.account?.id
  ));
  const accountId = firstValue(contact?.accountId, contact?.accId, contact?.csAccountId, contact?.account?.id);
  if (!accountId || accountId === state.account) return;
  state.accountId = String(accountId);
  state.accountIdResolved = true;
  localStorage.setItem("youchat.accountId", state.accountId);
}

function mergeContactsById(...groups) {
  const map = new Map();
  groups.flat().filter(Boolean).forEach((contact) => {
    const key = String(getContactId(contact) || contact.userName || contact.userNick || Math.random());
    const existing = map.get(key);
    if (!existing || Number(contact.sortTime || 0) >= Number(existing.sortTime || 0)) {
      map.set(key, { ...(existing || {}), ...contact });
    }
  });
  return [...map.values()];
}

function shouldKeepListLocallyCleared(tab = state.listTab) {
  return tab !== "history" && Number(state.clearedListUntil?.[tab] || 0) > Date.now();
}

function getClearedContactKey(tab, contact) {
  const contactId = getContactId(contact);
  return contactId ? `${tab}:${contactId}` : "";
}

function filterLocallyClearedContacts(tab, contacts) {
  if (tab === "history" || !contacts.length) return contacts;
  const now = Date.now();
  let changed = false;
  const filtered = contacts.filter((contact) => {
    const key = getClearedContactKey(tab, contact);
    const marker = key ? state.clearedContactState[key] : null;
    if (!marker) return true;
    if (Number(marker.expiresAt || 0) <= now) {
      delete state.clearedContactState[key];
      changed = true;
      return true;
    }
    return Number(contact.sortTime || 0) > Number(marker.clearedAt || 0);
  });
  if (changed) persistClearedContactState();
  return filtered;
}

function archiveAndClearCurrentList() {
  const tab = state.listTab;
  const now = Date.now();
  if (state.contacts.length) {
    state.contacts.forEach((contact) => {
      const key = getClearedContactKey(tab, contact);
      if (!key) return;
      state.clearedContactState[key] = {
        clearedAt: now,
        expiresAt: now + CLEAR_LIST_GRACE_MS,
        sortTime: Number(contact.sortTime || 0)
      };
    });
    persistClearedContactState();
  }

  state.clearedListUntil[tab] = now + CLEAR_LIST_GRACE_MS;
  state.contacts = [];
  state.activeContact = null;
  state.totalContacts = 0;
  state.listCounts[tab] = 0;
  state.listUnreadCounts[tab] = 0;
  state.listCounts.history = Number(state.listServerCounts.history || 0);
  resetContactScopedState();
  state.messages = [];
  state.messagesFromPreview = false;
  renderAll();
}

function touchActiveContact(lastContent, options = {}) {
  const contactId = getContactId(state.activeContact);
  if (!contactId) return;
  const sortTime = options.sortTime || Date.now();
  const patch = {
    lastContent: lastContent || state.activeContact.lastContent || "",
    sortTime,
    time: formatTime(sortTime),
    updateTime: sortTime,
    lastTime: sortTime
  };
  state.contacts = sortContacts(state.contacts.map((contact) => (
    String(getContactId(contact)) === String(contactId) ? { ...contact, ...patch } : contact
  )));
  const nextActive = state.contacts.find((contact) => String(getContactId(contact)) === String(contactId));
  if (nextActive) state.activeContact = nextActive;
  renderConversationTabs();
  renderContacts();
  renderActive();
}

function normalizeContact(item, index) {
  const id = item.id || item.contactId || item.userId || item.contactID || `contact-${index}`;
  const robot = item.robot || {};
  const robotType = firstValue(item.robotType, robot.robotType, item.deviceTypeValue, item.deviceType, item.accountType, item.contactType);
  const robotName = firstDisplayValue(item.robotName, robot.robotRemark, robot.robotName, item.robotRemark);
  const records = Array.isArray(item.records)
    ? item.records.map((record, recordIndex) => normalizeMessage({ contactId: id, ...record }, recordIndex))
    : [];
  const latestRecordTime = records.reduce((max, record) => Math.max(max, Number(record.sortTime || 0)), 0);
  const lastIncomingTimeFromRecords = records.reduce((max, record) => {
    if (!record || record.direction === "outgoing" || record.direction === "ai") return max;
    return Math.max(max, Number(record.sortTime || 0));
  }, 0);
  const rawTime = firstValue(
    item.updateTime,
    item.lastTime,
    item.lastMsgTime,
    item.lastMsgDate,
    item.responseTime,
    item.responseDate,
    item.endTime,
    item.endDate,
    item.createTime,
    item.createDate,
    item.time,
    0
  );
  const sortTime = Math.max(getTimeValue(rawTime), latestRecordTime);
  return {
    ...item,
    id,
    records,
    userNick: firstDisplayValue(item.userNick, item.nickName, item.userRemark, item.userName, item.name) || `客户 ${id}`,
    accountName: firstDisplayValue(item.accountName, item.account?.userName),
    robotName,
    robotType,
    lastContent: item.lastContent || item.content || item.lastMsg || item.message || records[records.length - 1]?.content || "",
    unread: item.unRead ?? item.redDot ?? item.unReadCount ?? item.unread ?? 0,
    time: formatTime(sortTime || rawTime),
    sortTime,
    lastIncomingTime: Math.max(
      lastIncomingTimeFromRecords,
      getTimeValue(firstValue(item.lastReceiveTime, item.receiveTime, item.lastUserMsgTime, item.lastReceiveDate, 0))
    ),
    isTodo: Boolean(item.isTodo),
    avatar: getAvatarFromRecord(item),
    tags: [
      item.isTodo ? "待办" : "",
      item.isNotice ? "通知" : "",
      robotName
    ].filter(Boolean)
  };
}

function sortContacts(contacts) {
  return [...contacts].sort((a, b) => {
    const todoDelta = Number(Boolean(b.isTodo)) - Number(Boolean(a.isTodo));
    if (todoDelta) return todoDelta;
    return Number(b.sortTime || 0) - Number(a.sortTime || 0);
  });
}

function getContactRobotType(contact) {
  const robot = contact?.robot || {};
  return firstValue(
    contact?.robotType,
    robot.robotType,
    contact?.deviceTypeValue,
    contact?.deviceType,
    contact?.accountType,
    contact?.contactType,
    contact?.type
  );
}

function getContactTypeLabel(contact) {
  const rawType = getContactRobotType(contact);
  const numericType = Number(rawType);
  if (numericType === 6) return "公众号";
  if (numericType === 2 || numericType === 9) return "企微";
  const typeText = firstDisplayValue(contact?.robotTypeName, contact?.contactTypeName, contact?.accountTypeName, robotTypeName(rawType));
  if (typeText.includes("公众号")) return "公众号";
  if (typeText.includes("企微")) return "企微";
  return "个微";
}

function getContactChannelMeta(contact) {
  const label = getContactTypeLabel(contact);
  const ux = window.YouChatWorkbenchUx;
  if (ux?.getChannelMeta) return ux.getChannelMeta(label);
  if (label === "公众号") return { key: "public", label: "公众号", shortLabel: "公", className: "is-public", tone: "violet" };
  if (label === "企微") return { key: "work", label: "企微", shortLabel: "企", className: "is-work", tone: "azure" };
  return { key: "personal", label: "个微", shortLabel: "个", className: "is-personal", tone: "emerald" };
}

function getContactTypeClass(contact) {
  return getContactChannelMeta(contact).className;
}

function renderContactTypeBadge(contact, className = "") {
  const meta = getContactChannelMeta(contact);
  const extraClass = className ? ` ${escapeAttr(className)}` : "";
  return `<span class="contact-type-badge ${escapeAttr(meta.className)}${extraClass}"><i class="channel-dot" aria-hidden="true"></i>${escapeHtml(meta.label)}</span>`;
}

function renderAvatarWithChannel(contact, options = {}) {
  const meta = getContactChannelMeta(contact);
  return `
    <span class="contact-avatar-wrap ${escapeAttr(meta.className)}">
      ${renderContactAvatar(contact, options)}
      <i class="avatar-channel-dot ${escapeAttr(meta.className)}" title="${escapeAttr(meta.label)}" aria-hidden="true">${escapeHtml(meta.shortLabel)}</i>
    </span>
  `;
}

function getContactListDetail(contact) {
  const displayName = getContactDisplayName(contact);
  const detail = [
    contact?.userRemark,
    contact?.robotName,
    getContactUserName(contact)
  ].find((value) => {
    const text = cleanDisplayText(value);
    return text && !isSameDisplayText(text, displayName);
  });
  return firstDisplayValue(detail, "悠聊客户");
}

function getContactRobotName(contact) {
  const robot = contact?.robot || {};
  return firstDisplayValue(
    robot.robotName,
    contact?.robotName,
    contact?.accountName,
    robot.robotRemark,
    contact?.robotRemark
  );
}

function getContactRobotRemark(contact) {
  const robot = contact?.robot || {};
  return firstDisplayValue(
    robot.robotRemark,
    contact?.robotRemark,
    contact?.robotRemarkName,
    contact?.deviceRemark,
    contact?.remarkName
  );
}

function getContactRobotTypeText(contact) {
  const rawType = getContactRobotType(contact);
  return firstDisplayValue(
    contact?.robotTypeName,
    contact?.contactTypeName,
    contact?.accountTypeName,
    robotTypeName(rawType)
  );
}

function getActiveRobotMetaText(contact) {
  const robotName = getContactRobotName(contact) || "-";
  const robotType = getContactRobotTypeText(contact);
  const robotRemark = getContactRobotRemark(contact) || "-";
  const typeText = robotType && robotType !== "-" ? `（${robotType}）` : "";
  return `所属机器人：${robotName}${typeText}  备注：${robotRemark}`;
}

function renderTopbarUrgencySummary() {
  let criticalCount = 0;
  let highCount = 0;
  state.contacts.forEach((contact) => {
    const urgency = getContactUrgencyProfile(contact);
    if (urgency.level === "critical") criticalCount += 1;
    else if (urgency.level === "high") highCount += 1;
  });

  const urgentChip = el.contactFilterBar?.querySelector('[data-contact-filter="urgent"]');
  if (urgentChip) {
    const totalUrgent = criticalCount + highCount;
    urgentChip.textContent = totalUrgent > 0 ? `紧急 ${totalUrgent}` : "紧急";
    urgentChip.classList.toggle("has-count", totalUrgent > 0);
  }

  if (!el.topbarUrgencySummary) return;
  if (!criticalCount && !highCount) {
    el.topbarUrgencySummary.classList.add("is-hidden");
    el.topbarUrgencySummary.innerHTML = "";
    return;
  }

  const pills = [];
  if (criticalCount > 0) {
    pills.push(`<button type="button" class="topbar-urgency-chip is-critical ${state.contactFilter === "urgent" ? "is-active" : ""}" data-urgency-jump="urgent" title="点击筛选紧急客户"><i aria-hidden="true"></i><span>紧急 ${criticalCount}</span></button>`);
  }
  if (highCount > 0) {
    pills.push(`<button type="button" class="topbar-urgency-chip is-high ${state.contactFilter === "urgent" ? "is-active" : ""}" data-urgency-jump="urgent" title="点击筛选加急客户"><i aria-hidden="true"></i><span>加急 ${highCount}</span></button>`);
  }
  el.topbarUrgencySummary.innerHTML = pills.join("");
  el.topbarUrgencySummary.classList.remove("is-hidden");
}

function handleContactChannelClick(event) {
  const chip = event.target.closest("[data-channel-filter]");
  if (!chip) return;
  const channel = chip.dataset.channelFilter || "all";
  state.contactChannelFilter = channel;
  el.contactChannelBar?.querySelectorAll("[data-channel-filter]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.channelFilter === channel);
  });
  renderContacts();
}

function handleTopbarUrgencyClick(event) {
  const btn = event.target.closest("[data-urgency-jump]");
  if (!btn) return;
  const nextFilter = state.contactFilter === "urgent" ? "all" : "urgent";
  state.contactFilter = nextFilter;
  el.contactFilterBar?.querySelectorAll("[data-contact-filter]").forEach((chip) => {
    chip.classList.toggle("is-active", chip.dataset.contactFilter === nextFilter);
  });
  renderContacts();
}

function toggleContactSortMode() {
  state.contactSortMode = state.contactSortMode === "urgent" ? "default" : "urgent";
  const isUrgentSort = state.contactSortMode === "urgent";
  if (el.contactSortBtn) {
    el.contactSortBtn.classList.toggle("is-active", isUrgentSort);
    el.contactSortBtn.setAttribute("aria-pressed", String(isUrgentSort));
    el.contactSortBtn.title = isUrgentSort
      ? "当前按紧急度优先排序（点击恢复默认最新）"
      : "切换紧急优先排序（默认按最新）";
  }
  renderContacts();
  toast(isUrgentSort ? "已切换为紧急度优先排序" : "已恢复默认最新排序");
}

function clearContactSearchInput() {
  if (!el.search) return;
  el.search.value = "";
  el.clearContactSearch?.classList.add("is-hidden");
  handleContactSearchInput();
}

function updateChannelFilterCounts() {
  if (!el.contactChannelBar) return;
  const counts = { personal: 0, work: 0, public: 0 };
  state.contacts.forEach((contact) => {
    const key = getContactChannelMeta(contact).key;
    if (key in counts) counts[key] += 1;
  });
  const labels = {
    all: "全渠道",
    personal: "个微",
    work: "企微",
    public: "公众号"
  };
  el.contactChannelBar.querySelectorAll("[data-channel-filter]").forEach((btn) => {
    const key = btn.dataset.channelFilter || "all";
    const label = labels[key] || key;
    if (key === "all") {
      btn.textContent = label;
      return;
    }
    const n = counts[key] || 0;
    btn.innerHTML = `<i aria-hidden="true"></i><span>${escapeHtml(label)}</span>${n > 0 ? `<em>${n > 99 ? "99+" : n}</em>` : ""}`;
  });
}

function syncOrderTabBadge() {
  const badge = document.querySelector("[data-order-tab-badge]");
  if (!badge) return;
  const summary = state.activeContact ? getActiveAbnormalOrderSummary() : { abnormalCount: 0 };
  const n = Number(summary?.abnormalCount || 0);
  badge.textContent = n > 99 ? "99+" : String(n);
  badge.hidden = n <= 0;
}

function renderToolContextStrip() {
  if (!el.toolContextStrip) return;
  const contact = state.activeContact;
  if (!contact || state.activeTool === "user") {
    el.toolContextStrip.classList.add("is-hidden");
    el.toolContextStrip.innerHTML = "";
    return;
  }
  const rawInfo = getActiveContactInfo(contact) || {};
  const info = mergeUserInfo(contact, rawInfo);
  const displayName = getContactDisplayName(contact, info);
  const vipName = info.userTypeName || "普通会员";
  const vipTier = window.YouChatWorkbenchUx?.classifyVipTier?.(vipName) || "normal";
  const summary = getActiveAbnormalOrderSummary();
  const balanceText = info.balance !== undefined && info.balance !== null && info.balance !== ""
    ? formatCurrency(info.balance)
    : "";
  const actionBtn = summary.abnormalCount > 0 && state.activeTool !== "order"
    ? `<button class="tool-strip-btn is-alert" type="button" data-strip-action="abnormal">异常单 ${summary.abnormalCount}</button>`
    : `<button class="tool-strip-btn" type="button" data-strip-action="user">客户档案</button>`;

  el.toolContextStrip.innerHTML = `
    <div class="tool-strip-left">
      ${renderContactAvatar(contact, { className: "tool-strip-avatar", info })}
      <strong class="tool-strip-name">${escapeHtml(displayName)}</strong>
      <span class="user-vip-pill is-vip-${escapeAttr(vipTier)}">${escapeHtml(vipName)}</span>
      ${renderContactTypeBadge(contact, "tool-strip-channel")}
    </div>
    <div class="tool-strip-right">
      ${balanceText ? `<span class="tool-strip-balance" title="客户账户余额">${escapeHtml(balanceText)}</span>` : ""}
      ${actionBtn}
    </div>
  `;
  el.toolContextStrip.classList.remove("is-hidden");
}

function handleToolContextStripClick(event) {
  const btn = event.target.closest("[data-strip-action]");
  if (!btn) return;
  const action = btn.dataset.stripAction;
  if (action === "user") {
    setToolTab("user");
  } else if (action === "abnormal") {
    openAbnormalOrdersView();
  }
}

function renderContacts() {
  const guestbookBar = state.listTab === "guestbook"
    ? '<div class="guestbook-toolbar"><span>留言池待分配</span><button type="button" class="mini-action primary" data-action="access-hundred-guestbook">接入100位</button></div>'
    : "";
  let visibleContacts = state.contacts.filter((contact) => {
    const cid = String(getContactId(contact) || "");
    if (state.contactChannelFilter && state.contactChannelFilter !== "all") {
      if (getContactChannelMeta(contact).key !== state.contactChannelFilter) return false;
    }
    if (state.contactFilter === "urgent") {
      const urg = getContactUrgencyProfile(contact);
      return urg.level === "critical" || urg.level === "high";
    }
    if (state.contactFilter === "unread") return getContactUnreadCount(contact) > 0;
    if (state.contactFilter === "todo") return Boolean(contact.isTodo);
    if (state.contactFilter === "unreplied") {
      if (state.unrepliedContactIds instanceof Set && state.unrepliedContactIds.size > 0) {
        return state.unrepliedContactIds.has(cid);
      }
      return getContactUnreadCount(contact) > 0;
    }
    return true;
  });
  if (state.contactSortMode === "urgent") {
    const sorter = window.YouChatWorkbenchUx?.sortContactsByUrgency;
    visibleContacts = typeof sorter === "function"
      ? sorter(visibleContacts, (contact) => ({
          score: getContactUrgencyProfile(contact).score,
          unread: getContactUnreadCount(contact),
          isTodo: Boolean(contact.isTodo),
          sortTime: Number(contact.sortTime || 0)
        }))
      : [...visibleContacts];
  }
  renderTopbarUrgencySummary();
  updateChannelFilterCounts();
  const hasFilterActive = state.contactFilter !== "all" || (state.contactChannelFilter && state.contactChannelFilter !== "all");
  const count = !hasFilterActive
    ? (state.totalContacts || state.contacts.length)
    : visibleContacts.length;
  el.conversationCount.textContent = `${count} 位客户`;
  el.contactList.tabIndex = 0;

  if (!visibleContacts.length) {
    const emptyMsg = hasFilterActive
      ? "当前筛选条件下没有匹配会话。"
      : "暂无真实会话数据。请确认服务器地址、端口和数据库连接。";
    el.contactList.innerHTML = `${guestbookBar}<div class="empty-state" style="padding:16px">${emptyMsg}</div>`;
    return;
  }

  const formatTimeFn = window.YouChatWorkbenchUx?.formatCompactContactTime;
  el.contactList.innerHTML = guestbookBar + visibleContacts.map((contact) => {
    const active = state.activeContact && String(getContactId(state.activeContact)) === String(getContactId(contact));
    const unread = getContactUnreadCount(contact);
    const isPinned = Boolean(contact.isTodo);
    const contactId = getContactId(contact);
    const hoverActions = getContactHoverActions(contact, contactId);
    const channelMeta = getContactChannelMeta(contact);
    const avatarWrap = renderAvatarWithChannel(contact);
    const displayName = getContactDisplayName(contact);
    const detail = getContactListDetail(contact);
    const insight = getContactInsight(contact);
    const urgency = getContactUrgencyProfile(contact, insight);
    const compactTime = typeof formatTimeFn === "function"
      ? formatTimeFn(contact.time || "", contact.sortTime)
      : (contact.time || "");
    const pinBadge = isPinned
      ? '<span class="contact-pin-icon" title="待办置顶" aria-label="待办置顶"><svg class="ui-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a1 1 0 0 1 1-1h.5V3h-9v2H8a1 1 0 0 1 1 1v4.76Z"/></svg></span>'
      : "";
    return `
      <div class="contact-card ${active ? "is-active" : ""} ${isPinned ? "is-pinned" : ""} ${unread ? "has-unread" : ""} ${escapeAttr(urgency.className)} is-channel-${escapeAttr(channelMeta.key)}" data-contact-id="${escapeAttr(contactId)}" role="button" tabindex="0">
        ${avatarWrap}
        <div class="contact-content">
          <div class="contact-row-top">
            <div class="contact-name-group">
              <strong>${escapeHtml(displayName)}</strong>
              ${pinBadge}
            </div>
            <div class="contact-row-top-right">
              <span class="contact-time" title="${escapeAttr(contact.time || "")}">${escapeHtml(compactTime)}</span>
              ${renderContactTypeBadge(contact)}
            </div>
          </div>
          <div class="contact-row-mid">
            <span class="contact-last">${escapeHtml(contact.lastContent || "暂无最新消息")}</span>
            ${unread ? `<span class="unread-badge">${unread > 99 ? "99+" : unread}</span>` : ""}
          </div>
          <div class="contact-row-meta">
            <span class="contact-detail">${escapeHtml(detail)}</span>
            <div class="contact-row-meta-right">
              ${urgency.waitLabel ? `<span class="contact-wait-badge is-${escapeAttr(urgency.level)}">等${escapeHtml(urgency.waitLabel)}</span>` : ""}
              ${renderUrgencyBadge(urgency)}
            </div>
          </div>
        </div>
        ${hoverActions}
      </div>
    `;
  }).join("");
}

function getContactInsight(contact) {
  const contactId = String(getContactId(contact) || "");
  const cached = contactId ? state.contactInsights[contactId] : null;
  if (cached) return applyInsightDismissal(cached, contact);
  return buildContactInsightFromPreview(contact);
}

function buildContactInsightFromPreview(contact) {
  const contactId = String(getContactId(contact) || "");
  const messages = [];
  if (Array.isArray(contact?.records)) messages.push(...contact.records);
  if (!messages.length && contact?.lastContent) {
    const content = String(contact.lastContent || "");
    messages.push({
      contactId,
      id: `last-${contactId}`,
      direction: isLikelySystemInsightText(content) ? "system" : "incoming",
      isSystemNotice: isLikelySystemInsightText(content),
      content,
      sortTime: Number(contact.sortTime || Date.now()),
      time: contact.time || ""
    });
  }
  return applyInsightDismissal(buildWithdrawInsightSignal(messages, contact), contact);
}

function isLikelySystemInsightText(text) {
  const normalized = normalizeWithdrawText(text);
  return /(提现|提取)/.test(normalized) && /(退货|退款|换货|维权|售后)/.test(normalized);
}

function getContactUrgencyProfile(contact, insight = getContactInsight(contact)) {
  const unread = getContactUnreadCount(contact);
  const cid = String(getContactId(contact) || "");
  const isUnreplied = state.unrepliedContactIds instanceof Set && state.unrepliedContactIds.has(cid);
  const activeId = String(getContactId(state.activeContact) || "");
  const focusCount = cid && cid === activeId ? (state.focusItems?.length || 0) : 0;
  const ux = window.YouChatWorkbenchUx;
  if (ux?.computeContactUrgency) {
    return ux.computeContactUrgency(contact, insight, { unread, isUnreplied, focusCount });
  }
  const score = getContactUrgencyScore(insight);
  if (score >= 82) return { level: "critical", label: "紧急", className: "is-urgency-critical", reason: "", score, waitMinutes: 0, waitLabel: "" };
  if (score >= 64) return { level: "high", label: "加急", className: "is-urgency-high", reason: "", score, waitMinutes: 0, waitLabel: "" };
  if (score >= 38) return { level: "medium", label: "待回", className: "is-urgency-medium", reason: "", score, waitMinutes: 0, waitLabel: "" };
  return { level: "normal", label: "", className: "is-urgency-normal", reason: "", score: 0, waitMinutes: 0, waitLabel: "" };
}

function getContactUrgencyScore(insight) {
  if (!insight || insight.kind === "safe" || insight.dismissed) return 0;
  if (insight.kind === "withdraw_refund_block") return Math.max(66, Number(insight.probability || 0));
  if (insight.kind === "customer_urgency") return Math.max(42, Number(insight.probability || insight.emotion?.score || 0));
  return Number(insight.probability || 0);
}

function getContactUrgencyClass(insight, contact = null) {
  if (contact) return getContactUrgencyProfile(contact, insight).className;
  const score = getContactUrgencyScore(insight);
  if (score >= 82) return "is-urgency-critical";
  if (score >= 64) return "is-urgency-high";
  if (score >= 38) return "is-urgency-medium";
  return "is-urgency-normal";
}

function renderUrgencyBadge(profile, extraClass = "") {
  if (!profile || !profile.label) return "";
  const extra = extraClass ? ` ${escapeAttr(extraClass)}` : "";
  const pulse = profile.level === "critical" ? '<i class="urgency-pulse" aria-hidden="true"></i>' : "";
  return `<span class="contact-urgency-pill is-${escapeAttr(profile.level)}${extra}" title="${escapeAttr(profile.reason || profile.label)}">${pulse}${escapeHtml(profile.label)}</span>`;
}

function renderContactUrgencyPill(insight, contact = null) {
  if (contact) return renderUrgencyBadge(getContactUrgencyProfile(contact, insight));
  const score = getContactUrgencyScore(insight);
  if (score < 38) return "";
  const level = score >= 82 ? "critical" : score >= 64 ? "high" : "medium";
  const text = score >= 82 ? "紧急" : score >= 64 ? "加急" : "待回";
  const title = getWithdrawRiskSignalText(insight);
  return `<span class="contact-urgency-pill is-${level}" title="${escapeAttr(title)}">${escapeHtml(text)}</span>`;
}

function getContactHoverActions(contact, contactId = getContactId(contact)) {
  if (state.listTab === "guestbook") {
    return `
      <span class="contact-hover-actions">
        <button type="button" data-contact-action="access" data-contact-id="${escapeAttr(contactId)}" title="接入" aria-label="接入">${uiIcon("enter")}</button>
        <button type="button" data-contact-action="close" data-contact-id="${escapeAttr(contactId)}" title="关闭" aria-label="关闭">${uiIcon("close")}</button>
      </span>
    `;
  }

  if (state.listTab === "history") {
    return `
      <span class="contact-hover-actions single">
        <button type="button" data-contact-action="access-history" data-contact-id="${escapeAttr(contactId)}" title="接入" aria-label="接入">${uiIcon("enter")}</button>
      </span>
    `;
  }

  return `
    <span class="contact-hover-actions single">
      <button type="button" data-contact-action="close" data-contact-id="${escapeAttr(contactId)}" title="关闭" aria-label="关闭">${uiIcon("close")}</button>
    </span>
  `;
}

function renderMessagesFromContactPreview() {
  state.messages = state.activeContact?.records?.length ? mergeMessages([...state.activeContact.records]) : [];
  state.messagePage = 1;
  state.messageHasMore = false;
  state.messageLoading = false;
  state.messagesFromPreview = true;
  renderMessages();
  scheduleWithdrawRiskScan({ deep: false, source: "contact-preview" });
}

function loadReadContactState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(READ_STATE_STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function persistReadContactState() {
  const now = Date.now();
  const entries = Object.entries(state.readContactState || {})
    .filter(([, value]) => Number(value?.expiresAt || 0) > now)
    .sort((a, b) => Number(b[1]?.readAt || 0) - Number(a[1]?.readAt || 0))
    .slice(0, 500);
  state.readContactState = Object.fromEntries(entries);
  localStorage.setItem(READ_STATE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
}

function getContactReadKey(contact) {
  const contactId = getContactId(contact);
  return contactId ? String(contactId) : "";
}

function applyReadStateToContact(contact) {
  const key = getContactReadKey(contact);
  const readState = key ? state.readContactState[key] : null;
  if (!readState) return contact;

  const contactSortTime = Number(contact.sortTime || 0);
  const readAt = Number(readState.readAt || 0);
  const expiresAt = Number(readState.expiresAt || 0);
  const lastIncomingTime = Number(contact.lastIncomingTime || 0);
  const lastIncomingReadTime = Number(readState.lastIncomingTime || 0);
  if (!expiresAt || expiresAt <= Date.now()) return contact;
  const shouldKeepRead = readAt && (
    !lastIncomingTime ||
    lastIncomingTime <= readAt ||
    lastIncomingTime <= lastIncomingReadTime ||
    contactSortTime <= readAt
  );
  if (!shouldKeepRead) return contact;

  return {
    ...contact,
    unRead: 0,
    redDot: 0,
    unReadCount: 0,
    unread: 0
  };
}

function clearContactReadStateLocally(contact) {
  const key = getContactReadKey(contact);
  if (!key) return false;

  const readAt = Date.now();
  const lastIncomingTime = getContactLastIncomingTime(contact);
  state.readContactState[key] = {
    readAt,
    sortTime: Math.max(Number(contact?.sortTime || 0), readAt),
    lastIncomingTime,
    expiresAt: readAt + READ_STATE_GRACE_MS
  };
  persistReadContactState();

  state.contacts = state.contacts.map((item) => (
    String(getContactId(item)) === key ? applyReadStateToContact({ ...item, unread: 0, unRead: 0, redDot: 0, unReadCount: 0 }) : item
  ));
  if (state.activeContact && String(getContactId(state.activeContact)) === key) {
    state.activeContact = applyReadStateToContact({ ...state.activeContact, unread: 0, unRead: 0, redDot: 0, unReadCount: 0 });
  }
  state.listUnreadCounts[state.listTab] = sumContactUnread(state.contacts);
  renderConversationTabs();
  return true;
}

function markContactRead(contact, options = {}) {
  const key = getContactReadKey(contact);
  if (!key) return;

  if (options.sync) {
    confirmContactReadInBackground(contact, options);
    return;
  }

  clearContactReadStateLocally(contact);
}

function confirmContactReadInBackground(contact, options = {}) {
  const contactId = getContactId(contact);
  return confirmContactRead(contact, options).catch((error) => {
    log("consume message sync failed", {
      contactId,
      error: error.message
    });
    if (!options.silent) toast("红点同步到客户端失败，已保留未读标记。", true);
    return null;
  });
}

function markVisibleContactsRead() {
  const readAt = Date.now();
  state.contacts = state.contacts.map((contact) => {
    const key = getContactReadKey(contact);
    if (!key) return contact;
    state.readContactState[key] = {
      readAt,
      sortTime: Math.max(Number(contact.sortTime || 0), readAt),
      lastIncomingTime: getContactLastIncomingTime(contact),
      expiresAt: readAt + READ_STATE_GRACE_MS
    };
    return applyReadStateToContact({ ...contact, unread: 0, unRead: 0, redDot: 0, unReadCount: 0 });
  });
  if (state.activeContact) {
    state.activeContact = applyReadStateToContact({ ...state.activeContact, unread: 0, unRead: 0, redDot: 0, unReadCount: 0 });
  }
  persistReadContactState();
  state.listUnreadCounts[state.listTab] = sumContactUnread(state.contacts);
  renderConversationTabs();
}

async function syncConsumedMessages(contact, options = {}) {
  const contactId = getContactId(contact);
  if (!contactId) return;

  const messageIds = getConsumableMessageIds(contact);
  const targets = options.includeMessageIds ? [...new Set([0, ...messageIds])] : [0];
  let result = null;
  const errors = [];
  for (const msgId of targets) {
    try {
      result = await consumeMessageWithFallback(contactId, msgId);
    } catch (error) {
      errors.push({ msgId, error: error.message });
      if (msgId === 0 && !result) throw error;
    }
  }
  log("consume message synced", {
    contactId,
    msgIds: targets,
    source: result?.source,
    failedFallbacks: result?.failedFallbacks,
    consumeErrors: errors
  });
  return result;
}

async function confirmContactRead(contact, options = {}) {
  const contactId = getContactId(contact);
  if (!contactId) return null;

  const result = await syncConsumedMessages(contact);
  const verifiedContact = await verifyContactReadOnServer(contact, options);
  if (!verifiedContact) {
    throw new Error("server read state could not be verified");
  }
  if (verifiedContact && getContactUnreadCount(verifiedContact) > 0) {
    throw new Error(`server still reports ${getContactUnreadCount(verifiedContact)} unread message(s)`);
  }

  if (verifiedContact) {
    const readPatch = getVerifiedReadPatch(verifiedContact);
    state.contacts = state.contacts.map((item) => (
      String(getContactId(item)) === String(contactId) ? { ...item, ...readPatch } : item
    ));
    if (String(getContactId(state.activeContact) || "") === String(contactId)) {
      state.activeContact = { ...state.activeContact, ...readPatch };
    }
  }
  clearContactReadStateLocally({ ...contact, ...getVerifiedReadPatch(verifiedContact) });
  clearLocalMessageRedPoints(contactId);
  renderContacts();
  log("contact read confirmed", {
    contactId,
    source: result?.source || "",
    resolvedApiBase: result?.resolvedApiBase || "",
    verifiedUnread: verifiedContact ? getContactUnreadCount(verifiedContact) : null
  });
  return { result, verifiedContact };
}

function getVerifiedReadPatch(contact) {
  return {
    unread: Number(contact?.unread || 0),
    unRead: Number(contact?.unRead || 0),
    redDot: Number(contact?.redDot || 0),
    unReadCount: Number(contact?.unReadCount || 0),
    redPoint: Number(contact?.redPoint || 0),
    redpoint: Number(contact?.redpoint || 0)
  };
}

async function verifyContactReadOnServer(contact, options = {}) {
  const contactId = getContactId(contact);
  if (!contactId) return null;

  try {
    const params = buildContactListParams(state.listTab, {
      pageIndex: 1,
      pageSize: 1,
      id: contactId,
      keyWord: "",
      searchStr: "",
      accountIdOverride: getAccountId(contact)
    });
    const payload = await api("/Contact/GetContactList", params, {
      timeoutMs: options.timeoutMs || API_REQUEST_TIMEOUT_MS
    });
    let verifiedContact = getRecords(payload)
      .map(normalizeContact)
      .find((item) => String(getContactId(item)) === String(contactId)) || null;
    if (!verifiedContact && state.listTab !== "current") {
      const currentPayload = await api("/Contact/GetContactList", buildContactListParams("current", {
        pageIndex: 1,
        pageSize: 1,
        id: contactId,
        keyWord: "",
        searchStr: "",
        accountIdOverride: getAccountId(contact)
      }), {
        timeoutMs: options.timeoutMs || API_REQUEST_TIMEOUT_MS
      });
      verifiedContact = getRecords(currentPayload)
        .map(normalizeContact)
        .find((item) => String(getContactId(item)) === String(contactId)) || null;
    }
    if (!verifiedContact) return null;
    return verifiedContact;
  } catch (error) {
    log("contact read verification failed", {
      contactId,
      error: error.message
    });
    return null;
  }
}

async function syncAllConsumedMessages() {
  const result = await consumeMessageWithFallback(0, 0);
  state.contacts.forEach((contact) => refreshLocalReadState(getContactId(contact)));
  log("consume all messages synced", {
    contactId: 0,
    msgId: 0,
    source: result.source,
    failedFallbacks: result.failedFallbacks
  });
}

async function syncConsumedMessageIds(contact) {
  const contactId = getContactId(contact);
  if (!contactId) return;

  await consumeMessageWithFallback(contactId, 0);
  refreshLocalReadState(contactId);
}

function getContactLastIncomingTime(contact) {
  const records = Array.isArray(contact?.records) ? contact.records : [];
  const latestIncomingRecordTime = records.reduce((max, record) => {
    if (!record || record.direction === "outgoing" || record.direction === "ai") return max;
    return Math.max(max, Number(record.sortTime || 0));
  }, 0);
  return Math.max(
    latestIncomingRecordTime,
    Number(contact?.lastIncomingTime || 0),
    Number(contact?.latestIncomingTime || 0)
  );
}

function refreshLocalReadState(contactId) {
  const key = String(contactId || "");
  if (!key || !state.readContactState[key]) return;
  const contact = state.contacts.find((item) => String(getContactId(item)) === key) || state.activeContact;
  if (!contact) return;
  const now = Date.now();
  state.readContactState[key] = {
    ...state.readContactState[key],
    readAt: now,
    sortTime: Math.max(Number(contact.sortTime || 0), now),
    lastIncomingTime: getContactLastIncomingTime(contact),
    expiresAt: now + READ_STATE_GRACE_MS
  };
  persistReadContactState();
}

async function consumeMessageWithFallback(contactId, msgId = 0) {
  const attempts = [
    { source: "node-signalr", run: consumeMessageViaLocalSignalR },
    { source: "browser-signalr", run: consumeMessageViaSignalR },
    { source: "http", run: consumeMessageViaHttp }
  ];
  const errors = [];
  for (const attempt of attempts) {
    try {
      const result = await attempt.run(contactId, msgId);
      if (errors.length) {
        log("consume message fallback used", {
          contactId,
          msgId,
          source: result.source || attempt.source,
          previousErrors: errors
        });
      }
      return {
        ...(result || {}),
        source: result?.source || attempt.source,
        failedFallbacks: errors.length
      };
    } catch (error) {
      errors.push({ source: attempt.source, error: error.message });
    }
  }
  throw new Error(errors.map((item) => `${item.source}: ${item.error}`).join("; ") || "会话红点同步失败");
}

async function consumeMessageViaLocalSignalR(contactId, msgId = 0) {
  const accountId = getSignalRAccountId();
  if (!accountId) throw new Error("missing account id for local SignalR bridge");
  const response = await fetchWithTimeout("/local/signalr/consume", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiBase: state.apiBase,
      accountId,
      contactId: Number(contactId || 0),
      msgId: Number(msgId || 0),
      clientId: window.YouChatDesktopBridge?.getClientId?.() || ""
    })
  }, SIGNALR_START_TIMEOUT_MS + 3000, "local SignalR consume");
  const payload = parsePayload(await response.text());
  if (!response.ok || payload?.success === false) {
    throw new Error(getMessage(payload) || payload?.error || `HTTP ${response.status}`);
  }
  return {
    source: payload?.source || "node-signalr",
    resolvedApiBase: payload?.resolvedApiBase || "",
    failedAttempts: payload?.failedAttempts || [],
    contactId,
    msgId
  };
}

async function consumeMessageViaSignalR(contactId, msgId = 0) {
  const connection = await ensureSignalRConnection();
  await connection.invoke("ConsumeMessage", Number(contactId || 0), Number(msgId || 0));
  return { source: "signalr", contactId, msgId };
}

async function consumeMessageViaHttp(contactId, msgId = 0) {
  await api("/ChatContent/ConsumeMessage", {
    contactId,
    msgId
  });
  return { source: "http", contactId, msgId };
}

function getConsumableMessageIds(contact) {
  const candidates = [
    ...(Array.isArray(contact?.records) ? contact.records : []),
    ...state.messages
  ].filter(isConsumableRedPointMessage);

  return [...new Set(candidates.flatMap(getConsumableMessageIdCandidates).filter(Boolean))].slice(-30);
}

function clearLocalMessageRedPoints(contactId) {
  const key = String(contactId || "");
  const now = Date.now();
  const clearMessage = (message) => {
    if (!message) return message;
    return {
      ...message,
      isRedPoint: false,
      isRedpoint: false,
      redPoint: 0,
      redpoint: 0,
      consumeTime: message.consumeTime || now
    };
  };
  if (String(getContactId(state.activeContact) || "") === key) {
    state.messages = state.messages.map(clearMessage);
    state.activeContact = {
      ...state.activeContact,
      records: Array.isArray(state.activeContact?.records) ? state.activeContact.records.map(clearMessage) : state.activeContact?.records
    };
  }
  state.contacts = state.contacts.map((contact) => (
    String(getContactId(contact)) === key
      ? {
        ...contact,
        records: Array.isArray(contact.records) ? contact.records.map(clearMessage) : contact.records
      }
      : contact
  ));
}

function isConsumableRedPointMessage(message) {
  if (!message) return false;
  const redPoint = Boolean(message.isRedPoint || message.isRedpoint || message.redPoint || message.redpoint);
  if (!redPoint) return false;
  const consumeTime = Number(message.consumeTime || message.consumedTime || message.readTime || 0);
  return !consumeTime;
}

function getConsumableMessageIdCandidates(message) {
  const values = [
    message?.msgId,
    message?.messageId,
    message?.chatContentId,
    message?.contentId,
    message?.rawId,
    message?.id
  ];
  return values.filter((value) => {
    const text = String(value || "");
    return text && !text.startsWith("message-") && /^\d+$/.test(text);
  });
}

async function selectContactById(id, options = {}) {
  const nextContact = state.contacts.find((contact) => String(getContactId(contact)) === String(id));
  if (!nextContact) return;
  const jumpUnread = Boolean(options.jumpUnread);

  if (String(getContactId(state.activeContact)) === String(id)) {
    if (isMobileWorkbench()) setMobilePanel("chat");
    const summaryBefore = focusNavigator
      ? focusNavigator.getSummary(id, el.messageList)
      : { pendingTotal: 0, current: 0 };
    if (summaryBefore.pendingTotal > 0 && summaryBefore.current >= summaryBefore.pendingTotal) {
      commitActiveContactFocusWatermark({ includeVisible: true, updateDom: true });
      confirmContactReadInBackground(nextContact);
      renderContacts();
      scheduleMessageListBottom({ force: true, watchImages: true });
      if (!jumpUnread) {
        toast("当前会话重点消息已全部看完");
      }
      return;
    }
    const shouldCheckPendingFocus = Boolean(jumpUnread || state.messagesFromPreview || summaryBefore.pendingTotal > 0);
    const focusRes = shouldCheckPendingFocus
      ? await jumpFocusInActiveContact(jumpUnread ? "first" : "next", {
          scope: "pending",
          wrap: false,
          silentIfEmpty: true
        })
      : { jumped: false };
    if (focusRes.exhausted) {
      commitActiveContactFocusWatermark({ includeVisible: true, updateDom: true });
    }
    confirmContactReadInBackground(nextContact);
    renderContacts();
    if (!focusRes.jumped) {
      scheduleMessageListBottom({ force: true, watchImages: true });
    }
    return;
  }

  if (state.activeContact && String(getContactId(state.activeContact)) !== String(id)) {
    commitActiveContactFocusWatermark({ includeVisible: true });
  }
  state.activeContact = nextContact;
  if (isMobileWorkbench()) setMobilePanel("chat");
  setMobileComposerToolsOpen(false);
  resetContactScopedState();
  state.orderDeviceType = window.YouChatOrderAnomaly?.inferOrderDeviceTypesForContact?.(nextContact)?.[0] ?? 0;
  renderMessagesFromContactPreview();
  renderContacts();
  renderActive();
  renderToolContent();

  await Promise.all([
    loadMessages(1, "replace", jumpUnread ? { jumpUnread: true } : { forceBottom: true }),
    loadContactInfo(),
    loadToolDataForActiveTab()
  ]);
  if (jumpUnread) {
    const focusRes = await jumpFocusInActiveContact("first", { scope: "pending", silentIfEmpty: true });
    if (!focusRes?.jumped && !hasUnreadMessageAnchor()) {
      scheduleMessageListBottom({ force: true, watchImages: true });
    }
  } else {
    updateFocusNavPill();
    scheduleMessageListBottom({ force: true, watchImages: true });
  }
  confirmContactReadInBackground(state.activeContact);
  scheduleAutoAiSuggestion({ source: "select-contact", delay: 300 });
}

function hasUnreadMessageAnchor() {
  return Boolean(el.messageList?.querySelector("[data-red-point='true']:not([data-focus-handled='true'])"));
}

function scrollToFirstUnreadMessage() {
  const target = el.messageList?.querySelector("[data-red-point='true']:not([data-focus-handled='true'])");
  if (!target) return false;
  requestAnimationFrame(() => {
    target.scrollIntoView({ block: "center", inline: "nearest" });
    target.classList.add("is-jump-highlight");
    window.setTimeout(() => target.classList.remove("is-jump-highlight"), 1200);
  });
  return true;
}

async function jumpToUnreadInActiveList(tab = state.listTab, options = {}) {
  if (tab !== state.listTab) return false;
  state.pendingUnreadJumpTab = tab;
  const contact = await findUnreadContactInActiveList(tab, options);
  if (!contact || tab !== state.listTab) {
    state.pendingUnreadJumpTab = "";
    return false;
  }
  const contactId = getContactId(contact);
  const card = el.contactList.querySelector(`[data-contact-id="${CSS.escape(String(contactId))}"]`);
  card?.scrollIntoView({ block: "nearest" });
  card?.focus({ preventScroll: true });
  await selectContactById(contactId, { jumpUnread: true });
  state.pendingUnreadJumpTab = "";
  return true;
}

async function findUnreadContactInActiveList(tab = state.listTab, options = {}) {
  let contact = getFirstUnreadContact(state.contacts, options);
  let attempts = 0;
  while (!contact && state.listTab === tab && state.contactListHasMore && attempts < 6) {
    attempts += 1;
    state.contactListAutoLoading = true;
    try {
      await loadContacts({
        mode: "append",
        page: (state.contactListPage || 1) + 1,
        preserveScroll: true,
        skipCounts: true
      });
    } finally {
      state.contactListAutoLoading = false;
    }
    contact = getFirstUnreadContact(state.contacts, options);
  }
  return contact;
}

async function jumpToUnreadInLoadedMessages() {
  if (!state.messagesFromPreview && scrollToFirstUnreadMessage()) return true;
  if (!state.activeContact) return false;
  if (state.messagesFromPreview || !state.messages.length) {
    await loadMessages(1, "replace", { jumpUnread: true });
    if (scrollToFirstUnreadMessage()) return true;
  }
  let attempts = 0;
  while (!hasUnreadMessageAnchor() && state.messageHasMore && attempts < 5) {
    attempts += 1;
    await loadMessages((state.messagePage || 1) + 1, "append", { jumpUnread: true });
    if (scrollToFirstUnreadMessage()) return true;
  }
  return false;
}

function resetContactScopedState() {
  state.contactInfo = null;
  state.contactInfoContactId = null;
  state.orders = [];
  state.orderTotal = 0;
  state.orderPage = 1;
  state.orderContactId = null;
  state.orderScanRunId = Number(state.orderScanRunId || 0) + 1;
  state.orderScanning = false;
  state.orderScanProgress = "";
  state.highlightedOrderNo = "";
  state.orderLookupNotice = null;
  state.orderLookupAiResult = null;
  state.orderLookupAiLoading = false;
  state.alimamaLookupLoading = false;
  state.alimamaLookupResults = null;
  state.alimamaDiagnoseLoading = false;
  state.alimamaDiagnoseResults = null;
  state.accountDetails = [];
  state.accountDetailsUserName = "";
  state.accountDetailTotal = 0;
  state.accountDetailPage = 1;
  state.historyMessages = [];
  state.historyContactId = null;
  state.historyKeyword = "";
  state.historyPage = 1;
  state.historyTotal = 0;
  state.historyHasMore = false;
  state.historyLoading = false;
  state.historyAutoLoading = false;
  state.aiSuggestion = null;
  state.aiSuggestions = [];
  state.aiIntentLabel = "";
  renderAiSuggestionCard();
  if (state.aiAutoSuggestTimer) window.clearTimeout(state.aiAutoSuggestTimer);
  state.aiAutoSuggestTimer = null;
  state.aiAutoSuggestInFlightKey = "";
  state.lastAutoAiSuggestionKey = "";
  state.lastSuggestionUsed = false;
  clearAppliedSuggestionContext();
  state.lastSkillPromptKey = "";
  state.lastSkillAutoReplyKey = "";
  state.withdrawRisk = {
    contactId: "",
    loading: false,
    signal: null,
    dismissOpen: false,
    checkedAt: 0,
    error: ""
  };
  if (withdrawRiskScanTimer) window.clearTimeout(withdrawRiskScanTimer);
  withdrawRiskScanTimer = null;
  renderWithdrawRiskSignal();
}

function handleContactListFocusOutside(event) {
  if (el.contactList?.contains(event.target)) return;
  if (event.target?.closest?.("[data-list-tab]")) return;
  state.contactListKeyboardActive = false;
}

function isEditableKeyTarget(target) {
  if (!target) return false;
  const tagName = String(target.tagName || "").toUpperCase();
  return ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tagName) || Boolean(target.isContentEditable);
}

function handleGlobalContactListKeydown(event) {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return false;
  if (isEditableKeyTarget(event.target)) return false;
  const activeElement = document.activeElement;
  const isListFocused = Boolean(activeElement && el.contactList?.contains(activeElement));
  if (!state.contactListKeyboardActive && !isListFocused) return false;
  event.preventDefault();
  state.contactListKeyboardActive = true;
  selectAdjacentContact(event.key === "ArrowDown" ? 1 : -1);
  return true;
}

async function handleContactListClick(event) {
  const hundredBtn = event.target.closest('[data-action="access-hundred-guestbook"]');
  if (hundredBtn) {
    event.stopPropagation();
    await accessGuestbookHundred();
    return;
  }

  const actionTarget = event.target.closest("[data-contact-action]");
  if (actionTarget) {
    event.stopPropagation();
    const contact = state.contacts.find((item) => String(getContactId(item)) === String(actionTarget.dataset.contactId));
    handleContactAction(actionTarget.dataset.contactAction, contact);
    return;
  }

  const card = event.target.closest("[data-contact-id]");
  if (!card) return;
  state.contactListKeyboardActive = true;
  card.focus({ preventScroll: true });
  await selectContactById(card.dataset.contactId);
  focusContactCard(card.dataset.contactId, { preventScroll: true });
}

function handleContactListKeydown(event) {
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    event.stopPropagation();
    selectAdjacentContact(event.key === "ArrowDown" ? 1 : -1);
    return;
  }
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest("[data-contact-id]");
  if (!card) return;
  event.preventDefault();
  selectContactById(card.dataset.contactId);
}

function selectAdjacentContact(delta) {
  if (!state.contacts.length) return;
  const activeId = String(getContactId(state.activeContact) || "");
  const currentIndex = Math.max(0, state.contacts.findIndex((contact) => String(getContactId(contact)) === activeId));
  const nextIndex = Math.min(state.contacts.length - 1, Math.max(0, currentIndex + delta));
  const next = state.contacts[nextIndex];
  if (!next || (activeId && String(getContactId(next)) === activeId)) return;
  selectContactById(getContactId(next)).then(() => {
    focusContactCard(getContactId(next), { scroll: true });
  });
}

function focusContactCard(contactId, options = {}) {
  const card = el.contactList?.querySelector(`[data-contact-id="${CSS.escape(String(contactId || ""))}"]`);
  if (!card) return;
  card.focus({ preventScroll: options.preventScroll === true });
  if (options.scroll) card.scrollIntoView({ block: "nearest" });
}

function getInitial(name) {
  return String(name || "客").trim().slice(0, 1) || "客";
}

function getAvatarFromRecord(record) {
  if (!record || typeof record !== "object") return "";
  for (const field of CONTACT_AVATAR_FIELDS) {
    const value = record[field];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return normalizeImageUrl(value);
    }
  }
  return "";
}

function getContactDisplayName(contact, info = getActiveContactInfo(contact)) {
  return firstDisplayValue(
    contact?.userNick,
    contact?.nickName,
    info?.nickName,
    info?.userNick,
    contact?.userRemark,
    info?.userRemark,
    contact?.remark,
    info?.remark,
    contact?.userName,
    info?.userName,
    "客户"
  );
}

function getContactAvatar(contact, info = getActiveContactInfo(contact)) {
  return firstValue(getAvatarFromRecord(info), getAvatarFromRecord(contact), "");
}

function renderContactAvatar(contact, options = {}) {
  const avatar = getContactAvatar(contact, options.info);
  const tagName = avatar ? "img" : "span";
  const id = options.id ? ` id="${escapeAttr(options.id)}"` : "";
  const className = options.className || "";
  const classes = ["contact-photo", className].filter(Boolean).join(" ");
  const fallbackClasses = ["contact-avatar", className].filter(Boolean).join(" ");
  const displayLabel = options.fallbackName || getContactDisplayName(contact, options.info);
  const fallbackText = options.fallbackText !== undefined
    ? options.fallbackText
    : getInitial(displayLabel);
  const tone = options.tone || window.YouChatWorkbenchUx?.getAvatarPalette?.(displayLabel || getContactId(contact)) || "ocean";
  if (tagName === "img") {
    return `<img${id} class="${escapeAttr(classes)}" src="${escapeAttr(avatar)}" alt="" data-avatar-fallback="${escapeAttr(fallbackText)}" data-avatar-class="${escapeAttr(fallbackClasses)}" data-avatar-tone="${escapeAttr(tone)}">`;
  }
  return `<span${id} class="${escapeAttr(fallbackClasses)}" data-avatar-tone="${escapeAttr(tone)}">${escapeHtml(fallbackText)}</span>`;
}

function handleAvatarImageError(event) {
  const image = event.target;
  const hasFallback = image instanceof HTMLImageElement
    && Object.prototype.hasOwnProperty.call(image.dataset, "avatarFallback");
  if (!hasFallback) return;
  const fallback = document.createElement("span");
  fallback.className = image.dataset.avatarClass || image.className.replace("contact-photo", "contact-avatar");
  if (image.dataset.avatarTone) fallback.dataset.avatarTone = image.dataset.avatarTone;
  fallback.textContent = image.dataset.avatarFallback;
  if (image.id) fallback.id = image.id;
  image.replaceWith(fallback);
  if (fallback.id === "activeAvatar") el.activeAvatar = fallback;
}

function syncActiveContactFromInfo(info) {
  const contactId = getContactId(state.activeContact);
  if (!contactId || !info) return false;
  const avatar = getContactAvatar(state.activeContact, info);
  if (!avatar || avatar === state.activeContact.avatar) return false;

  const patch = { avatar };
  state.activeContact = { ...state.activeContact, ...patch };
  state.contacts = state.contacts.map((contact) => (
    String(getContactId(contact)) === String(contactId) ? { ...contact, ...patch } : contact
  ));
  return true;
}

function getContactId(contact) {
  return contact && (contact.id || contact.contactId || contact.userId || contact.contactID);
}

function getContactUserName(contact) {
  return firstDisplayValue(contact?.userName, contact?.wxid, contact?.userIdStr, contact?.userId);
}

function getAccountId(contact = state.activeContact) {
  return firstValue(
    contact?.accountId,
    contact?.accId,
    contact?.csAccountId,
    contact?.account?.id,
    getContactListAccountId(),
    state.accountId,
    state.account
  );
}

function getActiveContactInfo(contact = state.activeContact) {
  const info = state.contactInfo;
  if (!contact || !info) return null;
  const contactId = String(getContactId(contact) || "");
  const infoContactId = String(info.chatId || info.contactId || state.contactInfoContactId || "");
  if (contactId && infoContactId && contactId !== infoContactId) return null;
  return info;
}

function getContactUserId(contact, info = getActiveContactInfo(contact)) {
  return firstDisplayValue(
    contact?.userIdStr,
    info?.userIdStr,
    contact?.idStr,
    info?.idStr,
    contact?.userId,
    info?.userId,
    info?.id
  );
}

function getContactRemark(contact, info = getActiveContactInfo(contact)) {
  return firstDisplayValue(
    info?.remark,
    info?.userRemark,
    info?.memo,
    info?.remarks,
    contact?.remark,
    contact?.userRemark,
    contact?.memo,
    contact?.remarks
  );
}

function renderActive() {
  const contact = state.activeContact;
  const wrap = el.activeAvatar?.closest(".active-contact");
  if (!contact) {
    el.activeAvatar.outerHTML = '<span id="activeAvatar" class="contact-avatar active-photo active-contact-avatar active-avatar-empty" aria-hidden="true"></span>';
    el.activeAvatar = $("activeAvatar");
    if (wrap) delete wrap.dataset.channel;
    el.activeTitle.textContent = "请选择会话";
    el.activeMeta.textContent = "连接服务后选择左侧客户开始处理";
    syncOrderTabBadge();
    renderToolContextStrip();
    syncMobileChrome();
    return;
  }

  renderActiveAvatar(contact);
  const channelMeta = getContactChannelMeta(contact);
  if (wrap) wrap.dataset.channel = channelMeta.key;
  const urgency = getContactUrgencyProfile(contact);
  const displayName = getContactDisplayName(contact);
  const rawRemark = getContactRemark(contact);
  const remark = isSameDisplayText(rawRemark, displayName) ? "" : rawRemark;
  const displayRemark = remark ? `<span class="active-remark">（${escapeHtml(remark)}）</span>` : "";
  el.activeTitle.innerHTML = `<span class="active-name-text">${escapeHtml(displayName)}</span>${displayRemark}<span class="active-title-badges">${renderContactTypeBadge(contact, "active-type-badge")}${renderUrgencyBadge(urgency, "active-urgency-badge")}</span>`;
  const robotName = getContactRobotName(contact) || "-";
  const robotType = getContactRobotTypeText(contact);
  const robotRemark = getContactRobotRemark(contact);
  const metaParts = [
    `<span class="active-meta-item">机器人：${escapeHtml(robotName)}</span>`,
    robotType && robotType !== "-" ? `<span class="active-meta-item">通道：${escapeHtml(robotType)}</span>` : "",
    robotRemark && robotRemark !== "-" && !isSameDisplayText(robotRemark, robotName)
      ? `<span class="active-meta-item">备注：${escapeHtml(robotRemark)}</span>`
      : ""
  ].filter(Boolean);
  el.activeMeta.innerHTML = metaParts.join('<span class="active-meta-sep" aria-hidden="true">·</span>');
  syncOrderTabBadge();
  renderToolContextStrip();
  syncMobileChrome();
}

function renderActiveAvatar(contact) {
  const html = renderContactAvatar(contact, {
    id: "activeAvatar",
    className: "active-photo active-contact-avatar"
  });
  if (el.activeAvatar.outerHTML !== html) {
    el.activeAvatar.outerHTML = html;
    el.activeAvatar = $("activeAvatar");
  }
}

async function loadMessages(page = 1, mode = "replace", options = {}) {
  const contact = state.activeContact;
  const contactId = getContactId(contact);
  if (!contactId) {
    state.messages = [];
    state.messagePage = 1;
    state.messageHasMore = false;
    renderMessages("none");
    return;
  }

  const previousScrollHeight = el.messageList.scrollHeight;
  const previousScrollTop = el.messageList.scrollTop;
  const wasNearBottom = isNearBottom(el.messageList);
  const previousHasMore = state.messageHasMore;
  const forceBottom = Boolean(options.forceBottom);
  const keepPosition = Boolean(options.keepPosition);
  const jumpUnread = Boolean(options.jumpUnread);
  const redOnly = Boolean(options.redOnly ?? el.redOnly?.checked);
  state.messageLoading = true;
  if (mode === "append" || (!state.messages.length && mode !== "merge")) renderMessages("none");

  try {
    const result = await fetchMessagePage(contact, page, MESSAGE_PAGE_SIZE, {
      endTime: page > 1 ? getMessageCursorTime(state.messages[0]) : "",
      redOnly
    });
    if (String(getContactId(state.activeContact) || "") !== String(contactId)) {
      state.messageLoading = false;
      return;
    }
    const records = result.records;
    const total = result.total;
    const previousCount = state.messages.length;
    let nextMessagesFromPreview = false;

    if (records.length) {
      const shouldMerge = mode === "append" || mode === "merge";
      const nextMessages = mergeMessages(shouldMerge ? [...state.messages, ...records] : records);
      state.messages = nextMessages;
      state.messagePage = mode === "merge" ? Math.max(state.messagePage || 1, page) : page;
      state.messageHasMore = getPagedHasMore({
        mode,
        records,
        pageSize: MESSAGE_PAGE_SIZE,
        total,
        previousHasMore,
        previousCount,
        nextCount: nextMessages.length
      });
    } else if (page === 1) {
      if (redOnly) {
        state.messages = [];
        nextMessagesFromPreview = false;
        if (mode !== "merge") state.messagePage = 1;
        state.messageHasMore = false;
      } else {
        const previewRecords = mergeMessages(state.activeContact?.records || []);
        state.messages = mode === "merge" && state.messages.length ? mergeMessages([...state.messages, ...previewRecords]) : previewRecords;
        nextMessagesFromPreview = true;
        if (mode !== "merge") state.messagePage = 1;
        state.messageHasMore = mode === "merge" ? previousHasMore : false;
      }
    } else {
      state.messageHasMore = false;
    }
    state.messagesFromPreview = nextMessagesFromPreview;
    focusNavigator?.rememberFocusMessages(contactId, state.messages, getMessageKey);

    state.messageLoading = false;
    const shouldScrollBottom = !jumpUnread && (forceBottom || (mode === "replace" && (!keepPosition || wasNearBottom)));
    renderMessages(shouldScrollBottom ? "bottom" : "none");
    if (mode === "append") {
      if (!jumpUnread || !scrollToFirstUnreadMessage()) {
        restorePrependScroll(el.messageList, previousScrollHeight, previousScrollTop, { watchImages: true });
      }
    } else if (mode === "merge") {
      if (jumpUnread && scrollToFirstUnreadMessage()) {
        // Unread jump owns this scroll request.
      } else if (wasNearBottom) {
        scrollElementToBottom(el.messageList, { watchImages: true });
      } else {
        restoreScrollTop(el.messageList, previousScrollTop, { watchImages: true });
      }
    } else if (keepPosition && !shouldScrollBottom) {
      restoreScrollTop(el.messageList, previousScrollTop, { watchImages: true });
    } else if (jumpUnread) {
      scrollToFirstUnreadMessage();
    }
    if ((mode === "replace" || mode === "merge") && records.length) {
      maybeBuildSkillSuggestion({ autoReply: mode === "merge" }).catch((error) => log("skill suggestion failed", { error: error.message }));
      scheduleAutoAiSuggestion({ source: `messages:${mode}` });
    }
    scheduleWithdrawRiskScan({ deep: mode !== "append", source: `messages:${mode}` });
    schedulePassiveOrderBadgeHydration({ source: `messages:${mode}` });
  } catch (error) {
    if (page === 1) {
      if (redOnly) {
        state.messages = [];
        state.messagesFromPreview = false;
      } else {
        const previewRecords = mergeMessages(state.activeContact?.records || []);
        state.messages = mode === "merge" && state.messages.length ? mergeMessages([...state.messages, ...previewRecords]) : previewRecords;
        state.messagesFromPreview = true;
      }
    }
    state.messageLoading = false;
    state.messageHasMore = mode === "merge" ? previousHasMore : false;
    const shouldScrollBottom = !jumpUnread && (forceBottom || (mode === "replace" && (!keepPosition || wasNearBottom)));
    renderMessages(shouldScrollBottom ? "bottom" : "none");
    if (keepPosition && !shouldScrollBottom) {
      restoreScrollTop(el.messageList, previousScrollTop, { watchImages: true });
    } else if (jumpUnread) {
      scrollToFirstUnreadMessage();
    }
    scheduleWithdrawRiskScan({ deep: false, source: `messages:error:${mode}` });
    toast(`聊天记录接口失败：${error.message}`, true);
  }
}

async function fetchMessagePage(contact, page, size, options = {}) {
  const contactId = getContactId(contact);
  const endTime = options.endTime || "";
  const redOnly = Boolean(options.redOnly);
  const liveListParams = {
    contactId,
    size,
    onlyRepointMsg: redOnly,
    endTime
  };
  const endpointAttempts = [
    {
      path: "/ChatContent/GetList",
      data: liveListParams
    },
    {
      path: "/ChatContent/GetList",
      data: {
        contactId,
        endTime,
        current: page,
        size,
        onlyRepointMsg: redOnly
      }
    },
    {
      path: "/ChatContent/GetList",
      data: {
        contactId,
        endTime,
        current: page,
        size,
        ...(redOnly ? { withConfig: true } : {})
      }
    },
    {
      path: "/ChatContent/GetChatContentList",
      data: {
        contactId,
        endTime,
        current: page,
        size,
        onlyRepointMsg: redOnly
      }
    }
  ];

  let lastResult = null;
  let lastError = null;
  for (const attempt of endpointAttempts) {
    try {
      const payload = await api(attempt.path, attempt.data);
      const records = getRecords(payload).map((item, index) => normalizeMessage(item, index));
      const result = {
        payload,
        records,
        total: getExplicitTotal(payload)
      };
      if (records.length) return result;
      lastResult = result;
    } catch (error) {
      lastError = error;
    }
  }

  if (contact?.conversationId) {
    try {
      const payload = await api("/ChatContent/GetChatContentList", {
        contactId,
        endTime,
        current: page,
        size,
        contentid: "",
        keyWord: "",
        onlyRepointMsg: redOnly
      });
      return {
        payload,
        records: getRecords(payload).map((item, index) => normalizeMessage(item, index)),
        total: getExplicitTotal(payload)
      };
    } catch (error) {
      lastError = error;
    }
  }

  if (lastResult) return lastResult;
  throw lastError || new Error("聊天记录接口没有返回数据");
}

function normalizeMessage(item, index) {
  const source = String(item.msgSource ?? item.source ?? item.from ?? "");
  const outgoing = source === "1" || source === "2" || source.includes("Kefu") || item.isSelf || item.sendType === 1;
  const ai = source === "3" || source.includes("AI");
  const contentText = getMessageContentText(item);
  const systemNotice = isSystemNoticeMessage(item, contentText, source);
  const timeRaw = item.sendTime || item.createDate || item.createTime || item.time || item.id || item.msgId;
  const stableId = firstValue(
    item.msgId,
    item.messageId,
    item.chatContentId,
    item.contentId,
    item.id,
    `message-${index}`
  );
  const direction = systemNotice ? "system" : ai ? "ai" : outgoing ? "outgoing" : "incoming";
  const messageKey = buildMessageKey(item, index, stableId);
  const contactId = String(item.contactId || getContactId(state.activeContact) || "");
  const isRemembered = Boolean(focusNavigator && contactId && focusNavigator.isRemembered(contactId, messageKey));
  const focusInfo = window.YouChatFocusNavigator?.computeFocusInfo
    ? window.YouChatFocusNavigator.computeFocusInfo({
        ...item,
        direction,
        content: contentText,
        isFocusMessage: Boolean(item.isFocusMessage || isRemembered),
        focusReason: item.focusReason
      })
    : { isFocus: Boolean(item.isRedPoint || item.isRedpoint), reason: "重点消息" };
  return {
    ...item,
    id: stableId,
    rawId: item.id,
    messageKey,
    direction,
    msgSource: source,
    isRobot: source === "1" || Boolean(item.isRobot),
    isSystemNotice: systemNotice,
    isFocusMessage: focusInfo.isFocus,
    focusReason: focusInfo.reason,
    sender: item.senderName || item.accountName || item.displayName || getMessageSenderName(source, outgoing),
    time: formatTime(timeRaw),
    sortTime: getTimeValue(timeRaw),
    contentType: Number(item.contentType || 0),
    content: contentText,
    cardTitle: firstValue(item.cardTitle, item.miniProTitle, item.title, item.name, ""),
    cardDesc: firstValue(item.cardDesc, item.miniProDesc, item.description, item.desc, ""),
    cardImg: firstValue(item.cardImg, item.miniProImg, item.miniImgUrl, item.miniProCover, item.imageUrl, item.img, item.icon, ""),
    cardUrl: firstValue(item.cardUrl, item.miniProUrl, item.url, item.link, ""),
    miniImgUrl: firstValue(item.miniImgUrl, item.miniImgURL, item.miniProImg, item.miniProCover, "")
  };
}

function getMessageContentText(item = {}) {
  return firstValue(
    item.content,
    item.msg,
    item.message,
    item.text,
    item.talkContent,
    item.cardTitle,
    item.miniProTitle,
    item.cardDesc,
    item.miniProName,
    ""
  );
}

function isSystemNoticeMessage(item, content, source) {
  if (item.bizType === -1 || item.bizType === "-1") return true;
  if (item.isSystem || item.systemNotice || item.msgType === "system") return true;
  const text = String(content || "");
  if (String(source).toLowerCase().includes("system")) return true;
  return /会话\s*（?\d*）?\s*结束|类型：系统关闭|系统关闭|接待客服|我拍了拍/.test(text);
}

function getMessageSenderName(source, outgoing) {
  if (source === "1") return state.activeContact?.robotName || state.activeContact?.robot?.robotRemark || state.activeContact?.robot?.robotName || "机器人";
  if (source === "2") return state.account || "客服";
  if (outgoing) return state.account || "客服";
  return state.activeContact?.userNick || state.activeContact?.userRemark || "客户";
}

function mergeMessages(messages) {
  const seen = new Map();
  messages.forEach((message, index) => {
    const key = getMessageKey(message, index);
    seen.set(key, message);
  });
  return [...seen.values()].sort((a, b) => {
    const delta = Number(a.sortTime || 0) - Number(b.sortTime || 0);
    if (delta) return delta;
    return getMessageKey(a, 0).localeCompare(getMessageKey(b, 0));
  });
}

function getMessageKey(message, index) {
  return String(message.messageKey || buildMessageKey(message, index, message.id));
}

function getMessageCursorTime(message) {
  return firstValue(
    message?.sendTime,
    message?.sortTime,
    message?.createDate,
    message?.createTime,
    message?.time,
    ""
  );
}

function isNearBottom(element, threshold = 60) {
  if (!element) return true;
  return element.scrollHeight - element.clientHeight - element.scrollTop <= threshold;
}

function createScrollGuard(element, options = {}) {
  if (!element) return () => false;
  const token = ++scrollRequestId;
  scrollRequestIds.set(element, token);
  const startedNearBottom = isNearBottom(element);
  const force = Boolean(options.force);
  return () => (
    scrollRequestIds.get(element) === token &&
    (force || !options.onlyIfStillNearBottom || isNearBottom(element) || startedNearBottom)
  );
}

function getPagedHasMore({ mode, records, pageSize, total, previousHasMore, previousCount, nextCount }) {
  const recordCount = records.length;
  const explicitTotal = Number(total);
  const loadedMore = nextCount > previousCount;

  if (mode === "merge" && recordCount === 0) {
    return previousHasMore;
  }

  if (Number.isFinite(explicitTotal) && explicitTotal > 0 && nextCount < explicitTotal) {
    return true;
  }

  if (mode === "replace") {
    return recordCount >= pageSize;
  }

  if (mode === "merge") {
    return previousHasMore || (recordCount >= pageSize && loadedMore);
  }

  if (!loadedMore && recordCount >= pageSize) {
    return previousHasMore;
  }

  return recordCount >= pageSize && loadedMore;
}

function scrollElementToBottom(element, options = {}) {
  if (!element) return;
  const guard = createScrollGuard(element);
  const force = Boolean(options.force);
  let lastAppliedTop = element.scrollTop;
  const apply = () => {
    element.scrollTop = element.scrollHeight;
    lastAppliedTop = element.scrollTop;
  };
  const canApply = () => (
    guard() &&
    (force || isNearBottom(element, 140) || Math.abs(element.scrollTop - lastAppliedTop) <= 2)
  );
  apply();
  requestAnimationFrame(() => {
    if (canApply()) apply();
    requestAnimationFrame(() => {
      if (canApply()) apply();
    });
  });

  if (!options.watchImages) return;
  element.querySelectorAll("img").forEach((image) => {
    if (image.complete) return;
    const reapply = () => {
      if (canApply()) apply();
    };
    image.addEventListener("load", reapply, { once: true });
    image.addEventListener("error", reapply, { once: true });
  });
}

function scheduleMessageListBottom(options = {}) {
  scrollElementToBottom(el.messageList, options);
}

function restorePrependScroll(element, previousScrollHeight, previousScrollTop, options = {}) {
  if (!element) return;
  const guard = createScrollGuard(element);
  const force = Boolean(options.force);
  let lastAppliedTop = previousScrollTop;
  const apply = () => {
    element.scrollTop = Math.max(0, element.scrollHeight - previousScrollHeight + previousScrollTop);
    lastAppliedTop = element.scrollTop;
  };
  const canApply = () => (
    guard() &&
    (force || Math.abs(element.scrollTop - lastAppliedTop) <= 2)
  );
  apply();
  requestAnimationFrame(() => {
    if (canApply()) apply();
  });

  if (!options.watchImages) return;
  element.querySelectorAll("img").forEach((image) => {
    if (image.complete) return;
    const reapply = () => {
      if (canApply()) apply();
    };
    image.addEventListener("load", reapply, { once: true });
    image.addEventListener("error", reapply, { once: true });
  });
}

function restoreScrollTop(element, previousScrollTop, options = {}) {
  if (!element) return;
  const guard = createScrollGuard(element);
  const force = Boolean(options.force);
  let lastAppliedTop = previousScrollTop;
  const apply = () => {
    element.scrollTop = Math.max(0, previousScrollTop);
    lastAppliedTop = element.scrollTop;
  };
  const canApply = () => (
    guard() &&
    (force || Math.abs(element.scrollTop - lastAppliedTop) <= 2)
  );
  apply();
  requestAnimationFrame(() => {
    if (canApply()) apply();
  });

  if (!options.watchImages) return;
  element.querySelectorAll("img").forEach((image) => {
    if (image.complete) return;
    const reapply = () => {
      if (canApply()) apply();
    };
    image.addEventListener("load", reapply, { once: true });
    image.addEventListener("error", reapply, { once: true });
  });
}

function renderMessagesPreservingScroll() {
  const previousScrollTop = el.messageList.scrollTop;
  renderMessages("none");
  restoreScrollTop(el.messageList, previousScrollTop, { watchImages: true });
}

function buildMessageKey(message, index, stableId = "") {
  const primary = firstValue(
    message.msgId,
    message.messageId,
    message.chatContentId,
    message.contentId
  );
  if (primary) return `mid:${primary}`;

  return [
    "body",
    message.contactId || getContactId(state.activeContact) || "",
    message.source ?? message.msgSource ?? message.from ?? "",
    message.contentType ?? "",
    message.sendTime || message.sortTime || message.createDate || message.createTime || message.time || "",
    message.content || message.msg || message.message || message.text || message.talkContent || "",
    stableId || index
  ].map((part) => String(part)).join("|");
}

function renderMessages(scrollMode = "none") {
  const redOnly = Boolean(el.redOnly?.checked);
  if (!state.messages.length) {
    const emptyText = redOnly
      ? "当前会话没有服务端红点配置命中的消息。"
      : "当前会话暂无真实聊天记录，或接口返回为空。";
    el.messageList.innerHTML = `
      <div class="message-load-row">
        <button class="mini-action" type="button" data-action="load-more-messages" ${state.messageHasMore ? "" : "disabled"}>${state.messageLoading ? "加载中..." : "加载更多"}</button>
      </div>
      <div class="empty-state">${emptyText}</div>
    `;
    syncScrollBottomButton();
    return;
  }

  const messages = state.messages;
  const orderMatchResult = computeActiveConversationOrderMatches(messages);
  const filterSummary = redOnly
    ? `<div class="message-filter-summary">已按悠聊红点配置加载 ${messages.length} 条</div>`
    : "";
  const orderChainBar = renderChatOrderChainBar(orderMatchResult);
  el.messageList.innerHTML = [
    `<div class="message-load-row"><button class="mini-action" type="button" data-action="load-more-messages" ${state.messageHasMore && !state.messageLoading ? "" : "disabled"}>${state.messageLoading ? "加载中..." : state.messageHasMore ? "加载更多" : "没有更早记录"}</button></div>`,
    filterSummary,
    orderChainBar,
    '<div class="day-divider">聊天记录</div>',
    ...messages.map((message, index) => {
      const msgKey = getMessageKey(message, index);
      return renderMessageBubble(message, {
        index,
        msgKey,
        orderMatch: orderMatchResult?.byMsgKey?.[msgKey] || null
      });
    })
  ].join("");

  const activeId = getContactId(state.activeContact);
  if (activeId) focusNavigator?.rememberFocusMessages(activeId, state.messages, getMessageKey);
  updateFocusNavPill();
  if (scrollMode === "bottom") {
    scrollElementToBottom(el.messageList, { force: true, watchImages: true });
  }
  requestAnimationFrame(syncScrollBottomButton);
  hydrateVisibleLinkCards(el.messageList);
}

function renderMessageHoverActions(message, isOutgoing, isRobot, isRichCard, options = {}) {
  if (options.compact || !message?.content) return "";
  const msgKey = options.msgKey || getMessageKey(message, options.index ?? 0);
  const orderNos = window.YouChatWorkbenchUx?.extractOrderNumbers?.(message.content) || [];
  const actions = [
    '<button class="msg-hover-btn" type="button" data-msg-action="copy" title="复制消息内容">复制</button>'
  ];
  if (!isOutgoing && !isRichCard) {
    actions.push('<button class="msg-hover-btn" type="button" data-msg-action="ai-reply" title="针对该消息生成 AI 建议">AI回</button>');
  }
  if (isOutgoing && !isRobot && !isRichCard) {
    actions.push('<button class="msg-hover-btn" type="button" data-msg-action="save-skill" title="沉淀到话术库">存话术</button>');
  }
  if (orderNos.length) {
    actions.push(`<button class="msg-hover-btn is-order" type="button" data-msg-action="lookup-order" data-order-no="${escapeAttr(orderNos[0])}" data-msg-key="${escapeAttr(msgKey)}" title="结合上下文在订单面板查看 ${escapeAttr(orderNos[0])}">查单</button>`);
  } else if (options.orderMatch?.signal?.isOrderNumberFreePayment) {
    actions.push(`<button class="msg-hover-btn is-order" type="button" data-msg-action="guess-order" data-msg-key="${escapeAttr(msgKey)}" title="结合商品名、实付金额与时间自动猜单匹配">猜单</button>`);
  }
  return `<div class="msg-hover-actions" role="toolbar" aria-label="消息快捷操作">${actions.join("")}</div>`;
}

function renderMessageBubble(message, options = {}) {
  if (message.isSystemNotice || message.direction === "system") {
    return renderSystemNotice(message);
  }
  const isOutgoing = message.direction === "outgoing" || message.direction === "ai";
  const isRobot = Boolean(
    message.isRobot
    || String(message.source || "") === "1"
    || String(message.msgSource || "") === "1"
  );
  const avatar = renderMessageAvatar(message, isOutgoing, isRobot);
  const isFocus = Boolean(message.isFocusMessage || message.isRedPoint || message.isRedpoint);
  const isFocusHandled = Boolean(isFocus && message.isFocusHandled);
  const focusReason = message.focusReason || (isFocus ? "重点消息" : "");
  const classes = [
    "message",
    message.direction || "incoming",
    isOutgoing ? (isRobot ? "is-robot" : "is-human-agent") : "",
    options.compact ? "is-compact" : "",
    isFocus ? "is-focus-msg" : "",
    isFocusHandled ? "is-focus-handled" : ""
  ].filter(Boolean).join(" ");
  const isRichCard = shouldRenderRichMessageCard(message);
  const msgKey = options.msgKey || getMessageKey(message, options.index ?? 0);
  const orderStrip = !options.compact && options.orderMatch
    ? renderMessageOrderStrip(options.orderMatch, msgKey)
    : "";
  const body = `
    <div class="message-body">
      <div class="message-meta">
        <span class="message-sender">${escapeHtml(message.sender || "")}</span>
        ${isOutgoing && isRobot && !options.compact ? '<span class="msg-role-tag">机器人</span>' : ""}
        ${isFocus && !options.compact ? `<span class="focus-msg-tag">${escapeHtml(isFocusHandled ? `已看 · ${focusReason}` : focusReason)}</span>` : ""}
        <time>${escapeHtml(message.time || "")}</time>
      </div>
      <div class="message-content-wrap">
        <div class="message-content${isRichCard ? " has-rich-card" : ""}">${renderMessageContent(message, { msgKey })}</div>
        ${renderMessageHoverActions(message, isOutgoing, isRobot, isRichCard, { ...options, msgKey })}
      </div>
      ${orderStrip}
    </div>
  `;
  return `
    <article class="${escapeAttr(classes)}" data-msg-key="${escapeAttr(msgKey)}" data-red-point="${message.isRedPoint || message.isRedpoint ? "true" : "false"}" data-focus-msg="${!options.compact && isFocus ? "true" : "false"}" data-focus-handled="${!options.compact && isFocusHandled ? "true" : "false"}" data-focus-reason="${escapeAttr(focusReason)}">
      ${isOutgoing ? `${body}${avatar}` : `${avatar}${body}`}
    </article>
  `;
}

function renderSystemNotice(message) {
  return `
    <article class="message-system">
      <span>${escapeHtml(message.content || "系统提示")}</span>
      ${message.time ? `<time>${escapeHtml(message.time)}</time>` : ""}
    </article>
  `;
}

function renderMessageAvatar(message, isOutgoing, isRobot = false) {
  if (!isOutgoing) return renderContactAvatar(state.activeContact);
  const avatarText = message.direction === "ai" ? "AI" : isRobot ? "机" : "服";
  const tone = message.direction === "ai" || isRobot ? "violet" : "ocean";
  return `<span class="contact-avatar" data-avatar-tone="${tone}">${escapeHtml(avatarText)}</span>`;
}

function isBindGuardTriggerContent(content = "") {
  const str = String(content || "").trim();
  if (!str) return false;
  const markers = state.taobaoBindGuardStatus?.settings?.triggerMarkers || ["1e67c16aab15424eb6a8776443087c88.png"];
  const lower = str.toLowerCase();
  return markers.some((m) => lower.includes(String(m).toLowerCase()));
}

function renderMessageContent(message, options = {}) {
  const content = message.content || "";
  if (isBindGuardTriggerContent(content)) {
    return `<div class="bind-guard-trigger-chip"><strong>⚡ 订单5分钟未绑上触发信号</strong><span>已联动淘宝 AI 自动查单与核验图闭环（原图床图片已失效）</span></div>`;
  }
  if (message.contentType === 1 || isImageUrl(content)) {
    const imageUrl = normalizeImageUrl(content);
    const displayImageUrl = getDisplayMediaUrl(imageUrl);
    return `<button class="message-image-button" type="button" data-image-preview="${escapeAttr(imageUrl)}" aria-label="预览聊天图片"><img class="message-image" src="${escapeAttr(displayImageUrl)}" alt="聊天图片"></button>`;
  }
  const fileCard = buildMessageFileCard(message);
  if (fileCard) return renderMessageFileCard(fileCard);
  const miniCard = buildMessageMiniProgramCard(message);
  if (miniCard) return renderMessageMiniProgramCard(miniCard);
  const linkCard = buildMessageLinkCard(message);
  if (linkCard) return renderMessageLinkCard(linkCard, message);
  return linkifyMessageText(content, options);
}

function shouldRenderRichMessageCard(message) {
  return Boolean(
    buildMessageFileCard(message) ||
    buildMessageMiniProgramCard(message) ||
    buildMessageLinkCard(message)
  );
}

function shouldRenderMessageLinkCard(message) {
  const content = message.content || "";
  if (message.contentType === 1 || isImageUrl(content)) return false;
  return Boolean(buildMessageLinkCard(message));
}

function buildMessageLinkCard(message) {
  if (buildMessageFileCard(message) || buildMessageMiniProgramCard(message)) return null;
  const deepLinkCard = buildAppDeepLinkCard(message);
  if (deepLinkCard) return deepLinkCard;
  const nativeUrl = firstValue(
    message.cardUrl,
    message.url
  );
  const contentUrl = extractFirstUrl(message.content);
  const canPromoteContentUrl = [5, 49].includes(Number(message.contentType)) || isStandaloneUrlMessage(message.content, contentUrl);
  const directUrl = nativeUrl || (canPromoteContentUrl ? contentUrl : "");
  const hasCardFields = Boolean(message.cardTitle || message.cardDesc || message.cardImg || directUrl || [5, 7, 49].includes(Number(message.contentType)));
  if (!hasCardFields) return null;
  const url = directUrl ? normalizeLinkUrl(directUrl) : "";
  if (directUrl && !url) return null;
  const cached = state.linkPreviewCache[url] || {};
  const previewUrl = firstValue(cached.video, cached.player, cached.videoSecureUrl, "");
  const knownSite = getKnownSiteMeta(url);
  const knownSiteLogo = knownSite ? firstValue(knownSite.logoUrl, getKnownSiteLogoDataUrl(knownSite), "") : "";
  const generatedKnownSiteLogo = knownSite ? getKnownSiteLogoDataUrl(knownSite) : "";
  return {
    url,
    title: firstValue(message.cardTitle, cached.title, getUrlHost(url), "链接卡片"),
    desc: firstValue(message.cardDesc, cached.description, ""),
    image: firstValue(message.cardImg, cached.image, knownSiteLogo, ""),
    imageKind: firstValue(message.cardImg, cached.image, "") ? "image" : knownSiteLogo ? "site-logo" : "",
    imageFallback: generatedKnownSiteLogo,
    video: previewUrl,
    videoType: firstValue(cached.videoType, cached.contentType, ""),
    siteName: firstValue(message.displayName, cached.siteName, knownSite?.name, getUrlHost(url), ""),
    siteBrand: knownSite?.name || "",
    contentType: message.contentType
  };
}

function buildAppDeepLinkCard(message) {
  const rawDeepLink = extractFirstAppDeepLink(firstValue(message.cardUrl, message.url, message.content, ""));
  if (!rawDeepLink) return null;
  const parsed = parseAppDeepLink(rawDeepLink);
  if (!parsed) return null;
  const profile = getAppDeepLinkProfile(parsed.scheme);
  const nested = getDeepLinkNestedData(parsed);
  const embeddedUrl = getDeepLinkEmbeddedUrl(rawDeepLink, parsed);
  const cached = state.linkPreviewCache[embeddedUrl] || {};
  const knownSite = getKnownSiteMeta(embeddedUrl) || null;
  const title = firstValue(
    message.cardTitle,
    nested.title,
    nested.video_title,
    nested.nickname,
    cached.title,
    parsed.params.title,
    parsed.params.title_id,
    parsed.params.topic,
    knownSite?.name,
    profile?.mediaKind === "video" ? `${profile.name}视频` : `${profile?.name || parsed.scheme}链接`
  );
  const desc = firstValue(
    message.cardDesc,
    nested.video_des,
    nested.desc,
    nested.description,
    cached.description,
    parsed.params.desc,
    parsed.params.description,
    parsed.params.video_des,
    embeddedUrl ? getUrlHost(embeddedUrl) : "来自客户端分享的应用深链，已折叠显示"
  );
  const image = firstValue(
    message.cardImg,
    nested.cover,
    nested.cover_url,
    nested.pic_url,
    nested.thumb_url,
    cached.image,
    parsed.params.cover,
    parsed.params.cover_url,
    parsed.params.thumb_url,
    parsed.params.pic_url,
    knownSite?.logoUrl,
    getAppDeepLinkLogoDataUrl(profile, parsed.scheme),
    ""
  );
  const generatedLogo = getAppDeepLinkLogoDataUrl(profile, parsed.scheme);
  return {
    url: embeddedUrl,
    rawUrl: rawDeepLink,
    title,
    desc,
    image,
    imageKind: firstValue(message.cardImg, nested.cover, nested.cover_url, nested.pic_url, nested.thumb_url, cached.image, parsed.params.cover, parsed.params.cover_url, parsed.params.thumb_url, parsed.params.pic_url, "") ? "image" : "site-logo",
    imageFallback: generatedLogo,
    video: firstValue(cached.video, cached.player, cached.videoSecureUrl, ""),
    videoType: firstValue(cached.videoType, cached.contentType, ""),
    siteName: profile?.name || knownSite?.name || parsed.scheme,
    siteBrand: profile?.name || knownSite?.name || parsed.scheme,
    status: profile?.status || "应用深链",
    isDeepLink: true,
    contentType: message.contentType
  };
}

function renderMessageLinkCard(card, message) {
  const hasImage = Boolean(card.image);
  const previewUrl = card.url || "";
  const status = card.status || (card.url && state.linkPreviewCache[card.url]?.loading ? "正在获取预览" : card.video ? "可预览视频" : "网页链接");
  const host = getUrlHost(card.url) || getDeepLinkDisplayHost(card.rawUrl);
  const fallbackText = (host || "LINK").slice(0, 4).toUpperCase();
  const titleText = card.title || host || "链接卡片";
  const descText = card.desc || previewUrl || card.rawUrl || status;
  const sourceLabel = card.siteName || host || status;
  const cardAttrs = card.url
    ? ` data-link-card="${escapeAttr(card.url)}" data-message-id="${escapeAttr(message.id || "")}"`
    : ` data-message-id="${escapeAttr(message.id || "")}"`;
  const bodyAction = previewUrl
    ? ` data-link-preview="${escapeAttr(previewUrl)}" role="button" tabindex="0" title="点击预览：${escapeAttr(previewUrl)}"`
    : (card.rawUrl ? ` data-copy="${escapeAttr(card.rawUrl)}" role="button" tabindex="0" title="点击复制：${escapeAttr(card.rawUrl)}"` : "");
  const linkIcon = '<svg class="card-brand-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4"/><path d="M2.5 8h11M8 2a8.2 8.2 0 0 1 0 12M8 2a8.2 8.2 0 0 0 0 12" stroke="currentColor" stroke-width="1.2"/></svg>';
  return `
    <article class="message-link-card ${card.isDeepLink ? "is-deep-link" : "is-web-card"}"${cardAttrs}>
      <div class="link-card-body"${bodyAction}>
        <strong class="link-card-title" title="${escapeAttr(titleText)}">${escapeHtml(titleText)}</strong>
        <div class="link-card-row">
          <p class="link-card-desc">${escapeHtml(descText)}</p>
          <div class="link-card-thumb${hasImage ? "" : " is-empty"}${card.imageKind === "site-logo" ? " is-site-logo" : ""}">
            ${hasImage ? `<img src="${escapeAttr(getDisplayMediaUrl(card.image))}" alt="${escapeAttr(card.siteBrand || card.siteName || "网站")}"${card.imageFallback ? ` onerror="this.onerror=null;this.src='${escapeAttr(card.imageFallback)}';"` : ""}>` : `<span>${escapeHtml(fallbackText)}</span>`}
          </div>
        </div>
      </div>
      <div class="link-card-footer">
        <div class="link-card-source" title="${escapeAttr(previewUrl || card.rawUrl || sourceLabel)}">
          ${linkIcon}
          <span>${escapeHtml(sourceLabel)}</span>
        </div>
        <div class="link-card-ops">
          ${previewUrl ? `<button class="card-op-btn" type="button" data-link-preview="${escapeAttr(previewUrl)}" title="弹窗预览网页">详情</button>` : ""}
          ${card.url ? `<button class="card-op-btn is-accent" type="button" data-open-link="${escapeAttr(card.url)}" title="新窗口打开链接">打开</button>` : ""}
          ${card.rawUrl || card.url ? `<button class="card-op-btn is-icon" type="button" data-copy="${escapeAttr(card.rawUrl || card.url)}" title="复制链接" aria-label="复制链接">${uiIcon("copy")}</button>` : ""}
        </div>
      </div>
    </article>
  `;
}

function buildMessageMiniProgramCard(message) {
  const parsedContent = parseMessagePayload(message.content);
  const parsedExt = parseMessagePayload(message.ext);
  const isMini = Number(message.contentType) === 6 || Boolean(message.miniProTitle || message.miniProName || message.miniProImg || message.miniImgUrl || message.miniProUrl);
  if (!isMini) return null;
  const title = firstValue(
    message.miniProTitle,
    parsedContent.miniProTitle,
    parsedContent.title,
    parsedContent.Title,
    parsedExt.miniProTitle,
    parsedExt.title,
    parsedExt.Title,
    message.cardTitle,
    message.cardDesc,
    "小程序"
  );
  const appName = firstValue(
    message.miniProName,
    parsedContent.miniProName,
    parsedContent.appName,
    parsedContent.AppName,
    parsedContent.source,
    parsedContent.displayName,
    parsedExt.miniProName,
    parsedExt.appName,
    parsedExt.AppName,
    parsedExt.source,
    parsedExt.displayName,
    message.displayName,
    "小程序"
  );
  const desc = firstValue(message.miniProDesc, parsedContent.description, parsedContent.desc, parsedContent.des, parsedExt.description, parsedExt.desc, parsedExt.des, message.cardDesc, title);
  const image = firstValue(
    message.miniProImg,
    message.miniImgUrl,
    message.miniProCover,
    parsedContent.miniProImg,
    parsedContent.miniImgUrl,
    parsedContent.image,
    parsedContent.thumbUrl,
    parsedContent.cover,
    parsedContent.icon,
    parsedExt.miniProImg,
    parsedExt.miniImgUrl,
    parsedExt.image,
    parsedExt.thumbUrl,
    parsedExt.cover,
    parsedExt.icon,
    message.cardImg,
    ""
  );
  const appIcon = firstValue(message.miniProIcon, message.miniProLogo, parsedContent.appIcon, parsedContent.iconUrl, parsedContent.icon, parsedExt.appIcon, parsedExt.iconUrl, parsedExt.icon, "");
  const url = normalizeLinkUrl(firstValue(message.miniProUrl, parsedContent.url, parsedExt.url, message.cardUrl, ""));
  const pagePath = firstValue(message.pagePath, message.miniProPagePath, parsedContent.pagePath, parsedContent.path, parsedExt.pagePath, parsedExt.path, "");
  const appId = firstValue(message.miniProAppId, parsedContent.appId, parsedContent.appid, parsedExt.appId, parsedExt.appid, "");
  const ghId = firstValue(message.miniProGhId, parsedContent.ghId, parsedContent.username, parsedExt.ghId, parsedExt.username, "");
  const placeholder = getMiniProgramPlaceholderDataUrl(appName, title);
  return {
    title,
    appName,
    desc,
    image: image || placeholder,
    imageFallback: placeholder,
    imagePlaceholder: !image,
    appIcon,
    url,
    pagePath,
    appId,
    ghId
  };
}

function renderMessageMiniProgramCard(card) {
  const miniGlyphSvg = '<svg class="mini-brand-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5.6 10.6a2.3 2.3 0 0 1-2.3-2.3 2.3 2.3 0 0 1 2.3-2.3h.6a1.8 1.8 0 0 1 1.8 1.8v2.7a2.3 2.3 0 0 0 4.6 0 2.3 2.3 0 0 0-2.3-2.3h-.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="8" r="6.3" stroke="currentColor" stroke-width="1.2" opacity="0.28"/></svg>';
  const appBadge = card.appIcon
    ? `<img src="${escapeAttr(getDisplayMediaUrl(card.appIcon))}" alt="" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='grid';"><span class="mini-card-app-mark" style="display:none" aria-hidden="true">${miniGlyphSvg}</span>`
    : `<span class="mini-card-app-mark" aria-hidden="true">${miniGlyphSvg}</span>`;
  const coverAction = card.url
    ? ` data-link-preview="${escapeAttr(card.url)}" role="button" tabindex="0" title="预览链接"`
    : (!card.imagePlaceholder && card.image ? ` data-image-preview="${escapeAttr(getDisplayMediaUrl(card.image))}" role="button" tabindex="0" title="查看大图"` : "");
  return `
    <article class="message-mini-card">
      <div class="mini-card-app">
        ${appBadge}
        <span>${escapeHtml(card.appName || "小程序")}</span>
      </div>
      <strong class="mini-card-heading" title="${escapeAttr(card.title || card.desc || "小程序")}">${escapeHtml(card.title || card.desc || "小程序")}</strong>
      <div class="mini-card-cover${card.imagePlaceholder ? " is-placeholder" : ""}"${coverAction}>
        <img src="${escapeAttr(getDisplayMediaUrl(card.image))}" alt="${escapeAttr(card.title || card.appName || "小程序封面")}"${card.imageFallback ? ` onerror="this.onerror=null;this.src='${escapeAttr(card.imageFallback)}';"` : ""}>
      </div>
      <div class="mini-card-footer">
        <div class="mini-card-brand-foot">
          ${miniGlyphSvg}
          <span>小程序</span>
        </div>
        <div class="mini-card-ops">
          ${card.url ? `<button class="card-op-btn is-accent" type="button" data-open-link="${escapeAttr(card.url)}">打开</button>` : ""}
          ${card.url ? `<button class="card-op-btn is-icon" type="button" data-copy="${escapeAttr(card.url)}" title="复制小程序链接" aria-label="复制小程序链接">${uiIcon("copy")}</button>` : ""}
          ${!card.url && card.pagePath ? `<button class="card-op-btn is-icon" type="button" data-copy="${escapeAttr(card.pagePath)}" title="复制页面路径" aria-label="复制页面路径">${uiIcon("copy")}</button>` : ""}
        </div>
      </div>
    </article>
  `;
}

function getMiniProgramPlaceholderDataUrl(appName = "小程序", title = "") {
  const label = String(appName || "小程序").slice(0, 10);
  const headline = String(title || "点击查看详情").slice(0, 14);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="320" viewBox="0 0 400 320">
      <defs>
        <linearGradient id="mini-bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="#f1f5ff"/>
          <stop offset="1" stop-color="#eefcf6"/>
        </linearGradient>
      </defs>
      <rect width="400" height="320" fill="url(#mini-bg)"/>
      <circle cx="340" cy="48" r="76" fill="#6366f1" opacity="0.06"/>
      <circle cx="64" cy="274" r="64" fill="#10b981" opacity="0.07"/>
      <rect x="28" y="34" width="344" height="252" rx="18" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <circle cx="200" cy="116" r="30" fill="#eef2ff" stroke="#c7d2fe" stroke-width="1.5"/>
      <path d="M188 128a11 11 0 0 1 0-22h4a8 8 0 0 1 8 8v12a11 11 0 0 0 22 0 11 11 0 0 0-11-11h-4" fill="none" stroke="#4f46e5" stroke-width="5" stroke-linecap="round"/>
      <text x="200" y="184" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC, Arial, sans-serif" font-size="22" font-weight="700" fill="#0f172a">${escapeSvgText(headline)}</text>
      <text x="200" y="218" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC, Arial, sans-serif" font-size="14" fill="#64748b">${escapeSvgText(label)} · 微信小程序</text>
    </svg>
  `.trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildMessageFileCard(message) {
  const parsed = parseMessagePayload(message.content);
  const fileUrl = firstValue(
    message.fileUrl,
    message.url,
    message.cardUrl,
    parsed.fileUrl,
    parsed.FileUrl,
    parsed.url,
    parsed.Url,
    parsed.cdnattachurl,
    parsed.CdnAttachUrl,
    ""
  );
  const normalizedUrl = normalizeLinkUrl(fileUrl);
  const title = firstValue(
    message.fileName,
    message.fileTitle,
    message.displayName,
    parsed.fileName,
    parsed.FileName,
    parsed.title,
    parsed.Title,
    message.cardTitle,
    getFileNameFromUrl(normalizedUrl),
    ""
  );
  const extension = getFileExtension(firstValue(title, normalizedUrl, message.content));
  const isFile = Number(message.contentType) === 8 || Boolean(message.fileName || message.fileUrl || message.fileSize || title && extension && normalizedUrl && isDocumentExtension(extension));
  if (!isFile) return null;
  const size = formatFileSize(firstValue(
    message.fileSize,
    parsed.fileSize,
    parsed.FileSize,
    parsed.size,
    parsed.Size,
    parsed.totalLen,
    parsed.TotalLen,
    parsed.totallen,
    ""
  ));
  const source = firstValue(message.displayName, parsed.appName, parsed.AppName, parsed.source, parsed.Source, "微信电脑版");
  return {
    title: title || "文件",
    extension: extension || "file",
    size,
    source,
    url: normalizedUrl,
    raw: message.content
  };
}

function renderMessageFileCard(card) {
  const icon = getFileIconMeta(card.extension);
  const fileGlyph = '<svg class="card-brand-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 2h5.2L12.5 5.3V13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.3"/><path d="M9 2v3.5h3.5" stroke="currentColor" stroke-width="1.2"/></svg>';
  return `
    <article class="message-file-card">
      <div class="file-card-main">
        <div class="file-card-copy">
          <strong title="${escapeAttr(card.title)}">${escapeHtml(card.title)}</strong>
          <span>${escapeHtml(card.size || "文件")}</span>
        </div>
        <span class="file-card-icon ${escapeAttr(icon.className)}">${escapeHtml(icon.label)}</span>
      </div>
      <div class="file-card-footer">
        <div class="file-card-source">
          ${fileGlyph}
          <span>${escapeHtml(card.source || "文件消息")}</span>
        </div>
        <div class="file-card-ops">
          ${card.url ? `<button class="card-op-btn is-accent" type="button" data-open-link="${escapeAttr(card.url)}">打开</button>` : ""}
          ${card.url ? `<button class="card-op-btn is-icon" type="button" data-copy="${escapeAttr(card.url)}" title="复制文件链接" aria-label="复制文件链接">${uiIcon("copy")}</button>` : `<button class="card-op-btn is-icon" type="button" data-copy="${escapeAttr(card.title)}" title="复制文件名" aria-label="复制文件名">${uiIcon("copy")}</button>`}
        </div>
      </div>
    </article>
  `;
}

function parseMessagePayload(content) {
  const text = String(content || "").trim();
  if (!text) return {};
  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  if (!text.includes("<")) return {};
  const getXmlValue = (name) => {
    const match = text.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"));
    return match ? cleanXmlValue(match[1]) : "";
  };
  return {
    title: getXmlValue("title"),
    description: getXmlValue("des") || getXmlValue("desc"),
    appName: getXmlValue("sourcedisplayname") || getXmlValue("appname"),
    url: getXmlValue("url"),
    appId: getXmlValue("appid"),
    ghId: getXmlValue("ghid"),
    username: getXmlValue("username"),
    pagePath: getXmlValue("pagepath") || getXmlValue("path"),
    appIcon: getXmlValue("appicon") || getXmlValue("iconurl"),
    miniImgUrl: getXmlValue("miniimgurl") || getXmlValue("cover") || getXmlValue("hdheadimg"),
    fileName: getXmlValue("filename") || getXmlValue("title"),
    fileSize: getXmlValue("totallen") || getXmlValue("filesize"),
    fileUrl: getXmlValue("cdnattachurl") || getXmlValue("url"),
    thumbUrl: getXmlValue("thumburl") || getXmlValue("cdnthumburl")
  };
}

function cleanXmlValue(value) {
  return decodeHtmlEntities(String(value || "").trim().replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, "$1").trim());
}

function extractFirstAppDeepLink(text) {
  const matches = String(text || "").match(/[a-z][a-z0-9+.-]*:\/\/[^\s<>"']+/gi) || [];
  const match = matches.find((url) => {
    const scheme = getUrlScheme(url);
    return scheme && !["http", "https"].includes(scheme);
  });
  return match ? trimTrailingUrlPunctuation(match) : "";
}

function parseAppDeepLink(value) {
  const raw = String(value || "").trim();
  const scheme = getUrlScheme(raw);
  if (!scheme || ["http", "https"].includes(scheme)) return null;
  const queryIndex = raw.indexOf("?");
  const queryText = queryIndex >= 0 ? raw.slice(queryIndex + 1) : "";
  const params = {};
  if (queryText) {
    new URLSearchParams(queryText).forEach((value, key) => {
      params[key] = decodeUrlValue(value);
    });
  }
  return { raw, scheme, params };
}

function getDeepLinkNestedData(parsed) {
  const keys = ["feed_info", "feedInfo", "data", "extra", "params", "info", "share_info", "shareInfo"];
  for (const key of keys) {
    const value = parsed?.params?.[key];
    const data = parseNestedObject(value);
    if (Object.keys(data).length) return data;
  }
  return {};
}

function parseNestedObject(value) {
  const text = decodeUrlValue(value).trim();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function getUrlScheme(value) {
  const match = String(value || "").trim().match(/^([a-z][a-z0-9+.-]*):\/\//i);
  return match ? match[1].toLowerCase() : "";
}

function decodeUrlValue(value) {
  let text = String(value || "");
  for (let index = 0; index < 2; index += 1) {
    try {
      const decoded = decodeURIComponent(text);
      if (decoded === text) break;
      text = decoded;
    } catch {
      break;
    }
  }
  return text;
}

function loadRecentEmojis() {
  try {
    const raw = localStorage.getItem("youchat.recentEmojis");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveRecentEmojis(tokens) {
  const unique = [...new Set(tokens)];
  const trimmed = unique.slice(0, 8);
  localStorage.setItem("youchat.recentEmojis", JSON.stringify(trimmed));
  state.recentEmojis = trimmed;
}

function recordRecentEmoji(token) {
  const next = [token, ...state.recentEmojis.filter((t) => t !== token)];
  saveRecentEmojis(next);
}

function getReplyTextContent() {
  const node = el.replyText;
  if (!node) return "";
  return normalizeComposerText(extractTextFromNode(node));
}

function normalizeComposerText(text) {
  return String(text || "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

function isComposerBlockElement(node) {
  return [
    "ADDRESS",
    "ARTICLE",
    "BLOCKQUOTE",
    "DIV",
    "FIGCAPTION",
    "FIGURE",
    "FOOTER",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "HEADER",
    "LI",
    "MAIN",
    "P",
    "PRE",
    "SECTION"
  ].includes(node?.tagName);
}

function appendComposerLineBreak(text) {
  return text && !text.endsWith("\n") ? `${text}\n` : text;
}

function extractTextFromNode(node) {
  let text = "";
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      text += child.textContent;
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      if (child.tagName === "BR") {
        text += "\n";
      } else if (child.classList?.contains("emoji-inline")) {
        text += child.dataset.token || "";
      } else if (child.classList?.contains("inline-draft-image")) {
        text += "[图片]";
      } else if (isComposerBlockElement(child)) {
        text = appendComposerLineBreak(text);
        text += extractTextFromNode(child);
        text = appendComposerLineBreak(text);
      } else {
        text += extractTextFromNode(child);
      }
    }
  });
  return text;
}

function parseComposerBlocks() {
  const node = el.replyText;
  if (!node) return { blocks: [], images: [] };
  const blocks = [];
  const images = [];
  let currentText = "";
  const appendLineBreak = () => {
    currentText = appendComposerLineBreak(currentText);
  };
  const flushText = () => {
    if (currentText) {
      const content = normalizeComposerText(currentText);
      if (content) blocks.push({ type: "text", content });
      currentText = "";
    }
  };
  const walk = (parent) => {
    parent.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        currentText += child.textContent;
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === "BR") {
          currentText += "\n";
        } else if (child.classList?.contains("emoji-inline")) {
          currentText += child.dataset.token || "";
        } else if (child.classList?.contains("inline-draft-image")) {
          flushText();
          const imageId = child.dataset.imageId;
          const image = state.draftImages.find((img) => img.id === imageId);
          if (image) {
            blocks.push({ type: "image", imageId, image });
            images.push(image);
          }
        } else if (isComposerBlockElement(child)) {
          appendLineBreak();
          walk(child);
          appendLineBreak();
        } else {
          walk(child);
        }
      }
    });
  };
  walk(node);
  flushText();
  return { blocks, images };
}

function setReplyTextContent(html) {
  if (el.replyText) el.replyText.innerHTML = html || "";
}

function insertInlineImagesAtCursor(files) {
  const node = el.replyText;
  if (!node) return;
  node.focus();
  const selection = window.getSelection();
  let range;
  if (selection.rangeCount && node.contains(selection.getRangeAt(0).commonAncestorContainer)) {
    range = selection.getRangeAt(0);
  } else {
    range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
  }
  files.forEach((file) => {
    const img = createInlineImageElement(file);
    if (!img || !img.nodeType) return;
    range.insertNode(img);
    range.setStartAfter(img);
    range.setEndAfter(img);
  });
  selection.removeAllRanges();
  selection.addRange(range);
}

function createInlineImageElement(file) {
  const info = addInlineDraftImage(file);
  if (!info) return document.createTextNode("");
  const span = document.createElement("span");
  span.className = "inline-draft-image";
  span.contentEditable = "false";
  span.dataset.inlineImage = "true";
  span.dataset.imageId = info.id;
  span.dataset.objectUrl = info.objectUrl;
  const img = document.createElement("img");
  img.src = info.objectUrl;
  img.alt = file.name || "图片";
  img.draggable = false;
  span.appendChild(img);
  return span;
}

function insertEmojiAtCursor(token) {
  const node = el.replyText;
  if (!node) return;
  node.focus();
  const selection = window.getSelection();
  if (!selection.rangeCount) {
    node.appendChild(createEmojiElement(token));
    return;
  }
  const range = selection.getRangeAt(0);
  if (!node.contains(range.commonAncestorContainer)) {
    node.appendChild(createEmojiElement(token));
    return;
  }
  range.deleteContents();
  const emojiEl = createEmojiElement(token);
  range.insertNode(emojiEl);
  range.setStartAfter(emojiEl);
  range.setEndAfter(emojiEl);
  selection.removeAllRanges();
  selection.addRange(range);
}

function createEmojiElement(token) {
  const span = document.createElement("span");
  span.className = "emoji-inline";
  span.dataset.token = token;
  span.contentEditable = "false";
  const emoji = EMOJI_LOOKUP.get(token);
  if (emoji) {
    span.style.cssText = `display:inline-block;width:20px;height:20px;overflow:hidden;background-image:url('/static/emojiSource.cdbf96da.png');background-repeat:no-repeat;background-size:203.625px 185.0625px;background-position:${emoji.x}px ${emoji.y}px;vertical-align:text-bottom;`;
  }
  return span;
}

function insertTextAtCursor(input, text) {
  if (input.isContentEditable) {
    input.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount) {
      input.appendChild(document.createTextNode(text));
      return;
    }
    const range = selection.getRangeAt(0);
    if (!input.contains(range.commonAncestorContainer)) {
      input.appendChild(document.createTextNode(text));
      return;
    }
    range.deleteContents();
    const textNode = document.createTextNode(text);
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.setEndAfter(textNode);
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }
  const value = input.value || "";
  const start = input.selectionStart ?? value.length;
  const end = input.selectionEnd ?? value.length;
  input.value = `${value.slice(0, start)}${text}${value.slice(end)}`;
  const next = start + String(text).length;
  input.focus();
  input.setSelectionRange(next, next);
}

function getDeepLinkEmbeddedUrl(rawDeepLink, parsed = parseAppDeepLink(rawDeepLink)) {
  const nested = getDeepLinkNestedData(parsed);
  const candidates = [
    parsed?.params?.url,
    parsed?.params?.target_url,
    parsed?.params?.link,
    parsed?.params?.web_url,
    parsed?.params?.share_url,
    parsed?.params?.h5_url,
    parsed?.params?.page_url,
    parsed?.params?.jump_url,
    nested.url,
    nested.target_url,
    nested.link,
    nested.web_url,
    nested.share_url,
    nested.h5_url,
    nested.page_url
  ];
  for (const candidate of candidates) {
    const url = normalizeLinkUrl(candidate);
    if (url) return url;
  }

  const text = decodeUrlValue(rawDeepLink);
  const embedded = extractFirstWebUrl(text);
  return embedded ? normalizeLinkUrl(embedded) : "";
}

function getAppDeepLinkProfile(scheme) {
  const normalized = String(scheme || "").toLowerCase();
  return APP_DEEP_LINK_PROFILES.find((profile) => profile.schemes.includes(normalized)) || {
    name: normalized || "应用",
    label: normalized ? normalized.slice(0, 4).toUpperCase() : "APP",
    bg: "#64748b",
    fg: "#ffffff",
    status: "应用深链"
  };
}

function getAppDeepLinkLogoDataUrl(profile, scheme = "") {
  const site = profile || getAppDeepLinkProfile(scheme);
  const cacheKey = `deep:${site.name || scheme}`;
  if (knownSiteLogoCache[cacheKey]) return knownSiteLogoCache[cacheKey];
  const label = String(site.label || site.name || scheme || "APP").slice(0, 4);
  const fontSize = label.length >= 4 ? 18 : label.length >= 3 ? 22 : 24;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
      <rect width="144" height="144" rx="22" fill="${site.bg || "#64748b"}"/>
      <text x="72" y="78" text-anchor="middle" dominant-baseline="middle"
        font-family="Microsoft YaHei, PingFang SC, Arial, sans-serif"
        font-size="${fontSize}" font-weight="700" fill="${site.fg || "#ffffff"}">${escapeSvgText(label)}</text>
    </svg>
  `.trim();
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  knownSiteLogoCache[cacheKey] = dataUrl;
  return dataUrl;
}

function getDeepLinkDisplayHost(rawDeepLink) {
  const scheme = getUrlScheme(rawDeepLink);
  return getAppDeepLinkProfile(scheme)?.name || scheme || "";
}

function decodeHtmlEntities(value) {
  return String(value || "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function getFileNameFromUrl(url) {
  if (!url) return "";
  try {
    const pathname = new URL(url).pathname;
    return decodeURIComponent(pathname.split("/").filter(Boolean).pop() || "");
  } catch {
    return "";
  }
}

function getFileExtension(value) {
  const text = String(value || "");
  const match = text.match(/\.([a-z0-9]{1,8})(?:$|[?#\s"])/i) || text.match(/\.([a-z0-9]{1,8})$/i);
  return match ? match[1].toLowerCase() : "";
}

function isDocumentExtension(extension) {
  return ["doc", "docx", "xls", "xlsx", "ppt", "pptx", "pdf", "zip", "rar", "7z", "txt", "csv"].includes(String(extension || "").toLowerCase());
}

function formatFileSize(value) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "string" && /[kmgt]?b$/i.test(value.trim())) return value.trim();
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes <= 0) return String(value || "");
  const units = ["B", "K", "M", "G"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  const precision = size >= 10 || unitIndex === 0 ? 0 : 1;
  return `${size.toFixed(precision)}${units[unitIndex]}`;
}

function getFileIconMeta(extension) {
  const ext = String(extension || "").toLowerCase();
  if (["doc", "docx"].includes(ext)) return { label: "W", className: "is-word" };
  if (["xls", "xlsx", "csv"].includes(ext)) return { label: "X", className: "is-excel" };
  if (["ppt", "pptx"].includes(ext)) return { label: "P", className: "is-powerpoint" };
  if (ext === "pdf") return { label: "PDF", className: "is-pdf" };
  if (["zip", "rar", "7z"].includes(ext)) return { label: "ZIP", className: "is-archive" };
  return { label: (ext || "FILE").slice(0, 4).toUpperCase(), className: "is-generic" };
}

function getKnownSiteMeta(url) {
  let hostname = "";
  try {
    hostname = new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
  return KNOWN_SITE_LOGOS.find((site) => site.domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))) || null;
}

function getKnownSiteLogoDataUrl(site) {
  if (!site?.name) return "";
  if (knownSiteLogoCache[site.name]) return knownSiteLogoCache[site.name];
  const fontSize = site.label.length >= 4 ? 18 : site.label.length >= 3 ? 22 : 24;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
      <rect width="144" height="144" rx="22" fill="${site.bg}"/>
      <text x="72" y="78" text-anchor="middle" dominant-baseline="middle"
        font-family="Microsoft YaHei, PingFang SC, Arial, sans-serif"
        font-size="${fontSize}" font-weight="700" fill="${site.fg}">${escapeSvgText(site.label)}</text>
    </svg>
  `.trim();
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  knownSiteLogoCache[site.name] = dataUrl;
  return dataUrl;
}

function escapeSvgText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function extractFirstUrl(text) {
  const match = extractFirstWebUrl(text);
  return match ? trimTrailingUrlPunctuation(match) : "";
}

function extractUrls(text) {
  const matches = extractWebUrls(text);
  return [...new Set(matches.map(trimTrailingUrlPunctuation).map(normalizeLinkUrl).filter(Boolean))];
}

function extractFirstWebUrl(text) {
  return extractWebUrls(text)[0] || "";
}

function extractWebUrls(text) {
  return String(text || "").match(/https?:\/\/[^\s<>"']+|\/\/[^\s<>"']+/gi) || [];
}

function trimTrailingUrlPunctuation(url) {
  return String(url || "").replace(/[),.;\uFF0C\u3002\uFF1B\u3001]+$/g, "");
}

function isStandaloneUrlMessage(content, url) {
  const raw = String(content || "").trim();
  const normalizedUrl = normalizeLinkUrl(url);
  if (!raw || !normalizedUrl) return false;
  return normalizeLinkUrl(trimTrailingUrlPunctuation(raw)) === normalizedUrl;
}

function normalizeLinkUrl(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const withProtocol = text.startsWith("//") ? `https:${text}` : text;
  if (!/^https?:\/\//i.test(withProtocol)) return "";
  try {
    return new URL(withProtocol).toString();
  } catch {
    return "";
  }
}

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderEmojiGlyph(token, options = {}) {
  const emoji = EMOJI_LOOKUP.get(token);
  if (!emoji) {
    return options.fallback === false ? "" : `<span class="emoji-fallback">${escapeHtml(token)}</span>`;
  }
  const className = ["client-emoji-icon", options.className || ""].filter(Boolean).join(" ");
  const sizeStyle = options.size ? `--emoji-size:${Number(options.size)}px;` : "";
  return `<span class="${escapeAttr(className)}" style="${sizeStyle}--emoji-x:${emoji.x}px;--emoji-y:${emoji.y}px;" data-emoji-token="${escapeAttr(token)}" aria-hidden="true"></span>`;
}

function renderInlineTextWithEmojiAndLinks(content, options = {}) {
  const text = String(content || "");
  if (!text) return "";
  const matches = [];

  extractUrls(text).forEach((url) => {
    const raw = trimTrailingUrlPunctuation(url);
    if (!raw) return;
    let start = text.indexOf(raw);
    while (start !== -1) {
      matches.push({
        start,
        end: start + raw.length,
        type: "url",
        raw
      });
      start = text.indexOf(raw, start + raw.length);
    }
  });

  let emojiMatch;
  while ((emojiMatch = EMOJI_TOKEN_PATTERN.exec(text))) {
    matches.push({
      start: emojiMatch.index,
      end: emojiMatch.index + emojiMatch[0].length,
      type: "emoji",
      raw: emojiMatch[0]
    });
  }
  EMOJI_TOKEN_PATTERN.lastIndex = 0;

  if (window.YouChatWorkbenchUx?.extractOrderNumbersWithOffsets) {
    window.YouChatWorkbenchUx.extractOrderNumbersWithOffsets(text).forEach((hit) => {
      matches.push({
        start: hit.start,
        end: hit.end,
        type: "order",
        orderNo: hit.orderNo
      });
    });
  }

  matches.sort((a, b) => a.start - b.start || b.end - a.end);
  let cursor = 0;
  let html = "";
  for (const match of matches) {
    if (match.start < cursor) continue;
    html += escapeHtml(text.slice(cursor, match.start));
    if (match.type === "url") {
      const normalized = normalizeLinkUrl(match.raw);
      const label = escapeHtml(match.raw);
      html += normalized
        ? `<button class="inline-link-button" type="button" data-link-preview="${escapeAttr(normalized)}">${label}</button>`
        : label;
    } else if (match.type === "emoji") {
      html += renderEmojiGlyph(match.raw, { className: "message-emoji-icon", size: 20 });
    } else if (match.type === "order") {
      const msgKeyAttr = options.msgKey ? ` data-msg-key="${escapeAttr(options.msgKey)}"` : "";
      html += `<button class="inline-order-chip" type="button" data-inline-order-lookup="${escapeAttr(match.orderNo)}"${msgKeyAttr} title="结合上下文智能定位平台并在订单面板检索该单号">${escapeHtml(match.orderNo)}<em>查单</em></button>`;
    }
    cursor = match.end;
  }
  html += escapeHtml(text.slice(cursor));
  return html;
}

function getUrlHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

function linkifyMessageText(content, options = {}) {
  return renderInlineTextWithEmojiAndLinks(content, options);
}

function hydrateVisibleLinkCards(root) {
  if (!root) return;
  root.querySelectorAll("[data-link-card]").forEach((node) => {
    const url = node.dataset.linkCard || "";
    if (!url || state.linkPreviewCache[url]?.loaded || state.linkPreviewCache[url]?.loading || state.linkPreviewCache[url]?.failed) return;
    loadLinkPreviewMeta(url).catch((error) => {
      state.linkPreviewCache[url] = { ...(state.linkPreviewCache[url] || {}), failed: true, loading: false, error: error.message };
      log("link preview failed", { url, error: error.message });
    });
  });
}

async function loadLinkPreviewMeta(url) {
  state.linkPreviewCache[url] = { ...(state.linkPreviewCache[url] || {}), loading: true };
  const response = await fetch(`/local/link-preview?url=${encodeURIComponent(url)}`);
  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || `HTTP ${response.status}`);
  }
  state.linkPreviewCache[url] = { ...payload.data, loading: false, loaded: true };
  refreshRenderedLinkCard(url);
  if (state.activeLinkPreview?.url === url) renderActiveLinkPreview();
}

function refreshRenderedLinkCard(url) {
  const rerender = (messages, root) => {
    if (!root) return;
    const message = messages.find((item) => getMessagePreviewUrl(item) === url);
    if (!message) return;
    root.querySelectorAll("[data-link-card]").forEach((node) => {
      if (node.dataset.linkCard !== url) return;
      const card = buildMessageLinkCard(message);
      if (card) node.outerHTML = renderMessageLinkCard(card, message);
    });
  };
  rerender(state.messages, el.messageList);
  rerender(state.historyMessages, el.toolContent);
}

function getMessagePreviewUrl(message) {
  const card = buildMessageLinkCard(message);
  return card?.url || normalizeLinkUrl(firstValue(message.cardUrl, message.miniProUrl, extractFirstUrl(message.content)));
}

function showLinkPreview(url) {
  const normalizedUrl = normalizeLinkUrl(url);
  if (!normalizedUrl) {
    toast("链接地址无效。", true);
    return;
  }
  state.activeLinkPreview = { url: normalizedUrl };
  const needsMeta = !state.linkPreviewCache[normalizedUrl]?.loaded && !state.linkPreviewCache[normalizedUrl]?.loading;
  if (needsMeta) {
    state.linkPreviewCache[normalizedUrl] = { ...(state.linkPreviewCache[normalizedUrl] || {}), loading: true };
  }
  renderActiveLinkPreview();
  el.linkPreviewOverlay.classList.remove("is-hidden");
  if (needsMeta) {
    loadLinkPreviewMeta(normalizedUrl).catch((error) => {
      state.linkPreviewCache[normalizedUrl] = { ...(state.linkPreviewCache[normalizedUrl] || {}), failed: true, loading: false, error: error.message };
      renderActiveLinkPreview();
    });
  }
}

function showImagePreview(url) {
  const imageUrl = normalizePreviewImageUrl(url);
  if (!imageUrl) {
    toast("图片地址无效。", true);
    return;
  }
  state.activeLinkPreview = { url: imageUrl, type: "image" };
  renderActiveLinkPreview();
  el.linkPreviewOverlay.classList.remove("is-hidden");
}

function renderActiveLinkPreview() {
  const activePreview = state.activeLinkPreview || {};
  const url = activePreview.url || "";
  const isImagePreview = activePreview.type === "image";
  el.linkPreviewPanel.classList.toggle("is-image-preview", isImagePreview);
  el.linkPreviewOpen.textContent = isImagePreview ? "打开原图" : "打开网页";
  const meta = state.linkPreviewCache[url] || {};
  const title = meta.title || getUrlHost(url) || "链接详情";
  el.linkPreviewTitle.textContent = title;
  el.linkPreviewSubtitle.textContent = meta.description || url;
  el.linkPreviewOpen.dataset.openLink = url;
  el.linkPreviewCopy.dataset.copyUrl = url;
  el.linkPreviewOpen.disabled = false;
  if (isImagePreview) {
    const canOpenExternal = Boolean(normalizeLinkUrl(url));
    el.linkPreviewTitle.textContent = "图片预览";
    el.linkPreviewSubtitle.textContent = url;
    el.linkPreviewOpen.disabled = !canOpenExternal;
    el.linkPreviewBody.innerHTML = `
      <div class="link-preview-image-wrap">
        <img class="link-preview-image" src="${escapeAttr(getDisplayMediaUrl(url))}" alt="聊天图片预览">
      </div>
    `;
    return;
  }
  const videoUrl = getDirectPreviewVideoUrl(meta);
  const playerUrl = getPreviewPlayerUrl(meta);
  const imageUrl = meta.image ? getDisplayMediaUrl(meta.image) : "";
  if (videoUrl) {
    el.linkPreviewBody.innerHTML = `
      <video class="link-preview-video" src="${escapeAttr(getDisplayMediaUrl(videoUrl))}" controls playsinline poster="${escapeAttr(imageUrl)}"></video>
    `;
    return;
  }
  const embeddablePlayerUrl = getPreviewFrameUrl(playerUrl);
  if (playerUrl && !embeddablePlayerUrl) {
    el.linkPreviewBody.innerHTML = '<div class="empty-state">HTTPS blocked an embedded HTTP preview. Use Open Page to view it separately.</div>';
    return;
  }
  if (embeddablePlayerUrl) {
    el.linkPreviewBody.innerHTML = `
      <iframe class="link-preview-frame" src="${escapeAttr(embeddablePlayerUrl)}" title="${escapeAttr(title)}" sandbox="allow-scripts allow-same-origin allow-popups allow-forms" allow="fullscreen; autoplay; encrypted-media; picture-in-picture"></iframe>
      <div class="link-preview-fallback">
        <span>${escapeHtml(meta.loading ? "正在获取视频预览..." : "如果预览为空白，说明目标网页禁止嵌入。")}</span>
      </div>
    `;
    return;
  }
  const embeddableUrl = getPreviewFrameUrl(url);
  if (url && !embeddableUrl) {
    el.linkPreviewBody.innerHTML = '<div class="empty-state">HTTPS blocked an embedded HTTP page preview. Use Open Page to view it separately.</div>';
    return;
  }
  if (embeddableUrl) {
    el.linkPreviewBody.innerHTML = `
      <iframe class="link-preview-frame" src="${escapeAttr(embeddableUrl)}" title="${escapeAttr(title)}" sandbox="allow-scripts allow-same-origin allow-popups allow-forms"></iframe>
      <div class="link-preview-fallback">
        <span>${escapeHtml(meta.loading ? "正在获取网页预览..." : meta.failed ? "网页可能禁止嵌入，仍可打开原网页。" : "如果页面为空白，说明目标网页禁止嵌入。")}</span>
      </div>
    `;
    return;
  }
  el.linkPreviewBody.innerHTML = '<div class="empty-state">暂无可预览链接。</div>';
}

function getDirectPreviewVideoUrl(meta = {}) {
  const directUrl = normalizeLinkUrl(firstValue(meta.video, meta.videoSecureUrl, meta.stream, ""));
  if (!directUrl) return "";
  if (isVideoContentType(firstValue(meta.videoType, meta.contentType, "")) || isVideoUrl(directUrl)) return directUrl;
  return "";
}

function getPreviewPlayerUrl(meta = {}) {
  const playerUrl = normalizeLinkUrl(firstValue(meta.player, ""));
  if (playerUrl) return playerUrl;
  const videoUrl = normalizeLinkUrl(firstValue(meta.video, meta.videoSecureUrl, ""));
  if (videoUrl && !getDirectPreviewVideoUrl(meta)) return videoUrl;
  return "";
}

function isVideoContentType(value) {
  return /^video\//i.test(String(value || ""));
}

function isVideoUrl(value) {
  try {
    const pathname = new URL(value).pathname;
    return /\.(mp4|webm|ogg|ogv|mov|m4v|m3u8)(?:$|\?)/i.test(pathname);
  } catch {
    return false;
  }
}

function closeLinkPreview() {
  state.activeLinkPreview = null;
  el.linkPreviewOverlay.classList.add("is-hidden");
  el.linkPreviewPanel.classList.remove("is-image-preview");
  el.linkPreviewOpen.disabled = false;
  el.linkPreviewBody.innerHTML = "";
}

function openActiveLinkPreview() {
  const url = state.activeLinkPreview?.url || el.linkPreviewOpen.dataset.openLink || "";
  openExternalLink(url);
}

function copyActiveLinkPreviewUrl() {
  const url = state.activeLinkPreview?.url || el.linkPreviewCopy.dataset.copyUrl || "";
  copyToClipboard(url);
}

function openExternalLink(url) {
  const normalizedUrl = normalizeLinkUrl(url);
  if (!normalizedUrl) {
    toast("链接地址无效。", true);
    return;
  }
  window.open(normalizedUrl, "_blank", "noopener,noreferrer");
}

function handlePreviewClickTarget(event) {
  const imageTarget = event.target.closest("[data-image-preview]");
  if (imageTarget) {
    event.preventDefault();
    showImagePreview(imageTarget.dataset.imagePreview || "");
    return true;
  }

  const previewTarget = event.target.closest("[data-link-preview]");
  if (previewTarget) {
    event.preventDefault();
    showLinkPreview(previewTarget.dataset.linkPreview || "");
    return true;
  }

  const openTarget = event.target.closest("[data-open-link]");
  if (openTarget) {
    event.preventDefault();
    openExternalLink(openTarget.dataset.openLink || "");
    return true;
  }

  const copyTarget = event.target.closest("[data-copy]");
  if (copyTarget) {
    event.preventDefault();
    copyToClipboard(copyTarget.dataset.copy || "", copyTarget);
    return true;
  }

  return false;
}

function handleMessageListClick(event) {
  const inlineOrderTarget = event.target.closest("[data-inline-order-lookup]");
  if (inlineOrderTarget) {
    event.preventDefault();
    const article = inlineOrderTarget.closest("article[data-msg-key]");
    lookupOrderNumberInPanel(inlineOrderTarget.dataset.inlineOrderLookup || "", {
      msgKey: inlineOrderTarget.dataset.msgKey || article?.dataset?.msgKey || ""
    });
    return;
  }

  const msgActionBtn = event.target.closest("[data-msg-action]");
  if (msgActionBtn) {
    event.preventDefault();
    const action = msgActionBtn.dataset.msgAction || "";
    const article = msgActionBtn.closest("article[data-msg-key]");
    const msgKey = msgActionBtn.dataset.msgKey || article?.dataset?.msgKey || "";
    if (action === "lookup-order") {
      lookupOrderNumberInPanel(msgActionBtn.dataset.orderNo || "", { msgKey });
      article?.classList.remove("is-mobile-actions-open");
      return;
    }
    if (action === "guess-order") {
      guessAndLookupOrderForMessage(msgKey);
      article?.classList.remove("is-mobile-actions-open");
      return;
    }
    const msgIdx = state.messages.findIndex((item, idx) => getMessageKey(item, idx) === msgKey);
    const msg = msgIdx >= 0 ? state.messages[msgIdx] : null;
    if (!msg) return;
    if (action === "copy") {
      copyToClipboard(msg.content || "", msgActionBtn);
    } else if (action === "ai-reply") {
      requestAiRelaySuggestions({ silent: false, source: "message-reply", focusText: msg.content || "" });
    } else if (action === "save-skill") {
      let prevInbound = "";
      for (let i = msgIdx - 1; i >= 0; i -= 1) {
        if (state.messages[i]?.direction === "incoming" && state.messages[i]?.content) {
          prevInbound = state.messages[i].content;
          break;
        }
      }
      showSaveSkillModal(null, { prompt: prevInbound, reply: msg.content || "" });
    }
    article?.classList.remove("is-mobile-actions-open");
    return;
  }

  if (handlePreviewClickTarget(event)) return;

  const target = event.target.closest("[data-action]");
  if (target && target.dataset.action === "load-more-messages") {
    if (!state.messageHasMore || state.messageLoading) return;
    loadMessages(state.messagePage + 1, "append");
    return;
  }
  if (target && target.dataset.action === "sync-chat-order-status") {
    syncActiveChatOrderStatuses({ force: true });
    return;
  }

  if (isMobileWorkbench() || window.innerHeight <= 520) {
    const bubble = event.target.closest("article.message[data-msg-key]");
    const ignored = event.target.closest("a, button, input, img, .inline-order-chip, .msg-order-strip, .msg-order-status-badge, .msg-hover-actions");
    const wasOpen = Boolean(bubble && bubble.classList.contains("is-mobile-actions-open"));
    el.messageList?.querySelectorAll(".message.is-mobile-actions-open").forEach((node) => {
      node.classList.remove("is-mobile-actions-open");
    });
    if (bubble && !ignored && !wasOpen) {
      bubble.classList.add("is-mobile-actions-open");
    }
  }
}

function handleMessageListScroll() {
  syncScrollBottomButton();
  if (state.messageAutoLoading || state.messageLoading || !state.messageHasMore) return;
  if (el.messageList.scrollTop > 40) return;
  state.messageAutoLoading = true;
  loadMessages(state.messagePage + 1, "append").finally(() => {
    state.messageAutoLoading = false;
  });
}

function getContactListAutoLoadThreshold() {
  return state.listTab === "history" ? CONTACT_LIST_HISTORY_AUTOLOAD_THRESHOLD : CONTACT_LIST_AUTOLOAD_THRESHOLD;
}

function scheduleContactListViewportFill() {
  requestAnimationFrame(() => {
    if (state.contactListAutoLoading || state.contactListLoading || !state.contactListHasMore) return;
    if (!el.contactList) return;
    if (el.contactList.scrollHeight > el.contactList.clientHeight + 12) return;
    state.contactListAutoLoading = true;
    loadContacts({
      mode: "append",
      page: (state.contactListPage || 1) + 1,
      preserveScroll: true,
      skipCounts: true
    }).finally(() => {
      state.contactListAutoLoading = false;
      if (state.contactListHasMore && el.contactList && el.contactList.scrollHeight <= el.contactList.clientHeight + 12) {
        scheduleContactListViewportFill();
      }
    });
  });
}

function handleContactListScroll() {
  if (state.contactListAutoLoading || state.contactListLoading || !state.contactListHasMore) return;
  if (!isNearBottom(el.contactList, getContactListAutoLoadThreshold())) return;
  state.contactListAutoLoading = true;
  loadContacts({
    mode: "append",
    page: (state.contactListPage || 1) + 1,
    preserveScroll: true,
    skipCounts: true
  }).finally(() => {
    state.contactListAutoLoading = false;
  });
}

function handleReplyInput() {
  syncInlineDraftImages();
  updateComposerStatus();
  syncSlashMenuFromComposer();
}

function syncInlineDraftImages() {
  const node = el.replyText;
  if (!node) return;
  const inlineIds = new Set();
  node.querySelectorAll(".inline-draft-image").forEach((el2) => {
    if (el2.dataset.imageId) inlineIds.add(el2.dataset.imageId);
  });
  const removed = state.draftImages.filter((img) => img.inline && !inlineIds.has(img.id));
  if (!removed.length) return;
  removed.forEach((img) => { if (img.url) URL.revokeObjectURL(img.url); });
  state.draftImages = state.draftImages.filter((img) => !img.inline || inlineIds.has(img.id));
  renderDraftImages();
}

function handleReplyKeydown(event) {
  if (state.slashMenu?.open) {
    const count = state.slashMenu.items?.length || 0;
    if (event.key === "ArrowDown" && count) {
      event.preventDefault();
      state.slashMenu.activeIndex = (state.slashMenu.activeIndex + 1) % count;
      renderSlashMenu();
      return;
    }
    if (event.key === "ArrowUp" && count) {
      event.preventDefault();
      state.slashMenu.activeIndex = (state.slashMenu.activeIndex - 1 + count) % count;
      renderSlashMenu();
      return;
    }
    if ((event.key === "Enter" || event.key === "Tab") && !event.isComposing && count) {
      event.preventDefault();
      applySlashMenuSelection(state.slashMenu.activeIndex);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeSlashMenu();
      return;
    }
  }
  if (event.key !== "Enter" || event.isComposing) return;
  const shouldSend = state.sendMode === "ctrl-enter" ? event.ctrlKey || event.metaKey : !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey;
  const shouldInsertLine = state.sendMode === "enter" ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey && !event.altKey;
  if (shouldSend) {
    event.preventDefault();
    sendText();
    return;
  }
  if (shouldInsertLine && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    insertTextAtCursor(el.replyText, "\n");
  }
}

function handleSendModeChange(event) {
  state.sendMode = normalizeSendMode(event.target.value);
  localStorage.setItem(SEND_MODE_STORAGE_KEY, state.sendMode);
  updateComposerStatus();
}

function handleReplyPaste(event) {
  const plainText = event.clipboardData?.getData("text/plain")?.trim() || "";
  const htmlText = event.clipboardData?.getData("text/html")?.trim() || "";
  const files = getClipboardImageFiles(event.clipboardData);
  const hasImageFiles = files.length > 0;
  const hasTextPayload = Boolean(plainText || htmlText);
  const isOnlyImageLabel = /^\[图片\]$/.test(plainText);
  const containsImageLabel = plainText.includes("[图片]");

  if (hasImageFiles) {
    event.preventDefault();
    if (hasTextPayload && !isOnlyImageLabel) {
      const cleanedText = containsImageLabel ? plainText.replace(/\[图片\]/g, "").trim() : plainText;
      if (cleanedText) {
        insertTextAtCursor(el.replyText, cleanedText);
      }
    }
    insertInlineImagesAtCursor(files);
    return;
  }

  if (isOnlyImageLabel) {
    event.preventDefault();
  }
}

function getClipboardImageFiles(clipboardData) {
  const seen = new Set();
  const files = [];
  const addFile = (file) => {
    if (!file?.type?.startsWith("image/")) return;
    const key = [file.type, file.size, file.lastModified].join(":");
    if (seen.has(key)) return;
    seen.add(key);
    files.push(file);
  };

  [...(clipboardData?.files || [])].forEach(addFile);
  [...(clipboardData?.items || [])].forEach((item, index) => {
    if (item.kind !== "file" || !item.type.startsWith("image/")) return;
    const file = item.getAsFile();
    if (!file) return;
    const namedFile = file.name ? file : new File([file], `pasted-image-${index + 1}.png`, {
      type: file.type || "image/png",
      lastModified: Date.now()
    });
    addFile(namedFile);
  });
  return files;
}

function handleReplyDragOver(event) {
  if (![...(event.dataTransfer?.items || [])].some((item) => item.kind === "file" && item.type.startsWith("image/"))) return;
  event.preventDefault();
}

function handleReplyDrop(event) {
  const files = [...(event.dataTransfer?.files || [])].filter((file) => file.type.startsWith("image/"));
  if (!files.length) return;
  event.preventDefault();
  insertInlineImagesAtCursor(files);
}

function triggerHistoryAutoLoad() {
  if (state.historyAutoLoading || state.historyLoading || !state.historyHasMore) return;
  state.historyAutoLoading = true;
  loadHistoryMessages(state.historyPage + 1, "append").finally(() => {
    state.historyAutoLoading = false;
  });
}

async function sendText() {
  return withSendingLock(async () => {
    const { blocks, images } = parseComposerBlocks();
    const contact = state.activeContact;
    const contactId = getContactId(contact);
    const latestBeforeSend = getLatestActionableInboundMessage();
    const matchedSkillBeforeSend = resolveManualReplySkillTarget(latestBeforeSend);
    const hasContent = blocks.some((b) => b.type === "text" && b.content.trim()) || images.length;
    if (!contactId || !hasContent) {
      toast("请先选择会话，并输入回复内容或粘贴图片。", true);
      return;
    }

    const submittedBlocks = new Set();
    const submittedImageIds = new Set();
    try {
      const imageUrlMap = new Map();
      for (const [index, image] of images.entries()) {
        setSendingStage(`正在上传第 ${index + 1}/${images.length} 张图片...`);
        const imageUrl = image.uploadUrl || await uploadChatImage(image.file, contactId);
        image.uploadUrl = imageUrl;
        imageUrlMap.set(image.id, imageUrl);
      }
      let sentBlockCount = 0;
      for (const block of blocks) {
        if (block.type === "text" && block.content.trim()) {
          if (sentBlockCount > 0) await delay(350);
          setSendingStage("正在提交文字消息...");
          await sendChatContent({ content: block.content.trim(), contentType: 0, contact });
          submittedBlocks.add(block);
          sentBlockCount += 1;
        } else if (block.type === "image") {
          const imageUrl = imageUrlMap.get(block.imageId);
          if (imageUrl) {
            if (sentBlockCount > 0) await delay(350);
            setSendingStage("正在提交图片消息...");
            await sendChatContent({
              content: imageUrl,
              contentType: block.image.file?.type === "image/gif" ? 4 : 1,
              contact
            });
            submittedImageIds.add(block.imageId);
            submittedBlocks.add(block);
            sentBlockCount += 1;
          }
        }
      }
      const allImageUrls = images.map((img) => imageUrlMap.get(img.id)).filter(Boolean);
      const allText = blocks.filter((b) => b.type === "text").map((b) => b.content).join("\n").trim();
      if (String(getContactId(state.activeContact)) === String(contactId)) {
        setReplyTextContent("");
        clearDraftImages();
        setMobileComposerToolsOpen(false);
        clearAiSuggestion();
        touchActiveContact(allText || (allImageUrls.length ? "[image]" : ""));
        markContactRead(contact);
      }
      schedulePostSendMaintenance({
        contact,
        text: allText,
        imageUrls: allImageUrls,
        matchedSkill: matchedSkillBeforeSend
      });
      toast(allImageUrls.length ? "图片已提交，悠聊尚未提供送达回执。" : "消息已提交到悠聊服务。");
    } catch (error) {
      const sameContact = String(getContactId(state.activeContact)) === String(contactId);
      if (sameContact && submittedBlocks.size && el.replyText) {
        const remainingNodes = blocks.filter((block) => !submittedBlocks.has(block)).map((block) => {
          if (block.type === "text") return document.createTextNode(block.content);
          return el.replyText.querySelector(`[data-image-id="${CSS.escape(block.imageId)}"]`);
        }).filter(Boolean);
        el.replyText.replaceChildren(...remainingNodes);
        for (const imageId of submittedImageIds) removeDraftImage(imageId);
        updateComposerStatus();
      }
      toast(`发送失败：${error.message}`, true);
    }
  });
}

function schedulePostSendMaintenance({ contact, text = "", imageUrls = [], matchedSkill = null } = {}) {
  const contactId = getContactId(contact);
  window.setTimeout(async () => {
    try {
      await learnFromManualReply(text, imageUrls, { matchedSkill });
    } catch (error) {
      log("background reply learning failed", { contactId, error: error.message });
    }

    try {
      if (contactId && String(getContactId(state.activeContact) || "") === String(contactId)) {
        await loadMessages(1, "replace", { forceBottom: true });
        await syncConsumedMessages(contact || state.activeContact);
      }
      await loadContacts({ preserveScroll: true, skipCounts: true });
    } catch (error) {
      log("background post-send refresh failed", { contactId, error: error.message });
    }
  }, POST_SEND_REFRESH_DELAY_MS);
}

function resolveManualReplySkillTarget(latest = getLatestActionableInboundMessage()) {
  if (state.lastSuggestionUsed && state.aiSuggestion?.skillId && isAppliedSuggestionContextValid(latest, state.aiSuggestion)) {
    return state.aiSuggestion;
  }
  if (state.lastAppliedSuggestionSkillId && isAppliedSuggestionContextValid(latest)) {
    return {
      skillId: state.lastAppliedSuggestionSkillId,
      platformKey: state.lastAppliedSuggestionPlatformKey || state.aiSuggestion?.platformKey || "",
      intentKey: state.lastAppliedSuggestionIntentKey || state.aiSuggestion?.intentKey || "",
      promptKey: state.lastAppliedSuggestionPromptKey || ""
    };
  }
  return buildSkillSuggestion();
}

function toWeChatSendImageUrl(url) {
  const raw = normalizeImageUrl(url).trim();
  if (!raw) return "";
  return raw.replace(/^https:\/\/(qiniu\.yunsert\.com)(\/.*)$/i, "http://$1$2");
}

async function sendChatContent({ content, contentType = 0, contact = state.activeContact }) {
  const contactId = getContactId(contact);
  const isImage = contentType === 1 || contentType === 4;
  const outgoingContent = isImage
    ? toWeChatSendImageUrl(content)
    : content;
  if (!contactId || !outgoingContent) throw new Error("缺少会话或消息内容");
  const res = await api("/ChatContent/SendMsg", {
    contactId,
    content: outgoingContent,
    accountId: getAccountId(contact),
    contentType
  }, isImage ? { timeoutMs: IMAGE_SEND_TIMEOUT_MS } : {}).catch((error) => {
    if (isImage && /timed out|超时|failed to fetch|network/i.test(error.message)) {
      throw new Error("图片提交结果未知，请先核对对方是否收到，再决定是否重发");
    }
    throw error;
  });
  if (res?.success !== true || getData(res) !== true) {
    throw new Error(getMessage(res) || "悠聊未确认接收这条消息");
  }
  if (String(getContactId(state.activeContact)) === String(contactId)) {
    commitActiveContactFocusWatermark({ acknowledgeAll: true, updateDom: true });
  }
  return res;
}

function assertActiveContact() {
  const contactId = getContactId(state.activeContact);
  if (!contactId) throw new Error("请先选择会话");
  return contactId;
}

function toggleEmojiPopover(event) {
  event.stopPropagation();
  state.emojiOpen = !state.emojiOpen;
  renderEmojiPopover();
}

function closeEmojiPopover() {
  state.emojiOpen = false;
  renderEmojiPopover();
}

function closeEmojiOnOutside(event) {
  if (!state.emojiOpen) return;
  if (el.emojiPopover.contains(event.target) || el.emojiTool.contains(event.target)) return;
  closeEmojiPopover();
}

function renderEmojiPopover() {
  if (!el.emojiPopover) return;
  el.emojiPopover.classList.toggle("is-hidden", !state.emojiOpen);
  if (!state.emojiOpen) return;
  const recent = state.recentEmojis || [];
  const recentButtons = recent.length
    ? recent.map((token) => {
        const emoji = EMOJI_LOOKUP.get(token);
        if (!emoji) return "";
        return `<button type="button" data-emoji="${escapeAttr(token)}" title="${escapeAttr(emoji.label)}" aria-label="${escapeAttr(emoji.label)}">${renderEmojiGlyph(token, { className: "emoji-popover-icon", size: 20 })}</button>`;
      }).join("")
    : "";
  const allButtons = EMOJI_DEFS.map((emoji) => `
    <button type="button" data-emoji="${escapeAttr(emoji.token)}" title="${escapeAttr(emoji.label)}" aria-label="${escapeAttr(emoji.label)}">
      ${renderEmojiGlyph(emoji.token, { className: "emoji-popover-icon", size: 20 })}
    </button>
  `).join("");
  const recentSection = recent.length
    ? `<div class="emoji-recent-label">最近使用</div><div class="emoji-recent-row">${recentButtons}</div>`
    : "";
  el.emojiPopover.innerHTML = `${recentSection}${allButtons}`;
  positionEmojiPopover();
}

function positionEmojiPopover() {
  const btn = el.emojiTool;
  const popover = el.emojiPopover;
  if (!btn || !popover) return;
  const btnRect = btn.getBoundingClientRect();
  const popoverWidth = 360;
  const popoverHeight = Math.min(320, popover.scrollHeight || 320);
  let left = btnRect.left;
  let top = btnRect.bottom + 8;
  if (left + popoverWidth > window.innerWidth - 12) {
    left = window.innerWidth - popoverWidth - 12;
  }
  if (left < 12) left = 12;
  if (top + popoverHeight > window.innerHeight - 12) {
    top = btnRect.top - popoverHeight - 8;
  }
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function handleEmojiPick(event) {
  const button = event.target.closest("[data-emoji]");
  if (!button) return;
  const token = button.dataset.emoji;
  insertEmojiAtCursor(token);
  recordRecentEmoji(token);
  closeEmojiPopover();
}

function showSuperCommandModal() {
  if (!ensureActiveContactForTool()) return;
  openToolModal({
    type: "super-command",
    title: "发送指令",
    confirmText: "发送",
    body: `
      <label class="modal-field">
        <span>指令内容</span>
        <textarea id="superCommandInput" rows="5" placeholder="请输入需要发送给客户的指令"></textarea>
      </label>
      <p class="modal-hint">该按钮调用悠聊真实接口 /ChatContent/SendSuperCmd。</p>
    `,
    onConfirm: sendSuperCommandFromModal
  });
  window.setTimeout(() => $("superCommandInput")?.focus(), 0);
}

async function sendSuperCommandFromModal() {
  const content = $("superCommandInput")?.value.trim();
  if (!content) {
    toast("请输入指令内容。", true);
    return false;
  }
  try {
    await sendSuperCommand(content);
    toast("指令已提交到悠聊服务。");
    closeToolModal();
    await loadMessages(1, "replace", { forceBottom: true });
    return true;
  } catch (error) {
    toast(`发送指令失败：${error.message}`, true);
    return false;
  }
}

async function sendSuperCommand(content) {
  const contactId = assertActiveContact();
  return api("/ChatContent/SendSuperCmd", {
    contactId,
    content,
    accountId: getAccountId(state.activeContact)
  });
}

function pickImageFile() {
  if (!ensureActiveContactForTool()) return;
  el.imageFileInput.value = "";
  el.imageFileInput.click();
}

async function handleImageFileSelected() {
  const files = [...(el.imageFileInput.files || [])].filter((file) => file.type.startsWith("image/"));
  if (!files.length) return;
  try {
    insertInlineImagesAtCursor(files);
  } catch (error) {
    toast(`添加图片失败：${error.message}`, true);
  } finally {
    el.imageFileInput.value = "";
  }
}

async function sendImageFile(file, options = {}) {
  const contact = state.activeContact;
  const contactId = assertActiveContact();
  if (!file.type.startsWith("image/")) throw new Error("请选择图片文件");
  const imageUrl = await uploadChatImage(file, contactId);
  setSendingStage("正在提交图片消息...");
  await sendChatContent({ content: imageUrl, contentType: file.type === "image/gif" ? 4 : 1, contact });
  if (!options.silent) {
    if (String(getContactId(state.activeContact)) === String(contactId)) {
      touchActiveContact("[image]");
      markContactRead(contact);
    }
    schedulePostSendMaintenance({
      contact,
      text: "",
      imageUrls: [imageUrl]
    });
    toast("图片已提交，悠聊尚未提供送达回执。");
  }
  return imageUrl;
}

function addDraftImages(files, source = "图片") {
  const imageFiles = [...files].filter((file) => file && file.type.startsWith("image/"));
  if (!imageFiles.length) {
    toast("没有识别到可发送的图片。", true);
    return;
  }

  const slots = Math.max(0, 9 - state.draftImages.length);
  const accepted = imageFiles.slice(0, slots);
  const skipped = imageFiles.length - accepted.length;
  accepted.forEach((file) => {
    state.draftImages.push({
      id: `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      name: file.name || `${source}.png`,
      url: URL.createObjectURL(file)
    });
  });
  renderDraftImages();
  toast(`${source}已加入待发送${accepted.length > 1 ? `（${accepted.length} 张）` : ""}${skipped ? `，已达到 9 张上限` : ""}。`);
}

function addInlineDraftImage(file) {
  const slots = Math.max(0, 9 - state.draftImages.length);
  if (slots <= 0) {
    toast("已达到 9 张图片上限。", true);
    return null;
  }
  const id = `inline-draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const objectUrl = URL.createObjectURL(file);
  state.draftImages.push({ id, file, name: file.name || "图片", url: objectUrl, inline: true });
  return { id, objectUrl };
}

function removeDraftImage(id) {
  const removed = state.draftImages.find((image) => image.id === id);
  if (removed?.url) URL.revokeObjectURL(removed.url);
  state.draftImages = state.draftImages.filter((image) => image.id !== id);
  if (el.replyText) {
    el.replyText.querySelectorAll(`[data-image-id="${CSS.escape(id)}"]`).forEach((el2) => el2.remove());
  }
  renderDraftImages();
}

function clearDraftImages() {
  state.draftImages.forEach((image) => {
    if (image.url) URL.revokeObjectURL(image.url);
  });
  state.draftImages = [];
  if (el.replyText) {
    el.replyText.querySelectorAll(".inline-draft-image").forEach((el2) => el2.remove());
  }
  renderDraftImages();
}

function renderDraftImages() {
  if (!el.draftImageTray) return;
  const trayImages = state.draftImages.filter((img) => !img.inline);
  const hasTrayImages = Boolean(trayImages.length);
  const hasAnyImages = Boolean(state.draftImages.length);
  el.draftImageTray.classList.toggle("is-hidden", !hasTrayImages);
  el.draftImageTray.closest(".composer")?.classList.toggle("has-draft-images", hasTrayImages);
  el.draftImageTray.innerHTML = [
    ...trayImages.map((image, index) => `
    <figure class="draft-image" title="${escapeAttr(image.name)}">
      <img src="${escapeAttr(image.url)}" alt="待发送图片 ${index + 1}">
      <button type="button" data-remove-draft-image="${escapeAttr(image.id)}" aria-label="移除图片">${uiIcon("close")}</button>
    </figure>
  `),
    hasTrayImages ? `<span class="draft-image-count">共 ${state.draftImages.length} 个图片</span>` : ""
  ].join("");
  updateComposerStatus();
}

function handleDraftImageClick(event) {
  const removeTarget = event.target.closest("[data-remove-draft-image]");
  if (removeTarget) {
    removeDraftImage(removeTarget.dataset.removeDraftImage);
    return;
  }
  const inlineTarget = event.target.closest(".inline-draft-image");
  if (inlineTarget) {
    const imageId = inlineTarget.dataset.imageId;
    const image = state.draftImages.find((img) => img.id === imageId);
    if (image?.url) {
      showImagePreview(image.url);
    }
    return;
  }
}

async function uploadDraftImagesForSkill() {
  const images = [...state.draftImages];
  if (!images.length) return [];
  assertActiveContact();
  const steps = [];
  for (const [index, image] of images.entries()) {
    const imageUrl = image.skillUrl || await uploadChatImage(image.file);
    image.skillUrl = imageUrl;
    steps.push({
      type: "image",
      url: imageUrl,
      label: image.name || `技能图片 ${index + 1}`
    });
    await delay(120);
  }
  return steps;
}

async function prepareImageForUpload(file) {
  if (!file || !file.type?.startsWith("image/")) throw new Error("请选择图片文件");
  if (file.optimizedUploadFile) return file.optimizedUploadFile;
  const type = String(file.type || "").toLowerCase();
  if (type.includes("gif") || type.includes("svg")) return file;
  const isJpeg = type.includes("jpeg") || type.includes("jpg");

  let bitmap = null;
  try {
    bitmap = await createImageBitmap(file);
  } catch (error) {
    log("image decode for compression failed", { name: file.name, size: file.size, error: error.message });
    return file;
  }

  const width = bitmap.width || 0;
  const height = bitmap.height || 0;
  const maxEdge = Math.max(width, height);
  const targetMaxEdge = Math.min(MAX_UPLOAD_IMAGE_EDGE, 1440);
  if (!width || !height) {
    bitmap.close?.();
    return file;
  }
  if (isJpeg && maxEdge <= targetMaxEdge && file.size <= MAX_UPLOAD_IMAGE_BYTES) {
    bitmap.close?.();
    return file;
  }

  const scale = Math.min(1, targetMaxEdge / maxEdge);
  let targetWidth = Math.max(1, Math.round(width * scale));
  let targetHeight = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  const qualitySteps = [IMAGE_UPLOAD_JPEG_QUALITY, 0.76, 0.66, IMAGE_UPLOAD_MIN_JPEG_QUALITY];
  let bestBlob = null;
  let bestWidth = targetWidth;
  let bestHeight = targetHeight;

  for (let sizePass = 0; sizePass < 3; sizePass += 1) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) break;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    for (const quality of qualitySteps) {
      const candidate = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (!candidate) continue;
      if (!bestBlob || candidate.size < bestBlob.size) {
        bestBlob = candidate;
        bestWidth = targetWidth;
        bestHeight = targetHeight;
      }
      if (candidate.size <= MAX_UPLOAD_IMAGE_BYTES) break;
    }
    if (bestBlob?.size <= MAX_UPLOAD_IMAGE_BYTES) break;
    if (!bestBlob) break;

    const shrink = Math.max(0.72, Math.min(0.88, Math.sqrt(MAX_UPLOAD_IMAGE_BYTES / bestBlob.size) * 0.96));
    targetWidth = Math.max(1, Math.round(targetWidth * shrink));
    targetHeight = Math.max(1, Math.round(targetHeight * shrink));
  }
  bitmap.close?.();

  if (!bestBlob || (isJpeg && bestBlob.size >= file.size) || (!isJpeg && bestBlob.size > MAX_UPLOAD_IMAGE_BYTES && bestBlob.size >= file.size)) {
    return file;
  }
  const optimized = new File([bestBlob], replaceImageExtension(file.name || "image.png", ".jpg"), {
    type: "image/jpeg",
    lastModified: Date.now()
  });
  file.optimizedUploadFile = optimized;
  log("image optimized before upload", {
    name: file.name,
    fromBytes: file.size,
    toBytes: optimized.size,
    width,
    height,
    targetWidth: bestWidth,
    targetHeight: bestHeight
  });
  return optimized;
}

function replaceImageExtension(fileName = "image.png", extension = ".jpg") {
  const base = String(fileName || "image").replace(/\.[a-z0-9]{2,8}$/i, "") || "image";
  return `${base}${extension}`;
}

async function uploadChatImage(file, contactId = assertActiveContact()) {
  const uploadFile = await prepareImageForUpload(file);
  const uploadFileName = createOssUploadFileName(uploadFile);
  setSendingStage("正在获取图片上传配置...");
  const payload = await api("/ChatContent/GetOssConfig", {
    contactId,
    fileName: uploadFileName
  }, { timeoutMs: IMAGE_CONFIG_TIMEOUT_MS });
  const config = getData(payload) || {};
  log("oss config", summarize(config));

  const endpoint = extractUploadEndpoint(config);
  if (!endpoint) {
    throw new Error("悠聊未提供可用的图片存储配置，请检查这套客服的登录和存储状态");
  }

  const objectKey = buildOssObjectKey(config, uploadFileName);
  const localPayload = { config, objectKey, file: uploadFile, fileName: uploadFileName };

  if (canUseDirectQiniuUpload(config, endpoint)) {
    const directEndpoint = getDirectQiniuEndpoint(endpoint);
    const publicHost = firstUploadValue(config.qnDomain, config.qiniuDomain, directEndpoint);
    const candidateUrl = publicHost && objectKey ? joinOssUrl(publicHost, objectKey) : "";
    let directResult = null;
    try {
      setSendingStage("正在直传图片...");
      let lastPercentReported = -1;
      directResult = await uploadImageDirectToQiniu({
        config,
        endpoint: directEndpoint,
        objectKey,
        file: uploadFile,
        fileName: uploadFileName,
        onProgress: (percent) => {
          if (percent !== lastPercentReported) {
            lastPercentReported = percent;
            setSendingStage(`正在直传图片 ${percent}%...`);
          }
        }
      });
    } catch (error) {
      if (error?.skipProxyFallback) {
        log("direct qiniu upload fast-failed", { error: error.message, objectKey });
        throw new Error(formatImageUploadFailure(error));
      }
      if (error?.uploadCompleted && candidateUrl) {
        try {
          setSendingStage("直传可能已送达，正在确认外网图片地址...");
          return await verifyUploadedImageViaLocal({
            url: candidateUrl,
            objectKey,
            endpointHost: getUploadHostName(directEndpoint),
            bytes: uploadFile.size,
            elapsedMs: error.elapsedMs || 0,
            source: "browser_direct_timeout_recover"
          });
        } catch {
          // Recovery check failed; proceed cleanly to single local proxy fallback below
        }
      }
      log("direct qiniu upload failed, falling back to local proxy", { error: error.message, objectKey });
      try {
        setSendingStage("直传受阻，改用服务端代理上传...");
        return await uploadImageViaLocalProxy(localPayload);
      } catch (proxyError) {
        log("local oss upload failed", { error: proxyError.message, objectKey });
        throw new Error(formatImageUploadFailure(proxyError));
      }
    }

    const rawUrl = directResult.rawUrl || candidateUrl;
    try {
      setSendingStage("正在校验外网图片地址...");
      return await verifyUploadedImageViaLocal({
        url: rawUrl,
        objectKey,
        endpointHost: directResult.endpointHost || getUploadHostName(directEndpoint),
        bytes: uploadFile.size,
        elapsedMs: directResult.elapsedMs,
        source: directResult.recovered614 ? "browser_direct_614" : "browser_direct"
      });
    } catch (verifyError) {
      log("direct qiniu verify failed", { error: verifyError.message, objectKey, rawUrl });
      throw new Error(formatImageUploadFailure(verifyError));
    }
  }

  try {
    setSendingStage("正在上传并检查图片地址...");
    return await uploadImageViaLocalProxy(localPayload);
  } catch (error) {
    log("local oss upload failed", { error: error.message, objectKey });
    throw new Error(formatImageUploadFailure(error));
  }
}

function firstUploadValue(...values) {
  for (const val of values) {
    if (val !== undefined && val !== null && String(val).trim() !== "") return String(val).trim();
  }
  return "";
}

function joinOssUrl(base, key) {
  const baseText = String(base || "").replace(/\/+$/, "");
  const pathText = String(key || "").replace(/^\/+/, "");
  return pathText ? `${baseText}/${pathText}` : baseText;
}

function getUploadHostName(urlStr) {
  try {
    return new URL(urlStr).host;
  } catch {
    return "";
  }
}

function canUseDirectQiniuUpload(config = {}, endpoint = "") {
  if (typeof XMLHttpRequest !== "function" || typeof FormData !== "function") return false;
  const qnToken = firstUploadValue(config.qnToken, config.qiniuToken, config.uploadToken);
  return Boolean(qnToken) && /qiniup\.com/i.test(String(endpoint || ""));
}

function getDirectQiniuEndpoint(endpoint = "") {
  const clean = String(endpoint || "").trim().replace(/^http:/i, "https:");
  if (/^https:\/\/(upload|up)\.qiniup\.com\/?$/i.test(clean)) {
    return "https://up-z0.qiniup.com/";
  }
  return clean;
}

function uploadImageDirectToQiniu({ config = {}, endpoint, objectKey, file, fileName, onProgress }) {
  const qnToken = firstUploadValue(config.qnToken, config.qiniuToken, config.uploadToken);
  if (!qnToken) return Promise.reject(new Error("缺少七牛上传凭证"));

  const attemptTimeoutMs = typeof DIRECT_IMAGE_UPLOAD_ATTEMPT_MS === "number" ? DIRECT_IMAGE_UPLOAD_ATTEMPT_MS : 20000;
  const stallTimeoutMs = typeof DIRECT_IMAGE_UPLOAD_STALL_MS === "number" ? DIRECT_IMAGE_UPLOAD_STALL_MS : 12000;
  const publicHost = firstUploadValue(config.qnDomain, config.qiniuDomain, endpoint);
  const endpointHost = getUploadHostName(endpoint);
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    let totalTimer = null;
    let stallTimer = null;
    let lastLoaded = 0;
    let uploadFinished = false;

    const cleanup = () => {
      if (totalTimer) {
        clearTimeout(totalTimer);
        totalTimer = null;
      }
      if (stallTimer) {
        clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const rejectWith = (message, extras = {}) => {
      if (settled) return;
      settled = true;
      cleanup();
      const err = new Error(message);
      err.elapsedMs = Date.now() - startedAt;
      err.uploadCompleted = uploadFinished || (lastLoaded > 0 && Number(file?.size || 0) > 0 && lastLoaded >= file.size * 0.85);
      Object.assign(err, extras);
      reject(err);
    };

    const armStallTimer = () => {
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = setTimeout(() => {
        try {
          xhr.abort();
        } catch {}
        rejectWith("OSS direct upload stalled timeout", { isTimeout: true });
      }, stallTimeoutMs);
    };

    totalTimer = setTimeout(() => {
      try {
        xhr.abort();
      } catch {}
      rejectWith(`OSS direct upload timed out after ${Math.round(attemptTimeoutMs / 1000)}s`, { isTimeout: true });
    }, attemptTimeoutMs);

    armStallTimer();

    if (xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (settled) return;
        const loaded = Number(event?.loaded || 0);
        if (loaded > lastLoaded) {
          lastLoaded = loaded;
          armStallTimer();
        }
        const total = Number(event?.lengthComputable ? event.total : file?.size || 0);
        if (total > 0 && typeof onProgress === "function") {
          onProgress(Math.max(1, Math.min(99, Math.round((loaded / total) * 100))));
        }
      };
      xhr.upload.onload = () => {
        if (settled) return;
        uploadFinished = true;
        armStallTimer();
        setSendingStage("图片已传完，等待存储服务确认...");
      };
    }

    xhr.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const elapsedMs = Date.now() - startedAt;
      const text = String(xhr.responseText || "");
      const status = Number(xhr.status || 0);
      if (status >= 200 && status < 300) {
        const parsed = parsePayload(text);
        const key = (parsed && typeof parsed === "object" && parsed.key) ? String(parsed.key) : objectKey;
        const rawUrl = publicHost && key ? joinOssUrl(publicHost, key) : "";
        resolve({ rawUrl, key, elapsedMs, endpointHost, recovered614: false });
        return;
      }
      if (status === 614) {
        const rawUrl = publicHost && objectKey ? joinOssUrl(publicHost, objectKey) : "";
        resolve({ rawUrl, key: objectKey, elapsedMs, endpointHost, recovered614: true });
        return;
      }
      if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
        const msg = status === 451 && /arrears|recharge/i.test(text)
          ? "图片存储服务欠费，请联系悠聊服务商恢复该账号的存储服务"
          : `图片存储服务拒绝上传（HTTP ${status}）`;
        const err = new Error(msg);
        err.status = status;
        err.skipProxyFallback = true;
        err.elapsedMs = elapsedMs;
        reject(err);
        return;
      }
      const err = new Error(`七牛直传返回异常状态（HTTP ${status || "network"}）`);
      err.status = status;
      err.elapsedMs = elapsedMs;
      reject(err);
    };

    xhr.onerror = () => rejectWith("network request failed");
    xhr.onabort = () => rejectWith("OSS direct upload timed out", { isTimeout: true });

    const form = new FormData();
    if (objectKey) form.append("key", objectKey);
    form.append("token", qnToken);
    form.append("file", file, fileName || file?.name || "upload.jpg");
    xhr.open("POST", endpoint, true);
    xhr.send(form);
  });
}

async function verifyUploadedImageViaLocal({ url, objectKey, endpointHost, bytes, elapsedMs, source = "browser_direct" }) {
  const verifyTimeoutMs = typeof OSS_VERIFY_TIMEOUT_MS === "number" ? OSS_VERIFY_TIMEOUT_MS : 10000;
  const { response, text } = await fetchWithTimeout("/local/oss-verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, objectKey, endpointHost, bytes, elapsedMs, source })
  }, verifyTimeoutMs, "local image verify", async (resp) => ({ response: resp, text: await resp.text() }));
  const result = parsePayload(text) || {};
  log("local oss verify", summarize(result));
  if (!response.ok || result.success !== true || result.warmed !== true || !result.url) {
    const err = new Error(getMessage(result) || "图片已上传，但外网地址暂不可读取，未提交给客户");
    err.skipProxyFallback = true;
    throw err;
  }
  return result.url;
}

function isImageUploadTimeout(error) {
  return /timed?\s*out|timeout|超时/i.test(String(error?.message || error || ""));
}

function formatImageUploadFailure(...errors) {
  const messages = errors.map((error) => String(error?.message || error || "").trim()).filter(Boolean);
  if (errors.some(isImageUploadTimeout)) return "图片上传超时，文字和图片草稿已保留，请重试";
  if (messages.some((message) => /failed to fetch|fetch failed|networkerror|network request/i.test(message))) {
    return "图片上传连接失败，文字和图片草稿已保留，请重试";
  }
  return `图片上传失败，文字和图片草稿已保留${messages[0] ? `：${messages[0]}` : ""}`;
}

async function uploadImageViaLocalProxy({ config, objectKey, file, fileName }) {
  const payload = {
    config,
    objectKey,
    fileName: fileName || file.name,
    contentType: file.type,
    base64: await fileToBase64(file)
  };
  const { response, text } = await fetchWithTimeout("/local/oss-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }, LOCAL_IMAGE_UPLOAD_TIMEOUT_MS, "local image upload", async (response) => ({ response, text: await response.text() }));
  const result = parsePayload(text) || {};
  log("local oss upload", summarize(result));
  if (!response.ok || result.success !== true || result.warmed !== true || !result.url) {
    const detail = result.error && result.error !== result.message
      ? `${getMessage(result) || "图片上传代理失败"}：${result.error}`
      : getMessage(result);
    throw new Error(detail || "图片上传代理未确认外网图片地址可读取");
  }
  return result.url;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").split(",").pop() || "");
    reader.onerror = () => reject(reader.error || new Error("文件读取失败"));
    reader.readAsDataURL(file);
  });
}

function extractUploadEndpoint(config) {
  const host = firstValue(
    config.txHostUrl,
    config.qnRegionUrl,
    config.qiniuUploadUrl,
    config.qnUploadUrl,
    config.uploadUrl,
    config.action,
    config.host,
    config.url,
    config.endpoint,
    config.ossHost,
    config.domain
  );
  return normalizeUploadEndpoint(host, config);
}

function normalizeUploadEndpoint(host, config = {}) {
  if (!host) return "";
  const text = String(host).trim();
  const normalized = /^https?:\/\//i.test(text) ? text : `https://${text.replace(/^\/+/, "")}`;
  try {
    const url = new URL(normalized);
    const isQiniu = Boolean(config.qnToken || config.qiniuToken || config.uploadToken) || /(^|\.)qiniup\.com$/i.test(url.hostname);
    if (isQiniu && url.protocol === "http:") url.protocol = "https:";
    return url.toString();
  } catch {
    return normalized;
  }
}

function buildOssObjectKey(config, fileName) {
  const explicitKey = firstValue(
    config.key,
    config.objectKey,
    config.fileKey,
    config.path,
    config.filePath,
    config.fullPath
  );
  if (explicitKey) return normalizeOssObjectKey(explicitKey, fileName);
  return joinOssKey(firstValue(config.dir, config.prefix), fileName);
}

function normalizeOssObjectKey(value, fileName) {
  let key = String(value || "")
    .replace(/\$\{fileName\}|\$\{filename\}|\{fileName\}|\{filename\}|%fileName%|%filename%/g, fileName)
    .replace(/^https?:\/\/[^/]+\//i, "")
    .replace(/^\/+/, "");
  if (!key || /\/$/.test(key)) key = joinOssKey(key, fileName);
  return key || fileName;
}

function joinOssKey(prefix, fileName) {
  const cleanFileName = String(fileName || createOssUploadFileName({ name: "image.png", type: "image/png" })).replace(/^\/+/, "");
  const cleanPrefix = String(prefix || "").replace(/^\/+|\/+$/g, "");
  return cleanPrefix ? `${cleanPrefix}/${cleanFileName}` : cleanFileName;
}

function createOssUploadFileName(file = {}) {
  return `${randomHex(32)}${getSafeImageExtension(file.name, file.type)}`;
}

function randomHex(length) {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
    return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, length);
  }
  let value = "";
  while (value.length < length) value += Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, "0");
  return value.slice(0, length);
}

function getSafeImageExtension(fileName = "", contentType = "") {
  const match = String(fileName).toLowerCase().match(/\.([a-z0-9]{2,8})$/);
  const ext = match ? `.${match[1]}` : "";
  if ([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"].includes(ext)) return ext === ".jpeg" ? ".jpg" : ext;
  const type = String(contentType || "").toLowerCase();
  if (type.includes("gif")) return ".gif";
  if (type.includes("webp")) return ".webp";
  if (type.includes("jpeg") || type.includes("jpg")) return ".jpg";
  if (type.includes("bmp")) return ".bmp";
  return ".png";
}

async function showRedPackModal() {
  if (!ensureActiveContactForTool()) return;
  await loadRedPackTemplates();
  const options = state.redPackTemplates.length
    ? state.redPackTemplates.map((template, index) => `<option value="${index}">${escapeHtml(template.templateName || template.name || `模板 ${index + 1}`)}</option>`).join("")
    : '<option value="">未读取到红包模板</option>';
  openToolModal({
    type: "red-pack",
    title: "发送红包",
    confirmText: "发送",
    body: `
      <label class="modal-field">
        <span>红包模板</span>
        <select id="redPackTemplate" ${state.redPackTemplates.length ? "" : "disabled"}>${options}</select>
      </label>
      <label class="modal-field">
        <span>金额</span>
        <input id="redPackMoney" type="number" min="0.01" step="0.01" placeholder="请输入红包金额" />
      </label>
      <p class="modal-hint">该按钮调用悠聊真实接口 /ChatContent/GetRedPacks 与 /ChatContent/SendRedPacks。</p>
    `,
    onConfirm: sendRedPackFromModal
  });
  window.setTimeout(() => $("redPackMoney")?.focus(), 0);
}

async function loadRedPackTemplates() {
  state.redPackTemplatesLoading = true;
  try {
    const payload = await api("/ChatContent/GetRedPacks", {});
    state.redPackTemplates = getRecords(payload).map(normalizeRedPackTemplate);
    if (!state.redPackTemplates.length) {
      const data = getData(payload);
      if (data && typeof data === "object" && !Array.isArray(data)) {
        state.redPackTemplates = [normalizeRedPackTemplate(data)];
      }
    }
  } catch (error) {
    state.redPackTemplates = [];
    toast(`红包模板读取失败：${error.message}`, true);
  } finally {
    state.redPackTemplatesLoading = false;
  }
}

function normalizeRedPackTemplate(item, index = 0) {
  return {
    ...item,
    templateId: firstValue(item.templateId, item.id, item.redPackId, item.value, index),
    templateName: firstValue(item.templateName, item.name, item.title, item.label, `模板 ${index + 1}`),
    cardTitle: firstValue(item.cardTitle, item.title, item.name, ""),
    cardImg: firstValue(item.cardImg, item.img, item.imageUrl, item.icon, ""),
    cardDesc: firstValue(item.cardDesc, item.desc, item.description, item.remark, "")
  };
}

async function sendRedPackFromModal() {
  const templateIndex = $("redPackTemplate")?.value;
  const template = state.redPackTemplates[Number(templateIndex)];
  const money = Number($("redPackMoney")?.value);
  if (!template) {
    toast("请先选择红包模板。", true);
    return false;
  }
  if (!Number.isFinite(money) || money <= 0) {
    toast("请输入正确的红包金额。", true);
    return false;
  }

  try {
    await sendRedPack(template, money);
    toast("红包已提交到悠聊服务。");
    closeToolModal();
    await loadMessages(1, "replace", { forceBottom: true });
    return true;
  } catch (error) {
    toast(`发送红包失败：${error.message}`, true);
    return false;
  }
}

async function sendRedPack(template, money) {
  const contactId = assertActiveContact();
  return api("/ChatContent/SendRedPacks", {
    contactId,
    money,
    templateId: template.templateId,
    templateName: template.templateName,
    cardTitle: template.cardTitle,
    cardImg: template.cardImg,
    cardDesc: template.cardDesc
  });
}

function dataUrlToFile(dataUrl, fileName = "screenshot.png") {
  const parts = String(dataUrl || "").split(",");
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const bin = atob(parts[1] || "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], fileName, { type: mime });
}

async function captureScreenshot() {
  if (!ensureActiveContactForTool()) return;
  if (window.YouChatDesktop?.captureScreen) {
    try {
      const result = await window.YouChatDesktop.captureScreen();
      if (!result?.dataUrl) return;
      const file = dataUrlToFile(result.dataUrl, `screenshot-${Date.now()}.png`);
      insertInlineImagesAtCursor([file]);
      toast("区域截图已加入输入框，按发送即可发送。");
    } catch (error) {
      toast(`桌面截图失败：${error.message}`, true);
    }
    return;
  }
  if (!navigator.mediaDevices?.getDisplayMedia) {
    toast("当前局域网 HTTP 浏览器受安全策略限制无法直接截屏，可按 Win+Shift+S 截图后在输入框按 Ctrl+V 粘贴（或使用桌面端 Alt+A）。");
    return;
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const blob = await captureFrameFromStream(stream);
    const file = new File([blob], `screenshot-${Date.now()}.png`, { type: "image/png" });
    insertInlineImagesAtCursor([file]);
    toast("屏幕截图已加入输入框。");
  } catch (error) {
    toast(`截图捕获失败：${error.message}`, true);
  } finally {
    if (stream) stream.getTracks().forEach((track) => track.stop());
  }
}

function captureFrameFromStream(stream) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.srcObject = stream;
    video.onloadedmetadata = async () => {
      try {
        await video.play();
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const context = canvas.getContext("2d");
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("截图生成失败")), "image/png");
      } catch (error) {
        reject(error);
      }
    };
    video.onerror = () => reject(new Error("屏幕流读取失败"));
  });
}

function showSaveSkillModal(existingSkill = null, prefill = null) {
  const editing = existingSkill && typeof existingSkill === "object" && existingSkill.id ? existingSkill : null;
  const sourceText = editing
    ? null
    : (prefill && typeof prefill === "object"
        ? {
            prompt: String(prefill.prompt || "").trim(),
            reply: String(prefill.reply || "").trim()
          }
        : getComposerSkillSourceText());
  const draftImageCount = editing ? 0 : state.draftImages.length;
  const currentPlatform = editing
    ? (getSkillPlatformKeys(editing)[0] || "")
    : (window.YouChatKnowledge?.detectPlatformFromText?.(sourceText?.prompt || "") || "");
  const titleVal = editing
    ? String(editing.title || "")
    : `手动沉淀：${(extractLearningKeywords(sourceText?.prompt || "")[0] || "常用话术").slice(0, 18)}`;
  const keywordsVal = editing
    ? (editing.keywords || []).join(" ")
    : extractLearningKeywords(sourceText?.prompt || "").join(" ");
  const contentVal = editing
    ? String(getSkillText(editing) || editing.fallback || "")
    : String(sourceText?.reply || "");
  const autoChecked = Boolean(editing?.allowAutoReply);
  const platformOptions = [
    `<option value="">通用 / 不限平台</option>`,
    ...SKILL_PLATFORM_DEFS.map((p) => `<option value="${escapeAttr(p.key)}" ${p.key === currentPlatform ? "selected" : ""}>${escapeHtml(p.label)}</option>`)
  ].join("");
  openToolModal({
    type: "save-skill",
    editingSkillId: editing ? String(editing.id) : "",
    title: editing ? "编辑话术模板" : "沉淀到话术库",
    confirmText: editing ? "保存修改" : "保存话术",
    body: `
      <label class="modal-field">
        <span>话术标题</span>
        <input id="saveSkillTitle" value="${escapeAttr(titleVal)}" placeholder="例如：京东确认收货返现说明" />
      </label>
      <label class="modal-field">
        <span>所属平台</span>
        <select id="saveSkillPlatform">${platformOptions}</select>
      </label>
      <label class="modal-field">
        <span>触发关键词</span>
        <input id="saveSkillKeywords" value="${escapeAttr(keywordsVal)}" placeholder="多个关键词用空格分隔" />
      </label>
      <label class="modal-field">
        <span>回复内容</span>
        <textarea id="saveSkillContent" rows="6" placeholder="请输入要保存的话术正文">${escapeHtml(contentVal)}</textarea>
      </label>
      <label class="check-inline">
        <input id="saveSkillAutoReply" type="checkbox" ${autoChecked ? "checked" : ""} />
        <span>高置信匹配时允许自动回复</span>
      </label>
      <p class="modal-hint">保存后会同步写入话术库，后续 AI 副驾与话术匹配都会优先参考。${draftImageCount ? `当前草稿里的 ${draftImageCount} 张图片也会一并上传保存。` : ""}</p>
    `,
    onConfirm: saveSkillFromModal
  });
  window.setTimeout(() => $(editing ? "saveSkillContent" : "saveSkillKeywords")?.focus(), 0);
}

function getComposerSkillSourceText() {
  const latest = getLatestActionableInboundMessage();
  const prompt = String(latest?.content || "").trim();
  const suggestionText = state.aiSuggestion && !state.aiSuggestion.noReply ? getSuggestionTextForComposer(state.aiSuggestion) : "";
  return {
    prompt,
    reply: getReplyTextContent().trim() || suggestionText
  };
}

async function saveSkillFromModal() {
  const title = $("saveSkillTitle")?.value.trim() || "";
  const platformKey = $("saveSkillPlatform")?.value.trim() || "";
  const keywords = String($("saveSkillKeywords")?.value || "").split(/\s+/).map((item) => item.trim()).filter(Boolean);
  const content = $("saveSkillContent")?.value.trim();
  const allowAutoReply = Boolean($("saveSkillAutoReply")?.checked);
  if (!keywords.length) {
    toast("请输入触发关键词。", true);
    return false;
  }
  if (!content) {
    toast("请输入回复内容。", true);
    return false;
  }

  const editingId = String(state.activeModal?.editingSkillId || "");
  const existing = editingId ? state.replySkills.find((item) => String(item.id) === editingId) : null;

  try {
    const imageSteps = editingId ? (existing ? getSkillImageSteps(existing) : []) : await uploadDraftImagesForSkill();
    const skill = {
      ...(existing || {}),
      ...(editingId ? { id: editingId } : {}),
      title: title || `手动沉淀：${keywords[0].slice(0, 18)}`,
      platformKey,
      platformKeys: platformKey ? [platformKey] : [],
      source: existing?.source || "manual",
      enabled: existing ? existing.enabled !== false : true,
      allowAutoReply,
      noReply: Boolean(existing?.noReply),
      priority: existing?.priority ?? 60,
      keywords,
      samples: existing?.samples?.length ? existing.samples : keywords,
      replySteps: [
        { type: "text", content },
        ...imageSteps
      ],
      fallback: content
    };
    const response = await fetch("/local/reply-skills/learn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skill })
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    if (Array.isArray(payload.skills)) state.replySkills = payload.skills;
    else await loadReplySkills();
    closeToolModal();
    if (state.activeTool === "skill") renderToolContent();
    toast(editingId
      ? "话术模板已更新。"
      : imageSteps.length ? `已保存到话术库，并写入 ${imageSteps.length} 张图片。` : "已保存到话术库。");
    return true;
  } catch (error) {
    toast(`保存话术失败：${error.message}`, true);
    return false;
  }
}

function ensureActiveContactForTool() {
  if (getContactId(state.activeContact)) return true;
  toast("请先选择会话。", true);
  return false;
}

function getUserEditContext() {
  if (!ensureActiveContactForTool()) return null;
  const contact = state.activeContact;
  const info = mergeUserInfo(contact, getActiveContactInfo(contact) || {});
  const contactId = getContactId(contact);
  const userName = firstDisplayValue(info.userName, contact?.userName, contact?.wxid);
  if (!contactId) {
    toast("未识别到会话 ID，无法保存。", true);
    return null;
  }
  return { contact, info, contactId, userName };
}

async function refreshUserInfoAfterMutation(message) {
  await loadContactInfo();
  closeToolModal();
  toast(message || "用户信息已保存。");
}

function normalizeUserTypeOption(item = {}) {
  return {
    id: firstDisplayValue(item.idStr, item.id, item.userTypeKey, item.key, item.value),
    name: firstDisplayValue(item.name, item.typeName, item.label, item.title),
    groupId: firstDisplayValue(item.groupIdStr, item.groupId),
    raw: item
  };
}

async function showUserTypeModal() {
  const ctx = getUserEditContext();
  if (!ctx) return;
  const currentKey = getCurrentUserTypeKey(ctx.info);
  openToolModal({
    type: "user-type",
    title: "用户类型修改",
    confirmText: "确定",
    size: "user-edit",
    body: renderUserTypeModalBody({ loading: true, currentName: ctx.info.userTypeName || "", currentKey }),
    onConfirm: saveUserTypeFromModal
  });

  try {
    const payload = await api("/Contact/GetUserTypeList", {
      userGroupId: ctx.info.userTypeGroupId || ctx.info.groupId || 0
    });
    state.userTypeOptions = getRecords(payload).map(normalizeUserTypeOption).filter((item) => item.id && item.name);
    if (state.activeModal?.type === "user-type") {
      el.toolModalBody.innerHTML = renderUserTypeModalBody({
        options: state.userTypeOptions,
        currentName: ctx.info.userTypeName || "",
        currentKey
      });
      focusUserTypePicker();
    }
  } catch (error) {
    if (state.activeModal?.type === "user-type") {
      el.toolModalBody.innerHTML = renderUserTypeModalBody({
        error: error.message,
        currentName: ctx.info.userTypeName || "",
        currentKey
      });
    }
  }
}

function getCurrentUserTypeKey(info = {}) {
  return firstDisplayValue(info.userTypeKey, info.userTypeKeyStr, info.userTypeIdStr, info.userTypeId, "");
}

function renderUserTypeModalBody({ options = [], currentName = "", currentKey = "", loading = false, error = "" } = {}) {
  const currentText = currentName ? `<p class="modal-hint">当前类型：${escapeHtml(currentName)}</p>` : "";
  const hasCurrentKey = currentKey !== undefined && currentKey !== null && currentKey !== "";
  let matchedCurrentName = false;
  if (loading) {
    return `
      <div class="client-modal-loading">正在读取 /Contact/GetUserTypeList...</div>
      ${currentText}
    `;
  }
  if (error) {
    return `
      <div class="client-modal-error compact"><strong>会员类型读取失败</strong><p>${escapeHtml(error)}</p></div>
      ${currentText}
    `;
  }
  return `
    <div class="user-type-picker">
      <div class="user-edit-current">
        <span>当前类型</span>
        <strong>${escapeHtml(currentName || "-")}</strong>
      </div>
      <label class="modal-field user-edit-field">
        <span><i>*</i> 选择修改类型</span>
        <div class="user-type-search-wrap">
          <input id="userTypeSearch" type="search" autocomplete="off" placeholder="输入名称快速筛选" />
          ${uiIcon("search")}
        </div>
      </label>
      <div class="user-type-options" role="radiogroup" aria-label="会员类型">
        ${options.length ? options.map((item) => {
          const checkedByKey = hasCurrentKey && String(item.id) === String(currentKey);
          const checkedByName = !hasCurrentKey && !matchedCurrentName && item.name === currentName;
          const checked = checkedByKey || checkedByName;
          if (checkedByName) matchedCurrentName = true;
          return `
            <label class="user-type-option ${checked ? "is-selected" : ""}" data-user-type-option data-search-text="${escapeAttr(item.name)}">
              <input type="radio" name="userTypeKey" value="${escapeAttr(item.id)}" ${checked ? "checked" : ""}>
              <span>${escapeHtml(item.name)}</span>
            </label>
          `;
        }).join("") : '<p class="empty-state">当前接口没有返回可选会员类型。</p>'}
      </div>
    </div>
  `;
}

function focusUserTypePicker() {
  window.setTimeout(() => {
    const selected = el.toolModalBody.querySelector(".user-type-option input:checked")?.closest(".user-type-option");
    selected?.scrollIntoView({ block: "center" });
    $("userTypeSearch")?.focus();
  }, 0);
}

function filterUserTypePicker(keyword = "") {
  const text = String(keyword || "").trim().toLowerCase();
  el.toolModalBody.querySelectorAll("[data-user-type-option]").forEach((option) => {
    const haystack = String(option.dataset.searchText || option.textContent || "").toLowerCase();
    option.hidden = Boolean(text && !haystack.includes(text));
  });
}

async function saveUserTypeFromModal() {
  const ctx = getUserEditContext();
  const userTypeKey = el.toolModalBody.querySelector('input[name="userTypeKey"]:checked')?.value || "";
  if (!ctx) return false;
  if (!userTypeKey) {
    toast("请选择会员类型。", true);
    return false;
  }
  try {
    await api("/Contact/UpdateUserType", {
      contactId: ctx.contactId,
      userName: ctx.userName,
      userTypeKey
    });
    await refreshUserInfoAfterMutation("会员类型已修改。");
    return true;
  } catch (error) {
    toast(`会员类型修改失败：${error.message}`, true);
    return false;
  }
}

function showBalanceIntegralModal(focusTarget = "balance") {
  const ctx = getUserEditContext();
  if (!ctx) return;
  openToolModal({
    type: "balance-integral",
    title: "积分余额修改",
    confirmText: "确定",
    size: "user-edit",
    body: `
      <div class="amount-edit-current">
        <span class="amount-current-chip"><em>当前余额</em><strong>${escapeHtml(formatMoney(ctx.info.balance))}</strong></span>
        <span class="amount-current-chip"><em>当前积分</em><strong>${escapeHtml(ctx.info.integral ?? "-")}</strong></span>
      </div>
      <div class="amount-edit-grid">
        <label class="modal-field amount-edit-field">
          <span>余额</span>
          <div class="amount-edit-row">
            <select id="balanceOperator" aria-label="余额加减">
              <option value="+">+</option>
              <option value="-">-</option>
            </select>
            <input id="balanceAdjust" type="number" step="0.01" min="0" value="0.0" inputmode="decimal" />
          </div>
        </label>
        <label class="modal-field amount-edit-field">
          <span>积分</span>
          <div class="amount-edit-row">
            <select id="integralOperator" aria-label="积分加减">
              <option value="+">+</option>
              <option value="-">-</option>
            </select>
            <input id="integralAdjust" type="number" step="1" min="0" value="0" inputmode="numeric" />
          </div>
        </label>
        <label class="modal-field">
          <span><i>*</i> 理由</span>
          <textarea id="balanceIntegralReason" rows="4" placeholder="请输入修改原因，方便后续追溯"></textarea>
        </label>
      </div>
      <p class="modal-hint">这里提交的是调整值，不是覆盖当前总额。余额可填小数，积分按整数处理。</p>
    `,
    onConfirm: saveBalanceIntegralFromModal
  });
  window.setTimeout(() => $(focusTarget === "integral" ? "integralAdjust" : "balanceAdjust")?.focus(), 0);
}

function readSignedAdjustment(valueId, operatorId, integer = false) {
  const raw = String($(valueId)?.value || "").trim();
  if (!raw) return null;
  const number = Number(raw);
  if (!Number.isFinite(number) || number < 0) {
    throw new Error("请输入大于等于 0 的调整数值。");
  }
  if (number === 0) return null;
  const signed = ($(operatorId)?.value === "-" ? -1 : 1) * number;
  return integer ? Math.trunc(signed) : Number(signed.toFixed(2));
}

async function saveBalanceIntegralFromModal() {
  const ctx = getUserEditContext();
  if (!ctx) return false;
  let balance;
  let integral;
  try {
    balance = readSignedAdjustment("balanceAdjust", "balanceOperator", false);
    integral = readSignedAdjustment("integralAdjust", "integralOperator", true);
  } catch (error) {
    toast(error.message, true);
    return false;
  }
  const argument = $("balanceIntegralReason")?.value.trim() || "";
  if (balance === null && integral === null) {
    toast("请输入要调整的余额或积分。", true);
    return false;
  }
  if (!argument) {
    toast("请输入修改理由。", true);
    return false;
  }
  const request = {
    contactId: ctx.contactId,
    userName: ctx.userName,
    argument
  };
  if (balance !== null) request.balance = balance;
  if (integral !== null) request.integral = integral;

  try {
    await api("/Contact/UpdateIntegralAndBalance", request);
    await refreshUserInfoAfterMutation("积分余额已修改。");
    return true;
  } catch (error) {
    toast(`积分余额修改失败：${error.message}`, true);
    return false;
  }
}

function showUserRemarkModal() {
  const ctx = getUserEditContext();
  if (!ctx) return;
  openToolModal({
    type: "user-remark",
    title: "备注修改",
    confirmText: "保存",
    body: `
      <label class="modal-field">
        <span>备注</span>
        <input id="userRemarkInput" value="${escapeAttr(getContactRemark(ctx.contact, ctx.info))}" placeholder="请输入用户备注" />
      </label>
      <p class="modal-hint">保存后会调用 /Contact/UpdateContactInfo，并刷新右侧真实用户信息。</p>
    `,
    onConfirm: saveUserRemarkFromModal
  });
  window.setTimeout(() => $("userRemarkInput")?.focus(), 0);
}

async function saveUserRemarkFromModal() {
  const ctx = getUserEditContext();
  if (!ctx) return false;
  const remark = $("userRemarkInput")?.value.trim() || "";
  try {
    await api("/Contact/UpdateContactInfo", {
      contactId: ctx.contactId,
      userName: ctx.userName,
      remark,
      tags: getUserNormalTagList(ctx.info)
    });
    await refreshUserInfoAfterMutation("备注已保存。");
    return true;
  } catch (error) {
    toast(`备注保存失败：${error.message}`, true);
    return false;
  }
}

function renderTagEditor(tags = [], placeholder = "输入后按回车添加标签") {
  return `
    <div class="user-tag-editor" data-user-tag-editor>
      ${tags.map((tag) => `
        <span class="user-tag-chip" data-user-tag="${escapeAttr(tag)}">
          <span>${escapeHtml(tag)}</span>
          <button type="button" data-user-tag-remove="${escapeAttr(tag)}" title="删除标签" aria-label="删除${escapeAttr(tag)}">
            ${uiIcon("close")}
          </button>
        </span>
      `).join("")}
      <input data-user-tag-input placeholder="${escapeAttr(placeholder)}" />
    </div>
  `;
}

function readTagEditorValues() {
  const editor = el.toolModalBody.querySelector("[data-user-tag-editor]");
  if (!editor) return [];
  return [...editor.querySelectorAll("[data-user-tag]")]
    .map((node) => node.dataset.userTag || "")
    .filter(Boolean);
}

function addTagEditorValue(value) {
  const editor = el.toolModalBody.querySelector("[data-user-tag-editor]");
  const input = editor?.querySelector("[data-user-tag-input]");
  const tag = String(value || input?.value || "").trim();
  if (!editor || !input || !tag) return;
  const exists = readTagEditorValues().some((item) => item === tag);
  input.value = "";
  if (exists) return;
  const chip = document.createElement("span");
  chip.className = "user-tag-chip";
  chip.dataset.userTag = tag;
  chip.innerHTML = `
    <span>${escapeHtml(tag)}</span>
    <button type="button" data-user-tag-remove="${escapeAttr(tag)}" title="删除标签" aria-label="删除${escapeAttr(tag)}">
      ${uiIcon("close")}
    </button>
  `;
  editor.insertBefore(chip, input);
}

function showUserTagsModal() {
  const ctx = getUserEditContext();
  if (!ctx) return;
  openToolModal({
    type: "user-tags",
    title: "标签修改",
    confirmText: "保存",
    body: `
      <label class="modal-field">
        <span>标签</span>
        ${renderTagEditor(getUserNormalTagList(ctx.info))}
      </label>
      <p class="modal-hint">输入标签后按回车添加，可添加多个标签。</p>
    `,
    onConfirm: saveUserTagsFromModal
  });
  window.setTimeout(() => el.toolModalBody.querySelector("[data-user-tag-input]")?.focus(), 0);
}

async function saveUserTagsFromModal() {
  const ctx = getUserEditContext();
  if (!ctx) return false;
  try {
    await api("/Contact/UpdateContactInfo", {
      contactId: ctx.contactId,
      userName: ctx.userName,
      remark: getContactRemark(ctx.contact, ctx.info),
      tags: readTagEditorValues()
    });
    await refreshUserInfoAfterMutation("标签已保存。");
    return true;
  } catch (error) {
    toast(`标签保存失败：${error.message}`, true);
    return false;
  }
}

function normalizeMemberTagOption(item = {}) {
  return {
    id: firstDisplayValue(item.idStr, item.id, item.value, item.key),
    name: firstDisplayValue(item.name, item.tagName, item.label, item.title),
    type: firstDisplayValue(item.type, item.tagType, item.category, item.groupName),
    raw: item
  };
}

async function showMemberTagsModal() {
  const ctx = getUserEditContext();
  if (!ctx) return;
  openToolModal({
    type: "member-tags",
    title: "设置会员标签",
    confirmText: "确定",
    body: renderMemberTagsModalBody({ loading: true, selectedTags: getUserMemberTagList(ctx.info) }),
    onConfirm: saveMemberTagsFromModal
  });

  try {
    const robot = ctx.contact.robot || {};
    const payload = await api("/Contact/GetMemberTags", {
      userName: ctx.userName,
      RobotType: firstValue(robot.robotType, ctx.contact.robotType, ctx.info.robotType, 0),
      RobotUniqueId: firstValue(robot.robotUniqueIdStr, robot.robotUniqueId, ctx.contact.robotUniqueIdStr, ctx.contact.robotUniqueId, 0)
    });
    state.memberTagOptions = getRecords(payload).map(normalizeMemberTagOption).filter((item) => item.id && item.name);
    if (state.activeModal?.type === "member-tags") {
      el.toolModalBody.innerHTML = renderMemberTagsModalBody({
        options: state.memberTagOptions,
        selectedTags: getUserMemberTagList(ctx.info)
      });
    }
  } catch (error) {
    if (state.activeModal?.type === "member-tags") {
      el.toolModalBody.innerHTML = renderMemberTagsModalBody({
        error: error.message,
        selectedTags: getUserMemberTagList(ctx.info)
      });
    }
  }
}

function renderMemberTagsModalBody({ options = [], selectedTags = [], loading = false, error = "" } = {}) {
  const selected = new Set(selectedTags.map(String));
  if (loading) return '<div class="client-modal-loading">正在读取 /Contact/GetMemberTags...</div>';
  if (error) return `<div class="client-modal-error compact"><strong>会员标签读取失败</strong><p>${escapeHtml(error)}</p></div>`;
  const groups = new Map();
  options.forEach((item) => {
    const key = item.type || "普通标签";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  return `
    <div class="member-tag-editor">
      ${options.length ? [...groups.entries()].map(([group, items]) => `
        <section class="member-tag-group">
          <strong>${escapeHtml(getMemberTagGroupLabel(group))}</strong>
          <div class="member-tag-options">
            ${items.map((item) => {
              const checked = selected.has(String(item.id)) || selected.has(String(item.name));
              return `
                <label class="member-tag-option">
                  <input type="checkbox" data-member-tag-option="${escapeAttr(item.id)}" ${checked ? "checked" : ""}>
                  <span>${escapeHtml(item.name)}</span>
                </label>
              `;
            }).join("")}
          </div>
        </section>
      `).join("") : '<p class="empty-state">当前接口没有返回可选会员标签。</p>'}
      <label class="member-tag-sync">
        <input id="memberTagSync" type="checkbox">
        <span>将用户互通的所有端同步设置本次修改的会员标签</span>
      </label>
    </div>
  `;
}

function getMemberTagGroupLabel(value) {
  const map = {
    1: "下单奖励(营销)",
    2: "邀请额外奖励(营销)",
    3: "普通标签(无营销)",
    4: "提现审核",
    5: "订单冻结"
  };
  return map[value] || String(value || "普通标签");
}

function getSelectedMemberTagOptions() {
  const checked = [...el.toolModalBody.querySelectorAll("[data-member-tag-option]:checked")]
    .map((node) => String(node.dataset.memberTagOption || ""));
  const selected = new Set(checked);
  return state.memberTagOptions.filter((item) => selected.has(String(item.id)));
}

async function saveMemberTagsFromModal() {
  const ctx = getUserEditContext();
  if (!ctx) return false;
  const selected = getSelectedMemberTagOptions();
  const syncUserFlag = $("memberTagSync")?.checked ? 1 : 0;
  const sysTagList = JSON.stringify(selected.map((item) => ({
    id: item.id,
    name: item.name,
    type: item.type
  })));
  try {
    await api("/Contact/UpdateUserMemberTags", {
      contactId: ctx.contactId,
      syncUserFlag,
      sysTagList,
      tags: selected.map((item) => item.name)
    });
    await refreshUserInfoAfterMutation("会员标签已保存。");
    return true;
  } catch (error) {
    toast(`会员标签保存失败：${error.message}`, true);
    return false;
  }
}

function openToolModal(config) {
  state.activeModal = config;
  el.toolModalTitle.textContent = config.title || "";
  el.toolModalBody.innerHTML = config.body || "";
  el.toolModalConfirm.textContent = config.confirmText || "确定";
  el.toolModalConfirm.disabled = Boolean(config.confirmDisabled);
  el.toolModalCancel.classList.toggle("is-hidden", config.hideCancel === true);
  el.toolModalConfirm.classList.toggle("is-hidden", config.hideConfirm === true);
  el.toolModalPanel.classList.remove("tool-modal-wide", "tool-modal-large", "tool-modal-xl", "tool-modal-settings", "tool-modal-user-edit");
  if (config.size === "wide") el.toolModalPanel.classList.add("tool-modal-wide");
  if (config.size === "large") el.toolModalPanel.classList.add("tool-modal-large");
  if (config.size === "xl") el.toolModalPanel.classList.add("tool-modal-xl");
  if (config.size === "settings") el.toolModalPanel.classList.add("tool-modal-settings");
  if (config.size === "user-edit") el.toolModalPanel.classList.add("tool-modal-user-edit");
  el.toolModalOverlay.classList.remove("is-hidden");
}

function closeToolModal() {
  state.activeModal = null;
  el.toolModalOverlay.classList.add("is-hidden");
  el.toolModalBody.innerHTML = "";
  el.toolModalConfirm.disabled = false;
  el.toolModalConfirm.textContent = "确定";
  el.toolModalCancel.classList.remove("is-hidden");
  el.toolModalConfirm.classList.remove("is-hidden");
}

async function confirmToolModal() {
  const modal = state.activeModal;
  if (!modal?.onConfirm) return closeToolModal();
  el.toolModalConfirm.disabled = true;
  try {
    await modal.onConfirm();
  } finally {
    if (state.activeModal?.type === "database") updateDatabaseDeleteConfirmState();
    else el.toolModalConfirm.disabled = false;
  }
}

function renderActiveModalBody() {
  const modal = state.activeModal;
  if (!modal) return;
  if (modal.type === "global-search") {
    el.toolModalBody.innerHTML = renderGlobalSearchModal();
  } else if (modal.type === "client-stats") {
    el.toolModalBody.innerHTML = renderClientStatsModal();
  } else if (modal.type === "client-notice") {
    el.toolModalBody.innerHTML = renderClientNoticeModal();
  } else if (modal.type === "client-options") {
    el.toolModalBody.innerHTML = renderClientOptionsModal();
  } else if (modal.type === "database") {
    el.toolModalBody.innerHTML = renderDatabaseModal();
    el.toolModalConfirm?.classList.toggle("is-hidden", state.databaseModalTab !== "delete");
  } else if (modal.type === "session-devices") {
    el.toolModalBody.innerHTML = renderSessionDevicesModal();
  }
}

function handleToolModalBodyClick(event) {
  if (handlePreviewClickTarget(event)) return;

  const dbTabBtn = event.target.closest("[data-db-tab]");
  if (dbTabBtn && state.activeModal?.type === "database") {
    state.databaseModalTab = dbTabBtn.dataset.dbTab === "delete" ? "delete" : "repair";
    renderActiveModalBody();
    updateDatabaseDeleteConfirmState();
    return;
  }

  const testSoundBtn = event.target.closest('[data-action="preview-msg-sound"]');
  if (testSoundBtn) {
    window.YouChatDesktopBridge?.playMessageSound({
      isRedPoint: true,
      redSoundEnabled: true,
      plainSoundEnabled: true
    });
    return;
  }

  const tagRemove = event.target.closest("[data-user-tag-remove]");
  if (tagRemove) {
    tagRemove.closest("[data-user-tag]")?.remove();
    return;
  }

  const userTypeOption = event.target.closest("[data-user-type-option]");
  if (userTypeOption) {
    el.toolModalBody.querySelectorAll("[data-user-type-option]").forEach((node) => {
      node.classList.toggle("is-selected", node === userTypeOption);
    });
    return;
  }

  const target = event.target.closest("[data-client-modal-action]");
  if (!target) return;

  const action = target.dataset.clientModalAction;
  if (action === "global-search") {
    runGlobalSearch(1);
  } else if (action === "global-reset") {
    resetGlobalSearchFilters();
  } else if (action === "global-open-contact") {
    const contactId = target.dataset.contactId || "";
    const userName = target.dataset.userName || "";
    if (contactId) {
      closeToolModal();
      ensureAndSelectContactById(contactId, { nickName: userName, userName }).catch((error) => {
        toast(`打开会话失败：${error.message}`, true);
      });
    }
  } else if (action === "global-prev") {
    runGlobalSearch(Math.max(1, state.globalSearch.page - 1));
  } else if (action === "global-next") {
    if (hasNextGlobalSearchPage()) runGlobalSearch(state.globalSearch.page + 1);
  } else if (action === "stats-refresh") {
    refreshClientStats();
  } else if (action === "notice-search") {
    loadClientNotices(1);
  } else if (action === "notice-prev") {
    loadClientNotices(Math.max(1, state.clientNotice.page - 1));
  } else if (action === "notice-next") {
    if (hasNextNoticePage()) loadClientNotices(state.clientNotice.page + 1);
  } else if (action === "notice-consume") {
    consumeClientNotice(target.dataset.noticeId || "");
  } else if (action === "notice-consume-all") {
    consumeAllClientNotices();
  } else if (action === "database-health") {
    loadDatabaseRepairStatus({ silent: false });
  } else if (action === "database-repair") {
    repairDatabaseFromModal();
  } else if (action === "clear-operator-token") {
    clearOperatorBridgeTokenFromModal();
  } else if (action === "alimama-check-all") {
    triggerAlimamaModalAction({ action: "check_all" });
  } else if (action === "alimama-check-docker") {
    triggerAlimamaModalAction({ action: "check_docker" });
  } else if (action === "alimama-sync-win") {
    triggerAlimamaModalAction({ action: "sync_from_win" });
  } else if (action === "alimama-check-one") {
    triggerAlimamaModalAction({ action: "check", accountId: target.dataset.accountId || "" });
  } else if (action === "alimama-open-login") {
    triggerAlimamaModalAction({ action: "open_login", accountId: target.dataset.accountId || "" });
  } else if (action === "alimama-open-console") {
    window.open("/alimama-helper.html", "_blank", "noopener");
  } else if (action === "alimama-cert-copy") {
    copyWorkbenchAlimamaCertResult(state.lastAlimamaCertResult);
  } else if (action === "alimama-cert-download") {
    downloadWorkbenchAlimamaCertResult(state.lastAlimamaCertResult);
  } else if (action === "alimama-guard-sample") {
    triggerTaobaoBindGuardAction("/local/alimama/guard/sample-prefixes", "已完成近期淘宝/抖音单号前缀采样");
  } else if (action === "alimama-guard-scan") {
    triggerTaobaoBindGuardAction("/local/alimama/guard/scan", "已完成近期会话绑定失败信号巡检");
  } else if (action === "alimama-guard-clear-cooldown") {
    triggerTaobaoBindGuardAction("/local/alimama/guard/clear-cooldown", "已清空 1 小时防刷屏冷却，可立即重测");
  } else if (action === "alimama-guard-retry") {
    triggerTaobaoBindGuardRetry({
      contactId: target.dataset.contactId || "",
      contactName: target.dataset.contactName || "",
      orderNo: target.dataset.orderNo || "",
      imageOnly: target.dataset.imageOnly === "1"
    });
  } else if (action === "alimama-fill-helper-url") {
    event?.preventDefault?.();
    const input = $("alimamaLocalHelperUrlInput");
    if (input) {
      input.value = target.dataset.url || "";
      state.alimamaModalDirty = true;
      input.focus();
      if (typeof input.select === "function") input.select();
      toast("已填入查单接口地址，点击右下角“保存桥接设置”生效。");
    }
  } else if (action === "alimama-gen-bridge-key") {
    event?.preventDefault?.();
    const input = $("alimamaBridgeKeyInput");
    if (input) {
      const randomHex = Array.from({ length: 20 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
      const nextKey = `yc_${randomHex}`;
      input.type = "text";
      input.value = nextKey;
      state.alimamaModalDirty = true;
      input.focus();
      if (typeof input.select === "function") input.select();
      copyToClipboard(nextKey, "已生成随机桥接密钥并复制，请同步粘贴到 Win 助手并保存。");
    }
  } else if (action === "alimama-copy-bridge-key") {
    event?.preventDefault?.();
    const val = $("alimamaBridgeKeyInput")?.value?.trim() || "";
    if (!val) {
      toast("当前密钥输入框为空，可先输入或点击“生成随机密钥”。", true);
    } else {
      copyToClipboard(val, "已复制当前填写的桥接密钥。");
    }
  } else if (action === "alimama-set-reply-mode") {
    event?.preventDefault?.();
    const mode = target.dataset.mode || "text";
    applyAlimamaReplyModeUI(mode);
    state.alimamaModalDirty = true;
  } else if (action === "alimama-insert-template-token") {
    event?.preventDefault?.();
    const textarea = $("guardReplyTemplateInput");
    const token = target.dataset.token || "";
    if (textarea && token) {
      const start = Number.isFinite(textarea.selectionStart) ? textarea.selectionStart : textarea.value.length;
      const end = Number.isFinite(textarea.selectionEnd) ? textarea.selectionEnd : start;
      const prev = textarea.value || "";
      textarea.value = `${prev.slice(0, start)}${token}${prev.slice(end)}`;
      const nextPos = start + token.length;
      textarea.focus();
      if (typeof textarea.setSelectionRange === "function") {
        textarea.setSelectionRange(nextPos, nextPos);
      }
      state.alimamaModalDirty = true;
      const previewEl = $("guardTemplatePreview");
      if (previewEl && !previewEl.hidden) {
        previewEl.textContent = previewGuardReplyTemplateText(textarea.value);
      }
    }
  } else if (action === "alimama-preview-template") {
    event?.preventDefault?.();
    const textarea = $("guardReplyTemplateInput");
    const previewEl = $("guardTemplatePreview");
    if (textarea && previewEl) {
      previewEl.textContent = previewGuardReplyTemplateText(textarea.value);
      previewEl.hidden = false;
    }
  } else if (action === "alimama-reset-template") {
    event?.preventDefault?.();
    const textarea = $("guardReplyTemplateInput");
    if (textarea) {
      textarea.value = state.taobaoBindGuardStatus?.defaultReplyTemplate || DEFAULT_GUARD_REPLY_TEMPLATE;
      state.alimamaModalDirty = true;
      const previewEl = $("guardTemplatePreview");
      if (previewEl) {
        previewEl.textContent = previewGuardReplyTemplateText(textarea.value);
        previewEl.hidden = false;
      }
      toast("已恢复默认回复模板，点击保存生效。");
    }
  }
}

function handleToolModalBodyInput(event) {
  if (state.activeModal?.type === "user-type" && event.target.matches("#userTypeSearch")) {
    filterUserTypePicker(event.target.value);
  } else if (state.activeModal?.type === "database" && event.target.matches("#databaseDeleteStart, #databaseDeleteEnd, #databaseDeleteConfirm")) {
    updateDatabaseDeleteConfirmState();
  } else if (state.activeModal?.type === "alimama-bridge") {
    state.alimamaModalDirty = true;
  }
}

function handleToolModalBodyChange(event) {
  if (state.activeModal?.type === "client-notice" && event.target.matches("#clientNoticeUnreadOnly")) {
    state.clientNotice.unreadOnly = Boolean(event.target.checked);
    renderActiveModalBody();
  } else if (state.activeModal?.type === "client-notice" && event.target.matches("#clientNoticeWarnType")) {
    syncClientNoticeFields();
    loadClientNoticeEvents();
  } else if (state.activeModal?.type === "database" && event.target.matches("#databaseDeleteStart, #databaseDeleteEnd, #databaseDeleteConfirm")) {
    updateDatabaseDeleteConfirmState();
  } else if (state.activeModal?.type === "alimama-bridge") {
    state.alimamaModalDirty = true;
  }
}

function handleToolModalBodyKeydown(event) {
  if (event.key !== "Enter" || event.target.matches("textarea")) return;
  if (event.target.matches("[data-user-tag-input]")) {
    event.preventDefault();
    addTagEditorValue(event.target.value);
  } else if (state.activeModal?.type === "global-search") {
    event.preventDefault();
    runGlobalSearch(1);
  } else if (state.activeModal?.type === "client-stats") {
    event.preventDefault();
    refreshClientStats();
  } else if (state.activeModal?.type === "client-notice") {
    event.preventDefault();
    loadClientNotices(1);
  } else if (["user-type", "balance-integral", "user-remark", "user-tags", "member-tags"].includes(state.activeModal?.type)) {
    event.preventDefault();
    confirmToolModal();
  }
}

async function sendSuggestionSteps(suggestion) {
  return withSendingLock(async () => {
    const contact = state.activeContact;
    const steps = getSuggestionStepsForSend(suggestion).filter((step) => step.content || step.url);
    if (!steps.length) {
      toast("推荐内容为空。", true);
      return;
    }

    try {
      for (const step of steps) {
        if (step.type === "image") {
          setSendingStage("正在提交图片消息...");
          await sendChatContent({ content: absolutizeLocalUrl(step.url || step.content), contentType: 1, contact });
        } else {
          setSendingStage("正在提交文字消息...");
          await sendChatContent({ content: step.content, contentType: 0, contact });
        }
        await delay(250);
      }
      state.lastSuggestionUsed = true;
      rememberAppliedSuggestionContext(suggestion, { steps });
      await learnFromSentSuggestion(suggestion, steps);
      touchActiveContact(getSuggestionTextForComposer(suggestion).slice(0, 80) || "[suggestion]");
      await loadMessages(1, "replace", { forceBottom: true });
      toast(steps.some((step) => step.type === "image") ? "图片已提交，悠聊尚未提供送达回执。" : "技能推荐已提交。");
    } catch (error) {
      toast(`推荐发送失败：${error.message}`, true);
    }
  });
}

function getSuggestionStepsForSend(suggestion) {
  return getSuggestionSteps(suggestion).map((step) => ({ ...step }));
}

function rewriteSkillSendText(text) {
  return String(text || "").trim();
}

function pickSkillVariant(list, seed = "") {
  const values = Array.isArray(list) ? list.filter(Boolean) : [];
  if (!values.length) return "";
  const hash = Array.from(String(seed)).reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 1), 0);
  return values[Math.abs(hash) % values.length];
}

function applySkillToneVariant(text, seed = "") {
  let next = String(text || "").trim();
  if (!next) return "";
  const prefix = pickSkillVariant(["", "亲，", "你好，", "这边看了下，", "先和您说一下，"], `${seed}:prefix`);
  const suffix = pickSkillVariant(["", "，您先看下哈。", "，您按这个处理就行。", "，麻烦您先这样操作。", "，有问题我再继续帮您看。"], `${seed}:suffix`);
  if (prefix && !/^(亲，|你好，|这边看了下，|先和您说一下，)/.test(next)) next = `${prefix}${next}`;
  if (suffix && !/[。！？]$/.test(next)) next = `${next}${suffix}`;
  return next;
}

async function learnFromSentSuggestion(suggestion, steps = []) {
  if (!state.skillAutoLearn || !suggestion) return;
  const latest = getLatestActionableInboundMessage();
  if (!latest || latest.isSystemNotice || latest.direction !== "incoming") return;
  const prompt = String(latest.content || "").trim();
  if (prompt.length < 2) return;
  const reply = steps
    .filter((step) => step.type !== "image")
    .map((step) => String(step.content || "").trim())
    .filter(Boolean)
    .join("\n\n");
  const images = steps
    .filter((step) => step.type === "image")
    .map((step) => normalizeImageUrl(step.url || step.content || ""))
    .filter(Boolean);
  if (!reply && !images.length) return;
  const matchedSkill = suggestion.skillId ? getSkillById(suggestion.skillId) : null;
  const promptPlatformKey = detectPlatformOrderNo(prompt).platformKey || detectOrderPlatformFromState() || "";
  const platformKey = promptPlatformKey || suggestion.platformKey || "";
  const intentKey = suggestion.intentKey || detectSkillIntentKey(prompt) || "";
  if (matchedSkill && !matchedSkill.noReply) {
    await learnMatchedSkillOverride(matchedSkill, {
      prompt,
      reply,
      images,
      steps,
      latest,
      platformKey,
      intentKey
    });
    return;
  }
  await learnFromManualReply(reply, images, {
    matchedSkill: suggestion.skillId ? { skillId: suggestion.skillId, platformKey, intentKey } : null
  });
}

function absolutizeLocalUrl(url) {
  const text = String(url || "");
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return text;
  return new URL(text, window.location.origin).toString();
}

function delay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function generateAi() {
  await generateAiWithRelay();
}

async function generateAiWithRelay() {
  await requestAiRelaySuggestions({ silent: false, source: "manual" });
}

function getLearnedSkillPromptContext() {
  const currentMatch = buildSkillSuggestion();
  const ranked = [...state.replySkills]
    .filter((skill) => skill.enabled !== false && !skill.noReply)
    .sort((a, b) => buildSkillGroupScore(b, currentMatch) - buildSkillGroupScore(a, currentMatch))
    .slice(0, 6);
  if (!ranked.length) return "";
  return ranked.map((skill) => {
    const overrides = Array.isArray(skill.manualOverrides) ? skill.manualOverrides.slice(0, 2) : [];
    const learnedText = overrides
      .map((item) => String(item.reply || "").trim())
      .filter(Boolean)
      .join(" / ");
    return `- ${skill.title}: ${learnedText || getSkillText(skill).slice(0, 160)}`;
  }).join("\n");
}

function getMatchedKnowledgeForCopilot() {
  const latest = getLatestSkillTriggerMessage();
  if (!latest || !window.YouChatKnowledge?.matchKnowledgeEntries) return [];
  const contextText = getSkillMatchText(latest);
  const meta = collectSkillContextMeta(latest, contextText);
  return window.YouChatKnowledge.matchKnowledgeEntries(state.replySkills, {
    messageText: String(latest?.content || contextText || ""),
    historyText: contextText,
    platformKey: meta.platformKey || window.YouChatKnowledge.detectPlatformFromText(contextText) || "",
    intentKey: meta.intentKey || window.YouChatKnowledge.detectIntentFromText(contextText) || "",
    isSystemNotice: Boolean(latest?.isSystemNotice || latest?.direction === "system")
  }, { limit: 3, minConfidence: 0.48 });
}

async function requestAiRelaySuggestions(options = {}) {
  const silent = Boolean(options.silent);
  if (!state.aiEnabled) {
    if (!silent) toast("AI 副驾已关闭，请在右上角 AI 设置中启用。", true);
    return;
  }

  if (!hasUsableAiKey()) {
    if (!silent) {
      showAiSettings();
      toast("请先配置 AI 服务或填写 API 密钥。", true);
    }
    return;
  }
  if (options.expectedKey && !isCurrentAutoSuggestionKey(options.expectedKey)) return;

  const matchedKnowledge = getMatchedKnowledgeForCopilot();
  const copilot = window.YouChatAICopilot;
  const focusText = String(options.focusText || "").trim();
  const baseRichContext = copilot
    ? copilot.buildRichContext({
        contact: state.activeContact || {},
        contactInfo: getActiveContactInfo(state.activeContact) || {},
        messages: state.messages,
        orders: state.orders,
        accountDetails: state.accountDetails,
        withdrawSignal: getWithdrawRiskSignalText(state.withdrawRisk.signal),
        matchedKnowledge,
        learnedPatterns: getLearnedSkillPromptContext(),
        faqs: state.faqs,
        knowledgeApi: window.YouChatKnowledge
      })
    : buildAiConversationContext();
  const richContext = focusText
    ? [baseRichContext, `【本次重点针对的客户消息】\n${focusText}`].filter(Boolean).join("\n\n")
    : baseRichContext;

  if (!richContext) {
    if (!silent) toast("当前没有可用于生成推荐的聊天上下文。", true);
    return;
  }

  const skillSuggestion = buildSkillSuggestion();
  const tone = options.toneIndex !== undefined ? getSuggestionTone(options.toneIndex) : null;
  const systemPrompt = copilot
    ? copilot.buildSystemPrompt(tone, { onlineServiceUrl: ONLINE_SERVICE_URL })
    : "你是客服副驾，请生成 2 到 3 条中文回复候选，返回 JSON。";

  state.aiGenerating = true;
  updateAiButtonState();

  try {
    const payload = {
      ...getAiRelayBasePayload(tone ? Math.min(0.95, Number(state.aiTemperature || 0.35) + 0.15) : state.aiTemperature),
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: richContext }
      ]
    };

    const started = Date.now();
    const response = await fetchWithTimeout("/ai/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, 45000, "AI 副驾");
    const fallbackModel = response.headers.get("X-YouChat-AI-Fallback-Model") || "";
    const text = await response.text();
    const parsed = parsePayload(text);

    log("AI relay chat/completions", {
      status: response.status,
      ms: Date.now() - started,
      baseUrl: state.aiBaseUrl,
      model: state.aiModel,
      fallbackModel,
      response: summarize(maskAiPayload(parsed))
    });

    if (!response.ok) {
      throw new Error(formatAiErrorMessage(parsed, response.status));
    }
    if (options.expectedKey && !isCurrentAutoSuggestionKey(options.expectedKey)) return;

    const result = copilot
      ? copilot.parseCopilotResponse(parsed, matchedKnowledge)
      : { intent: "", needReply: true, options: extractAiReplies(parsed).map((r) => ({ type: "ai", title: "AI 建议", content: r, steps: [{ type: "text", content: r }] })) };

    if (result.needReply !== false && !result.options.some((opt) => opt.type === "ai")) {
      const legacyReplies = extractAiReplies(parsed).map((r, idx) => ({
        type: "ai",
        style: idx === 0 ? "直达" : idx === 1 ? "安抚" : "引导",
        title: `AI 建议 ${idx + 1}`,
        content: r,
        steps: [{ type: "text", content: r }]
      }));
      if (legacyReplies.length) {
        const skillOptions = result.options.filter((opt) => opt.type !== "ai");
        result.options = [...legacyReplies, ...skillOptions].slice(0, 4);
      }
    }

    state.aiIntentLabel = result.intent || "";

    if (!result.needReply && !result.options.length) {
      appendAiSuggestions([{
        type: "skill",
        noReply: true,
        title: "AI 判断无需回复",
        reason: "系统状态或已完结对话，建议不主动打扰客户"
      }], { silent: true });
      return;
    }

    if (!result.options.length) {
      if (skillSuggestion && !skillSuggestion.noReply) {
        appendAiSuggestions([skillSuggestion], { silent });
        return;
      }
      throw new Error("AI 接口未返回推荐话术");
    }

    appendAiSuggestions(result.options, { silent });
  } catch (error) {
    const errMsg = formatAiErrorMessage(error) || String(error?.message || "请求失败");
    if (skillSuggestion && (!options.expectedKey || isCurrentAutoSuggestionKey(options.expectedKey))) {
      appendAiSuggestions([skillSuggestion], { silent: true });
    }
    if (silent) {
      log("auto ai suggestion failed", { error: errMsg, source: options.source || "" });
    } else {
      toast(`AI 副驾生成失败：${errMsg}`, true);
    }
  } finally {
    state.aiGenerating = false;
    updateAiButtonState();
  }
}

function getSuggestionTone(index = state.aiSuggestionToneIndex) {
  const tones = [
    {
      name: "自然安抚",
      instruction: "语气自然亲切，先安抚再给出下一步，适合客户着急时直接发送。"
    },
    {
      name: "简短直接",
      instruction: "语气简短明确，少客套，直接说明处理方式和需要客户配合的动作。"
    },
    {
      name: "耐心解释",
      instruction: "语气更耐心，把原因讲清楚，但不要变长篇，适合客户反复追问时使用。"
    },
    {
      name: "轻柔口语",
      instruction: "语气更口语、更像人工客服，保持礼貌，不要夸张热情。"
    }
  ];
  return tones[Math.abs(Number(index) || 0) % tones.length];
}

async function requestAiChatReplies({ systemLines, userContent, temperature, signal } = {}) {
  if (!state.aiEnabled) throw new Error("AI 推荐已关闭，请在右上角 AI 设置中启用。");
  if (!hasUsableAiKey()) throw new Error("请先填写 AI API 密钥。");
  const response = await fetchWithTimeout("/ai/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...getAiRelayBasePayload(temperature ?? state.aiTemperature),
      messages: [
        {
          role: "system",
          content: [
            ...(systemLines || []),
            "优先返回 JSON 数组字符串，例如 [\"候选1\",\"候选2\",\"候选3\"]；如果不能返回 JSON，就用 1. 2. 3. 分行输出。"
          ].join("\n")
        },
        {
          role: "user",
          content: userContent || ""
        }
      ]
    }),
    signal
  }, 45000, "AI 生成");
  const text = await response.text();
  const parsed = parsePayload(text);
  if (!response.ok) throw new Error(formatAiErrorMessage(parsed, response.status));
  return extractAiReplies(parsed);
}

async function refreshAiSuggestion() {
  const toneIndex = ++state.aiSuggestionToneIndex;
  const tone = getSuggestionTone(toneIndex);
  await requestAiRelaySuggestions({ silent: false, source: "refresh", toneIndex });
  if (state.aiSuggestions?.length) {
    toast(`已切换「${tone.name}」风格重新生成。`);
  }
}

function scheduleAutoAiSuggestion(options = {}) {
  if (state.aiAutoSuggestTimer) window.clearTimeout(state.aiAutoSuggestTimer);
  if (!state.aiEnabled || !hasUsableAiKey() || !getContactId(state.activeContact)) return;
  const latest = getLatestAutoSuggestionMessage();
  if (!latest) return;
  const key = buildAutoSuggestionKey(latest);
  if (!key || key === state.lastAutoAiSuggestionKey || key === state.aiAutoSuggestInFlightKey) return;
  state.aiAutoSuggestTimer = window.setTimeout(() => {
    generateAutoAiSuggestion(key, options).catch((error) => {
      log("auto ai suggestion failed", { error: error.message, source: options.source || "" });
    });
  }, options.delay ?? 650);
}

async function generateAutoAiSuggestion(expectedKey, options = {}) {
  const latest = getLatestAutoSuggestionMessage();
  const key = buildAutoSuggestionKey(latest);
  if (!key || key !== expectedKey) return;
  if (key === state.lastAutoAiSuggestionKey || key === state.aiAutoSuggestInFlightKey) return;
  if (state.aiGenerating) return;

  state.aiAutoSuggestInFlightKey = key;
  try {
    const skillSuggestion = await maybeBuildSkillSuggestion({ autoReply: true, expectedKey: key });
    if (!isCurrentAutoSuggestionKey(key)) return;
    if (!skillSuggestion || (!skillSuggestion.noReply && Number(skillSuggestion.confidence || 0) < 0.72)) {
      await requestAiRelaySuggestions({ silent: true, source: options.source || "auto", expectedKey: key });
    }
    state.lastAutoAiSuggestionKey = key;
  } finally {
    if (state.aiAutoSuggestInFlightKey === key) state.aiAutoSuggestInFlightKey = "";
  }
}

function getLatestAutoSuggestionMessage() {
  return getLatestUnansweredInboundMessage();
}

function buildAutoSuggestionKey(message) {
  if (!message) return "";
  const contactId = getContactId(state.activeContact);
  if (!contactId) return "";
  const index = state.messages.indexOf(message);
  return [
    contactId,
    getMessageKey(message, index < 0 ? 0 : index),
    normalizeForMatch(message.content || "").slice(0, 120)
  ].join("::");
}

function isCurrentAutoSuggestionKey(expectedKey) {
  if (!expectedKey) return true;
  return buildAutoSuggestionKey(getLatestAutoSuggestionMessage()) === expectedKey;
}

function buildAiConversationContext() {
  const contact = state.activeContact || {};
  const info = getActiveContactInfo(contact) || {};
  const userId = getContactUserId(contact, info) || "";
  const remark = getContactRemark(contact, info) || "";
  const rows = state.messages
    .filter((item) => item && item.direction !== "ai" && item.direction !== "system" && !item.isSystemNotice && item.content)
    .slice(-12)
    .map((item) => {
      const role = item.direction === "outgoing" ? "客服" : "客户";
      const sender = item.sender ? `/${item.sender}` : "";
      return `${role}${sender}: ${String(item.content).trim()}`;
    })
    .filter(Boolean);

  if (!rows.length) return "";
  const withdrawInsightText = getWithdrawRiskSignalText(state.withdrawRisk.signal);

  return [
    withdrawInsightText ? `AI感知提示：${withdrawInsightText}` : "",
    `当前客户昵称：${contact.userNick || "-"}`,
    `客户微信ID：${contact.userName || "-"}`,
    `客户用户ID：${userId || "-"}`,
    `客户备注：${remark || "-"}`,
    "",
    "最近聊天记录：",
    rows.join("\n"),
    "",
    "可参考的话术：",
    getSkillPromptContext(),
    "",
    "可参考的快捷回复：",
    getFaqPromptContext(),
    "",
    "请给客服一条推荐回复。"
  ].join("\n");
}

function getSkillPromptContext() {
  const skills = state.replySkills.filter((skill) => skill.enabled !== false && !skill.noReply).slice(0, 8);
  if (!skills.length) return "暂无";
  return skills.map((skill) => {
    const keywords = (skill.keywords || []).slice(0, 8).join("、");
    const reply = getSkillText(skill).slice(0, 220);
    return `- ${skill.title}｜关键词：${keywords}｜话术：${reply}`;
  }).join("\n");
}

function getFaqPromptContext() {
  if (!state.faqs.length) return "暂无";
  return state.faqs.slice(0, 8).map((faq) => `- ${faq.title}：${faq.content}`.slice(0, 240)).join("\n");
}

function buildRecentConversationBrief(limit = 8) {
  return state.messages
    .filter((item) => item && item.direction !== "system" && !item.isSystemNotice && item.content)
    .slice(-limit)
    .map((item) => `${item.direction === "outgoing" ? "客服" : "客户"}：${item.content}`)
    .join("\n");
}

function triggerDraftAiOptimize() {
  if (state.aiOptimizeTimer) window.clearTimeout(state.aiOptimizeTimer);
  const draftText = getReplyTextContent().trim() || "";
  if (!draftText || draftText.length < 4 || !state.aiEnabled) return;
  state.aiOptimizeTimer = window.setTimeout(() => optimizeDraftReply().catch((error) => {
    log("draft optimize failed", { error: error.message });
  }), 900);
}

function requestDraftOptimizeFromComposer() {
  const draftText = getReplyTextContent().trim();
  if (!draftText) {
    toast("先输入要优化的回复内容。", true);
    el.replyText?.focus();
    return;
  }
  if (draftText.length < 4) {
    toast("内容太短，稍微多写一点再优化会更准。", true);
    el.replyText?.focus();
    return;
  }
  if (!state.aiEnabled) {
    toast("AI 推荐已关闭，请先在右上角 AI 设置中开启。", true);
    return;
  }
  if (!hasUsableAiKey()) {
    toast("AI 密钥未配置，无法优化文案。", true);
    return;
  }
  optimizeDraftReply({ manual: true, force: true }).catch((error) => {
    toast(`文案优化失败：${error.message}`, true);
  });
}

async function optimizeDraftReply(options = {}) {
  const draftText = getReplyTextContent().trim();
  if (draftText.length < 4) {
    if (options.manual) toast("请先在输入框输入至少 4 个字再润色文案。", true);
    return;
  }
  if (!state.aiEnabled || !hasUsableAiKey()) {
    if (options.manual) {
      showAiSettings();
      toast("请先启用 AI 副驾并配置 API 密钥。", true);
    }
    return;
  }
  const latest = getLatestActionableInboundMessage();
  const key = [
    getContactId(state.activeContact),
    latest ? getMessageKey(latest, 0) : "",
    draftText,
    state.draftImages.map((image) => image.name).join("|")
  ].join("::");
  if (!options.force && (key === state.aiOptimizeKey || state.aiGenerating)) return;
  state.aiOptimizeKey = key;

  if (state.aiOptimizeAbort) state.aiOptimizeAbort.abort();
  state.aiOptimizeAbort = new AbortController();

  const context = buildDraftOptimizeContext(draftText);
  state.aiGenerating = true;
  if (options.manual) {
    state.aiSuggestion = {
      type: "optimize",
      title: "文字优化",
      label: "正在优化",
      content: "正在把当前输入优化成更贴心、耐心、容易理解的回复...",
      loading: true,
      steps: [{ type: "text", content: "正在把当前输入优化成更贴心、耐心、容易理解的回复..." }],
      keepDraftImages: true
    };
    state.aiSuggestions = [state.aiSuggestion];
    state.lastSuggestionUsed = false;
    renderAiSuggestionCard();
  }
  updateAiButtonState();

  try {
    const copilot = window.YouChatAICopilot;
    const payload = {
      ...getAiRelayBasePayload(Math.min(0.6, Number(state.aiTemperature || 0.35) + 0.1)),
      messages: [
        {
          role: "system",
          content: copilot
            ? copilot.buildPolishSystemPrompt()
            : "你是客服输入润色助手，返回 2 条润色后的中文回复候选。"
        },
        {
          role: "user",
          content: context
        }
      ]
    };

    const response = await fetchWithTimeout("/ai/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: state.aiOptimizeAbort.signal
    }, 45000, "文案润色");
    const text = await response.text();
    const parsed = parsePayload(text);
    if (!response.ok) throw new Error(formatAiErrorMessage(parsed, response.status));
    const result = copilot
      ? copilot.parseCopilotResponse(parsed, [])
      : { intent: "文案润色", options: extractAiReplies(parsed).map((r) => ({ type: "optimize", style: "贴心润色", title: "文案润色", content: r, steps: [{ type: "text", content: r }] })) };
    const cleanOptions = (result.options || [])
      .filter((opt) => normalizeForMatch(opt.content) !== normalizeForMatch(draftText))
      .map((opt) => ({
        ...opt,
        type: "optimize",
        title: opt.style || "文案润色",
        keepDraftImages: true
      }));
    if (!cleanOptions.length) {
      if (options.manual) toast("当前草稿已经很自然，无需额外改动。");
      return;
    }
    state.aiIntentLabel = result.intent || "文案润色";
    appendAiSuggestions(cleanOptions, { silent: !options.manual });
    if (options.manual) toast("已生成优化文案，可选择采用或发送。");
  } catch (error) {
    if (error.name !== "AbortError") log("draft optimize failed", { error: error.message });
    if (options.manual && error.name !== "AbortError") {
      clearAiSuggestion();
      throw error;
    }
  } finally {
    state.aiGenerating = false;
    updateAiButtonState();
  }
}

function buildDraftOptimizeContext(draftText) {
  const latest = getLatestActionableInboundMessage();
  const recent = buildRecentConversationBrief(8);
  return [
    `客户最新问题：${latest?.content || "-"}`,
    "",
    "最近上下文：",
    recent || "-",
    "",
    `客服当前输入：${draftText}`,
    state.draftImages.length ? `客服还准备发送 ${state.draftImages.length} 张图片，图片不需要优化，也不要改写成文字。` : "",
    "",
    "请返回 1 到 3 条优化后的文字候选。"
  ].filter(Boolean).join("\n");
}

function extractAiReply(payload) {
  return extractAiReplies(payload)[0] || "";
}

function extractAiReplies(payload) {
  const data = getData(payload);
  const direct = typeof data === "string" ? data : data?.content || data?.answer || data?.reply || "";
  const choices = Array.isArray(data?.choices) ? data.choices : Array.isArray(payload?.choices) ? payload.choices : [];
  const candidates = [
    ...choices.map((choice) => {
      const content = choice?.message?.content ?? choice?.delta?.content ?? "";
      if (Array.isArray(content)) {
        return content.map((b) => (typeof b === "string" ? b : b?.text || b?.content || "")).filter(Boolean).join("\n");
      }
      return content;
    }),
    direct
  ].flatMap(splitAiReplyOptions)
    .map((item) => String(item || "").replace(/^建议回复[:：]?\s*/, "").trim())
    .filter(Boolean);
  return [...new Set(candidates)].slice(0, 3);
}

function splitAiReplyOptions(value) {
  const text = String(value || "").trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.map((item) => typeof item === "string" ? item : item?.text || item?.content || item?.reply || "");
    if (Array.isArray(parsed?.options)) return parsed.options.map((item) => typeof item === "string" ? item : item?.text || item?.content || item?.reply || "");
    if (Array.isArray(parsed?.replies)) return parsed.replies.map((item) => typeof item === "string" ? item : item?.text || item?.content || item?.reply || "");
  } catch {
    // Plain text responses are normal.
  }

  const normalized = text.replace(/\r\n/g, "\n");
  const numbered = normalized.split(/\n\s*(?:[1-3][\.、)]|方案[一二三123][:：])\s*/).map((item) => item.trim()).filter(Boolean);
  if (numbered.length > 1) return numbered;
  const separated = normalized.split(/\n{2,}/).map((item) => item.trim()).filter(Boolean);
  return separated.length > 1 ? separated : [normalized];
}

function buildLocalSuggestionVariants(reply) {
  const base = String(reply || "").trim();
  return base ? [base] : [];
}

async function loadReplySkills() {
  state.replySkillsLoading = true;
  if (state.activeTool === "skill") renderToolContent();
  try {
    const response = await fetch("/local/reply-skills", { cache: "no-store" });
    const payload = await response.json();
    state.replySkills = Array.isArray(payload.skills) ? payload.skills : [];
    log("reply skills loaded", { count: state.replySkills.length });
  } catch (error) {
    state.replySkills = [];
    toast(`话术库加载失败：${error.message}`, true);
  } finally {
    state.replySkillsLoading = false;
    if (state.activeTool === "skill") renderToolContent();
  }
}

async function saveReplySkills() {
  const response = await fetch("/local/reply-skills", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version: 1, skills: state.replySkills })
  });
  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    throw new Error(getMessage(payload) || "保存话术库失败");
  }
  state.replySkills = Array.isArray(payload.skills) ? payload.skills : state.replySkills;
}

function applyCampaignSkillPayload(payload) {
  if (!payload || typeof payload !== "object") return;
  state.campaignSkill = {
    ...(state.campaignSkill || {}),
    ...payload,
    settings: { ...(state.campaignSkill?.settings || {}), ...(payload.settings || {}) },
    stats: { ...(state.campaignSkill?.stats || {}), ...(payload.stats || {}) },
    runtime: { ...(state.campaignSkill?.runtime || {}), ...(payload.runtime || {}) },
    counts: { ...(payload.counts || {}) },
    findings: Array.isArray(payload.findings) ? payload.findings : state.campaignSkill?.findings || []
  };
  renderCampaignToolBadge();
  syncCampaignTabVisibility();
}

function syncCampaignTabVisibility() {
  const globalOn = window.YouChatCampaignUI
    ? window.YouChatCampaignUI.isGlobalEnabled(state.campaignSkill)
    : Boolean(state.campaignSkill?.settings?.globalEnabled);
  const tabBtn = document.querySelector('[data-tool-tab="campaign"]');
  if (tabBtn) tabBtn.hidden = !globalOn;
  if (el.campaignTopChip) el.campaignTopChip.classList.toggle("is-hidden", !globalOn);
  if (el.clientCampaignMenuText) {
    el.clientCampaignMenuText.textContent = globalOn ? "关闭大促巡检模式" : "开启大促巡检模式";
  }
  if (!globalOn && state.activeTool === "campaign") {
    setToolTab("user");
  }
}

function getCampaignPendingCount(data = state.campaignSkill) {
  const counts = data?.counts || {};
  return Number(counts.pending || 0) + Number(counts.pending_review || 0) + Number(counts.send_error || 0);
}

function renderCampaignToolBadge() {
  const badge = document.querySelector("[data-campaign-tab-badge]");
  if (!badge) return;
  const count = getCampaignPendingCount();
  badge.textContent = count > 99 ? "99+" : String(count);
  badge.hidden = count <= 0;
}

function rerenderSkillPanelPreservingScroll() {
  if (state.activeTool !== "skill" && state.activeTool !== "campaign") return;
  const snapshot = captureToolScrollSnapshot();
  renderToolContent();
  window.requestAnimationFrame(() => restoreToolScrollSnapshot(snapshot));
}

async function loadCampaignSkill(options = {}) {
  if (state.campaignSkillLoading) return;
  state.campaignSkillLoading = true;
  if (!options.silent) rerenderSkillPanelPreservingScroll();
  try {
    const response = await fetch("/local/campaign-skill", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    applyCampaignSkillPayload(payload);
  } catch (error) {
    if (!options.silent) toast(`大促巡检状态加载失败：${error.message}`, true);
  } finally {
    state.campaignSkillLoading = false;
    rerenderSkillPanelPreservingScroll();
  }
}

async function saveCampaignSkillSettings(patch) {
  if (state.campaignSkillSaving) return;
  state.campaignSkillSaving = true;
  const previous = { ...(state.campaignSkill?.settings || {}) };
  applyCampaignSkillPayload({ settings: { ...previous, ...patch } });
  rerenderSkillPanelPreservingScroll();
  try {
    const response = await fetch("/local/campaign-skill/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: patch })
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    applyCampaignSkillPayload(payload);
    toast("大促巡检设置已保存。");
  } catch (error) {
    applyCampaignSkillPayload({ settings: previous });
    toast(`大促巡检设置保存失败：${error.message}`, true);
  } finally {
    state.campaignSkillSaving = false;
    rerenderSkillPanelPreservingScroll();
  }
}

async function runCampaignSkillScan(scope = "current") {
  if (state.campaignSkillScanning) return;
  const payload = {};
  if (scope === "current") {
    const contactId = getContactId(state.activeContact);
    const userName = getContactUserName(state.activeContact);
    if (!contactId || !userName) {
      toast("请先选择一个真实会话再巡检当前客户。", true);
      return;
    }
    Object.assign(payload, {
      contactId,
      userName,
      nickName: state.activeContact?.nickName || state.activeContact?.userRemark || "",
      accountId: getAccountId(state.activeContact),
      listSource: state.listTab
    });
  }
  state.campaignSkillScanning = true;
  rerenderSkillPanelPreservingScroll();
  try {
    const response = await fetch("/local/campaign-skill/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok || result.success === false) throw new Error(getMessage(result) || `HTTP ${response.status}`);
    applyCampaignSkillPayload(result);
    const summary = result.summary || {};
    toast(`巡检完成：检查 ${summary.contacts || 0} 位客户，发现 ${summary.candidates || 0} 个候选。`);
  } catch (error) {
    toast(`大促巡检失败：${error.message}`, true);
  } finally {
    state.campaignSkillScanning = false;
    rerenderSkillPanelPreservingScroll();
  }
}

async function actOnCampaignFinding(key, action) {
  if (!key || state.campaignSkillSaving) return;
  const targetFinding = state.campaignSkill?.findings?.find((finding) => String(finding.key) === String(key)) || null;
  let customMessage = "";
  let includeGuideImage;
  if (action === "send" && el.toolContent) {
    const editor = el.toolContent.querySelector(`[data-campaign-message="${CSS.escape(String(key))}"]`);
    if (editor) customMessage = String(editor.value || "").trim();
    const guideCheckbox = el.toolContent.querySelector(`[data-campaign-guide="${CSS.escape(String(key))}"]`);
    if (guideCheckbox) includeGuideImage = Boolean(guideCheckbox.checked);
  }
  state.campaignSkillSaving = true;
  rerenderSkillPanelPreservingScroll();
  try {
    const response = await fetch("/local/campaign-skill/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key,
        action,
        ...(customMessage ? { customMessage } : {}),
        ...(includeGuideImage !== undefined ? { includeGuideImage } : {})
      })
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    applyCampaignSkillPayload(payload);
    toast(action === "send" ? "巡检通知已按预览内容发送。" : "该候选已忽略。");
    if (action === "send" && String(getContactId(state.activeContact) || "") === String(targetFinding?.contactId || "")) {
      await loadMessages(1, "replace", { forceBottom: true });
      scheduleMessageListBottom({ force: true, watchImages: true });
    }
  } catch (error) {
    toast(`${action === "send" ? "发送" : "更新"}巡检结果失败：${error.message}`, true);
  } finally {
    state.campaignSkillSaving = false;
    rerenderSkillPanelPreservingScroll();
  }
}

async function openCampaignFindingContact(finding) {
  const contactId = String(finding?.contactId || "");
  if (!contactId) throw new Error("巡检结果缺少客户会话编号");
  await ensureAndSelectContactById(contactId, {
    listSource: finding.listSource,
    userName: finding.userName,
    nickName: finding.nickName,
    accountId: finding.accountId
  });
}

function buildSkillSuggestion() {
  const match = matchReplySkill();
  if (!match) return null;
  const skill = match.skill;
  const latest = match.latest || getLatestActionableInboundMessage();
  const contextText = latest ? getSkillMatchText(latest) : "";
  const replyProfile = skill.noReply
    ? null
    : getSkillReplyProfile(skill, {
      prompt: contextText,
      contextText,
      platformKey: match.platformKey || skill.platformKey || "",
      intentKey: match.intentKey || skill.intentKey || "",
      preferLearned: true
    });
  if (skill.noReply) {
    return {
      type: "skill",
      title: `技能：${skill.title}`,
      skillId: skill.id,
      noReply: true,
      reason: skill.fallback || "这类消息通常不需要回复。",
      score: match.score,
      promptKey: latest ? getMessageKey(latest, 0) : "",
      contextText,
      platformKey: match.platformKey || skill.platformKey || "",
      intentKey: match.intentKey || skill.intentKey || "",
      matchedOrderNo: match.matchedOrderNo || "",
      matchKeywords: match.matchKeywords || []
    };
  }

  return {
    type: "skill",
    title: `话术：${skill.title}`,
    skillId: skill.id,
    allowAutoReply: skill.allowAutoReply !== false,
    content: replyProfile?.text || getSkillText(skill),
    steps: replyProfile?.steps || getSkillSteps(skill),
    score: match.score,
    confidence: match.confidence || 0,
    contactUrl: skill.contactUrl || ONLINE_SERVICE_URL,
    promptKey: latest ? getMessageKey(latest, 0) : "",
    contextText,
    platformKey: match.platformKey || skill.platformKey || "",
    intentKey: match.intentKey || skill.intentKey || "",
    matchedOrderNo: match.matchedOrderNo || "",
    matchKeywords: match.matchKeywords || [],
    learnedFromOverride: Boolean(replyProfile?.usingOverride),
    overrideCount: replyProfile?.overrideCount || 0,
    imageCount: replyProfile?.imageCount || 0
  };
}

function matchReplySkill() {
  const latest = getLatestSkillTriggerMessage();
  if (!latest) return null;
  return matchReplySkillForMessage(latest, {
    onlyNoReply: latest.isSystemNotice || latest.direction === "system" || isNoReplyCandidate(latest)
  });
}

function matchReplySkillForMessage(latest, options = {}) {
  const contextText = getSkillMatchText(latest);
  const contextMeta = collectSkillContextMeta(latest, contextText);
  if (window.YouChatKnowledge?.matchKnowledgeEntries) {
    const detectedPlatform = contextMeta.platformKey || window.YouChatKnowledge.detectPlatformFromText(contextText) || "";
    const detectedIntent = contextMeta.intentKey || window.YouChatKnowledge.detectIntentFromText(contextText) || "";
    const hits = window.YouChatKnowledge.matchKnowledgeEntries(state.replySkills, {
      messageText: String(latest?.content || contextText || ""),
      historyText: contextText,
      platformKey: detectedPlatform,
      intentKey: detectedIntent,
      isSystemNotice: Boolean(latest?.isSystemNotice || latest?.direction === "system")
    }, {
      limit: options.limit || 3,
      minConfidence: options.minConfidence ?? 0.48,
      onlyNoReply: Boolean(options.onlyNoReply)
    });
    if (!hits.length) return null;
    const top = hits[0];
    return {
      skill: top.entry,
      score: top.score,
      confidence: top.confidence,
      platformKey: top.platformKey || detectedPlatform,
      intentKey: top.intentKey || detectedIntent,
      matchedOrderNo: contextMeta.orderNo || "",
      matchKeywords: top.matchKeywords || [],
      matchedCues: top.matchedCues || [],
      matchedOverride: top.matchedOverride || null,
      latest
    };
  }
  const normalized = normalizeForMatch(contextText);
  const matches = state.replySkills
    .filter((skill) => skill.enabled !== false && (!options.onlyNoReply || skill.noReply))
    .map((skill) => ({
      skill,
      ...scoreReplySkill(skill, normalized, latest, contextMeta)
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || Number(b.skill.priority || 0) - Number(a.skill.priority || 0));
  return matches[0] ? { ...matches[0], latest } : null;
}

function scoreReplySkill(skill, normalizedContext, triggerMessage, contextMeta = collectSkillContextMeta(triggerMessage, normalizedContext)) {
  const negatives = Array.isArray(skill.negativeKeywords) ? skill.negativeKeywords : [];
  if (negatives.some((keyword) => keyword && normalizedContext.includes(normalizeForMatch(keyword)))) {
    return { score: 0, platformKey: "", intentKey: "", matchedOrderNo: "", matchKeywords: [] };
  }

  const keywords = Array.isArray(skill.keywords) ? skill.keywords : [];
  const samples = Array.isArray(skill.samples) ? skill.samples : [];
  const matchKeywords = [];
  let score = Number(skill.priority || 0) / 10;
  let hits = 0;

  keywords.forEach((keyword) => {
    const normalized = normalizeForMatch(keyword);
    if (!normalized) return;
    if (normalizedContext.includes(normalized)) {
      hits += 1;
      score += Math.min(20, normalized.length * 1.5);
      if (!matchKeywords.includes(keyword)) matchKeywords.push(keyword);
    }
  });

  samples.forEach((sample) => {
    const normalized = normalizeForMatch(sample);
    if (!normalized) return;
    if (normalizedContext.includes(normalized)) {
      score += 8;
      if (!matchKeywords.includes(sample)) matchKeywords.push(sample);
    }
  });

  const resolvedPlatformKey = resolveSkillPlatformKey(skill, contextMeta);
  const resolvedIntentKey = resolveSkillIntentKey(skill, contextMeta);

  if (skill.systemOnly && !triggerMessage?.isSystemNotice) {
    return { score: 0, platformKey: resolvedPlatformKey, intentKey: resolvedIntentKey, matchedOrderNo: contextMeta.orderNo || "", matchKeywords };
  }

  if (resolvedPlatformKey) {
    if (skill.platformKey && skill.platformKey === resolvedPlatformKey) {
      score += 26;
      hits += 1;
    } else if (Array.isArray(skill.platformKeys) && skill.platformKeys.includes(resolvedPlatformKey)) {
      score += 20;
      hits += 1;
    } else if (!skill.platformKey && !Array.isArray(skill.platformKeys)) {
      score += 4;
    } else {
      score = Math.max(0, score - 18);
    }
  }

  if (resolvedIntentKey) {
    if (skill.intentKey && skill.intentKey === resolvedIntentKey) {
      score += 22;
      hits += 1;
    } else if (Array.isArray(skill.intentKeys) && skill.intentKeys.includes(resolvedIntentKey)) {
      score += 16;
      hits += 1;
    } else if (!skill.intentKey && !Array.isArray(skill.intentKeys)) {
      score += 3;
    } else {
      score = Math.max(0, score - 12);
    }
  }

  if (contextMeta.orderNo) {
    const skillHaystack = normalizeForMatch([
      skill.title,
      skill.platformKey,
      skill.intentKey,
      ...(skill.keywords || []),
      ...(skill.samples || [])
    ].join(" "));
    if (skillHaystack.includes(normalizeForMatch(contextMeta.orderNo))) {
      score += 18;
      hits += 1;
      if (!matchKeywords.includes(contextMeta.orderNo)) matchKeywords.push(contextMeta.orderNo);
    }
  }

  const matchedOverride = getPreferredSkillOverride(skill, {
    prompt: contextMeta.text,
    contextText: contextMeta.text,
    platformKey: resolvedPlatformKey,
    intentKey: resolvedIntentKey
  });
  if (matchedOverride) {
    const overrideScore = scoreSkillOverride(matchedOverride, {
      prompt: contextMeta.text,
      contextText: contextMeta.text,
      platformKey: resolvedPlatformKey,
      intentKey: resolvedIntentKey
    });
    if (overrideScore > 0) {
      score += Math.min(44, Math.round(overrideScore * 0.55));
      hits += 1;
      const learnedKeyword = compactInlineText(matchedOverride.reply || matchedOverride.prompt || "", 18);
      if (learnedKeyword && !matchKeywords.includes(learnedKeyword)) matchKeywords.push(learnedKeyword);
    }
  }

  return {
    score: hits ? score : 0,
    platformKey: resolvedPlatformKey,
    intentKey: resolvedIntentKey,
    matchedOrderNo: contextMeta.orderNo || "",
    matchKeywords
  };
}

function normalizeForMatch(value) {
  return String(value || "").toLowerCase().replace(/\s+/g, "");
}

function normalizeOrderNo(value) {
  return String(value || "").trim().replace(/[^\dA-Za-z-]/g, "");
}

function getOrderPlatformKey(orderType) {
  return ORDER_TYPE_PLATFORM_KEYS[Number(orderType)] || "";
}

function detectPlatformKeyFromOrderName(value) {
  const normalized = normalizeForMatch(value);
  if (!normalized) return "";
  return SKILL_PLATFORM_DEFS.find((platform) => (
    platform.aliases.some((alias) => normalized.includes(normalizeForMatch(alias)))
  ))?.key || "";
}

function getOrderRecordPlatformKey(order) {
  if (!order) return "";
  return String(order.platformKey || "")
    || getOrderPlatformKey(order.orderType ?? order.type)
    || detectPlatformKeyFromOrderName([
      order.platformName,
      order.platform,
      order.source,
      order.appName,
      order.shopType,
      order.orderSource,
      order.title,
      order.remark
    ].filter(Boolean).join(" "));
}

function getOrderRecordNumbers(order) {
  if (!order || typeof order !== "object") return [];
  const direct = [
    order.orderNo,
    order.parentOrderNo,
    order.orderId,
    order.parentOrderId,
    order.tradeId,
    order.tradeNo,
    order.tradeParentId,
    order.tradeParentNo,
    order.orderSn,
    order.orderSN,
    order.outOrderNo,
    order.bizOrderNo,
    order.id
  ];
  const byKey = Object.entries(order)
    .filter(([key, value]) => /order|trade|sn|no/i.test(key) && ["string", "number"].includes(typeof value))
    .map(([, value]) => value);
  return [...new Set([...direct, ...byKey]
    .map(normalizeOrderNo)
    .filter((item) => item && item !== "订单"))];
}

function detectOrderPlatformFromRecords(orderNo) {
  const target = normalizeOrderNo(orderNo);
  if (!target || !Array.isArray(state.orders)) return "";
  for (const order of state.orders) {
    const numbers = getOrderRecordNumbers(order);
    if (!numbers.some((item) => item === target || item.includes(target) || target.includes(item))) continue;
    const platformKey = getOrderRecordPlatformKey(order);
    if (platformKey) return platformKey;
  }
  return "";
}

function getPlatformDefByKey(key) {
  return key ? SKILL_PLATFORM_LOOKUP.get(String(key)) || null : null;
}

function getIntentDefByKey(key) {
  return key ? SKILL_INTENT_LOOKUP.get(String(key)) || null : null;
}

function getPlatformLabelByKey(key) {
  return getPlatformDefByKey(key)?.label || "";
}

function getIntentLabelByKey(key) {
  return getIntentDefByKey(key)?.label || "";
}

function getSkillPlatformKeys(skill) {
  const direct = skill?.platformKey ? [String(skill.platformKey)] : [];
  const extra = Array.isArray(skill?.platformKeys) ? skill.platformKeys.map(String) : [];
  return [...new Set([...direct, ...extra].filter(Boolean))];
}

function getSkillIntentKeys(skill) {
  const direct = skill?.intentKey ? [String(skill.intentKey)] : [];
  const extra = Array.isArray(skill?.intentKeys) ? skill.intentKeys.map(String) : [];
  return [...new Set([...direct, ...extra].filter(Boolean))];
}

function getSkillCategoryToken(skill) {
  const platformKey = getSkillPlatformKeys(skill)[0];
  if (platformKey) return `platform:${platformKey}`;
  const intentKey = getSkillIntentKeys(skill)[0];
  if (intentKey) return `intent:${intentKey}`;
  return SKILL_CATEGORY_UNCATEGORIZED;
}

function collectSkillContextMeta(triggerMessage, contextText = "") {
  const text = String(contextText || getSkillMatchText(triggerMessage) || "");
  const orderNo = detectPlatformOrderNo(text);
  const orderPlatformKey = orderNo.platformKey || detectOrderPlatformFromState();
  const intentKey = detectSkillIntentKey(text);
  return {
    text,
    normalizedText: normalizeForMatch(text),
    orderNo: orderNo.orderNo || "",
    platformKey: orderPlatformKey || "",
    intentKey: intentKey || "",
    orderSource: orderNo.source || ""
  };
}

function detectPlatformOrderNo(text) {
  const rawText = String(text || "");
  const candidates = rawText.match(/[A-Za-z0-9-]{8,24}/g) || [];
  const explicitPlatformKey = detectPlatformKeyFromText(rawText);
  const statePlatformKey = detectOrderPlatformFromState();
  for (const candidate of candidates) {
    const orderNo = normalizeOrderNo(candidate);
    if (!orderNo) continue;
    const recordPlatformKey = detectOrderPlatformFromRecords(orderNo);
    const platformKey = inferOrderPlatformKey(orderNo, {
      explicitPlatformKey,
      recordPlatformKey,
      statePlatformKey
    });
    if (platformKey) {
      const source = explicitPlatformKey ? "message-platform" : recordPlatformKey ? "order-record" : statePlatformKey ? "order-state" : "message";
      return { orderNo, platformKey, source };
    }
  }
  return { orderNo: "", platformKey: "", source: "" };
}

function inferOrderPlatformKey(orderNo, options = {}) {
  const normalized = normalizeOrderNo(orderNo);
  if (!normalized) return "";
  if (/^\d{6,8}-\d{4,}$/.test(normalized)) return "pdd";

  const explicitPlatformKey = options.explicitPlatformKey || "";
  if (explicitPlatformKey && isOrderNoCompatibleWithPlatform(normalized, explicitPlatformKey, { allowGeneric: true })) {
    return explicitPlatformKey;
  }

  const recordPlatformKey = options.recordPlatformKey || "";
  if (recordPlatformKey && isOrderNoCompatibleWithPlatform(normalized, recordPlatformKey, { allowGeneric: true })) {
    return recordPlatformKey;
  }

  // Douyin Shop order ids often use 19 digits starting with 69/68/5, so check before generic/default numeric rules.
  if (/^(?:69|68|5\d)\d{17}$/.test(normalized) || /^5\d{18}$/.test(normalized)) return "douyin";

  const statePlatformKey = options.statePlatformKey || "";
  if (statePlatformKey && isOrderNoCompatibleWithPlatform(normalized, statePlatformKey, { allowGeneric: true })) {
    return statePlatformKey;
  }

  for (const platform of SKILL_PLATFORM_DEFS) {
    if ((platform.orderPatterns || []).some((pattern) => pattern.test(normalized))) {
      return platform.key;
    }
  }
  return "";
}

function isOrderNoCompatibleWithPlatform(orderNo, platformKey, options = {}) {
  const normalized = normalizeOrderNo(orderNo);
  const platform = getPlatformDefByKey(platformKey);
  if (!normalized || !platform) return false;
  if ((platform.orderPatterns || []).some((pattern) => pattern.test(normalized))) return true;
  if (!options.allowGeneric) return false;
  if (platformKey === "pdd") return /^\d{8}-\d{4,}$/.test(normalized);
  return /^\d{10,24}$/.test(normalized);
}

function detectPlatformKeyFromText(text) {
  return detectPlatformKeyFromOrderName(text);
}

function detectOrderPlatformFromState() {
  const firstOrder = Array.isArray(state.orders) ? state.orders[0] : null;
  const byRecord = getOrderRecordPlatformKey(firstOrder);
  if (byRecord) return byRecord;

  const fromFilter = getOrderPlatformKey(state.orderType);
  const hasOrderContext = state.activeTool === "order" && (state.orderKeyword || state.orderTotal || (Array.isArray(state.orders) && state.orders.length));
  return hasOrderContext ? fromFilter : "";
}

function detectSkillIntentKey(text) {
  const normalized = normalizeForMatch(text);
  if (!normalized) return "";
  if (isPureOrderNumberText(text)) return "order_waiting";
  const ranked = SKILL_INTENT_DEFS
    .map((intent) => ({
      key: intent.key,
      score: (intent.keywords || []).reduce((sum, keyword) => {
        const next = normalizeForMatch(keyword);
        return next && normalized.includes(next) ? sum + Math.max(2, next.length) : sum;
      }, 0)
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.key || (getOrderNumbersFromText(text).length ? "order_waiting" : "");
}

function resolveSkillPlatformKey(skill, contextMeta) {
  const skillKeys = getSkillPlatformKeys(skill);
  if (skillKeys.length === 1) return skillKeys[0];
  if (contextMeta?.platformKey && skillKeys.includes(contextMeta.platformKey)) return contextMeta.platformKey;
  if (contextMeta?.platformKey) return contextMeta.platformKey;

  const haystack = normalizeForMatch([
    skill?.title,
    ...(skill?.keywords || []),
    ...(skill?.samples || [])
  ].join(" "));
  return SKILL_PLATFORM_DEFS.find((platform) => (
    platform.aliases.some((alias) => haystack.includes(normalizeForMatch(alias)))
  ))?.key || "";
}

function resolveSkillIntentKey(skill, contextMeta) {
  const skillKeys = getSkillIntentKeys(skill);
  if (skillKeys.length === 1) return skillKeys[0];
  if (contextMeta?.intentKey && skillKeys.includes(contextMeta.intentKey)) return contextMeta.intentKey;
  if (contextMeta?.intentKey) return contextMeta.intentKey;

  const haystack = normalizeForMatch([
    skill?.title,
    ...(skill?.keywords || []),
    ...(skill?.samples || [])
  ].join(" "));
  const ranked = SKILL_INTENT_DEFS
    .map((intent) => ({
      key: intent.key,
      score: (intent.keywords || []).reduce((sum, keyword) => {
        const next = normalizeForMatch(keyword);
        return next && haystack.includes(next) ? sum + Math.max(1, Math.ceil(next.length / 2)) : sum;
      }, 0)
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.key || "";
}

function getSkillMatchText(latest) {
  const latestKey = getMessageKey(latest, 0);
  const messages = [];
  for (let index = state.messages.length - 1; index >= 0; index -= 1) {
    const message = state.messages[index];
    const isLatest = getMessageKey(message, index) === latestKey;
    if (!message || message.direction === "ai") continue;
    if ((message.direction === "system" || message.isSystemNotice) && !isLatest) continue;
    messages.unshift(message);
    if (isLatest || messages.length >= 6) break;
  }
  return messages
    .slice(-6)
    .map((message) => message.content || "")
    .join("\n");
}

function getSkillSteps(skill) {
  const sourceSteps = Array.isArray(skill?.steps) && skill.steps.length
    ? skill.steps
    : Array.isArray(skill?.replySteps) && skill.replySteps.length
      ? skill.replySteps
      : [];
  if (sourceSteps.length) {
    return sourceSteps.map((step) => ({
      type: step.type === "image" ? "image" : "text",
      content: step.content || "",
      url: step.url || "",
      label: step.label || ""
    }));
  }
  return skill?.fallback ? [{ type: "text", content: skill.fallback }] : [];
}

function getSkillOverrideCount(skill) {
  return Array.isArray(skill?.manualOverrides)
    ? skill.manualOverrides.reduce((sum, item) => sum + Number(item.count || 1), 0)
    : 0;
}

function buildSkillOverrideSteps(override) {
  if (!override) return [];
  const text = String(override.reply || "").trim();
  const imageUrls = Array.isArray(override.imageUrls) ? override.imageUrls : [];
  return [
    text ? { type: "text", content: text } : null,
    ...imageUrls.map((url, index) => ({
      type: "image",
      url: normalizeImageUrl(url),
      label: `学习图片 ${index + 1}`
    }))
  ].filter(Boolean);
}

function scoreSkillOverride(override, options = {}) {
  if (!override) return 0;
  const promptText = String(options.prompt || options.contextText || "").trim();
  const promptNormalized = normalizeForMatch(promptText);
  const overridePromptNormalized = normalizeForMatch(override.prompt || "");
  const overrideReplyNormalized = normalizeForMatch(override.reply || "");
  let score = Math.min(36, Number(override.count || 1) * 10);

  if (promptNormalized && overridePromptNormalized) {
    if (promptNormalized.includes(overridePromptNormalized) || overridePromptNormalized.includes(promptNormalized)) {
      score += 42;
    }
    const promptKeywords = extractLearningKeywords(promptText).map(normalizeForMatch).filter(Boolean);
    const overrideKeywords = extractLearningKeywords(override.prompt || "").map(normalizeForMatch).filter(Boolean);
    const overlap = promptKeywords.filter((keyword) => overrideKeywords.includes(keyword));
    score += overlap.length * 10;
    if (overrideReplyNormalized && promptKeywords.some((keyword) => overrideReplyNormalized.includes(keyword))) {
      score += 8;
    }
  }

  const age = Date.now() - new Date(override.at || 0).getTime();
  if (Number.isFinite(age) && age >= 0) {
    if (age < 7 * 24 * 60 * 60 * 1000) score += 8;
    else if (age < 30 * 24 * 60 * 60 * 1000) score += 4;
  }

  if (String(override.reply || "").trim()) score += 6;
  if (Array.isArray(override.imageUrls) && override.imageUrls.length) score += Math.min(8, override.imageUrls.length * 3);
  return score;
}

function getPreferredSkillOverride(skill, options = {}) {
  const overrides = Array.isArray(skill?.manualOverrides) ? skill.manualOverrides : [];
  if (!overrides.length) return null;
  const promptText = String(options.prompt || options.contextText || "").trim();
  const ranked = overrides
    .map((override, index) => ({
      ...override,
      __matchScore: scoreSkillOverride(override, options),
      __index: index
    }))
    .sort((a, b) => (
      b.__matchScore - a.__matchScore ||
      Number(b.count || 1) - Number(a.count || 1) ||
      new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime() ||
      a.__index - b.__index
    ));
  const best = ranked[0];
  if (!best) return null;
  if (!promptText) {
    return Number(best.count || 1) >= 3 ? best : null;
  }
  return best.__matchScore >= 22 ? best : null;
}

function getSkillReplyProfile(skill, options = {}) {
  const override = getPreferredSkillOverride(skill, options);
  const overrideCount = getSkillOverrideCount(skill);
  const overrideConfidence = Number(override?.count || 0);
  const shouldUseOverride = Boolean(
    override &&
    (
      options.forceLearned ||
      override.approved === true ||
      override.trainingStatus === "approved" ||
      skill.useManualOverrides === true
    )
  );
  const steps = shouldUseOverride
    ? normalizeSkillReplySteps(buildSkillOverrideSteps(override))
    : getSkillSteps(skill);
  const text = steps
    .filter((step) => step.type !== "image")
    .map((step) => step.content || "")
    .filter(Boolean)
    .join("\n\n");
  return {
    steps,
    text,
    override,
    overrideCount,
    usingOverride: shouldUseOverride,
    imageCount: steps.filter((step) => step.type === "image" && (step.url || step.content)).length
  };
}

function getSkillText(skill) {
  return getSkillReplyProfile(skill, { preferLearned: true }).text;
}

function getSkillImageSteps(skillOrSuggestion) {
  return getSkillSteps(skillOrSuggestion)
    .filter((step) => step.type === "image")
    .map((step) => ({
      ...step,
      url: normalizeImageUrl(step.url || step.content || "")
    }))
    .filter((step) => step.url);
}

function renderSkillImageStrip(skillOrSuggestion, options = {}) {
  const images = getSkillImageSteps(skillOrSuggestion);
  if (!images.length) return "";
  const limit = options.limit || 4;
  const visibleImages = images.slice(0, limit);
  const hiddenCount = Math.max(0, images.length - visibleImages.length);
  return `
    <div class="skill-image-strip" aria-label="技能图片">
      ${visibleImages.map((step, index) => {
        const imageUrl = normalizeImageUrl(step.url || step.content);
        const displayImageUrl = getDisplayMediaUrl(imageUrl);
        return `
          <button class="skill-image-thumb" type="button" data-image-preview="${escapeAttr(imageUrl)}" title="${escapeAttr(step.label || `技能图片 ${index + 1}`)}">
            <img src="${escapeAttr(displayImageUrl)}" alt="${escapeAttr(step.label || `技能图片 ${index + 1}`)}">
          </button>
        `;
      }).join("")}
      ${hiddenCount ? `<span class="skill-image-more">+${hiddenCount}</span>` : ""}
    </div>
  `;
}

function getLatestInboundMessage() {
  return [...state.messages].reverse().find((message) => message.direction === "incoming" || message.isSystemNotice) || null;
}

function getLatestActionableInboundMessage() {
  return [...state.messages].reverse().find((message) => (
    message &&
    message.direction === "incoming" &&
    !message.isSystemNotice &&
    !isNoReplyCandidate(message)
  )) || null;
}

function isLikelyOrderNumberText(value) {
  const text = normalizeOrderNo(value);
  return /^\d{8}-\d{4,}$/.test(text) || /^\d{10,24}$/.test(text) || /^5\d{18}$/.test(text);
}

function getOrderNumbersFromText(text) {
  return [...new Set((String(text || "").match(/[A-Za-z0-9-]{8,24}/g) || [])
    .map(normalizeOrderNo)
    .filter(isLikelyOrderNumberText))];
}

function stripOrderNumbersFromText(text) {
  let value = String(text || "");
  getOrderNumbersFromText(value).forEach((orderNo) => {
    value = value.replaceAll(orderNo, " ");
  });
  return value.replace(/[^\p{Script=Han}A-Za-z]+/gu, "").trim();
}

function isPureOrderNumberText(text) {
  const orderNos = getOrderNumbersFromText(text);
  return Boolean(orderNos.length) && stripOrderNumbersFromText(text).length === 0;
}

function hasOrderLearningSignal(text) {
  return getOrderNumbersFromText(text).length > 0 || /(订单|单号|下单|跟单|提示|回馈|返利|饭粒|红包|鸿包)/.test(String(text || ""));
}

function isAdLikeLearningText(text) {
  return /(加微|加v|微信[:：]?|VX|QQ|兼职|刷单|贷款|办卡|推广|引流|合作|代理|招商|招聘|博彩|棋牌|私聊|私信|进群|群发|http[s]?:\/\/|www\.)/i.test(String(text || ""));
}

function isLowValueLearningReply(text) {
  const raw = String(text || "").trim();
  const value = normalizeForMatch(raw);
  if (!value || value.length <= 2) return true;
  return /^(好的|收到|嗯嗯|可以|谢谢|不客气|您好|你好|稍等|稍等一下|我看看|看一下|已处理|没事|可以的|ok)$/i.test(raw);
}

function shouldSkipManualLearning(prompt, reply, images = []) {
  const text = `${prompt}\n${reply}`;
  if (!hasOrderLearningSignal(text) && isAdLikeLearningText(prompt)) return true;
  if (!hasOrderLearningSignal(text) && !images.length && isLowValueLearningReply(reply)) return true;
  if (!hasOrderLearningSignal(text) && !detectPlatformKeyFromText(text) && !detectSkillIntentKey(text) && String(reply || "").trim().length < 12) return true;
  return false;
}

function getLatestUnansweredInboundMessage() {
  for (let index = state.messages.length - 1; index >= 0; index -= 1) {
    const message = state.messages[index];
    if (!message) continue;
    if (isAutoReplyHandledBoundary(message)) return null;
    if (message.direction === "incoming" && !message.isSystemNotice) {
      return isNoReplyCandidate(message) ? null : message;
    }
  }
  return null;
}

function isAutoReplyHandledBoundary(message) {
  if (!message) return false;
  if (message.direction === "outgoing" || message.direction === "ai") return true;
  if (message.isSystemNotice || message.direction === "system") return true;
  return false;
}

function getLatestSkillTriggerMessage() {
  for (let index = state.messages.length - 1; index >= 0; index -= 1) {
    const message = state.messages[index];
    if (!message || message.direction === "ai") continue;
    if (message.isSystemNotice || message.direction === "system") return message;
    if (isNoReplyCandidate(message)) return message;
    if (message.direction === "incoming") return message;
    if (isSkillSystemTrigger(message)) return message;
    if (message.direction === "outgoing") return null;
  }
  return null;
}

function isNoReplyCandidate(message) {
  const text = normalizeForMatch(message?.content || "");
  if (!text) return true;
  if (message?.bizType === 19 || message?.bizType === "19") return true;
  if (isOrderLookupResultText(text)) return true;
  if (/(提现|提取).{0,8}(成功|已提交|已经处理|等待处理|同步处理|到账)/.test(text)) return true;
  if (/(成功|已经处理|等待处理|同步处理).{0,8}(提现|提取)/.test(text)) return true;
  return false;
}

function isOrderLookupResultText(text) {
  const normalized = String(text || "");
  if (!normalized) return false;
  const hasQuestionOrProblem = /(查不到|查不出|没返|无返|没成功|不提示|失败|为什么|怎么|没有|没绑定|未绑定|吗|么|\?)/.test(normalized);
  if (hasQuestionOrProblem) return false;
  if (/发[【\[]?订单[】\]]?查看/.test(normalized)) return true;
  if (/(正品行货|商品详情)/.test(normalized) && /(订单|查看)/.test(normalized)) return true;
  if (/订单.{0,10}(成功|已生成|已提交|已绑定|已跟单|已记录|已查询)/.test(normalized)) return true;
  if (/(成功|已生成|已提交|已绑定|已跟单|已记录|已查询).{0,10}订单/.test(normalized)) return true;
  return false;
}

function isSkillSystemTrigger(message) {
  const text = normalizeForMatch(message?.content || "");
  if (!text) return false;
  const bizType = Number(message?.bizType);
  if ([11, 18, 21].includes(bizType) && /(绑定失败|未绑定|绑定方法|出错|失败|查不到|无返利|没返利)/.test(text)) return true;
  return Boolean(message?.isRedPoint || message?.isRedpoint) && /(绑定失败|未绑定|绑定方法|查不到|无返利|没返利|没成功|没绑定)/.test(text);
}

async function maybeBuildSkillSuggestion(options = {}) {
  if (!state.replySkills.length) await loadReplySkills();
  if (options.autoReply && !isCurrentAutoSuggestionKey(options.expectedKey)) return null;
  const suggestion = buildSkillSuggestion();
  if (!suggestion) return null;
  if (options.autoReply && !isCurrentAutoSuggestionKey(options.expectedKey)) return null;
  if (!options.autoReply && suggestion.promptKey && state.lastSkillPromptKey === suggestion.promptKey) return suggestion;
  state.lastSkillPromptKey = suggestion.promptKey || "";
  appendAiSuggestion(suggestion);
  if (
    options.autoReply &&
    state.skillAutoReply &&
    !state.skillAutoSending &&
    !suggestion.noReply &&
    canAutoReplySkill(suggestion)
  ) {
    await autoReplyWithSuggestion(suggestion);
  }
  return suggestion;
}

function canAutoReplySkill(suggestion) {
  const latest = getLatestSkillTriggerMessage();
  if (!latest) return false;
  if (latest.isSystemNotice || latest.direction === "system" || isNoReplyCandidate(latest)) return false;
  const unanswered = getLatestUnansweredInboundMessage();
  if (!unanswered || getMessageKey(unanswered, 0) !== getMessageKey(latest, 0)) return false;
  if (suggestion.allowAutoReply === false) return false;
  const key = `${getContactId(state.activeContact)}:${suggestion.skillId}:${getMessageKey(latest, 0)}`;
  if (state.lastSkillAutoReplyKey === key) return false;
  state.lastSkillAutoReplyKey = key;
  return true;
}

async function autoReplyWithSuggestion(suggestion) {
  state.skillAutoSending = true;
  try {
    await sendSuggestionSteps(suggestion);
  } finally {
    state.skillAutoSending = false;
  }
}

function canLearnAsMatchedSkill(skill, latest, prompt, contextMeta, matchedOption = {}) {
  if (!skill || skill.noReply) return false;
  const latestKey = latest ? getMessageKey(latest, 0) : "";
  const matchedPromptKey = String(matchedOption?.promptKey || "");
  if (matchedPromptKey && latestKey && matchedPromptKey !== latestKey) return false;

  const platformKeys = getSkillPlatformKeys(skill);
  if (contextMeta.platformKey && platformKeys.length && !platformKeys.includes(contextMeta.platformKey)) return false;

  const intentKeys = getSkillIntentKeys(skill);
  if (contextMeta.intentKey && intentKeys.length && !intentKeys.includes(contextMeta.intentKey)) return false;

  if (matchedOption?.skillId && isAppliedSuggestionContextValid(latest, matchedOption)) return true;

  const contextText = getSkillMatchText(latest) || prompt;
  const match = scoreReplySkill(skill, normalizeForMatch(contextText), latest, contextMeta);
  return Number(match.score || 0) >= 18;
}

function getLearningStageForMessage(latest) {
  if (!latest) return "first_answer";
  const latestKey = getMessageKey(latest, 0);
  const latestIndex = state.messages.findIndex((message, index) => getMessageKey(message, index) === latestKey);
  if (latestIndex <= 0) return "first_answer";
  const previousAction = state.messages
    .slice(0, latestIndex)
    .reverse()
    .find((message) => message && ["incoming", "outgoing"].includes(message.direction) && !message.isSystemNotice);
  if (previousAction?.direction === "outgoing") return "customer_followup";
  return "first_answer";
}

function buildLearningBucketKey(prompt, contextMeta = {}, learningStage = "") {
  const keywords = extractLearningKeywords(prompt, { ...contextMeta, learningStage })
    .map(normalizeForMatch)
    .filter(Boolean)
    .slice(0, 4);
  return [
    "learn",
    contextMeta.platformKey || "all",
    contextMeta.intentKey || "general",
    learningStage || "first_answer",
    keywords.slice(0, 3).join("_") || normalizeForMatch(prompt).slice(0, 18)
  ].join(":");
}

function findLearnedSkillForBucket(prompt, contextMeta = {}, learningStage = "") {
  const bucketKey = buildLearningBucketKey(prompt, contextMeta, learningStage);
  const exact = state.replySkills.find((skill) => String(skill.learningBucketKey || "") === bucketKey);
  if (exact) return exact;
  if (isPureOrderNumberText(prompt)) return null;
  const fallback = findLearnedSkillForPrompt(prompt);
  if (!fallback) return null;
  if (contextMeta.platformKey && getSkillPlatformKeys(fallback).length && !getSkillPlatformKeys(fallback).includes(contextMeta.platformKey)) return null;
  if (contextMeta.intentKey && getSkillIntentKeys(fallback).length && !getSkillIntentKeys(fallback).includes(contextMeta.intentKey)) return null;
  if (fallback.learningStage && learningStage && fallback.learningStage !== learningStage) return null;
  return fallback;
}

function buildSemanticLearningKeywords(contextMeta = {}, learningStage = "") {
  return uniqueSkillStrings([
    contextMeta.platformKey ? `${getPlatformLabelByKey(contextMeta.platformKey)}订单` : "订单号",
    contextMeta.intentKey ? getIntentLabelByKey(contextMeta.intentKey) : "订单未提示",
    learningStage === "customer_followup" ? "客户追问" : "首次答复",
    "客户发订单号"
  ], 8);
}

function sanitizeLearningKeywords(values, contextMeta = {}, sourceText = "") {
  const raw = Array.isArray(values) ? values : [values];
  const flat = raw.flatMap((value) => String(value || "").split(/[\n,，、\s]+/));
  const filtered = flat
    .map((item) => item.trim())
    .filter((item) => item && !isLikelyOrderNumberText(item) && !isAdLikeLearningText(item));
  const semantic = getOrderNumbersFromText(sourceText).length
    ? buildSemanticLearningKeywords(contextMeta, contextMeta.learningStage)
    : [];
  return uniqueSkillStrings([...filtered, ...semantic], 20);
}

function uniqueSkillStrings(values, limit = 24) {
  const seen = new Set();
  const result = [];
  (Array.isArray(values) ? values : []).forEach((value) => {
    const text = String(value || "").trim();
    if (!text) return;
    const key = normalizeForMatch(text);
    if (seen.has(key)) return;
    seen.add(key);
    result.push(text);
  });
  return result.slice(0, limit);
}

function mergeManualTrainingOverride(overrides = [], override) {
  const normalizedPrompt = normalizeForMatch(override.prompt);
  const normalizedReply = normalizeForMatch(override.reply);
  const imageKey = (override.imageUrls || []).map((url) => normalizeImageUrl(url)).filter(Boolean).join("|");
  const duplicateIndex = overrides.findIndex((item) => (
    normalizeForMatch(item.prompt) === normalizedPrompt &&
    normalizeForMatch(item.reply) === normalizedReply &&
    (Array.isArray(item.imageUrls) ? item.imageUrls.map((url) => normalizeImageUrl(url)).filter(Boolean).join("|") : "") === imageKey &&
    String(item.platformKey || "") === String(override.platformKey || "") &&
    String(item.intentKey || "") === String(override.intentKey || "") &&
    String(item.learningStage || "") === String(override.learningStage || "")
  ));
  if (duplicateIndex >= 0) {
    return overrides.map((item, index) => index === duplicateIndex
      ? { ...item, ...override, count: Number(item.count || 1) + 1 }
      : item);
  }
  return [{ ...override, count: 1 }, ...overrides];
}

function getManualOverrideTotalCount(overrides = []) {
  return overrides.reduce((sum, item) => sum + Math.max(1, Number(item.count || 1)), 0);
}

async function learnFromManualReply(content, imageUrls = [], options = {}) {
  if (!state.skillAutoLearn) return;
  const latest = getLatestActionableInboundMessage();
  if (!latest || latest.isSystemNotice || latest.direction !== "incoming") return;
  const prompt = String(latest.content || "").trim();
  const reply = String(content || "").trim();
  const images = imageUrls.map(String).filter(Boolean);
  if (prompt.length < 2 || (reply.length < 2 && !images.length)) return;
  if (shouldSkipManualLearning(prompt, reply, images)) return;
  const steps = [
    reply ? { type: "text", content: reply } : null,
    ...images.map((url, index) => ({ type: "image", url, label: `人工回复图片 ${index + 1}` }))
  ].filter(Boolean);
  if (isCurrentReplyEffectivelySameAsAppliedSuggestion(reply, images)) return;

  const matchedSkillId = options.matchedSkill?.skillId;
  const matchedSkill = matchedSkillId ? getSkillById(matchedSkillId) : null;
  const contextMeta = collectSkillContextMeta(latest, prompt);
  const detectedPlatformKey = contextMeta.platformKey || detectOrderPlatformFromState() || options.matchedSkill?.platformKey || "";
  const detectedIntentKey = contextMeta.intentKey || options.matchedSkill?.intentKey || "";
  if (canLearnAsMatchedSkill(matchedSkill, latest, prompt, {
    ...contextMeta,
    platformKey: detectedPlatformKey,
    intentKey: detectedIntentKey
  }, options.matchedSkill)) {
    await learnMatchedSkillOverride(matchedSkill, {
      prompt,
      reply,
      images,
      steps,
      latest,
      platformKey: detectedPlatformKey,
      intentKey: detectedIntentKey
    });
    return;
  }

  const learningStage = getLearningStageForMessage(latest);
  const learningBucketKey = buildLearningBucketKey(prompt, {
    ...contextMeta,
    platformKey: detectedPlatformKey,
    intentKey: detectedIntentKey
  }, learningStage);
  const existing = findLearnedSkillForBucket(prompt, {
    ...contextMeta,
    platformKey: detectedPlatformKey,
    intentKey: detectedIntentKey
  }, learningStage);
  const override = {
    at: new Date().toISOString(),
    prompt,
    reply,
    imageUrls: images,
    contactId: getContactId(state.activeContact),
    messageKey: getMessageKey(latest, 0),
    platformKey: detectedPlatformKey,
    intentKey: detectedIntentKey,
    learningStage
  };
  const overrides = mergeManualTrainingOverride(Array.isArray(existing?.manualOverrides) ? existing.manualOverrides : [], override).slice(0, 24);
  const nextHitCount = getManualOverrideTotalCount(overrides);
  const hasStableBase = Array.isArray(existing?.replySteps) && existing.replySteps.length;

  const skill = {
    id: existing?.id || `learned-${Date.now()}`,
    title: existing?.title || `自动学习：${prompt.slice(0, 18)}`,
    source: "learned",
    enabled: existing ? existing.enabled !== false : false,
    allowAutoReply: Boolean(existing?.allowAutoReply),
    noReply: false,
    priority: Math.max(Number(existing?.priority || 45), 45),
    hitCount: nextHitCount,
    platformKey: existing?.platformKey || detectedPlatformKey,
    intentKey: existing?.intentKey || detectedIntentKey,
    learningMode: "review_queue",
    learningBucketKey,
    learningStage,
    trainingStatus: "needs_optimization",
    keywords: sanitizeLearningKeywords([
      ...(existing?.keywords || []),
      ...extractLearningKeywords(prompt, {
        ...contextMeta,
        platformKey: detectedPlatformKey,
        intentKey: detectedIntentKey,
        learningStage
      })
    ], {
      ...contextMeta,
      platformKey: detectedPlatformKey,
      intentKey: detectedIntentKey,
      learningStage
    }, prompt),
    samples: uniqueSkillStrings([...(existing?.samples || []), prompt, ...overrides.map((item) => item.prompt)], 14),
    manualOverrides: overrides,
    lastManualOverrideAt: override.at,
    revisionCount: Number(existing?.revisionCount || 0) + 1,
    replySteps: hasStableBase ? existing.replySteps : steps,
    fallback: existing?.fallback || reply || ""
  };

  try {
    const response = await fetch("/local/reply-skills/learn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skill })
    });
    const payload = await response.json();
    if (response.ok && Array.isArray(payload.skills)) {
      state.replySkills = payload.skills;
      log("reply skill queued for training", { prompt, reply, images, hitCount: nextHitCount, learningBucketKey, learningStage });
    }
  } catch (error) {
    log("reply skill learn failed", { error: error.message, prompt });
  }
}

async function learnMatchedSkillOverride(skill, { prompt, reply, images, steps, latest, platformKey = "", intentKey = "" }) {
  const overrides = Array.isArray(skill.manualOverrides) ? [...skill.manualOverrides] : [];
  const latestKey = latest ? getMessageKey(latest, 0) : "";
  const learningStage = getLearningStageForMessage(latest);
  const imageKey = images.map((url) => normalizeImageUrl(url)).filter(Boolean).join("|");
  const duplicateIndex = overrides.findIndex((item) => (
    normalizeForMatch(item.prompt) === normalizeForMatch(prompt) &&
    normalizeForMatch(item.reply) === normalizeForMatch(reply) &&
    (Array.isArray(item.imageUrls) ? item.imageUrls.map((url) => normalizeImageUrl(url)).filter(Boolean).join("|") : "") === imageKey &&
    String(item.platformKey || "") === String(platformKey || "") &&
    String(item.intentKey || "") === String(intentKey || "") &&
    String(item.learningStage || "") === String(learningStage || "")
  ));
  const override = {
    at: new Date().toISOString(),
    prompt,
    reply,
    imageUrls: images,
    contactId: getContactId(state.activeContact),
    messageKey: latestKey,
    platformKey,
    intentKey,
    learningStage
  };

  if (duplicateIndex >= 0) {
    overrides[duplicateIndex] = {
      ...overrides[duplicateIndex],
      ...override,
      count: Number(overrides[duplicateIndex].count || 1) + 1
    };
  } else {
    overrides.unshift({ ...override, count: 1 });
  }

  const totalOverrideCount = overrides.reduce((sum, item) => sum + Number(item.count || 1), 0);
  const nextSkill = {
    ...skill,
    manualOverrides: overrides.slice(0, 24),
    lastManualOverrideAt: override.at,
    samples: [...new Set([...(skill.samples || []), prompt])].slice(0, 14),
    keywords: [...new Set([...(skill.keywords || []), ...extractLearningKeywords(prompt)])].slice(0, 24),
    revisionCount: Number(skill.revisionCount || 0) + 1,
    platformKey: skill.platformKey || platformKey,
    intentKey: skill.intentKey || intentKey,
    learningMode: "review_queue",
    learningStage: skill.learningStage || learningStage,
    trainingStatus: "needs_optimization"
  };

  try {
    await replaceReplySkill(nextSkill);
    log("matched reply skill learned", {
      skillId: skill.id,
      prompt,
      reply,
      images,
      overrideCount: totalOverrideCount,
      autoRevised: false
    });
    if (state.activeTool === "skill") renderToolContent();
  } catch (error) {
    log("matched reply skill learn failed", { error: error.message, skillId: skill.id, prompt });
  }
}

function findLearnedSkillForPrompt(prompt) {
  const platformKey = detectPlatformOrderNo(prompt).platformKey || detectOrderPlatformFromState() || "";
  const intentKey = detectSkillIntentKey(prompt) || "";
  const keywords = extractLearningKeywords(prompt).map(normalizeForMatch).filter(Boolean);
  if (!keywords.length) return null;
  const candidates = state.replySkills
    .filter((skill) => {
      if (!["learned", "manual"].includes(String(skill.source || ""))) return false;
      if (platformKey && getSkillPlatformKeys(skill).length && !getSkillPlatformKeys(skill).includes(platformKey)) return false;
      if (intentKey && getSkillIntentKeys(skill).length && !getSkillIntentKeys(skill).includes(intentKey)) return false;
      return true;
    })
    .map((skill) => {
      const haystack = normalizeForMatch([
        skill.title,
        ...(skill.keywords || []),
        ...(skill.samples || []),
        ...(Array.isArray(skill.manualOverrides) ? skill.manualOverrides.map((item) => item.prompt || "") : [])
      ].join("\n"));
      const keywordHits = keywords.filter((keyword) => keyword && haystack.includes(keyword)).length;
      let score = keywordHits * 16;
      if (platformKey && getSkillPlatformKeys(skill).includes(platformKey)) score += 24;
      if (intentKey && getSkillIntentKeys(skill).includes(intentKey)) score += 18;
      score += Math.min(18, getSkillOverrideCount(skill) * 3);
      return { skill, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || Number(b.skill.priority || 0) - Number(a.skill.priority || 0));
  return candidates[0]?.skill || null;
}

function extractLearningKeywords(text, contextMeta = {}) {
  const normalized = String(text || "").replace(/[，。！？、,.!?]/g, " ").trim();
  const pieces = normalized.split(/\s+/).filter((item) => item.length >= 2 && !isLikelyOrderNumberText(item));
  if (getOrderNumbersFromText(text).length) {
    return buildSemanticLearningKeywords(contextMeta, contextMeta.learningStage);
  }
  const fallback = normalized.length > 12 ? [normalized.slice(0, 12), normalized.slice(-8)] : [normalized];
  return uniqueSkillStrings(pieces.length ? pieces : fallback.filter((item) => !isLikelyOrderNumberText(item)), 8);
}

function compactInlineText(value, max = 60) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text || text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 3))}...`;
}

function isCurrentReplyEffectivelySameAsAppliedSuggestion(reply, images = []) {
  if (!state.lastAppliedSuggestionFingerprint) return false;
  const currentFingerprint = buildSuggestionFingerprint({
    steps: [
      reply ? { type: "text", content: reply } : null,
      ...images.map((url) => ({ type: "image", url }))
    ].filter(Boolean)
  });
  return Boolean(currentFingerprint) && currentFingerprint === state.lastAppliedSuggestionFingerprint;
}

function maskAiPayload(payload) {
  if (!payload || typeof payload !== "object") return payload;
  const clone = JSON.parse(JSON.stringify(payload));
  if (clone.apiKey) clone.apiKey = maskSecret(clone.apiKey);
  if (clone.key) clone.key = maskSecret(clone.key);
  return clone;
}

function maskSecret(value) {
  const text = String(value || "");
  if (text.length <= 12) return "***";
  return `${text.slice(0, 6)}...${text.slice(-4)}`;
}

function appendAiSuggestion(content) {
  appendAiSuggestions([normalizeSuggestion(content)]);
}

function appendAiSuggestions(contents, options = {}) {
  const suggestions = contents.map(normalizeSuggestion).filter((suggestion) => getSuggestionTextForComposer(suggestion) || suggestion.noReply);
  const suggestion = suggestions[0];
  if (!suggestion) return;
  state.aiSuggestions = suggestions.slice(0, 4);
  state.aiSuggestion = suggestion;
  state.lastSuggestionUsed = false;
  renderAiSuggestionCard();
  if (!options.silent) {
    toast(suggestion.noReply ? "已识别为无需回复的消息。" : "已生成推荐回复，可点击采用或发送。");
  }
  if (state.activeTool === "skill") renderToolContent();
}

function normalizeSuggestion(content) {
  return typeof content === "object"
    ? content
    : {
      type: "ai",
      title: "AI 推荐",
      content: String(content || "").trim(),
      steps: [{ type: "text", content: String(content || "").trim() }]
    };
}

function buildSuggestionFingerprint(source) {
  const steps = getSuggestionSteps(source).map((step) => ({
    type: step.type === "image" ? "image" : "text",
    value: step.type === "image"
      ? normalizeImageUrl(step.url || step.content || "")
      : String(step.content || "").trim()
  })).filter((step) => step.value);
  if (!steps.length) return "";
  return steps.map((step) => `${step.type}:${step.value}`).join("|");
}

function rememberAppliedSuggestionContext(suggestion, fingerprintSource = suggestion) {
  const latest = getLatestSkillTriggerMessage() || getLatestActionableInboundMessage();
  const promptKey = String(suggestion?.promptKey || (latest ? getMessageKey(latest, 0) : "") || "");
  const contextText = suggestion?.contextText || (latest ? getSkillMatchText(latest) : "");
  const contextMeta = collectSkillContextMeta(latest, contextText);
  state.lastAppliedSuggestionFingerprint = buildSuggestionFingerprint(fingerprintSource || suggestion);
  state.lastAppliedSuggestionSkillId = String(suggestion?.skillId || "");
  state.lastAppliedSuggestionPromptKey = promptKey;
  state.lastAppliedSuggestionContactId = String(getContactId(state.activeContact) || "");
  state.lastAppliedSuggestionAt = Date.now();
  state.lastAppliedSuggestionPlatformKey = suggestion?.platformKey || contextMeta.platformKey || "";
  state.lastAppliedSuggestionIntentKey = suggestion?.intentKey || contextMeta.intentKey || "";
}

function clearAppliedSuggestionContext() {
  state.lastAppliedSuggestionFingerprint = "";
  state.lastAppliedSuggestionSkillId = "";
  state.lastAppliedSuggestionPromptKey = "";
  state.lastAppliedSuggestionContactId = "";
  state.lastAppliedSuggestionAt = 0;
  state.lastAppliedSuggestionPlatformKey = "";
  state.lastAppliedSuggestionIntentKey = "";
}

function isAppliedSuggestionContextValid(latest, suggestion = null) {
  if (!latest) return false;
  const skillId = String(suggestion?.skillId || state.lastAppliedSuggestionSkillId || "");
  if (!skillId) return false;

  const activeContactId = String(getContactId(state.activeContact) || "");
  const appliedContactId = String(state.lastAppliedSuggestionContactId || "");
  if (appliedContactId && activeContactId && appliedContactId !== activeContactId) return false;

  const appliedAt = Number(state.lastAppliedSuggestionAt || 0);
  if (appliedAt && Date.now() - appliedAt > APPLIED_SUGGESTION_TTL_MS) return false;

  const latestKey = latest ? getMessageKey(latest, 0) : "";
  const promptKey = String(suggestion?.promptKey || state.lastAppliedSuggestionPromptKey || "");
  if (promptKey && latestKey && promptKey !== latestKey) return false;

  const contextText = suggestion?.contextText || getSkillMatchText(latest);
  const contextMeta = collectSkillContextMeta(latest, contextText);
  const platformKey = suggestion?.platformKey || state.lastAppliedSuggestionPlatformKey || "";
  const intentKey = suggestion?.intentKey || state.lastAppliedSuggestionIntentKey || "";
  if (platformKey && contextMeta.platformKey && platformKey !== contextMeta.platformKey) return false;
  if (intentKey && contextMeta.intentKey && intentKey !== contextMeta.intentKey) return false;

  return true;
}

function useAiSuggestion(suggestion = state.aiSuggestion) {
  if (!suggestion) {
    toast("还没有 AI 推荐内容。", true);
    return;
  }
  if (suggestion.noReply) {
    toast("这条推荐判断为无需回复。", true);
    return;
  }
  if (suggestion.loading) {
    toast("文案还在优化中，稍等一下。", true);
    return;
  }
  const text = getSuggestionTextForComposer(suggestion).replace(/^建议回复：?/, "");
  const inlineImages = suggestion.keepDraftImages && el.replyText
    ? [...el.replyText.querySelectorAll(".inline-draft-image")]
    : [];
  setReplyTextContent(escapeHtml(text));
  if (inlineImages.length && el.replyText) {
    inlineImages.forEach((node) => el.replyText.appendChild(node));
  }
  state.lastSuggestionUsed = true;
  rememberAppliedSuggestionContext(suggestion, {
    steps: getSuggestionSteps(suggestion).filter((step) => step.type !== "image")
  });
  el.replyText.focus();
}

function clearAiSuggestion() {
  state.aiSuggestion = null;
  state.aiSuggestions = [];
  state.aiIntentLabel = "";
  state.lastSuggestionUsed = false;
  clearAppliedSuggestionContext();
  renderAiSuggestionCard();
}

function getSuggestionTextForComposer(suggestion) {
  const steps = getSuggestionSteps(suggestion).filter((step) => step.type !== "image");
  return steps.map((step) => step.content || "").filter(Boolean).join("\n\n");
}

async function sendCurrentSuggestion() {
  const suggestion = state.aiSuggestion;
  if (!suggestion) {
    toast("还没有可发送的推荐。", true);
    return;
  }
  if (suggestion.noReply) {
    toast("这条消息识别为无需回复，不会自动发送。", true);
    return;
  }
  if (suggestion.loading) {
    toast("文案还在优化中，稍等一下。", true);
    return;
  }
  if (suggestion.keepDraftImages) {
    useAiSuggestion(suggestion);
    await sendText();
    return;
  }
  await sendSuggestionSteps(suggestion);
}

function toggleAiCopilotCollapse() {
  state.aiCopilotCollapsed = !state.aiCopilotCollapsed;
  try {
    localStorage.setItem("youchat.ai.copilotCollapsed", state.aiCopilotCollapsed ? "true" : "false");
  } catch {}
  renderAiSuggestionCard();
}

function renderAiSuggestionCard() {
  if (!el.aiSuggestionCard) return;
  const shouldKeepMessageBottom = isNearBottom(el.messageList);
  const suggestions = state.aiSuggestions.length ? state.aiSuggestions : state.aiSuggestion ? [state.aiSuggestion] : [];
  const hasSuggestion = Boolean(suggestions.length);
  const activeSuggestion = hasSuggestion
    ? (suggestions.includes(state.aiSuggestion) ? state.aiSuggestion : suggestions[0])
    : null;
  if (hasSuggestion && activeSuggestion !== state.aiSuggestion) {
    state.aiSuggestion = activeSuggestion;
  }
  const sendDisabled = state.sendingMessage || !hasSuggestion || Boolean(activeSuggestion?.noReply) || Boolean(activeSuggestion?.loading);
  const collapsed = Boolean(state.aiCopilotCollapsed);
  el.aiSuggestionCard.classList.toggle("is-hidden", !hasSuggestion);
  el.aiSuggestionCard.classList.toggle("is-single", suggestions.length === 1);
  el.aiSuggestionCard.classList.toggle("is-multiple", suggestions.length > 1);
  el.aiSuggestionCard.classList.toggle("is-no-reply", Boolean(activeSuggestion?.noReply));
  el.aiSuggestionCard.classList.toggle("is-optimize", activeSuggestion?.type === "optimize");
  el.aiSuggestionCard.classList.toggle("is-loading", Boolean(activeSuggestion?.loading));
  el.aiSuggestionCard.classList.toggle("is-collapsed", collapsed);
  el.useAi.disabled = !hasSuggestion;
  el.sendAiSuggestion.disabled = sendDisabled;
  el.applyAiSuggestion.disabled = sendDisabled;
  if (el.toggleAiCopilotCollapse) {
    el.toggleAiCopilotCollapse.title = collapsed ? "展开完整推荐" : "折叠为单行";
    el.toggleAiCopilotCollapse.setAttribute("aria-expanded", collapsed ? "false" : "true");
  }
  if (el.refreshAiSuggestion) {
    el.refreshAiSuggestion.disabled = state.aiGenerating || !state.aiEnabled || !hasSuggestion;
    el.refreshAiSuggestion.textContent = state.aiGenerating ? "生成中" : "换一换";
  }
  el.aiSuggestionCard.querySelectorAll(".ai-collapsed-actions button").forEach((button) => {
    button.disabled = sendDisabled;
  });
  if (hasSuggestion) {
    el.useAi.disabled = sendDisabled;
    el.sendAiSuggestion.disabled = sendDisabled;
    el.applyAiSuggestion.disabled = sendDisabled;
    el.aiSuggestionTitle.textContent = getSuggestionPanelTitle(activeSuggestion);
    if (el.aiIntentBadge) {
      const intentLabel = state.aiIntentLabel || "";
      el.aiIntentBadge.textContent = intentLabel;
      el.aiIntentBadge.classList.toggle("is-hidden", !intentLabel);
    }
    if (el.aiSuggestionTabs) {
      el.aiSuggestionTabs.classList.toggle("is-hidden", suggestions.length <= 1);
      el.aiSuggestionTabs.innerHTML = suggestions.length > 1
        ? suggestions.map((suggestion, index) => `
          <button type="button" role="tab" aria-selected="${suggestion === activeSuggestion ? "true" : "false"}" class="ai-suggestion-tab ${suggestion === activeSuggestion ? "is-active" : ""}" data-suggestion-tab="${index}">${index + 1}${suggestion.style ? `·${escapeHtml(suggestion.style)}` : ""}</button>
        `).join("")
        : "";
    }
    if (el.aiCollapsedPreview) {
      el.aiCollapsedPreview.textContent = formatSuggestionText(activeSuggestion).replace(/\s+/g, " ").trim();
    }
    el.aiSuggestionText.innerHTML = suggestions.map((suggestion, index) => `
      <article class="ai-suggestion-option ${suggestion === activeSuggestion ? "is-active" : ""} ${suggestion.noReply ? "is-no-reply" : ""} ${suggestion.loading ? "is-loading" : ""}" data-suggestion-index="${index}">
        <div class="ai-suggestion-copy" data-suggestion-copy-apply="${index}" title="${suggestion.noReply || suggestion.loading ? "" : "点击将此回复填入输入框"}">
          <p>${suggestions.length === 1 && suggestion.style ? `<span class="ai-style-pill">${escapeHtml(suggestion.style)}</span> ` : ""}${escapeHtml(formatSuggestionText(suggestion))}</p>
        </div>
        <div class="ai-suggestion-row-actions">
          ${suggestion.type === "optimize" && suggestion.skillId ? `<button class="mini-action primary" type="button" data-suggestion-action="update-skill" data-suggestion-index="${index}">更新话术</button>` : ""}
          <button class="mini-action" type="button" data-suggestion-action="apply" data-suggestion-index="${index}" ${suggestion.noReply || suggestion.loading ? "disabled" : ""}>填入</button>
          <button class="mini-action primary" type="button" data-suggestion-action="send" data-suggestion-index="${index}" ${suggestion.noReply || suggestion.loading ? "disabled" : ""}>发送</button>
        </div>
      </article>
    `).join("");
  } else {
    if (el.aiSuggestionTabs) {
      el.aiSuggestionTabs.classList.add("is-hidden");
      el.aiSuggestionTabs.innerHTML = "";
    }
    if (el.aiCollapsedPreview) {
      el.aiCollapsedPreview.textContent = "";
    }
    if (el.aiSuggestionText) {
      el.aiSuggestionText.innerHTML = "";
    }
  }
  if (shouldKeepMessageBottom) {
    requestAnimationFrame(() => scheduleMessageListBottom());
  }
}

function scheduleWithdrawRiskScan(options = {}) {
  const contactId = String(getContactId(state.activeContact) || "");
  if (!contactId) {
    state.withdrawRisk = {
      contactId: "",
      loading: false,
      signal: null,
      checkedAt: 0,
      error: ""
    };
    renderWithdrawRiskSignal();
    return;
  }

  const canUseCached = !options.deep
    && state.withdrawRisk.contactId === contactId
    && state.withdrawRisk.checkedAt
    && Date.now() - Number(state.withdrawRisk.checkedAt) < WITHDRAW_REFUND_CACHE_MS;
  if (canUseCached) {
    renderWithdrawRiskSignal();
    return;
  }

  if (withdrawRiskScanTimer) window.clearTimeout(withdrawRiskScanTimer);
  state.withdrawRisk = {
    ...state.withdrawRisk,
    contactId,
    loading: true,
    error: ""
  };
  renderWithdrawRiskSignal();

  withdrawRiskScanTimer = window.setTimeout(() => {
    runWithdrawRiskScan(options).catch((error) => {
      const activeId = String(getContactId(state.activeContact) || "");
      if (activeId !== contactId) return;
      state.withdrawRisk = {
        contactId,
        loading: false,
        signal: buildWithdrawSafeSignal({ error: error.message }),
        checkedAt: Date.now(),
        error: error.message
      };
      renderWithdrawRiskSignal();
      log("withdraw risk scan failed", { source: options.source || "", error: error.message });
    });
  }, options.delay ?? 220);
}

async function runWithdrawRiskScan(options = {}) {
  const contact = state.activeContact;
  const contactId = String(getContactId(contact) || "");
  if (!contactId) return;
  const token = ++withdrawRiskScanToken;
  const messages = await collectWithdrawRiskMessages(contact, options);
  if (token !== withdrawRiskScanToken) return;
  if (String(getContactId(state.activeContact) || "") !== contactId) return;
  const signal = applyInsightDismissal(buildWithdrawInsightSignal(messages, contact), contact);
  state.contactInsights[contactId] = signal;
  state.withdrawRisk = {
    contactId,
    loading: false,
    signal,
    dismissOpen: false,
    checkedAt: Date.now(),
    error: ""
  };
  renderWithdrawRiskSignal();
  renderContacts();
}

async function collectWithdrawRiskMessages(contact, options = {}) {
  const contactId = String(getContactId(contact) || "");
  const cutoff = Date.now() - WITHDRAW_REFUND_LOOKBACK_MS;
  const messages = [];
  const addMessages = (items = []) => {
    items.filter(Boolean).forEach((item) => messages.push(item));
  };

  addMessages(state.messages);
  if (String(state.historyContactId || "") === contactId) addMessages(state.historyMessages);
  if (Array.isArray(contact?.records)) addMessages(contact.records);

  if (!options.deep) return mergeMessages(messages);

  let cursor = "";
  for (let page = 1; page <= WITHDRAW_REFUND_MAX_SCAN_PAGES; page += 1) {
    let result;
    try {
      result = await fetchMessagePage(contact, page, WITHDRAW_REFUND_SCAN_PAGE_SIZE, { endTime: cursor });
    } catch (error) {
      if (messages.length) {
        log("withdraw risk scan fallback to loaded messages", { page, error: error.message });
        break;
      }
      throw error;
    }
    const records = result.records || [];
    if (!records.length) break;
    addMessages(records);

    const merged = mergeMessages(records);
    const oldest = merged[0];
    cursor = getMessageCursorTime(oldest);
    const oldestTime = getMessageTimeValue(oldest);
    if (!cursor) break;
    if (oldestTime && oldestTime < cutoff) break;
    if (records.length < WITHDRAW_REFUND_SCAN_PAGE_SIZE) break;
  }

  return mergeMessages(messages);
}

function buildWithdrawInsightSignal(messages = [], contact = state.activeContact) {
  const merged = mergeMessages(messages).filter((message) => getMessageTimeValue(message) > 0);
  const lastSuccessAt = getLastWithdrawSuccessTime(merged);
  const cutoff = Math.max(Date.now() - WITHDRAW_REFUND_LOOKBACK_MS, lastSuccessAt || 0);
  const windowMessages = merged.filter((message) => getMessageTimeValue(message) >= cutoff);
  const failures = windowMessages.filter(isWithdrawRefundBlockMessage);
  const failureCount = failures.length;
  const customerQuestions = windowMessages.filter(isWithdrawQuestionMessage);
  const emotion = analyzeCustomerUrgency(windowMessages);
  const resolution = detectInsightResolution(windowMessages);
  const latestSignalAt = Math.max(
    failures.reduce((max, message) => Math.max(max, getMessageTimeValue(message)), 0),
    customerQuestions.reduce((max, message) => Math.max(max, getMessageTimeValue(message)), 0),
    emotion.lastAt || 0
  );
  if (resolution && latestSignalAt && resolution.time >= latestSignalAt) {
    return buildWithdrawSafeSignal({
      emotion: { score: 0, reasons: [] },
      lastSuccessAt,
      resolvedText: "客户已回复理解，感知已缓和"
    });
  }

  if (failureCount >= WITHDRAW_REFUND_MIN_COUNT) {
    const probability = calculateWithdrawRiskProbability({
      failureCount,
      customerQuestionCount: customerQuestions.length,
      emotionScore: emotion.score,
      firstAt: getMessageTimeValue(failures[0]),
      lastAt: getMessageTimeValue(failures[failures.length - 1]),
      lastSuccessAt
    });
    const severity = probability >= 82 ? "danger" : probability >= 64 ? "warn" : "notice";
    return {
      kind: "withdraw_refund_block",
      severity,
      probability,
      count: failureCount,
      questionCount: customerQuestions.length,
      emotion,
      firstAt: getMessageTimeValue(failures[0]),
      lastAt: getMessageTimeValue(failures[failures.length - 1]),
      lastSuccessAt,
      windowDays: 3,
      sampleText: compactInlineText(failures[failures.length - 1]?.content || "", 90),
      copyText: buildWithdrawRiskCopy({
        contact,
        count: failureCount,
        questionCount: customerQuestions.length,
        probability,
        emotion,
        firstAt: getMessageTimeValue(failures[0]),
        lastAt: getMessageTimeValue(failures[failures.length - 1]),
        lastSuccessAt
      })
    };
  }

  if (emotion.score >= 42) {
    return {
      kind: "customer_urgency",
      severity: emotion.score >= 70 ? "warn" : "notice",
      probability: Math.min(78, Math.max(46, emotion.score)),
      count: failureCount,
      questionCount: customerQuestions.length,
      emotion,
      lastAt: emotion.lastAt || getMessageTimeValue(customerQuestions[customerQuestions.length - 1]),
      windowDays: 3,
      copyText: `客户可能有急躁追问，建议先安抚，再核实订单或提现状态。命中线索：${emotion.reasons.join("、") || "追问较多"}`
    };
  }

  return buildWithdrawSafeSignal({ emotion, lastSuccessAt });
}

function buildWithdrawSafeSignal(options = {}) {
  return {
    kind: "safe",
    severity: "ok",
    probability: 0,
    count: 0,
    questionCount: 0,
    emotion: options.emotion || { score: 0, reasons: [] },
    lastSuccessAt: options.lastSuccessAt || 0,
    error: options.error || "",
    resolvedText: options.resolvedText || "",
    copyText: options.error
      ? `AI感知扫描失败：${options.error}`
      : options.resolvedText || "AI感知：暂无异常感知，按客户当前需求正常接待即可。"
  };
}

function loadInsightDismissals() {
  try {
    const parsed = JSON.parse(localStorage.getItem(INSIGHT_DISMISS_STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function persistInsightDismissals() {
  const now = Date.now();
  const entries = Object.entries(state.insightDismissals || {})
    .filter(([, value]) => Number(value?.expiresAt || 0) > now)
    .slice(-500);
  state.insightDismissals = Object.fromEntries(entries);
  localStorage.setItem(INSIGHT_DISMISS_STORAGE_KEY, JSON.stringify(state.insightDismissals));
}

function getInsightDismissKey(contact = state.activeContact) {
  const contactId = getContactId(contact);
  return contactId ? String(contactId) : "";
}

function getInsightSignalTime(signal) {
  return Math.max(
    Number(signal?.lastAt || 0),
    Number(signal?.firstAt || 0),
    Number(signal?.emotion?.lastAt || 0),
    0
  );
}

function applyInsightDismissal(signal, contact = state.activeContact) {
  if (!signal || signal.kind === "safe") return signal;
  const key = getInsightDismissKey(contact);
  const dismissal = key ? state.insightDismissals[key] : null;
  if (!dismissal) return signal;
  if (Number(dismissal.expiresAt || 0) <= Date.now()) {
    delete state.insightDismissals[key];
    persistInsightDismissals();
    return signal;
  }
  const signalTime = getInsightSignalTime(signal);
  if (signalTime && signalTime > Number(dismissal.dismissedAt || 0)) return signal;
  return buildDismissedInsightSignal(dismissal, signal);
}

function buildDismissedInsightSignal(dismissal = {}, original = null) {
  const resolved = dismissal.action === "resolved";
  return {
    kind: "safe",
    severity: "ok",
    probability: 0,
    count: 0,
    questionCount: 0,
    emotion: { score: 0, reasons: [] },
    dismissed: true,
    dismissedAction: dismissal.action || "",
    originalKind: original?.kind || dismissal.kind || "",
    resolvedText: resolved ? "本次感知已标记解决" : "本次感知已忽略",
    copyText: resolved ? "AI感知：本次风险已标记解决。" : "AI感知：本次风险已忽略。"
  };
}

function setActiveInsightDismissal(action) {
  const contact = state.activeContact;
  const contactId = getInsightDismissKey(contact);
  const signal = state.withdrawRisk.signal;
  if (!contactId || !signal || signal.kind === "safe") return;
  const dismissedAt = Date.now();
  state.insightDismissals[contactId] = {
    action,
    kind: signal.kind,
    dismissedAt,
    signalTime: getInsightSignalTime(signal),
    expiresAt: dismissedAt + INSIGHT_DISMISS_TTL_MS
  };
  persistInsightDismissals();
  const nextSignal = buildDismissedInsightSignal(state.insightDismissals[contactId], signal);
  state.withdrawRisk = {
    ...state.withdrawRisk,
    signal: nextSignal,
    dismissOpen: false,
    checkedAt: Date.now()
  };
  state.contactInsights[contactId] = nextSignal;
  renderWithdrawRiskSignal();
  renderContacts();
  toast(action === "resolved" ? "已标记为解决，紧急度已降低。" : "已忽略本次感知，紧急度已降低。");
}

function getLastWithdrawSuccessTime(messages = []) {
  return messages.reduce((latest, message) => {
    if (!isWithdrawSuccessMessage(message)) return latest;
    return Math.max(latest, getMessageTimeValue(message));
  }, 0);
}

function isWithdrawRefundBlockMessage(message) {
  if (message?.direction === "incoming" && !message?.isSystemNotice) return false;
  const text = normalizeWithdrawText(message?.content || "");
  if (!text) return false;
  const hasWithdraw = /(提现|提取|提出来|提不了|微信提现)/.test(text);
  const hasRefundIssue = /(退货|退款|换货|维权|售后)/.test(text);
  const hasBlock = /(暂缓|阻止|不能|无法|存在|申请中|未完成|卡住|解除|完成后|12h|12小时)/.test(text);
  return hasWithdraw && hasRefundIssue && hasBlock;
}

function isWithdrawSuccessMessage(message) {
  const text = normalizeWithdrawText(message?.content || "");
  if (!text) return false;
  if (isWithdrawRefundBlockMessage(message)) return false;
  return /(提现|提取|转出).{0,12}(成功|到账|打款|已完成|完成|已处理)|(?:成功|到账|打款|已完成|完成|已处理).{0,12}(提现|提取|转出)/.test(text);
}

function isWithdrawQuestionMessage(message) {
  if (!message || message.direction === "outgoing" || message.direction === "ai") return false;
  const text = normalizeWithdrawText(message.content || "");
  if (!text) return false;
  return /(提现|提取|钱|余额|账户|到账|维权|退款|退货).{0,16}(为什么|为啥|咋|怎么|什么情况|啥情况|不行|不了|失败|还没|一直|又|多久|问号|\?)|(?:为什么|为啥|咋|怎么|什么情况|啥情况|不行|不了|失败|还没|一直|又|多久|\?).{0,16}(提现|提取|钱|余额|到账|维权|退款|退货)/.test(text);
}

function analyzeCustomerUrgency(messages = []) {
  let score = 0;
  let lastAt = 0;
  const reasons = new Set();
  const inbound = messages.filter((message) => message && message.direction === "incoming" && !message.isSystemNotice);
  inbound.forEach((message) => {
    const text = normalizeWithdrawText(message.content || "");
    if (!text) return;
    let hit = false;
    if (/(急|赶紧|快点|马上|立刻|等不及|着急)/.test(text)) {
      score += 24;
      reasons.add("急躁催促");
      hit = true;
    }
    if (/(怎么回事|什么情况|为啥|为什么|咋回事|咋还|到底|搞什么|无语)/.test(text)) {
      score += 18;
      reasons.add("疑问追问");
      hit = true;
    }
    if (/(一直|又|多次|几天|好几天|反复|还不行|还是不行|还没好)/.test(text)) {
      score += 16;
      reasons.add("反复遇到");
      hit = true;
    }
    if (/(投诉|生气|骗人|不处理|没人管)/.test(text)) {
      score += 30;
      reasons.add("投诉倾向");
      hit = true;
    }
    if (/[?？]{2,}|[!！]{2,}/.test(String(message.content || ""))) {
      score += 12;
      reasons.add("连续标点");
      hit = true;
    }
    if (hit) lastAt = Math.max(lastAt, getMessageTimeValue(message));
  });

  return {
    score: Math.min(100, score),
    lastAt,
    reasons: [...reasons].slice(0, 4)
  };
}

function detectInsightResolution(messages = []) {
  const ordered = mergeMessages(messages).filter((message) => getMessageTimeValue(message) > 0);
  let lastSoothingAt = 0;
  for (const message of ordered) {
    const time = getMessageTimeValue(message);
    if (isSoothingOutgoingMessage(message)) {
      lastSoothingAt = Math.max(lastSoothingAt, time);
      continue;
    }
    if (lastSoothingAt && time >= lastSoothingAt && isCustomerReliefMessage(message)) {
      return { time, message };
    }
  }
  return null;
}

function isSoothingOutgoingMessage(message) {
  if (!message || (message.direction !== "outgoing" && message.direction !== "ai")) return false;
  const text = normalizeWithdrawText(message.content || "");
  if (!text) return false;
  return /(别急|别着急|不要着急|稍等|我帮|帮你|帮您|核实|处理|看一下|查一下|放心|理解|抱歉|不好意思|辛苦|给你看|给您看)/.test(text);
}

function isCustomerReliefMessage(message) {
  if (!message || message.direction !== "incoming" || message.isSystemNotice) return false;
  const text = normalizeWithdrawText(message.content || "");
  if (!text) return false;
  if (/(为什么|为啥|怎么|咋|什么情况|不行|不了|失败|还没|一直|\?|？|急|投诉|骗人)/.test(text)) return false;
  return /^(好|好的|行|可以|嗯|恩|哦|OK|ok|知道了|明白了|理解|谢谢|感谢|辛苦了|麻烦了|收到|那行|可以的)$/.test(text)
    || /(谢谢|感谢|辛苦|明白|理解|知道了|好的|可以了|行了)/.test(text);
}

function calculateWithdrawRiskProbability(input = {}) {
  const countScore = Math.min(48, Number(input.failureCount || 0) * 16);
  const questionScore = Math.min(20, Number(input.customerQuestionCount || 0) * 8);
  const emotionScore = Math.min(18, Math.round(Number(input.emotionScore || 0) * 0.22));
  const span = Number(input.lastAt || 0) - Number(input.firstAt || 0);
  const spanScore = span > 18 * 60 * 60 * 1000 ? 8 : span > 3 * 60 * 60 * 1000 ? 4 : 0;
  const recentScore = Date.now() - Number(input.lastAt || 0) < 24 * 60 * 60 * 1000 ? 6 : 0;
  const resetPenalty = input.lastSuccessAt && Number(input.lastSuccessAt) > Number(input.firstAt || 0) ? 10 : 0;
  return Math.max(0, Math.min(96, 28 + countScore + questionScore + emotionScore + spanScore + recentScore - resetPenalty));
}

function normalizeWithdrawText(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, "")
    .replace(/提[现現]/g, "提现")
    .replace(/维[权權]/g, "维权")
    .replace(/退[款款讯]/g, "退款");
}

function getMessageTimeValue(message) {
  return getTimeValue(message?.sortTime || message?.sendTime || message?.createDate || message?.createTime || message?.time || message?.id || "");
}

function buildWithdrawRiskCopy(input = {}) {
  const lines = [
    "AI感知：用户可能遇到订单维权/退款结案状态未同步，导致提现反复被暂缓。",
    `近3天命中次数：${input.count || 0} 次`,
    `客户追问线索：${input.questionCount || 0} 条`,
    `成立概率：${input.probability || 0}%`
  ];
  if (input.emotion?.reasons?.length) lines.push(`情绪线索：${input.emotion.reasons.join("、")}`);
  if (input.firstAt) lines.push(`首次命中：${formatTime(input.firstAt)}`);
  if (input.lastAt) lines.push(`最近命中：${formatTime(input.lastAt)}`);
  if (input.lastSuccessAt) lines.push(`最近成功提现后重新计数：${formatTime(input.lastSuccessAt)}`);
  const userName = getContactDisplayName(input.contact || state.activeContact);
  if (userName) lines.unshift(`客户：${userName}`);
  return lines.join("\n");
}

function renderWithdrawRiskSignal() {
  if (!el.withdrawRiskSignal) return;
  const contactId = String(getContactId(state.activeContact) || "");
  if (!contactId) {
    el.withdrawRiskSignal.className = "withdraw-risk-signal is-hidden";
    el.withdrawRiskSignal.innerHTML = "";
    return;
  }

  const insight = state.withdrawRisk.signal;
  if (
    !insight
    || (state.withdrawRisk.loading && !insight)
    || insight.kind === "safe"
    || insight.dismissed
    || (!insight.error && (!insight.severity || insight.severity === "ok"))
  ) {
    el.withdrawRiskSignal.className = "withdraw-risk-signal is-hidden";
    el.withdrawRiskSignal.innerHTML = "";
    return;
  }

  const severityClass = `is-${insight.severity || "ok"}`;
  const text = getWithdrawRiskSignalText(insight);
  const canOpenOrders = insight.kind === "withdraw_refund_block";
  const canDismiss = insight.kind !== "safe" && !insight.dismissed;
  el.withdrawRiskSignal.className = `withdraw-risk-signal ${severityClass}`;
  el.withdrawRiskSignal.innerHTML = `
    <strong>AI感知</strong>
    <span title="${escapeAttr(text)}">${escapeHtml(text)}</span>
    ${canOpenOrders ? '<button type="button" data-withdraw-risk-action="orders">定位异常单</button>' : ""}
    ${canDismiss ? '<button type="button" data-withdraw-risk-action="dismiss-toggle">消除</button>' : ""}
    ${canDismiss && state.withdrawRisk.dismissOpen ? `
      <span class="withdraw-dismiss-actions">
        <button type="button" data-withdraw-risk-action="dismiss-ignore">忽略</button>
        <button type="button" data-withdraw-risk-action="dismiss-resolved">已解决</button>
      </span>
    ` : ""}
  `;
}

function getWithdrawRiskSignalText(insight) {
  if (!insight) return "";
  if (insight.kind === "withdraw_refund_block") {
    const emotion = insight.emotion?.reasons?.length ? `，${insight.emotion.reasons.join("、")}` : "";
    return `用户近3天提现被维权/退款拦截 ${insight.count} 次，疑似订单结案未同步，概率 ${insight.probability}%${emotion}`;
  }
  if (insight.kind === "customer_urgency") {
    const reason = insight.emotion?.reasons?.join("、") || "多次追问";
    return `客户可能有急躁情绪，${reason}，建议先安抚再核实`;
  }
  if (insight.error) return `扫描失败：${insight.error}`;
  if (insight.resolvedText) return insight.resolvedText;
  return "暂无异常感知，正常接待即可";
}

function handleWithdrawRiskSignalClick(event) {
  const actionTarget = event.target.closest("[data-withdraw-risk-action]");
  const action = actionTarget?.dataset.withdrawRiskAction || "";
  if (action === "dismiss-toggle") {
    state.withdrawRisk.dismissOpen = !state.withdrawRisk.dismissOpen;
    renderWithdrawRiskSignal();
    return;
  }
  if (action === "dismiss-ignore") {
    setActiveInsightDismissal("ignored");
    return;
  }
  if (action === "dismiss-resolved") {
    setActiveInsightDismissal("resolved");
    return;
  }
  if (action === "orders") {
    openAbnormalOrdersView();
  }
}

function getSuggestionPanelTitle(suggestion) {
  if (!suggestion) return "AI 推荐";
  if (suggestion.type === "optimize") return "文字优化";
  if (suggestion.type === "skill") return "话术匹配";
  return "AI 副驾";
}

function handleAiSuggestionClick(event) {
  const tab = event.target.closest("[data-suggestion-tab]");
  if (tab) {
    state.aiSuggestion = state.aiSuggestions[Number(tab.dataset.suggestionTab)] || state.aiSuggestion;
    renderAiSuggestionCard();
    return;
  }
  const headBtn = event.target.closest("[data-suggestion-head-action]");
  if (headBtn) {
    if (headBtn.dataset.suggestionHeadAction === "apply") useAiSuggestion(state.aiSuggestion);
    else if (headBtn.dataset.suggestionHeadAction === "send") sendCurrentSuggestion();
    return;
  }
  if (event.target.closest("#aiCollapsedPreview")) {
    if (!window.getSelection()?.toString() && state.aiSuggestion && !state.aiSuggestion.noReply && !state.aiSuggestion.loading) {
      useAiSuggestion(state.aiSuggestion);
    }
    return;
  }
  const target = event.target.closest("[data-suggestion-action]");
  if (!target) {
    const copyArea = event.target.closest("[data-suggestion-copy-apply]");
    if (copyArea && !event.target.closest("button") && !window.getSelection()?.toString()) {
      const suggestion = state.aiSuggestions[Number(copyArea.dataset.suggestionCopyApply)] || state.aiSuggestion;
      state.aiSuggestion = suggestion;
      renderAiSuggestionCard();
      if (suggestion && !suggestion.noReply && !suggestion.loading) {
        useAiSuggestion(suggestion);
      }
      return;
    }
    const option = event.target.closest("[data-suggestion-index]");
    if (option) {
      state.aiSuggestion = state.aiSuggestions[Number(option.dataset.suggestionIndex)] || state.aiSuggestion;
      renderAiSuggestionCard();
    }
    return;
  }
  const suggestion = state.aiSuggestions[Number(target.dataset.suggestionIndex)] || state.aiSuggestion;
  state.aiSuggestion = suggestion;
  renderAiSuggestionCard();
  if (target.dataset.suggestionAction === "apply") {
    useAiSuggestion(suggestion);
  } else if (target.dataset.suggestionAction === "send") {
    if (suggestion.keepDraftImages) {
      useAiSuggestion(suggestion);
      sendText();
    } else {
      sendSuggestionSteps(suggestion);
    }
  } else if (target.dataset.suggestionAction === "update-skill") {
    updateSkillFromSuggestion(suggestion);
  }
}

function formatSuggestionText(suggestion) {
  if (!suggestion) return "";
  if (suggestion.noReply) return suggestion.reason || "这类消息不需要回复。";
  const steps = getSuggestionSteps(suggestion);
  if (!steps.length) return suggestion.content || "";
  if (steps.length === 1 && steps[0].type !== "image") return steps[0].content || suggestion.content || "";
  return steps.map((step, index) => {
    if (step.type === "image") return `${index + 1}. [图片] ${step.label || step.url || ""}`;
    return `${index + 1}. ${step.content || ""}`;
  }).join("\n");
}

function getSuggestionSteps(suggestion) {
  if (!suggestion) return [];
  if (Array.isArray(suggestion.steps)) return suggestion.steps;
  if (Array.isArray(suggestion.replySteps)) return suggestion.replySteps;
  return suggestion.content ? [{ type: "text", content: suggestion.content }] : [];
}

async function loadFaq() {
  state.faqKeyword = state.faqKeyword ?? "";
  state.faqLoading = true;
  if (state.activeTool === "quick") renderToolContent();
  try {
    if (!state.faqCategories.length) {
      await loadFaqCategories();
    }
    const selectedCategory = getActiveFaqCategory();
    const payload = await api("/Faq/GetPageList", {
      talkTypeId: selectedCategory?.value || "",
      current: state.faqPage,
      size: 30,
      keyWord: state.faqKeyword
    });
    state.faqs = getRecords(payload).map(normalizeFaq);
    state.faqTotal = getTotal(payload);
    if (state.activeTool === "quick") renderToolContent();
  } catch (error) {
    state.faqs = [];
    state.faqTotal = 0;
    if (state.activeTool === "quick") renderToolContent();
    toast(`快捷回复接口失败：${error.message}`, true);
  } finally {
    state.faqLoading = false;
    if (state.activeTool === "quick") renderToolContent();
  }
}

async function loadFaqCategories() {
  const payload = await api("/Faq/GetTypeList", {});
  const records = getRecords(payload).map((item, index) => ({
    value: firstValue(item.idStr, item.id, item.talkTypeId, item.value, ""),
    label: item.name || item.typeName || item.label || `分类 ${index + 1}`
  })).filter((item) => item.value);

  state.faqCategories = records.length ? records : [...DEFAULT_FAQ_CATEGORIES];
  if (!state.faqCategory || !state.faqCategories.some((item) => String(item.value) === String(state.faqCategory))) {
    state.faqCategory = state.faqCategories[0]?.value || "";
  }
}

function getFaqCategories() {
  return state.faqCategories.length ? state.faqCategories : DEFAULT_FAQ_CATEGORIES;
}

function getActiveFaqCategory() {
  return getFaqCategories().find((item) => String(item.value) === String(state.faqCategory)) || getFaqCategories()[0] || null;
}

function normalizeFaq(item, index) {
  return {
    ...item,
    id: item.id || item.talkId || `faq-${index}`,
    title: item.talkTitle || item.title || item.name || item.question || "快捷回复",
    content: item.talkContent || item.content || item.answer || item.reply || item.text || ""
  };
}

async function loadOrders(page = 1) {
  const userName = getContactUserName(state.activeContact);
  if (!userName) {
    state.orders = [];
    state.orderTotal = 0;
    state.orderPage = 1;
    renderToolContent();
    return;
  }

  try {
    const payload = await api("/Order/GetPageList", {
      userName,
      orderType: state.orderType,
      orderDeviceType: state.orderDeviceType,
      current: page,
      size: 10,
      keyword: state.orderKeyword,
      contactId: getContactId(state.activeContact)
    });
    const normalizedOrders = getRecords(payload).map((row) => normalizeOrder({ orderType: state.orderType, ...row }));
    state.orders = normalizedOrders;
    state.orderTotal = getTotal(payload);
    state.orderPage = page;
    state.orderContactId = getContactId(state.activeContact);
    if (normalizedOrders.length && state.activeContact) {
      const existingCached = getOrderCacheForContact(state.activeContact)?.allOrders || [];
      storeOrderCacheForContact(state.activeContact, [...existingCached, ...normalizedOrders], ["youchat"]);
      renderMessagesPreservingScroll();
    }
    renderToolContent();
  } catch (error) {
    state.orders = [];
    state.orderTotal = 0;
    renderToolContent();
    toast(`订单接口失败：${error.message}`, true);
  }
}

async function loadContactInfo() {
  const contactId = getContactId(state.activeContact);
  if (!contactId) {
    state.contactInfo = null;
    state.contactInfoContactId = null;
    renderToolContent();
    return;
  }

  try {
    const payload = await api("/Contact/GetContactInfo", { contactId });
    state.contactInfo = getData(payload) || null;
    state.contactInfoContactId = contactId;
    const avatarChanged = syncActiveContactFromInfo(state.contactInfo);
    if (avatarChanged) {
      renderContacts();
      renderMessagesPreservingScroll();
    }
    renderActive();
    renderToolContent();
  } catch (error) {
    state.contactInfo = null;
    state.contactInfoContactId = null;
    renderActive();
    renderToolContent();
    toast(`用户信息接口失败：${error.message}`, true);
  }
}

async function loadAccountDetails(page = 1) {
  const userName = getContactUserName(state.activeContact);
  if (!userName) {
    state.accountDetails = [];
    state.accountDetailsUserName = "";
    state.accountDetailTotal = 0;
    state.accountDetailPage = 1;
    renderToolContent();
    return;
  }

  try {
    const payload = await api("/Order/GetAccDetailPageList", {
      userName,
      current: page,
      size: DETAIL_PAGE_SIZE
    });
    state.accountDetails = getRecords(payload).map(normalizeAccountDetail);
    state.accountDetailsUserName = userName;
    state.accountDetailTotal = getTotal(payload);
    state.accountDetailPage = page;
    renderToolContent();
  } catch (error) {
    state.accountDetails = [];
    state.accountDetailsUserName = userName;
    state.accountDetailTotal = 0;
    renderToolContent();
    toast(`账户明细接口失败：${error.message}`, true);
  }
}

async function loadHistoryMessages(page = 1, mode = "replace", options = {}) {
  const contact = state.activeContact;
  const contactId = getContactId(contact);
  if (!contactId) {
    state.historyMessages = [];
    state.historyContactId = null;
    state.historyPage = 1;
    state.historyTotal = 0;
    state.historyHasMore = false;
    renderToolContent();
    return;
  }

  const historyList = el.toolContent.querySelector("[data-history-list]");
  const previousScrollHeight = historyList?.scrollHeight || 0;
  const previousScrollTop = historyList?.scrollTop || 0;
  const wasNearBottom = isNearBottom(historyList);
  const previousHasMore = state.historyHasMore;
  const forceBottom = Boolean(options.forceBottom);
  const keepPosition = Boolean(options.keepPosition);
  state.historyLoading = true;
  if (mode === "replace" && !state.historyMessages.length) renderToolContent();

  try {
    const result = await fetchMessagePage(contact, page, HISTORY_PAGE_SIZE, {
      endTime: page > 1 ? getMessageCursorTime(state.historyMessages[0]) : ""
    });
    if (String(getContactId(state.activeContact) || "") !== String(contactId)) {
      state.historyLoading = false;
      return;
    }
    const records = result.records;
    const previousCount = state.historyMessages.length;
    const shouldMerge = mode === "append" || mode === "merge";
    const nextMessages = shouldMerge ? mergeMessages([...state.historyMessages, ...records]) : mergeMessages(records);
    state.historyMessages = nextMessages;
    state.historyContactId = contactId;
    state.historyPage = mode === "merge" ? Math.max(state.historyPage || 1, page) : page;
    state.historyTotal = result.total || 0;
    state.historyHasMore = getPagedHasMore({
      mode,
      records,
      pageSize: HISTORY_PAGE_SIZE,
      total: result.total,
      previousHasMore,
      previousCount,
      nextCount: nextMessages.length
    });
  } catch (error) {
    if (page === 1 && mode !== "merge") {
      state.historyMessages = [];
      state.historyContactId = contactId;
      state.historyTotal = 0;
    }
    state.historyHasMore = mode === "merge" ? previousHasMore : false;
    toast(`聊天记录接口失败：${error.message}`, true);
  } finally {
    state.historyLoading = false;
    renderToolContent();
    scheduleWithdrawRiskScan({ deep: false, source: `history:${mode}` });
    const nextHistoryList = el.toolContent.querySelector("[data-history-list]");
    if (nextHistoryList) {
      if (mode === "append") {
        restorePrependScroll(nextHistoryList, previousScrollHeight, previousScrollTop, { watchImages: true });
      } else if (mode === "merge") {
        if (wasNearBottom) {
          scrollElementToBottom(nextHistoryList, { force: true, watchImages: true });
        } else {
          restoreScrollTop(nextHistoryList, previousScrollTop, { watchImages: true });
        }
      } else if (forceBottom || (!keepPosition && wasNearBottom)) {
        scrollElementToBottom(nextHistoryList, { force: true, watchImages: true });
      } else {
        restoreScrollTop(nextHistoryList, previousScrollTop, { watchImages: true });
      }
      bindHistoryAutoLoad();
    }
  }
}

function normalizeOrder(item) {
  const rawOrderNo = item.parentOrderNo || item.orderNo || item.orderId || item.id || "订单";
  const platformKey = getOrderPlatformKey(item.orderType ?? item.type)
    || detectPlatformKeyFromOrderName([item.platformName, item.platform, item.source, item.appName, item.shopType, item.orderSource, item.title, item.remark].filter(Boolean).join(" "))
    || inferOrderPlatformKey(rawOrderNo, { statePlatformKey: getOrderPlatformKey(state.orderType) })
    || getOrderPlatformKey(state.orderType);
  const rawStatus = item.rawStatus !== undefined && item.rawStatus !== null && item.rawStatus !== ""
    ? item.rawStatus
    : item.status;
  const normalized = {
    ...item,
    rawStatus,
    orderNo: rawOrderNo,
    parentOrderNo: item.parentOrderNo || rawOrderNo,
    childOrderNo: item.childOrderNo || "",
    detailLink: normalizeLinkUrl(item.detailLink || item.link || ""),
    status: [item.statusStr, item.reStatusStr].filter(Boolean).join("/") || item.statusName || item.status || "未知",
    amount: item.payment ?? item.amount ?? item.orderAmount ?? item.price ?? "-",
    income: item.commission ?? item.income ?? item.commissionAmount ?? "-",
    commissionRate: item.commissionRate ?? item.rate ?? "-",
    buyerRebate: item.reUserBal ?? item.rebate ?? item.rebateAmount ?? item.backAmount ?? "-",
    profit: item.profit ?? item.profitAmount ?? "-",
    title: item.title || item.goodsName || item.remark || "",
    imageUrl: item.imageUrl || item.img || "",
    platformKey,
    platformName: item.platformName || orderTypeLabel(item.orderType ?? item.type ?? state.orderType),
    createdAt: item.createdAt || formatUnixOrDate(item.createdt || item.createTime || item.createdAt || item.orderTime),
    paidAt: item.paidAt || formatUnixOrDate(item.paydt || item.payTime || item.paymentTime),
    flowAt: item.flowAt || formatUnixOrDate(item.accountdt || item.unfreezeTime || item.refundFinishTime || item.refundCreateTime),
    ym: item.ym || formatOrderYearMonth(item.createdt || item.createTime || item.orderTime || item.paydt),
    sortTimestamp: getTimeValue(item.paydt || item.createdt || item.createTime || item.createdAt || item.orderTime || 0),
    note: item.statusStr || item.remark || item.note || ""
  };
  normalized.anomaly = window.YouChatOrderAnomaly
    ? window.YouChatOrderAnomaly.classifyOrderAbnormality(normalized)
    : { abnormal: false, kind: "normal", severity: "ok", priority: 0, badgeLabel: "", blocksWithdraw: false, reason: "" };
  return normalized;
}

function normalizeAccountDetail(item) {
  return {
    ...item,
    id: item.id || "",
    balance: item.newBal ?? item.balance ?? item.amount ?? 0,
    integral: item.newInte ?? item.integral ?? 0,
    typeName: item.typeName || item.detailTypeName || item.remark || "-",
    date: formatDateOnly(item.createTime || item.createdAt || item.time || item.date)
  };
}

function usesInternalToolScroll(tab = state.activeTool) {
  return tab === "history" || tab === "skill" || tab === "quick" || tab === "campaign";
}

function setToolTab(tab, options = {}) {
  state.activeTool = tab;
  if (isMobileWorkbench()) setMobilePanel("tool");
  else if (isTabletWorkbench()) toggleToolDrawer(true);
  document.querySelectorAll("[data-tool-tab]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.toolTab === tab);
  });
  const usesInternalScroll = usesInternalToolScroll(tab);
  el.toolContent?.classList.toggle("is-history-tool", tab === "history");
  el.toolContent?.classList.toggle("is-compact-tool", !usesInternalScroll);
  el.toolContent?.classList.toggle("is-skill-tool", tab === "skill");
  el.toolContent?.classList.toggle("is-quick-tool", tab === "quick");
  el.toolContent?.classList.toggle("is-campaign-tool", tab === "campaign");
  renderToolContent();
  syncMobileChrome();
  if (
    tab === "history" &&
    state.historyMessages.length &&
    String(state.historyContactId || "") === String(getContactId(state.activeContact) || "")
  ) {
    scrollElementToBottom(el.toolContent.querySelector("[data-history-list]"), { force: true, watchImages: true });
  }
  if (!options.skipLoad) loadToolDataForActiveTab();
}

function loadToolDataForActiveTab() {
  const tab = state.activeTool;
  if (tab === "user" && getContactId(state.activeContact) !== state.contactInfoContactId) {
    return loadContactInfo();
  }
  if (tab === "quick") {
    return loadFaq();
  }
  if (tab === "skill") {
    return state.replySkills.length ? Promise.resolve() : loadReplySkills();
  }
  if (tab === "campaign") {
    return loadCampaignSkill({ silent: Boolean(state.campaignSkill) });
  }
  if (tab === "order" && getContactUserName(state.activeContact)) {
    if (state.orderAbnormalOnly) {
      const cached = getOrderCacheForContact(state.activeContact);
      if (cached) {
        renderToolContent();
        return Promise.resolve();
      }
      return scanCustomerAbnormalOrders({ auto: true });
    }
    return loadOrders(state.orderPage || 1);
  }
  if (tab === "detail" && getContactUserName(state.activeContact) !== state.accountDetailsUserName) {
    return loadAccountDetails(1);
  }
  if (tab === "history" && String(state.historyContactId || "") !== String(getContactId(state.activeContact) || "")) {
    return loadHistoryMessages(1, "replace", { forceBottom: true });
  }
  return Promise.resolve();
}

function getToolScrollSelector(tab = state.activeTool) {
  if (tab === "skill") return ".skill-panel-scroll";
  if (tab === "quick") return ".quick-list";
  if (tab === "history") return "[data-history-list]";
  if (tab === "campaign") return ".campaign-tool-view";
  return "";
}

function captureToolScrollSnapshot() {
  if (!el.toolContent) return null;
  const selector = getToolScrollSelector();
  const node = selector ? el.toolContent.querySelector(selector) : el.toolContent;
  return {
    tab: state.activeTool,
    contactId: String(getContactId(state.activeContact) || ""),
    selector,
    scrollTop: node?.scrollTop || 0
  };
}

function restoreToolScrollSnapshot(snapshot) {
  if (!snapshot) return;
  if (snapshot.tab !== state.activeTool) return;
  if (snapshot.contactId !== String(getContactId(state.activeContact) || "")) return;
  const node = snapshot.selector ? el.toolContent.querySelector(snapshot.selector) : el.toolContent;
  if (!node || snapshot.scrollTop <= 0) return;
  restoreScrollTop(node, snapshot.scrollTop, { force: true, watchImages: true });
}

function renderToolContent() {
  const contact = state.activeContact;
  const scrollSnapshot = captureToolScrollSnapshot();
  const finishRender = () => {
    syncOrderTabBadge();
    renderToolContextStrip();
    restoreToolScrollSnapshot(scrollSnapshot);
  };
  const usesInternalScroll = usesInternalToolScroll(state.activeTool);
  el.toolContent.classList.toggle("is-history-tool", state.activeTool === "history");
  el.toolContent.classList.toggle("is-compact-tool", !usesInternalScroll);
  el.toolContent.classList.toggle("is-skill-tool", state.activeTool === "skill");
  el.toolContent.classList.toggle("is-quick-tool", state.activeTool === "quick");
  el.toolContent.classList.toggle("is-campaign-tool", state.activeTool === "campaign");
  if (state.activeTool === "campaign") {
    el.toolContent.innerHTML = renderCampaignToolPanel();
    finishRender();
    return;
  }
  if (!contact) {
    el.toolContent.innerHTML = '<div class="empty-state">请选择会话后查看右侧工具。</div>';
    finishRender();
    return;
  }

  if (state.activeTool === "user") {
    const rawInfo = getActiveContactInfo(contact) || {};
    const info = mergeUserInfo(contact, rawInfo);
    const robot = contact.robot || {};
    const userLongId = getContactUserId(contact, rawInfo);
    const parentId = firstValue(rawInfo.parentIdStr, rawInfo.parentUserIdStr, rawInfo.parentId, rawInfo.parentUserId, "-");
    const unionUserId = firstValue(rawInfo.unionUserIdStr, rawInfo.unionUserId, "--");
    const displayName = getContactDisplayName(contact, info);
    const rawRemark = getContactRemark(contact, rawInfo);
    const remark = isSameDisplayText(rawRemark, displayName) ? "" : rawRemark;
    const memberTags = getUserMemberTagList(info);
    const normalTags = getUserNormalTagList(info);
    const vipName = info.userTypeName || "普通会员";
    const vipTier = window.YouChatWorkbenchUx?.classifyVipTier?.(vipName) || "normal";
    const channelMeta = getContactChannelMeta(contact);
    const urgency = getContactUrgencyProfile(contact);
    const anomalySummary = getActiveAbnormalOrderSummary();
    const channelTypeText = robotTypeName(robot.robotType ?? contact.robotType);

    const detailEntries = [
      { label: "微信ID", value: info.userName || contact.userName, copyable: true },
      { label: "会话ID", value: getContactId(contact), copyable: true },
      { label: "上级ID", value: parentId, copyable: true },
      { label: "个微用户ID", value: userLongId, copyable: true },
      { label: "企微用户ID", value: firstValue(rawInfo.workWxUserIdStr, rawInfo.workWxUserId, "--"), copyable: true },
      { label: "多端用户ID", value: unionUserId, copyable: true },
      { label: "机器人ID", value: robot.robotUniqueIdStr || robot.robotUniqueId || contact.robotUniqueIdStr || contact.robotUniqueId, copyable: true },
      { label: "机器人wxid", value: robot.robotId || contact.robotId, copyable: true },
      { label: "机器人昵称", value: robot.robotRemark || robot.robotName || contact.robotName, copyable: false },
      { label: "机器人备注", value: robot.robotRemark || "-", copyable: false },
      { label: "通道类型", value: channelTypeText, isChannel: true }
    ];
    const isEmptyFieldVal = (val) => {
      const s = String(val ?? "").trim();
      return !s || s === "-" || s === "--" || s === "未知";
    };
    const renderDetailRow = (entry) => {
      if (entry.isChannel) {
        return `
          <div class="kv-row">
            <span>${escapeHtml(entry.label)}</span>
            <span class="kv-value">${renderContactTypeBadge(contact)}${entry.value && !isEmptyFieldVal(entry.value) ? ` <small class="kv-channel-sub">${escapeHtml(entry.value)}</small>` : ""}</span>
          </div>
        `;
      }
      return kv(entry.label, entry.value, entry.copyable);
    };
    const populatedRows = detailEntries.filter((e) => e.isChannel || !isEmptyFieldVal(e.value));
    const emptyRows = detailEntries.filter((e) => !e.isChannel && isEmptyFieldVal(e.value));

    el.toolContent.innerHTML = `
      <section class="tool-section user-hero-card is-channel-${escapeAttr(channelMeta.key)}">
        <div class="user-hero-top">
          ${renderAvatarWithChannel(contact, { className: "user-hero-avatar", info })}
          <div class="user-hero-copy">
            <div class="user-hero-name-row">
              <strong>${escapeHtml(displayName)}</strong>
              <span class="user-vip-pill is-vip-${escapeAttr(vipTier)}">${escapeHtml(vipName)}</span>
            </div>
            <div class="user-hero-badges-row">
              ${renderContactTypeBadge(contact)}
              ${renderUrgencyBadge(urgency)}
              ${remark ? `<span class="user-hero-remark">${escapeHtml(remark)}</span>` : ""}
            </div>
            <div class="user-hero-sub-row">
              <span class="user-hero-id-wrap">ID ${copyButton(userLongId || "-", "user-hero-id")}</span>
            </div>
          </div>
          <div class="user-hero-actions">
            <button class="mini-action warn" type="button" data-action="open-abnormal-orders" title="快速定位阻碍提现异常单">异常单${anomalySummary.abnormalCount ? `(${anomalySummary.abnormalCount})` : ""}</button>
            <button class="mini-action" type="button" data-action="refresh-user">刷新</button>
          </div>
        </div>
        <div class="user-kpi-grid">
          <button class="user-kpi-tile is-kpi-balance" type="button" data-action="edit-balance" title="点击调整余额">
            <span>账户余额</span>
            <strong>${escapeHtml(formatCurrency(info.balance))}</strong>
            <em>修改</em>
          </button>
          <button class="user-kpi-tile is-kpi-integral" type="button" data-action="edit-integral" title="点击调整积分">
            <span>当前积分</span>
            <strong>${escapeHtml(String(info.integral ?? "-"))}</strong>
            <em>修改</em>
          </button>
          <button class="user-kpi-tile ${anomalySummary.abnormalCount > 0 ? "is-kpi-alert" : "is-kpi-orders"}" type="button" data-action="open-abnormal-orders" title="点击核查客户异常与维权订单">
            <span>有效订单</span>
            <strong>${escapeHtml(String(info.validOrderCount ?? "-"))}</strong>
            <em>${anomalySummary.abnormalCount > 0 ? `异常 ${anomalySummary.abnormalCount} 笔` : "查异常"}</em>
          </button>
        </div>
        <div class="user-tags-bar">
          <div class="user-tags-list">
            ${memberTags.map((tag) => {
              const tone = window.YouChatWorkbenchUx?.classifyTagTone?.(tag, true) || "member";
              return `<span class="user-tag-pill is-${escapeAttr(tone)}">${escapeHtml(tag)}</span>`;
            }).join("")}
            ${normalTags.map((tag) => {
              const tone = window.YouChatWorkbenchUx?.classifyTagTone?.(tag, false) || "normal";
              return `<span class="user-tag-pill is-${escapeAttr(tone)}">${escapeHtml(tag)}</span>`;
            }).join("")}
            ${!memberTags.length && !normalTags.length ? '<span class="user-tag-empty">暂无标签</span>' : ""}
          </div>
          <div class="user-quick-edits">
            <button class="mini-action user-edit-pill" type="button" data-action="edit-user-type">改等级</button>
            <button class="mini-action user-edit-pill" type="button" data-action="edit-member-tags">改会标</button>
            <button class="mini-action user-edit-pill" type="button" data-action="edit-user-remark">改备注</button>
            <button class="mini-action user-edit-pill" type="button" data-action="edit-user-tags">改标签</button>
          </div>
        </div>
      </section>
      <section class="tool-section user-detail-card">
        <h3><span>账户与机器人详情</span><div><button class="mini-action" type="button" data-action="refresh-robot-info">同步服务端</button> <button class="mini-action ghost" type="button" data-action="refresh-user">刷新</button></div></h3>
        <div class="tool-section-body">
          ${populatedRows.map(renderDetailRow).join("")}
          ${emptyRows.length ? `
            <details class="user-more-details">
              <summary>其余 ${emptyRows.length} 项未填字段</summary>
              <div class="user-more-body">
                ${emptyRows.map(renderDetailRow).join("")}
              </div>
            </details>
          ` : ""}
        </div>
      </section>
    `;
    finishRender();
    return;
  }

  if (state.activeTool === "quick") {
    el.toolContent.innerHTML = renderQuickReplyPanel();
    finishRender();
    return;
  }

  if (state.activeTool === "skill") {
    el.toolContent.innerHTML = renderSkillReplyPanel();
    finishRender();
    return;
  }

  if (state.activeTool === "order") {
    el.toolContent.innerHTML = `
      <section class="tool-section order-section">
        <h3><span>订单</span><div class="order-head-actions"><button class="mini-action ghost" type="button" data-action="export-orders-csv" title="导出当前列表为 Excel 兼容 CSV">导出CSV</button><button class="mini-action" type="button" data-action="refresh-order">刷新</button></div></h3>
        ${renderOrderFilters()}
        ${renderOrders()}
      </section>
    `;
    syncMobileChrome();
    finishRender();
    return;
  }

  if (state.activeTool === "detail") {
    el.toolContent.innerHTML = `
      <section class="tool-section flat-section">
        <h3>账户流水 <button class="mini-action" type="button" data-action="refresh-details">刷新</button></h3>
        ${renderAccountDetails()}
      </section>
    `;
    finishRender();
    return;
  }

  el.toolContent.innerHTML = renderHistoryPanel();
  bindHistoryAutoLoad();
  hydrateVisibleLinkCards(el.toolContent);
  finishRender();
}

function renderQuickReplyPanel() {
  const categories = getFaqCategories();
  const activeCategory = getActiveFaqCategory();
  const totalText = state.faqLoading ? "加载中" : state.faqTotal ? `共 ${state.faqTotal} 条` : "暂无数据";
  return `
    <section class="tool-section quick-section">
      <h3><span>快捷回复</span><button class="mini-action" type="button" data-action="refresh-faq">刷新</button></h3>
      <div class="quick-search">
        <input data-faq-keyword value="${escapeAttr(state.faqKeyword)}" placeholder="搜索快捷回复" />
        <button type="button" class="icon-search-button" data-action="search-faq" title="搜索快捷回复" aria-label="搜索快捷回复">${uiIcon("search")}</button>
      </div>
      <div class="quick-tabs" role="group" aria-label="快捷回复分类">
        ${categories.map((item) => `
          <button class="${String(state.faqCategory) === String(item.value) ? "is-active" : ""}" type="button" data-faq-category="${escapeAttr(item.value)}">
            ${escapeHtml(item.label)}
          </button>
        `).join("")}
      </div>
      <div class="quick-summary">${escapeHtml(activeCategory?.label || "快捷回复")} / ${escapeHtml(totalText)}</div>
      <div class="quick-list">
        ${state.faqs.length ? state.faqs.map((faq, index) => `
          <article class="quick-row">
            <span class="quick-index">${index + 1}</span>
            <button class="quick-copy" type="button" data-copy="${escapeAttr(faq.content)}" title="复制快捷回复" aria-label="复制快捷回复">${uiIcon("copy")}</button>
            <div class="quick-main">
              <strong>${escapeHtml(faq.title)}</strong>
              <p>${escapeHtml(faq.content)}</p>
            </div>
            <div class="quick-actions">
              <button class="mini-action" type="button" data-quick-send="${escapeAttr(faq.content)}">发送</button>
              <button class="mini-action" type="button" data-quick-fill="${escapeAttr(faq.content)}">填入</button>
              <button class="mini-action ghost" type="button" data-quick-edit="${escapeAttr(faq.id)}">改</button>
            </div>
          </article>
        `).join("") : `<p class="empty-state">${state.faqLoading ? "快捷回复加载中..." : "当前分类没有返回快捷回复。"}</p>`}
      </div>
    </section>
  `;
}

function renderSkillReplyPanel() {
  const suggestion = buildSkillSuggestion();
  const groups = filterReplySkills(suggestion);
  const autoText = state.skillAutoReply ? "自动回复已开" : "仅辅助推荐";
  const learnText = state.skillAutoLearn ? "记录待审已开" : "自动收集已关";
  const matchText = suggestion?.skillId
    ? suggestion.noReply ? "命中无需回复话术" : `命中话术 (${Math.round(Number(suggestion.confidence || 0.7) * 100)}%)`
    : "未命中";
  return `
    <section class="tool-section skill-section">
      <h3>
        <span>话术库</span>
        <div class="skill-head-actions">
          <button class="mini-action primary" type="button" data-action="new-skill">新建话术</button>
          <button class="mini-action" type="button" data-action="cleanup-skills">清理脏词</button>
          <button class="mini-action ghost" type="button" data-action="open-training-center">审核中心</button>
        </div>
      </h3>
      <div class="skill-controls">
        <label><input type="checkbox" data-action="toggle-skill-auto" ${state.skillAutoReply ? "checked" : ""}> 高置信自动回复</label>
        <label><input type="checkbox" data-action="toggle-skill-learn" ${state.skillAutoLearn ? "checked" : ""}> 收集待审回复</label>
        <button class="mini-action ghost" type="button" data-action="refresh-skills">刷新</button>
      </div>
      <div class="quick-search">
        <input data-skill-keyword value="${escapeAttr(state.skillKeyword)}" placeholder="搜索话术标题、关键词、内容" />
        <button type="button" class="icon-search-button" data-action="search-skills" title="搜索话术" aria-label="搜索话术">${uiIcon("search")}</button>
      </div>
      <div class="skill-summary">
        <span>${escapeHtml(autoText)} · ${escapeHtml(learnText)}</span>
        <span>${escapeHtml(matchText)} · ${state.replySkillsLoading ? "加载中" : `${state.replySkills.length} 条`}</span>
      </div>
      <div class="skill-panel-scroll">
        <div class="skill-tabs" role="group" aria-label="话术分类">
          ${buildSkillCategoryTabs(suggestion).map((item) => `
            <button class="${item.value === state.skillCategory ? "is-active" : ""}" type="button" data-skill-category="${escapeAttr(item.value)}">
              ${escapeHtml(item.label)}
            </button>
          `).join("")}
        </div>
        ${renderSkillMatchHint(suggestion)}
        ${groups.length ? groups.map((group) => renderSkillGroup(group, suggestion)).join("") : '<p class="empty-state skill-empty">没有匹配的话术，可点击上方“新建话术”或“审核中心”补充。</p>'}
      </div>
    </section>
  `;
}

function getCampaignFindingStatusMeta(status) {
  const items = {
    pending: { label: "待确认", className: "warn" },
    pending_review: { label: "待 AI 复核", className: "warn" },
    low_confidence: { label: "证据不足", className: "muted" },
    dismissed: { label: "AI 已排除", className: "muted" },
    resolved: { label: "已人工解释", className: "ok" },
    sent: { label: "已通知", className: "ok" },
    ignored: { label: "已忽略", className: "muted" },
    send_error: { label: "发送失败", className: "danger" }
  };
  return items[String(status || "")] || { label: String(status || "未知"), className: "muted" };
}

function renderCampaignSkillInspector() {
  const data = state.campaignSkill;
  const loading = state.campaignSkillLoading && !data;
  if (loading) {
    return '<section class="campaign-inspector is-loading"><span>大促巡检</span><small>正在读取真实订单规则...</small></section>';
  }
  const settings = data?.settings || {};
  const counts = data?.counts || {};
  const findings = Array.isArray(data?.findings) ? [...data.findings] : [];
  const activeContactId = String(getContactId(state.activeContact) || "");
  const actionableStatuses = new Set(["pending", "pending_review", "send_error"]);
  findings.sort((a, b) => {
    const aActive = String(a.contactId || "") === activeContactId;
    const bActive = String(b.contactId || "") === activeContactId;
    if (aActive !== bActive) return aActive ? -1 : 1;
    const aActionable = actionableStatuses.has(a.status);
    const bActionable = actionableStatuses.has(b.status);
    if (aActionable !== bActionable) return aActionable ? -1 : 1;
    return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
  });
  const visibleFindings = findings;
  const pendingCount = getCampaignPendingCount(data);
  const busy = state.campaignSkillScanning || data?.runtime?.running;
  const lastScan = data?.stats?.lastScanAt ? formatShortDateTime(data.stats.lastScanAt) : "尚未巡检";
  return `
    <section class="campaign-inspector ${settings.enabled === false ? "is-disabled" : ""}">
      <header class="campaign-inspector-head">
        <div class="campaign-inspector-title">
          <strong>大促巡检</strong>
          <span>定金单</span>
          <span class="rule">达人 0.1% 保底</span>
        </div>
        <div class="campaign-inspector-switches">
          <label title="每 15 分钟自动巡检近期客户"><input type="checkbox" data-action="toggle-campaign-enabled" ${settings.enabled !== false ? "checked" : ""} ${state.campaignSkillSaving ? "disabled" : ""}> 自动巡检</label>
          <label title="仅自动巡检可主动通知，手动巡检始终先由客服确认"><input type="checkbox" data-action="toggle-campaign-auto" ${settings.autoSend ? "checked" : ""} ${settings.enabled === false || state.campaignSkillSaving ? "disabled" : ""}> 自动通知</label>
        </div>
      </header>
      <div class="campaign-inspector-toolbar">
        <span><b>${pendingCount}</b> 待处理</span>
        <span class="campaign-inspector-meta">${escapeHtml(settings.model || "gpt-6-luna")} · ${escapeHtml(lastScan)}</span>
        <div>
          <button class="mini-action" type="button" data-action="scan-campaign-current" ${busy ? "disabled" : ""}>巡检当前</button>
          <button class="mini-action" type="button" data-action="scan-campaign-recent" ${busy ? "disabled" : ""}>${busy ? "巡检中..." : "巡检近期"}</button>
        </div>
      </div>
      ${visibleFindings.length ? `
        <div class="campaign-finding-list">
          ${visibleFindings.map(renderCampaignFindingRow).join("")}
        </div>
      ` : '<p class="campaign-inspector-empty">还没有命中异常规则。定金单只会先分类，不会直接判成达人保底。</p>'}
    </section>
  `;
}

function renderCampaignFindingRow(finding) {
  const status = getCampaignFindingStatusMeta(finding.status);
  const canAct = ["pending", "pending_review", "send_error", "low_confidence"].includes(finding.status);
  const isDeposit = finding.orderKind === "deposit";
  const expected = Number(finding.expectedRebate || 0);
  const actual = Number(finding.actualRebate || 0);
  const amounts = [
    isDeposit ? `定金 ¥${formatMoney(finding.payment)}` : "大促订单",
    finding.expectedAmount ? `成交 ¥${formatMoney(finding.expectedAmount)}` : "",
    expected > 0 ? `查询 ¥${formatMoney(expected)}` : "",
    actual > 0 ? `实际 ¥${formatMoney(actual)}` : ""
  ].filter(Boolean).join(" / ");
  return `
    <article class="campaign-finding-row">
      <div class="campaign-finding-main">
        <div class="campaign-finding-title">
          <button class="copy-link" type="button" data-copy="${escapeAttr(finding.orderNo || "")}">${escapeHtml(finding.orderNo || "无订单号")}</button>
          <span class="campaign-status ${status.className}">${escapeHtml(status.label)}</span>
          <span class="campaign-kind">${isDeposit ? "定金单" : "大促订单"}</span>
        </div>
        <p><b>${escapeHtml(finding.nickName || finding.userName || `客户 ${finding.contactId}`)}</b> · ${escapeHtml(amounts)}</p>
        ${finding.title ? `<p class="campaign-order-title">${escapeHtml(finding.title)}</p>` : ""}
        <small>${escapeHtml(finding.reason || finding.ruleLabel || "等待复核")}</small>
        ${canAct && finding.customerMessage ? `
          <div class="campaign-reply-preview">
            <b>拟发送</b>
            <span>${escapeHtml(finding.customerMessage)}</span>
          </div>
        ` : ""}
      </div>
      <div class="campaign-finding-actions">
        <span>${Math.round(Number(finding.confidence || 0) * 100)}%</span>
        <button class="mini-action ghost" type="button" data-campaign-open="${escapeAttr(finding.key)}" ${state.campaignSkillSaving ? "disabled" : ""}>查看</button>
        ${canAct ? `<button class="mini-action" type="button" data-campaign-action="send" data-campaign-key="${escapeAttr(finding.key)}" ${state.campaignSkillSaving ? "disabled" : ""}>发送</button>` : ""}
        ${canAct ? `<button class="mini-action ghost" type="button" data-campaign-action="ignore" data-campaign-key="${escapeAttr(finding.key)}" ${state.campaignSkillSaving ? "disabled" : ""}>忽略</button>` : ""}
      </div>
    </article>
  `;
}

function getAvailableAiModels() {
  return [...new Set([
    state.aiModel,
    ...(state.aiModelOptions || []),
    "gpt-6-luna",
    "gpt-5.4-mini",
    "gpt-4.1"
  ].filter(Boolean))];
}

function renderCampaignToolPanel() {
  if (window.YouChatCampaignUI?.renderPanel) {
    return `<div class="campaign-tool-view">${window.YouChatCampaignUI.renderPanel({
      data: state.campaignSkill,
      loading: state.campaignSkillLoading,
      scanning: state.campaignSkillScanning,
      saving: state.campaignSkillSaving,
      statusFilter: state.campaignStatusFilter,
      configOpen: state.campaignConfigOpen,
      activeContactId: String(getContactId(state.activeContact) || ""),
      aiModels: getAvailableAiModels(),
      escapeHtml,
      formatMoney,
      formatShortDateTime
    })}</div>`;
  }
  return `<div class="campaign-tool-view">${renderCampaignSkillInspector()}</div>`;
}

function renderDatabaseRepairPanel() {
  const health = state.databaseRepair.health || null;
  const guard = state.databaseRepair.guard || null;
  const mode = health?.databaseMode || "未知";
  const ok = Boolean(health?.ok);
  const guardText = guard?.enabled
    ? `自动守护中，每 ${formatDatabaseMetric(guard.intervalMinutes)} 分钟检查一次`
    : "自动守护未开启";
  const guardMeta = [
    guard?.lastCheckedAt ? `上次检查 ${formatShortDateTime(guard.lastCheckedAt)}` : "",
    guard?.lastRepairAt ? `上次修复 ${formatShortDateTime(guard.lastRepairAt)}` : "",
    guard?.lastError ? `最近错误 ${guard.lastError}` : ""
  ].filter(Boolean).join(" · ");
  const statusClass = state.databaseRepair.error ? "danger" : ok ? "ok" : health ? "warn" : "muted";
  const statusText = state.databaseRepair.loading
    ? "检查中"
    : state.databaseRepair.repairing
      ? "修复中"
      : state.databaseRepair.error
        ? "检查失败"
        : ok
          ? "MySQL 正常"
          : health
            ? "需要修复"
            : "未检查";
  const errors = state.databaseRepair.error
    ? [state.databaseRepair.error]
    : Array.isArray(health?.errors) ? health.errors : [];
  return `
    <section class="database-repair-panel">
      <div class="database-repair-head">
        <div>
          <strong>飞牛数据库状态</strong>
          <span>当前 Web 和官方客户端数据异常时，优先确认这里是否仍是 MySQL。</span>
        </div>
        <span class="database-status-pill ${statusClass}">${escapeHtml(statusText)}</span>
      </div>
      <div class="database-status-grid">
        <div><span>数据库</span><strong>${escapeHtml(mode)}</strong></div>
        <div><span>联系人</span><strong>${formatDatabaseMetric(health?.totalContacts)}</strong></div>
        <div><span>历史</span><strong>${formatDatabaseMetric(health?.historyContacts)}</strong></div>
        <div><span>当前探测</span><strong>${formatDatabaseMetric(health?.currentAccount2)}</strong></div>
      </div>
      <div class="database-guard-line">
        <strong>${escapeHtml(guardText)}</strong>
        ${guardMeta ? `<span>${escapeHtml(guardMeta)}</span>` : ""}
      </div>
      ${errors.length ? `<div class="database-repair-errors">${errors.map((item) => `<p>${escapeHtml(item)}</p>`).join("")}</div>` : ""}
      <div class="database-repair-actions">
        <button class="mini-action" type="button" data-client-modal-action="database-health" ${state.databaseRepair.loading || state.databaseRepair.repairing ? "disabled" : ""}>刷新状态</button>
        <button class="mini-action primary" type="button" data-client-modal-action="database-repair" ${state.databaseRepair.repairing ? "disabled" : ""}>一键切回 MySQL</button>
      </div>
    </section>
  `;
}

function formatDatabaseMetric(value) {
  if (value === undefined || value === null || value === "") return "-";
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue.toLocaleString("zh-CN") : String(value);
}

function formatShortDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || "");
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

async function loadDatabaseRepairStatus(options = {}) {
  if (state.databaseRepair.loading || state.databaseRepair.repairing) return;
  state.databaseRepair.loading = true;
  state.databaseRepair.error = "";
  if (state.activeModal?.type === "database") renderActiveModalBody();
  try {
    const response = await fetch("/local/fnos/health", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    state.databaseRepair.health = payload.health || null;
    state.databaseRepair.guard = payload.guard || null;
    if (!options.silent) {
      const healthy = Boolean(state.databaseRepair.health?.ok);
      toast(healthy ? "数据库当前为 MySQL，状态正常。" : "数据库状态异常，可以点击一键修复。", !healthy);
    }
  } catch (error) {
    state.databaseRepair.error = error.message;
    if (!options.silent) toast(`数据库状态检查失败：${error.message}`, true);
  } finally {
    state.databaseRepair.loading = false;
    if (state.activeModal?.type === "database") {
      renderActiveModalBody();
      updateDatabaseDeleteConfirmState();
    }
  }
}

async function repairDatabaseFromModal() {
  if (state.databaseRepair.repairing) return;
  const ok = window.confirm("确定要把飞牛悠聊服务端切回 MySQL 吗？修复期间可能会短暂影响接口读取。");
  if (!ok) return;
  state.databaseRepair.repairing = true;
  state.databaseRepair.error = "";
  renderActiveModalBody();
  try {
    const response = await fetch("/local/fnos/restore-mysql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    state.databaseRepair.health = payload.result?.after || null;
    state.databaseRepair.guard = payload.guard || state.databaseRepair.guard;
    toast("数据库已切回 MySQL，正在刷新会话数量。");
    await Promise.allSettled([
      loadContactCounts(),
      loadContacts(1, { keepPosition: true })
    ]);
  } catch (error) {
    state.databaseRepair.error = error.message;
    toast(`数据库修复失败：${error.message}`, true);
  } finally {
    state.databaseRepair.repairing = false;
    if (state.activeModal?.type === "database") {
      renderActiveModalBody();
      updateDatabaseDeleteConfirmState();
    }
  }
}

function getMatchedSkillIds(suggestion = null) {
  const ids = [];
  const seen = new Set();
  const pushId = (val) => {
    const str = String(val || "").trim();
    if (!str || seen.has(str)) return;
    seen.add(str);
    ids.push(str);
  };
  if (suggestion?.skillId) pushId(suggestion.skillId);
  if (window.YouChatKnowledge?.matchKnowledgeEntries) {
    const latest = typeof getLatestSkillTriggerMessage === "function"
      ? getLatestSkillTriggerMessage()
      : getLatestActionableInboundMessage();
    if (latest) {
      const contextText = typeof getSkillMatchText === "function" ? getSkillMatchText(latest) : String(latest.content || "");
      const meta = typeof collectSkillContextMeta === "function" ? collectSkillContextMeta(latest, contextText) : {};
      const matches = window.YouChatKnowledge.matchKnowledgeEntries(state.replySkills, {
        messageText: String(latest.content || contextText || ""),
        historyText: contextText,
        platformKey: meta.platformKey || window.YouChatKnowledge.detectPlatformFromText(contextText) || "",
        intentKey: meta.intentKey || window.YouChatKnowledge.detectIntentFromText(contextText) || "",
        isSystemNotice: Boolean(latest.isSystemNotice || latest.direction === "system")
      }, { limit: 3, minConfidence: 0.62 }) || [];
      matches.forEach((m) => {
        if (ids.length < 2 && m?.entry?.id && Number(m.confidence || 0) >= 0.62) {
          pushId(m.entry.id);
        }
      });
    }
  }
  return ids;
}

function filterReplySkills(suggestion = null) {
  const keyword = normalizeForMatch(state.skillKeyword);
  const matchedIds = getMatchedSkillIds(suggestion);
  const matchedSet = new Set(matchedIds);
  const primaryMatchedId = matchedIds[0] || "";
  const ranked = [...state.replySkills]
    .filter((skill) => {
      if (!keyword) return true;
      if (matchedSet.has(String(skill.id))) return true;
      return normalizeForMatch([
        skill.title,
        ...(skill.keywords || []),
        ...(skill.samples || []),
        getSkillText(skill)
      ].join(" ")).includes(keyword);
    })
    .map((skill) => ({
      skill,
      sortScore: buildSkillGroupScore(skill, suggestion)
    }))
    .sort((a, b) => {
      const aMatched = primaryMatchedId && String(a.skill.id) === primaryMatchedId;
      const bMatched = primaryMatchedId && String(b.skill.id) === primaryMatchedId;
      if (aMatched !== bMatched) return aMatched ? -1 : 1;
      const scoreDelta = Number(b.sortScore || 0) - Number(a.sortScore || 0);
      if (scoreDelta) return scoreDelta;
      return Number(b.skill.priority || 0) - Number(a.skill.priority || 0);
    });
  const scoped = ranked.filter(({ skill }) => shouldKeepSkillInActiveCategory(skill, suggestion));

  const pinnedSkills = [];
  const remaining = [];
  scoped.forEach(({ skill }) => {
    if (matchedSet.has(String(skill.id))) pinnedSkills.push(skill);
    else remaining.push(skill);
  });

  const grouped = [];
  if (pinnedSkills.length) {
    grouped.push({
      key: "matched-pinned",
      label: "当前命中 · 已置顶",
      pinned: true,
      skills: pinnedSkills
    });
  }

  const byCategory = new Map();
  remaining.forEach((skill) => {
    const key = getSkillCategoryToken(skill);
    if (!byCategory.has(key)) byCategory.set(key, []);
    byCategory.get(key).push(skill);
  });

  const orderedKeys = [
    ...SKILL_PLATFORM_DEFS.map((platform) => `platform:${platform.key}`),
    ...SKILL_INTENT_DEFS.map((intent) => `intent:${intent.key}`),
    SKILL_CATEGORY_UNCATEGORIZED
  ];

  orderedKeys.forEach((key) => {
    const skills = byCategory.get(key);
    if (!skills?.length) return;
    grouped.push({
      key,
      label: getSkillCategoryMeta(key, suggestion).label,
      skills
    });
  });
  return grouped;
}

function buildSkillCategoryTabs() {
  const items = [
    { value: SKILL_CATEGORY_ALL, label: `全部 (${state.replySkills.length})` }
  ];
  SKILL_PLATFORM_DEFS.forEach((platform) => {
    items.push({ value: `platform:${platform.key}`, label: platform.label });
  });
  SKILL_INTENT_DEFS.forEach((intent) => {
    items.push({ value: `intent:${intent.key}`, label: intent.label });
  });
  items.push({ value: SKILL_CATEGORY_UNCATEGORIZED, label: "其他" });
  return items.filter((item, index, array) => array.findIndex((entry) => entry.value === item.value) === index);
}

function getSkillCategoryMeta(value) {
  if (value === SKILL_CATEGORY_ALL || value === SKILL_CATEGORY_CURRENT) {
    return { label: "全部", description: "浏览全部话术（命中自动置顶）" };
  }
  if (value === SKILL_CATEGORY_UNCATEGORIZED) return { label: "其他", description: "暂未归类的话术" };
  if (String(value).startsWith("platform:")) {
    const key = String(value).split(":")[1];
    return { label: getPlatformLabelByKey(key) || "平台", description: "按订单平台归类" };
  }
  if (String(value).startsWith("intent:")) {
    const key = String(value).split(":")[1];
    return { label: getIntentLabelByKey(key) || "意图", description: "按客户问题类型归类" };
  }
  return { label: "话术", description: "" };
}

function shouldKeepSkillInActiveCategory(skill, suggestion = null) {
  const category = state.skillCategory || SKILL_CATEGORY_ALL;
  if (category === SKILL_CATEGORY_ALL || category === SKILL_CATEGORY_CURRENT) return true;
  if (category === SKILL_CATEGORY_UNCATEGORIZED) {
    return getSkillCategoryToken(skill) === SKILL_CATEGORY_UNCATEGORIZED;
  }
  return getSkillCategoryToken(skill) === category;
}

function buildSkillGroupScore(skill, suggestion = null) {
  let score = Number(skill.priority || 0);
  if (suggestion?.skillId && String(skill.id) === String(suggestion.skillId)) score += 1000;
  if (suggestion?.platformKey && getSkillPlatformKeys(skill).includes(suggestion.platformKey)) score += 180;
  if (suggestion?.intentKey && getSkillIntentKeys(skill).includes(suggestion.intentKey)) score += 120;
  const overrideCount = Array.isArray(skill.manualOverrides)
    ? skill.manualOverrides.reduce((sum, item) => sum + Number(item.count || 1), 0)
    : 0;
  score += Math.min(80, overrideCount * 5);
  score += Math.min(40, Number(skill.hitCount || 0));
  return score;
}

function renderSkillGroup(group, suggestion = null) {
  const matchedSet = new Set(getMatchedSkillIds(suggestion));
  const isPinnedGroup = Boolean(group.pinned);
  return `
    <section class="skill-group ${isPinnedGroup ? "is-pinned-group" : ""}">
      <header class="skill-group-header">
        <strong>${isPinnedGroup ? '<span class="skill-pinned-dot" aria-hidden="true"></span>' : ""}${escapeHtml(group.label)}</strong>
        <span>${group.skills.length} 条</span>
      </header>
      <div class="skill-list ${matchedSet.size ? "has-active-match" : ""}">
        ${group.skills.map((skill, index) => renderSkillRow(skill, index, suggestion, matchedSet)).join("")}
      </div>
    </section>
  `;
}

function renderSkillMatchHint(suggestion) {
  if (!suggestion) {
    return '<div class="skill-inline-hint muted"><strong>当前会话暂未命中特定话术</strong><span>下方已展示全部话术，触发命中后将自动置顶高亮</span></div>';
  }
  const tags = [
    suggestion.noReply ? "无需回复" : suggestion.allowAutoReply ? "可自动回复" : "推荐回复",
    suggestion.platformKey ? getPlatformLabelByKey(suggestion.platformKey) : "",
    suggestion.intentKey ? getIntentLabelByKey(suggestion.intentKey) : "",
    suggestion.learnedFromOverride ? `已学习 ${suggestion.overrideCount || 1} 次` : "",
    suggestion.imageCount ? `带 ${suggestion.imageCount} 图` : ""
  ].filter(Boolean);
  return `
    <div class="skill-inline-hint ${suggestion.noReply ? "muted" : "is-hit"}">
      <strong>${escapeHtml(suggestion.noReply ? "已命中 · 无需回复" : "已命中置顶")}</strong>
      <span>${tags.map(escapeHtml).join(" / ") || escapeHtml(suggestion.title || "")}</span>
    </div>
  `;
}

function renderSkillMatchCard(suggestion) {
  const metaTags = [
    suggestion.noReply ? "无需回复" : suggestion.allowAutoReply ? "可自动回复" : "建议回复",
    suggestion.platformKey ? getPlatformLabelByKey(suggestion.platformKey) : "",
    suggestion.intentKey ? getIntentLabelByKey(suggestion.intentKey) : "",
    suggestion.learnedFromOverride ? `已学习 ${suggestion.overrideCount || 1} 次` : "",
    suggestion.imageCount ? `带 ${suggestion.imageCount} 图` : ""
  ].filter(Boolean);
  return `
    <div class="skill-match-card ${suggestion.noReply ? "no-reply" : ""}">
      <div class="skill-match-top">
        <div class="skill-match-head">
          <strong>${escapeHtml(suggestion.title || "话术命中")}</strong>
          ${metaTags.length ? `<div class="skill-match-tags">${metaTags.map((item) => `<span class="skill-meta-tag">${escapeHtml(item)}</span>`).join("")}</div>` : ""}
        </div>
        <div class="skill-match-actions">
          <button class="mini-action" type="button" data-action="optimize-skill-match" ${suggestion.noReply ? "disabled" : ""}>优化</button>
          <button class="mini-action" type="button" data-action="apply-skill-match" ${suggestion.noReply ? "disabled" : ""}>采用</button>
          <button class="mini-action" type="button" data-action="send-skill-match" ${suggestion.noReply ? "disabled" : ""}>发送</button>
        </div>
      </div>
      <p>${escapeHtml(formatSuggestionText(suggestion))}</p>
      ${renderSkillImageStrip(suggestion, { limit: 3 })}
    </div>
  `;
}

function renderSkillRow(skill, index, suggestion = null, matchedSet = null) {
  const status = skill.noReply ? "无需回复" : skill.allowAutoReply ? "可自动" : "推荐";
  const resolvedMatchedSet = matchedSet || new Set(getMatchedSkillIds(suggestion));
  const isMatched = resolvedMatchedSet.has(String(skill.id));
  const replyProfile = skill.noReply
    ? {
      text: skill.fallback || "无需回复",
      steps: getSkillSteps(skill),
      override: null,
      overrideCount: getSkillOverrideCount(skill),
      usingOverride: false,
      imageCount: getSkillImageSteps(skill).length
    }
    : getSkillReplyProfile(skill, {
      prompt: suggestion?.contextText || "",
      contextText: suggestion?.contextText || "",
      platformKey: suggestion?.platformKey || "",
      intentKey: suggestion?.intentKey || "",
      preferLearned: isMatched
    });
  const content = skill.noReply ? (skill.fallback || "无需回复") : replyProfile.text;
  const imageCount = replyProfile.imageCount;
  const overrideCount = replyProfile.overrideCount;
  const platformLabel = getPlatformLabelByKey(getSkillPlatformKeys(skill)[0]);
  const intentLabel = getIntentLabelByKey(getSkillIntentKeys(skill)[0]);
  const metaTags = [
    platformLabel,
    intentLabel,
    skill.source === "learned" ? "已学习" : "",
    replyProfile.usingOverride ? "学习版" : "",
    skill.noReply ? "无需回复" : ""
  ].filter(Boolean);
  const keywords = (skill.keywords || []).slice(0, 6);
  const footChips = [
    imageCount ? `带 ${imageCount} 图` : "",
    overrideCount ? `已纠正 ${overrideCount} 次` : "",
    skill.hitCount ? `命中 ${skill.hitCount} 次` : "",
    skill.revisionCount ? `修订 ${skill.revisionCount} 次` : ""
  ].filter(Boolean);
  const keywordLine = keywords.length ? `关键词：${keywords.join(" / ")}` : "";
  const learningNote = replyProfile.override
    ? `最近学习：${compactInlineText(replyProfile.override.reply || replyProfile.override.prompt || "", 46)}`
    : "";
  const learningState = Array.isArray(skill.manualOverrides) && skill.manualOverrides.length
    ? `学习覆盖 ${skill.manualOverrides.length} 条`
    : "基线话术";
  return `
    <article class="skill-row ${skill.enabled === false ? "is-disabled" : ""} ${isMatched ? "is-matched" : ""}">
      <div class="skill-row-aside">
        <span class="quick-index">${isMatched ? "中" : index + 1}</span>
        <button class="quick-copy" type="button" data-copy="${escapeAttr(content)}" title="复制话术" aria-label="复制话术">${uiIcon("copy")}</button>
      </div>
      <div class="skill-row-main">
        <div class="skill-row-head">
          <div class="skill-row-title">
            <div class="skill-row-titleline">
              ${isMatched ? '<span class="skill-hit-badge">命中置顶</span>' : ""}
              <strong>${escapeHtml(skill.title || "未命名话术")}</strong>
              <em>${escapeHtml(status)}</em>
            </div>
            ${metaTags.length ? `<div class="skill-meta-tags">${metaTags.map((item) => `<span class="skill-meta-tag">${escapeHtml(item)}</span>`).join("")}</div>` : ""}
          </div>
          <div class="skill-row-actions">
            <button class="mini-action" type="button" data-skill-apply="${escapeAttr(skill.id)}" ${skill.noReply || state.sendingMessage ? "disabled" : ""}>采用</button>
            <button class="mini-action primary" type="button" data-skill-send="${escapeAttr(skill.id)}" ${skill.noReply || state.sendingMessage ? "disabled" : ""}>发送</button>
            <button class="mini-action" type="button" data-skill-edit="${escapeAttr(skill.id)}">编辑</button>
            <button class="mini-action" type="button" data-skill-optimize="${escapeAttr(skill.id)}" ${skill.noReply || state.sendingMessage ? "disabled" : ""}>优化</button>
            <button class="mini-action ghost" type="button" data-skill-reset-learning="${escapeAttr(skill.id)}">恢复</button>
          </div>
        </div>
        <p class="skill-row-preview">${escapeHtml(content || "暂无话术")}</p>
        ${renderSkillImageStrip(replyProfile)}
        <div class="skill-row-foot">
          <div class="skill-row-hints">
            ${footChips.length ? `<div class="skill-hint-chips">${footChips.map((item) => `<span class="skill-foot-chip">${escapeHtml(item)}</span>`).join("")}</div>` : ""}
            <small class="skill-learning-state">${escapeHtml(learningState)}</small>
            ${keywordLine ? `<small class="skill-keywords">${escapeHtml(keywordLine)}</small>` : ""}
            ${learningNote ? `<small class="skill-learning-note">${escapeHtml(learningNote)}</small>` : ""}
          </div>
        </div>
      </div>
    </article>
  `;
}

function getFilteredHistoryMessages() {
  const keyword = String(state.historyKeyword || "").trim().toLowerCase();
  if (!keyword) return state.historyMessages;
  return state.historyMessages.filter((message) => {
    const content = String(message?.content || "").toLowerCase();
    const sender = String(message?.sender || "").toLowerCase();
    return content.includes(keyword) || sender.includes(keyword);
  });
}

function buildHistoryListBodyHtml(filtered, hasKeyword) {
  return `
    <div class="message-load-row history-load-row">
      <button class="mini-action" type="button" data-action="more-history" ${state.historyHasMore && !state.historyLoading ? "" : "disabled"}>${state.historyLoading ? "加载中..." : state.historyHasMore ? "加载更多" : "没有更多"}</button>
    </div>
    ${filtered.length
      ? filtered.map((message) => renderMessageBubble(message, { compact: true })).join("")
      : `<p class="empty-state">${hasKeyword ? "没有匹配的会话记录。" : "当前会话暂无聊天记录。"}</p>`}
  `;
}

function renderHistoryPanel() {
  const keyword = String(state.historyKeyword || "").trim();
  const filtered = getFilteredHistoryMessages();
  const totalText = keyword
    ? `匹配 ${filtered.length} / ${state.historyMessages.length} 条`
    : (state.historyTotal ? `共 ${state.historyTotal} 条` : "");
  const sourceText = state.activeContact?.conversationId ? "会话分页记录" : "联系人历史记录";
  return `
    <section class="tool-section history-section">
      <h3><span>聊天记录</span><button class="mini-action" type="button" data-action="refresh-history">刷新</button></h3>
      <div class="quick-search">
        <input data-history-keyword value="${escapeAttr(state.historyKeyword || "")}" placeholder="筛选当前会话聊天记录..." />
        <button type="button" class="icon-search-button" data-action="clear-history-filter" title="${keyword ? "清空筛选" : "筛选记录"}" aria-label="${keyword ? "清空筛选" : "筛选记录"}">${uiIcon(keyword ? "close" : "search")}</button>
      </div>
      <div class="history-summary">
        <span>${escapeHtml(sourceText)}</span>
        <span data-history-count>${escapeHtml(totalText)}</span>
      </div>
      <div class="history-chat-list" data-history-list>
        ${buildHistoryListBodyHtml(filtered, Boolean(keyword))}
      </div>
    </section>
  `;
}

function refreshHistoryFilteredView() {
  if (!el.toolContent || state.activeTool !== "history") return;
  const keyword = String(state.historyKeyword || "").trim();
  const filtered = getFilteredHistoryMessages();
  const listEl = el.toolContent.querySelector("[data-history-list]");
  const countEl = el.toolContent.querySelector("[data-history-count]");
  const clearBtn = el.toolContent.querySelector('[data-action="clear-history-filter"]');
  if (listEl) listEl.innerHTML = buildHistoryListBodyHtml(filtered, Boolean(keyword));
  if (countEl) {
    countEl.textContent = keyword
      ? `匹配 ${filtered.length} / ${state.historyMessages.length} 条`
      : (state.historyTotal ? `共 ${state.historyTotal} 条` : "");
  }
  if (clearBtn) {
    clearBtn.title = keyword ? "清空筛选" : "筛选记录";
    clearBtn.setAttribute("aria-label", keyword ? "清空筛选" : "筛选记录");
    clearBtn.innerHTML = uiIcon(keyword ? "close" : "search");
  }
  hydrateVisibleLinkCards(el.toolContent);
}

function bindHistoryAutoLoad() {
  const list = el.toolContent.querySelector("[data-history-list]");
  if (!list || list.dataset.boundHistoryScroll) return;
  list.dataset.boundHistoryScroll = "true";
  list.addEventListener("scroll", () => {
    if (list.scrollTop > 40) return;
    triggerHistoryAutoLoad();
  });
  list.addEventListener("wheel", (event) => {
    if (event.deltaY >= 0 || list.scrollTop > 2) return;
    triggerHistoryAutoLoad();
  });
}

function kv(label, value, copyable = false) {
  const display = value === undefined || value === null || value === "" ? "-" : value;
  return `
    <div class="kv-row">
      <span>${escapeHtml(label)}</span>
      <span class="kv-value">${copyable ? copyButton(display) : escapeHtml(display)}</span>
    </div>
  `;
}

function kvEditable(label, value, action) {
  const display = value === undefined || value === null || value === "" ? "-" : value;
  return `
    <div class="kv-row kv-row-editable">
      <span>${escapeHtml(label)}</span>
      <span class="kv-value kv-editable-value">
        <span>${escapeHtml(display)}</span>
        <button class="kv-edit-button" type="button" data-action="${escapeAttr(action)}" title="修改${escapeAttr(label)}" aria-label="修改${escapeAttr(label)}">
          ${uiIcon("edit")}
        </button>
      </span>
    </div>
  `;
}

function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function cleanDisplayText(value) {
  if (value === undefined || value === null) return "";
  const text = String(value).trim();
  if (!text) return "";
  const lowered = text.toLowerCase();
  if (lowered === "null" || lowered === "undefined" || lowered === "nan") return "";
  return text;
}

function firstDisplayValue(...values) {
  for (const value of values) {
    const text = cleanDisplayText(value);
    if (text) return text;
  }
  return "";
}

function isSameDisplayText(left, right) {
  const leftText = cleanDisplayText(left);
  const rightText = cleanDisplayText(right);
  return Boolean(leftText && rightText && leftText === rightText);
}

function unwrapPayloadData(payload) {
  let value = payload;
  const seen = new Set();
  while (value && typeof value === "object" && !Array.isArray(value) && !seen.has(value)) {
    seen.add(value);
    if (value.data !== undefined && Object.keys(value).some((key) => ["success", "message", "msg", "code", "status"].includes(key))) {
      value = value.data;
      continue;
    }
    break;
  }
  return value;
}

function findFirstArray(value) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return null;
  const direct = [value.records, value.rows, value.list, value.items, value.data, value.result].find(Array.isArray);
  if (direct) return direct;
  for (const nested of Object.values(value)) {
    if (Array.isArray(nested)) return nested;
    if (nested && typeof nested === "object") {
      const found = findFirstArray(nested);
      if (found) return found;
    }
  }
  return null;
}

function getRecordsDeep(payload) {
  return findFirstArray(unwrapPayloadData(payload)) || [];
}

function toNumber(value, fallback = 0) {
  if (value && typeof value === "object" && "value" in value) return toNumber(value.value, fallback);
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function getTotalDeep(payload) {
  const candidates = [];
  let cursor = payload;
  const seen = new Set();
  while (cursor && typeof cursor === "object" && !Array.isArray(cursor) && !seen.has(cursor)) {
    seen.add(cursor);
    candidates.push(cursor.total, cursor.count, cursor.totalCount, cursor.totalNum, cursor.allCount);
    cursor = cursor.data !== undefined ? cursor.data : cursor.result;
  }
  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== null && candidate !== "") return toNumber(candidate);
  }
  return getRecordsDeep(payload).length;
}

function renderNoticeFilterField(id, label, value, placeholder) {
  return `
    <label class="modal-field">
      <span>${escapeHtml(label)}</span>
      <input id="${escapeAttr(id)}" value="${escapeAttr(value)}" placeholder="${escapeAttr(placeholder)}" />
    </label>
  `;
}

function normalizeNoticeEvents(events = []) {
  return (events || []).map((item, index) => {
    if (item === null || item === undefined || item === "") return null;
    if (typeof item !== "object") {
      return { value: String(item), label: String(item) };
    }
    const value = firstValue(item.value, item.key, item.id, item.eventType, item.warnEvent, item.code, index);
    const label = firstValue(item.label, item.name, item.title, item.eventName, item.warnEventStr, item.text, value);
    return { value: String(value), label: String(label) };
  }).filter(Boolean);
}

function uniqueNumbers(values = []) {
  return [...new Set(values.map((value) => Number(value)).filter((value) => Number.isFinite(value) && value >= 0))];
}

function estimateNoticeUnread(payload, records = []) {
  const unread = firstValue(
    payload?.unread,
    payload?.unreadCount,
    payload?.data?.unread,
    payload?.data?.unreadCount,
    payload?.data?.totalUnread,
    payload?.data?.total?.unread
  );
  if (unread !== undefined) return toNumber(unread);
  const currentUnread = records.filter((item) => !item.consumed).length;
  if (currentUnread) return currentUnread;
  return getTotalDeep(payload);
}

function clonePlainObject(value) {
  try {
    return JSON.parse(JSON.stringify(value || {}));
  } catch {
    return {};
  }
}

function toPascalCase(value) {
  const text = String(value || "");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function castLike(value, reference) {
  if (typeof reference === "boolean") return value === true || value === "true";
  if (typeof reference === "number") {
    const number = Number(value);
    return Number.isNaN(number) ? reference : number;
  }
  if (reference === null && value === "") return null;
  return value;
}

function splitListValue(value) {
  return String(value || "")
    .split(/[\s,，;；]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function toDateTimeLocal(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function toDateInputValue(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function fromDateTimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString();
}

function formatFullTime(value) {
  if (!value) return "";
  let date;
  if (typeof value === "number") {
    date = new Date(value < 100000000000 ? value * 1000 : value);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function humanizeKey(key) {
  const text = String(key || "");
  const zh = {
    userCount: "用户总数",
    messageCount: "消息数",
    robotCount: "机器人数",
    replyCount: "回复数"
  };
  if (zh[text]) return zh[text];
  return text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/^./, (char) => char.toUpperCase());
}

function formatStatValue(value) {
  const number = Number(value);
  if (!Number.isNaN(number)) return Number.isInteger(number) ? String(number) : number.toFixed(2).replace(/\.?0+$/, "");
  return String(value ?? "-");
}

function contentTypeName(value) {
  const map = {
    0: "文本",
    1: "图片",
    2: "语音",
    3: "视频",
    4: "动图",
    5: "链接",
    6: "小程序",
    7: "文件"
  };
  return value === undefined || value === null || value === "" ? "" : (map[value] || String(value));
}

function messageDirectionName(item = {}) {
  const outgoing = Boolean(item.isSend || item.isSelf || item.isCustomerService || item.direction === "outgoing");
  return outgoing ? "客服回复" : "用户消息";
}

function renderSearchContent(text) {
  const value = String(text || "");
  if (!value) return "-";
  return linkifyMessageText(value);
}

function mergeUserInfo(contact, info) {
  return {
    ...(contact || {}),
    ...(info || {}),
    userNick: info?.nickName || contact?.userNick || contact?.nickName,
    userName: info?.userName || contact?.userName,
    userRemark: info?.remark || info?.userRemark || contact?.userRemark
  };
}

function formatTags(value) {
  if (!value) return "-";
  if (Array.isArray(value)) return value.length ? value.join("、") : "-";
  if (typeof value === "string") return value || "-";
  return JSON.stringify(value);
}

function normalizeUserTagList(value) {
  if (value === undefined || value === null || value === "") return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item === undefined || item === null || item === "") return "";
        if (typeof item === "object") {
          return firstDisplayValue(item.name, item.tagName, item.label, item.title, item.value, item.id);
        }
        return String(item).trim();
      })
      .filter(Boolean);
  }
  if (typeof value === "object") {
    return normalizeUserTagList(Object.values(value));
  }
  const text = String(value).trim();
  if (!text) return [];
  if (/^[\[{]/.test(text)) {
    try {
      const parsed = JSON.parse(text);
      const parsedTags = normalizeUserTagList(parsed);
      if (parsedTags.length) return parsedTags;
    } catch {
      // Plain backend strings fall through to delimiter parsing.
    }
  }
  return text
    .split(/[、,，;；|｜\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getUserMemberTagList(info = getActiveContactInfo()) {
  const tags = normalizeUserTagList(info?.sysTags);
  if (tags.length) return tags;
  return normalizeUserTagList(info?.memberTags || info?.userMemberTags);
}

function getUserNormalTagList(info = getActiveContactInfo()) {
  const tags = normalizeUserTagList(info?.tags);
  if (tags.length) return tags;
  return normalizeUserTagList(info?.labels || info?.normalTags || info?.remarkTags);
}

function formatMoney(value) {
  if (value === undefined || value === null || value === "") return "-";
  const number = Number(value);
  if (Number.isNaN(number)) return value;
  return number.toFixed(2).replace(/\.00$/, "");
}

function robotTypeName(value) {
  const map = {
    0: "微信PC版",
    1: "微信手机版",
    2: "企微PC版",
    6: "公众号",
    9: "企微手机版"
  };
  return map[value] || (value === undefined || value === null ? "-" : String(value));
}

function orderTypeLabel(value) {
  return ORDER_TYPES.find((item) => Number(item.value) === Number(value))?.label || String(value ?? "-");
}

function orderDeviceLabel(value) {
  return ORDER_DEVICE_TYPES.find((item) => Number(item.value) === Number(value))?.label || String(value ?? "-");
}

function copyButton(value, className = "") {
  const text = String(value ?? "-");
  const extraClass = className ? ` ${escapeAttr(className)}` : "";
  return `<button class="copy-value${extraClass}" type="button" data-copy="${escapeAttr(text)}" title="点击复制"><span>${escapeHtml(text)}</span>${uiIcon("copy")}</button>`;
}

function copyMoney(value, className = "money-hot") {
  return copyButton(formatCurrency(value), className);
}

function formatCurrency(value) {
  const formatted = formatMoney(value);
  return formatted === "-" ? "-" : `￥${formatted}`;
}

function formatRate(value) {
  if (value === undefined || value === null || value === "") return "-";
  const number = Number(value);
  if (Number.isNaN(number)) return `${value}%`;
  return `${number.toFixed(2).replace(/\.?0+$/, "")}%`;
}

function getAlimamaPillMeta() {
  const status = state.alimamaBridgeStatus || {};
  const counts = status.counts || {};
  const online = Number(counts.onlineCount || 0);
  const enabled = Number(counts.enabledCount || 0);
  const slider = Number(counts.sliderCount || 0);
  if (slider > 0) {
    return { cls: "is-slider", label: `联盟需滑块(${slider})`, title: "有淘宝联盟账号触发滑块验证，点击查看详情并唤起窗口处理" };
  }
  if (online > 0) {
    return { cls: "is-configured", label: `联盟在线 ${online}/${enabled || online}`, title: "淘宝联盟多账号助手已在线，支持一键跨号查单与丢单诊断" };
  }
  if (status.mode && status.mode !== "offline") {
    return { cls: "", label: "联盟已连", title: "淘宝联盟桥接已就绪" };
  }
  return { cls: "", label: "联盟查单", title: "查看淘宝联盟多账号状态、配置助手或跨号查单" };
}

function renderOrderFilters() {
  const bridgeConfigured = Boolean(state.operatorBridgeStatus?.configured);
  const alimamaMeta = getAlimamaPillMeta();
  const cached = getOrderCacheForContact(state.activeContact);
  const summary = getActiveAbnormalOrderSummary();
  const sub = state.orderAbnormalSubFilter || "all";
  return `
    <div class="order-filters">
      <div class="order-anomaly-bar">
        <label class="order-abnormal-toggle ${state.orderAbnormalOnly ? "is-checked" : ""}" title="筛选客户维权/退款/失效/未入账等阻碍提现的异常订单">
          <input type="checkbox" data-action="toggle-order-abnormal" ${state.orderAbnormalOnly ? "checked" : ""} />
          <span class="mini-switch-track" aria-hidden="true"></span>
          <span>显示异常 / 维权</span>
          ${summary.abnormalCount > 0 ? `<em class="order-abnormal-count">${summary.abnormalCount}</em>` : ""}
        </label>
        <div class="order-anomaly-actions">
          ${state.orderScanning
            ? `<button class="mini-action danger" type="button" data-action="stop-order-scan">停止</button>`
            : `<button class="mini-action primary" type="button" data-action="scan-abnormal-orders">${cached ? "重新获取" : "开始获取"}</button>`}
          <button class="mini-action ghost bridge-pill ${alimamaMeta.cls}" type="button" data-action="open-alimama-bridge-modal" title="${escapeAttr(alimamaMeta.title)}">
            ${escapeHtml(alimamaMeta.label)}
          </button>
          <button class="mini-action ghost bridge-pill ${bridgeConfigured ? "is-configured" : ""}" type="button" data-action="open-operator-bridge-modal" title="${bridgeConfigured ? "已接入 3.52youzai.com 运营商 Token" : "可选配置 3.52youzai.com 运营商 Token"}">
            ${bridgeConfigured ? "已接3.52" : "配3.52Token"}
          </button>
        </div>
      </div>
      ${state.orderAbnormalOnly ? `
        <div class="order-anomaly-subbar" role="group" aria-label="异常订单子筛选">
          <button class="filter-chip ${sub === "all" ? "is-active" : ""}" type="button" data-order-anomaly-sub="all">全部异常 (${summary.abnormalCount})</button>
          <button class="filter-chip ${sub === "rights_only" ? "is-active" : ""}" type="button" data-order-anomaly-sub="rights_only">阻碍提现/维权 (${summary.blockingCount})</button>
          <button class="filter-chip ${sub === "unaccounted" ? "is-active" : ""}" type="button" data-order-anomaly-sub="unaccounted">未入账/失效 (${summary.unaccountedCount})</button>
        </div>
      ` : `
        <div class="order-device-tabs" role="group" aria-label="订单接入端">
          ${ORDER_DEVICE_TYPES.map((item) => `
            <button class="${Number(state.orderDeviceType) === item.value ? "is-active" : ""}" type="button" data-order-device="${item.value}">
              ${escapeHtml(item.label)}
            </button>
          `).join("")}
        </div>
        <div class="order-type-grid" role="group" aria-label="订单平台">
          ${ORDER_TYPES.map((item) => `
            <button class="${Number(state.orderType) === item.value ? "is-active" : ""}" type="button" data-order-type="${item.value}">
              ${escapeHtml(item.label)}
            </button>
          `).join("")}
        </div>
      `}
      <div class="order-filter-bottom">
        <div class="order-search">
          <input data-order-keyword value="${escapeAttr(state.orderKeyword)}" placeholder="${state.orderAbnormalOnly ? "筛选异常订单号/商品名" : "请输入订单编号"}" />
          <button type="button" class="icon-search-button" data-action="search-order" title="搜索订单" aria-label="搜索订单">${uiIcon("search")}</button>
        </div>
        <button class="mini-action alimama-trigger" type="button" data-action="search-alimama-order" title="跨全部淘宝联盟账号并发直查当前单号（空输入时拉取近7天联盟订单）" ${state.alimamaLookupLoading ? "disabled" : ""}>${state.alimamaLookupLoading ? "联盟查单中..." : "查联盟"}</button>
        <label class="rebate-toggle">
          <span>隐藏返利</span>
          <input type="checkbox" data-action="toggle-rebate" ${state.hideRebate ? "checked" : ""} />
        </label>
      </div>
    </div>
  `;
}

function renderOrderLookupNotice() {
  const notice = state.orderLookupNotice;
  const aiResult = state.orderLookupAiResult;
  const aiLoading = Boolean(state.orderLookupAiLoading);
  const alimamaLookup = state.alimamaLookupResults;
  const alimamaDiag = state.alimamaDiagnoseResults;
  const blocks = [];

  if (notice?.text) {
    const toneClass = notice.tone ? ` is-${escapeAttr(notice.tone)}` : "";
    const noticeOrderNo = String(notice.orderNo || "").trim();
    blocks.push(`
      <div class="order-lookup-notice${toneClass}">
        <div class="order-lookup-notice-top">
          <span class="order-lookup-notice-text">${escapeHtml(notice.text)}</span>
          <button class="mini-action outline icon-mini-action" type="button" data-action="dismiss-order-notice" title="关闭提示" aria-label="关闭提示">×</button>
        </div>
        <div class="order-lookup-notice-actions">
          ${noticeOrderNo ? `<button class="mini-action outline" type="button" data-action="lookup-alimama-order" data-order-no="${escapeAttr(noticeOrderNo)}" ${state.alimamaLookupLoading ? "disabled" : ""}>${state.alimamaLookupLoading ? "查联盟中..." : "跨联盟查单"}</button>` : ""}
          ${noticeOrderNo ? `<button class="mini-action outline" type="button" data-action="diagnose-alimama-order" data-order-no="${escapeAttr(noticeOrderNo)}" ${state.alimamaDiagnoseLoading ? "disabled" : ""}>${state.alimamaDiagnoseLoading ? "诊断中..." : "官方丢单诊断"}</button>` : ""}
          ${notice.canAiAnalyze ? `<button class="mini-action primary" type="button" data-action="ai-analyze-order" ${aiLoading ? "disabled" : ""}>${aiLoading ? "AI分析中..." : "AI识单分析"}</button>` : ""}
        </div>
      </div>
    `);
  }

  if (alimamaLookup) {
    const orders = Array.isArray(alimamaLookup.orders) ? alimamaLookup.orders : [];
    const perAcc = Array.isArray(alimamaLookup.perAccount) ? alimamaLookup.perAccount : [];
    const summary = alimamaLookup.summary;
    const summaryLines = Array.isArray(summary?.lines) ? summary.lines : [];
    const hasLostLines = Boolean(summary?.diagnosedCount || summary?.noRelationCount || summary?.invalidCount);
    blocks.push(`
      <div class="alimama-lookup-card">
        <div class="alimama-card-head">
          <div class="alimama-card-title">
            <strong>淘宝联盟多号直查</strong>
            <span class="alimama-count-pill ${orders.length > 0 ? "is-hit" : ""}">命中 ${orders.length} 条</span>
          </div>
          <button class="mini-action outline" type="button" data-action="dismiss-alimama-results">收起</button>
        </div>
        <div class="alimama-card-toolbar">
          ${summary?.plainText ? `<button class="mini-action primary" type="button" data-action="fill-alimama-reply" data-summary-mode="lookup-plain">填入纯摘要</button>` : ""}
          ${hasLostLines ? `<button class="mini-action outline" type="button" data-action="insert-alimama-cert" data-cert-source="lookup">插入核验图</button>` : ""}
          ${hasLostLines ? `<button class="mini-action outline" type="button" data-action="preview-alimama-cert" data-cert-source="lookup">预览核验图</button>` : ""}
          ${alimamaLookup.queriedOrderNos?.[0] ? `<button class="mini-action outline" type="button" data-action="diagnose-alimama-order" data-order-no="${escapeAttr(alimamaLookup.queriedOrderNos[0])}" ${state.alimamaDiagnoseLoading ? "disabled" : ""}>丢单/无补贴诊断</button>` : ""}
        </div>
        ${summaryLines.length ? `
          <div class="alimama-summary-lines">
            ${summaryLines.map((line) => {
              const cls = line.state === "found" ? "is-found" : (line.state === "lost_reason" ? "is-reason" : (line.state === "invalid" ? "is-invalid" : "is-empty"));
              const canCertLine = line.state !== "found";
              return `
                <div class="alimama-summary-line ${cls}">
                  <div class="alimama-summary-text">${escapeHtml(line.plainLine)}</div>
                  ${(line.accountLabel || canCertLine) ? `
                    <div class="alimama-summary-foot">
                      ${line.accountLabel ? `<span class="order-platform-tag">${escapeHtml(line.accountLabel)}</span>` : `<span></span>`}
                      ${canCertLine ? `<button class="mini-action outline" type="button" data-action="insert-alimama-cert" data-cert-source="lookup" data-order-no="${escapeAttr(line.orderNo)}">插入核验图</button>` : ""}
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
          </div>
        ` : ""}
        ${perAcc.length ? `<div class="alimama-acc-summary">${perAcc.map((item) => `<span class="alimama-acc-chip ${item.hitCount > 0 ? "is-hit" : ""}">${escapeHtml(item.label || item.mmNick || item.accountId)}: ${item.status === "online" ? `命中 ${item.hitCount}` : escapeHtml(item.error || item.status)}</span>`).join("")}</div>` : ""}
        ${orders.length ? orders.slice(0, 8).map((o, idx) => `
          <div class="alimama-hit-row">
            <div class="alimama-hit-head">
              <span class="order-platform-tag">${escapeHtml(o.accountLabel || o.mmNick || "联盟账号")}</span>
              <strong>${escapeHtml(o.status || "未知")}</strong>
              <span class="muted">单号 ${escapeHtml(o.orderNo)}</span>
              <button class="mini-action primary" type="button" data-action="fill-alimama-reply" data-idx="${idx}" style="margin-left:auto;">填入话术</button>
            </div>
            <div class="alimama-hit-title">${escapeHtml(o.title || "无商品标题")}</div>
            <div class="alimama-hit-meta">实付 ¥${Number(o.amount || 0).toFixed(2)} · 预估佣金 ¥${Number(o.income || 0).toFixed(2)} (${Number(o.commissionRate || 0)}%) · 补贴 ¥${Number(o.subsidyFee || 0).toFixed(2)}${o.siteName ? ` · 推广位 ${escapeHtml(o.siteName)}/${escapeHtml(o.adzoneName || "")}` : ""}</div>
          </div>
        `).join("") : (!summaryLines.length ? `<div class="muted">所有在线联盟账号均未检索到该订单，可点击上方“丢单/无补贴诊断”向淘宝联盟官方助手核实。</div>` : "")}
      </div>
    `);
  }

  if (alimamaDiag) {
    const diagList = Array.isArray(alimamaDiag.results) ? alimamaDiag.results : [];
    const diagSummary = alimamaDiag.summary;
    const diagLines = Array.isArray(diagSummary?.lines) ? diagSummary.lines : [];
    blocks.push(`
      <div class="alimama-lookup-card">
        <div class="alimama-card-head">
          <div class="alimama-card-title">
            <strong>官方查单助手诊断</strong>
          </div>
          <button class="mini-action outline" type="button" data-action="dismiss-alimama-results">收起</button>
        </div>
        ${alimamaDiag.orderNo ? `<div class="alimama-card-sub">单号：${escapeHtml(alimamaDiag.orderNo)}</div>` : ""}
        <div class="alimama-card-toolbar">
          ${diagSummary?.plainText ? `<button class="mini-action primary" type="button" data-action="fill-alimama-reply" data-summary-mode="diag-plain">填入纯摘要</button>` : ""}
          <button class="mini-action outline" type="button" data-action="insert-alimama-cert" data-cert-source="diag">插入核验图</button>
          <button class="mini-action outline" type="button" data-action="preview-alimama-cert" data-cert-source="diag">预览核验图</button>
        </div>
        ${diagLines.length ? `
          <div class="alimama-summary-lines">
            ${diagLines.map((line) => `
              <div class="alimama-summary-line ${line.state === "diagnosed" ? "is-reason" : "is-empty"}">
                <div class="alimama-summary-text">${escapeHtml(line.plainLine)}</div>
                ${line.accountLabel ? `
                  <div class="alimama-summary-foot">
                    <span class="order-platform-tag">${escapeHtml(line.accountLabel)}</span>
                  </div>
                ` : ""}
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${diagList.map((d, idx) => `
          <div class="alimama-hit-row ${d.hasRelation ? "is-hit" : ""}">
            <div class="alimama-hit-head">
              <span class="order-platform-tag">${escapeHtml(d.label || d.mmNick || d.accountId)}</span>
              <strong>${d.hasRelation ? "归属命中" : (d.error ? "异常" : "无推广关系")}</strong>
              <div class="order-lookup-notice-actions" style="margin-left:auto;">
                ${!d.error && (d.conclusion || d.rawText) ? `<button class="mini-action outline" type="button" data-action="insert-alimama-cert" data-cert-source="diag-item" data-diag-idx="${idx}">插入核验图</button>` : ""}
                ${d.conclusion ? `<button class="mini-action primary" type="button" data-action="fill-alimama-reply" data-diag-idx="${idx}">填入诊断话术</button>` : ""}
              </div>
            </div>
            <div class="alimama-hit-meta" style="white-space:pre-wrap;">${escapeHtml(d.error || d.conclusion || d.rawText || "无返回")}</div>
          </div>
        `).join("")}
      </div>
    `);
  }

  if (aiResult) {
    blocks.push(`
      <div class="order-ai-analysis-card">
        <div class="order-ai-analysis-head">
          <strong>AI 识单分析${aiResult.platformLabel ? ` · ${escapeHtml(aiResult.platformLabel)}` : ""}</strong>
          <button class="mini-action ghost" type="button" data-action="dismiss-order-notice">收起</button>
        </div>
        <div>${escapeHtml(aiResult.summary || aiResult.reason || "")}</div>
        ${aiResult.matchedOrderNo || aiResult.platformKey ? `
          <div class="order-lookup-notice-actions">
            <button class="mini-action primary" type="button" data-action="apply-ai-order-lookup">按 AI 结果定位查单</button>
          </div>
        ` : ""}
      </div>
    `);
  }

  return blocks.join("");
}

function renderOrders() {
  const noticeHtml = renderOrderLookupNotice();
  if (state.orderAbnormalOnly) {
    const cached = getOrderCacheForContact(state.activeContact);
    const summary = getActiveAbnormalOrderSummary();
    const list = getDisplayedOrderList();
    const statusBanner = state.orderScanning
      ? `<div class="order-scan-banner is-scanning"><strong>正在扫描</strong><span>${escapeHtml(state.orderScanProgress || "正在扫描多平台订单...")}</span></div>`
      : cached
        ? `<div class="order-scan-banner"><span>已扫描 <b>${summary.totalScanned}</b> 笔订单 · 发现异常 <b>${summary.abnormalCount}</b> 笔（阻碍提现 <b>${summary.blockingCount}</b> 笔）</span><em>${escapeHtml(formatShortDateTime(cached.scannedAt))}</em></div>`
        : state.orders.length
          ? `<div class="order-scan-banner"><span>已先按当前已加载订单筛选；点击上方“开始获取”可跨平台深度排查。</span></div>`
          : "";

    if (!list.length) {
      return `
        ${noticeHtml}
        ${statusBanner}
        <div class="tool-section-body">
          <p class="empty-state">${state.orderScanning ? "正在排查维权/退款与未入账订单，命中后会立即显示..." : "暂未发现命中的维权、退款或未入账异常订单；可点击“开始获取”全平台扫描或接入 3.52youzai Token。"}</p>
        </div>
      `;
    }

    return `
      ${noticeHtml}
      ${statusBanner}
      <div class="order-list">
        ${list.map(renderOrderCard).join("")}
      </div>
    `;
  }

  const totalText = state.orderTotal ? `共 ${state.orderTotal} 条` : "无订单";
  if (!state.orders.length) {
    return `
      ${noticeHtml}
      <div class="order-summary">
        <span>${escapeHtml(orderDeviceLabel(state.orderDeviceType))} / ${escapeHtml(orderTypeLabel(state.orderType))}</span>
        <span>${escapeHtml(totalText)}</span>
      </div>
      <div class="tool-section-body">
        <p class="empty-state">当前筛选没有返回订单数据；可勾选“显示异常 / 维权”自动跨通道扫描。</p>
      </div>
    `;
  }

  return `
    ${noticeHtml}
    <div class="order-summary">
      <span>${escapeHtml(orderDeviceLabel(state.orderDeviceType))} / ${escapeHtml(orderTypeLabel(state.orderType))}</span>
      <span>${escapeHtml(totalText)}</span>
    </div>
    <div class="order-list">
      ${state.orders.map(renderOrderCard).join("")}
    </div>
    <div class="pager-row">
      <button class="mini-action" type="button" data-action="prev-orders" ${state.orderPage <= 1 ? "disabled" : ""}>上一页</button>
      <span>第 ${state.orderPage} 页</span>
      <button class="mini-action" type="button" data-action="next-orders" ${hasNextOrderPage() ? "" : "disabled"}>下一页</button>
    </div>
  `;
}

function hasNextOrderPage() {
  return state.orders.length >= 10 && (!state.orderTotal || state.orderPage * 10 < state.orderTotal);
}

function getOrderExplainKey(order = {}) {
  return `${String(order.parentOrderNo || order.orderNo || "").trim()}::${String(order.childOrderNo || "").trim()}`;
}

function renderOrderCard(order) {
  const title = order.title || "接口未返回商品标题";
  const anomaly = order.anomaly || (window.YouChatOrderAnomaly ? window.YouChatOrderAnomaly.classifyOrderAbnormality(order) : { abnormal: false });
  const lifecycle = window.YouChatOrderMatcher?.classifyOrderLifecycle?.(order) || null;
  const orderKey = getOrderExplainKey(order);
  const platformName = order.platformName || "订单";
  const highlightTarget = normalizeOrderNo(state.highlightedOrderNo || "");
  const isHighlighted = Boolean(
    highlightTarget
    && [order.orderNo, order.parentOrderNo, order.childOrderNo].some((val) => {
      const clean = normalizeOrderNo(val);
      return clean && (clean === highlightTarget || clean.includes(highlightTarget) || highlightTarget.includes(clean));
    })
  );
  return `
    <article class="order-card ${anomaly.abnormal ? `is-abnormal is-abnormal-${escapeAttr(anomaly.severity || "notice")}` : ""}${isHighlighted ? " is-lookup-highlight" : ""}">
      ${anomaly.abnormal ? `
        <div class="order-anomaly-banner is-${escapeAttr(anomaly.severity || "notice")}">
          <div class="order-anomaly-tags">
            <span class="order-anomaly-badge">${escapeHtml(anomaly.badgeLabel)}</span>
            <span class="order-platform-tag">${escapeHtml(platformName)}</span>
            ${order.ym ? `<span class="order-month-tag">${escapeHtml(order.ym)}</span>` : ""}
          </div>
          <button class="mini-action primary" type="button" data-order-explain="${escapeAttr(orderKey)}">填入解释话术</button>
        </div>
      ` : lifecycle ? `
        <div class="order-anomaly-tags" style="margin-bottom:6px;">
          <span class="order-lifecycle-pill is-tone-${escapeAttr(lifecycle.tone || "info")}">${escapeHtml(lifecycle.label)}</span>
          <span class="order-platform-tag">${escapeHtml(platformName)}</span>
          ${order.ym ? `<span class="order-month-tag">${escapeHtml(order.ym)}</span>` : ""}
        </div>
      ` : ""}
      <div class="order-row">
        ${order.imageUrl ? `<img class="order-image" src="${escapeAttr(getDisplayMediaUrl(order.imageUrl))}" alt="">` : `<span class="order-image order-image-fallback">${escapeHtml(platformName.slice(0, 1))}</span>`}
        <div class="order-main">
          <h4 title="${escapeAttr(title)}">${escapeHtml(title)}</h4>
          <p class="order-pay">付款金额：${copyMoney(order.amount, "money-pay")}</p>
          <div class="order-fields">
            <span>订单编号：</span>${copyButton(order.orderNo, "order-link")}
            <span>订单状态：</span><span>${escapeHtml(order.status)}</span>
            <span>创建时间：</span><span>${escapeHtml(order.createdAt || "-")}</span>
            <span>付款时间：</span><span>${escapeHtml(order.paidAt || "-")}</span>
            ${order.flowAt ? `<span>结算/售后：</span><span>${escapeHtml(order.flowAt)}</span>` : ""}
          </div>
          ${state.hideRebate ? "" : `
            <div class="rebate-info">
              <span>收入：${copyMoney(order.income, "money-pay")}</span>
              <span>提成：${copyButton(formatRate(order.commissionRate), "money-pay")}</span>
              <span>买家：${copyMoney(order.buyerRebate, "money-pay")}</span>
              <span>利润：${copyMoney(order.profit, "money-profit")}</span>
            </div>
          `}
          <div class="order-card-foot">
            ${anomaly.abnormal ? `<small class="order-anomaly-reason">${escapeHtml(anomaly.reason)}</small>` : `<span>${escapeHtml(platformName)}</span>`}
            <div class="order-card-foot-btns">
              ${order.detailLink ? `<a class="mini-action ghost" href="${escapeAttr(order.detailLink)}" target="_blank" rel="noopener noreferrer">详情</a>` : ""}
              ${!anomaly.abnormal ? `<button class="mini-action ghost" type="button" data-order-explain="${escapeAttr(orderKey)}">引用订单</button>` : ""}
            </div>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderAccountDetails() {
  if (!state.accountDetails.length) {
    return '<div class="tool-section-body"><p class="empty-state">当前用户没有返回账户流水。</p></div>';
  }

  const totalText = state.accountDetailTotal ? `共 ${state.accountDetailTotal} 条` : "";
  return `
    <div class="detail-summary">
      <span>${escapeHtml(getContactUserName(state.activeContact) || "")}</span>
      <span>${escapeHtml(totalText)}</span>
    </div>
    <div class="detail-table-wrap">
      <table class="detail-table">
        <thead>
          <tr>
            <th>余额</th>
            <th>积分</th>
            <th>明细类型</th>
            <th>日期</th>
          </tr>
        </thead>
        <tbody>
          ${state.accountDetails.map((row) => `
            <tr>
              <td>${copyButton(formatMoney(row.balance))}</td>
              <td>${copyButton(row.integral)}</td>
              <td>${copyButton(row.typeName)}</td>
              <td>${copyButton(row.date)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
    <div class="pager-row">
      <button class="mini-action" type="button" data-action="prev-details" ${state.accountDetailPage <= 1 ? "disabled" : ""}>上一页</button>
      <span>第 ${state.accountDetailPage} 页</span>
      <button class="mini-action" type="button" data-action="next-details" ${state.accountDetails.length < 20 ? "disabled" : ""}>下一页</button>
    </div>
  `;
}

function handleToolClick(event) {
  if (handlePreviewClickTarget(event)) return;

  const campaignOpenTarget = event.target.closest("[data-campaign-open]");
  if (campaignOpenTarget) {
    const finding = state.campaignSkill?.findings?.find((item) => String(item.key) === String(campaignOpenTarget.dataset.campaignOpen));
    if (finding) openCampaignFindingContact(finding).catch((error) => toast(`打开会话失败：${error.message}`, true));
    return;
  }

  const campaignTarget = event.target.closest("[data-campaign-action]");
  if (campaignTarget) {
    actOnCampaignFinding(campaignTarget.dataset.campaignKey, campaignTarget.dataset.campaignAction);
    return;
  }

  const quickSendTarget = event.target.closest("[data-quick-send]");
  if (quickSendTarget) {
    setReplyTextContent(escapeHtml(quickSendTarget.dataset.quickSend || "").replace(/\r?\n/g, "<br>"));
    updateComposerStatus();
    if (isMobileWorkbench()) setMobilePanel("chat");
    sendText();
    return;
  }

  const quickFillTarget = event.target.closest("[data-quick-fill]");
  if (quickFillTarget) {
    setReplyTextContent(escapeHtml(quickFillTarget.dataset.quickFill || "").replace(/\r?\n/g, "<br>"));
    updateComposerStatus();
    if (isMobileWorkbench()) setMobilePanel("chat");
    el.replyText.focus();
    return;
  }

  const quickEditTarget = event.target.closest("[data-quick-edit]");
  if (quickEditTarget) {
    const faq = state.faqs.find((item) => String(item.id) === String(quickEditTarget.dataset.quickEdit));
    if (faq) showEditFaqModal(faq);
    return;
  }

  const campaignFilterTarget = event.target.closest("[data-campaign-filter]");
  if (campaignFilterTarget) {
    state.campaignStatusFilter = campaignFilterTarget.dataset.campaignFilter || "actionable";
    rerenderSkillPanelPreservingScroll();
    return;
  }

  const skillApplyTarget = event.target.closest("[data-skill-apply]");
  if (skillApplyTarget) {
    applySkillById(skillApplyTarget.dataset.skillApply);
    if (isMobileWorkbench()) setMobilePanel("chat");
    return;
  }

  const skillSendTarget = event.target.closest("[data-skill-send]");
  if (skillSendTarget) {
    if (isMobileWorkbench()) setMobilePanel("chat");
    sendSkillById(skillSendTarget.dataset.skillSend);
    return;
  }

  const skillEditTarget = event.target.closest("[data-skill-edit]");
  if (skillEditTarget) {
    const targetSkill = state.replySkills.find((item) => String(item.id) === String(skillEditTarget.dataset.skillEdit));
    if (targetSkill) showSaveSkillModal(targetSkill);
    return;
  }

  const skillOptimizeTarget = event.target.closest("[data-skill-optimize]");
  if (skillOptimizeTarget) {
    optimizeSkillById(skillOptimizeTarget.dataset.skillOptimize);
    return;
  }

  const skillResetLearningTarget = event.target.closest("[data-skill-reset-learning]");
  if (skillResetLearningTarget) {
    resetSkillLearningById(skillResetLearningTarget.dataset.skillResetLearning);
    return;
  }

  const faqCategoryTarget = event.target.closest("[data-faq-category]");
  if (faqCategoryTarget) {
    updateFaqKeyword();
    state.faqCategory = faqCategoryTarget.dataset.faqCategory;
    state.faqPage = 1;
    loadFaq();
    return;
  }

  const skillCategoryTarget = event.target.closest("[data-skill-category]");
  if (skillCategoryTarget) {
    state.skillCategory = skillCategoryTarget.dataset.skillCategory || SKILL_CATEGORY_ALL;
    renderToolContent();
    return;
  }

  const explainTarget = event.target.closest("[data-order-explain]");
  if (explainTarget) {
    fillAbnormalOrderReply(explainTarget.dataset.orderExplain || "");
    return;
  }

  const anomalySubTarget = event.target.closest("[data-order-anomaly-sub]");
  if (anomalySubTarget) {
    updateOrderKeyword();
    state.orderAbnormalSubFilter = anomalySubTarget.dataset.orderAnomalySub || "all";
    renderToolContent();
    return;
  }

  const deviceTarget = event.target.closest("[data-order-device]");
  if (deviceTarget) {
    updateOrderKeyword();
    state.orderDeviceType = Number(deviceTarget.dataset.orderDevice);
    loadOrders(1);
    return;
  }

  const typeTarget = event.target.closest("[data-order-type]");
  if (typeTarget) {
    updateOrderKeyword();
    state.orderType = Number(typeTarget.dataset.orderType);
    loadOrders(1);
    return;
  }

  const actionTarget = event.target.closest("[data-action]");
  if (!actionTarget) return;

  const action = actionTarget.dataset.action;
  if (action === "open-abnormal-orders") {
    openAbnormalOrdersView();
  } else if (action === "refresh-user") {
    loadContactInfo();
  } else if (action === "refresh-robot-info") {
    refreshActiveRobotInfo();
  } else if (action === "edit-user-type") {
    showUserTypeModal();
  } else if (action === "edit-member-tags") {
    showMemberTagsModal();
  } else if (action === "edit-balance") {
    showBalanceIntegralModal("balance");
  } else if (action === "edit-integral") {
    showBalanceIntegralModal("integral");
  } else if (action === "edit-user-remark") {
    showUserRemarkModal();
  } else if (action === "edit-user-tags") {
    showUserTagsModal();
  } else if (action === "refresh-faq") {
    updateFaqKeyword();
    loadFaq();
  } else if (action === "search-faq") {
    updateFaqKeyword();
    state.faqPage = 1;
    loadFaq();
  } else if (action === "refresh-order") {
    updateOrderKeyword();
    if (state.orderAbnormalOnly) {
      scanCustomerAbnormalOrders({ force: true });
    } else {
      loadOrders(state.orderPage);
    }
  } else if (action === "search-order") {
    updateOrderKeyword();
    if (state.orderAbnormalOnly) {
      renderToolContent();
    } else {
      loadOrders(1);
    }
  } else if (action === "toggle-order-abnormal") {
    state.orderAbnormalOnly = Boolean(actionTarget.checked);
    renderToolContent();
    if (state.orderAbnormalOnly) {
      if (!getOrderCacheForContact(state.activeContact) && getContactUserName(state.activeContact)) {
        scanCustomerAbnormalOrders({ auto: true });
      }
    } else {
      stopOrderScan({ silent: true });
      if (!state.orders.length && getContactUserName(state.activeContact)) {
        loadOrders(1);
      }
    }
  } else if (action === "scan-abnormal-orders") {
    state.orderAbnormalOnly = true;
    scanCustomerAbnormalOrders({ force: true });
  } else if (action === "stop-order-scan") {
    stopOrderScan();
  } else if (action === "export-orders-csv") {
    exportCurrentOrdersCsv();
  } else if (action === "open-operator-bridge-modal") {
    showOperatorBridgeModal();
  } else if (action === "open-alimama-bridge-modal") {
    showAlimamaBridgeModal();
  } else if (action === "search-alimama-order") {
    updateOrderKeyword();
    runAlimamaOrderLookup(state.orderKeyword);
  } else if (action === "lookup-alimama-order") {
    runAlimamaOrderLookup(actionTarget.dataset.orderNo || state.orderKeyword);
  } else if (action === "diagnose-alimama-order") {
    runAlimamaOrderDiagnose(actionTarget.dataset.orderNo || state.orderKeyword);
  } else if (action === "fill-alimama-reply") {
    fillAlimamaResultReply(actionTarget.dataset);
  } else if (action === "insert-alimama-cert") {
    insertAlimamaCertIntoComposer(actionTarget.dataset);
  } else if (action === "preview-alimama-cert") {
    previewAlimamaCertModal(actionTarget.dataset);
  } else if (action === "dismiss-alimama-results") {
    state.alimamaLookupResults = null;
    state.alimamaDiagnoseResults = null;
    renderToolContent();
  } else if (action === "dismiss-order-notice") {
    state.orderLookupNotice = null;
    state.orderLookupAiResult = null;
    renderToolContent();
  } else if (action === "ai-analyze-order") {
    runAiOrderDisambiguation(state.orderLookupNotice || {});
  } else if (action === "apply-ai-order-lookup") {
    const aiRes = state.orderLookupAiResult;
    if (aiRes) {
      if (aiRes.matchedOrderNo) {
        lookupOrderNumberInPanel(aiRes.matchedOrderNo, {
          explicitPlatformKey: aiRes.platformKey || ""
        });
      } else if (aiRes.platformKey && window.YouChatOrderMatcher?.PLATFORM_KEY_TO_ORDER_TYPE?.[aiRes.platformKey] !== undefined) {
        state.orderType = window.YouChatOrderMatcher.PLATFORM_KEY_TO_ORDER_TYPE[aiRes.platformKey];
        state.orderAbnormalOnly = false;
        state.orderKeyword = aiRes.searchKeyword || "";
        loadOrders(1);
      }
    }
  } else if (action === "toggle-rebate") {
    state.hideRebate = actionTarget.checked;
    renderToolContent();
  } else if (action === "refresh-details") {
    loadAccountDetails(state.accountDetailPage);
  } else if (action === "prev-orders") {
    loadOrders(Math.max(1, state.orderPage - 1));
  } else if (action === "next-orders") {
    if (hasNextOrderPage()) loadOrders(state.orderPage + 1);
  } else if (action === "prev-details") {
    loadAccountDetails(Math.max(1, state.accountDetailPage - 1));
  } else if (action === "next-details") {
    loadAccountDetails(state.accountDetailPage + 1);
  } else if (action === "refresh-history") {
    loadHistoryMessages(1, "replace", { keepPosition: true });
  } else if (action === "more-history") {
    if (state.historyHasMore) loadHistoryMessages(state.historyPage + 1, "append");
  } else if (action === "refresh-skills") {
    loadReplySkills();
  } else if (action === "new-skill") {
    showSaveSkillModal();
  } else if (action === "cleanup-skills") {
    cleanupReplySkillsServer();
  } else if (action === "open-training-center") {
    window.open("/skill-training.html", "_blank", "noopener,noreferrer");
  } else if (action === "trim-skill-learning") {
    trimSkillLearningNoise();
  } else if (action === "search-skills") {
    updateSkillKeyword();
    renderToolContent();
  } else if (action === "clear-history-filter") {
    state.historyKeyword = "";
    const input = el.toolContent.querySelector("[data-history-keyword]");
    if (input) {
      input.value = "";
      input.focus();
    }
    refreshHistoryFilteredView();
  } else if (action === "toggle-skill-auto") {
    state.skillAutoReply = actionTarget.checked;
    localStorage.setItem("youchat.skill.autoReply", String(state.skillAutoReply));
    renderToolContent();
  } else if (action === "toggle-skill-learn") {
    state.skillAutoLearn = actionTarget.checked;
    localStorage.setItem("youchat.skill.autoLearn", String(state.skillAutoLearn));
    renderToolContent();
  } else if (action === "toggle-campaign-global") {
    saveCampaignSkillSettings({ globalEnabled: actionTarget.checked });
  } else if (action === "toggle-campaign-enabled") {
    saveCampaignSkillSettings({ enabled: actionTarget.checked });
  } else if (action === "toggle-campaign-auto") {
    saveCampaignSkillSettings({ autoSend: actionTarget.checked });
  } else if (action === "toggle-campaign-config") {
    state.campaignConfigOpen = !state.campaignConfigOpen;
    rerenderSkillPanelPreservingScroll();
  } else if (action === "save-campaign-config") {
    saveCampaignConfigFromPanel();
  } else if (action === "ignore-all-campaign") {
    ignoreAllCampaignFindings();
  } else if (action === "scan-campaign-current") {
    runCampaignSkillScan("current");
  } else if (action === "scan-campaign-recent") {
    runCampaignSkillScan("recent");
  } else if (action === "apply-skill-match") {
    const suggestion = buildSkillSuggestion();
    if (suggestion) {
      appendAiSuggestion(suggestion);
      useAiSuggestion();
    }
  } else if (action === "send-skill-match") {
    const suggestion = buildSkillSuggestion();
    if (suggestion) sendSuggestionSteps(suggestion);
  } else if (action === "optimize-skill-match") {
    const suggestion = buildSkillSuggestion();
    if (suggestion?.skillId) optimizeSkillById(suggestion.skillId);
  }
}

function handleToolInput(event) {
  if (event.target.matches("[data-history-keyword]")) {
    state.historyKeyword = event.target.value || "";
    refreshHistoryFilteredView();
  }
}

function handleToolKeydown(event) {
  if (event.key !== "Enter") return;
  if (event.target.matches("[data-order-keyword]")) {
    updateOrderKeyword();
    if (state.orderAbnormalOnly) renderToolContent();
    else loadOrders(1);
  }
  if (event.target.matches("[data-faq-keyword]")) {
    updateFaqKeyword();
    state.faqPage = 1;
    loadFaq();
  }
  if (event.target.matches("[data-skill-keyword]")) {
    updateSkillKeyword();
    renderToolContent();
  }
  if (event.target.matches("[data-history-keyword]")) {
    state.historyKeyword = event.target.value || "";
    refreshHistoryFilteredView();
  }
}

function updateOrderKeyword() {
  const input = el.toolContent.querySelector("[data-order-keyword]");
  state.orderKeyword = input?.value.trim() || "";
}

function updateFaqKeyword() {
  const input = el.toolContent.querySelector("[data-faq-keyword]");
  state.faqKeyword = input?.value.trim() || "";
}

function updateSkillKeyword() {
  const input = el.toolContent.querySelector("[data-skill-keyword]");
  state.skillKeyword = input?.value.trim() || "";
}

function getSkillById(id) {
  return state.replySkills.find((skill) => String(skill.id) === String(id));
}

async function replaceReplySkill(nextSkill) {
  const id = String(nextSkill?.id || "");
  if (!id) throw new Error("缺少技能编号");
  const index = state.replySkills.findIndex((skill) => String(skill.id) === id);
  if (index < 0) throw new Error("没有找到要更新的 skill");
  const merged = {
    ...state.replySkills[index],
    ...nextSkill,
    updatedAt: new Date().toISOString()
  };
  state.replySkills = [
    ...state.replySkills.slice(0, index),
    merged,
    ...state.replySkills.slice(index + 1)
  ];
  await saveReplySkills();
  return getSkillById(id) || merged;
}

function normalizeSkillReplySteps(steps = []) {
  const textSteps = [];
  const imageSteps = [];
  const seenImages = new Set();
  steps.forEach((step) => {
    if (!step) return;
    if (step.type === "image") {
      const url = normalizeImageUrl(step.url || step.content || "");
      if (!url || seenImages.has(url)) return;
      seenImages.add(url);
      imageSteps.push({
        type: "image",
        url,
        label: step.label || "技能图片"
      });
      return;
    }
    const content = String(step.content || "").trim();
    if (!content) return;
    textSteps.push({ type: "text", content });
  });
  return [...textSteps, ...imageSteps].slice(0, 8);
}

function mergeTextWithExistingSkillImages(textSteps, skill, options = {}) {
  const normalizedSteps = normalizeSkillReplySteps(textSteps);
  if (options.replaceImages) return normalizedSteps;
  const hasExplicitImages = normalizedSteps.some((step) => step.type === "image");
  if (hasExplicitImages) return normalizedSteps;
  const baseImageSteps = getSkillSteps(skill).filter((step) => step.type === "image");
  return normalizeSkillReplySteps([...normalizedSteps, ...baseImageSteps]);
}

async function updateSkillFromSuggestion(suggestion) {
  const skill = getSkillById(suggestion?.skillId);
  if (!skill) {
    toast("没有找到要更新的 skill。", true);
    return;
  }
  if (skill.noReply) {
    toast("无需回复类技能不需要更新话术。", true);
    return;
  }
  const text = getSuggestionTextForComposer(suggestion).trim();
  if (!text) {
    toast("优化候选为空，不能更新 skill。", true);
    return;
  }

  try {
    const imageSteps = await uploadDraftImagesForSkill();
    await replaceReplySkill({
      ...skill,
      replySteps: mergeTextWithExistingSkillImages([
        { type: "text", content: text },
        ...imageSteps
      ], skill, { replaceImages: true }),
      fallback: text,
      revisionCount: Number(skill.revisionCount || 0) + 1,
      lastOptimizedAt: new Date().toISOString()
    });
    state.lastSuggestionUsed = true;
    if (state.activeTool === "skill") renderToolContent();
    toast(imageSteps.length ? `已把优化后的话术和 ${imageSteps.length} 张图片更新到当前技能。` : "已把优化后的话术更新到当前技能。");
  } catch (error) {
    toast(`更新 skill 失败：${error.message}`, true);
  }
}

async function resetSkillLearningById(id) {
  const skill = getSkillById(id);
  if (!skill) return;
  if (!Array.isArray(skill.manualOverrides) || !skill.manualOverrides.length) {
    toast("这个技能目前没有学习覆盖。");
    return;
  }
  try {
    await replaceReplySkill({
      ...skill,
      manualOverrides: [],
      lastManualOverrideAt: null
    });
    if (state.activeTool === "skill") renderToolContent();
    toast("已恢复为技能基线话术。");
  } catch (error) {
    toast(`恢复 skill 失败：${error.message}`, true);
  }
}

async function trimSkillLearningNoise() {
  const dirtySkills = state.replySkills.filter((skill) => Array.isArray(skill.manualOverrides) && skill.manualOverrides.some((item) => isSkillOverrideNoisy(item)));
  if (!dirtySkills.length) {
    toast("当前没有识别到明显的学习噪音。");
    return;
  }
  try {
    for (const skill of dirtySkills) {
      const nextOverrides = (skill.manualOverrides || []).filter((item) => !isSkillOverrideNoisy(item));
      await replaceReplySkill({
        ...skill,
        manualOverrides: nextOverrides
      });
    }
    if (state.activeTool === "skill") renderToolContent();
    toast(`已清理 ${dirtySkills.length} 个 skill 的异常学习记录。`);
  } catch (error) {
    toast(`清理学习记录失败：${error.message}`, true);
  }
}

function isSkillOverrideNoisy(override) {
  const reply = String(override?.reply || "").trim();
  const imageCount = Array.isArray(override?.imageUrls) ? override.imageUrls.filter(Boolean).length : 0;
  if (imageCount > 0 && reply.length <= 2) return true;
  if (reply.length > 260) return true;
  if (/https?:\/\/\S+/i.test(reply) && reply.length > 120) return true;
  return false;
}

function applySkillById(id) {
  const skill = getSkillById(id);
  if (!skill) return;
  const contextText = getCurrentSkillContextText();
  const replyProfile = getSkillReplyProfile(skill, {
    prompt: contextText,
    contextText,
    preferLearned: true
  });
  appendAiSuggestion({
    type: "skill",
    title: `技能：${skill.title}`,
    skillId: skill.id,
    content: replyProfile.text,
    steps: replyProfile.steps,
    learnedFromOverride: replyProfile.usingOverride,
    overrideCount: replyProfile.overrideCount,
    imageCount: replyProfile.imageCount
  });
  useAiSuggestion();
}

function sendSkillById(id) {
  const skill = getSkillById(id);
  if (!skill) return;
  const contextText = getCurrentSkillContextText();
  const replyProfile = getSkillReplyProfile(skill, {
    prompt: contextText,
    contextText,
    preferLearned: true
  });
  sendSuggestionSteps({
    type: "skill",
    title: `技能：${skill.title}`,
    skillId: skill.id,
    content: replyProfile.text,
    steps: replyProfile.steps,
    learnedFromOverride: replyProfile.usingOverride,
    overrideCount: replyProfile.overrideCount,
    imageCount: replyProfile.imageCount
  });
}

function getCurrentSkillContextText() {
  const latest = getLatestSkillTriggerMessage() || getLatestActionableInboundMessage();
  return latest ? getSkillMatchText(latest) : "";
}

async function optimizeSkillById(id) {
  const skill = getSkillById(id);
  if (!skill) return;
  if (skill.noReply) {
    toast("无需回复类技能不需要优化发送话术。", true);
    return;
  }
  if (!state.aiEnabled) {
    toast("AI 推荐已关闭，请在右上角 AI 设置中启用。", true);
    return;
  }
  if (!hasUsableAiKey()) {
    showAiSettings();
    toast("请先填写 AI API 密钥。", true);
    return;
  }

  const contextText = getCurrentSkillContextText();
  const skillText = getSkillReplyProfile(skill, {
    prompt: contextText,
    contextText,
    preferLearned: true
  }).text;
  if (!skillText) {
    toast("这条技能没有可优化的话术。", true);
    return;
  }

  const draftText = getReplyTextContent().trim() || "";
  const latest = getLatestActionableInboundMessage();
  const imageSummary = state.draftImages.length
    ? `客服准备附带 ${state.draftImages.length} 张图片，图片保持原图发送，只根据图片存在这一事实调整文字。`
    : "客服当前没有草稿图片。";
  const tone = getSuggestionTone(++state.aiSuggestionToneIndex);

  state.aiGenerating = true;
  updateAiButtonState();
  try {
    const replies = await requestAiChatReplies({
      temperature: Math.min(0.95, Number(state.aiTemperature || 0.35) + 0.18),
      systemLines: [
        "你是客服话术优化助手。根据客服给出的标准话术、补充意图、真实聊天上下文和图片数量，输出 1 到 3 条更适合当前会话的中文候选回复。",
        "只优化文字，不处理图片，不把图片内容编造成事实。",
        "不要编造订单、返利、余额、用户编号或后台状态。",
        "如果事实不足，保留核实口径，不要假装已经查到。",
        `本轮语气：${tone.name}。${tone.instruction}`,
        "候选要可直接发给客户，短、清楚、有人工客服感，不要输出分析过程。"
      ],
      userContent: [
        `话术标题：${skill.title || "未命名话术"}`,
        `话术关键词：${(skill.keywords || []).join("、") || "-"}`,
        "",
        "原话术：",
        skillText,
        "",
        "客服补充意图或准备发送的文字：",
        draftText || "-",
        "",
        imageSummary,
        "",
        `客户最新问题：${latest?.content || "-"}`,
        "",
        "最近上下文：",
        buildRecentConversationBrief(10) || "-",
        "",
        "请输出 1 到 3 条优化后的候选。"
      ].join("\n")
    });
    const fallbackSuggestions = replies.length >= 2 ? replies : buildLocalSuggestionVariants(replies[0] || skillText);
    appendAiSuggestions(fallbackSuggestions.map((reply, index) => ({
      type: "optimize",
      title: `话术优化${index ? ` ${index + 1}` : ""}`,
      label: `话术优化 · ${tone.name}`,
      skillId: skill.id,
      content: reply,
      steps: [{ type: "text", content: reply }],
      keepDraftImages: Boolean(state.draftImages.length)
    })).slice(0, 3), { silent: true });
    toast("已按当前输入和图片生成技能优化候选。");
  } catch (error) {
    toast(`话术优化失败：${error.message}`, true);
  } finally {
    state.aiGenerating = false;
    updateAiButtonState();
  }
}

const COPY_FLASH_TIMERS = new WeakMap();

function flashCopyFeedback(triggerEl) {
  if (!triggerEl || !triggerEl.classList) return;
  triggerEl.classList.add("is-copied");
  const prevTimer = COPY_FLASH_TIMERS.get(triggerEl);
  if (prevTimer) window.clearTimeout(prevTimer);
  const timer = window.setTimeout(() => {
    triggerEl.classList.remove("is-copied");
    COPY_FLASH_TIMERS.delete(triggerEl);
  }, 1200);
  COPY_FLASH_TIMERS.set(triggerEl, timer);
}

async function copyToClipboard(text, triggerEl = null) {
  if (!text || text === "-") return;
  try {
    await navigator.clipboard.writeText(text);
    flashCopyFeedback(triggerEl);
    toast(`已复制：${text}`);
  } catch {
    const input = document.createElement("textarea");
    input.value = text;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
    flashCopyFeedback(triggerEl);
    toast(`已复制：${text}`);
  }
}

async function accessIn() {
  return accessContact(state.activeContact);
}

async function accessContact(contact) {
  const contactId = getContactId(contact);
  if (!contactId) {
    toast("请先选择会话。", true);
    return;
  }
  try {
    await api("/Conversation/AccessIn", {
      contactId,
      accountId: getAccountId(contact)
    });
    toast("已提交人工接入请求。");
    await loadContacts({ preserveScroll: true });
  } catch (error) {
    toast(`人工接入失败：${error.message}`, true);
  }
}

async function accessHistoryContact(contact) {
  const contactId = getContactId(contact);
  if (!contactId) {
    toast("请先选择历史会话。", true);
    return;
  }

  try {
    await api("/Conversation/AccessIn", {
      contactId,
      accountId: getAccountId(contact)
    });
    toast("已接入历史会话，正在切换到当前。");
    state.listTab = "current";
    state.activeContact = { ...contact, isHistory: false, isGuestbook: false };
    resetContactScopedState();
    renderConversationTabs();
    renderMessagesFromContactPreview();
    renderActive();
    await loadContacts({ preserveScroll: false });
    const liveContact = state.contacts.find((item) => String(getContactId(item)) === String(contactId));
    if (liveContact) {
      await selectContactById(contactId);
      return;
    }
    state.contacts = sortContacts([{ ...contact, isHistory: false, isGuestbook: false }, ...state.contacts]);
    state.activeContact = state.contacts.find((item) => String(getContactId(item)) === String(contactId)) || state.activeContact;
    state.totalContacts = Math.max(Number(state.totalContacts || 0), state.contacts.length);
    state.listCounts.current = Math.max(Number(state.listCounts.current || 0), state.totalContacts || state.contacts.length);
    renderConversationTabs();
    renderContacts();
    renderActive();
    await loadMessages(1, "replace", { forceBottom: true });
    loadToolDataForActiveTab().catch((error) => log("tool reload after history access failed", { error: error.message }));
  } catch (error) {
    toast(`历史会话接入失败：${error.message}`, true);
  }
}

async function transferAi() {
  const contactId = getContactId(state.activeContact);
  if (!contactId) {
    toast("请先选择会话。", true);
    return;
  }
  try {
    await api("/Conversation/TransferToAI", { contactId });
    toast("已提交转 AI 请求。");
  } catch (error) {
    toast(`转 AI 失败：${error.message}`, true);
  }
}

function handleContactContextMenu(event) {
  const card = event.target.closest("[data-contact-id]");
  if (!card) return;
  event.preventDefault();
  const contact = state.contacts.find((item) => String(getContactId(item)) === String(card.dataset.contactId));
  if (!contact) return;
  state.contextMenu = {
    contactId: getContactId(contact),
    x: event.clientX,
    y: event.clientY
  };
  renderContextMenu();
}

function renderContextMenu() {
  removeContextMenuNode();
  const contact = state.contacts.find((item) => String(getContactId(item)) === String(state.contextMenu?.contactId));
  if (!contact) return;

  const menu = document.createElement("div");
  menu.className = "context-menu";
  menu.style.left = "0px";
  menu.style.top = "0px";
  menu.style.visibility = "hidden";

  const items = getContextMenuItems(contact);
  menu.innerHTML = items.map((item) => `
    <button type="button" data-context-action="${escapeAttr(item.action)}">
      ${escapeHtml(item.label)}
    </button>
  `).join("");

  menu.addEventListener("click", (event) => {
    event.stopPropagation();
    const target = event.target.closest("[data-context-action]");
    if (!target) return;
    handleContactAction(target.dataset.contextAction, contact);
    closeContextMenu();
  });

  document.body.appendChild(menu);
  positionContextMenu(menu);
}

function positionContextMenu(menu) {
  if (!menu || !state.contextMenu) return;
  const edgeGap = 8;
  const pointerGap = 6;
  const minScrollableHeight = 96;
  const viewportBounds = {
    left: edgeGap,
    top: edgeGap,
    right: window.innerWidth - edgeGap,
    bottom: window.innerHeight - edgeGap
  };
  const listRect = el.contactList?.getBoundingClientRect();
  const verticalBounds = listRect
    ? {
        top: Math.max(viewportBounds.top, listRect.top + 4),
        bottom: Math.min(viewportBounds.bottom, listRect.bottom - 4)
      }
    : viewportBounds;
  if (verticalBounds.bottom - verticalBounds.top < minScrollableHeight) {
    verticalBounds.top = viewportBounds.top;
    verticalBounds.bottom = viewportBounds.bottom;
  }

  menu.style.maxHeight = "";
  menu.style.overflowY = "";
  const measuredRect = menu.getBoundingClientRect();
  const menuWidth = Math.ceil(measuredRect.width);
  let menuHeight = Math.ceil(measuredRect.height);
  const x = Number(state.contextMenu.x) || 0;
  const y = Number(state.contextMenu.y) || 0;
  let left = x;
  if (left + menuWidth > viewportBounds.right) left = viewportBounds.right - menuWidth;
  left = Math.max(viewportBounds.left, left);

  const spaceBelow = verticalBounds.bottom - y - pointerGap;
  const spaceAbove = y - verticalBounds.top - pointerGap;
  let top = y + pointerGap;
  let placement = "bottom";

  if (menuHeight > spaceBelow && spaceAbove > spaceBelow) {
    placement = "top";
    top = y - menuHeight - pointerGap;
  }

  const maxAvailableHeight = Math.max(spaceAbove, spaceBelow, minScrollableHeight);
  if (menuHeight > maxAvailableHeight) {
    menuHeight = Math.max(minScrollableHeight, Math.floor(maxAvailableHeight));
    menu.style.maxHeight = `${menuHeight}px`;
    menu.style.overflowY = "auto";
    if (placement === "top") top = y - menuHeight - pointerGap;
  }

  top = Math.min(top, verticalBounds.bottom - menuHeight);
  top = Math.max(verticalBounds.top, top);
  menu.dataset.placement = placement;
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
  menu.style.visibility = "";
}

function getContextMenuItems(contact) {
  if (contact.isTodo) {
    return [
      { action: "untodo", label: "取消待办" },
      { action: "mute", label: "添加免打扰" }
    ];
  }

  if (state.listTab === "guestbook") {
    return [
      { action: "todo", label: "设为待办" },
      { action: "mute", label: "添加免打扰" },
      { action: "clear-list", label: "清空列表" },
      { action: "access-all", label: "全部接入" }
    ];
  }

  return [
    { action: "todo", label: "设为待办" },
    { action: "release", label: "解除" },
    { action: "release-all", label: "解除全部" },
    { action: "close-ad", label: "关闭（广告）" },
    { action: "close-useless", label: "关闭（无用信息）" },
    { action: "mute", label: "添加免打扰" },
    { action: "clear-list", label: "清空列表" },
    { action: "read-all", label: "全部已读" }
  ];
}

function closeContextMenu() {
  removeContextMenuNode();
  state.contextMenu = null;
}

function removeContextMenuNode() {
  document.querySelectorAll(".context-menu").forEach((node) => node.remove());
}

function handleContactAction(action, contact) {
  if (!contact) return;
  if (action === "access-history") {
    accessHistoryContact(contact);
    return;
  }
  if (action === "access") {
    accessContact(contact);
    return;
  }
  if (action === "read-all") {
    markVisibleContactsRead();
    renderContacts();
    syncAllConsumedMessages()
      .then(() => toast("已同步全部已读。"))
      .catch((error) => {
        log("consume all sync failed", { error: error.message });
        toast(`角标已清除，全部已读同步失败：${error.message}`, true);
      });
    return;
  }
  runContactAction(action, contact);
}

async function runContactAction(action, contact) {
  const contactId = getContactId(contact);

  try {
    if (action === "todo" || action === "untodo") {
      await api("/Contact/SetTodo", { id: contactId });
      state.contacts = sortContacts(state.contacts.map((item) => (
        String(getContactId(item)) === String(contactId) ? { ...item, isTodo: !Boolean(item.isTodo) } : item
      )));
      if (state.activeContact && String(getContactId(state.activeContact)) === String(contactId)) {
        state.activeContact = { ...state.activeContact, isTodo: !Boolean(state.activeContact.isTodo) };
      }
      renderContacts();
      toast(action === "todo" ? "已设为待办。" : "已取消待办。");
      return;
    }

    if (action === "mute") {
      const nextIsNotice = contact?.isNotice ? 0 : 1;
      await api("/Contact/UpdateContactIsNotice", {
        contactId,
        isNotice: nextIsNotice
      });
      state.contacts = state.contacts.map((item) => (
        String(getContactId(item)) === String(contactId) ? { ...item, isNotice: Boolean(nextIsNotice) } : item
      ));
      if (state.activeContact && String(getContactId(state.activeContact)) === String(contactId)) {
        state.activeContact = { ...state.activeContact, isNotice: Boolean(nextIsNotice) };
      }
      renderContacts();
      toast(nextIsNotice ? "已添加免打扰。" : "已解除免打扰。");
      return;
    }

    if (action === "access-all") {
      showAccessAllConfirmation(contact);
      return;
    }

    if (action === "clear-list") {
      await api("/Conversation/ShutDownAll", {
        accountId: state.listTab === "guestbook" ? "" : getContactListAccountId(),
        endType: 1
      });
      toast("已提交清空列表请求。");
      archiveAndClearCurrentList();
      loadContactCounts().catch((error) => log("contact counts failed", { error: error.message }));
      return;
    }

    if (action === "release") {
      await api("/Conversation/UnBound", { contactId });
      removeContactLocally(contactId);
      toast("已解除客服账号绑定。");
      await loadContacts({ preserveScroll: true });
      return;
    }

    if (action === "release-all") {
      await api("/Conversation/UnBoundAll", { accountId: getAccountId(contact) });
      state.contacts = [];
      state.activeContact = null;
      resetContactScopedState();
      renderAll();
      toast("已提交解除全部请求。");
      await loadContacts({ preserveScroll: false });
      return;
    }

    if (action === "close" || action === "close-ad" || action === "close-useless") {
      const endType = action === "close-ad" ? 5 : action === "close-useless" ? 6 : 1;
      await api("/Conversation/ShutDown", {
        contactId,
        accountId: getAccountId(contact),
        endType
      });
      removeContactLocally(contactId);
      if (action === "close-useless") {
        syncConsumedMessages(contact).catch((error) => log("close consume sync failed", { contactId, error: error.message }));
      }
      toast(action === "close-ad" ? "已按广告关闭。" : action === "close-useless" ? "已按无用信息关闭。" : "已关闭会话。");
      await loadContacts({ preserveScroll: true });
      return;
    }
  } catch (error) {
    toast(`操作失败：${error.message}`, true);
  }
}

function showAccessAllConfirmation(contact) {
  const count = Math.max(
    Number(state.listServerCounts.guestbook || 0),
    Number(state.listCounts.guestbook || 0),
    state.listTab === "guestbook" ? state.contacts.length : 0
  );
  openToolModal({
    type: "access-all-confirm",
    title: "全部接入留言",
    body: `
      <div class="modal-copy">
        <strong>确认接入${count ? ` ${count} 条` : "全部"}留言？</strong>
        <p>接入后，这些会话会从“留言”转入当前客服的“当前”列表。</p>
      </div>
    `,
    confirmText: count ? `接入 ${count} 条` : "全部接入",
    onConfirm: async () => {
      try {
        const accountId = await getBulkAccessAccountId(contact);
        if (!accountId) throw new Error("未识别到有效客服账号，无法执行全部接入");
        await api("/Conversation/AccessInAll", { accountId });
        closeToolModal();
        toast("已提交全部接入请求。");
        await loadContacts({ preserveScroll: true });
      } catch (error) {
        toast(`全部接入失败：${error.message}`, true);
      }
    }
  });
}

function removeContactLocally(contactId) {
  const removedIndex = state.contacts.findIndex((item) => String(getContactId(item)) === String(contactId));
  state.contacts = state.contacts.filter((item) => String(getContactId(item)) !== String(contactId));
  if (String(getContactId(state.activeContact)) === String(contactId)) {
    state.activeContact = state.contacts[Math.max(0, removedIndex)] || state.contacts[state.contacts.length - 1] || null;
    resetContactScopedState();
    renderMessagesFromContactPreview();
    loadToolDataForActiveTab();
  }
  renderContacts();
  renderActive();
}

function startAutoRefresh() {
  stopAutoRefresh();
  if (state.clientPaused) {
    updateConnectionState(false);
    return;
  }
  refreshTimer = window.setInterval(async () => {
    if (document.hidden || state.autoRefreshRunning || state.contactListLoading) return;
    state.autoRefreshRunning = true;
    try {
      await keepServerSignalROnline();
      await loadContacts({ preserveScroll: true, mode: state.contactListPage > 1 ? "merge" : "replace" });
      await loadMessages(1, "merge");
      if (state.activeTool === "order") await loadOrders(state.orderPage);
      if (state.activeTool === "user") await loadContactInfo();
      if (state.activeTool === "detail") await loadAccountDetails(state.accountDetailPage);
      if (state.activeTool === "history") await loadHistoryMessages(1, "merge");
      await loadFriendRequestBadgeTotals();
      await loadClientNoticeBadge();
    } catch (error) {
      log("auto refresh error", { error: error.message });
    } finally {
      state.autoRefreshRunning = false;
    }
  }, 10000);
}

function stopAutoRefresh() {
  if (refreshTimer) window.clearInterval(refreshTimer);
  refreshTimer = null;
}

function formatTime(value) {
  if (!value) return "";
  let date;
  if (typeof value === "number") {
    date = new Date(value < 100000000000 ? value * 1000 : value);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getTimeValue(value) {
  if (!value) return 0;
  if (typeof value === "number") return value < 100000000000 ? value * 1000 : value;
  const numeric = Number(value);
  if (!Number.isNaN(numeric) && numeric > 0 && String(value).length <= 16) {
    return numeric < 100000000000 ? numeric * 1000 : numeric;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function formatDateOnly(value) {
  if (!value) return "";
  let date;
  if (typeof value === "number") {
    date = new Date(value < 100000000000 ? value * 1000 : value);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
}

function formatUnixOrDate(value) {
  if (!value) return "";
  const number = Number(value);
  if (!Number.isNaN(number) && number > 0 && String(value).length <= 13) {
    return new Date(number < 100000000000 ? number * 1000 : number).toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }
  return formatTime(value);
}

function normalizeImageUrl(value) {
  const url = String(value || "");
  if (url.startsWith("//")) return `https:${url}`;
  return url;
}

function isHttpsPage() {
  return typeof window !== "undefined" && window.location?.protocol === "https:";
}

function getDisplayMediaUrl(value) {
  const url = normalizeImageUrl(value).trim();
  if (!url) return "";
  if (/^(data:|blob:)/i.test(url)) return url;
  if (/^https:\/\//i.test(url)) return url;
  if (/^http:\/\/qiniu\.yunsert\.com\//i.test(url)) {
    return isHttpsPage() ? url.replace(/^http:\/\//i, "https://") : url;
  }
  if (/^http:\/\//i.test(url)) {
    return isHttpsPage() ? `/local/media-proxy?url=${encodeURIComponent(url)}` : url;
  }
  if (/^(\/(?!\/)|\.{1,2}\/)/.test(url)) {
    try {
      return new URL(url, window.location.href).toString();
    } catch {
      return "";
    }
  }
  return url;
}

function canEmbedInHttps(value) {
  const url = String(value || "").trim();
  return !isHttpsPage() || !/^http:\/\//i.test(url);
}

function getPreviewFrameUrl(value) {
  const url = normalizeLinkUrl(value);
  return canEmbedInHttps(url) ? url : "";
}

function normalizePreviewImageUrl(value) {
  const url = getDisplayMediaUrl(value).trim();
  if (/^https?:\/\//i.test(url) || /^blob:/i.test(url) || /^data:image\//i.test(url)) return url;
  if (/^\/local\/media-proxy\?/i.test(url)) return url;
  if (/^(\/(?!\/)|\.{1,2}\/)/.test(url)) {
    try {
      return new URL(url, window.location.href).toString();
    } catch {
      return "";
    }
  }
  return "";
}

function isImageUrl(value) {
  return /^https?:\/\/.+\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(String(value || "")) || String(value || "").startsWith("//");
}

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function log(title, payload) {
  const line = `[${new Date().toLocaleTimeString()}] ${title}\n${JSON.stringify(payload, null, 2)}`;
  state.logLines.unshift(line);
  state.logLines = state.logLines.slice(0, 20);
}

function toast(message, danger = false) {
  if (!el.toastHost) return;
  if (!danger) {
    el.toastHost.querySelectorAll(".toast:not(.error):not(.danger)").forEach((existing) => existing.remove());
  } else {
    const errors = [...el.toastHost.querySelectorAll(".toast.error, .toast.danger")];
    while (errors.length >= 2) {
      errors.shift()?.remove();
    }
  }
  const node = document.createElement("div");
  node.className = `toast${danger ? " error" : ""}`;
  node.textContent = message;
  // 错误用 assertive(role=alert) 让读屏软件立即播报；错误停留更久，且点击可提前关闭
  node.setAttribute("role", danger ? "alert" : "status");
  node.title = "点击关闭";
  node.style.cursor = "pointer";
  node.addEventListener("click", () => node.remove());
  el.toastHost.appendChild(node);
  setTimeout(() => node.remove(), danger ? 6000 : 3200);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

document.addEventListener("DOMContentLoaded", boot);


/* ================= Refactored Helpers (Preserved Outside VM Anchors) ================= */

const BUILTIN_SERVER_PRESETS = [
  { label: "主客服台 (192.168.9.83:18080)", account: "Boom666", host: "192.168.9.83", port: "18080" },
  { label: "副客服台 (192.168.9.83:18082)", account: "Boom666", host: "192.168.9.83", port: "18082" },
  { label: "本地后端 (127.0.0.1:8080)", account: "Boom666", host: "127.0.0.1", port: "8080" }
];

function saveRecentAccountPreset() {
  if (!state.remember || !state.account) return;
  try {
    const parsed = parseApiBase(state.apiBase);
    const host = parsed.isFull ? parsed.address : (parsed.host || "192.168.9.83");
    const port = parsed.isFull ? "" : (parsed.port || "18080");
    const raw = JSON.parse(localStorage.getItem("youchat.savedAccounts") || "[]");
    const list = Array.isArray(raw) ? raw : [];
    const next = [
      { label: `${state.account} @ ${host}${port ? `:${port}` : ""}`, account: state.account, host, port },
      ...list.filter((item) => !(item.account === state.account && item.host === host && String(item.port || "") === String(port || "")))
    ].slice(0, 6);
    localStorage.setItem("youchat.savedAccounts", JSON.stringify(next));
  } catch {
    // Ignore storage error.
  }
}

function renderAccountPresetsMenu() {
  if (!el.accountPresetsMenu) return;
  let saved = [];
  try {
    const raw = JSON.parse(localStorage.getItem("youchat.savedAccounts") || "[]");
    if (Array.isArray(raw)) saved = raw;
  } catch {
    saved = [];
  }
  const items = [...saved, ...BUILTIN_SERVER_PRESETS];
  el.accountPresetsMenu.innerHTML = items.map((item, idx) => `
    <button type="button" role="menuitem" data-preset-host="${escapeAttr(item.host)}" data-preset-port="${escapeAttr(item.port || "")}" data-preset-account="${escapeAttr(item.account)}">
      <strong>${escapeHtml(item.label || item.account)}</strong>
      <span>${escapeHtml(item.host)}${item.port ? `:${escapeHtml(item.port)}` : ""}</span>
    </button>
  `).join("");
}

function toggleAccountPresetsMenu(event) {
  event?.stopPropagation();
  if (!el.accountPresetsMenu) return;
  const hidden = el.accountPresetsMenu.classList.contains("is-hidden");
  if (hidden) {
    renderAccountPresetsMenu();
    el.accountPresetsMenu.classList.remove("is-hidden");
  } else {
    closeAccountPresetsMenu();
  }
}

function closeAccountPresetsMenu() {
  el.accountPresetsMenu?.classList.add("is-hidden");
}

function closeAccountPresetsMenuOnOutside(event) {
  if (!el.accountPresetsMenu || el.accountPresetsMenu.classList.contains("is-hidden")) return;
  if (el.accountPresetsMenu.contains(event.target) || el.accountPresetBtn?.contains(event.target)) return;
  closeAccountPresetsMenu();
}

function handleAccountPresetPick(event) {
  const btn = event.target.closest("[data-preset-host]");
  if (!btn) return;
  if (el.username && btn.dataset.presetAccount) el.username.value = btn.dataset.presetAccount;
  if (el.serverAddress && btn.dataset.presetHost) el.serverAddress.value = btn.dataset.presetHost;
  if (el.serverPort) el.serverPort.value = btn.dataset.presetPort || "";
  closeAccountPresetsMenu();
  toast(`已填入节点 ${btn.dataset.presetHost}${btn.dataset.presetPort ? `:${btn.dataset.presetPort}` : ""}`);
}

function connectRealtimeEventStream() {
  if (!eventStream) return;
  const accountId = getSignalRAccountId();
  if (!accountId) return;
  eventStream.connect({
    apiBase: state.apiBase,
    accountId,
    onStatusChange: (status) => {
      state.sseConnected = status === "open";
      if (status === "reconnecting" && window.location.protocol !== "https:" && state.serverSignalRStatus !== "connected") {
        ensureSignalRConnection().catch(() => {});
      }
    },
    onEvent: handleRealtimeEvent
  });
}

function handleRealtimeEvent(eventName, data = {}) {
  if (eventName === "connected") {
    state.sseConnected = true;
    if (Array.isArray(data.devices)) {
      state.sessionDevices = data.devices;
      updateConnectionState(false);
    }
    syncFocusWatermarksFromServer();
    return;
  }
  if (eventName === "session_devices") {
    state.sessionDevices = Array.isArray(data.devices) ? data.devices : [];
    updateConnectionState(false);
    if (state.activeModal?.type === "session-devices") renderActiveModalBody();
    return;
  }
  if (eventName === "focus_watermark") {
    const myId = window.YouChatDesktopBridge?.getClientId?.() || "";
    if (data.byClientId && String(data.byClientId) === String(myId)) return;
    const myAccountKey = getFocusWatermarkAccountKey();
    if (data.accountId && String(data.accountId) !== String(myAccountKey)) return;
    const merged = focusNavigator?.mergeWatermark?.(data.contactId, data.watermark);
    if (merged?.changed) {
      persistFocusWatermarksToLocalStorage();
      if (state.activeContact && String(getContactId(state.activeContact)) === String(data.contactId)) {
        applyFocusHandledStateToDom();
      }
    }
    return;
  }
  if (eventName === "contact_read") {
    const myId = window.YouChatDesktopBridge?.getClientId?.() || "";
    if (data.byClientId && String(data.byClientId) === String(myId)) return;
    const contact = state.contacts.find((item) => String(getContactId(item)) === String(data.contactId));
    if (contact) {
      clearContactReadStateLocally(contact);
      renderContacts();
    }
    return;
  }
  if (eventName === "campaign_progress") {
    applyCampaignSkillPayload({
      runtime: {
        running: data.stage !== "done" && data.stage !== "error",
        progress: data
      }
    });
    if (state.activeTool === "campaign") rerenderSkillPanelPreservingScroll();
    return;
  }
  if (eventName === "alimama_status") {
    state.alimamaBridgeStatus = data || null;
    if (state.activeTool === "order") renderToolContent();
    if (state.activeModal?.type === "alimama-bridge") renderAlimamaBridgeModalBody();
    return;
  }
  if (eventName === "alimama_guard_event") {
    if (data?.status) {
      state.taobaoBindGuardStatus = data.status;
      if (data.status.prefixProfile && window.YouChatOrderMatcher?.setLearnedOrderPrefixes) {
        window.YouChatOrderMatcher.setLearnedOrderPrefixes(data.status.prefixProfile);
      }
      if (state.activeModal?.type === "alimama-bridge") renderAlimamaBridgeModalBody();
    }
    if (data?.type === "bind_guard_sent") {
      if (state.activeContact && String(getContactId(state.activeContact)) === String(data.contactId || "")) {
        loadMessages(1, "replace", { forceBottom: true });
      }
      toast(`已自动完成淘宝丢单诊断并发送核验图（${data.contactName || ""} · ${data.orderNo || ""}）`);
    }
    return;
  }
  if (eventName === "alimama_render_cert_request") {
    handleServerRenderCertRequest(data).catch(() => {});
    return;
  }
  if (eventName === "hub_notice") {
    if (state.clientPaused) return;
    const noticeName = String(data.name || "").toLowerCase();
    const isRed = noticeName.includes("timeout") || noticeName.includes("red") || noticeName.includes("accessin");
    if (noticeName === "msgnotice" || noticeName === "allmsgnotice" || noticeName === "timeoutnotice" || noticeName === "accessin") {
      window.YouChatDesktopBridge?.playMessageSound?.({
        isRedPoint: isRed,
        redSoundEnabled: state.redMsgSoundEnabled,
        plainSoundEnabled: state.plainMsgSoundEnabled
      });
      window.YouChatDesktopBridge?.notifyMessage?.({
        title: isRed ? "悠聊重点消息提醒" : "悠聊新消息",
        body: isRed ? "收到客户红点 / 超时 / 待接入消息，请查看" : "收到新的客户消息",
        isRedPoint: isRed
      });
    }
    if (sseRefreshTimer) window.clearTimeout(sseRefreshTimer);
    sseRefreshTimer = window.setTimeout(() => {
      if (state.autoRefreshRunning || state.clientPaused) return;
      loadContacts({ preserveScroll: true, mode: state.contactListPage > 1 ? "merge" : "replace" });
      if (state.activeContact) loadMessages(1, "merge");
      loadClientNoticeBadge();
    }, 350);
  }
}

function getFocusWatermarkAccountKey() {
  return String(getSignalRAccountId() || getContactListAccountId() || state.accountId || "default").trim() || "default";
}

function hydrateFocusWatermarksFromLocalStorage() {
  if (!focusNavigator?.loadWatermarks) return;
  try {
    focusNavigator.clearWatermarks?.();
    const raw = localStorage.getItem(FOCUS_WATERMARK_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const accountKey = getFocusWatermarkAccountKey();
    const accountContacts = parsed?.[accountKey];
    if (accountContacts && typeof accountContacts === "object") {
      focusNavigator.loadWatermarks(accountContacts);
    }
  } catch {
    // Ignore malformed localStorage payload.
  }
}

function persistFocusWatermarksToLocalStorage() {
  if (!focusNavigator?.exportWatermarks) return;
  try {
    let root = {};
    try {
      const raw = localStorage.getItem(FOCUS_WATERMARK_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) root = parsed;
    } catch {
      root = {};
    }
    const accountKey = getFocusWatermarkAccountKey();
    root[accountKey] = focusNavigator.exportWatermarks(500);
    const pruned = Object.entries(root)
      .filter(([, contacts]) => contacts && typeof contacts === "object" && Object.keys(contacts).length > 0)
      .sort((a, b) => {
        const maxA = Object.values(a[1]).reduce((m, r) => Math.max(m, Number(r?.updatedAt || 0)), 0);
        const maxB = Object.values(b[1]).reduce((m, r) => Math.max(m, Number(r?.updatedAt || 0)), 0);
        return maxB - maxA;
      })
      .slice(0, 10);
    localStorage.setItem(FOCUS_WATERMARK_STORAGE_KEY, JSON.stringify(Object.fromEntries(pruned)));
  } catch {
    // Ignore quota / storage errors.
  }
}

async function syncFocusWatermarksFromServer() {
  if (!focusNavigator?.loadWatermarks) return;
  const accountKey = getFocusWatermarkAccountKey();
  try {
    const response = await fetch(`/local/focus-state?accountId=${encodeURIComponent(accountKey)}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    if (!data?.success || !data.contacts || typeof data.contacts !== "object") return;
    focusNavigator.loadWatermarks(data.contacts);
    persistFocusWatermarksToLocalStorage();
    if (state.activeContact && el.messageList && state.messages.length) {
      applyFocusHandledStateToDom();
    }
  } catch {
    // Offline/dev fallback: localStorage keeps working.
  }
}

function pushFocusWatermarkToServer(contactId, watermark, { keepalive = false } = {}) {
  const cid = String(contactId || "").trim();
  if (!cid || !watermark) return Promise.resolve(null);
  const accountId = getFocusWatermarkAccountKey();
  const clientId = window.YouChatDesktopBridge?.getClientId?.() || "";
  return fetch("/local/focus-state/ack", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    keepalive: Boolean(keepalive),
    body: JSON.stringify({
      accountId,
      contactId: cid,
      handledBeforeTime: watermark.handledBeforeTime,
      seenKeys: watermark.seenKeys,
      updatedAt: watermark.updatedAt,
      clientId
    })
  }).catch(() => null);
}

function collectVisiblePendingFocusKeys() {
  if (!el.messageList || state.messageLoading || state.messagesFromPreview || !state.messages.length) {
    return [];
  }
  const listRect = el.messageList.getBoundingClientRect();
  if (!listRect || listRect.height <= 0) return [];
  const nodes = [...el.messageList.querySelectorAll("[data-focus-msg='true'][data-focus-handled='false']")];
  const keys = [];
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    if (!rect || rect.height <= 0) continue;
    const intersects = rect.bottom > listRect.top + 8 && rect.top < listRect.bottom - 8;
    if (intersects) {
      const msgKey = String(node.getAttribute("data-msg-key") || "").trim();
      if (msgKey) keys.push(msgKey);
    }
  }
  return keys;
}

function applyFocusHandledStateToDom() {
  const contactId = getContactId(state.activeContact);
  if (!contactId || !focusNavigator || !el.messageList) return;
  focusNavigator.rememberFocusMessages(contactId, state.messages, getMessageKey);
  const byKey = new Map();
  state.messages.forEach((msg, index) => {
    const k = getMessageKey(msg, index);
    if (k) byKey.set(k, msg);
  });
  el.messageList.querySelectorAll("[data-focus-msg='true'][data-msg-key]").forEach((article) => {
    const msgKey = String(article.getAttribute("data-msg-key") || "");
    const msg = byKey.get(msgKey);
    if (!msg) return;
    const handled = Boolean(msg.isFocusHandled);
    const reason = String(msg.focusReason || article.getAttribute("data-focus-reason") || "重点消息");
    article.setAttribute("data-focus-handled", handled ? "true" : "false");
    article.classList.toggle("is-focus-handled", handled);
    if (handled) article.classList.remove("is-focus-current");
    const tagEl = article.querySelector(".focus-msg-tag");
    if (tagEl) {
      tagEl.textContent = handled ? `已看 · ${reason}` : reason;
    }
  });
  updateFocusNavPill();
}

function commitActiveContactFocusWatermark({
  acknowledgeAll = false,
  includeVisible = true,
  keepalive = false,
  updateDom = false
} = {}) {
  const contactId = getContactId(state.activeContact);
  if (!contactId || !focusNavigator?.buildCommitWatermark) return { changed: false };
  const extraSeenKeys = includeVisible ? collectVisiblePendingFocusKeys() : [];
  const res = focusNavigator.buildCommitWatermark(contactId, state.messages, getMessageKey, {
    acknowledgeAll,
    extraSeenKeys,
    includeLatestMessageTime: acknowledgeAll
  });
  focusNavigator.clearVisitSeen?.(contactId);
  if (acknowledgeAll || updateDom) {
    focusNavigator.resetCursor?.(contactId);
  }
  if (res.changed) {
    persistFocusWatermarksToLocalStorage();
    pushFocusWatermarkToServer(contactId, res.watermark, { keepalive });
  }
  if (updateDom) {
    applyFocusHandledStateToDom();
  }
  return res;
}

function updateFocusNavPill() {
  if (!el.focusNavPill || !el.focusNavText) return;
  if (!state.activeContact || !el.messageList || !focusNavigator) {
    el.focusNavPill.classList.add("is-hidden");
    el.focusNavPill.classList.remove("is-history-only");
    syncMobileChrome();
    return;
  }
  const summary = focusNavigator.getSummary(getContactId(state.activeContact), el.messageList);
  el.focusNavPill.classList.toggle("is-hidden", summary.allTotal <= 0);
  if (summary.pendingTotal > 0) {
    el.focusNavPill.classList.remove("is-history-only");
    if (summary.current > 0) {
      el.focusNavText.textContent = `焦点 ${summary.current}/${summary.pendingTotal}`;
    } else {
      el.focusNavText.textContent = summary.handledTotal > 0
        ? `新重点 ${summary.pendingTotal} 条`
        : `重点 ${summary.pendingTotal} 条`;
    }
  } else if (summary.handledTotal > 0) {
    el.focusNavPill.classList.add("is-history-only");
    el.focusNavText.textContent = summary.scope === "all" && summary.current > 0
      ? `历史 ${summary.current}/${summary.allTotal}`
      : `历史重点 ${summary.handledTotal}`;
  } else {
    el.focusNavPill.classList.remove("is-history-only");
  }
  syncMobileChrome();
}

async function jumpFocusInActiveContact(mode = "next", options = {}) {
  if (!state.activeContact || !el.messageList || !focusNavigator) return { jumped: false, total: 0 };
  const contactId = getContactId(state.activeContact);
  const scope = options.scope || "pending";
  const wrap = options.wrap !== false;
  if (state.messagesFromPreview || !state.messages.length) {
    await loadMessages(1, "replace", { jumpUnread: false });
  }
  focusNavigator.rememberFocusMessages(contactId, state.messages, getMessageKey);
  const summaryBefore = focusNavigator.getSummary(contactId, el.messageList);
  let res = focusNavigator.cycleDomFocus(contactId, el.messageList, mode, { scope, wrap });
  const watermark = focusNavigator.getWatermark?.(contactId) || { handledBeforeTime: 0 };
  const skipOlderCrawl = scope === "pending"
    && !options.forceSearchOlder
    && (summaryBefore.handledTotal > 0 || Number(watermark.handledBeforeTime || 0) > 0);
  let attempts = 0;
  while (!res.jumped && state.messageHasMore && attempts < 5 && !skipOlderCrawl && !res.exhausted) {
    attempts += 1;
    await loadMessages((state.messagePage || 1) + 1, "append", { jumpUnread: false });
    focusNavigator.rememberFocusMessages(contactId, state.messages, getMessageKey);
    res = focusNavigator.cycleDomFocus(contactId, el.messageList, mode, { scope, wrap });
  }
  updateFocusNavPill();
  if (res.jumped) {
    if (!options.silent) {
      const prefix = scope === "all" ? "历史重点" : "焦点消息";
      toast(`${prefix} (${res.index + 1}/${res.total}) · ${res.reason}`);
    }
  } else if (!options.silent && !options.silentIfEmpty && !res.exhausted) {
    if (scope === "pending" && summaryBefore.handledTotal > 0) {
      toast(`暂无新未看重点（已看过 ${summaryBefore.handledTotal} 条历史重点，点击灰色胶囊可回看）`);
    } else {
      toast("当前已加载记录中没有检测到系统未识别或红点焦点消息。");
    }
  }
  return res;
}

async function inviteContactScore() {
  const contactId = getContactId(state.activeContact);
  if (!contactId) {
    toast("请先选择一个会话。", true);
    return;
  }
  try {
    await api("/Conversation/InviteScore", { contactId });
    toast("已向当前客户发送服务评价邀请。");
  } catch (error) {
    toast(`发送邀评失败：${error.message}`, true);
  }
}

async function accessGuestbookHundred() {
  if (!window.confirm("确定从留言池批量接入最多 100 位待处理客户到当前列表吗？")) return;
  try {
    const accountId = getContactListAccountId() || state.accountId || "";
    await api("/Conversation/AccessInHundred", { accountId });
    toast("已提交批量接入 100 位留言请求。");
    await loadContacts({ preserveScroll: false });
  } catch (error) {
    toast(`批量接入失败：${error.message}`, true);
  }
}

function showEditFaqModal(faq) {
  openToolModal({
    type: "faq-edit",
    title: "修改快捷回复",
    confirmText: "保存修改",
    body: `
      <label class="modal-field">
        <span>标题</span>
        <input id="editFaqTitle" value="${escapeAttr(faq.title || "")}" placeholder="请输入标题" />
      </label>
      <label class="modal-field">
        <span>回复内容</span>
        <textarea id="editFaqContent" rows="6" placeholder="请输入回复正文">${escapeHtml(faq.content || "")}</textarea>
      </label>
    `,
    onConfirm: async () => {
      const title = $("editFaqTitle")?.value.trim() || "";
      const content = $("editFaqContent")?.value.trim() || "";
      if (!content) {
        toast("快捷回复内容不能为空。", true);
        return false;
      }
      try {
        await api("/Faq/Update", {
          id: faq.idStr || faq.id,
          title,
          talkTitle: title,
          content,
          talkContent: content
        });
        toast("快捷回复已更新。");
        closeToolModal();
        await loadFaq();
        return true;
      } catch (error) {
        toast(`保存失败：${error.message}`, true);
        return false;
      }
    }
  });
  window.setTimeout(() => $("editFaqContent")?.focus(), 0);
}

async function refreshActiveRobotInfo() {
  const contact = state.activeContact;
  const robot = contact?.robot || {};
  const idVal = firstValue(robot.id, robot.robotIdInt, contact?.robotAutoId, "");
  try {
    let targetId = /^\d+$/.test(String(idVal)) ? Number(idVal) : 0;
    if (!targetId) {
      const listRes = await api("/Robot/GetList", { keyWord: "" });
      const robots = getRecordsDeep(listRes);
      const wxid = firstValue(robot.robotId, contact?.robotId, "");
      const matched = robots.find((r) => String(r.robotId || r.wxId || "") === String(wxid)) || robots[0];
      targetId = Number(matched?.id || 0);
    }
    if (!targetId) throw new Error("未找到可刷新的机器人数字 ID");
    await api("/Robot/RefreshRobotInfo", { id: targetId });
    toast("已向服务端提交同步机器人资料指令。");
    await loadContactInfo();
  } catch (error) {
    toast(`刷新机器人信息失败：${error.message}`, true);
  }
}

function toggleGlobalContactSearch() {
  state.globalContactSearch = !state.globalContactSearch;
  el.searchGlobalContacts?.classList.toggle("is-active", state.globalContactSearch);
  handleContactSearchInput();
}

async function handleContactSearchInput() {
  const keyword = el.search?.value?.trim() || "";
  if (state.globalContactSearch && keyword) {
    try {
      const accountId = getContactListAccountId() || state.accountId || "";
      const payload = await api("/Contact/SearchContactList", {
        searchStr: keyword,
        keyWord: keyword,
        accountId,
        pageIndex: 1,
        pageSize: 60
      });
      const records = getRecordsDeep(payload).map((item, idx) => normalizeContact(item, idx));
      state.contacts = records;
      state.totalContacts = records.length;
      state.contactListHasMore = false;
      renderContacts();
      return;
    } catch (error) {
      toast(`全库检索失败，已回退当前列表过滤：${error.message}`, true);
    }
  }
  await loadContacts();
}

async function handleContactFilterClick(event) {
  const chip = event.target.closest("[data-contact-filter]");
  if (!chip) return;
  const filter = chip.dataset.contactFilter || "all";
  state.contactFilter = filter;
  el.contactFilterBar?.querySelectorAll("[data-contact-filter]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.contactFilter === filter);
  });
  if (filter === "unreplied") {
    try {
      const payload = await api("/ChatContent/GetNotReplyConversationList", {
        accountId: getContactListAccountId() || state.accountId || "",
        current: 1,
        size: 100
      });
      const rows = getRecordsDeep(payload);
      state.unrepliedContactIds = new Set(
        rows.map((row) => String(row.contactId || row.id || "")).filter(Boolean)
      );
    } catch (error) {
      log("GetNotReplyConversationList failed", { error: error.message });
    }
  }
  renderContacts();
}

async function cleanupReplySkillsServer() {
  try {
    const response = await fetch("/local/reply-skills/cleanup", { method: "POST" });
    const payload = await response.json();
    if (!response.ok || payload.success === false) {
      throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    }
    if (Array.isArray(payload.skills)) {
      state.replySkills = payload.skills;
    } else {
      await loadReplySkills();
    }
    renderToolContent();
    toast(payload.message || "话术库脏词清理完成。");
  } catch (error) {
    toast(`清理失败：${error.message}`, true);
  }
}

function saveCampaignConfigFromPanel() {
  if (!el.toolContent) return;
  const recentDays = Number(el.toolContent.querySelector('[data-campaign-setting="recentDays"]')?.value || 7);
  const model = String(el.toolContent.querySelector('[data-campaign-setting="model"]')?.value || "gpt-6-luna").trim();
  const pendingConfidence = Number(el.toolContent.querySelector('[data-campaign-setting="pendingConfidence"]')?.value || 0.68);
  const includeGuideImage = Boolean(el.toolContent.querySelector('[data-campaign-setting="includeGuideImage"]')?.checked);
  state.campaignConfigOpen = false;
  saveCampaignSkillSettings({
    recentDays,
    model,
    pendingConfidence,
    includeGuideImage
  });
}

async function ignoreAllCampaignFindings() {
  if (!window.confirm("确定批量忽略所有待处理的大促候选吗？")) return;
  state.campaignSkillSaving = true;
  rerenderSkillPanelPreservingScroll();
  try {
    const response = await fetch("/local/campaign-skill/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ignore-all" })
    });
    const payload = await response.json();
    if (!response.ok || payload.success === false) throw new Error(getMessage(payload) || `HTTP ${response.status}`);
    applyCampaignSkillPayload(payload);
    toast(payload.message || "已批量忽略。");
  } catch (error) {
    toast(`批量忽略失败：${error.message}`, true);
  } finally {
    state.campaignSkillSaving = false;
    rerenderSkillPanelPreservingScroll();
  }
}

function showSoundSettingsModal() {
  openToolModal({
    type: "sound-settings",
    title: "消息提示音与桌面通知",
    confirmText: "保存设置",
    body: `
      <div class="sound-settings-sheet">
        <label class="settings-toggle">
          <input id="soundRedMsgToggle" type="checkbox" ${state.redMsgSoundEnabled ? "checked" : ""} />
          <span>收到重点 / 红点 / 超时消息时播放提示音</span>
        </label>
        <label class="settings-toggle">
          <input id="soundPlainMsgToggle" type="checkbox" ${state.plainMsgSoundEnabled ? "checked" : ""} />
          <span>收到普通客户消息时也播放提示音</span>
        </label>
        <div class="sound-preview-row">
          <button class="btn-secondary btn-sm" type="button" data-action="preview-msg-sound">试听提示音 (msg.wav)</button>
        </div>
      </div>
    `,
    onConfirm: async () => {
      state.redMsgSoundEnabled = Boolean($("soundRedMsgToggle")?.checked);
      state.plainMsgSoundEnabled = Boolean($("soundPlainMsgToggle")?.checked);
      localStorage.setItem("youchat.sound.red", String(state.redMsgSoundEnabled));
      localStorage.setItem("youchat.sound.plain", String(state.plainMsgSoundEnabled));
      toast("提示音设置已保存。");
      closeToolModal();
      return true;
    }
  });
}

function renderSessionDevicesModal() {
  const myId = window.YouChatDesktopBridge?.getClientId?.() || "";
  const devices = Array.isArray(state.sessionDevices) ? state.sessionDevices : [];
  if (!devices.length) {
    return '<div class="empty-state">当前暂无多端租约信息，请先连接后端服务。</div>';
  }
  return `
    <div class="session-devices-list">
      ${devices.map((dev) => {
        const isSelf = String(dev.clientId || "") === String(myId);
        return `
          <article class="session-device-row ${isSelf ? "is-self" : ""}">
            <div>
              <strong>${escapeHtml(dev.deviceLabel || "工作台终端")} ${isSelf ? '<em class="self-tag">当前设备</em>' : ""}</strong>
              <small>ID: ${escapeHtml(dev.clientId || "-")} · 上线: ${escapeHtml(formatShortDateTime(dev.connectedAt || dev.lastSeenAt))}</small>
            </div>
            <span class="badge badge-ok">在线</span>
          </article>
        `;
      }).join("")}
    </div>
    <p class="modal-hint">多台设备可同时登录并独立接收 SSE 消息推送，“仅退出本端”不会踢掉其他已在线的桌面或网页终端。</p>
  `;
}

async function showSessionDevicesModal() {
  openToolModal({
    type: "session-devices",
    title: "多端在线设备",
    confirmText: "刷新",
    body: '<div class="client-modal-loading">正在查询当前在线设备...</div>',
    onConfirm: async () => {
      await fetchSessionDevicesStatus();
      return false;
    }
  });
  await fetchSessionDevicesStatus();
}

async function fetchSessionDevicesStatus() {
  try {
    const accountId = getSignalRAccountId() || state.accountId || "2";
    const res = await fetch(`/local/session/status?accountId=${encodeURIComponent(accountId)}&apiBase=${encodeURIComponent(state.apiBase || "")}`, { cache: "no-store" });
    const data = await res.json();
    if (Array.isArray(data.devices)) {
      state.sessionDevices = data.devices;
      updateConnectionState(false);
    }
    if (state.activeModal?.type === "session-devices") renderActiveModalBody();
  } catch (error) {
    toast(`查询在线设备失败：${error.message}`, true);
  }
}

const UI_SVG_PATHS = {
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  enter: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>'
};

function uiIcon(name) {
  const path = UI_SVG_PATHS[name] || UI_SVG_PATHS.search;
  return `<svg class="ui-svg" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

function applyThemeMode(mode) {
  const theme = mode === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  if (el.themeToggleButton) {
    el.themeToggleButton.dataset.theme = theme;
    el.themeToggleButton.title = theme === "dark" ? "切换到极光琉璃浅色模式" : "切换到星夜极光暗黑模式";
  }
}

function initThemePreference() {
  const saved = localStorage.getItem("youchat.theme");
  applyThemeMode(saved === "dark" ? "dark" : "light");
}

function toggleThemePreference() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("youchat.theme", next);
  applyThemeMode(next);
  toast(next === "dark" ? "已切换至星夜极光暗黑主题。" : "已切换至极光琉璃浅色主题。");
}

async function ensureAndSelectContactById(contactId, hint = {}) {
  const cid = String(contactId || "").trim();
  if (!cid) throw new Error("缺少客户会话编号");
  const sourceTab = ["current", "guestbook", "history"].includes(hint.listSource) ? hint.listSource : "";
  let contact = state.contacts.find((item) => String(getContactId(item)) === cid) || null;

  if (!contact && sourceTab && sourceTab !== state.listTab) {
    state.listTab = sourceTab;
    state.contactListPage = 1;
    state.contactListHasMore = false;
    renderConversationTabs();
    await loadContacts({ preserveScroll: false });
    contact = state.contacts.find((item) => String(getContactId(item)) === cid) || null;
  }

  if (!contact) {
    let raw = null;
    try {
      const payload = await api("/Contact/GetContactInfo", { contactId: cid });
      raw = unwrapPayloadData(payload);
    } catch {}
    contact = normalizeContact({
      ...(raw && typeof raw === "object" ? raw : {}),
      id: cid,
      contactId: cid,
      userName: hint.userName || raw?.userName || "",
      nickName: hint.nickName || raw?.nickName || raw?.userRemark || "",
      accountId: hint.accountId || raw?.accountId || raw?.accId || ""
    }, 0);
    state.contacts = mergeContacts([contact], state.contacts);
    renderContacts();
  }

  await selectContactById(cid);
  focusContactCard(cid, { preventScroll: false });
  if (isMobileWorkbench()) setMobilePanel("chat");
}


/* ================= Abnormal Order Scan, 3.52 Bridge & Mobile Chrome ================= */

const ORDER_SCAN_PLATFORMS = [0, 1, 2, 3, 11];
const MAX_ORDER_SCAN_CACHE_ENTRIES = 30;

function setMobileComposerToolsOpen(open) {
  const nextOpen = Boolean(open);
  const composer = document.querySelector(".composer");
  if (composer) composer.classList.toggle("is-mobile-tools-open", nextOpen);
  if (el.mobileComposerToolsToggle) {
    el.mobileComposerToolsToggle.classList.toggle("is-active", nextOpen);
    el.mobileComposerToolsToggle.setAttribute("aria-expanded", nextOpen ? "true" : "false");
  }
}

function initMobileViewportAndGestures() {
  const syncViewportHeight = () => {
    const vv = window.visualViewport;
    const height = vv ? Math.round(vv.height) : window.innerHeight;
    const isCompact = isMobileWorkbench() || window.innerHeight <= 520;
    if (isCompact && height > 180) {
      document.documentElement.style.setProperty("--app-vh", `${height}px`);
    } else {
      document.documentElement.style.removeProperty("--app-vh");
    }
    const activeEl = document.activeElement;
    const isEditing = Boolean(
      activeEl && (
        activeEl === el.replyText
        || activeEl.tagName === "INPUT"
        || activeEl.tagName === "TEXTAREA"
        || activeEl.isContentEditable
      )
    );
    const kbOpen = Boolean(isCompact && vv && (window.innerHeight - vv.height) > 120 && isEditing);
    const wasKbOpen = document.body.classList.contains("is-mobile-keyboard-open");
    document.body.classList.toggle("is-mobile-keyboard-open", kbOpen);
    if (kbOpen && !wasKbOpen && state.mobilePanel === "chat") {
      scheduleMessageListBottom({ force: false, watchImages: false });
    }
  };

  syncViewportHeight();
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewportHeight);
    window.visualViewport.addEventListener("scroll", syncViewportHeight);
  }
  window.addEventListener("resize", syncViewportHeight);
  window.addEventListener("orientationchange", () => {
    window.setTimeout(syncViewportHeight, 120);
  });

  el.mobileComposerToolsToggle?.addEventListener("click", () => {
    const composer = document.querySelector(".composer");
    setMobileComposerToolsOpen(!composer?.classList.contains("is-mobile-tools-open"));
  });
  el.mobileQuickImageBtn?.addEventListener("click", () => {
    setMobileComposerToolsOpen(false);
    el.imageFileInput?.click();
  });
  el.mobileQuickAiBtn?.addEventListener("click", () => {
    setMobileComposerToolsOpen(false);
    generateAiWithRelay();
  });
  el.replyText?.addEventListener("focus", () => {
    if (isMobileWorkbench() || window.innerHeight <= 520) {
      setMobileComposerToolsOpen(false);
      window.setTimeout(() => {
        syncViewportHeight();
        if (state.mobilePanel === "chat") {
          scheduleMessageListBottom({ force: false, watchImages: false });
        }
      }, 180);
    }
  });
  el.replyText?.addEventListener("blur", () => {
    window.setTimeout(syncViewportHeight, 80);
  });

  let swipeStart = null;
  el.workbenchView?.addEventListener("touchstart", (event) => {
    if (!isMobileWorkbench() || event.touches.length !== 1) {
      swipeStart = null;
      return;
    }
    const touch = event.touches[0];
    swipeStart = touch.clientX <= 32
      ? { x: touch.clientX, y: touch.clientY, time: Date.now() }
      : null;
  }, { passive: true });
  el.workbenchView?.addEventListener("touchend", (event) => {
    if (!swipeStart || !isMobileWorkbench() || !event.changedTouches?.length) {
      swipeStart = null;
      return;
    }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    const elapsed = Date.now() - swipeStart.time;
    swipeStart = null;
    if (elapsed > 650 || dx < 68 || Math.abs(dx) <= Math.abs(dy) * 1.6) return;
    if (state.mobilePanel === "tool") setMobilePanel("chat");
    else if (state.mobilePanel === "chat") setMobilePanel("list");
  }, { passive: true });
}

function handleMobileNavClick(event) {
  const button = event.target.closest("[data-mobile-nav]");
  if (!button) return;
  const panel = button.dataset.mobileNav || "list";
  if (panel === "list") {
    if (state.mobilePanel === "list") {
      if (getListUnreadCount("current") > 0) {
        jumpToUnreadInActiveList("current");
      }
      return;
    }
    setMobilePanel("list");
    return;
  }
  if (panel === "chat") {
    setMobilePanel("chat");
    scheduleMessageListBottom({ force: false, watchImages: true });
    return;
  }
  if (panel === "tool") {
    setMobilePanel("tool");
    loadToolDataForActiveTab();
  }
}

function setMobileBadgeCount(node, count) {
  if (!node) return;
  const num = Number(count || 0);
  node.textContent = num > 99 ? "99+" : String(num);
  node.dataset.empty = num > 0 ? "false" : "true";
}

function syncMobileChrome() {
  const panel = ["list", "chat", "tool"].includes(state.mobilePanel) ? state.mobilePanel : "list";
  el.mobileNavBar?.querySelectorAll("[data-mobile-nav]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mobileNav === panel);
  });

  const unreadTotal = Number(getListUnreadCount("current") || 0) + Number(getListUnreadCount("guestbook") || 0);
  setMobileBadgeCount(el.mobileNavUnreadBadge, unreadTotal);
  if (el.mobileBackToList) {
    const unreadBadgeText = unreadTotal > 99 ? "99+" : String(unreadTotal);
    el.mobileBackToList.textContent = unreadTotal > 0 ? `‹ 会话 (${unreadBadgeText})` : "‹ 会话";
  }

  const focusTotal = state.activeContact && el.messageList && focusNavigator
    ? Number(focusNavigator.getSummary(getContactId(state.activeContact), el.messageList)?.total || 0)
    : 0;
  setMobileBadgeCount(el.mobileNavFocusBadge, focusTotal);

  const cached = getOrderCacheForContact(state.activeContact);
  const abnormalBadge = cached?.summary?.abnormalCount || 0;
  setMobileBadgeCount(el.mobileNavToolBadge, abnormalBadge);

  if (el.mobileToolTitle) {
    el.mobileToolTitle.textContent = state.activeContact
      ? `${getContactDisplayName(state.activeContact)} · 工具`
      : "客户与工具";
  }
  if (el.mobileQuickAbnormalBtn) {
    el.mobileQuickAbnormalBtn.classList.toggle("is-active", state.activeTool === "order" && state.orderAbnormalOnly);
  }
}

function formatOrderYearMonth(value) {
  if (!value) return "";
  const ms = getTimeValue(value);
  if (!ms) return "";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getOrderCacheKey(contact = state.activeContact) {
  const id = getContactId(contact);
  const userName = getContactUserName(contact);
  return String(id || userName || "");
}

function getOrderCacheForContact(contact = state.activeContact) {
  const key = getOrderCacheKey(contact);
  return key ? state.orderScanCache?.[key] || null : null;
}

function storeOrderCacheForContact(contact, orders = [], sources = []) {
  const key = getOrderCacheKey(contact);
  if (!key) return null;
  const deduped = window.YouChatOrderAnomaly
    ? window.YouChatOrderAnomaly.dedupAndMergeOrders(orders)
    : orders;
  const summary = window.YouChatOrderAnomaly
    ? window.YouChatOrderAnomaly.summarizeAbnormalOrders(deduped)
    : { totalScanned: deduped.length, abnormalCount: 0, rightsCount: 0, unaccountedCount: 0, blockingCount: 0 };
  const abnormalOrders = window.YouChatOrderAnomaly
    ? window.YouChatOrderAnomaly.filterAbnormalOrders(deduped, "all")
    : [];

  const keys = Object.keys(state.orderScanCache || {});
  if (!state.orderScanCache[key] && keys.length >= MAX_ORDER_SCAN_CACHE_ENTRIES) {
    const oldestKey = keys[0];
    if (oldestKey) delete state.orderScanCache[oldestKey];
  }

  state.orderScanCache[key] = {
    scannedAt: Date.now(),
    allOrders: deduped,
    abnormalOrders,
    summary,
    sources: [...new Set(sources.filter(Boolean))]
  };
  syncMobileChrome();
  return state.orderScanCache[key];
}

function getMergedKnownOrdersForActiveContact() {
  const activeId = String(getContactId(state.activeContact) || "");
  const cachedOrders = getOrderCacheForContact(state.activeContact)?.allOrders || [];
  const activeOrders = activeId && String(state.orderContactId || activeId) === activeId
    ? state.orders || []
    : [];
  if (!window.YouChatOrderAnomaly) return [...activeOrders, ...cachedOrders];
  return window.YouChatOrderAnomaly.dedupAndMergeOrders([...activeOrders, ...cachedOrders]);
}

function getActiveAbnormalOrderSummary() {
  const cached = getOrderCacheForContact(state.activeContact);
  const merged = getMergedKnownOrdersForActiveContact();
  if (window.YouChatOrderAnomaly) {
    return window.YouChatOrderAnomaly.summarizeAbnormalOrders(merged);
  }
  return cached?.summary || { totalScanned: merged.length, abnormalCount: 0, rightsCount: 0, unaccountedCount: 0, blockingCount: 0 };
}

function getDisplayedOrderList() {
  if (!state.orderAbnormalOnly) return state.orders || [];
  const merged = getMergedKnownOrdersForActiveContact();
  let filtered = window.YouChatOrderAnomaly
    ? window.YouChatOrderAnomaly.filterAbnormalOrders(merged, state.orderAbnormalSubFilter || "all")
    : merged;
  const keyword = String(state.orderKeyword || "").trim().toLowerCase();
  if (keyword) {
    filtered = filtered.filter((item) => [
      item.orderNo,
      item.parentOrderNo,
      item.childOrderNo,
      item.title,
      item.status,
      item.platformName
    ].some((val) => String(val || "").toLowerCase().includes(keyword)));
  }
  return filtered;
}

function openAbnormalOrdersView() {
  state.orderKeyword = "";
  state.orderAbnormalOnly = true;
  setToolTab("order");
}

function stopOrderScan(options = {}) {
  state.orderScanRunId = Number(state.orderScanRunId || 0) + 1;
  if (!state.orderScanning) return;
  state.orderScanning = false;
  state.orderScanProgress = "";
  if (state.activeTool === "order") renderToolContent();
  if (!options.silent) toast("已停止当前订单扫描，保留已获取结果。");
}

async function scanCustomerAbnormalOrders(options = {}) {
  const contact = state.activeContact;
  const userName = getContactUserName(contact);
  if (!contact || !userName) {
    if (!options.auto) toast("请先选择需要排查订单的客户会话。", true);
    return;
  }

  const cacheKey = getOrderCacheKey(contact);
  const existingCache = getOrderCacheForContact(contact);
  if (!options.force && options.auto && existingCache) {
    if (state.activeTool === "order") renderToolContent();
    return;
  }
  if (!options.force && state.orderScanning) {
    return;
  }

  const runId = (state.orderScanRunId = Number(state.orderScanRunId || 0) + 1);
  const collected = [...getMergedKnownOrdersForActiveContact()];
  const sources = [];
  state.orderScanning = true;
  state.orderScanProgress = "准备扫描客服库多平台订单...";
  if (state.activeTool === "order") renderToolContent();

  try {
    const deviceOrder = window.YouChatOrderAnomaly
      ? window.YouChatOrderAnomaly.inferOrderDeviceTypesForContact(contact)
      : [Number(state.orderDeviceType || 0), 0];
    const primaryDevice = deviceOrder[0] ?? 0;

    for (const ot of ORDER_SCAN_PLATFORMS) {
      if (runId !== state.orderScanRunId || getOrderCacheKey(state.activeContact) !== cacheKey) return;
      state.orderScanProgress = `正在扫描客服库：${orderTypeLabel(ot)}...`;
      if (state.activeTool === "order") renderToolContent();

      let current = 1;
      let total = 0;
      const maxPages = 3;
      while (current <= maxPages) {
        if (runId !== state.orderScanRunId || getOrderCacheKey(state.activeContact) !== cacheKey) return;
        let payload;
        try {
          payload = await api("/Order/GetPageList", {
            userName,
            orderType: ot,
            orderDeviceType: primaryDevice,
            current,
            size: 50,
            keyword: "",
            contactId: getContactId(contact)
          });
        } catch {
          break;
        }
        const rawRecords = getRecords(payload);
        total = getTotal(payload) || total;
        if (!rawRecords.length) break;
        const normalizedRows = rawRecords.map((row) => normalizeOrder({ orderType: ot, ...row }));
        collected.push(...normalizedRows);
        sources.push("youchat");
        storeOrderCacheForContact(contact, collected, sources);
        if (state.activeTool === "order") renderToolContent();
        if (rawRecords.length < 50 || (total > 0 && current * 50 >= total)) break;
        current += 1;
      }
    }

    // If customer channel was non-personal and nothing was found yet, probe channel 0 fallback for淘宝/京东.
    if (!collected.length && primaryDevice !== 0) {
      for (const ot of [0, 1]) {
        if (runId !== state.orderScanRunId || getOrderCacheKey(state.activeContact) !== cacheKey) return;
        try {
          const payload = await api("/Order/GetPageList", {
            userName,
            orderType: ot,
            orderDeviceType: 0,
            current: 1,
            size: 50,
            keyword: "",
            contactId: getContactId(contact)
          });
          const rawRecords = getRecords(payload);
          if (rawRecords.length) {
            collected.push(...rawRecords.map((row) => normalizeOrder({ ...row, orderType: ot })));
            sources.push("youchat");
          }
        } catch {
          // Ignore fallback channel failure.
        }
      }
    }

    const userLongId = getContactUserId(contact);
    if (state.operatorBridgeStatus?.configured && /^\d{3,24}$/.test(String(userLongId || "").trim())) {
      if (runId !== state.orderScanRunId || getOrderCacheKey(state.activeContact) !== cacheKey) return;
      state.orderScanProgress = "正在同步 3.52youzai 未入账/维权淘宝订单...";
      if (state.activeTool === "order") renderToolContent();
      try {
        const res = await fetch("/local/operator/tb-orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: String(userLongId).trim(),
            year: new Date().getFullYear(),
            unaccountedOnly: true,
            timeType: state.operatorBridgeStatus.timeType || "createdt"
          })
        });
        const data = await res.json();
        if (res.ok && data?.success && Array.isArray(data.records)) {
          collected.push(...data.records.map(normalizeOrder));
          sources.push("3.52youzai");
        } else if (data?.message && !options.auto) {
          toast(`3.52youzai 拉取提示：${data.message}`, true);
        }
      } catch (err) {
        if (!options.auto) toast(`3.52youzai 桥接请求失败：${err.message}`, true);
      }
    }

    if (runId !== state.orderScanRunId || getOrderCacheKey(state.activeContact) !== cacheKey) return;
    const saved = storeOrderCacheForContact(contact, collected, sources);
    const summary = saved?.summary || { totalScanned: collected.length, abnormalCount: 0, blockingCount: 0 };
    if (!options.auto || summary.blockingCount > 0) {
      toast(
        summary.abnormalCount > 0
          ? `扫描 ${summary.totalScanned} 笔订单，发现 ${summary.abnormalCount} 笔异常（${summary.blockingCount} 笔阻碍提现）。`
          : `已扫描 ${summary.totalScanned} 笔订单，暂未发现维权或未入账异常。`
      );
    }
  } finally {
    if (runId === state.orderScanRunId) {
      state.orderScanning = false;
      state.orderScanProgress = "";
      if (state.activeTool === "order") renderToolContent();
      renderMessagesPreservingScroll();
      syncMobileChrome();
    }
  }
}

function fillAbnormalOrderReply(orderKey) {
  const candidates = [
    ...getDisplayedOrderList(),
    ...getMergedKnownOrdersForActiveContact(),
    ...(state.orders || [])
  ];
  const order = candidates.find((item) => getOrderExplainKey(item) === String(orderKey || ""))
    || candidates.find((item) => String(item.orderNo || "") === String(orderKey || ""));
  if (!order) {
    toast("未找到对应订单详情。", true);
    return;
  }

  const replyText = window.YouChatOrderAnomaly
    ? window.YouChatOrderAnomaly.buildAbnormalOrderCustomerReply(order)
    : `亲，帮您核实到订单 ${order.orderNo} 当前状态为【${order.status}】，请确认是否存在维权/退款未完结情况。`;
  setReplyTextContent(escapeHtml(replyText));
  updateComposerStatus();
  if (isMobileWorkbench()) setMobilePanel("chat");
  else if (isTabletWorkbench()) toggleToolDrawer(false);
  el.replyText?.focus();
  toast("已将异常订单解释话术填入输入框。");
}

function exportCurrentOrdersCsv() {
  const rows = state.orderAbnormalOnly ? getDisplayedOrderList() : getMergedKnownOrdersForActiveContact();
  if (!rows.length) {
    toast("当前没有可导出的订单数据，请先加载或扫描订单。", true);
    return;
  }
  const csv = window.YouChatOrderAnomaly?.buildOrdersCsvContent?.(rows);
  if (!csv) return;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const safeName = String(getContactDisplayName(state.activeContact) || "orders").replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 24);
  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  anchor.href = url;
  anchor.download = `orders_${safeName}_${dateTag}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`已导出 ${rows.length} 条订单（CSV / Excel 兼容）。`);
}

async function loadOperatorBridgeStatus(options = {}) {
  try {
    const res = await fetch("/local/operator/status", { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    state.operatorBridgeStatus = data || null;
    if (state.activeTool === "order") renderToolContent();
    return state.operatorBridgeStatus;
  } catch (error) {
    if (!options.silent) toast(`读取 3.52 桥接状态失败：${error.message}`, true);
    return null;
  }
}

async function clearOperatorBridgeTokenFromModal() {
  try {
    const res = await fetch("/local/operator/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clear: true })
    });
    const data = await res.json();
    if (!res.ok || data?.success === false) throw new Error(data?.message || `HTTP ${res.status}`);
    state.operatorBridgeStatus = data;
    closeToolModal();
    if (state.activeTool === "order") renderToolContent();
    toast("已清除本地保存的 3.52youzai Token。");
  } catch (error) {
    toast(`清除失败：${error.message}`, true);
  }
}

function showOperatorBridgeModal() {
  const status = state.operatorBridgeStatus || {};
  const configured = Boolean(status.configured);
  const timeType = status.timeType || "createdt";
  openToolModal({
    type: "operator-bridge",
    size: "wide",
    title: "3.52youzai.com 运营商后台接入",
    confirmText: "保存接入配置",
    body: `
      <div class="operator-bridge-sheet">
        <div class="user-edit-current">
          <div>
            <strong>当前状态：${configured ? "已接入 Token" : "未配置 Token"}</strong>
            <span>${configured ? `已脱敏凭证 ${escapeHtml(status.tokenMask || "****")} · 可跨月扫描淘宝 status=0/3 未入账及维权单` : "不配置也可直接使用客服库多平台异常筛选；配置后可联合拉取 3.52youzai.com 淘宝未入账订单。"}</span>
          </div>
          ${configured ? `<button class="mini-action danger" type="button" data-client-modal-action="clear-operator-token">清除凭证</button>` : ""}
        </div>
        <label class="modal-field">
          <span>Authorization Token（支持粘贴 UUID、Header 行或浏览器 localStorage JSON）</span>
          <textarea id="operatorBridgeTokenInput" rows="3" placeholder="${configured ? "已保存 Token；如需更换请粘贴新的 Token" : "例如从 3.52youzai.com 请求头复制的 authorization UUID"}"></textarea>
        </label>
        <label class="modal-field">
          <span>默认查询时间字段</span>
          <select id="operatorBridgeTimeType">
            <option value="createdt" ${timeType === "createdt" ? "selected" : ""}>创建时间（createdt）</option>
            <option value="paydt" ${timeType === "paydt" ? "selected" : ""}>付款时间（paydt）</option>
            <option value="accountdt" ${timeType === "accountdt" ? "selected" : ""}>入账时间（accountdt）</option>
          </select>
        </label>
        <p class="modal-hint">凭证仅保存在服务端 gitignored 配置文件 config/operator-bridge.json 中，不会写入前端代码仓库或向前端明文回传。</p>
      </div>
    `,
    onConfirm: async () => {
      const token = $("operatorBridgeTokenInput")?.value?.trim() || "";
      const nextTimeType = $("operatorBridgeTimeType")?.value || "createdt";
      if (!token && !configured) {
        toast("请先粘贴有效的 3.52youzai Token。", true);
        return false;
      }
      try {
        const res = await fetch("/local/operator/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(token ? { token } : {}),
            timeType: nextTimeType
          })
        });
        const data = await res.json();
        if (!res.ok || data?.success === false) {
          throw new Error(data?.message || `HTTP ${res.status}`);
        }
        state.operatorBridgeStatus = data;
        closeToolModal();
        if (state.activeTool === "order") renderToolContent();
        toast("3.52youzai 接入配置已保存。");
        return true;
      } catch (error) {
        toast(`保存失败：${error.message}`, true);
        return false;
      }
    }
  });
}

async function loadTaobaoBindGuardStatus(options = {}) {
  try {
    const res = await fetch("/local/alimama/guard/status", { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    state.taobaoBindGuardStatus = data || null;
    if (data?.prefixProfile && window.YouChatOrderMatcher?.setLearnedOrderPrefixes) {
      window.YouChatOrderMatcher.setLearnedOrderPrefixes(data.prefixProfile);
    }
    if (state.activeModal?.type === "alimama-bridge") renderAlimamaBridgeModalBody();
    return state.taobaoBindGuardStatus;
  } catch (error) {
    if (!options.silent) toast(`读取自动查单闭环状态失败：${error.message}`, true);
    return null;
  }
}

async function triggerTaobaoBindGuardAction(endpoint, successMsg) {
  try {
    const res = await fetch(endpoint, { method: "POST" });
    const data = await res.json();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.message || `HTTP ${res.status}`);
    }
    state.taobaoBindGuardStatus = data.status || data;
    if (state.taobaoBindGuardStatus?.prefixProfile && window.YouChatOrderMatcher?.setLearnedOrderPrefixes) {
      window.YouChatOrderMatcher.setLearnedOrderPrefixes(state.taobaoBindGuardStatus.prefixProfile);
    }
    if (state.activeModal?.type === "alimama-bridge") renderAlimamaBridgeModalBody();
    toast(successMsg || "操作完成。");
  } catch (error) {
    toast(`执行失败：${error.message}`, true);
  }
}

async function triggerTaobaoBindGuardRetry(payload = {}) {
  try {
    const res = await fetch("/local/alimama/guard/retry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.message || `HTTP ${res.status}`);
    }
    if (data.status) state.taobaoBindGuardStatus = data.status;
    if (state.activeModal?.type === "alimama-bridge") renderAlimamaBridgeModalBody();
    toast(`已补发核验图（订单 ${payload.orderNo || ""}）`);
  } catch (error) {
    toast(`补发失败：${error.message}`, true);
  }
}

async function handleServerRenderCertRequest(reqData = {}) {
  const renderTaskId = String(reqData.renderTaskId || "").trim();
  if (!renderTaskId || !window.AlimamaCertCard?.renderCertCardToCanvas) return;
  try {
    const res = window.AlimamaCertCard.renderCertCardToCanvas(reqData.payload || {}, {
      scale: reqData.payload?.scale || 2.5,
      mimeType: reqData.payload?.mimeType || "image/jpeg",
      quality: reqData.payload?.quality || 0.92
    });
    await fetch("/local/alimama/guard/render-callback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        renderTaskId,
        ok: true,
        dataUrl: res.dataUrl,
        mimeType: res.mimeType || "image/jpeg",
        model: res.model
      })
    });
  } catch (error) {
    await fetch("/local/alimama/guard/render-callback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        renderTaskId,
        ok: false,
        error: error?.message || "render_failed"
      })
    }).catch(() => {});
  }
}

async function loadAlimamaBridgeStatus(options = {}) {
  try {
    const query = options.probeLocal ? "?probeLocal=1" : "";
    const res = await fetch(`/local/alimama/status${query}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    state.alimamaBridgeStatus = data || null;
    if (state.activeTool === "order") renderToolContent();
    if (state.activeModal?.type === "alimama-bridge") renderAlimamaBridgeModalBody();
    return state.alimamaBridgeStatus;
  } catch (error) {
    if (!options.silent) toast(`读取淘宝联盟助手状态失败：${error.message}`, true);
    return null;
  }
}

async function runAlimamaOrderLookup(keywordText = "") {
  const raw = String(keywordText || "").trim();
  const orderNos = raw ? (raw.match(/(?<!\d)\d{15,22}(?!\d)/g) || [raw]) : [];
  state.alimamaLookupLoading = true;
  if (state.activeTool === "order") renderToolContent();
  try {
    const res = await fetch("/local/alimama/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNos,
        daysBack: orderNos.length ? 364 : 7,
        includeDiagnosis: orderNos.length > 0
      })
    });
    const data = await res.json();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.message || `HTTP ${res.status}`);
    }
    state.alimamaLookupResults = data;
    toast(`联盟多号直查完成：命中 ${Number(data.total || 0)} 条订单`);
  } catch (error) {
    toast(`联盟查单失败：${error.message}`, true);
  } finally {
    state.alimamaLookupLoading = false;
    if (state.activeTool === "order") renderToolContent();
  }
}

async function runAlimamaOrderDiagnose(orderNoText = "", question = "订单丢单原因查询") {
  const cleanNo = String(orderNoText || "").trim().match(/\d{15,22}/)?.[0] || String(orderNoText || "").trim();
  if (!cleanNo) {
    toast("请先在搜索框输入淘宝订单号再诊断。", true);
    return;
  }
  state.alimamaDiagnoseLoading = true;
  if (state.activeTool === "order") renderToolContent();
  try {
    const res = await fetch("/local/alimama/diagnose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNo: cleanNo, question })
    });
    const data = await res.json();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.message || `HTTP ${res.status}`);
    }
    state.alimamaDiagnoseResults = data;
    toast("联盟官方查单助手诊断完成");
  } catch (error) {
    toast(`官方诊断失败：${error.message}`, true);
  } finally {
    state.alimamaDiagnoseLoading = false;
    if (state.activeTool === "order") renderToolContent();
  }
}

function fillAlimamaResultReply(dataset = {}) {
  let replyText = "";
  if (dataset.summaryMode === "lookup-plain") {
    replyText = state.alimamaLookupResults?.summary?.plainText || "";
  } else if (dataset.summaryMode === "diag-plain") {
    replyText = state.alimamaDiagnoseResults?.summary?.plainText || "";
  } else if (dataset.idx !== undefined) {
    const order = state.alimamaLookupResults?.orders?.[Number(dataset.idx)];
    if (order) {
      const title = order.title ? `（${String(order.title).slice(0, 20)}）` : "";
      if (Number(order.refundTag || 0) === 1) {
        replyText = `亲，帮您在后台核实到订单 ${order.orderNo}${title}存在维权/退款记录，平台会在维权完结后再按实际成交状态处理返利哦。`;
      } else if (Number(order.tkStatus) === 13) {
        replyText = `亲，帮您在后台核实到订单 ${order.orderNo}${title}当前状态为【${order.tkStatusText || "已失效"}】，该笔订单无法产生返利哦。`;
      } else {
        replyText = `亲，帮您在后台核实到订单 ${order.orderNo}${title}已跟单成功，状态为【${order.status || "已付款"}】，实付 ¥${Number(order.amount || 0).toFixed(2)}，确认收货结算后会自动返利哦。`;
      }
    }
  } else if (dataset.diagIdx !== undefined) {
    const diag = state.alimamaDiagnoseResults?.results?.[Number(dataset.diagIdx)];
    if (diag) {
      replyText = diag.hasRelation === false
        ? `亲，系统核查暂未查到订单 ${diag.orderNo || ""} 的跟单记录；如下单时点过其他比价/红包链接或第三方优惠券可能导致未绑定本渠道返利哦。`
        : `亲，淘宝 AI 诊断结果：${diag.conclusion || diag.rawText || ""}`;
    }
  }
  if (!replyText) {
    toast("未找到可填入的联盟核实话术。", true);
    return;
  }
  setReplyTextContent(escapeHtml(replyText));
  updateComposerStatus();
  if (isMobileWorkbench()) setMobilePanel("chat");
  else if (isTabletWorkbench()) toggleToolDrawer(false);
  el.replyText?.focus();
  toast("已将淘宝联盟核实话术填入输入框。");
}

function buildWorkbenchAlimamaCertResult(dataset = {}) {
  if (!window.AlimamaCertCard) {
    toast("核验截图模块尚未加载，请刷新页面重试。", true);
    return null;
  }
  const sensitiveIds = (state.alimamaBridgeStatus?.accounts || []).map((a) => a.memberId).filter(Boolean);
  const source = String(dataset.certSource || "");
  let modelInput = null;
  if (source === "lookup" && state.alimamaLookupResults) {
    modelInput = {
      lookupPayload: state.alimamaLookupResults,
      targetOrderNo: dataset.orderNo || "",
      sensitiveIds
    };
  } else if (source === "diag-item" && state.alimamaDiagnoseResults?.results?.[Number(dataset.diagIdx)]) {
    modelInput = {
      diagItem: state.alimamaDiagnoseResults.results[Number(dataset.diagIdx)],
      question: state.alimamaDiagnoseResults.question,
      sensitiveIds
    };
  } else if (source === "diag" && state.alimamaDiagnoseResults) {
    modelInput = {
      diagnosePayload: state.alimamaDiagnoseResults,
      sensitiveIds
    };
  }
  if (!modelInput) {
    toast("暂无可生成核验图的诊断数据。", true);
    return null;
  }
  const res = window.AlimamaCertCard.renderCertCardToCanvas(modelInput);
  state.lastAlimamaCertResult = res;
  return res;
}

async function copyWorkbenchAlimamaCertResult(certResult) {
  if (!certResult || !window.AlimamaCertCard) return false;
  const copied = await window.AlimamaCertCard.copyCertCardToClipboard(certResult, null);
  if (copied.copied) {
    toast("已复制脱敏盖章核验截图（媒体ID已隐藏）。");
    return true;
  }
  toast("当前浏览器限制直接写入图片剪贴板，请右键图片复制、下载 PNG 或点“插入到输入框”。", true);
  return false;
}

function downloadWorkbenchAlimamaCertResult(certResult) {
  if (!certResult?.dataUrl) return;
  const a = document.createElement("a");
  a.href = certResult.dataUrl;
  a.download = `taobao-ai-diag-${certResult.model?.orderNo || "order"}-${certResult.model?.fileSuffix || Date.now()}.png`;
  a.click();
}

function insertAlimamaCertIntoComposer(dataset = {}) {
  const res = dataset.__certResult || buildWorkbenchAlimamaCertResult(dataset);
  if (!res?.dataUrl) return;
  const file = dataUrlToFile(res.dataUrl, `taobao-ai-diag-${res.model?.orderNo || "order"}.png`);
  if (!file) {
    toast("核验截图转换失败。", true);
    return;
  }
  if (isMobileWorkbench()) setMobilePanel("chat");
  else if (isTabletWorkbench()) toggleToolDrawer(false);
  insertInlineImagesAtCursor([file]);
  updateComposerStatus();
  el.replyText?.focus();
  toast("已将淘宝 AI 诊断核验图插入客户聊天输入框。");
}

function previewAlimamaCertModal(dataset = {}) {
  const res = buildWorkbenchAlimamaCertResult(dataset);
  if (!res?.dataUrl) return;
  openToolModal({
    type: "alimama-cert-preview",
    size: "wide",
    title: `淘宝 AI 订单诊断（${res.model?.orderNo || ""}）`,
    confirmText: "插入到输入框",
    body: `
      <div class="alimama-cert-preview-box">
        <div class="alimama-cert-preview-stage">
          <img src="${escapeAttr(res.dataUrl)}" alt="淘宝 AI 订单诊断截图" />
        </div>
        <div class="alimama-cert-preview-actions">
          <span class="muted">已自动隐藏媒体 memberId 并加盖核验章</span>
          <div class="order-lookup-notice-actions">
            <button class="mini-action ghost" type="button" data-client-modal-action="alimama-cert-download">下载 PNG</button>
            <button class="mini-action primary" type="button" data-client-modal-action="alimama-cert-copy">复制图片</button>
          </div>
        </div>
      </div>
    `,
    onConfirm: async () => {
      await insertAlimamaCertIntoComposer({ __certResult: res });
      closeToolModal();
      return true;
    }
  });
}

async function triggerAlimamaModalAction(payload = {}) {
  try {
    const res = await fetch("/local/alimama/account-action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.message || `HTTP ${res.status}`);
    }
    await loadAlimamaBridgeStatus({ probeLocal: true, silent: true });
    toast(
      payload.action === "open_login"
        ? "已唤起 Windows 助手登录/滑块窗口"
        : (payload.action === "sync_from_win"
          ? "已触发从 Windows 助手同步最新授权到 Docker 容器"
          : "已刷新联盟账号保活状态")
    );
  } catch (error) {
    toast(`操作失败：${error.message}`, true);
  }
}

function formatAlimamaGuardLogTime(rawAt) {
  if (!rawAt) return "";
  const date = new Date(rawAt);
  if (Number.isNaN(date.getTime())) {
    return String(rawAt).slice(11, 19);
  }
  const pad = (num) => String(num).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function buildAlimamaLiveHeaderHtml(status = {}) {
  const counts = status.counts || {};
  const modeLabels = {
    "win-uplink": "Windows 助手实时上报在线",
    "local-direct": "本机 Windows 助手直连",
    "docker-cookie": "Docker 容器独立保活直连（纯内网互通）",
    offline: "桌面助手未连接"
  };
  const activeEngine = status.executionEngine || status.mode;
  return `
    <div>
      <strong>执行引擎：${escapeHtml(modeLabels[activeEngine] || modeLabels[status.mode] || "未连接")}</strong>
      <span>在线 ${Number(counts.onlineCount || 0)}/${Number(counts.enabledCount || 0)} · Docker 已同步授权 ${Number(counts.dockerOnlineCount || 0)} 个${counts.sliderCount ? ` · ${counts.sliderCount} 个待手动滑块` : ""}</span>
    </div>
    <div class="order-lookup-notice-actions">
      ${status.hasStreamWorker ? `<button class="mini-action ghost" type="button" data-client-modal-action="alimama-sync-win">拉取Win授权</button>` : ""}
      <button class="mini-action ghost" type="button" data-client-modal-action="alimama-check-docker">容器巡检</button>
      <button class="mini-action" type="button" data-client-modal-action="alimama-check-all">全检</button>
      <button class="mini-action primary" type="button" data-client-modal-action="alimama-open-console">独立查单台</button>
    </div>
  `;
}

const DEFAULT_GUARD_REPLY_TEMPLATE = "[随机表情]亲，刚为您通过淘宝 AI 核查到订单 {orderNo} 未绑定原因：{reason}\n-----[随机字符|5]-----\n如仍有疑问，请回复：人工 ~";

function resolveAlimamaGuardReplyMode(gSet = {}) {
  const mode = String(gSet?.replyMode || "").trim().toLowerCase();
  if (mode === "text" || mode === "image" || mode === "both") return mode;
  if (gSet?.sendCertImage === true) {
    return gSet?.sendReasonText === false ? "image" : "both";
  }
  return "text";
}

function previewGuardReplyTemplateText(rawTpl = "") {
  const emojis = ["📣", "🍒", "🌛", "🎁", "🌸", "✨", "🍀", "🎈", "🌷", "🌟", "🍓", "🔔", "🎀", "💐", "🌈"];
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const tpl = String(rawTpl || "").trim() || DEFAULT_GUARD_REPLY_TEMPLATE;
  return tpl
    .replace(/\{\{\s*orderNo\s*\}\}|\{orderNo\}/g, "3316980325203098686")
    .replace(/\{\{\s*reason\s*\}\}|\{reason\}/g, "其他淘客通过淘礼金推广的订单")
    .replace(/\[随机表情\]/g, () => emojis[Math.floor(Math.random() * emojis.length)])
    .replace(/\[随机字符(?:\|(\d+))?\]/g, (_m, lenStr) => {
      const count = Math.min(32, Math.max(1, Number(lenStr) || 5));
      let out = "";
      for (let i = 0; i < count; i += 1) {
        out += chars[Math.floor(Math.random() * chars.length)];
      }
      return out;
    });
}

function applyAlimamaReplyModeUI(mode = "text") {
  const normalized = (mode === "image" || mode === "both") ? mode : "text";
  const hiddenInput = $("guardReplyModeInput");
  if (hiddenInput) hiddenInput.value = normalized;
  if (el.toolModalBody) {
    el.toolModalBody.querySelectorAll('[data-client-modal-action="alimama-set-reply-mode"]').forEach((btn) => {
      btn.classList.toggle("is-primary", btn.dataset.mode === normalized);
    });
  }
}

function buildAlimamaGuardLiveHtml(guard = {}) {
  const gStats = guard.stats || {};
  const gLogs = Array.isArray(guard.recentLogs) ? guard.recentLogs.slice(0, 6) : [];
  const prof = guard.prefixProfile || {};
  const tbSummary = prof.taobao?.summaryLabel || "19位 [19:51*, 19:33*]";
  const dySummary = prof.douyin?.summaryLabel || "19位 [19:69*, 19:50*]";
  const jdSummary = prof.jd?.summaryLabel || "16/15位 [16:36*, 16:35*]";
  const pddSummary = prof.pdd?.summaryLabel || "22位 连字符(6-15)";
  const replyMode = resolveAlimamaGuardReplyMode(guard?.settings || {});
  const retryLabel = replyMode === "image" ? "重发图" : (replyMode === "both" ? "重发图文" : "重发文字");
  return `
    <div class="bind-guard-prefixes">
      <span>淘宝(${Number(prof.taobao?.sampledCount || 0)})：<b>${escapeHtml(tbSummary)}</b></span>
      <span>抖音(${Number(prof.douyin?.sampledCount || 0)})：<b>${escapeHtml(dySummary)}</b></span>
      <span>京东(${Number(prof.jd?.sampledCount || 0)})：<b>${escapeHtml(jdSummary)}</b> · 拼多多(${Number(prof.pdd?.sampledCount || 0)})：<b>${escapeHtml(pddSummary)}</b></span>
      <span>累计图文 <b>${Number(gStats.sentImageCount || 0)}</b> 次 · 文字发送 <b>${Number(gStats.sentTextOnlyCount || 0)}</b> 次 · 拦截冷却 ${Number(gStats.skippedCooldownCount || 0)} · 跳过非淘宝 ${Number(gStats.skippedNonTaobaoCount || 0)}</span>
    </div>
    ${gLogs.length ? `
      <div class="bind-guard-logs">
        ${gLogs.map((item) => `
          <div class="bind-guard-log-row is-${escapeAttr(item.status || "info")}">
            <span>[${escapeHtml(formatAlimamaGuardLogTime(item.at))}] <b>${escapeHtml(item.contactName || "")}</b> ${item.orderNo ? `(${escapeHtml(item.orderNo)})` : ""}：${escapeHtml(item.detail || item.reason || item.status)}</span>
            <span style="display:inline-flex;gap:8px;align-items:center;">
              ${item.orderNo && item.contactId ? `<button class="mini-action ghost" type="button" data-client-modal-action="alimama-guard-retry" data-contact-id="${escapeAttr(item.contactId)}" data-contact-name="${escapeAttr(item.contactName || "")}" data-order-no="${escapeAttr(item.orderNo)}">${retryLabel}</button>` : ""}
              ${item.imageUrl ? `<a href="${escapeAttr(item.imageUrl)}" target="_blank" rel="noopener noreferrer">查看发图</a>` : ""}
            </span>
          </div>
        `).join("")}
      </div>
    ` : `<div class="muted" style="font-size:11.5px;">等待捕捉 1e67c16a... 绑定失败触发信号后自动展示流水。</div>`}
  `;
}

function buildAlimamaAccountsLiveHtml(accounts = []) {
  return accounts.length ? accounts.map((acc) => `
    <div class="alimama-modal-acc-row">
      <div>
        <strong>${escapeHtml(acc.label || acc.mmNick || acc.id)}</strong>
        <span class="muted"> · ${escapeHtml(acc.mmNick || acc.loginIdMask || acc.source)} · ${escapeHtml(acc.statusText || acc.status)}</span>
      </div>
      <div class="order-lookup-notice-actions">
        <button class="mini-action ghost" type="button" data-client-modal-action="alimama-check-one" data-account-id="${escapeAttr(acc.id)}">检测</button>
        ${acc.source !== "docker_cookie" ? `<button class="mini-action ${acc.status === "needs_slider" || acc.status === "expired" ? "primary" : "ghost"}" type="button" data-client-modal-action="alimama-open-login" data-account-id="${escapeAttr(acc.id)}">${acc.status === "needs_slider" ? "去滑块" : "打开窗口"}</button>` : ""}
      </div>
    </div>
  `).join("") : `<p class="modal-hint">暂无在线淘宝联盟账号。请运行 Windows 版「淘宝联盟多号查单助手」并在设置中上报到本服务地址，或点击右上角“独立查单台”配置容器兜底 Cookie。</p>`;
}

function buildAlimamaPublicApiLiveHtml(status = {}) {
  const ipv4Url = status.publicApiBaseUrl || "https://ai.444s.cn:8001";
  const ipv6Url = status.publicApiIpv6Url || "https://ai.xmmhsj.cn:8001";
  return `
    <div class="bind-guard-box alimama-public-api-box">
      <div class="order-ai-analysis-head">
        <strong>外网反代 AI 查单 API（端口 ${Number(status.apiPort || 5179)}）</strong>
      </div>
      <div class="alimama-public-api-list">
        <div class="alimama-public-api-row">
          <span>IPv4：<code>${escapeHtml(ipv4Url)}</code></span>
          <button class="alimama-preset-btn" type="button" data-copy="${escapeAttr(ipv4Url)}">复制</button>
        </div>
        <div class="alimama-public-api-row">
          <span>IPv6：<code>${escapeHtml(ipv6Url)}</code></span>
          <button class="alimama-preset-btn" type="button" data-copy="${escapeAttr(ipv6Url)}">复制</button>
        </div>
      </div>
    </div>
  `;
}

function buildAlimamaModalBodyHtml() {
  const status = state.alimamaBridgeStatus || {};
  const guard = state.taobaoBindGuardStatus || {};
  const gSet = guard.settings || { enabled: true, replyMode: "text", sendReasonText: true, sendCertImage: false, replyTemplate: DEFAULT_GUARD_REPLY_TEMPLATE, cooldownMinutes: 60, triggerMarkers: ["1e67c16aab15424eb6a8776443087c88.png"] };
  const currentReplyMode = resolveAlimamaGuardReplyMode(gSet);
  const currentTemplate = gSet.replyTemplate || guard.defaultReplyTemplate || DEFAULT_GUARD_REPLY_TEMPLATE;
  const accounts = Array.isArray(status.accounts) ? status.accounts : [];
  const ipv4Url = status.publicApiBaseUrl || "https://ai.444s.cn:8001";
  const ipv6Url = status.publicApiIpv6Url || "https://ai.xmmhsj.cn:8001";
  const dualUrl = `${ipv4Url},${ipv6Url}`;
  return `
    <div class="operator-bridge-sheet">
      <div class="user-edit-current" data-alimama-live="header">
        ${buildAlimamaLiveHeaderHtml(status)}
      </div>
      <div class="bind-guard-switches" style="margin-bottom:8px;">
        <label class="check-inline">
          <input id="alimamaPreferDockerToggle" type="checkbox" ${status.preferDockerLookup !== false ? "checked" : ""} />
          <span>Docker 优先直连查单（已同步授权时纯内网闭环）</span>
        </label>
        <label class="check-inline">
          <input id="alimamaDockerKeepAliveToggle" type="checkbox" ${status.dockerKeepAliveEnabled !== false ? "checked" : ""} />
          <span>开启容器后台独立保活（约每 ${Number(status.dockerKeepAliveIntervalMinutes || 9)} 分钟）</span>
        </label>
      </div>
      <div class="bind-guard-box">
        <div class="order-ai-analysis-head">
          <strong>订单绑定失败自动查单闭环（5分钟信号联动）</strong>
          <div class="order-lookup-notice-actions">
            <button class="mini-action ghost" type="button" data-client-modal-action="alimama-guard-sample">立即采样前缀</button>
            <button class="mini-action ghost" type="button" data-client-modal-action="alimama-guard-scan">立即巡检</button>
            <button class="mini-action ghost" type="button" data-client-modal-action="alimama-guard-clear-cooldown">清空冷却</button>
          </div>
        </div>
        <div class="bind-guard-switches">
          <label class="check-inline">
            <input id="guardEnabledToggle" type="checkbox" ${gSet.enabled !== false ? "checked" : ""} />
            <span>开启失效图信号自动查单回复</span>
          </label>
        </div>
        <div class="modal-field" style="margin-top:6px;">
          <label>自动回复方式（大促期间可随时切换）</label>
          <input id="guardReplyModeInput" type="hidden" value="${escapeAttr(currentReplyMode)}" />
          <div class="alimama-preset-row">
            <button class="alimama-preset-btn ${currentReplyMode === "text" ? "is-primary" : ""}" type="button" data-client-modal-action="alimama-set-reply-mode" data-mode="text">仅文字回复</button>
            <button class="alimama-preset-btn ${currentReplyMode === "image" ? "is-primary" : ""}" type="button" data-client-modal-action="alimama-set-reply-mode" data-mode="image">仅图片回复</button>
            <button class="alimama-preset-btn ${currentReplyMode === "both" ? "is-primary" : ""}" type="button" data-client-modal-action="alimama-set-reply-mode" data-mode="both">图文都回复</button>
          </div>
        </div>
        <div class="bind-guard-grid">
          <div class="modal-field">
            <label for="guardCooldownInput">防刷屏冷却（同单号/分钟）</label>
            <input id="guardCooldownInput" type="number" min="1" max="1440" value="${escapeAttr(gSet.cooldownMinutes || 60)}" />
          </div>
          <div class="modal-field">
            <label for="guardMarkerInput">触发信标（失效图文件名/URL）</label>
            <input id="guardMarkerInput" type="text" value="${escapeAttr((gSet.triggerMarkers || []).join(", "))}" />
          </div>
        </div>
        <div class="modal-field" style="margin-top:8px;">
          <label for="guardReplyTemplateInput">自动回复文字模板（支持变量 <code>{orderNo}</code>、<code>{reason}</code>，指令 <code>[随机表情]</code>、<code>[随机字符|5]</code>）</label>
          <textarea id="guardReplyTemplateInput" class="bind-guard-template-input" rows="4" spellcheck="false">${escapeHtml(currentTemplate)}</textarea>
          <div class="alimama-preset-row">
            <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-insert-template-token" data-token="[随机表情]">插 [随机表情]</button>
            <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-insert-template-token" data-token="[随机字符|5]">插 [随机字符|5]</button>
            <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-insert-template-token" data-token="{orderNo}">插 {orderNo}</button>
            <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-insert-template-token" data-token="{reason}">插 {reason}</button>
            <button class="alimama-preset-btn is-primary" type="button" data-client-modal-action="alimama-preview-template">预览随机效果</button>
            <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-reset-template">恢复默认</button>
          </div>
          <div id="guardTemplatePreview" class="bind-guard-template-preview" hidden></div>
        </div>
        <div data-alimama-live="guard">
          ${buildAlimamaGuardLiveHtml(guard)}
        </div>
      </div>
      <div class="alimama-modal-accounts" data-alimama-live="accounts">
        ${buildAlimamaAccountsLiveHtml(accounts)}
      </div>
      <div data-alimama-live="public-api">
        ${buildAlimamaPublicApiLiveHtml(status)}
      </div>
      <div class="modal-field">
        <label for="alimamaLocalHelperUrlInput">AI 查单直连 / 外网 API 地址（支持多个地址逗号分隔，自动 IPv4 → IPv6 容灾）</label>
        <input id="alimamaLocalHelperUrlInput" type="text" value="${escapeAttr(status.localHelperUrl || "http://127.0.0.1:18765")}" />
        <div class="alimama-preset-row">
          <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-fill-helper-url" data-url="${escapeAttr(ipv4Url)}">一键填 IPv4</button>
          <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-fill-helper-url" data-url="${escapeAttr(ipv6Url)}">一键填 IPv6</button>
          <button class="alimama-preset-btn is-primary" type="button" data-client-modal-action="alimama-fill-helper-url" data-url="${escapeAttr(dualUrl)}">一键填双栈容灾</button>
          <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-fill-helper-url" data-url="http://127.0.0.1:18765">一键填本机 18765</button>
        </div>
      </div>
      <div class="modal-field">
        <label for="alimamaBridgeKeyInput">桥接密钥 bridgeKey（可选，留空保持不变）</label>
        <input id="alimamaBridgeKeyInput" type="text" autocomplete="off" placeholder="${status.bridgeKeyConfigured ? "已设置密钥，留空表示不修改；或点击下方生成新密钥" : "可选：与 Win 助手上填写的密钥一致"}" />
        <div class="alimama-preset-row">
          <button class="alimama-preset-btn is-primary" type="button" data-client-modal-action="alimama-gen-bridge-key">生成随机密钥并复制</button>
          <button class="alimama-preset-btn" type="button" data-client-modal-action="alimama-copy-bridge-key">复制当前输入密钥</button>
        </div>
      </div>
    </div>
  `;
}

function renderAlimamaBridgeModalBody() {
  if (state.activeModal?.type !== "alimama-bridge" || !el.toolModalBody) return;
  const status = state.alimamaBridgeStatus || {};
  const guard = state.taobaoBindGuardStatus || {};
  const gSet = guard.settings || { enabled: true, replyMode: "text", sendReasonText: true, sendCertImage: false, replyTemplate: DEFAULT_GUARD_REPLY_TEMPLATE, cooldownMinutes: 60, triggerMarkers: ["1e67c16aab15424eb6a8776443087c88.png"] };
  const headerEl = el.toolModalBody.querySelector('[data-alimama-live="header"]');
  const guardEl = el.toolModalBody.querySelector('[data-alimama-live="guard"]');
  const accountsEl = el.toolModalBody.querySelector('[data-alimama-live="accounts"]');
  const publicApiEl = el.toolModalBody.querySelector('[data-alimama-live="public-api"]');
  if (!headerEl || !guardEl || !accountsEl || !publicApiEl) {
    el.toolModalBody.innerHTML = buildAlimamaModalBodyHtml();
    return;
  }
  headerEl.innerHTML = buildAlimamaLiveHeaderHtml(status);
  const prevLogs = guardEl.querySelector(".bind-guard-logs");
  const prevScrollTop = prevLogs ? prevLogs.scrollTop : 0;
  guardEl.innerHTML = buildAlimamaGuardLiveHtml(guard);
  const nextLogs = guardEl.querySelector(".bind-guard-logs");
  if (nextLogs && prevScrollTop > 0) nextLogs.scrollTop = prevScrollTop;
  accountsEl.innerHTML = buildAlimamaAccountsLiveHtml(Array.isArray(status.accounts) ? status.accounts : []);
  publicApiEl.innerHTML = buildAlimamaPublicApiLiveHtml(status);

  // 仅在用户尚未改动表单且当前没有聚焦输入框时，同步一次最新服务端配置
  const activeEl = document.activeElement;
  if (!state.alimamaModalDirty && (!activeEl || !el.toolModalBody.contains(activeEl))) {
    const helperUrlEl = $("alimamaLocalHelperUrlInput");
    if (helperUrlEl && status.localHelperUrl) helperUrlEl.value = status.localHelperUrl;
    const preferDockerEl = $("alimamaPreferDockerToggle");
    if (preferDockerEl) preferDockerEl.checked = status.preferDockerLookup !== false;
    const keepAliveEl = $("alimamaDockerKeepAliveToggle");
    if (keepAliveEl) keepAliveEl.checked = status.dockerKeepAliveEnabled !== false;
    const guardEnabledEl = $("guardEnabledToggle");
    if (guardEnabledEl) guardEnabledEl.checked = gSet.enabled !== false;
    applyAlimamaReplyModeUI(resolveAlimamaGuardReplyMode(gSet));
    const replyTplEl = $("guardReplyTemplateInput");
    if (replyTplEl) replyTplEl.value = gSet.replyTemplate || guard.defaultReplyTemplate || DEFAULT_GUARD_REPLY_TEMPLATE;
    const cooldownEl = $("guardCooldownInput");
    if (cooldownEl) cooldownEl.value = String(gSet.cooldownMinutes || 60);
    const markerEl = $("guardMarkerInput");
    if (markerEl) markerEl.value = (gSet.triggerMarkers || []).join(", ");
  }
}

function showAlimamaBridgeModal() {
  state.alimamaModalDirty = false;
  loadAlimamaBridgeStatus({ probeLocal: true, silent: true });
  loadTaobaoBindGuardStatus({ silent: true });
  openToolModal({
    type: "alimama-bridge",
    size: "wide",
    title: "淘宝联盟多账号状态与查单联动",
    confirmText: "保存桥接设置",
    body: buildAlimamaModalBodyHtml(),
    onConfirm: async () => {
      const localHelperUrl = $("alimamaLocalHelperUrlInput")?.value?.trim() || "";
      const bridgeKey = $("alimamaBridgeKeyInput")?.value?.trim() || "";
      const preferDockerLookup = $("alimamaPreferDockerToggle") ? Boolean($("alimamaPreferDockerToggle").checked) : true;
      const dockerKeepAliveEnabled = $("alimamaDockerKeepAliveToggle") ? Boolean($("alimamaDockerKeepAliveToggle").checked) : true;
      const guardEnabled = Boolean($("guardEnabledToggle")?.checked);
      const replyMode = $("guardReplyModeInput")?.value || "text";
      const replyTemplate = $("guardReplyTemplateInput")?.value?.trim() || "";
      const cooldownMinutes = Math.max(1, Number($("guardCooldownInput")?.value || 60));
      const triggerMarkers = String($("guardMarkerInput")?.value || "")
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      try {
        const [res, guardRes] = await Promise.all([
          fetch("/local/alimama/config", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              localHelperUrl,
              preferDockerLookup,
              dockerKeepAliveEnabled,
              ...(bridgeKey ? { bridgeKey } : {})
            })
          }),
          fetch("/local/alimama/guard/config", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              enabled: guardEnabled,
              replyMode,
              ...(replyTemplate ? { replyTemplate } : {}),
              cooldownMinutes,
              ...(triggerMarkers.length ? { triggerMarkers } : {})
            })
          })
        ]);
        const data = await res.json();
        const guardData = await guardRes.json().catch(() => null);
        if (!res.ok || data?.success === false) {
          throw new Error(data?.message || `HTTP ${res.status}`);
        }
        state.alimamaBridgeStatus = data;
        if (guardData?.success) state.taobaoBindGuardStatus = guardData;
        closeToolModal();
        if (state.activeTool === "order") renderToolContent();
        toast("淘宝多号查单与自动闭环配置已保存。");
        return true;
      } catch (error) {
        toast(`保存失败：${error.message}`, true);
        return false;
      }
    }
  });
}

function computeActiveConversationOrderMatches(messages = state.messages) {
  const matcher = window.YouChatOrderMatcher;
  if (!matcher || !Array.isArray(messages) || !messages.length) return null;
  const orders = getMergedKnownOrdersForActiveContact();
  return matcher.matchConversationMessagesToOrders(messages, orders, { getMessageKey });
}

function renderChatOrderChainBar(matchResult) {
  const summary = matchResult?.summary;
  if (!summary || summary.totalOrderMessages <= 0) return "";
  const pills = [];
  if (summary.refundedCount > 0) pills.push(`<span class="chat-order-chain-pill is-danger">已退款 ${summary.refundedCount}</span>`);
  if (summary.rightsCount > 0) pills.push(`<span class="chat-order-chain-pill is-danger">维权 ${summary.rightsCount}</span>`);
  if (summary.reclaimedCount > 0) pills.push(`<span class="chat-order-chain-pill is-danger">回收/扣回 ${summary.reclaimedCount}</span>`);
  if (summary.invalidCount > 0) pills.push(`<span class="chat-order-chain-pill is-warn">失效 ${summary.invalidCount}</span>`);
  if (summary.paidCount > 0) pills.push(`<span class="chat-order-chain-pill is-info">已付款 ${summary.paidCount}</span>`);
  if (summary.receivedCount > 0) pills.push(`<span class="chat-order-chain-pill is-info">已收货 ${summary.receivedCount}</span>`);
  if (summary.settledCount > 0) pills.push(`<span class="chat-order-chain-pill is-success">已结算 ${summary.settledCount}</span>`);
  if (summary.unmatchedPaymentCount > 0 && !pills.length) {
    pills.push(`<span class="chat-order-chain-pill is-warn">待匹配付款消息 ${summary.unmatchedPaymentCount}</span>`);
  }
  const hasCached = Boolean(getMergedKnownOrdersForActiveContact().length);
  return `
    <div class="chat-order-chain-bar">
      <div class="chat-order-chain-summary">
        <span>识别订单线索 <b>${summary.totalOrderMessages}</b> 条</span>
        ${pills.join("")}
      </div>
      <button class="mini-action ghost" type="button" data-action="sync-chat-order-status" title="拉取并核对本会话关联订单的最新付款/退款/收货/回收状态">
        ${hasCached ? "刷新订单状态" : "核对订单状态"}
      </button>
    </div>
  `;
}

function renderMessageOrderStrip(orderMatch, msgKey) {
  if (!orderMatch) return "";
  const signal = orderMatch.signal || {};
  const seqText = orderMatch.attemptTotal > 1 ? `第${orderMatch.attemptIndex}/${orderMatch.attemptTotal}次` : "";
  const matcher = window.YouChatOrderMatcher;

  if (orderMatch.matchedOrders?.length) {
    const badges = orderMatch.matchedOrders.map((hit) => {
      const lifecycle = hit.lifecycle || { shortLabel: "已匹配", tone: "info", label: "已匹配" };
      const order = hit.order || {};
      const platformName = order.platformName || matcher?.PLATFORM_LABELS?.[order.platformKey] || "";
      const shortOrder = hit.orderNo ? `…${String(hit.orderNo).slice(-6)}` : "";
      const titleTip = order.title ? String(order.title).slice(0, 18) : "";
      const metaParts = [
        platformName,
        hit.matchType === "guessed" ? `猜单 ${hit.confidence}% ${shortOrder}`.trim() : "",
        hit.matchType === "guessed" && titleTip ? titleTip : ""
      ].filter(Boolean);
      const tooltip = [
        `状态：${lifecycle.label}`,
        hit.orderNo ? `单号：${hit.orderNo}` : "",
        platformName ? `平台：${platformName}` : "",
        hit.reasons?.length ? `依据：${hit.reasons.join("、")}` : "",
        order.title ? `商品：${order.title}` : "",
        "点击在订单栏定位详情"
      ].filter(Boolean).join("\n");

      return `
        <button class="msg-order-status-badge is-tone-${escapeAttr(lifecycle.tone || "info")}" type="button" data-msg-action="lookup-order" data-order-no="${escapeAttr(hit.orderNo || "")}" data-msg-key="${escapeAttr(msgKey)}" title="${escapeAttr(tooltip)}">
          ${seqText ? `<span class="badge-seq">${escapeHtml(seqText)}</span>` : ""}
          <span>${escapeHtml(lifecycle.shortLabel || lifecycle.label)}</span>
          ${metaParts.length ? `<span class="badge-meta">${escapeHtml(metaParts.join(" · "))}</span>` : ""}
        </button>
      `;
    });
    return `<div class="msg-order-strip">${badges.join("")}</div>`;
  }

  if (signal.isOrderNumberFreePayment) {
    const clueParts = [
      signal.platformHint?.primaryLabel && signal.platformHint.confidence !== "low" ? signal.platformHint.primaryLabel : "",
      signal.payAmount !== null ? `付¥${signal.payAmount}` : "",
      signal.rebateAmount !== null ? `补¥${signal.rebateAmount}` : "",
      signal.productTitle ? signal.productTitle.slice(0, 14) : ""
    ].filter(Boolean);
    return `
      <div class="msg-order-strip">
        <button class="msg-order-status-badge is-tone-guess" type="button" data-msg-action="guess-order" data-msg-key="${escapeAttr(msgKey)}" title="该付款消息未带单号，点击按商品/金额/时间自动猜单检索">
          ${seqText ? `<span class="badge-seq">${escapeHtml(seqText)}</span>` : ""}
          <span>猜单查单</span>
          ${clueParts.length ? `<span class="badge-meta">${escapeHtml(clueParts.join(" · "))}</span>` : ""}
        </button>
      </div>
    `;
  }

  if (signal.hasOrderNo && seqText) {
    return `
      <div class="msg-order-strip">
        <button class="msg-order-status-badge is-tone-neutral" type="button" data-msg-action="lookup-order" data-order-no="${escapeAttr(signal.orderNos[0])}" data-msg-key="${escapeAttr(msgKey)}" title="点击检索订单状态">
          <span class="badge-seq">${escapeHtml(seqText)}</span>
          <span>${escapeHtml(signal.platformHint?.primaryLabel || "订单")} · 点击核对状态</span>
        </button>
      </div>
    `;
  }

  return "";
}

async function fetchOrdersForLookup(userName, orderType, keyword, contactId, size = 20) {
  const payload = await api("/Order/GetPageList", {
    userName,
    orderType,
    orderDeviceType: state.orderDeviceType,
    current: 1,
    size,
    keyword,
    contactId
  });
  const rows = getRecords(payload).map((row) => normalizeOrder({ orderType, ...row }));
  return {
    rows,
    total: getTotal(payload)
  };
}

async function lookupOrderNumberInPanel(orderNo, options = {}) {
  const cleanNo = normalizeOrderNo(orderNo);
  if (!cleanNo) return;
  const matcher = window.YouChatOrderMatcher;
  const contact = state.activeContact;
  const contactId = getContactId(contact);
  const userName = getContactUserName(contact);
  const msgKey = options.msgKey || "";
  const msgIdx = msgKey
    ? state.messages.findIndex((item, idx) => getMessageKey(item, idx) === msgKey)
    : state.messages.findIndex((item) => String(item?.content || "").includes(cleanNo));

  const knownOrders = getMergedKnownOrdersForActiveContact();
  const cachedHit = knownOrders.find((item) => (
    [item.orderNo, item.parentOrderNo, item.childOrderNo].some((val) => {
      const normalized = normalizeOrderNo(val);
      return normalized && (normalized === cleanNo || normalized.includes(cleanNo) || cleanNo.includes(normalized));
    })
  ));

  const cachedPlatformKey = cachedHit ? getOrderRecordPlatformKey(cachedHit) : "";
  const inferred = matcher
    ? matcher.inferPlatformFromMessageContext(state.messages, msgIdx, cleanNo, {
      knownOrderPlatformKey: cachedPlatformKey,
      explicitPlatformKey: options.explicitPlatformKey || "",
      statePlatformKey: getOrderPlatformKey(state.orderType)
    })
    : {
      primaryOrderType: Number(state.orderType || 0),
      primaryLabel: orderTypeLabel(state.orderType),
      candidates: ORDER_TYPES.map((t) => ({ orderType: t.value, label: t.label }))
    };

  state.orderKeyword = cleanNo;
  state.orderPage = 1;
  state.orderAbnormalOnly = false;
  state.highlightedOrderNo = cleanNo;
  state.orderLookupAiResult = null;
  if (Number.isFinite(inferred.primaryOrderType)) {
    state.orderType = inferred.primaryOrderType;
  }

  if (cachedHit) {
    state.orders = [cachedHit];
    state.orderTotal = 1;
    state.orderContactId = contactId;
    state.orderLookupNotice = {
      tone: "success",
      text: `已自动识别【${inferred.primaryLabel}】并命中缓存单号（${inferred.reason}）`
    };
    setToolTab("order", { skipLoad: true });
    toast(`已在【${inferred.primaryLabel}】定位单号：${cleanNo}`);
    return;
  }

  state.orderLookupNotice = {
    tone: "",
    text: `正在结合上下文识别【${inferred.primaryLabel}】并检索单号...`
  };
  setToolTab("order", { skipLoad: true });

  if (!userName) {
    loadOrders(1);
    return;
  }

  try {
    const primaryRes = await fetchOrdersForLookup(userName, state.orderType, cleanNo, contactId, 10);
    if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;

    let hitOrderType = state.orderType;
    let finalRows = primaryRes.rows;
    let finalTotal = primaryRes.total;
    const probedLabels = [orderTypeLabel(state.orderType)];

    if (!finalRows.length && matcher?.inferPlatformFromMessageContext) {
      const fallbacks = inferred.candidates
        .filter((cand) => Number(cand.orderType) !== Number(state.orderType))
        .slice(0, 3);
      for (const cand of fallbacks) {
        if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;
        probedLabels.push(cand.label);
        try {
          const probeRes = await fetchOrdersForLookup(userName, cand.orderType, cleanNo, contactId, 10);
          if (probeRes.rows.length) {
            hitOrderType = cand.orderType;
            finalRows = probeRes.rows;
            finalTotal = probeRes.total;
            break;
          }
        } catch {
          // Ignore single fallback platform probe errors.
        }
      }
    }

    if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;
    state.orderType = hitOrderType;
    state.orders = finalRows;
    state.orderTotal = finalTotal;
    state.orderPage = 1;
    state.orderContactId = contactId;

    if (finalRows.length) {
      const existing = getOrderCacheForContact(contact)?.allOrders || [];
      storeOrderCacheForContact(contact, [...existing, ...finalRows], ["youchat"]);
      const lifecycle = matcher?.classifyOrderLifecycle?.(finalRows[0]);
      state.orderLookupNotice = {
        tone: "success",
        text: `已自动定位【${orderTypeLabel(hitOrderType)}】${lifecycle ? ` · ${lifecycle.label}` : ""}（${probedLabels.length > 1 ? `已自动从 ${probedLabels.join(" → ")} 纠偏命中` : inferred.reason}）`
      };
      renderToolContent();
      renderMessagesPreservingScroll();
      toast(`已在【${orderTypeLabel(hitOrderType)}】找到单号：${cleanNo}`);
    } else {
      state.orderLookupNotice = {
        tone: "warn",
        text: `已自动排查 ${probedLabels.join(" / ")}，暂未查到单号 ${cleanNo}`,
        canAiAnalyze: Boolean(state.aiEnabled && hasUsableAiKey()),
        orderNo: cleanNo,
        msgKey
      };
      renderToolContent();
      toast(`已排查 ${probedLabels.join(" / ")} 暂未查到该单号`, true);
    }
  } catch (error) {
    state.orderLookupNotice = {
      tone: "warn",
      text: `查单请求失败：${error.message}`,
      canAiAnalyze: Boolean(state.aiEnabled && hasUsableAiKey()),
      orderNo: cleanNo,
      msgKey
    };
    renderToolContent();
    toast(`订单接口失败：${error.message}`, true);
  }
}

async function guessAndLookupOrderForMessage(msgKey) {
  const matcher = window.YouChatOrderMatcher;
  const contact = state.activeContact;
  const contactId = getContactId(contact);
  const userName = getContactUserName(contact);
  const msgIdx = state.messages.findIndex((item, idx) => getMessageKey(item, idx) === msgKey);
  if (!matcher || msgIdx < 0 || !contact || !userName) {
    toast("无法定位消息或客户信息。", true);
    return;
  }

  const msg = state.messages[msgIdx];
  const signal = matcher.extractPaymentSignalFromMessage(msg, state.messages, msgIdx);
  const hint = signal.platformHint || {};
  if (Number.isFinite(hint.primaryOrderType)) {
    state.orderType = hint.primaryOrderType;
  }
  state.orderAbnormalOnly = false;
  state.orderLookupAiResult = null;
  state.orderLookupNotice = {
    tone: "",
    text: `正在结合${signal.productTitle ? `「${signal.productTitle.slice(0, 14)}」` : "商品名"}、实付金额与时间自动猜单...`,
    msgKey
  };
  setToolTab("order", { skipLoad: true });

  try {
    const collected = [...getMergedKnownOrdersForActiveContact()];
    const candidateTypes = (hint.candidates || [])
      .slice(0, 2)
      .map((c) => c.orderType)
      .filter((v) => Number.isFinite(v));
    if (!candidateTypes.length) candidateTypes.push(Number(state.orderType || 0));

    for (const ot of candidateTypes) {
      if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;
      try {
        const res = await fetchOrdersForLookup(userName, ot, "", contactId, 30);
        if (res.rows.length) collected.push(...res.rows);
      } catch {
        // Continue next platform candidate.
      }
    }

    const searchKw = signal.productTitle ? matcher.extractSearchKeywordFromTitle(signal.productTitle) : "";
    if (searchKw) {
      for (const ot of candidateTypes.slice(0, 1)) {
        if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;
        try {
          const kwRes = await fetchOrdersForLookup(userName, ot, searchKw, contactId, 20);
          if (kwRes.rows.length) collected.push(...kwRes.rows);
        } catch {
          // Ignore optional title search failure.
        }
      }
    }

    if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;
    storeOrderCacheForContact(contact, collected, ["youchat"]);
    const allKnown = getMergedKnownOrdersForActiveContact();
    const matchResult = matcher.matchConversationMessagesToOrders(state.messages, allKnown, { getMessageKey });
    const entry = matchResult.byMsgKey?.[msgKey];
    const bestHit = entry?.primaryMatch;

    if (bestHit?.order) {
      const matchedOrder = bestHit.order;
      const ot = matcher.PLATFORM_KEY_TO_ORDER_TYPE[getOrderRecordPlatformKey(matchedOrder)] ?? state.orderType;
      state.orderType = ot;
      state.orderKeyword = matchedOrder.orderNo || "";
      state.highlightedOrderNo = matchedOrder.orderNo || "";
      state.orders = [matchedOrder];
      state.orderTotal = 1;
      state.orderPage = 1;
      state.orderContactId = contactId;
      state.orderLookupNotice = {
        tone: "success",
        text: `猜单命中：${matchedOrder.orderNo}（${bestHit.lifecycle?.label || "已匹配"} · ${bestHit.reasons?.join("、") || ""}）`,
        msgKey
      };
      renderToolContent();
      renderMessagesPreservingScroll();
      toast(`已猜中订单 ${matchedOrder.orderNo}`);
    } else {
      const fallbackType = candidateTypes[0] ?? state.orderType;
      const fallbackRows = allKnown.filter((o) => (matcher.PLATFORM_KEY_TO_ORDER_TYPE[getOrderRecordPlatformKey(o)] ?? -1) === fallbackType);
      state.orderType = fallbackType;
      state.orderKeyword = searchKw || "";
      state.orders = fallbackRows.slice(0, 15);
      state.orderTotal = fallbackRows.length;
      state.highlightedOrderNo = "";
      state.orderLookupNotice = {
        tone: "warn",
        text: `未找到高置信度匹配，已列出【${orderTypeLabel(fallbackType)}】近期订单供核对`,
        canAiAnalyze: Boolean(state.aiEnabled && hasUsableAiKey()),
        msgKey
      };
      renderToolContent();
      renderMessagesPreservingScroll();
      toast("未自动锁定唯一订单，请在订单栏核对或使用 AI 识单分析");
    }
  } catch (error) {
    state.orderLookupNotice = {
      tone: "warn",
      text: `猜单检索失败：${error.message}`,
      canAiAnalyze: Boolean(state.aiEnabled && hasUsableAiKey()),
      msgKey
    };
    renderToolContent();
    toast(`猜单检索失败：${error.message}`, true);
  }
}

async function syncActiveChatOrderStatuses(options = {}) {
  const matcher = window.YouChatOrderMatcher;
  const contact = state.activeContact;
  const contactId = getContactId(contact);
  const userName = getContactUserName(contact);
  if (!matcher || !contact || !userName || !state.messages.length) return;

  const metaKey = String(contactId || userName);
  const meta = state.orderHydrateMeta?.[metaKey];
  if (!options.force && meta && (meta.inFlight || Date.now() - Number(meta.hydratedAt || 0) < 60000)) {
    return;
  }
  state.orderHydrateMeta[metaKey] = { ...(meta || {}), inFlight: true };

  try {
    const matchRes = computeActiveConversationOrderMatches(state.messages);
    if (!matchRes || !matchRes.summary?.totalOrderMessages) {
      state.orderHydrateMeta[metaKey] = { hydratedAt: Date.now(), inFlight: false };
      return;
    }

    const platformVotes = new Map();
    Object.values(matchRes.byMsgKey || {}).forEach((entry) => {
      const ot = entry?.signal?.platformHint?.primaryOrderType;
      if (Number.isFinite(ot)) platformVotes.set(ot, (platformVotes.get(ot) || 0) + 1);
    });
    const orderTypesToFetch = [...platformVotes.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, options.force ? 3 : 2)
      .map(([ot]) => ot);
    if (!orderTypesToFetch.length) orderTypesToFetch.push(Number(state.orderType || 0));

    const fetched = [];
    for (const ot of orderTypesToFetch) {
      if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;
      try {
        const res = await fetchOrdersForLookup(userName, ot, "", contactId, 30);
        if (res.rows.length) fetched.push(...res.rows);
      } catch {
        // Keep hydrating other platforms cleanly.
      }
    }

    if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;
    if (fetched.length) {
      const existing = getOrderCacheForContact(contact)?.allOrders || [];
      storeOrderCacheForContact(contact, [...existing, ...fetched], ["youchat"]);
      renderMessagesPreservingScroll();
      if (state.activeTool === "order") renderToolContent();
    }
    if (options.force) {
      toast(fetched.length ? `已同步 ${fetched.length} 条近期订单状态并标记气泡。` : "近期订单暂未返回记录，可点异常扫描深查。");
    }
    state.orderHydrateMeta[metaKey] = { hydratedAt: Date.now(), inFlight: false };
  } catch {
    state.orderHydrateMeta[metaKey] = { ...(state.orderHydrateMeta[metaKey] || {}), inFlight: false };
  }
}

function schedulePassiveOrderBadgeHydration() {
  if (state.orderHydrateTimer) window.clearTimeout(state.orderHydrateTimer);
  const contact = state.activeContact;
  const userName = getContactUserName(contact);
  if (!contact || !userName || !state.messages.length || !window.YouChatOrderMatcher) return;

  const hasOrderCues = state.messages.some((msg, idx) => {
    const sig = window.YouChatOrderMatcher.extractPaymentSignalFromMessage(msg, state.messages, idx);
    return sig.hasOrderNo || sig.isOrderNumberFreePayment;
  });
  if (!hasOrderCues) return;

  state.orderHydrateTimer = window.setTimeout(() => {
    syncActiveChatOrderStatuses({ force: false });
  }, 550);
}

async function runAiOrderDisambiguation(contextInfo = {}) {
  if (!state.aiEnabled || !hasUsableAiKey()) {
    toast("请先在右上角启用 AI 并配置 API 密钥。", true);
    return;
  }
  if (state.orderLookupAiLoading) return;
  const contactId = getContactId(state.activeContact);
  const matcher = window.YouChatOrderMatcher;
  const msgIdx = contextInfo.msgKey
    ? state.messages.findIndex((item, idx) => getMessageKey(item, idx) === contextInfo.msgKey)
    : Math.max(0, state.messages.length - 1);
  const startIdx = Math.max(0, (msgIdx >= 0 ? msgIdx : state.messages.length - 1) - 6);
  const endIdx = Math.min(state.messages.length, startIdx + 12);
  const snippetLines = state.messages.slice(startIdx, endIdx).map((m) => (
    `[${m.time || "-"}] ${m.direction === "incoming" ? "客户" : m.isRobot ? "机器人" : "客服"}: ${String(m.cardTitle || m.content || "").slice(0, 160)}`
  ));

  const candidateOrders = getMergedKnownOrdersForActiveContact().slice(0, 15).map((o) => ({
    orderNo: o.orderNo,
    platform: o.platformName || getOrderRecordPlatformKey(o),
    title: String(o.title || "").slice(0, 48),
    amount: o.amount,
    rebate: o.buyerRebate,
    status: o.status,
    paidAt: o.paidAt || o.createdAt
  }));

  state.orderLookupAiLoading = true;
  renderToolContent();

  try {
    const payload = {
      ...getAiRelayBasePayload(0.2),
      messages: [
        {
          role: "system",
          content: [
            "你是电商返利客服的订单识别专家。请结合聊天上下文和候选订单列表，判断目标消息对应的电商平台与最可能的订单状态。",
            "重点区分淘宝(taobao)、抖音(douyin)、拼多多(pdd)、京东(jd)、快手(kuaishou)，并注意拍下退款后重新下单的场景。",
            "严格返回 JSON 对象：{\"platformKey\":\"douyin|taobao|pdd|jd|kuaishou|vip|meituan|eleme\",\"platformLabel\":\"平台中文名\",\"matchedOrderNo\":\"若命中填写单号否则空\",\"searchKeyword\":\"建议搜索的商品名关键词\",\"summary\":\"不超过90字的清晰结论\"}"
          ].join("\n")
        },
        {
          role: "user",
          content: [
            `目标线索单号: ${contextInfo.orderNo || "(消息中无单号)"}`,
            "--- 聊天上下文 ---",
            ...snippetLines,
            "--- 已缓存候选订单 ---",
            candidateOrders.length ? JSON.stringify(candidateOrders) : "(当前暂无已加载候选订单)"
          ].join("\n")
        }
      ]
    };

    const response = await fetchWithTimeout("/ai/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, 30000, "AI 识单分析");
    const rawText = await response.text();
    const parsed = parsePayload(rawText);
    if (!response.ok) throw new Error(formatAiErrorMessage(parsed, response.status));
    if (String(getContactId(state.activeContact) || "") !== String(contactId || "")) return;

    const replyContent = String(
      parsed?.choices?.[0]?.message?.content
      || parsed?.data?.choices?.[0]?.message?.content
      || parsed?.content
      || ""
    ).trim();
    const jsonMatch = replyContent.match(/\{[\s\S]*\}/);
    let structured = null;
    if (jsonMatch) {
      try {
        structured = JSON.parse(jsonMatch[0]);
      } catch {
        structured = null;
      }
    }

    state.orderLookupAiResult = {
      platformKey: String(structured?.platformKey || "").trim(),
      platformLabel: String(structured?.platformLabel || matcher?.PLATFORM_LABELS?.[structured?.platformKey] || "").trim(),
      matchedOrderNo: normalizeOrderNo(structured?.matchedOrderNo || ""),
      searchKeyword: String(structured?.searchKeyword || "").trim(),
      summary: String(structured?.summary || replyContent || "AI 已完成分析。").trim()
    };
  } catch (error) {
    toast(`AI 识单分析失败：${error.message}`, true);
  } finally {
    state.orderLookupAiLoading = false;
    if (state.activeTool === "order") renderToolContent();
  }
}

function syncScrollBottomButton() {
  if (!el.scrollBottomBtn || !el.messageList) return;
  const hasMessages = Boolean(state.messages && state.messages.length);
  const gap = el.messageList.scrollHeight - el.messageList.clientHeight - el.messageList.scrollTop;
  el.scrollBottomBtn.classList.toggle("is-hidden", !hasMessages || gap <= 160);
}

function applyToolPaneCollapsed() {
  const workbench = $("workbenchView");
  const collapsed = Boolean(state.toolPaneCollapsed);
  workbench?.classList.toggle("is-tool-collapsed", collapsed);
  if (el.toggleToolPaneBtn) {
    el.toggleToolPaneBtn.classList.toggle("is-active", collapsed);
    el.toggleToolPaneBtn.setAttribute("aria-pressed", collapsed ? "true" : "false");
    el.toggleToolPaneBtn.title = collapsed ? "展开右侧工具栏 (Ctrl+\\)" : "收起右侧工具栏 / 专注聊天 (Ctrl+\\)";
  }
}

function toggleToolPaneCollapsed() {
  state.toolPaneCollapsed = !state.toolPaneCollapsed;
  try {
    localStorage.setItem("youchat.ui.toolCollapsed", state.toolPaneCollapsed ? "true" : "false");
  } catch {}
  applyToolPaneCollapsed();
  toast(state.toolPaneCollapsed ? "已收起右侧栏（专注模式），按 Ctrl+\\ 恢复。" : "已恢复右侧工具栏。");
}

function initPaneSplitters() {
  const layout = document.querySelector(".client-layout");
  if (!layout) return;
  try {
    const savedLeft = Number(localStorage.getItem("youchat.ui.leftPaneWidth") || 0);
    const savedRight = Number(localStorage.getItem("youchat.ui.rightPaneWidth") || 0);
    if (savedLeft >= 240 && savedLeft <= 360) layout.style.setProperty("--left-pane-width", `${savedLeft}px`);
    if (savedRight >= 330 && savedRight <= 520) layout.style.setProperty("--right-pane-width", `${savedRight}px`);
  } catch {}

  document.querySelectorAll("[data-split-handle]").forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => {
      if (window.innerWidth <= 1120) return;
      const side = handle.dataset.splitHandle;
      if (side !== "left" && side !== "right") return;
      if (side === "right" && state.toolPaneCollapsed) return;
      event.preventDefault();
      const targetPane = side === "left"
        ? layout.querySelector(".conversation-pane")
        : layout.querySelector(".tool-pane");
      if (!targetPane) return;
      const startX = event.clientX;
      const startWidth = targetPane.getBoundingClientRect().width;
      const minW = side === "left" ? 240 : 330;
      const maxW = side === "left" ? 360 : 520;
      let latestWidth = Math.round(startWidth);
      document.body.dataset.resizing = "1";
      handle.classList.add("is-dragging");

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const nextWidth = Math.round(Math.min(maxW, Math.max(minW, side === "left" ? startWidth + dx : startWidth - dx)));
        latestWidth = nextWidth;
        layout.style.setProperty(side === "left" ? "--left-pane-width" : "--right-pane-width", `${nextWidth}px`);
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        delete document.body.dataset.resizing;
        handle.classList.remove("is-dragging");
        try {
          localStorage.setItem(side === "left" ? "youchat.ui.leftPaneWidth" : "youchat.ui.rightPaneWidth", String(latestWidth));
        } catch {}
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  });
}

function closeSlashMenu() {
  if (!state.slashMenu?.open && el.slashMenuPopover?.classList.contains("is-hidden")) return;
  state.slashMenu = { open: false, query: "", items: [], activeIndex: 0 };
  if (el.slashMenuPopover) {
    el.slashMenuPopover.classList.add("is-hidden");
    el.slashMenuPopover.innerHTML = "";
  }
}

function renderSlashMenu() {
  if (!el.slashMenuPopover) return;
  const { open, query, items, activeIndex } = state.slashMenu || {};
  if (!open) {
    el.slashMenuPopover.classList.add("is-hidden");
    el.slashMenuPopover.innerHTML = "";
    return;
  }
  el.slashMenuPopover.classList.remove("is-hidden");
  if (!items || !items.length) {
    el.slashMenuPopover.innerHTML = `
      <div class="slash-menu-head">
        <span>快捷话术 / 检索${query ? ` “${escapeHtml(query)}”` : ""}</span>
        <small>Esc 关闭</small>
      </div>
      <p class="slash-menu-empty">${state.faqLoading ? "正在加载快捷话术..." : "暂无匹配话术，继续输入关键词筛选"}</p>
    `;
    return;
  }
  el.slashMenuPopover.innerHTML = `
    <div class="slash-menu-head">
      <span>快捷话术补全${query ? ` · ${escapeHtml(query)}` : ""}</span>
      <small>↑↓ 选择 · Enter / Tab 插入</small>
    </div>
    <div class="slash-menu-items">
      ${items.map((item, idx) => `
        <button type="button" role="option" aria-selected="${idx === activeIndex ? "true" : "false"}" class="slash-menu-item ${idx === activeIndex ? "is-active" : ""}" data-slash-index="${idx}">
          <span class="slash-badge is-${escapeAttr(item.kind)}">${escapeHtml(item.badge)}</span>
          <div class="slash-item-copy">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.preview)}</span>
          </div>
        </button>
      `).join("")}
    </div>
  `;
}

function syncSlashMenuFromComposer() {
  if (!el.replyText || !el.slashMenuPopover) return;
  const raw = String(getReplyTextContent() || "");
  const match = raw.match(/^\/([^\n]{0,30})$/);
  if (!match) {
    closeSlashMenu();
    return;
  }
  const query = match[1] || "";
  if (!state.faqs.length && !state.faqLoading && state.token) {
    loadFaq().then(() => {
      if (state.slashMenu?.open) syncSlashMenuFromComposer();
    }).catch(() => {});
  }
  const items = window.YouChatWorkbenchUx?.searchSlashItems?.({
    query,
    faqs: state.faqs,
    replySkills: state.replySkills,
    limit: 8
  }) || [];
  state.slashMenu = { open: true, query, items, activeIndex: 0 };
  renderSlashMenu();
}

function applySlashMenuSelection(index = 0) {
  const items = state.slashMenu?.items || [];
  const item = items[index];
  if (!item || !item.content) return;
  setReplyTextContent(escapeHtml(item.content).replace(/\r?\n/g, "<br>"));
  closeSlashMenu();
  updateComposerStatus();
  el.replyText?.focus();
  try {
    const selection = window.getSelection();
    if (selection && el.replyText) {
      const range = document.createRange();
      range.selectNodeContents(el.replyText);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  } catch {}
}

function handleSlashMenuClick(event) {
  const btn = event.target.closest("[data-slash-index]");
  if (!btn) return;
  event.preventDefault();
  applySlashMenuSelection(Number(btn.dataset.slashIndex || 0));
}

function getCommandPaletteCommands() {
  return [
    { id: "cmd-abnormal-orders", title: "定位客户异常 / 维权订单", subtitle: "自动跨平台排查阻碍提现与 status=0/3 订单", keywords: "订单 维权 退款 提现 异常 ycd", badge: "订单", shortcut: "Alt O", action: "abnormal-orders" },
    { id: "cmd-ai-suggest", title: "触发 AI 副驾生成回复", subtitle: "结合客户档案、订单与话术库推荐 3 组候选", keywords: "ai 推荐 副驾 回复", badge: "AI", shortcut: "Alt R", action: "ai-suggest" },
    { id: "cmd-toggle-tools", title: state.toolPaneCollapsed ? "展开右侧工具栏" : "收起右侧工具栏（专注模式）", subtitle: "扩大聊天视野，双击或按快捷键还原", keywords: "专注 收起 展开 侧边栏", badge: "视图", shortcut: "Ctrl \\", action: "toggle-tool-pane" },
    { id: "cmd-toggle-theme", title: "切换 极光浅色 / 星夜暗黑 主题", subtitle: "切换工作台护眼配色主题", keywords: "主题 深色 暗黑 浅色 theme", badge: "外观", action: "toggle-theme" },
    { id: "cmd-bridge-token", title: "配置 3.52youzai.com 运营商 Token", subtitle: "接入运营商淘宝未入账与维权明细联查", keywords: "3.52 运营商 token 桥接", badge: "集成", action: "operator-bridge" },
    { id: "cmd-global-search", title: "全局搜索聊天记录", subtitle: "检索历史对话消息内容", keywords: "搜索 聊天 全局", badge: "检索", action: "global-search" },
    { id: "cmd-skill-center", title: "打开话术知识库中心", subtitle: "管理话术条目、匹配触发词与审核学习样本", keywords: "话术 知识库 审核", badge: "话术", action: "skill-center" },
    { id: "cmd-campaign-toggle", title: "切换大促巡检全局开关", subtitle: "开启或关闭后台大促自动巡检", keywords: "大促 巡检 开关", badge: "巡检", action: "toggle-campaign" },
    { id: "cmd-tab-user", title: "切换到：客户档案详情", subtitle: "查看会员等级、余额、积分与标签", keywords: "客户 用户 vip 资料", badge: "面板", action: "tool-tab", payload: "user" },
    { id: "cmd-tab-quick", title: "切换到：快捷回复面板", subtitle: "浏览常用官方快捷回复", keywords: "快捷 回复 faq", badge: "面板", action: "tool-tab", payload: "quick" },
    { id: "cmd-tab-skill", title: "切换到：话术库面板", subtitle: "查看当前会话命中话术与完整话术列表", keywords: "话术 匹配", badge: "面板", action: "tool-tab", payload: "skill" },
    { id: "cmd-tab-detail", title: "切换到：账户资金明细", subtitle: "查看余额积分变动流水", keywords: "明细 流水 提现", badge: "面板", action: "tool-tab", payload: "detail" },
    { id: "cmd-tab-history", title: "切换到：完整聊天记录", subtitle: "按时间分页查看全部历史记录", keywords: "记录 历史", badge: "面板", action: "tool-tab", payload: "history" }
  ];
}

function openCommandPalette(initialQuery = "") {
  if (!el.commandPaletteOverlay || !el.commandPaletteInput) return;
  closeSlashMenu();
  closeContextMenu();
  closeEmojiPopover();
  closeClientSettingsMenu();
  state.commandPalette = { open: true, query: String(initialQuery || ""), items: [], activeIndex: 0 };
  el.commandPaletteOverlay.classList.remove("is-hidden");
  el.commandPaletteInput.value = state.commandPalette.query;
  renderCommandPalette();
  requestAnimationFrame(() => {
    el.commandPaletteInput?.focus();
    el.commandPaletteInput?.select();
  });
}

function closeCommandPalette() {
  if (!el.commandPaletteOverlay) return;
  state.commandPalette = { open: false, query: "", items: [], activeIndex: 0 };
  el.commandPaletteOverlay.classList.add("is-hidden");
}

function renderCommandPalette() {
  if (!el.commandPaletteList) return;
  const query = state.commandPalette?.query || "";
  const items = window.YouChatWorkbenchUx?.searchCommandPalette?.({
    query,
    contacts: state.contacts,
    faqs: state.faqs,
    replySkills: state.replySkills,
    commands: getCommandPaletteCommands(),
    limit: 18
  }) || [];
  state.commandPalette.items = items;
  if (state.commandPalette.activeIndex >= items.length) {
    state.commandPalette.activeIndex = 0;
  }

  if (!items.length) {
    el.commandPaletteList.innerHTML = '<p class="command-palette-empty">未找到匹配的指令、客户或话术，请更换关键词。</p>';
    return;
  }

  let currentGroup = "";
  const activeIdx = state.commandPalette.activeIndex || 0;
  const html = [];
  items.forEach((item, idx) => {
    if (item.group && item.group !== currentGroup) {
      currentGroup = item.group;
      html.push(`<div class="command-palette-group">${escapeHtml(currentGroup)}</div>`);
    }
    html.push(`
      <button type="button" role="option" aria-selected="${idx === activeIdx ? "true" : "false"}" class="command-palette-item ${idx === activeIdx ? "is-active" : ""}" data-palette-index="${idx}">
        <span class="command-palette-badge">${escapeHtml(item.badge || "")}</span>
        <div class="command-palette-copy">
          <strong>${escapeHtml(item.title || "")}</strong>
          ${item.subtitle ? `<span>${escapeHtml(item.subtitle)}</span>` : ""}
        </div>
        ${item.shortcut ? `<kbd>${escapeHtml(item.shortcut)}</kbd>` : ""}
      </button>
    `);
  });
  el.commandPaletteList.innerHTML = html.join("");
  const activeEl = el.commandPaletteList.querySelector(".command-palette-item.is-active");
  activeEl?.scrollIntoView({ block: "nearest" });
}

function handleCommandPaletteInput() {
  state.commandPalette.query = el.commandPaletteInput?.value || "";
  state.commandPalette.activeIndex = 0;
  renderCommandPalette();
}

function handleCommandPaletteKeydown(event) {
  const items = state.commandPalette?.items || [];
  if (event.key === "ArrowDown" && items.length) {
    event.preventDefault();
    state.commandPalette.activeIndex = (state.commandPalette.activeIndex + 1) % items.length;
    renderCommandPalette();
    return;
  }
  if (event.key === "ArrowUp" && items.length) {
    event.preventDefault();
    state.commandPalette.activeIndex = (state.commandPalette.activeIndex - 1 + items.length) % items.length;
    renderCommandPalette();
    return;
  }
  if (event.key === "Enter" && items.length) {
    event.preventDefault();
    runCommandPaletteItem(items[state.commandPalette.activeIndex || 0]);
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    closeCommandPalette();
  }
}

function handleCommandPaletteClick(event) {
  const btn = event.target.closest("[data-palette-index]");
  if (!btn) return;
  const item = state.commandPalette?.items?.[Number(btn.dataset.paletteIndex || 0)];
  if (item) runCommandPaletteItem(item);
}

function runCommandPaletteItem(item) {
  if (!item) return;
  closeCommandPalette();
  if (item.action === "abnormal-orders") {
    openAbnormalOrdersView();
  } else if (item.action === "ai-suggest") {
    generateAiWithRelay();
  } else if (item.action === "toggle-tool-pane") {
    toggleToolPaneCollapsed();
  } else if (item.action === "toggle-theme") {
    toggleThemePreference();
  } else if (item.action === "operator-bridge") {
    showOperatorBridgeModal();
  } else if (item.action === "global-search") {
    showGlobalSearchModal();
  } else if (item.action === "skill-center") {
    document.querySelector('[data-client-menu="skill-training"]')?.click();
  } else if (item.action === "toggle-campaign") {
    document.querySelector('[data-client-menu="toggle-campaign-global"]')?.click();
  } else if (item.action === "tool-tab" && item.payload) {
    setToolTab(item.payload);
  } else if (item.action === "select-contact" && item.contactId) {
    selectContactById(item.contactId);
  } else if (item.action === "insert-reply" && item.content) {
    setReplyTextContent(escapeHtml(item.content).replace(/\r?\n/g, "<br>"));
    updateComposerStatus();
    el.replyText?.focus();
  }
}
