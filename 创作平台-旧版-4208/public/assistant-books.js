import {example} from './world-example.js';

export const labels = {lore:'世界观', role:'人物', relation:'人物关系', plot:'剧情'};

export const prefix = () => 'ip-world:1:'+currentMode+':';

export const activeJobs = new Map();

export function listBooks() {
  const books = Object.keys(localStorage).filter(k => k.startsWith(prefix()))
    .map(k => JSON.parse(localStorage.getItem(k))).filter(Boolean)
    .sort((a,b) => b.updated - a.updated);
  if (!books.some(b => b.id === example.id)) {
    books.push({...structuredClone(example),key:prefix()+example.id,history:[]});
  }
  return books;
}

export function persist(book) {
  const latest = JSON.parse(localStorage.getItem(book.key));
  if ((latest?.rev||0)!==(book.rev||0)) throw Error('另一个窗口更新了这本书，请复制当前修改后刷新。');
  const data = {...book,updated:Date.now(),rev:(book.rev||0)+1};
  localStorage.setItem(book.key, JSON.stringify(data));
  Object.assign(book,data);
}

export function related(book, entry) {
  return book.entries.filter(e=>e!==entry &&
    (entry.links?.includes(e.id)||e.links?.includes(entry.id)||entry.content.includes(e.title)||e.content.includes(entry.title)));
}

function modelInput(book, type, message, focus, previous){
  const history=book.history.slice(-6).map(({role,content})=>({role,content:content.slice(0,480)}));
  if(previous)history.push({role:'assistant',content:'待修改草稿：'+previous.title+'\n'+previous.content.slice(0,2400)});
  const context=focus?[focus,...related(book,focus),...book.entries.slice().reverse()]:book.entries.slice().reverse();
  const entries=[...new Set(context)].slice(0,16).map(({type,title,content},i)=>({type,title,content:content.slice(0,i===0?2400:690)}));
  return {worldTitle:book.title,seed:book.seed,entries,history,type,
    message:(focus?'围绕词条《'+focus.title+'》。':'') + (previous?'重新起草。':'') + message};
}

function checkContext(book, type, message, focusId) {
  if (book && book.key !== prefix()+book.id) throw Error('创作空间已切换，请重新选择世界书。');
  if (!Object.hasOwn(labels,type)) throw Error('请选择词条类型。');
  if (!message?.trim() || message.length > 3000) throw Error('请将创作想法控制在 1 至 3000 字。');
  if (!focusId) return;
  const focus = book?.entries.find(e => e.id === focusId);
  if (!focus) throw Error('找不到参考词条，请重新选择。');
  return focus;
}

function cleanDraft(value) {
  const title = value?.title?.trim();
  const content = value?.content?.trim();
  if (!title || title.length > 100 || !content || content.length > 3000) {
    throw Error('请填写标题与正文，标题限 100 字，正文限 3000 字。');
  }
  return {title,content,question:value.question?.trim() || ''};
}

// Only the explicitly supplied suggestion is revised. A pending draft from
// the book editor must not silently become part of an assistant request.
export async function propose(book, type, message, previous, focusId) {
  const focus = checkContext(book,type,message,focusId);
  const context = book || {title:'',seed:'',entries:[],history:[]};
  const payload = modelInput(context,type,message.trim(),focus,previous);
  let response, data;
  try {
    response = await fetch('/api/world-coauthor',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload),signal:AbortSignal.timeout(110000),
    });
    data = await response.json();
  } catch (e) {
    throw Error(e.name === 'TimeoutError' ? '生成超时，请重试。' : '暂时无法连接共创服务，请稍后重试。');
  }
  if (!response.ok) throw Error(data.error || '生成失败，请重试。');
  if (!data?.question?.trim()) throw Error('未生成完整草稿，请重试。');
  return cleanDraft(data);
}

export function adopt(book, type, message, result, focusId) {
  return adoptPack(book,message,[{...result,type}],focusId);
}

export function adoptPack(book, message, items, focusId) {
  if (!items.length) throw Error('没有可收录的词条。');
  const drafts = items.map(item => {
    checkContext(book,item.type,message,focusId);
    return {...cleanDraft(item),type:item.type};
  });
  if (book && activeJobs.has(book.key)) throw Error('这本世界书正在生成草稿，请稍后收录。');
  if (!book) {
    const id = crypto.randomUUID();
    const title = (drafts.find(d => d.type === 'plot') || drafts[0]).title;
    book = {id,key:prefix()+id,title,seed:message.trim(),entries:[],history:[]};
  }
  const ids = drafts.map(()=>crypto.randomUUID());
  const entries = drafts.map(({type,title,content},i) => ({
    id:ids[i],type,title,content,links:[focusId,...ids].filter(id => id && id!==ids[i]),
  }));
  const entry = entries.at(-1);
  const next = {...book,entries:[...book.entries,...entries],history:[...book.history,
    {role:'user',content:message.trim(),type:entry.type},
    ...entries.map((row,i)=>({role:'assistant',entryId:row.id,
      content:'已收录《'+row.title+'》。'+(drafts[i].question?'\n'+drafts[i].question:'')})),
  ]};
  try {
    persist(next);
  } catch (e) {
    if (e.name === 'QuotaExceededError') throw Error('浏览器存储空间不足，草稿未收录。');
    throw e;
  }
  return {book:next,entry};
}

