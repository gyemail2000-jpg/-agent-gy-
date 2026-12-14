import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const app=(await import(pathToFileURL(path.resolve('dist/server/index.js')).href)).default
const base='https://site.invalid'
const is4208=process.cwd().includes('4208')
const call=async(path,key,body,origin=base)=>app.fetch(new Request(base+path,body?{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({provider:'deepseek',deepseekKey:key,payload:body})}:{}),{})
let count=0
const fake='sk-'+crypto.randomUUID(),second='sk-'+crypto.randomUUID()
globalThis.fetch=async(url,init)=>{
 count++
 assert.equal(url,'https://api.deepseek.com/chat/completions')
 assert.equal(init.redirect,'manual')
 const {messages,model,thinking,reasoning_effort,stream}=JSON.parse(init.body)
 assert.equal(model,'deepseek-flash')
 assert.equal(thinking.type,'disabled')
 assert.equal(reasoning_effort,undefined)
 assert.equal(stream,false)
 assert.ok(!init.body.includes(fake)&&!init.body.includes(second))
 const contents=messages.at(-1).content
 const check=contents.includes('检查')
 if(!check)assert.equal(init.headers.Authorization,'Bearer '+(contents.includes('访客一')?fake:second))
 assert.equal(contents.includes(fake),false)
 if(init.headers.Authorization==='Bearer sk-test-invalid')return Response.json({error:{message:'内部消息'}},{status:401})
 if(contents.includes('模拟规划'))return Response.json({choices:[{message:{content:'【动作】chat【世界书】【专辑】【要求】【回复】规划完成'}}]})
 if(contents.includes('模拟共创'))return Response.json({choices:[{message:{content:'【标题】第一章【正文】暮色将至【追问】接下来呢？'}}]})
 return Response.json({choices:[{message:{content:check?'OK':'模拟回复'}}]})
}
const setup='/api/agent/setup', chat='/api/agent/converse'
const req={user_input:'访客一 这个榜单哪些对我有价值',page_context:{currentStep:'综合榜'}}
assert.equal((await call(setup,fake,{},'https://evil.invalid')).status,403)
assert.match(await (await call(chat,null,req)).text(),/连接 AI/)
assert.equal(count,0)
assert.equal((await (await call(setup,fake,{})).json()).ok,true)
assert.match(await (await call(chat,null,req)).text(),/连接 AI/)
assert.equal(count,1)
const stale=await app.fetch(new Request(base+setup,{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:JSON.stringify({credential:fake,payload:{}})}),{})
assert.equal(stale.status,409)
assert.equal(count,1)
const invalid=await call(setup,'sk-test-invalid',{})
assert.equal(invalid.status,401)
assert.doesNotMatch(await invalid.text(),/内部消息/)
await Promise.all([fake,second].map(async(token,i)=>{
 const result=await call(chat,token,{...req,user_input:i?'访客二':req.user_input})
 assert.equal(result.status,200)
 const payload=await result.text()
 assert.match(payload,/event: meta[\s\S]+event: text_delta[\s\S]+模拟回复[\s\S]+event: done/)
 assert.ok(!payload.includes(token))
}))
assert.equal(count,4)
const home=await call(is4208?'/homepage?space=kairos':'/')
assert.match(await home.text(),/huolong-visitor.js/)
if(is4208){
 assert.equal((await call('/')).status,302)
 assert.match(await (await call('/agent-workspace/')).text(),/\/agent-workspace\/assets\//)
 assert.equal((await (await call('/api/knot')).json()).enabled,false)
 assert.equal((await call('/api/creator-plan',null,{})).status,401)
 assert.equal((await call('/api/world-coauthor',null,{})).status,401)
 assert.equal((await (await call('/api/agent',fake,{model:'hy4',messages:[{role:'user',content:'访客一'}]})).json()).model,'deepseek-flash')
 assert.equal((await (await call('/api/creator-plan',fake,{message:'访客一 模拟规划'})).json()).reply,'规划完成')
 assert.equal((await (await call('/api/world-coauthor',fake,{type:'lore',message:'访客一 模拟共创'})).json()).title,'第一章')
}
assert.equal(fs.existsSync('dist/client/huolong-visitor.js'),true)
const realMock=globalThis.fetch
for(const [status,upstream,expected,kind] of [
  [401,'invalid_api_key',401,'key_rejected'],
  [401,'token_expired',401,'key_rejected'],
  [403,'other',403,'access_denied'],
  [402,'insufficient_balance',402,'insufficient_balance'],
  [429,'rate_limit',429,'rate_limit'],
  [401,'',502,'gateway'],
  [302,null,502,'gateway'],
  [401,null,502,'gateway'],
  [200,null,502,'gateway']
]){
  globalThis.fetch=async()=>upstream===''?new Response(null,{status}):upstream?Response.json({error:{code:upstream,message:'internal '+fake}},{status}):new Response('<html>'+fake+'</html>',{status,headers:{'Content-Type':'text/html'}})
  const res=await call(setup,fake,{})
  const resp=await res.text()
  assert.equal(res.status,expected)
  assert.equal(JSON.parse(resp).code,kind)
  assert.ok(!resp.includes(fake)&&!resp.includes('internal'))
}
globalThis.fetch=realMock
console.log('OK. Classified upstream failures with no raw error reflection.')
console.log('OK. Entry, auth, concurrent visitors, redaction, SSE and routing.')
