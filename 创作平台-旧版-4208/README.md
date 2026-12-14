# 创作平台 · 线上方案独立项目

从 `../creator-platform-study` 的当前工作副本复制，拆分日期：2026-11-05。原项目保留完整 Demo、整合方案和方案说明，本项目独立维护线上方案。

## 启动

火龙空间的顶部「创作AI」和右侧面板共用[工作台](http://127.0.0.1:4208/homepage?space=kairos&tool=assistant)。浏览器在 4208 单独保存对话、专辑草稿和生成的样片。左下角「平台服务」可进入原有的世界书、审核待办和平台问答。

安装 Node.js 22.13 或更新版本后，双击 `启动创作平台.command`。无需安装 npm 依赖。输入 4 并按提示输入 Token，可同时使用客服助手和 HY4 世界书共创。直接回车只启动默认的 Knot。世界书保存在当前浏览器，按创作空间分别存储。榜单使用示例数据。

- 平台公开首页：http://127.0.0.1:4208/
- 火龙空间：http://127.0.0.1:4208/homepage?space=kairos
- 原项目仍使用 4197 端口。

命令行入口按是否交互区分：

| 命令 | 行为 |
| --- | --- |
| `npm start` | 直接起服务，默认 Knot，零交互，适合脚本与自动化 |
| `npm run dev:knot` / `dev:dify` | 显式指定 provider，不询问 |
| `npm run dev:agent`（= `dev:hy`） | 弹出三选一菜单，选 HY 时再交互输入 Token |

端口占用时加 `CREATOR_AGENT_PORT=4219`。`python3 scripts/start-local-agent.py --print-provider` 只解析并打印最终会启动哪个 provider，不启动服务、不索取密钥。

默认保留登录前公开首页、品类介绍及申请入口；不会自动进入品类空间。方案选择页、整合方案及切换方案按钮已移除；旧方案地址回到公开首页。

## 保留范围

各品类创作空间、发布表单、内容管理、数据与收益页面、最新火龙首页、挑战赛及公告、创作助手与人工客服入口。

这是独立的本地交互原型，未连接真实发布、审核或结算后台。本项目不绑定原托管站，未进行线上部署。

## 创作 AI 工作台

工作台使用 3000 版的 React 组件，在 4208 本地提供独立的页面和静态资产。作品选择器同时显示火龙空间的专辑、工作台内创建的专辑和示例库。查看火龙作品时沿用原有总播放量和首集完播率，缺少的分集与互动指标按演示规则模拟。预审、授权、成片和发布均为本地演示。

- 启动已构建的版本只需执行 `npm start`。修改 `workspace/` 或共享组件后，执行 `npm run build:workspace` 重新生成 `public/agent-workspace/`。构建使用同级 `创作平台-Agent版-3000` 的源代码和依赖，也可通过 `CREATOR_AGENT_SOURCE` 指向兼容的源码目录。
- 4208 的 `/api/agent/profiles` 和 `/api/agent/converse` 默认复用 3000 的本机 AI 服务。请求只携带本次工作需要的内容，可能包括选中的作品、最近对话和所附材料。两个端口各自保存浏览器数据，工作台不会导入 3000 中的历史对话。
- 独立使用时，在 [4208 的 HY4 设置页](http://127.0.0.1:4208/api/agent/setup) 连接模型。连接仅在本次服务进程中有效，优先于共享连接。两端均未连接时仍可查看本地选题、示例作品和模拟报表，在线生成等能力需要可用的服务。

## 原平台助手与数据

默认连接已有 Knot 智能体，仍按 Knot 自身登录要求使用。Knot 的 Agent ID 内置在 `scripts/local-agent-server.mjs` 中（本项目有意如此，双击即用，不额外依赖配置文件），`KNOT_AGENT_ID` / `KNOT_WEB_KEY` 或 `.sites-runtime/knot-config.json` 均可覆盖。

三个 provider 都可用：Knot、Dify、HY3 / HY4。Dify 的 Key 存在 `.sites-runtime/dify-config.json`（该目录已被 `.gitignore` 忽略，文件权限 600），工作流 DSL 在 `dify/`，详见 `Dify接入说明.md`。HY 的 Token 每次启动交互输入，不落盘。切换 provider 不会绕过限流：三者共用 `lib/agent-quota.mjs` 的同一张表与同一条原子 SQL。

本地请求计数保存在 `.sites-runtime/local-agent.sqlite`。切换 4208 服务目录时保留了原有请求计数，未迁移旧目录的服务密钥。

所有静态素材已复制至 `public/assets/`，不依赖原项目软链接。服务端代码在 `scripts/` 和 `lib/`；页面代码在 `public/`。

## 验证

执行 `npm test`。后续修改请在此目录操作；原 Demo 目录保持独立。
