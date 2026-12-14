import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleCreatorPlan} from '../lib/creator-plan.mjs';
import {discussions} from '../public/creator-ai-topics.js';

const origin='http://127.0.0.1:4208';
const env=(changes=1)=>({HY_API_KEY:'test-only',DB:{prepare:()=>({bind:()=>({run:async()=>({meta:{changes}})})})}});
const input={message:'附近的船也消失了',context:'世界书：雾岛',books:['雾岛'],
  history:[{role:'assistant',content:'接下来发生什么事？'}]};
const request=(body=input,headers={})=>new Request(origin+'/api/creator-plan',{
  method:'POST',headers:{origin,'Content-Type':'application/json','oai-authenticated-user-id':'local',...headers},
  body:JSON.stringify(body),
});
const reply=(content,finish_reason='stop')=>Response.json({choices:[{
  finish_reason,message:{content,reasoning_content:'private'}
}]});
const text=(action,book='',reply='')=>'【动作】'+action+'\n【世界书】'+book+'\n【专辑】\n【要求】让附近的船消失\n【回复】'+reply;

test('planner sends only known context fields and fixes the model',async()=>{
  const res=await handleCreatorPlan(request({...input,model:'hy3',uid:4}),env(),(_,options)=>{
    const body=JSON.parse(options.body);
    assert.equal(body.model,'hy4');
    assert.deepEqual(JSON.parse(body.messages[1].content),{...input,albums:[]});
    return reply('<think>private</think>'+text('plot','雾岛'));
  });
  assert.deepEqual(await res.json(),{action:'plot',brief:'让附近的船消失',book:'雾岛',album:'',reply:''});
});
test('unknown targets require clarification; asks contain no executable action',async()=>{
  for(const content of [text('role','森林'),text('ask','雾岛','主角想去哪里？')]){
    const res=await handleCreatorPlan(request(),env(),()=>reply(content));
    const answer=await res.json();
    assert.equal(answer.action,'ask');
    assert.equal(answer.book,'');
    assert.ok(answer.reply.includes('？'));
  }
});
test('a suggested discussion about a book cannot start a draft', async () => {
  const [{prompt}] = discussions({book:'island', label:'世界书 · 雾岛'});
  assert.match(prompt, /雾岛/);
  const response = await handleCreatorPlan(request({...input, message:prompt}), env(),
    () => reply(text('plot', '雾岛')));
  assert.equal((await response.json()).action, 'ask');
});
test('rejects arbitrary actions, unfinished reasoning and truncated plans',async()=>{
  for(const [content,finish] of [[text('publish')],[text('constructor')],['<think>private'],[text('plot'),'length']]){
    const res=await handleCreatorPlan(request(),env(),()=>reply(content,finish));
    assert.equal(res.status,502);
    assert.ok(!(await res.text()).includes('private'));
  }
});
test('checks origin, input schema, availability and shared quota before fetching',async()=>{
  for(const [req,cfg,status] of [
    [request(input,{origin:'https://example.org'}),env(),403],
    [request(input,{'oai-authenticated-user-id':''}),env(),401],
    [request({...input,books:[{name:'broken'}]}),env(),400],
    [request({...input,history:[{role:'system',content:'broken'}]}),env(),400],
    [request(),{},503], [request(),env(0),429],
  ]){
    const res=await handleCreatorPlan(req,cfg,()=>assert.fail('unexpected fetch'));
    assert.equal(res.status,status);
  }
});
