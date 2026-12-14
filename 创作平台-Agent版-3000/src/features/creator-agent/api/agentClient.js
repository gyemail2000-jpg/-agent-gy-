/**
 * 统一 agent 客户端：封装与后端的对话 / 抽取调用。
 * - chatStream: 通过 fetch + ReadableStream 解析 SSE，逐 token 回调
 * - extract: 一次性抽取
 *
 * 后端基地址通过 Vite 环境变量 VITE_AGENT_API 配置；
 * 默认使用相对路径 "/api"（生产/容器场景由 nginx 反向代理到后端）。
 */

const API_BASE = (import.meta.env?.VITE_AGENT_API || '/api').replace(/\/$/, '')

/**
 * 流式对话
 * @param {Object} params
 * @param {'publish'|'review'|'revenue'|'settlement'} params.profile
 * @param {Array<{role:'user'|'assistant',content:string}>} params.history 之前的对话历史
 * @param {string} params.userInput 用户当前输入
 * @param {Object} [params.context] 页面上下文
 * @param {AbortSignal} [params.signal]
 * @param {(delta:string,full:string)=>void} [params.onDelta]
 * @param {(meta:object)=>void} [params.onMeta]
 * @param {(payload:object)=>void} [params.onDone]
 * @param {(err:Error)=>void} [params.onError]
 */
export async function chatStream({
  profile,
  history = [],
  userInput,
  context,
  signal,
  onDelta,
  onMeta,
  onDone,
  onError,
}) {
  let resp
  try {
    resp = await fetch(`${API_BASE}/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile,
        messages: history,
        user_input: userInput,
        context,
        stream: true,
      }),
      signal,
    })
  } catch (err) {
    onError?.(err)
    return ''
  }

  if (!resp.ok || !resp.body) {
    const text = await resp.text().catch(() => '')
    const err = new Error(`agent 请求失败：${resp.status} ${text || ''}`)
    onError?.(err)
    return ''
  }

  const reader = resp.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let full = ''

  // 解析 SSE：每个事件块以两个换行结尾
  const flushEvent = (block) => {
    let event = 'message'
    const dataLines = []
    block.split('\n').forEach((line) => {
      if (line.startsWith('event: ')) event = line.slice(7).trim()
      else if (line.startsWith('data: ')) dataLines.push(line.slice(6))
    })
    if (dataLines.length === 0) return
    let payload = {}
    try {
      payload = JSON.parse(dataLines.join('\n'))
    } catch {
      return
    }
    if (event === 'meta') {
      onMeta?.(payload)
    } else if (event === 'delta') {
      const piece = payload.content || ''
      full += piece
      onDelta?.(piece, full)
    } else if (event === 'done') {
      onDone?.({ ...payload, fullText: full })
    } else if (event === 'error') {
      onError?.(new Error(payload.message || 'agent 流式错误'))
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let index
      while ((index = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, index)
        buffer = buffer.slice(index + 2)
        if (block.trim()) flushEvent(block)
      }
    }
    if (buffer.trim()) flushEvent(buffer)
  } catch (err) {
    if (err?.name !== 'AbortError') onError?.(err)
  }
  return full
}

/**
 * 信息抽取（发布助手）
 * @param {string} text 用户描述
 * @returns {Promise<{fields: Array, summary: string, fallback: boolean}>}
 */
export async function extractScheduleInfo(text) {
  const resp = await fetch(`${API_BASE}/agent/extract`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, profile: 'publish' }),
  })
  if (!resp.ok) {
    const detail = await resp.text().catch(() => '')
    throw new Error(`extract 失败：${resp.status} ${detail}`)
  }
  return resp.json()
}

/**
 * LLM 意图分类（用于决定是否触发 extract、是否跨场景）
 * @param {Object} params
 * @param {string} params.text 用户消息
 * @param {string} [params.sceneKey] 当前场景 key
 * @param {string} [params.sceneProfile] 当前 profile
 * @param {number} [params.timeoutMs=1500] 超时（毫秒）；超时后抛错由调用方降级
 * @returns {Promise<{intent:string, should_extract:boolean, in_current_scene:boolean, target_scene:string|null, reasoning:string, fallback:boolean}>}
 */
export async function classifyIntent({ text, sceneKey, sceneProfile, timeoutMs = 1500 } = {}) {
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null
  const timer = setTimeout(() => { try { ctrl?.abort() } catch { /* ignore */ } }, timeoutMs)
  try {
    const resp = await fetch(`${API_BASE}/agent/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, scene_key: sceneKey, scene_profile: sceneProfile }),
      signal: ctrl?.signal,
    })
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '')
      throw new Error(`intent 失败：${resp.status} ${detail}`)
    }
    return await resp.json()
  } finally {
    clearTimeout(timer)
  }
}

/** 健康检查 */
export async function fetchAgentHealth() {
  try {
    const resp = await fetch(`${API_BASE}/agent/profiles`)
    if (!resp.ok) return { ok: false }
    const data = await resp.json()
    return { ok: true, ...data }
  } catch {
    return { ok: false }
  }
}

/**
 * 通用 SSE 事件流解析器（迁移用：v2 /converse 接口共用）
 * 参数：
 *   resp: fetch 返回的 Response（已要求 streaming）
 *   onEvent: (eventName, payload) => void
 */
async function _parseSSE(resp, onEvent) {
  if (!resp.ok || !resp.body) {
    const text = await resp.text().catch(() => '')
    throw new Error(`SSE 请求失败：${resp.status} ${text || ''}`)
  }
  const reader = resp.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''

  const flush = (block) => {
    let event = 'message'
    const dataLines = []
    block.split('\n').forEach((line) => {
      if (line.startsWith('event: ')) event = line.slice(7).trim()
      else if (line.startsWith('data: ')) dataLines.push(line.slice(6))
    })
    if (dataLines.length === 0) return
    let payload = {}
    try {
      payload = JSON.parse(dataLines.join('\n'))
    } catch {
      return
    }
    onEvent(event, payload)
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let index
    while ((index = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, index)
      buffer = buffer.slice(index + 2)
      if (block.trim()) flush(block)
    }
  }
  if (buffer.trim()) flush(buffer)
}

/**
 * 统一会话入口（v2 推荐 API）
 *
 * 后端 Orchestrator 一次完成：意图分类 + 主回复 + 字段抽取 + 跨场景跳转，
 * 前端只接 SSE 事件流并分发到 PlatformAdapter。
 *
 * 事件类型：
 *   meta            { profile, displayName, scene_key, session_id }
 *   intent          { intent, in_current_scene, target_scene, fallback }
 *   text_delta      { content }
 *   text_done       { full_length }
 *   fill_form       { fields, summary, clarification, fallback }
 *   clarification   { question, suggestions, related_keys }
 *   navigate_hint   { target }
 *   error           { message, stage }
 *   done            { fallback }
 *
 * @param {Object} params
 * @param {string}   [params.sessionId]    可选；不传后端自动建并通过 meta 事件返回
 * @param {string}   params.profile        home / publish / review / revenue / settlement
 * @param {string}   [params.sceneKey]
 * @param {string}   params.userInput
 * @param {Object}   [params.pageContext]
 * @param {string}   [params.brandName]
 * @param {AbortSignal} [params.signal]
 * @param {(eventName:string, payload:object)=>void} params.onEvent
 */
export async function converseStream({
  sessionId,
  profile,
  sceneKey,
  userInput,
  pageContext,
  brandName,
  signal,
  onEvent,
}) {
  const resp = await fetch(`${API_BASE}/agent/converse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session_id: sessionId,
      profile,
      scene_key: sceneKey,
      user_input: userInput,
      page_context: pageContext,
      brand_name: brandName || '',
    }),
    signal,
  })
  await _parseSSE(resp, onEvent)
}

// ============ Session 管理（持久化在后端） ============

export async function listSessions(limit = 30) {
  const resp = await fetch(`${API_BASE}/agent/sessions?limit=${limit}`)
  if (!resp.ok) return { sessions: [] }
  return resp.json()
}

export async function getSession(sessionId) {
  const resp = await fetch(`${API_BASE}/agent/sessions/${sessionId}`)
  if (!resp.ok) return null
  return resp.json()
}

export async function deleteSession(sessionId) {
  await fetch(`${API_BASE}/agent/sessions/${sessionId}`, { method: 'DELETE' })
}

export async function createSession({ sceneKey, sceneProfile, title, brandName } = {}) {
  const resp = await fetch(`${API_BASE}/agent/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scene_key: sceneKey,
      scene_profile: sceneProfile,
      title: title || '',
      brand_name: brandName || '',
    }),
  })
  return resp.json()
}
