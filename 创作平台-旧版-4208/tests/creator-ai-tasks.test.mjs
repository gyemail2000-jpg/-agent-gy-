import {beforeEach,test} from 'node:test';
import assert from 'node:assert/strict';
import {submit,save,readPage,generate} from '../public/creator-ai-tasks.js';
import {listBooks,persist} from '../public/assistant-books.js';

class Storage {
  getItem(key){return this[key]??null}
  setItem(key,value){this[key]=value}
}

let thread, calls, album, respond;
let time=Date.now();
beforeEach(t=>{
  t.mock.method(Date,'now',()=>time+=4000);
  thread={space:'kairos',messages:[]};
  album={id:'movie',title:'山野来信',status:'草稿',fields:{}};
  calls=[];
  Object.defineProperty(globalThis,'localStorage',{value:new Storage(),configurable:true});
  Object.assign(globalThis,{
    location:new URL('http://127.0.0.1/homepage?space=kairos'),currentMode:'kairos',
    document:{querySelector:()=>null},kmRecords:()=>[album],
    UploadCatalog:{kairos:{}},uploadFieldList:()=>[{key:'intro',maxLength:150}],
  });
  respond=(req,path)=>{
    assert.equal(path,'/api/world-coauthor');
    return Response.json({title:req.type,content:'草稿 '+calls.length,question:'后来呢？'});
  };
  t.mock.method(globalThis,'fetch',async(path,opts)=>{
    const req=JSON.parse(opts.body);
    calls.push(req);
    return respond(req,path);
  });
});

// The view manages the busy flag while the task functions mutate the shared thread.
async function send(text,{ctx=readPage()||{},skill='',choice=''}={}){
  thread.messages.push({role:'user',text});
  try { await submit(thread,text,ctx,()=>{},skill,choice); }
  finally {thread.busy=''}
}

test('a first episode starts from natural language and writes only on explicit save',async()=>{
  await send('帮我写首集');
  assert.equal(thread.waiting.kind,'brief');
  assert.equal(calls.length,0);
  await send('小裁缝收到一件绣着自己身世的嫁衣。');
  assert.deepEqual(calls.map(r=>r.type),['role','relation','plot']);
  assert.deepEqual(calls.map(r=>r.entries.length),[0,1,2]);
  await send('确认保存');
  assert.equal(calls.length,3);
  assert.equal(Object.keys(localStorage).length,0);
  save(thread);
  const book=listBooks().find(b=>b.id===thread.ref.book);
  assert.equal(book.entries.length,3);
  assert.equal(thread.job,null);
  save(thread);
  assert.equal(listBooks().find(b=>b.id===book.id).entries.length,3);
});

test('rate limit leaves completed steps intact; a restored thread resumes from the failed step',async()=>{
  const success=respond;
  respond=(req,path)=>calls.length===2?Response.json({error:'额度不足'},{status:429}):success(req,path);
  await assert.rejects(send('写第一集，主角是能听见秘密的裁缝。'),/额度不足/);
  assert.equal(thread.job.items.length,1);
  save(thread);
  assert.equal(Object.keys(localStorage).length,0);
  thread=JSON.parse(JSON.stringify(thread));
  thread.job.items[0].content='作者改过的角色';
  await generate(thread,()=>{});
  thread.busy='';
  assert.deepEqual(calls.map(r=>r.type),['role','relation','relation','plot']);
  assert.equal(calls[2].entries[0].content,'作者改过的角色');
  assert.equal(thread.job.items[0].content,'作者改过的角色');
});

test('intro skill asks which draft, then asks for plot, and saves only edited text after approval',async()=>{
  await send('专辑简介',{skill:'intro'});
  assert.equal(thread.waiting.kind,'album');
  await send('第一个');
  assert.equal(thread.waiting.kind,'brief');
  assert.equal(calls.length,0);
  await send('一个航海家收到未来寄来的信。');
  assert.equal(thread.job.album,album.id);
  assert.equal(album.fields.intro,undefined);
  thread.job.items[0].content='手改的一句简介';
  save(thread);
  assert.equal(album.fields.intro,'手改的一句简介');
  assert.equal(album.status,'草稿');
  assert.equal(Object.keys(localStorage).length,0);
});

test('album page context survives an inline follow-up from a different page',async()=>{
  location.href='http://127.0.0.1/kairos/list/edit?cid=movie';
  await send('帮我写这个专辑的简介');
  assert.equal(thread.waiting.kind,'brief');
  assert.equal(thread.waiting.request.album,'movie');
  location.href='http://127.0.0.1/homepage?space=kairos&tool=assistant';
  await send('一个航海家收到未来寄来的信。');
  assert.equal(thread.job.album,'movie');
  album.fields.intro='作者刚改过';
  assert.throws(()=>save(thread),/新的修改/);
  assert.equal(album.fields.intro,'作者刚改过');
  assert.equal(thread.job.items.length,1);
});

test('a named album with punctuation still asks for a plot; 缺钱 is part of the story',async()=>{
  await send('请帮我写《山野来信》的简介。');
  assert.equal(thread.waiting.kind,'brief');
  await send('一个缺钱的裁缝收到一件奇怪的嫁衣。');
  assert.equal(thread.job.action,'intro');
  assert.match(thread.job.brief,/缺钱/);
});

test('verbatim intro edits need no model and still require confirmation',async()=>{
  await send('《山野来信》简介改为：一封旧信带她回到山里。');
  assert.equal(thread.job.items[0].content,'一封旧信带她回到山里。');
  assert.equal(calls.length,0);
  assert.equal(album.fields.intro,undefined);
  save(thread);
  assert.equal(album.fields.intro,'一封旧信带她回到山里。');
});

test('what is missing on a world page checks that world without a model call',async()=>{
  const [book]=listBooks();
  location.search='?space=kairos&tool=assets&world='+book.id;
  await send('还缺什么？');
  assert.deepEqual(calls,[]);
  assert.equal(thread.messages.at(-1).next.book,book.id);
});

test('planner uses title metadata; generation receives the selected entry; stale book cannot be overwritten',async()=>{
  const [book]=listBooks();
  const entry=book.entries[2];
  location.search='?space=kairos&tool=assets&world='+book.id+'&entry='+entry.id;
  const success=respond;
  respond=(req,path)=>path==='/api/creator-plan'?
    Response.json({action:'plot',brief:'加一场雨戏',book:book.title,reply:'',album:''}):success(req,path);
  await send('能让他俩在雨中碰面吗');
  assert.deepEqual(calls[0].books,[book.title]);
  assert.ok(!JSON.stringify(calls[0]).includes(entry.content));
  assert.equal(calls[1].entries[0].title,entry.title);
  await send('改得更克制一点');
  assert.match(calls[2].history.at(-1).content,/草稿 2/);
  assert.equal(thread.job.items[0].content,'草稿 3');
  persist(book);
  assert.throws(()=>save(thread),/世界书已更新/);
  assert.equal(listBooks()[0].entries.length,book.entries.length);
});
