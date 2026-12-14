import {beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {activeJobs, adopt, adoptPack, listBooks, persist, propose} from '../public/assistant-books.js';

class Storage {
  getItem(key){ return this[key] ?? null; }
  setItem(key,value){ this[key] = value; }
}
const draft = {title:'最后一封信',content:'信里夹着一枚铜铃舌。',question:'是谁寄来的？'};
beforeEach(()=>{
  Object.defineProperty(globalThis,'localStorage',{value:new Storage(),configurable:true});
  globalThis.currentMode = 'kairos';
  activeJobs.clear();
});

test('a new idea is saved only on adoption and belongs to its space',async t=>{
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,'/api/world-coauthor');
    const req = JSON.parse(options.body);
    assert.deepEqual(req.entries,[]);
    assert.equal(req.message,'一个邮差');
    return Response.json(draft);
  });
  const result = await propose(null,'plot','一个邮差');
  assert.equal(Object.keys(localStorage).length,0);
  const {book,entry} = adopt(null,'plot','一个邮差',result);
  assert.deepEqual(listBooks()[0],book);
  assert.equal(book.seed,'一个邮差');
  assert.equal(book.entries[0].id,entry.id);
  globalThis.currentMode = 'self';
  assert.deepEqual(listBooks().map(b=>b.id),['harbor']);
  assert.throws(()=>adopt(book,'plot','再写一幕',draft),/创作空间/);
});

test('agent revises only its selected draft and preserves pending work in the world editor',async t=>{
  const [book] = listBooks();
  book.proposal = {content:'未确认的独立草稿'};
  persist(book);
  const focus = book.entries[2];
  t.mock.method(globalThis,'fetch',async (_,options)=>{
    const context = JSON.parse(options.body);
    assert.equal(context.entries[0].title,focus.title);
    assert.ok(!options.body.includes(book.proposal.content));
    assert.match(context.history.at(-1).content,/上一版/);
    return Response.json(draft);
  });
  const result=await propose(book,'plot','换个结尾',{title:'记事',content:'上一版'},focus.id);
  assert.deepEqual(listBooks(),[book]);
  const {book:next,entry}=adopt(book,'plot','换个结尾',result,focus.id);
  assert.deepEqual(listBooks(),[next]);
  assert.deepEqual(next.proposal,book.proposal);
  assert.deepEqual(entry.links,[focus.id]);
  assert.throws(()=>adopt(book,'plot','另一窗口',draft),/另一个窗口/);
  assert.deepEqual(listBooks(),[next]);
});

test('failed requests, missing references and concurrent editor jobs never save',async t=>{
  const [book]=listBooks();
  t.mock.method(globalThis,'fetch',async()=>Response.json({error:'AI 共创尚未配置。'},{status:503}));
  await assert.rejects(propose(book,'role','新角色'),/尚未配置/);
  assert.throws(()=>adopt(book,'role','新角色',draft,'missing'),/参考词条/);
  activeJobs.set(book.key,book);
  assert.throws(()=>adopt(book,'role','新角色',draft),/正在生成/);
  assert.equal(Object.keys(localStorage).length,0);
});

test('a pack is validated and stored in one revision with links in both directions',()=>{
  const items=[{...draft,title:'女孩',type:'role'}, {...draft,title:'旧友',type:'relation'},
    {...draft,type:'plot'}];
  assert.throws(()=>adoptPack(null,'邮差',[...items,{...items[0],title:''}]),/标题/);
  assert.equal(Object.keys(localStorage).length,0);
  const {book,entry}=adoptPack(null,'邮差',items);
  assert.equal(book.rev,1);
  assert.equal(book.title,entry.title);
  assert.equal(book.title,draft.title);
  assert.deepEqual(listBooks()[0],book);
  for (const row of book.entries) {
    assert.deepEqual(row.links,book.entries.filter(other=>other!==row).map(other=>other.id));
  }
});
