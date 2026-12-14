import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { createHy4, paced } from './hy4-client.mjs'
import { localChat } from './local-creator-agent.mjs'

const reply = content => Response.json({ choices: [{ message: { content } }] })
const signal = new AbortController().signal
const ok = () => Promise.resolve(reply('OK'))
const origin = 'http://127.0.0.1:3000'

function clock() {
  let time = 0
  const now = () => time
  return { now, schedule: paced({ now, wait: async delay => { time += delay } }) }
}

test('pace bursts, honor Retry-After, cancel queued jobs and recover after errors', async () => {
  const { now, schedule } = clock()
  const times = []
  const cancelled = new AbortController()
  const send = () => { times.push(now()); return ok() }
  const jobs = [
    schedule(send, signal),
    schedule(send, cancelled.signal),
    schedule(() => {
      times.push(now())
      return times.length === 2 ? new Response('', {status:429,headers:{'Retry-After':'6'}}) : ok()
    },signal),
    schedule(send, signal),
  ]
  cancelled.abort()
  const completed = await Promise.allSettled(jobs)
  assert.deepEqual(completed.map(v => v.status), ['fulfilled','rejected','fulfilled','fulfilled'])
  assert.deepEqual(times, [0, 3200, 9200, 12400])
  let attempts = 0
  await assert.rejects(schedule(() => { attempts++; throw Error('offline') },signal), /offline/)
  assert.equal(attempts,1)
  await schedule(send,signal)
})

test('throttling is bounded and a long retry delay stops new calls', async () => {
  const {schedule} = clock()
  let attempts = 0
  const limited = () => {attempts++; return new Response('',{status:429})}
  await assert.rejects(schedule(limited,signal), /限流/)
  assert.equal(attempts,2)
  await assert.rejects(schedule(()=>new Response('',{status:429,headers:{'Retry-After':'600'}}),signal),/600 秒/)
  await assert.rejects(schedule(limited,signal), /600 秒/)
  assert.equal(attempts,2)
})

function fixture() {
  const sent = []
  const {schedule} = clock()
  const hy = createHy4({token:'',schedule,fetcher:async (url,options) => {
    assert.equal(url, 'https://tokenlink.woa.com/openapi/v1/chat/completions')
    assert.equal(options.redirect, 'error')
    if (options.headers.Authorization !== 'Bearer test-only') return new Response('sensitive upstream text',{status:401})
    const {model,messages} = JSON.parse(options.body)
    assert.equal(model,'hy4')
    sent.push(messages)
    return reply(sent.length === 1 ? 'OK' : '虚构角色')
  }})
  const handler = localChat({absent:async()=>true,hy,call:()=>assert.fail('must not call 4208')})
  return { handler, sent }
}

async function request(handler, action, body, source=origin) {
  const req = Object.assign(Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []), {
    method:body?'POST':'GET',url:'/api/agent/'+action,socket:{remoteAddress:'127.0.0.1'},
    headers:{host:'127.0.0.1:3000',origin:source,'content-type':'application/json'},
  })
  const res = {
    status:0, data:'', once(){}, writeHead(status,headers){this.status=status;this.headers=headers;return this},
    write(text){this.data+=text},end(text=''){this.data+=text},
  }
  await handler(req,res,()=>assert.fail('wrong middleware'))
  return res
}

test('connection requires same-origin validation and never echoes, logs or replaces a key on failure', async () => {
  const {handler,sent} = fixture()
  const get = await request(handler,'setup')
  assert.match(get.data,/type="password"/)
  assert.equal(get.headers['Cache-Control'],'no-store')
  assert.match(get.headers['Content-Security-Policy'],/frame-ancestors 'none'/)
  assert.equal((await request(handler,'setup',{token:'test-only'},'https://other.invalid')).status,403)
  assert.equal(sent.length,0)
  assert.equal(JSON.parse((await request(handler,'profiles')).data).ok,false)
  const valid = await request(handler,'setup',{token:'test-only'})
  assert.deepEqual(JSON.parse(valid.data),{ok:true})
  const denied = await request(handler,'setup',{token:'not-valid'})
  assert.equal(denied.status,400)
  assert.doesNotMatch(denied.data,/not-valid|sensitive/)
  assert.doesNotMatch((await request(handler,'setup')).data,/test-only/)
  assert.equal(JSON.parse((await request(handler,'profiles')).data).mode,'direct-hy4')
  assert.match((await request(handler,'converse',{user_input:'写个人物'})).data,/虚构角色/)
})

test('one upstream call per turn, session continuity, no legacy or fake responses', async () => {
  const {handler,sent} = fixture()
  await request(handler,'setup',{token:'test-only'})
  const first = await request(handler,'converse',{user_input:'给小镇修钟人取名',page_context:{albumTitle:'纸船来信',albumIntro:'邮局门口的钟慢了'}})
  const id = first.data.match(/"session_id":"(local-[^"]+)"/)[1]
  assert.match(first.data,/event: text_done/)
  assert.equal(sent.length,2)
  assert.match(sent[1].at(-1).content,/邮局门口/)
  const second = await request(handler,'converse',{user_input:'继续',session_id:id,page_context:{attachments:[{kind:'text',contentText:'修钟人叫阿七'}]}})
  assert.match(second.data,new RegExp(id))
  assert.equal(sent.length,3)
  assert.equal(sent[2][1].content,'给小镇修钟人取名')
  assert.match(sent[2].at(-1).content,/阿七/)
  const pdf = await request(handler,'converse',{user_input:'看看',page_context:{attachments:[{type:'application/pdf'}]}})
  assert.match(pdf.data,/event: error/)
  assert.doesNotMatch(pdf.data,/event: text_delta/)
  assert.equal(sent.length,3)
})

