/**
 * 全局智能助手 Provider。
 *
 * 数据模型：
 * - conversations[]：多会话。每条会话 = { id, sceneKey, sceneDisplayName, messages[], createdAt, updatedAt, title? }
 * - activeConversationId：当前激活会话；messages 为该会话的派生值
 * - 切换场景且当前会话已有用户消息 → 自动归档当前并新建（避免上下文混杂）
 *
 * 面板形态：
 * - panelMode：'sidebar' | 'floating' | 'fullscreen'
 * - floatingPos：浮窗模式时的位置 { x, y }
 *
 * 持久化：
 * - 所有上述状态写入 localStorage，刷新后保持
 *
 * Scene 注册结构（保持不变）：
 *   { key, profile, displayName, greeting?, placeholder?, quickQuestions?, getContext?, pageActions?, extras?, handoff? }
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { converseStream } from '../api/agentClient'

const AgentContext = createContext(null)

let nextId = 1
const genId = () => `m-${Date.now()}-${nextId++}`
const genConvId = () => `conv-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`

// ===== 抽取意图判定（通用三档分级，关键词由接入方注入） =====
// 三档分级：
//   extract  → 高置信，明确含填表关键词或动作动词，立即调用 extract
//   maybe    → 中置信，看起来像填表/修改意图但关键词不够清晰
//   skip     → 低置信，纯问句或闲聊，不调用 extract

// 通用动作 / 描述 / 问句正则（与具体业务无关）
const DEFAULT_ACTION_VERB = /^(选|选择|改|改成|切到|切换到|设置成?|设为|要|想要|用|帮我选|帮我填|想叫|叫做|名字|起名|命名|想做|做一个|发布|新建|创建)/
const DEFAULT_DESC_VERB = /^(我(想|要|准备)?(做|发布|新建|创建|上传)|这部|这个剧|我的(剧|作品|专辑)|讲的是|讲述|主角|故事是|故事讲)/
const DEFAULT_PURE_QUESTION = /(是什么|什么意思|有什么区别|怎么(?:办|做|填|选|弄)|为什么|可以.*?吗|能.*?吗|怎么样)\s*[?？]?$/

// 默认填表关键词：不预设业务关键词；接入方必须通过 intentRules.fillKeywords 注入业务侧的填表关键词。
// 不传等价于"不会触发抽取"——这是一个 agent 框架，业务领域由宿主决定。
const DEFAULT_FILL_KEYWORDS = /(?!)/  // 永不命中

// 构造意图判定函数（接受可注入的规则）
const buildDetectFillIntent = (rules) => {
  const fillKeywords = rules?.fillKeywords || DEFAULT_FILL_KEYWORDS
  const actionVerb = rules?.actionVerb || DEFAULT_ACTION_VERB
  const descVerb = rules?.descVerb || DEFAULT_DESC_VERB
  const pureQuestion = rules?.pureQuestion || DEFAULT_PURE_QUESTION
  return (text) => {
    const t = (text || '').trim()
    if (!t) return 'skip'
    if (t.length < 3) return 'skip'

    const hitKeyword = fillKeywords.test(t)
    const hitAction = actionVerb.test(t)
    const hitDesc = descVerb.test(t)

    if ((hitAction && hitKeyword) || (t.length >= 8 && hitKeyword)) return 'extract'
    if (pureQuestion.test(t) && !hitAction) return 'skip'
    if (hitDesc || hitAction || (t.length >= 12 && /[，,。！!]/.test(t))) return 'maybe'
    if (hitKeyword && t.length < 8) return 'maybe'
    return 'skip'
  }
}

const DEFAULT_BRAND_NAME = '智能助手'

const DEFAULT_HOME_SCENE = {
  key: 'home',
  profile: 'home',
  displayName: '首页',
  // 留空：实际欢迎语由接入方通过 defaultScene.greeting 提供，否则前端 EmptyHero 用 brandName 兜底
  greeting: '',
  quickQuestions: [],
  pageActions: [],
  handoff: {
    label: '联系人工客服',
    prompt: '我有一些助手解决不了的问题，需要联系人工客服。请告诉我怎么联系，需要准备哪些资料？',
  },
}

const DEFAULT_SHELL_LAYOUT = {
  topOffset: 0,
  leftOffset: 0,
}

// ===== 持久化 key =====
const LS_CONV = 'ga.conversations.v1'
const LS_ACTIVE = 'ga.activeConversation.v1'
const LS_MODE = 'ga.panel.mode.v1'
const LS_FLOAT_POS = 'ga.panel.floatingPos.v1'

const MAX_CONVERSATIONS = 10  // 历史会话最多保留 10 条，超出 LRU 淘汰

// ===== 工具：构造一条新会话 =====
// 注：新会话默认 messages 为空数组；不主动写入"你好我是助手"那条，
// 由前端在 messages.length === 0 时渲染居中欢迎背景，发出第一条消息后自然切换。
const buildConversation = (scene) => ({
  id: genConvId(),
  sceneKey: scene.key,
  sceneDisplayName: scene.displayName || '',
  messages: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
  title: '',
})

const mergeContext = (baseCtx, overrideCtx) => {
  if (overrideCtx === undefined) return baseCtx
  if (!baseCtx || typeof baseCtx !== 'object') return overrideCtx
  if (!overrideCtx || typeof overrideCtx !== 'object') return overrideCtx
  return {
    ...baseCtx,
    ...overrideCtx,
    attachments: [
      ...(Array.isArray(baseCtx.attachments) ? baseCtx.attachments : []),
      ...(Array.isArray(overrideCtx.attachments) ? overrideCtx.attachments : []),
    ],
  }
}

// ===== 持久化加载 =====
const loadConversations = () => {
  try {
    const raw = localStorage.getItem(LS_CONV)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    // 过滤掉非法条目（messages 必须是数组）
    return parsed.filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages))
  } catch {
    return null
  }
}

const loadActiveId = () => {
  try {
    return localStorage.getItem(LS_ACTIVE) || null
  } catch {
    return null
  }
}

const loadMode = () => {
  try {
    const v = localStorage.getItem(LS_MODE)
    if (v === 'sidebar' || v === 'floating' || v === 'fullscreen') return v
  } catch { /* ignore */ }
  return 'sidebar'
}

const loadFloatPos = () => {
  try {
    const raw = localStorage.getItem(LS_FLOAT_POS)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') return parsed
  } catch { /* ignore */ }
  return null
}

// ===== Provider =====
export function AgentProvider({
  children,
  navigator,
  defaultScene,
  shellLayout,
  brandName,        // 接入方的品牌名称，例如 "创作平台智能助手"；不传走 DEFAULT_BRAND_NAME
  intentRules,      // 接入方的填表关键词/动词规则；不传走 DEFAULT_*（最小通用集）
}) {
  // navigator: (target: string, meta?: any) => void
  const navigatorRef = useRef(navigator)
  useEffect(() => { navigatorRef.current = navigator }, [navigator])

  const initialSceneRef = useRef({ ...DEFAULT_HOME_SCENE, ...(defaultScene || {}) })
  const resolvedShellLayout = useMemo(
    () => ({ ...DEFAULT_SHELL_LAYOUT, ...(shellLayout || {}) }),
    [shellLayout]
  )
  const resolvedBrandName = brandName || DEFAULT_BRAND_NAME
  // v2 架构下意图分类已在后端完成；intentRules 仅保留作为本地降级判定（暂未使用）
  void intentRules
  void buildDetectFillIntent

  const [activeScene, setActiveScene] = useState(initialSceneRef.current)
  const [open, setOpen] = useState(false)

  // ----- 多会话状态 -----
  const [conversations, setConversations] = useState(() => {
    const persisted = loadConversations()
    if (persisted && persisted.length > 0) return persisted
    return [buildConversation(initialSceneRef.current)]
  })
  const [activeConversationId, setActiveConversationId] = useState(() => {
    const persisted = loadActiveId()
    const list = loadConversations()
    if (persisted && list && list.find((c) => c.id === persisted)) return persisted
    return null  // 后续 useEffect 会矫正
  })

  // 矫正 activeConversationId：如果初始值无效，指向 conversations[0]
  useEffect(() => {
    if (!activeConversationId || !conversations.find((c) => c.id === activeConversationId)) {
      setActiveConversationId(conversations[0]?.id || null)
    }
  }, [conversations, activeConversationId])

  const [sending, setSending] = useState(false)

  // ----- 面板形态 -----
  const [panelMode, setPanelMode] = useState(loadMode)
  const [floatingPos, setFloatingPos] = useState(() => {
    return loadFloatPos() || (typeof window !== 'undefined'
      ? { x: Math.max(window.innerWidth - 432, 32), y: 80 }
      : { x: 100, y: 80 })
  })

  // ----- ref 缓存（避免闭包陈旧）-----
  const activeSceneRef = useRef(activeScene)
  useEffect(() => { activeSceneRef.current = activeScene }, [activeScene])

  const conversationsRef = useRef(conversations)
  useEffect(() => { conversationsRef.current = conversations }, [conversations])

  const activeIdRef = useRef(activeConversationId)
  useEffect(() => { activeIdRef.current = activeConversationId }, [activeConversationId])

  const lastRequestRef = useRef(null)
  const lastSceneKeyRef = useRef(initialSceneRef.current.key)

  // v2 后端 session id（每次 /converse 复用；新会话由后端 meta 事件返回）
  const serverSessionIdRef = useRef(null)

  // 跨场景回填机制（声明位置提前，让 runChat 内闭包能引用到）
  const applyDraftHandlerRef = useRef(null)
  const pendingDraftFieldsRef = useRef(null)
  const [pendingDraftSeq, setPendingDraftSeq] = useState(0)

  // ----- 派生：当前会话 / 当前消息列表 -----
  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || conversations[0],
    [conversations, activeConversationId]
  )
  const messages = activeConversation?.messages || []

  // ----- 持久化（debounce 写入避免每次输入 token 都触发）-----
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        // 截断保留最近 N 条 + 不持久化 streaming 消息（半成品）
        const slim = conversations
          .slice(-MAX_CONVERSATIONS)
          .map((c) => ({
            ...c,
            messages: c.messages.filter((m) => !m.streaming).map((m) => {
              // 删掉 onApply 之类不可序列化的回调
              if (m.role === 'draft' && m.draft) {
                const { onApply, onDismiss, ...rest } = m.draft
                return { ...m, draft: { ...rest, _orphan: true } }
              }
              return m
            }),
          }))
        localStorage.setItem(LS_CONV, JSON.stringify(slim))
      } catch { /* ignore quota */ }
    }, 400)
    return () => clearTimeout(timer)
  }, [conversations])

  useEffect(() => {
    try { if (activeConversationId) localStorage.setItem(LS_ACTIVE, activeConversationId) }
    catch { /* ignore */ }
  }, [activeConversationId])

  useEffect(() => {
    try { localStorage.setItem(LS_MODE, panelMode) } catch { /* ignore */ }
  }, [panelMode])

  useEffect(() => {
    try { localStorage.setItem(LS_FLOAT_POS, JSON.stringify(floatingPos)) }
    catch { /* ignore */ }
  }, [floatingPos])

  // ----- 内部：更新当前会话的 messages -----
  const updateActiveMessages = useCallback((updater) => {
    setConversations((prev) => prev.map((c) => {
      if (c.id !== activeIdRef.current) return c
      const nextMessages = typeof updater === 'function' ? updater(c.messages) : updater
      // 自动用第一条 user 消息生成会话标题（若尚未生成）
      let nextTitle = c.title
      if (!nextTitle) {
        const firstUser = nextMessages.find((m) => m.role === 'user')
        if (firstUser?.text) nextTitle = firstUser.text.slice(0, 24)
      }
      return { ...c, messages: nextMessages, title: nextTitle, updatedAt: Date.now() }
    }))
  }, [])

  // ===== 场景切换 =====
  // 规则：
  // - 当前会话还没有 user 消息 → 直接复用，仅更新场景元数据 + 替换 greeting
  // - 当前会话已有 user 消息 + 切到了不同场景 → 归档当前会话，新建一个挂在新场景下
  const switchScene = useCallback((scene) => {
    if (!scene) return
    setActiveScene(scene)
    if (lastSceneKeyRef.current === scene.key) return
    const previousSceneKey = lastSceneKeyRef.current
    lastSceneKeyRef.current = scene.key

    const activeConv = conversationsRef.current.find((c) => c.id === activeIdRef.current)
    const hasUserMessage = activeConv?.messages.some((m) => m.role === 'user')

    if (hasUserMessage && activeConv.sceneKey !== scene.key) {
      // 归档 + 新建
      const fresh = buildConversation(scene)
      setConversations((prev) => [...prev, fresh].slice(-MAX_CONVERSATIONS))
      setActiveConversationId(fresh.id)
    } else {
      // 复用：替换场景元数据 + 重置 greeting + 给一条 meta 提示
      setConversations((prev) => prev.map((c) => {
        if (c.id !== activeIdRef.current) return c
        const stillEmpty = !hasUserMessage
        return {
          ...c,
          sceneKey: scene.key,
          sceneDisplayName: scene.displayName || '',
          messages: stillEmpty
            ? []
            : [
                ...c.messages,
                {
                  id: genId(),
                  role: 'meta',
                  text: `已进入${scene.displayName ? `「${scene.displayName}」` : '新场景'}，我会基于当前页面内容回答。`,
                },
              ],
          updatedAt: Date.now(),
        }
      }))
    }
    void previousSceneKey  // reserved for future analytics
  }, [])

  // ===== draft / clarification 卡片 API =====
  // 注意：以下回调被 runChat 闭包引用，必须在 runChat 之前声明，否则
  // useCallback 的依赖数组里访问到尚未初始化的 const → TDZ → 整个 Provider 抛错 → 页面空白。
  const appendDraft = useCallback((draft) => {
    updateActiveMessages((prev) => [...prev, { id: genId(), role: 'draft', draft }])
  }, [updateActiveMessages])

  const markDraftApplied = useCallback((messageId) => {
    updateActiveMessages((prev) => prev.map((m) =>
      m.id === messageId && m.role === 'draft'
        ? { ...m, draft: { ...m.draft, applied: true } }
        : m
    ))
  }, [updateActiveMessages])

  const removeMessage = useCallback((messageId) => {
    updateActiveMessages((prev) => prev.filter((m) => m.id !== messageId))
  }, [updateActiveMessages])

  /**
   * 站内跳转：消费 LLM 输出里 `app://target` 的链接。
   * target 值域：home / publish / content / revenue / settlement / album/<id>
   * 由 App.jsx 通过 navigator prop 注入实际路由动作；未注入时降级为 console.warn。
   */
  const navigateApp = useCallback((target, meta) => {
    const fn = navigatorRef.current
    if (typeof fn === 'function') {
      try { fn(target, meta) } catch (err) { console.warn('navigateApp failed', err) }
    } else {
      console.warn('[AgentProvider] navigator not registered, target:', target)
    }
  }, [])

  /**
   * 统一的"确认回填"落地入口。
   * 全局面板的 DraftCard 与其它宿主（如 Agent 工作台）共用同一条跨页回填链路。
   */
  const applyDraftFields = useCallback((fields) => {
    const handler = applyDraftHandlerRef.current
    if (typeof handler === 'function') {
      handler(fields)
    } else {
      pendingDraftFieldsRef.current = fields
      setPendingDraftSeq((s) => s + 1)
      navigateApp('publish')
    }
  }, [navigateApp])

  /**
   * 内部统一的"发送 + 接收事件流"。
   *
   * v2 架构：调用后端 /agent/converse，前端只做事件分发器，不再做调度决策。
   * 事件流（meta / intent / text_delta / fill_form / clarification / navigate_hint / done）
   * 由 onEvent 分发到对应的 UI / Adapter。
   */
  const runChat = useCallback(async ({ text, ctx, history, profile, sceneKey, assistantMsgId, onEvent, sessionId }) => {
    void history  // v2 后端从 SQLite 取历史，不再依赖前端传

    let assistantId = assistantMsgId
    if (!assistantId) {
      assistantId = genId()
      updateActiveMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', text: '', streaming: true },
      ])
    } else {
      updateActiveMessages((prev) => prev.map((m) =>
        m.id === assistantId ? { ...m, text: '', streaming: true, error: null } : m
      ))
    }
    setSending(true)

    let fullText = ''
    // A workspace task owns its session. An explicit null means a new task.
    const serverSessionId = sessionId === undefined ? serverSessionIdRef.current : sessionId

    // fill_form 落地处理函数（被 fill_form 事件触发）
    const handleFillForm = (payload) => {
      const fields = (payload?.fields || []).filter((f) => f.value !== null && f.value !== '')
      if (fields.length === 0) {
        if (payload?.clarification) {
          appendDraft({
            title: payload.clarification.question,
            fields: [],
            clarification: payload.clarification,
            onlyClarification: true,
          })
        }
        return
      }
      const onApplyHandler = (applyFields) => applyDraftFields(applyFields)
      appendDraft({
        title: payload.summary || `识别到 ${fields.length} 项可回填字段`,
        fields,
        clarification: payload.clarification || null,
        onApply: onApplyHandler,
      })
    }

    try {
      await converseStream({
        sessionId: serverSessionId,
        profile,
        sceneKey,
        userInput: text,
        pageContext: ctx,
        brandName: resolvedBrandName,
        onEvent: (eventName, payload) => {
          // 宿主可复用同一条事件流（如 Agent 工作台把能力镜像到自己的对话栏）
          onEvent?.(eventName, payload)
          switch (eventName) {
            case 'meta':
              // 后端如果新建了 session，记下 id 复用
              if (sessionId === undefined && payload?.session_id) {
                serverSessionIdRef.current = payload.session_id
              }
              break
            case 'intent':
              // 暂不渲染，仅供后续埋点用
              break
            case 'text_delta':
              fullText += payload?.content || ''
              updateActiveMessages((prev) => prev.map((m) =>
                m.id === assistantId ? { ...m, text: fullText } : m
              ))
              break
            case 'text_done':
              updateActiveMessages((prev) => prev.map((m) =>
                m.id === assistantId ? { ...m, streaming: false } : m
              ))
              break
            case 'fill_form':
              handleFillForm(payload)
              break
            case 'clarification':
              appendDraft({
                title: payload?.question || '我需要再跟你确认一下',
                fields: [],
                clarification: payload,
                onlyClarification: true,
              })
              break
            case 'navigate_hint':
              // 后端只是建议，不强制跳；前端在文字里的 [xxx](app://yyy) 会另行处理
              // 这里暂不主动跳转，避免打断用户阅读
              break
            case 'error': {
              const msg = payload?.message || '请求失败'
              updateActiveMessages((prev) => prev.map((m) =>
                m.id === assistantId
                  ? { ...m, error: msg, text: m.text || `（${msg}）` }
                  : m
              ))
              break
            }
            case 'done':
              updateActiveMessages((prev) => prev.map((m) =>
                m.id === assistantId ? { ...m, streaming: false } : m
              ))
              break
            default:
              // 未识别事件：忽略，向前兼容
              break
          }
        },
      })
    } catch (err) {
      const msg = err?.message || '请求失败'
      onEvent?.('error', { message: msg, stage: 'request' })
      updateActiveMessages((prev) => prev.map((m) =>
        m.id === assistantId
          ? { ...m, streaming: false, error: msg, text: m.text || `（请求失败：${msg}）` }
          : m
      ))
    } finally {
      setSending(false)
    }

    return assistantId
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [updateActiveMessages, appendDraft, applyDraftFields, navigateApp, resolvedBrandName])

  const send = useCallback(async (rawText, ctxOverride, options = {}) => {
    const text = (rawText || '').trim()
    if (!text || sending) return

    const scene = activeSceneRef.current || initialSceneRef.current
    const profile = scene.profile || 'home'
    const sceneKey = scene.key || ''
    const baseCtx = scene.getContext?.()
    const ctx = mergeContext(baseCtx, ctxOverride)

    const userMsg = {
      id: genId(),
      role: 'user',
      text: options.displayText || text,
      attachments: Array.isArray(options.attachments) ? options.attachments : [],
    }
    updateActiveMessages((prev) => [...prev, userMsg])

    // v2 后端从 SQLite 取历史，前端不必再传；保留 lastRequestRef 用于重试
    lastRequestRef.current = { text, ctx, profile, sceneKey, userMsgId: userMsg.id, sessionId: options.sessionId }
    const assistantId = await runChat({ text, ctx, profile, sceneKey, onEvent: options.onEvent, sessionId: options.sessionId })
    if (lastRequestRef.current) lastRequestRef.current.assistantMsgId = assistantId
  }, [sending, runChat, updateActiveMessages])

  const retryLast = useCallback(async () => {
    if (sending) return
    const last = lastRequestRef.current
    if (!last) return
    await runChat({
      text: last.text,
      ctx: last.ctx,
      profile: last.profile,
      sceneKey: last.sceneKey,
      sessionId: last.sessionId,
      assistantMsgId: last.assistantMsgId,
    })
  }, [sending, runChat])

  const resetConversation = useCallback(() => {
    updateActiveMessages([])
    setConversations((prev) => prev.map((c) =>
      c.id === activeIdRef.current ? { ...c, title: '', updatedAt: Date.now() } : c
    ))
    lastRequestRef.current = null
    serverSessionIdRef.current = null  // 后端新建一个 session
  }, [updateActiveMessages])

  // ===== 多会话操作 API =====
  const newConversation = useCallback((opts) => {
    const scene = opts?.scene || activeSceneRef.current || initialSceneRef.current
    const fresh = buildConversation(scene)
    setConversations((prev) => [...prev, fresh].slice(-MAX_CONVERSATIONS))
    setActiveConversationId(fresh.id)
    lastRequestRef.current = null
    serverSessionIdRef.current = null  // 后端新建一个 session
    setOpen(opts?.open ?? true)
    return fresh.id
  }, [])

  const switchConversation = useCallback((id) => {
    const conv = conversationsRef.current.find((c) => c.id === id)
    if (!conv) return
    setActiveConversationId(id)
    lastRequestRef.current = null
    // 注：当前实现下，切到旧会话时后端会话 id 暂时无法继承（前端会话 id ≠ 后端 sess-xxx）。
    // 留作后续把前端 conv.id 与后端 session_id 对齐的扩展点。
    serverSessionIdRef.current = null
    lastSceneKeyRef.current = conv.sceneKey
  }, [])

  const deleteConversation = useCallback((id) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id)
      if (next.length === 0) {
        const fresh = buildConversation(activeSceneRef.current || initialSceneRef.current)
        setActiveConversationId(fresh.id)
        return [fresh]
      }
      if (activeIdRef.current === id) {
        // 删除的是当前会话 → 切到最近的另一个
        setActiveConversationId(next[next.length - 1].id)
      }
      return next
    })
  }, [])

  /**
   * 转人工：仅做对话引导，真实工单系统/客服 IM 由后续阶段对接。
   */
  const triggerHandoff = useCallback(() => {
    const scene = activeSceneRef.current || initialSceneRef.current
    const handoffPrompt = scene.handoff?.prompt || initialSceneRef.current.handoff.prompt
    setOpen(true)
    send(handoffPrompt)
  }, [send])

  // ===== 跨场景回填机制（注册接口）=====
  // v2 架构下：用户发消息 → 后端 /converse → 推 fill_form 事件 → runChat 在事件里直接 appendDraft
  // 因此前端不再需要本地 detectFillIntent + extract 调用；这里只保留"用户点确认回填"的落地动作。
  // - 用户当前在发布页（已 registerApplyDraft）：直接调真实回填函数
  // - 不在发布页：暂存 fields + navigateApp('publish')，发布页 mount 后消费 pending 自动落地

  const registerApplyDraft = useCallback((fn) => {
    applyDraftHandlerRef.current = fn
    return () => {
      if (applyDraftHandlerRef.current === fn) applyDraftHandlerRef.current = null
    }
  }, [])

  const consumePendingDraft = useCallback(() => {
    const fields = pendingDraftFieldsRef.current
    pendingDraftFieldsRef.current = null
    return fields
  }, [])

  const value = useMemo(
    () => ({
      // 场景
      activeScene,
      switchScene,

      // 当前会话
      messages,
      sending,
      send,
      retryLast,
      resetConversation,

      // 多会话
      conversations,
      activeConversationId,
      newConversation,
      switchConversation,
      deleteConversation,

      // 卡片
      appendDraft,
      applyDraftFields,
      markDraftApplied,
      removeMessage,

      // 转人工
      triggerHandoff,

      // 站内跳转
      navigateApp,

      // 跨页回填机制
      registerApplyDraft,
      consumePendingDraft,
      pendingDraftSeq,

      // 显隐
      open,
      setOpen,

      // 面板形态
      panelMode,
      setPanelMode,
      floatingPos,
      setFloatingPos,
      shellLayout: resolvedShellLayout,

      // 品牌（用于面板标题、空态欢迎背景等）
      brandName: resolvedBrandName,
    }),
    [
      activeScene, switchScene,
      messages, sending, send, retryLast, resetConversation,
      conversations, activeConversationId, newConversation, switchConversation, deleteConversation,
      appendDraft, applyDraftFields, markDraftApplied, removeMessage,
      triggerHandoff, navigateApp, open,
      registerApplyDraft, consumePendingDraft, pendingDraftSeq,
      panelMode, floatingPos, resolvedShellLayout, resolvedBrandName,
    ]
  )

  return <AgentContext.Provider value={value}>{children}</AgentContext.Provider>
}

export function useAgent() {
  const ctx = useContext(AgentContext)
  if (!ctx) throw new Error('useAgent must be inside <AgentProvider>')
  return ctx
}

/**
 * 注册当前页面场景。
 */
export function useAgentScene(scene) {
  const { switchScene } = useAgent()

  const stableKey = scene?.key
  const stableProfile = scene?.profile
  const stableDisplay = scene?.displayName
  const stableGreeting = scene?.greeting
  const stablePlaceholder = scene?.placeholder
  const stableQuickJson = JSON.stringify(scene?.quickQuestions || [])
  const stableHandoffJson = JSON.stringify(scene?.handoff || null)

  const stablePageActionsJson = JSON.stringify(
    (scene?.pageActions || []).map((a) => ({ label: a.label, prompt: a.prompt, intent: a.intent }))
  )

  const getContextRef = useRef(scene?.getContext)
  const extrasRef = useRef(scene?.extras)
  const actionsHandlersRef = useRef((scene?.pageActions || []).map((a) => a.onClick))
  useEffect(() => {
    getContextRef.current = scene?.getContext
    extrasRef.current = scene?.extras
    actionsHandlersRef.current = (scene?.pageActions || []).map((a) => a.onClick)
  })

  useEffect(() => {
    if (!stableKey) return
    const pageActionsMeta = JSON.parse(stablePageActionsJson)
    const handoff = JSON.parse(stableHandoffJson)
    switchScene({
      key: stableKey,
      profile: stableProfile,
      displayName: stableDisplay,
      greeting: stableGreeting,
      placeholder: stablePlaceholder,
      quickQuestions: JSON.parse(stableQuickJson),
      handoff: handoff,
      pageActions: pageActionsMeta.map((a, i) => ({
        ...a,
        onClick: (api) => actionsHandlersRef.current[i]?.(api),
      })),
      getContext: () => getContextRef.current?.(),
      getExtras: () => extrasRef.current,
    })
  }, [
    stableKey, stableProfile, stableDisplay, stableGreeting,
    stablePlaceholder, stableQuickJson, stableHandoffJson,
    stablePageActionsJson, switchScene,
  ])
}
