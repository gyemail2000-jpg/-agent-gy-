import {labels, prefix, persist, related, activeJobs, listBooks} from './assistant-books.js';
import { example } from './world-example.js';

const directions = {
  lore:'定一条世界规则', role:'创造一个人物', relation:'建立人物关系', plot:'推进下一场戏'
};
const query = () => new URLSearchParams(location.search);
const url = (extra={}) => '/homepage?' + new URLSearchParams({space:currentMode,tool:'assets',...extra});
const html = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const btn = (action,label,cls='',id='') =>
  `<button type="button" class="${cls}" data-w-action="${action}" data-id="${html(id)}">${label}</button>`;
const drafts = new Map();
let state;

const activeBook = () => document.querySelector('.wb-editor') && state?.book;
const focusEntry = () => state.book.entries.find(e=>e.id===state.focus);
const draftKey = () => prefix() + 'start:' + (query().get('inspiration') || '');

function bookshelf() {
  const books = listBooks();
  const inspiration=query().get('inspiration');
  const ideas=query().get('ideas');
  const draft=drafts.get(draftKey())||{type:'plot',seed:inspiration?
    inspiration.slice(0,80)+'。'+(ideas?'可参考的创意有'+ideas.slice(0,160)+'。':''):''};
  return `<div class="wb-shelf">
    <form class="wb-start">
      <div class="wb-intro">
        <h1>新建世界书</h1>
        <p>从一个故事或角色出发，和 AI 逐步写出这个世界的百科。</p>
        <div class="wb-seedbox">
          <div class="wb-seeds">${['plot','role'].map((id,i)=>`<label><input name="type" type="radio" value="${id}" ${draft.type===id?'checked':''}><span>${i?'从角色开始':'从故事开始'}</span></label>`).join('')}</div>
          <textarea name="seed" aria-label="创作起点" required maxlength="3000" placeholder="${placeholder(draft.type)}">${html(draft.seed)}</textarea>
          <div class="wb-row">${btn('inspire','换个灵感','wb-link')}<button class="wb-primary">开始共创 →</button></div>
        </div>
      </div>
    </form>
    <div class="wb-row wb-shelf-title"><h2>我的世界书</h2><a href="${url({library:1})}">素材库与分镜 ›</a></div>
    <div class="wb-books">${books.map(book=>`<a href="${url({world:book.id})}" class="wb-book">
      ${book.id===example.id?'<img src="/assets/world-harbor.webp" alt="">':`<i>${html(Array.from(book.title)[0])}</i>`}
      <div><h3>${html(book.title)}</h3><p>${html(book.seed)}</p><small>${book.id===example.id?'示例 · ':''}${book.entries.length} 个词条${book.proposal?' · 有待收录草稿':''}</small></div>
    </a>`).join('')}</div>
    <p class="wb-note">世界书按创作空间保存在当前浏览器。</p>
  </div>`;
}
const ideas = {
  plot:['海边小镇的邮局收到一封明天才会寄出的信。','全城停电的夜晚，一座废弃的电影院开始放映失踪者的记忆。','一位史官发现，他删掉的每一个字都会改变昨天。'],
  role:['林汐，能听见信封里心跳声的邮差。','一位只为陌生人画像，却从来记不住面孔的画师。','阿砚，掌管失物招领处的少年，想找回自己的名字。']
};
const placeholder = type => '比如，'+ideas[type][0];

function directory(book) {
  const row = entry=>btn('focus',html(entry.title),state.focus===entry.id?'current':'',entry.id);
  return `<div class="wb-directory">
    <div class="wb-row"><b>世界书目录</b>${state.preview?'':btn('new','＋ 词条','wb-link')}</div>
    <input type="search" placeholder="搜索词条" aria-label="搜索词条" data-w-search>
    ${row({id:'',title:'世界概览'})}
    ${Object.entries(labels).map(([key,name])=>{
      const group=book.entries.filter(e=>e.type===key);
      return `<details open><summary>${name} <small>${group.length}</small></summary>
        ${group.map(row).join('') || (state.preview?'':btn('direction','＋ '+directions[key],'wb-empty',key))}</details>`;
    }).join('')}
    <p data-w-empty hidden>没有匹配的词条</p>
  </div>`;
}
function prose(book, entry) {
  // Turn references to other titles into links without interpreting author text as HTML.
  const names=related(book,entry).filter(e=>entry.content.includes(e.title)).sort((a,b)=>b.title.length-a.title.length);
  if(!names.length)return html(entry.content);
  const regex = new RegExp('('+names.map(e=>e.title.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('|')+')','g');
  return entry.content.split(regex).map((s,i)=>i%2 ? btn('focus',html(s),'wb-ref',names.find(e=>e.title===s).id) : html(s)).join('');
}
function article(book) {
  const entry=focusEntry();
  const links=entry?related(book,entry):book.entries;
  const cover=book.id===example.id && (!entry||entry===book.entries[0]);
  return `<article class="wb-paper">
    <div class="wb-row"><span>${entry?labels[entry.type]:'世界概览'}</span>
      ${state.preview?'':btn(entry?'edit':'rename',entry?'编辑词条':'编辑简介','wb-link')}</div>
    ${cover?'<img class="wb-scene" alt="雾港与灯塔" src="/assets/world-harbor.webp">':''}
    <h1>${html(entry?.title||book.title)}</h1>
    <div class="wb-prose">${entry?prose(book,entry):html(book.seed)}</div>
    ${links.length?`<h3>${entry?'关联词条':'已收录词条'}</h3>
      <div class="wb-related">${links.map(e=>btn('focus',`<small>${labels[e.type]}</small> ${html(e.title)} ↗`,'',e.id)).join('')}</div>`:''}
    ${!state.preview && entry?btn('continue','围绕这条设定继续创作 →','wb-link wb-continue'):''}
    ${state.preview?'':archive(book)}
  </article>`;
}
function archive(book){
  const proposal=book.proposal;
  return `${proposal?`<section class="wb-proposal">
    <small>待收录草稿 · ${labels[proposal.type]}${proposal.demo?' · 示例建议':''}</small>
    <h3>${html(proposal.title)}</h3><p>${html(proposal.content)}</p>
    <div class="wb-actions">${btn('adopt','收录词条','wb-primary')+btn('revise','编辑后收录')+btn('discard','放弃')}</div>
    </section>`:''}
    ${book.history.length?`<details class="wb-archive"><summary>世界书创作记录</summary>
    ${book.history.map(msg=>`<div class="wb-msg ${html(msg.role)}">${html(msg.content)}${msg.entryId&&book.entries.some(e=>e.id===msg.entryId)?btn('focus','查看词条 ›','wb-link',msg.entryId):''}</div>`).join('')}
    </details>`:''}`;
}
function editor(book){
  return `<div class="wb-editor ${state.preview?'reading':''}">
    <div class="wb-toolbar">
      <a href="${url()}">‹ 我的世界书</a>
      ${btn('rename',html(book.title)+' ✎','wb-name')}
      <small>${book.entries.length} 个词条 · 本机保存</small>
      <button type="button" class="wb-assistant" data-ai-world>创作AI</button>
      ${btn('preview',state.preview?'返回编辑':'阅读预览','wb-outline')}
    </div>
    <div class="wb-layout">${directory(book)}${article(book)}</div>
  </div>`;
}
function refresh(){
  const root=document.querySelector('.wb-editor');
  if(!root)return;
  root.outerHTML=editor(state.book);
}
export function worldPage(){
  const id=query().get('world');
  try{
    if(!id)return bookshelf();
    const key=prefix()+id;
    const saved=JSON.parse(localStorage.getItem(key));
    if(!saved && id!==example.id)return bookshelf();
    const book=activeJobs.get(key)||saved||{...structuredClone(example),key,history:[]};
    const target=query().get('entry');
    if(state?.book.key!==key) {
      state={book,focus:book.entries[0]?.id||'',preview:false,
        type:book.proposal?.type||nextType(book)};
    } else state.book=book;
    if(target && book.entries.some(e=>e.id===target)){
      state.focus=target;
      state.type=book.proposal?.type||nextType(book);
    }
    return editor(book);
  }catch{
    return '<div class="wb-shelf">无法读取本机世界书，请检查浏览器存储权限。</div>';
  }
}

function nextType(book) {
  return Object.keys(labels).find(k=>!book.entries.some(e=>e.type===k))||'plot';
}
function showError(error){
  toast(error.name==='QuotaExceededError'?'浏览器存储空间不足，修改未保存。':error.message);
}
function commit(changes){
  const next={...state.book,...changes};
  persist(next);
  state.book=next;
}
function start(form){
  const seed=form.seed.value.trim();
  if(!seed)return form.seed.focus();
  const id=crypto.randomUUID();
  const type=form.elements.namedItem('type').value;
  const title=Array.from(seed.split(/[，。？！\n]/)[0]||seed).slice(0,18).join('');
  const first={id:crypto.randomUUID(),type,title:type==='role'?title:'故事起点',content:seed,links:[]};
  const book={id,key:prefix()+id,title,seed,entries:[first],history:[]};
  persist(book);
  drafts.delete(draftKey());
  go(url({world:id}));
  openWorldAI();
}
function openWorldAI(skill=''){
  window.dispatchEvent(new CustomEvent('creator-world-open',{detail:{skill}}));
}
window.addEventListener('creator-world-saved',({detail:{book,entry}})=>{
  if(activeBook()?.key!==book.key)return;
  state.book=book;
  state.focus=entry.id;
  state.type=nextType(book);
  refresh();
});

function saveEntry(entry,fromProposal){
  const book=state.book;
  const existing=book.entries.some(e=>e.id===entry.id);
  const entries=existing?book.entries.map(e=>e.id===entry.id?entry:e):[...book.entries,entry];
  const changes={entries};
  if(fromProposal){
    changes.history=[...book.history,{role:'assistant',entryId:entry.id,content:'已收录《'+entry.title+'》。\n'+book.proposal.question}];
    changes.proposal=null;
  }
  commit(changes);
  state.focus=entry.id;
  state.type=nextType(state.book);
  refresh();
}
function edit(action){
  const book=state.book;
  const rename=action==='rename';
  const proposal=action==='revise';
  const data=rename?{title:book.title,content:book.seed}:proposal?book.proposal:action==='edit'?focusEntry():
    {title:'',content:'',type:state.type,links:state.focus?[state.focus]:[]};
  const dlg=document.createElement('dialog');
  dlg.className='wb-dialog';
  dlg.innerHTML=`<form><h2>${rename?'世界书信息':proposal?'编辑后收录':action==='new'?'新增词条':'编辑词条'}</h2>
    <label>名称<input required maxlength="100" name="title" value="${html(data.title)}"></label>
    ${rename?'':`<label>类型<select name="kind">${Object.entries(labels).map(([id,name])=>`<option value="${id}" ${data.type===id?'selected':''}>${name}</option>`).join('')}</select></label>`}
    <label>${rename?'简介':'词条正文'}<textarea name="content" required maxlength="3000">${html(data.content)}</textarea></label>
    ${rename?'':`<details><summary>关联词条</summary>${book.entries.filter(e=>e.id!==data.id).map(e=>
      `<label><input type="checkbox" name="links" value="${html(e.id)}" ${data.links?.includes(e.id)?'checked':''}>${html(e.title)}</label>`).join('')}</details>`}
    <div class="wb-actions"><button type="button">取消</button><button class="wb-primary">${proposal?'收录词条':'保存'}</button></div>
    <span role="status"></span></form>`;
  dlg.querySelector('button').onclick=()=>dlg.close();
  dlg.onclose=()=>dlg.remove();
  dlg.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    const title=f.get('title').trim(),content=f.get('content').trim();
    if(!title||!content)return;
    try {
      if(!activeBook()||state.book!==book)throw Error('当前世界书已变化，请重新打开词条。');
      if(rename){commit({title,seed:content});refresh();}
      else saveEntry({id:data.id||crypto.randomUUID(),type:f.get('kind'),title,content,links:f.getAll('links')},proposal);
      dlg.close();
    }catch(error){dlg.querySelector('[role=status]').textContent=error.message;}
  };
  document.body.append(dlg);
  dlg.showModal();
}
document.addEventListener('input',e=>{
  const form=e.target.closest('.wb-start');
  if(form){
    const draft=Object.fromEntries(new FormData(form));
    drafts.set(draftKey(),draft);
    form.seed.placeholder=placeholder(draft.type);
  }
  if(e.target.matches('[data-w-search]')){
    const term=e.target.value.trim().toLowerCase();
    const dir=e.target.parentElement;
    for(const group of dir.querySelectorAll('details')){
      const rows=[...group.querySelectorAll('button')];
      for(const row of rows){
        const entry=state.book.entries.find(n=>n.id===row.dataset.id);
        row.hidden=Boolean(term && (!entry || !(entry.title+entry.content).toLowerCase().includes(term)));
      }
      group.hidden=Boolean(term && rows.every(r=>r.hidden));
      if(term)group.open=true;
    }
    dir.querySelector('[data-w-empty]').hidden=!!dir.querySelector('details:not([hidden])');
  }
});
document.addEventListener('submit',e=>{
  if(!e.target.matches('.wb-start'))return;
  e.preventDefault();
  try{start(e.target)}catch(error){showError(error)}
});
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-w-action]');
  if(!target)return;
  const {wAction:action,id}=target.dataset;
  if(action==='inspire'){
    const {seed,elements}=target.form;
    const list=ideas[elements.namedItem('type').value];
    seed.value=list[(list.indexOf(seed.value)+1)%list.length];
    seed.dispatchEvent(new Event('input',{bubbles:true}));
    seed.focus();
    return;
  }
  const book=activeBook();
  if(!book)return;
  if(action==='focus'){
    state.focus=id;
    refresh();
    document.querySelector('.wb-paper').scrollIntoView({block:'nearest'});
    return;
  }
  if(action==='preview'){state.preview=!state.preview;refresh();return;}
  if(activeJobs.has(book.key))return toast('草稿生成中，请稍后编辑。');
  try{
    if(action==='direction'||action==='continue'){
      openWorldAI(action==='direction'?id:'');
    }else if(action==='discard'){
      if(!confirm('放弃这份待收录草稿？'))return;
      commit({proposal:null,history:[...book.history,{role:'assistant',content:'已放弃草稿《'+book.proposal.title+'》。'}]});
      refresh();
    }else if(action==='adopt'){
      const {title,content,type,links}=book.proposal;
      saveEntry({id:crypto.randomUUID(),title,content,type,links},true);
    }else edit(action);
  }catch(error){showError(error);}
});

