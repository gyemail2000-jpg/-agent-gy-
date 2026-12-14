# creator-agent

平台级智能助手的前端接入模块。本目录是**业务无关**的 Agent 资产，可以从任何 demo 壳中独立剥离，迁移到真实平台时只需迁移本目录 + 提供下文所述的接入合约。

## 模块边界

- `components/GlobalAgentPanel`：全局助手面板 UI（侧边/浮窗/全屏三态、历史会话、模式切换、回填卡片渲染等）
- `components/AskAssistant`：页面内"问助手"轻量触发组件
- `provider/AgentProvider`：会话状态机、场景注册、消息发送、跨页回填总线、站内动作分发
- `api/agentClient`：统一 Agent API client（chat 流式 / extract / health）
- `index.js`：对外导出入口

## Demo / 真实平台接入示例

```jsx
import { AgentProvider, GlobalAgentPanel, useAgentScene } from '../features/creator-agent'

<AgentProvider
  navigator={handleAgentNavigate}
  shellLayout={{ topOffset: 48, leftOffset: 150 }}
  brandName="火龙漫剧创作平台智能助手"
  intentRules={{
    fillKeywords: /标题|集|更新|独家|.../i,
    // actionVerb / descVerb / pureQuestion 不传走通用默认
  }}
  defaultScene={{
    greeting: '你好，我是 XX 智能助手...',
    quickQuestions: ['...'],
  }}
>
  <AppShell />
  <GlobalAgentPanel />
</AgentProvider>
```

每个业务页面注册自己的场景：

```jsx
useAgentScene({
  key: 'content_review',
  profile: 'review',
  displayName: '内容管理',
  getContext: () => ({ selectedAlbum, visibleRows, filters }),
  pageActions: [
    { label: '盘点处理专辑', prompt: '帮我盘点列表里需要处理的专辑' },
  ],
  handoff: { label: '联系人工客服', prompt: '...' },
})
```

## 接入方需要提供（Provider props）

| prop | 必填 | 说明 |
|---|---|---|
| `navigator(target, meta?)` | 推荐 | 消费 Agent 输出的 `app://target` 站内动作，例如跳转发布页 / 内容管理页 / 专辑详情。不传则点击 NavChip 仅 `console.warn`。 |
| `shellLayout` | 推荐 | `{ topOffset, leftOffset }`：宿主平台顶栏 / 侧栏的尺寸偏移，用于全屏模式让出空间。默认 `{ 0, 0 }`。 |
| `brandName` | 推荐 | 助手品牌名称，会显示在面板头部和空态欢迎背景里。默认 "智能助手"。 |
| `intentRules` | **触发回填必填** | `{ fillKeywords?, actionVerb?, descVerb?, pureQuestion? }`。其中 `fillKeywords` 必传业务领域的字段触发词；其它三项不传走通用默认。**不传 `fillKeywords` 等价于禁用回填能力**。 |
| `defaultScene` | 可选 | 默认首页场景的配置 `{ greeting, quickQuestions, ... }`，用于覆盖通用默认。各业务页面可通过 `useAgentScene` 进一步覆盖。 |

## 接入方在每个业务页面提供（useAgentScene）

| 字段 | 说明 |
|---|---|
| `key` | 场景唯一标识，用于会话切分 |
| `profile` | 后端 profile 名（home/publish/review/revenue/settlement 或自定义） |
| `displayName` | 展示用的场景名 |
| `greeting`/`placeholder`/`quickQuestions` | 空态文案与快捷问题 |
| `getContext()` | 返回对话时注入到 LLM 的页面上下文（结构化对象） |
| `pageActions` | 输入框上方的动作按钮（点击触发 prompt 或自定义 onClick） |
| `handoff` | 转人工配置 |
| `extras` | 顶部插槽（如发布页的"任务进度看板"） |

## 接入方需要的环境变量

- `VITE_AGENT_API`：可选。Agent API 基地址；未配置时默认 `/api`（生产环境通常通过 nginx 反代到后端）

## 跨页回填机制

发布表单类页面如需接入「确认回填」按钮自动写入：

```jsx
const { registerApplyDraft, consumePendingDraft, pendingDraftSeq } = useAgent()
const applyDraftRef = useRef(null)
applyDraftRef.current = applyMyForm  // 你的表单写入函数

// 注册：用户点回填卡 → 调你的 applyMyForm
useEffect(() => registerApplyDraft((fields) => applyDraftRef.current?.(fields)), [registerApplyDraft])

// 消费：用户从其它页跳转过来时，把暂存字段填进当前表单
useEffect(() => {
  const pending = consumePendingDraft()
  if (pending?.length) applyDraftRef.current?.(pending)
}, [pendingDraftSeq, consumePendingDraft])
```

## 模块**不应**包含

- demo 路由状态（由宿主管理）
- demo 页面 mock 数据
- demo Header / Sidebar 布局实现
- 具体业务页面表格、表单、素材
- 业务领域关键词（fillKeywords 由宿主注入）
