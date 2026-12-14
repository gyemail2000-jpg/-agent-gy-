// Run with node --test work/分享版发布/verify-visitor.mjs. No network or browser profile.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {Script} from 'node:vm'

const script = new Script(readFileSync(new URL('./visitor.js', import.meta.url), 'utf8'), {filename:'visitor.js'})
const first = 'sk-synthetic-visitor-one-000000000000000'
const second = 'sk-synthetic-visitor-two-000000000000000'
const setup = '/api/agent/setup', chat = '/api/agent/converse'
const sse = 'event: meta\ndata: {"session_id":"test"}\n\nevent: text_delta\ndata: {"content":"模拟回复"}\n\nevent: done\ndata: {}\n\n'

function browser() {
  const nodes = new Map(), calls = [], events = {}
  function q(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      open:false, style:{}, textContent:'', value:'', focus(){}, select(){}, toggleAttribute(){},
      querySelector:q, attachShadow(){return {querySelector:q}},
      showModal(){this.open=true},
      close(){if(this.open){this.open=false;queueMicrotask(()=>this.onclose?.())}},
      addEventListener(name, fn){this['on'+name]=fn}
    })
    return nodes.get(selector)
  }
  const location = new URL('http://127.0.0.1:13130/')
  const window = {
    location, addEventListener(name,fn){events[name]=fn},
    async fetch(path, init) {
      const {deepseekKey:credential,payload,provider} = JSON.parse(init.body)
      assert.equal(provider,'deepseek')
      assert.ok(!Object.hasOwn(JSON.parse(init.body),'credential'))
      calls.push({path,credential,payload,headers:init.headers,cache:init.cache,redirect:init.redirect})
      if (path === setup) return [first,second].includes(credential)
        ? Response.json({ok:true,provider:'deepseek'})
        : Response.json({ok:false,error:'模拟鉴权失败'},{status:401})
      if (path === chat) return new Response(sse,{headers:{'content-type':'text/event-stream'}})
      throw Error('Unexpected request')
    }
  }
  window.parent = window
  const document = {body:{append(){}}, createElement:q, querySelector:()=>null, readyState:'complete'}
  script.runInNewContext({
    window, document, location, URL, Response, AbortController, AbortSignal,
    setTimeout:fn=>queueMicrotask(fn), MutationObserver:class {observe(){}}
  })
  return {
    q, calls, open:()=>q('button').onclick(), leave:()=>events.pagehide(),
    connected:()=>window.huolongSend.connected(),
    ask:()=>window.fetch(chat,{method:'POST',body:JSON.stringify({session_id:'test',user_input:'测试问题'})}),
    submit:async value=>{
      q('input').value=value
      q('input').oninput?.({target:q('input')})
      await q('form').onsubmit({preventDefault(){}})
    }
  }
}

for (const [label, value] of [
  ['plain',first],
  ['Bearer','Bearer '+first],
  ['Authorization','Authorization: Bearer '+first],
  ['quoted','"'+first+'"'],
  ['quoted header','“Authorization： Bearer \''+first+'\'”'],
  ['zero width','\ufeff'+first.slice(0,9)+'\u200b'+first.slice(9)+' ']
]) test('setup and resume pending chat, '+label, async()=>{
  const b=browser(), answer=b.ask()
  assert.equal(b.q('dialog').open,true)
  assert.equal(b.calls.length,0)
  await b.submit(value)
  assert.equal(b.connected(),true)
  assert.equal(b.q('input').value,'')
  assert.match(await (await answer).text(),/模拟回复/)
  assert.deepEqual(b.calls.map(r=>r.path),[setup,chat])
  for(const r of b.calls){
    assert.equal(r.credential,first)
    assert.equal(r.cache,'no-store')
    assert.equal(r.redirect,'error')
    assert.ok(!JSON.stringify([r.headers,r.payload]).includes(first))
  }
})

test('masked and empty input rejected before fetch',async()=>{
  const b=browser()
  b.open()
  for (const value of ['tokenlink-demo-only','sk-xyz***********xyz','sk-xyz••••••••xyz','sk-xyz...xyz','Bearer','    ','x'.repeat(2049),'one two','https://example.invalid/']){
    await b.submit(value)
    assert.equal(b.calls.length,0)
    assert.equal(b.connected(),false)
    assert.equal(b.q('dialog').open,true)
  }
})

test('repeated submission during verification sends only one request',async()=>{
  const b=browser()
  b.open()
  await Promise.all([b.submit(first),b.submit(first)])
  assert.equal(b.connected(),true)
  assert.deepEqual(b.calls.map(r=>r.path),[setup])
})

test('retry failed verification without losing or duplicating the pending chat', async()=>{
  const b=browser(), answer=b.ask()
  await b.submit('sk-synthetic-invalid-0000000000000000')
  assert.equal(b.connected(),false)
  assert.equal(b.q('dialog').open,true)
  assert.ok(b.q('output').textContent)
  assert.equal(b.q('[type=submit]').disabled,false)
  assert.deepEqual(b.calls.map(r=>r.path),[setup])
  await b.submit(first)
  assert.equal(b.connected(),true)
  assert.match(await (await answer).text(),/模拟回复/)
  assert.deepEqual(b.calls.map(r=>r.path),[setup,setup,chat])
})

test('switch credentials, clear history, disconnect, cancel, leave',async()=>{
  const b=browser()
  b.open()
  await b.submit(first)
  await b.ask()
  await b.ask()
  assert.equal(b.calls.at(-1).payload.recent.length,2)
  b.open()
  await b.submit(second)
  await b.ask()
  assert.equal(b.calls.at(-1).credential,second)
  assert.deepEqual(b.calls.at(-1).payload.recent,[])
  b.open()
  b.q('#off').onclick()
  await Promise.resolve()
  assert.equal(b.connected(),false)
  const before=b.calls.length, pending=b.ask()
  b.q('#cancel').onclick()
  assert.match(await (await pending).text(),/event: error/)
  assert.equal(b.calls.length,before)
  b.open()
  await b.submit(second)
  assert.equal(b.connected(),true)
  b.leave()
  assert.equal(b.connected(),false)
})
