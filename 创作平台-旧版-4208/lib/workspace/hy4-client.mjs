import { setTimeout as sleep } from 'node:timers/promises'

const endpoint = 'https://tokenlink.woa.com/openapi/v1/chat/completions'

export class ServiceError extends Error {}

function retryDelay(headers, now) {
  const value = headers?.get?.('retry-after')
  if (!value) return 3500
  const delay = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now
  return Number.isFinite(delay) ? Math.max(0, delay) : 3500
}

// One queue for all requests from this demo. Retry explicit throttles only:
// timeouts and interrupted responses can already have consumed a generation.
export function paced({ now = Date.now, wait = sleep, interval = 3200 } = {}) {
  let tail = Promise.resolve()
  let nextStart = 0
  let size = 0
  return async (request, signal) => {
    if (size >= 6) throw new ServiceError('当前排队任务较多，请稍后重试。')
    size++
    const task = tail.then(async () => {
      for (let attempt = 0; ; attempt++) {
        signal.throwIfAborted()
        const delay = nextStart - now()
        if (delay > 15000) throw new ServiceError('模型服务正在限流，请在 ' + Math.ceil(delay / 1000) + ' 秒后重试。')
        if (delay > 0) await wait(delay, undefined, { signal })
        signal.throwIfAborted()
        nextStart = now() + interval
        const response = await request()
        if (response.status !== 429) return response
        await response.body?.cancel()
        nextStart = Math.max(nextStart, now() + retryDelay(response.headers, now()))
        if (attempt >= 1) throw new ServiceError('模型服务仍在限流，请稍后重试或检查可用额度。')
      }
    }).finally(() => { size-- })
    tail = task.catch(() => {})
    return task
  }
}

export function createHy4({ token = process.env.HY_API_KEY, fetcher = fetch, schedule = paced() } = {}) {
  let key = token?.trim()
  let verifying = false
  async function complete(secret, messages, signal, maxTokens) {
    const res = await schedule(() => fetcher(endpoint, {
      method: 'POST', redirect: 'error', signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
      body: JSON.stringify({
        model: 'hy4', stream: false, thinking: { type: 'disabled' }, reasoning_effort: 'no_think',
        max_tokens: maxTokens, messages,
      }),
    }), signal)
    if ([401, 403].includes(res.status)) throw new ServiceError('HY4 鉴权失败，请在本机连接页核对 Token 和模型权限。')
    if (!res.ok) throw new ServiceError('HY4 服务返回 ' + res.status + '，请稍后重试。')
    const choice = (await res.json())?.choices?.[0]
    if (choice?.finish_reason === 'length') throw new ServiceError('生成内容过长，请缩短任务后重试。')
    const text = choice?.message?.content
    if (typeof text !== 'string' || !text.trim()) throw new ServiceError('HY4 未返回有效文本，请重试。')
    return text.trim()
  }
  return {
    get ready() { return Boolean(key) },
    async configure(input, signal) {
      if (verifying) throw new ServiceError('正在验证，请稍候。')
      const value = typeof input === 'string' ? input.trim() : ''
      if (!value || value.length > 2048 || !/^[\x21-\x7e]+$/.test(value)) throw new ServiceError('请检查 Token 格式。')
      verifying = true
      try {
        await complete(value, [{role: 'user', content: '连接检查，请只回复 OK'}], signal, 40)
        signal.throwIfAborted()
        key = value
      } finally { verifying = false }
    },
    generate(messages, signal) {
      if (!key) throw new ServiceError('请先在本机 /api/agent/setup 连接 HY4。')
      return complete(key, messages, signal, 4096)
    },
  }
}
