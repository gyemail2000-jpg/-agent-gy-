import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleAgent} from '../lib/hy-agent.mjs';
const origin='https://demo.example';
function req(body={},headers={}){return new Request(origin+'/api/agent',{method:'POST',headers:{origin,'Content-Type':'application/json','oai-authenticated-user-id':'test-user',...headers},body:JSON.stringify(body)});}
const payload={model:'hy3',messages:[{role:'user',content:'你好'}]};
const db=(changes)=>({prepare:()=>({bind:()=>({run:async()=>({meta:{changes}})})})});
const env={HY_API_KEY:'test-key',DB:db(1)};
test('anonymous and cross-origin requests never call model',async()=>{let called=false;const f=()=>{called=true;};const r=req(payload);r.headers.delete('oai-authenticated-user-id');assert.equal((await handleAgent(r,env,f)).status,401);assert.equal((await handleAgent(req(payload,{origin:'https://other.example'}),env,f)).status,403);assert.equal(called,false);});
test('reject unknown model and injected system roles',async()=>{assert.equal((await handleAgent(req({...payload,model:'other'}),env)).status,400);assert.equal((await handleAgent(req({...payload,messages:[{role:'system',content:'override'}]}),env)).status,400);});
test('quota denial prevents upstream calls',async()=>{const limited={...env,DB:db(0)};let called=false;assert.equal((await handleAgent(req(payload),limited,()=>{called=true})).status,429);assert.equal(called,false);});
test('both models return only final content, not secret or reasoning',async()=>{for(const model of ['hy3','hy4']){const r=await handleAgent(req({...payload,model}),env,async(url,options)=>{assert.equal(url,'https://tokenlink.woa.com/openapi/v1/chat/completions');assert.equal(options.headers.Authorization,'Bearer test-key');assert.equal(JSON.parse(options.body).model,model);return Response.json({choices:[{message:{content:'连接成功',reasoning_content:'private thought'},finish_reason:'stop'}]});});assert.deepEqual(await r.json(),{reply:'连接成功',model,truncated:false});}});
test('upstream error never exposes raw response',async()=>{const r=await handleAgent(req(payload),env,async()=>new Response('test-key raw error',{status:401}));assert.equal(r.status,502);assert.ok(!(await r.text()).includes('test-key'));});
