import { randomUUID } from 'node:crypto'
import { connect } from 'node:net'
import { createHy4, paced, ServiceError } from './hy4-client.mjs'
import { buildMessages } from './hy4-context.mjs'
import { readJSON, setupPage } from './hy4-setup.mjs'

const origin = 'http://127.0.0.1:4208'
const unavailable = '暂时连不上创作助手，请稍后重试。'
const writing = { start: 'plot', plot: 'plot', role: 'role', lore: 'lore', relation: 'relation', storyboard: 'plot', intro: 'plot' }

// The local HY4 planner returns actions, not execution receipts.
const guidance = {
  themes: '在首页「全网热点创作」里选一个热点，就能开始匹配作品。也可以告诉我你偏好的题材，我们一起讨论切入点。',
  insights: '发送「数据分析」，再选一部作品，就能查看专辑或单集的演示数据。',
  review: '打开「内容管理」里的「专辑管理」查看审核状态。把退回原因贴给我，我可以帮你梳理修改方向。',
  activities: '可以在「活动中心」的「征稿活动」里查看主题和参与要求。',
  human: '本地演示暂时不能直接转接人工。请通过火龙正式平台的客服入口联系工作人员。',
  support: '本地演示没有接入平台规则库。你可以把具体的规则或提示贴给我，我可以帮你解读。',
  gaps: '可以把已有的人物和世界设定发给我，我们一起找出需要补充的部分。',
}

// Only the pre-existing, text-only compatibility mode uses the old demo.
// Nothing polls 4208. Once a direct key is configured there is no fallback.
const scheduleLegacy = paced()
async function callCreator(path, body, signal) {
  const response = await scheduleLegacy(() => fetch(origin + path, {
    method: 'POST', redirect: 'error', signal,
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }), signal)
  if (!response.ok) {
    const error = new Error('Creator service unavailable')
    error.status = response.status
    throw error
  }
  return response.json()
}

export async function replyFor({ message, album, episode, history, signal }, call = callCreator) {
  const context = ['火龙漫剧创作平台', album && '当前作品《' + album + '》', episode && '第' + episode + '集'].filter(Boolean).join(' · ')
  const plan = await call('/api/creator-plan', {
    message, context, history, albums: album ? [album] : [],
  }, signal)
  if (plan.reply?.trim()) return plan.reply.trim()
  if (Object.hasOwn(writing, plan.action)) {
    const draft = await call('/api/world-coauthor', {
      worldTitle: album, type: writing[plan.action], message: plan.brief || message, history,
    }, signal)
    if (!draft.content?.trim()) throw new Error('Missing draft')
    return [draft.title, draft.content, draft.question].filter(Boolean).join('\n\n')
  }
  if (Object.hasOwn(guidance, plan.action)) return guidance[plan.action]
  throw new Error('Missing reply')
}

// Only an absent default backend allows the development bridge. Do not replay
// failed business requests, or override an explicitly configured API.
function backendAbsent() {
  return new Promise(resolve => {
    const socket = connect(8001, '127.0.0.1')
    const finish = absent => { socket.destroy(); resolve(absent) }
    socket.once('connect', () => finish(false))
    socket.once('error', err => finish(err.code === 'ECONNREFUSED'))
    socket.setTimeout(800, () => finish(false))
  })
}

const setup = '/api/agent/setup'
const converse = '/api/agent/converse'
const profiles = '/api/agent/profiles'
const connectionHint = '请在 http://127.0.0.1:3000/api/agent/setup 为本机 3000 连接 HY4。'

function trusted(req) {
  const { host, origin: source } = req.headers
  if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)
    || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return false
  if (source && source !== 'http://' + host) return false
  return req.method === 'GET' || (source === 'http://' + host &&
    req.headers['content-type']?.split(';')[0].trim() === 'application/json')
}
function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}
function errorText(error, signal) {
  if (signal.aborted) return '生成超时，请稍后重试。'
  if (error instanceof ServiceError) return error.message
  if (error.status === 429) return '请求达到上限，请稍后重试。'
  return unavailable
}

export function localChat({ absent = backendAbsent, call = callCreator, hy = createHy4() } = {}) {
  const sessions = new Map()
  return async (req, res, next) => {
    if (![setup, converse, profiles].includes(req.url) || !await absent()) return next()
    if (!trusted(req)) return res.writeHead(403).end()
    if (req.method === 'GET' && req.url === setup) return setupPage(res, hy.ready)
    if (req.method === 'GET' && req.url === profiles) {
      return json(res, 200, {
        ok: hy.ready, mode: hy.ready ? 'direct-hy4' : 'legacy-text', model: 'hy4',
        features: { topicCoCreation: hy.ready, textAttachments: hy.ready, ipWorld: hy.ready },
      })
    }
    if (req.method !== 'POST' || req.url === profiles) return res.writeHead(405).end()
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(105000)])
    if (req.url === setup) {
      try {
        const input = await readJSON(req, 4096)
        await hy.configure(input.token, signal)
        sessions.clear()
        json(res, 200, { ok: true })
      } catch (error) {
        if (!res.destroyed) json(res, 400, { ok: false, error: errorText(error, signal) })
      }
      return
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' })
    const emit = (type, data) => res.write('event: ' + type + '\ndata: ' + JSON.stringify(data) + '\n\n')
    const fail = message => { emit('error', { message }); emit('done', { error: true }); res.end() }
    try {
      const { user_input, session_id, page_context: page = {}, scene_key: scene, profile } = await readJSON(req, 384000)
      const message = typeof user_input === 'string' && user_input.trim()
      if (!message || message.length > 6000) return fail('请发送 1 到 6000 字的消息。')
      if (!page || typeof page !== 'object' || Array.isArray(page)) return fail('页面信息不完整，请刷新后重试。')
      const recent = sessions.get(session_id)
      const id = recent ? session_id : 'local-' + randomUUID()
      const history = recent || []
      let content
      if (hy.ready) {
        let messages
        try { messages = buildMessages({message, page, profile, scene, history}) }
        catch (error) { return fail(error.message || '请检查材料内容。') }
        content = await hy.generate(messages, signal)
      } else {
        if (page.attachments?.length || page.topicCoCreation || page.ipWorld) return fail(connectionHint)
        const album = typeof page.albumTitle === 'string' ? page.albumTitle.trim().slice(0, 200) : ''
        const episode = /^\d{1,5}$/.test(page.episode) ? page.episode : ''
        content = await replyFor({ message, album, episode, history, signal }, call)
      }
      signal.throwIfAborted()
      sessions.delete(id)
      sessions.set(id, [...history, { role: 'user', content: message.slice(0, 1200) },
        { role: 'assistant', content: content.slice(0, 2400) }].slice(-6))
      if (sessions.size > 50) sessions.delete(sessions.keys().next().value)
      emit('meta', { session_id: id })
      emit('text_delta', { content })
      emit('text_done', {})
      emit('done', {})
      res.end()
    } catch (error) {
      if (!res.destroyed) fail(errorText(error, signal))
    }
  }
}
