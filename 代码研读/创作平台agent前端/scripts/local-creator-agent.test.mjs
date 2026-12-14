import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { localChat, replyFor } from './local-creator-agent.mjs'

async function post(handler, body, origin = 'http://127.0.0.1:3000') {
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    method: 'POST', url: '/api/agent/converse', socket: { remoteAddress: '127.0.0.1' },
    headers: { host: '127.0.0.1:3000', origin, 'content-type': 'application/json' },
  })
  let stream = ''
  const res = {
    writeHead(status) { this.status = status; return this },
    once() {}, write(text) { stream += text }, end() {},
  }
  await handler(req, res, () => { res.passthrough = true })
  const events = stream.trim().split('\n\n').filter(Boolean).map(block => {
    const [type, data] = block.split('\n')
    return [type.slice(7), JSON.parse(data.slice(6))]
  })
  return { ...res, events: Object.fromEntries(events) }
}

test('prefer the configured backend and never forward cross-origin requests', async () => {
  const call = () => assert.fail('unexpected request')
  const direct = await post(localChat({ absent: async () => false, call }), {})
  assert.equal(direct.passthrough, true)
  const blocked = await post(localChat({ absent: async () => true, call }), {}, 'https://other.invalid')
  assert.equal(blocked.status, 403)
})

test('SSE replies retain only the selected task history and limit page context', async () => {
  const calls = []
  const handler = localChat({ absent: async () => true, call: async (_, data) => {
    calls.push(data)
    return { action: 'chat', reply: '收到' + data.message }
  } })
  const a = await post(handler, { user_input: '甲', page_context: { albumTitle: '作品甲', albumIntro: '不发送正文' } })
  const b = await post(handler, { user_input: '乙' })
  assert.equal(a.events.text_delta.content, '收到甲')
  assert.notEqual(a.events.meta.session_id, b.events.meta.session_id)
  assert.deepEqual(calls[0].albums, ['作品甲'])
  assert.ok(!JSON.stringify(calls).includes('不发送正文'))
  await post(handler, { user_input: '继续', session_id: a.events.meta.session_id })
  assert.deepEqual(calls[2].history.map(entry => entry.content), ['甲', '收到甲'])
  assert.deepEqual(calls[1].history, [])
})

test('draft requests use co-creation, outages do not produce invented replies', async () => {
  const answer = await replyFor({ message: '写人物', album: '故事' }, async (path, data) => {
    if (path === '/api/creator-plan') return { action: 'role' }
    assert.equal(path, '/api/world-coauthor')
    assert.equal(data.type, 'role')
    return { content: '人物草稿' }
  })
  assert.equal(answer, '人物草稿')
  const offline = localChat({ absent: async () => true, call: async () => { throw new Error('ECONNREFUSED') } })
  const { events } = await post(offline, { user_input: '你好' })
  assert.ok(events.error.message.includes('重试'))
  assert.ok(!events.text_delta)
  assert.equal(events.done.error, true)
})
