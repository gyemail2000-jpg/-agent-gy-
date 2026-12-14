import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleWorldCoauthor} from '../lib/world-coauthor.mjs';

const origin = 'http://127.0.0.1:4208';
const env = {HY_API_KEY:'test-only', DB:{prepare:()=>({bind:()=>({run:async()=>({meta:{changes:1}})})})}};
const entries = [{type:'lore', title:'三唤归名',content:'由故人唤三声'}];
function request() {
  return new Request(origin+'/api/world-coauthor', {
    method:'POST', headers:{origin, 'Content-Type':'application/json', 'oai-authenticated-user-id':'test'},
    body:JSON.stringify({entries,type:'relation',message:'谁愿意叫他的名字？',model:'hy3'}),
  });
}
test('coauthor uses HY4 and confirmed entries, returning only the draft', async()=>{
  const response = await handleWorldCoauthor(request(),env,async(_,options)=>{
    const body=JSON.parse(options.body);
    assert.equal(body.model,'hy4');
    assert.deepEqual(JSON.parse(body.messages[1].content).entries,entries);
    const content='<think>private</think>{"title":"旧友","content":"她想开口。\n但她没有。","question":"为什么？"}';
    return Response.json({choices:[{message:{content,reasoning_content:'private'}}]});
  });
  assert.deepEqual(await response.json(),{title:'旧友',content:'她想开口。\n但她没有。',question:'为什么？'});
});
test('dialogue and paragraphs in a labelled draft survive unchanged',async()=>{
  const content='【标题】旧友\n【正文】她说："等等"。\n柜台后响起了铃声。\n【追问】谁来了？';
  const res=await handleWorldCoauthor(request(),env,async()=>Response.json({choices:[{message:{content}}]}));
  assert.deepEqual(await res.json(),{title:'旧友',content:'她说："等等"。\n柜台后响起了铃声。',question:'谁来了？'});
});
test('unfinished responses are rejected without returning raw text',async()=>{
  const response=await handleWorldCoauthor(request(),env,async()=> Response.json({
    choices:[{finish_reason:'length',message:{content:'private'}}],
  }));
  assert.equal(response.status,502);
  assert.ok(!(await response.text()).includes('private'));
});
