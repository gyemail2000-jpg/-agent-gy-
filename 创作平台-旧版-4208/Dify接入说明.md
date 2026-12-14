# 本机 Dify 接入

与 HY、Knot 并列的第三个 Agent provider，可自由切换。Dify 应用为「腾讯视频创作平台服务agent」（`advanced-chat` 编排，作者 yummywang），接口 `http://api.dify.woa.com/v1`。

## 启动与切换

双击「启动创作平台.command」会先列出三个 Agent 服务，输入序号回车即可选择；直接回车沿用默认。默认是 Knot，与 `npm start` 的默认一致，所以 Dify 不会悄悄顶替原有入口。本项目的 Knot Agent ID 内置在 `scripts/local-agent-server.mjs` 中，因此 Knot 恒为「已配置」。

```
请选择 Agent 服务：
  1. Knot（官方 SDK 对话窗口，已配置，默认）
  2. Dify（创作平台服务 agent，已配置）
  3. HY3 / HY4（TokenLink 模型对话，启动时询问）
```

命令行也可跳过询问直接指定：

```sh
npm run dev:dify    # Dify
npm run dev:knot    # Knot
npm start           # 直接起服务，默认 Knot，零交互
npm run dev:agent   # 弹出上面的选择菜单
```

`CREATOR_AGENT_PROVIDER` 一旦显式给出就不再询问，因此 npm 脚本与自动化调用保持非交互。标准输入不是终端时（管道、后台启动）同样不询问，直接取默认 Knot。`scripts/start-local-agent.py --print-provider` 只解析并打印最终 provider，不启动服务、不索取密钥，可用于核对实际会启动哪一个。

默认 4208 端口（原 study 项目为 4197），端口占用时加 `CREATOR_AGENT_PORT=4219`。Key 已写入 `.sites-runtime/dify-config.json`（该目录 `.gitignore` 已忽略，文件权限 600），因此启动不需要输入。也可用 `DIFY_API_KEY` 和 `DIFY_API_BASE` 环境变量覆盖；两者都没有时会在终端交互询问，不落盘。

Dify 模式下 `/api/knot` 返回 `enabled:false` 且清空标识，不会把 Knot 的 Agent ID 暴露给页面；Knot 模式下 `/api/agent` 仍返回 409。三套配置互不读取。

## 与 Knot 模式的差别

Dify 走纯 HTTP JSON，复用创作平台原有的对话气泡、悬浮、嵌入、拖拽、收起、新对话、取消、重试交互，不引入第三方 SDK，也不需要 iframe 样式隔离。Knot 模式的 SDK 定制与人工客服入口不适用于 Dify 模式。

对话历史保存在 Dify 服务端。浏览器每轮只发送一条 `query` 和一个随机 `sessionId`，`conversation_id` 由本机服务按 sessionId 保管（上限 50 个会话），页面无法指定或接管别的会话。点击「新对话」换新 sessionId。会话在 Dify 侧失效时自动重开一轮，不让本轮直接失败。

模型固定在 Dify 工作流内部，因此界面隐藏 HY3 / HY4 选择器，思考中与回复脚注显示「创作助手」而非模型名。

请求使用 `response_mode: streaming`，由本机服务聚合成一次完整回复后返回，避免长流程被代理超时掐断；页面仍是非流式渲染。`message_replace` 事件会覆盖已累计内容。

系统提示词归 Dify 应用自己管。勾选「携带当前页面栏目」时，页面标题与栏目作为带标注的背景拼在 query 末尾，不写入 `inputs`、不冒充指令，也不读取表单内容。

限流与 HY 模式共用 `lib/agent-quota.mjs` 的同一张 `agent_requests` 表和同一条原子 SQL：每小时 20 次、每天 100 次、两次调用至少间隔 3 秒。切换 provider 不能绕过额度。上游错误只回传映射后的提示，不透出 Key 和原始响应体。

## 工作流 DSL

`dify/creator-service-agent.dsl.yml` 是「创作号客服」那套编排的复现，app 名称与描述已改为「腾讯视频创作平台服务agent」，便于覆盖现有应用的编排而不换 API Key。

应用的 Service API Key（`/v1`）**改不了编排**：`POST /v1/workflows/publish`、`/v1/workflows/draft`、`/v1/apps/current/workflows/draft` 均返回 404，`/v1/datasets` 返回 401；`/console/api` 需要登录态会话，app key 返回 401。编排的读写要走下面的 `dify` CLI，或由人在控制台操作。

**导入方式决定 Key 是否变化**：导入到已有应用（控制台编排页覆盖草稿，或 CLI `dify app import`）则应用与 Key 不变；从应用列表「导入 DSL」或 `dify app create` 会新建应用并分配**新的 API Key**，此时需同步更新 `.sites-runtime/dify-config.json`。两种方式导入后都仍需发布。

该 DSL 为原样复现，已记录的几个设计问题**均未修改**。另有两处缺陷继承自原始 DSL，由 `dify dsl validate` 查出：节点 `1784279033946`（用户问题不明确）与 `1784281877381`（非FAQ问题分流）缺少 `memory` 字段，报 `node.llm.memory_missing`——「发布可能成功，但运行时或前端可能失败」，且该项标记为不可自动修复。

## dify CLI

Venus 的 Dify 提供独立 CLI，PyPI 包名 `venus-dify-cli`，与 Dify Skill 是两套东西，可纯终端使用。

本机已安装 0.3.2：虚拟环境在 `~/.local/venus-dify`，可执行文件软链到 `~/.local/bin/dify`（与 ffmpeg、dreamina-canvas 同一约定），`dify version` 正常。

```sh
pip install venus-dify-cli --index-url https://mirrors.tencent.com/pypi/simple/
dify auth login     # 需 Venus 代理 Token，从 openapi 个人账号页申请，配 VENUS_TOKEN
dify doctor         # 环境自检
```

鉴权用的是**个人 Venus 代理 Token，不是应用的 Service API Key**，两者不能互换。Token 只存本地并通过请求头发送。服务地址默认 `https://dify-ai.woa.com`，可用 `DIFY_SERVER_URL` 切换，多环境保存为不同 profile。

已实测的命令树（`dify --commands-json`）：

| 命令组 | 关键子命令 |
| --- | --- |
| `app` | `list` `get` `create` `import` `export` `publish` `delete` |
| `graph` | `get` `sync`、`node` 的 `list/get/create/update/delete/describe`、`edge` 的 `list/get/link/unlink`、`var` 的 `list/get/set/unset` |
| `run` | `start` `stop` `list` `get` |
| `dsl` | `validate` `diff` `normalize` `parse` `render`（纯本地，不访问网络） |
| `model` | `list` `default` `params`、`provider` 的 `list/get` |
| `dataset` | `list` `get` |
| `tool` / `catalog` | `tool list`、`catalog workspace/features/capability/agent-strategies` |
| `auth` | `login` `logout` `whoami` `current` `list` `use` |

全局开关 `--dry-run`（只显示将执行的操作）、`--yes`（跳过确认）、`--output json|yaml|text`、`--profile`、`--server`。

未登录时所有联网命令统一返回 `{"error":{"code":"general_error","message":"No profile configured..."}}` 并以退出码 1 结束，不会半途写坏远端；`dsl` 组不需要登录，已用它校验本仓库的 DSL。

这组能力能直接消掉本次踩过的坑：`model list` 可在导入前查到本工作区真实模型名（本次因 `deepseek-v3.1-terminus` 不存在返工一轮）；`graph node update` 能 merge-patch 单个节点，改模型不必整份重导；`app import` + `app publish` 可保 Key 更新编排；`dataset list/get` 可从命令行查知识库状态。

CLI 依赖 `httpreport-sdk`，属上报组件，敏感操作前建议先用 `--dry-run` 确认。

## 本项目（creator-platform-online）验证状态

2026-11-05 拆分后在本项目 4208/4219 端口复测：

- `npm test` 25/25 通过。
- 三选一菜单在伪终端实测：直接回车取 Knot、选 2 取 Dify、选 3 取 HY；管道启动与 `CREATOR_AGENT_PROVIDER` 显式指定均不询问，默认与 `npm start` 一致为 Knot。
- Dify 模式端到端通过：`/api/agent` 返回 `provider:"dify"`，同一 sessionId 连续两轮分别得到转人工第 1、第 2 段话术（会话延续成立），`/api/knot` 返回空标识（内置的 Knot Agent ID 不会在 Dify 模式下暴露给页面）。
- 路由改造生效：`/schemes/`、`/integrated/` 均 302 回 `/`。

以下章节的验证记录产生于 study 项目，涉及 Dify 服务端的部分（应用、模型、知识库、工作流缺陷）同样适用于本项目，因为两者连的是同一个 Dify 应用。

## 验证状态

2026-11-05：

- `node --test tests/*.test.mjs` 全量 25 项通过，含新增 `tests/dify-agent.test.mjs` 10 项（SSE 聚合、`message_replace` 覆盖、会话延续与跨会话隔离、失效会话重开、配额拦截、跨源与匿名拦截、上游错误不泄漏 Key）与 `tests/local-agent.test.mjs` 新增 2 项（provider 路由与配置校验）。
- `dify/creator-service-agent.dsl.yml` 已校验：15 节点 / 17 边与来源一致，节点 id 无重复、边两端均存在、所有变量引用指向存在的节点，`start.variables` 为空（对应接入层传 `inputs:{}`），answer 节点输出 `{{#conversation.final_answer#}}`，两个内网插件依赖保留；两段 `agentx-code` 的 Python 已实际执行验证（转人工计数 0/1/2/5 与置信度在 `[]`、有值、空串、非法 JSON 四种输入下行为正确）。
- 该 DSL 已由用户导入目标应用并发布。导入后 5 个引用模型的节点报 `Model deepseek-v3.1-terminus not exist.`，手工改为 v4pro 并重新发布后恢复。**模型名是工作区相关的，跨工作区搬 DSL 必须改模型。** `dify/retarget-models.py` 可一次替换全部 5 处并自校验。
- **真实对话已跑通**：`/v1/parameters` 200，`/chat-messages` 返回 200 与真实回复。首轮 28.9 秒（冷启动），后续 6.8–25.4 秒，均在接入层 120 秒超时内。
- **本机接入层端到端通过**：用 `escalate_count` 作可观测探针，在 4213 端口实测——同一 sessionId 连续两轮分别得到第 1、第 2 段话术（证明 conversation_id 正确延续），换新 sessionId 回到第 1 段（证明会话隔离）。
- 启动选择器已在伪终端实测：直接回车取默认 Knot、输入 2 选 Dify、输入 3 选 HY、无效序号提示后重试；管道启动与 `CREATOR_AGENT_PROVIDER` 显式指定均不询问；非法 provider 退出码 1。
- 本机实测：模拟双击并选择 Dify 后服务正常启动，终端显示「Agent：Dify」，`/api/agent` 返回 `provider:"dify"`，`/api/knot` 已清空标识，跨源 POST 403，静态页面 200。
- **真实上游尚未跑通**：Dify 返回 `{"code":"invalid_param","message":"Workflow not published"}`，`/v1/parameters` 返回 `app_unavailable`，`/v1/info` 正常。本机链路已把该状态映射为「AI 应用当前不可用，请确认 Dify 工作流已发布」。
- 仍**未验证**：勾选「携带当前页面栏目」后页面背景对回答的实际影响、浏览器端完整交互（悬浮/嵌入/取消/重试/新对话）在 Dify 模式下的表现、并发多会话、Dify 侧会话失效时自动重开的真实触发。

## 实测发现的应用侧问题

真实对话暴露出的问题，与导入前读 DSL 的推断有出入，以实测为准：

1. **知识库文档索引大量失败，这是唯一的主干阻塞点。** 「创作平台知识库」（`e8e44439-e3df-448d-a1d8-2c1bb6dcc998`）控制台显示「19 文档索引失败」，列表 10 个文档中 9 个状态为「错误」、召回次数 0，仅 `02-封面标题规范.md` 可用。索引失败即无向量，检索自然召不回。
2. **FAQ 主干本身是好的，已用唯一可用文档证实。** 提问「封面标题有什么规范」命中该文档、score 0.977，回答直接采用知识库口径；提问「封面图尺寸要求」命中 2 个片段（0.54 / 0.24）并触发「多场景先反问」，正是 `知识库回复AI` 规则 2 设计的行为。知识检索节点指向正确，链路、阈值、prompt 都能正常工作。
3. **此前两条判断均被实测推翻，以本节为准。** 导入前据 `score_threshold: 0.2` 推断「几乎恒命中、false 分支走不到」——错；随后据审核类问题零命中推断「主干从未生效」——也错，那批问题恰好落在 19 个索引失败文档的覆盖范围内。真实情况是主干可用、语料只上来 1/20。
4. **分流菜单死循环已实测复现。** 首轮提问得到「请回复数字 2」，照其指引回复「2」，得到「请明确描述您的问题，谢谢。」——分类器把单字判为 `not_question`。改回完整词「作品申诉」才走通，但那一轮回答是分流 LLM 自由发挥出的填写模板，并非编排设计的流程：该节点既没配 `memory`，`context` 也是关闭的，只拿得到 `sys.query`，输出完全不可预期。
5. **转人工三段话术按预期工作**，但第三段「已为您转接人工客服」确认只是文本，没有任何后端动作。
6. 低分片段（0.24）也计入命中。等文档全部索引成功、语料变密后需重新评估 `score_threshold: 0.2` 是否过松，当前样本太少不足以判断。

## 待办

0. 配置 `dify auth login`（Venus 代理 Token），之后用 `dify model list`、`dify dataset list/get`、`dify graph node update` 从命令行排查与改编排，不必每次手点控制台。
1. 在知识库页点「重试」重建索引，并查看失败原因。索引用的 embedding 与 rerank 模型（`public-bge-m3`、`bge-reranker-v2-m3`，provider `venus/trag/trag`）是否在本工作区可用，值得优先怀疑——此前 LLM 节点就因 `deepseek-v3.1-terminus` 在本工作区不存在而整条跑不通，属同一类问题。
2. 修分流菜单死循环：分类器的 `not_question` 需排除纯数字，或为分流菜单单开一条分支。
3. Key 已在对话中明文出现过，建议在控制台重置一次，再更新 `.sites-runtime/dify-config.json`。
4. 公开托管站仍未切换，Dify 模式只监听 127.0.0.1。
