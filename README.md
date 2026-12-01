# 悠聊二开客服工作台（YouChat Dev Web）

不改动上游悠聊服务端与原版安装包，基于 **100% 真实服务端接口与 SignalR 协议** 构建的 **Web + Electron 桌面端 + 淘宝联盟多号查单联动** 客服工作台与生产守护套件。

> 核心定位：面向高并发电商售后与淘客客服场景，补齐多设备在线协同、高可用图片直传与容灾、AI 副驾与话术自学习、全平台订单识别、淘宝联盟多号保活查单、以及 MySQL 数据库防护等生产级能力。

---

## 核心功能矩阵

| 模块 | 关键能力说明 |
| :--- | :--- |
| **多端客服工作台** | Web 端与 Electron 桌面端同源界面；接入本地 SignalR 桥实现真实未读清红点（`ConsumeMessage` 回查 `unRead=0`）；多设备租约协同、焦点消息导航与水位线、快捷工具栏（表情 / 指令 / 截图 / 图片 / 红包 / 星标话术 / 转 AI）、聊天图片内嵌预览与快捷键切换（`Enter` / `Ctrl+Enter`）。 |
| **高可用图片上传链路** | 七牛通道优先浏览器端 HTTPS 直传 `up-z0.qiniup.com`（实时百分比进度 + 20s 总超时 + 12s 停滞看门狗），智能压缩大图至 `320KB`；上传完成后经 `/local/oss-verify` SSRF 校验并确认 CDN 可读，转为微信兼容 HTTP URL 后再调用 `/ChatContent/SendMsg`。异常自动降级至服务端 `/local/oss-upload` 代理：固定 `TLSv1.2`（规避抗量子大握手分片阻塞）、4s 连接快切、跨 `/24` 网段 IP 容灾、614 与超时落盘恢复，以及 451 欠费快速识别。 |
| **AI 副驾与话术自学习** | 支持 OpenAI 兼容中转、DeepSeek 官方（`deepseek-v4-flash`）与 CodeBuddy（`X-Api-Key`），按环境变量或 `config/ai-providers.json` 服务端注入密钥；结合聊天上下文与快捷回复生成 1–3 条候选，支持“换一换”、文字微调优化（保留草稿图片）、`data/reply-skills.json` 自动学习与 `manualOverrides` 覆盖优先，并提供整理话术批量导入工具。 |
| **全平台订单识别与淘宝联盟联动** | 自动识别淘宝/天猫、京东、拼多多、唯品会、美团、饿了么、抖音、快手单号与号段冲突隔离；配套独立 Electron 桌面助手 `alimama-helper`（多账号独立 `persist:alimama-<id>` Session + Windows DPAPI 加密 + 滑块人工介入）及独立监测页 `/alimama-helper.html`。 |
| **Docker 端保活与自动查单闭环** | 桌面助手通过 SSE（`/local/alimama/bridge/worker-stream`）与 HTTP API 自动同步加密后的会话 Cookie/UA 到服务端；Docker 端内置每 9 分钟错峰保活与 `Set-Cookie` 续期、独立外网查单 API 端口（默认 `:5179`）支持 IPv4/IPv6 双栈容灾与 `bridgeKey` 鉴权；支持 5 分钟未绑定订单自动查单并按 `text` / `image` / `both` 三模式回复，内置 `[随机表情]`、`[随机字符|N]` 宏模板与纯 Node `@napi-rs/canvas` 2x 核验图渲染。 |
| **服务端安全与数据库自愈守护** | 通过 `/local/client-options/save` 保护 `/System/SetOptions` 保存链路，强制保持 `databaseType=0`（MySQL）并锁定关闭自动关会话；后台定时巡检数据库模式并支持自动修复；支持 Basic Auth 反向代理与 `X-YouChat-Authorization` 透传、脱敏抓包日志轮转（`logs/api-capture.ndjson`）。 |

---

## 系统架构图

```mermaid
flowchart LR
  User["客服浏览器 / Electron 桌面端"] -->|"HTTP / SSE / X-YouChat-Authorization"| Web["Node 工作台服务 (:5177)"]
  User -->|"HTTPS 直传（实时进度）"| Qiniu["七牛云对象存储 (up-z0/upload-z0)"]
  Web -->|"/local/oss-verify (SSRF 校验与预热)"| Qiniu
  Web -->|"/local/oss-upload (TLSv1.2 + 跨网段容灾)"| Qiniu
  Web -->|"/api/* & SignalR 桥"| Backend["上游悠聊服务 (:18080)"]
  Web -->|"/ai/chat/completions"| AI["AI 渠道 (OpenAI / DeepSeek / CodeBuddy)"]
  Helper["Win 淘宝联盟助手 (alimama-helper)"] -->|"SSE Cookie 同步 / 本地 18765"| Web
  Web -->|"Docker 错峰保活 & 查单"| Alimama["淘宝联盟 (pub.alimama.com)"]
  External["外部系统 / 助手"] -->|"IPv4 / IPv6 双栈 + bridgeKey"| ExtApi["独立外网查单 API (:5179)"]
  ExtApi --> Web
```

---

## 快速开始

### 环境准备

- **Node.js**：`22.x` 或更高版本（Docker 构建与 CI 均基于 Node 22）
- **可选依赖**：
  - Docker / Docker Compose（用于容器化部署）
  - Python 3（用于飞牛 NAS 自动化部署与话术批量导入脚本）
  - Windows 环境运行 `desktop` / `alimama-helper` 需安装 Electron 依赖

### 1. 安装依赖与启动 Web 工作台

```powershell
git clone https://github.com/525815266/youliaoWeb.git
cd youchat-dev-web
npm ci
npm run dev
```

默认访问地址：`http://localhost:5177`。也可通过环境变量指定端口与后端地址，或直接运行脚本：

```powershell
$env:PORT = "5177"
$env:YOUCHAT_API_BASE = "http://<服务器IP>:18080/api"
npm run dev
# 或使用快捷脚本
.\start-dev-web.ps1
```

> 兼容提示：为防止早期本地或公共测试配置残留，前端检测到旧地址 `https://im.52youzai.com/api` 或 `http://localhost:8080/api` 时会自动迁移为当前配置的默认服务地址。

### 2. 启动 Electron 客服桌面端

```powershell
npm run desktop
```

支持截图工具、系统托盘驻留与桌面通知，与 Web 端共用同一套业务源码与后端能力。

### 3. 启动淘宝联盟多号查单桌面助手

```powershell
npm run alimama:helper
# 或
.\start-alimama-helper.ps1
```

同时，启动主工作台（本地或 Docker）后可直接访问独立控制台与快查页面：`http://<服务器IP>:5177/alimama-helper.html`。

---

## Docker 部署与 GHCR 镜像发布

### 方式一：本地源码 Docker Compose 部署

项目内置 [compose.yaml](compose.yaml)，同时暴露工作台端口（默认 `5177`）与独立外网查单 API 端口（默认 `5179`），默认启用 `net_mtu1400` 桥接网络及 `host.docker.internal` 宿主机路由：

```bash
cp .env.example .env
# 按需编辑 .env 中的 YOUCHAT_API_BASE / YOUCHAT_BROWSER_API_BASE / ALIMAMA_API_PORT
docker compose -p youchat-dev-web -f compose.yaml up -d --build
curl http://127.0.0.1:5177/health
```

### 方式二：从 GitHub Container Registry（GHCR）拉取镜像运行

推送到 `main` / `master` 分支或 `v*.*.*` 标签会触发 [.github/workflows/docker-publish.yml](.github/workflows/docker-publish.yml)，在完成全量测试后自动构建并发布到：

```text
ghcr.io/<github-owner>/<repo>:latest
```

**公开镜像安全机制**：镜像中仅打包应用代码与静态资源，绝不包含 `config/ai-providers.json`、`config/alimama-bridge.json`、`data/*.json` 或 `logs/`，所有敏感密钥与运行期数据全部通过宿主机目录挂载注入：

```bash
mkdir -p ./youchat-dev-web/{config,data,logs}
cp config/ai-providers.example.json ./youchat-dev-web/config/ai-providers.json
cp data/reply-skills.example.json ./youchat-dev-web/data/reply-skills.json
```

使用 [compose.registry.yaml](compose.registry.yaml) 并配置 `.env`：

```env
WEB_PORT=5177
ALIMAMA_API_PORT=5179
YOUCHAT_WEB_IMAGE=ghcr.io/<github-owner>/<repo>:latest
YOUCHAT_API_BASE=http://host.docker.internal:18080/api
YOUCHAT_BROWSER_API_BASE=http://<服务器IP>:18080/api
```

```bash
docker compose -p youchat-dev-web -f compose.registry.yaml pull
docker compose -p youchat-dev-web -f compose.registry.yaml up -d
```

若使用私有仓库，需先执行 `docker login ghcr.io`。

### 方式三：飞牛（fnOS）单套 / 多套一键部署

部署目标在 [deploy/fnos-web-targets.json](deploy/fnos-web-targets.json) 中统一声明（默认包含 `5177/5179` 主节点与 `5178/5180` 备/金丝雀节点）：

```powershell
$env:FNOS_HOST = "<飞牛NAS_IP>"
$env:FNOS_USER = "<SSH用户名>"
$env:FNOS_PASSWORD = "<SSH密码>"
$env:FNOS_SUDO_PASSWORD = "<sudo密码>"

# 仅部署主套
python .\scripts\deploy-fnos-web.py
# 批量部署全部目标实例
python .\scripts\deploy-fnos-web-all.py
```

### 反向代理与 HTTP Basic Auth 说明

当外网入口前置带 HTTP Basic Auth 的 HTTPS 反向代理时：
- 前端自动通过自定义请求头 `X-YouChat-Authorization` 传递悠聊登录凭证；
- 建议反代在转发至本工作台（`:5177`）时清除入口的 `Authorization` 并保留 `X-YouChat-Authorization`；
- Node 代理（`server.js`）会在转发给上游悠聊接口（`:18080`）前自动提取并还原为标准 `Authorization`，确保入口密码不会泄露给后端，同时直连内网客户端仍可正常使用原 `Authorization`。

---

## 环境变量与配置文件说明

### 环境变量（参考 [.env.example](.env.example)）

| 变量名 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `PORT` / `WEB_PORT` | `5177` | Web 工作台服务监听端口 |
| `ALIMAMA_API_PORT` | `5179` | 独立对外暴露的淘宝联盟 AI 查单 API 端口（含严格接口白名单） |
| `ALIMAMA_PUBLIC_BASE_URL` | `""` | 外网 IPv4 查单入口地址（用于状态面板展示与 Win 助手推荐配置） |
| `ALIMAMA_PUBLIC_IPV6_URL` | `""` | 外网 IPv6 查单备用入口地址（双栈容灾） |
| `YOUCHAT_API_BASE` | `http://host.docker.internal:18080/api` | 服务端容器访问上游悠聊后端的 API 地址 |
| `YOUCHAT_BROWSER_API_BASE` | `http://<服务器IP>:18080/api` | 下发给前端展示/对齐的上游后端地址 |
| `YOUCHAT_AI_BASE` / `YOUCHAT_AI_MODEL` | `""` | 可选全局 AI 地址与模型覆盖（留空则使用 `config/ai-providers.json` 与浏览器设置） |
| `YOUCHAT_MYSQL_CONNECTION_STRING` | `""` | 可选 MySQL 修复辅助连接串覆盖 |
| `YOUCHAT_DATABASE_GUARD_ENABLED` | `1` | 是否启用后台 MySQL 模式守护（`0` 为关闭） |
| `YOUCHAT_DATABASE_GUARD_INTERVAL_MS` | `300000` | 数据库巡检间隔（毫秒，默认 5 分钟） |
| `YOUCHAT_DATABASE_GUARD_MIN_HISTORY_COUNT` | `1000` | 历史消息告警阈值（仅告警，不单独触发重启） |
| `YOUCHAT_DATABASE_GUARD_FAILURE_THRESHOLD` | `2` | 连续异常几次才执行自动修复（默认 2 次） |
| `YOUCHAT_DATABASE_GUARD_CONFIRM_DELAY_MS` | `3000` | 触发修复前的二次确认延迟（毫秒） |
| `FNOS_YOUCHAT_SERVICE_DIR` / `YOUCHAT_SERVICE_DIR` | `/youchat-service` | 挂载上游悠聊服务端目录（用于离线下校对与修复 `YouChatConfig.json`） |
| `YOUCHAT_CONFIG_REPAIR_WAIT_MS` | `45000` | 触发配置修复后的最大等待时间（毫秒） |
| `PROMPTWORKS_API_BASE` / `PROMPTWORKS_TIMEOUT_MS` | `http://host.docker.internal:5188/api/v1` / `60000` | PromptWorks 联动接口地址与超时设置 |

### 持久化配置与运行数据目录（全部已纳入 `.gitignore`）

| 文件路径 | 用途说明 |
| :--- | :--- |
| `config/ai-providers.json` | 服务端托管的 AI 渠道与 API Key（浏览器未传密钥时由 `server.js` 安全注入） |
| `config/alimama-bridge.json` | 淘宝联盟联动设置、外网查单地址列表与 `bridgeKey` 鉴权密钥 |
| `data/reply-skills.json` | 客服 skill 话术库、图文步骤及 `manualOverrides` 自动学习沉淀 |
| `data/taobao-bind-guard.json` | 5 分钟未绑定查单守护开关、冷却期、`replyMode` 与自定义回复模板 |
| `data/focus-watermarks.json` | 焦点未读消息持久化水位线，防止切换或清红点后遗漏跟进 |
| `logs/api-capture.ndjson` | 代理接口脱敏抓包日志（自动按大小滚动轮转） |

---

## AI 自动查单回复模式与模板宏

在工作台「淘宝联盟多账号状态与查单联动」设置弹窗与独立页 `/alimama-helper.html` 中，可随时切换大促自动查单回复策略：

| 模式 / 变量 | 说明 |
| :--- | :--- |
| `replyMode = "text"`（默认） | 仅发送纯文字核查诊断消息，稳定快速，适合高并发大促高峰期 |
| `replyMode = "image"` | 渲染 2x PNG/JPEG AI 核验卡片并经 OSS 容灾上传后发送给客户（发送失败自动降级纯文字） |
| `replyMode = "both"` | 同时发送文字说明与 AI 核验卡片图片 |
| `{orderId}` | 替换为当前核查的真实订单编号 |
| `{reason}` | 替换为淘宝联盟实时诊断的未绑定 / 异常原因结论 |
| `[随机表情]` | 服务端在发送前自动展开为随机微信兼容表情 |
| `[随机字符\|N]` | 服务端在发送前自动展开为指定长度 `N`（默认或上限内）的随机数字字母串，降低高频重复消息拦截风险 |

模板示例：

```text
[随机表情]亲，刚为您通过淘宝 AI 核查到订单 {orderId}
未绑定原因：{reason}
-----[随机字符|5]-----
如仍有疑问，请回复：人工 ~
```

---

## 常用命令与测试

| 命令 | 用途 |
| :--- | :--- |
| `npm run dev` | 启动 Web 工作台与本地代理服务 |
| `npm run desktop` | 启动 Electron 客服桌面端 |
| `npm run alimama:helper` | 启动淘宝联盟多号登录与保活助手（Windows） |
| `npm run check` | 对全部前后端、桌面端与脚本 JS 执行 `node --check` 语法检查 |
| `npm run test:operations` | 运行代理鉴权、SignalR 约束、OSS 容灾、浏览器直传与 `/local/oss-verify` 等核心测试 |
| `npm run test:contacts` | 运行会话列表分页快照、多账号隔离与刷新一致性测试 |
| `npm run test:refactor` | 运行协同租约、知识库匹配、AI 副驾、订单状态机与硬编码密钥扫描测试 |
| `npm run test:alimama` | 运行淘宝联盟协议解析、多号桥接、节点核验图渲染与三模式宏模板测试 |
| `npm run skills:import:curated` | 从整理好的 JSON 批量导入客服话术至 `reply-skills` 接口 |
| `npm run fnos:health` | 检查远程服务数据库模式（MySQL vs SQLite）、历史与联系人数量口径 |
| `npm run fnos:restore:mysql` | 当后端异常回落到 SQLite 时，按官方接口顺序恢复为 MySQL 模式 |
| `npm run fnos:repair:sidecars` | 修复/重启云盘挂载侧车容器（`control` / `backup`） |
| `npm run patch:export` | 导出当前二开成果为补丁包（详见 [PATCH_GUIDE.md](PATCH_GUIDE.md)） |
| `npm run client:audit` | 上游官方客户端升级后的差异审计 |

---

## 项目目录结构

```text
youchat-dev-web/
├── server.js                      # HTTP/SSE 网关、/api 透传代理、SignalR 桥、OSS 代理与校验、数据库守护、外网 API 监听
├── lib/                           # Node 核心业务模块
│   ├── oss-uploader.js            # 七牛/COS 容灾上传、TLSv1.2 固定、/24 网段轮询、614/超时恢复与 CDN 预热
│   ├── alimama-bridge.js          # 淘宝联盟多号桥接、SSE Worker 下发、Docker Cookie 同步与错峰保活
│   ├── alimama-protocol.js        # 订单号提取、HAR/接口解析、子订单归纳与诊断话术生成
│   ├── taobao-bind-guard.js       # 全平台号段采样、5分钟丢单守卫、三模式回复与宏展开调度
│   ├── cert-card-node-renderer.js # 基于 @napi-rs/canvas 的纯 Node 2x 查单核验图渲染器
│   ├── session-hub.js             # 多设备会话协同租约与全局 SSE 广播
│   ├── knowledge-matcher.js       # 话术知识库匹配与清理
│   ├── campaign-manager.js        # 大促巡检任务与状态管理
│   ├── operator-bridge.js         # 客服运营数据与状态扫描桥接
│   └── focus-watermarks.js        # 焦点消息水位线持久化存储
├── public/                        # Web 前端静态资源与界面模块
│   ├── index.html / styles.css    # 工作台主页面与响应式样式
│   ├── app.js                     # 工作台核心交互、浏览器直传七牛（带进度）及多端联动 UI
│   ├── alimama-helper.html        # 淘宝联盟多账号快查与独立控制台页面
│   └── js/                        # 前端模块化引擎（AI 副驾、订单匹配、焦点导航、话术引擎、桌面桥接等）
├── desktop/                       # Electron 客服桌面端主进程、预加载与截图模块
├── alimama-helper/                # Windows 淘宝联盟多号登录与 DPAPI 加密助手
├── deploy/                        # 多实例部署目标配置（fnos-web-targets.json）
├── scripts/                       # 部署、运维、日志审计、话术导入与侧车守护脚本
├── tests/                         # 四大模块自动化测试套件（node:test）
└── docs/                          # 阶段性专项审计与设计归档文档
```

---

## 核心接口概览与常见问题排查

### 本服务新增扩展接口（`/local/*` 与 `/ai/*`）

- `GET /health`、`GET /local/fnos/health`：工作台与上游数据库健康探针
- `POST /local/oss-upload`、`POST /local/oss-verify`：图片代理容灾上传与 SSRF/CDN 外网可达性校验
- `POST /local/signalr/online`、`POST /local/signalr/offline`、`POST /local/signalr/consume`：SignalR 在线维护与真实未读清红点
- `GET/POST /local/reply-skills`、`POST /local/reply-skills/learn`、`POST /local/reply-skills/cleanup`：话术库管理与自学习
- `GET/POST /local/alimama/*`：淘宝联盟账号状态、查单/诊断/核验图、SSE Worker 通道与守卫设置
- `POST /local/client-options/save`：安全的 `/System/SetOptions` 保存代理（防切回 SQLite）
- `POST /ai/chat/completions`、`GET /ai/models`、`GET /ai/providers`：AI 中转与多渠道配置
- 独立外网端口（默认 `:5179`）：仅开放查单相关白名单只读/查询接口，屏蔽设置写入接口

### 常见问题速查

| 现象 | 排查与处理方式 |
| :--- | :--- |
| **历史记录或联系人数量突然大幅减少** | 通常是上游 `youchat-service` 回落到了 SQLite（`databaseType=2`）。先执行 `npm run fnos:health` 查看模式；异常时执行 `npm run fnos:restore:mysql` 一键切回 MySQL。切勿直接修改前端计数逻辑。 |
| **网页已点击会话，官方客户端仍显示未读红点** | 检查 `/local/signalr/consume` 日志是否成功并返回 `resolvedApiBase`。在容器环境下需保证 `YOUCHAT_API_BASE` 指向 `http://host.docker.internal:<端口>/api`（而非容器回连宿主机公网/局域网 IP 导致 502）。 |
| **图片发送停在进度或提示外网地址不可读取** | 浏览器会优先 HTTPS 直传七牛，完成后经 `/local/oss-verify` 预热确认 `http://qiniu.yunsert.com/...` 可读才提交；若提示存储欠费（HTTP 451）需联系悠聊服务商充值恢复存储服务。 |
| **备份或控制侧车容器无法启动** | 若宿主机云盘挂载源短暂失效，恢复挂载授权后执行 `npm run fnos:repair:sidecars` 按 `.env` 校验可写性并重启侧车。 |

更多设计背景与升级迁移说明，可进一步查阅：
- [DESIGN.md](DESIGN.md)
- [PRODUCT.md](PRODUCT.md)
- [PATCH_GUIDE.md](PATCH_GUIDE.md)
- [docs/operations-audit-2026-10-22.md](docs/operations-audit-2026-10-22.md)
