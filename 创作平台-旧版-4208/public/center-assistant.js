import {discussions} from './creator-ai-topics.js';
import {skills, readPage, inPage, url, submit, add, generate, steps, stepName, save} from './creator-ai-tasks.js';
import {listBooks} from './assistant-books.js';
import {albums} from './creator-ai-ops.js';
import {createWorkspaceHost} from './workspace-host.js';

const workspace = createWorkspaceHost(refreshAI);

const stores=new Map();
const html=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
 trend:'M3 18L10 11L14 15L21 6M15 6h6v6', play:'M3 5h18v14H3z M10 9l5 3-5 3z',
 pen:'M4 20l1-5L17 3l4 4L9 19z M14 6l4 4M13 20h8',person:'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0',
 nodes:'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
 world:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M12 3q-8 9 0 18q8-9 0-18',
 film:'M3 4h18v16H3z M8 4v16M16 4v16M3 9h5M3 15h5M16 9h5M16 15h5',
 text:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',check:'M8 5H4v16h16V5h-4M9 3h6v4H9z M8 14l3 3 5-6',
 stats:'M3 3v17h18M8 15v-5M13 15V5M18 15v-7',flag:'M5 21V4q3-2 7 0t7 0v10q-3 2-7 0t-7 0',
 help:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.01',
 talk:'M4 14v-3a8 8 0 0 1 16 0v6q0 4-7 4M4 11h3v6H4zM17 11h3v6h-3z',
 send:'M12 20V5M5 12l7-7 7 7',plus:'M4 12h16M12 4v16',back:'M20 12H4M10 6l-6 6 6 6',
 flame:'M13 2c2 6-6 7-3 12-3-1-4-3-4-5-7 13 13 17 14 5 0-3-1-6-3-8 0 3-1 4-2 5 1-4 0-7-2-9z',
 refresh:'M20 4v6h-6M4 20v-6h6M4 10a8 8 0 0 1 14-4l2 4M20 14a8 8 0 0 1-14 4l-2-4',
 panel:'M3 4h18v16H3zM10 4v16',
 grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[k]+'"/></svg>';
const mascot='<img class="ca-dragon" src="/assets/creator-mascot.png" alt="">';
const btn=(key,label,data='',cls='')=>`<button type="button" data-ca="${key}" data-val="${html(data)}" class="${cls}">${label}</button>`;
let dock,lastPath,flushTimer;
function fresh(space){return {id:crypto.randomUUID(),space,messages:[],input:'',filter:'全部'}}
function store(){
  const key='creator-ai-v1:'+currentMode;
  if(!stores.has(key)){
    let data;
    try{data=JSON.parse(sessionStorage.getItem(key))}catch{}
    if(!data?.threads?.length)data={threads:[fresh(currentMode)]};
    for(const t of data.threads){
      t.showLib=false;
      if(t.busy){t.busy='';add(t,'页面已刷新。已完成的步骤仍在，未完成的请求可以重试。')}
    }
    stores.set(key,{...data,key});
  }
  return stores.get(key);
}
function persist(s){
  try{sessionStorage.setItem(s.key,JSON.stringify(s));s.memory=false}catch{s.memory=true}
}
function context(s,t){
  const source=readPage()||t.source||s.origin||{label:currentMode==='kairos'?'火龙漫剧':'创作平台'};
  const request=t.waiting?.request;
  if(request?.album){
    const album=albums().find(a=>a.id===request.album);
    if(album)return {album:album.id,label:'专辑 · '+album.title};
  }
  if(request?.book){
    const book=listBooks().find(b=>b.id===request.book);
    if(book)return {book:book.id,entry:request.entry,label:'世界书 · '+book.title};
  }
  const currentRef=t.ref&&(!t.ref.from||t.ref.from===source.path);
  return t.pinned||(currentRef?t.ref:source);
}
function useThread(s,id){
  const i=s.threads.findIndex(t=>t.id===id);
  if(i>0)s.threads.unshift(...s.threads.splice(i,1));
  if(i<0){
    const old=s.threads[0];
    if(old.messages.length||old.input)s.threads.unshift(fresh(currentMode));
    else s.threads[0]=fresh(currentMode);
  }
}
function library(t){
  const available=Object.keys(skills).filter(k=>currentMode==='kairos'||!['intro','activities','review','insights'].includes(k));
  const groups=['全部',...new Set(available.map(k=>skills[k][1]))];
  const keys=available.filter(k=>t.filter==='全部'||skills[k][1]===t.filter);
  return `<div class="ca-center ca-library">
    <div class="ca-row"><h1>技能库</h1>${btn('library',icon('back')+'返回对话')}</div>
    <p>${badge(t)?'选择技能会开启新对话，当前任务会保留。':'选择一个技能开始，缺少信息时我会问你。'}</p>
    <div class="ca-filters">${groups.map(g=>btn('filter',g,g,t.filter===g?'on':'')).join('')}</div>
    <div class="ca-grid">${keys.map(k=>{
      const [name,,description,symbol]=skills[k];
      return btn('skill',icon(symbol)+'<span><strong>'+name+'</strong><small>'+description+'</small></span>',k);
    }).join('')}</div></div>`;
}
function recommendations(t,c,starters){
  return `<div class="ca-quick" aria-label="推荐技能">
   ${starters.map(k=>btn('skill',icon(skills[k][3])+skills[k][0],k)).join('')}
   ${btn('library',icon('grid')+'全部技能')}</div>
   <section class="ca-discuss"><div class="ca-row"><strong>${icon('flame')}热点讨论 <small>示例题材</small></strong>
   ${btn('rotate',icon('refresh')+'换一批')}</div>
   ${discussions(c,t.batch||0).map(d=>btn('topic','<small>'+html(d.tag)+'</small><span>'+html(d.title)+'</span><i>↗</i>',d.prompt)).join('')}</section>`;
}
const threadName=t=>t.messages.find(m=>m.role==='user')?.text||t.input||'新对话';
const badge=t=>t.busy?'进行中':t.job?(steps(t.job).length===t.job.items.length?'待确认':'已暂停'):t.waiting?'待补充':t.error?'待重试':'';
function rail(s,t,c,overlay){
  const source=readPage()||t.source||s.origin;
  const task=skills[t.job?.action||t.waiting?.request.action]?.[0]||'当前任务';
  const entry=c.entry&&listBooks().find(x=>x.id===c.book)?.entries.find(e=>e.id===c.entry);
  return `<aside aria-label="对话与上下文" class="ca-rail">
    ${overlay?'':'<strong class="ca-brand">'+mascot+'创作AI</strong>'}
    ${btn('new',icon('plus')+'新对话','','ca-new')}
    ${btn('library',icon('grid')+'技能库','',t.showLib?'on':'')}
    <div><h2>当前上下文</h2><section class="ca-context">
      <strong>${html(spaceName())}</strong>
      <p>${html(source?.label||'首页')}</p>${refs(t,c)}
      ${entry?'<p>词条 · '+html(entry.title)+'</p>':''}
      ${badge(t)?btn('thread',html(task)+' · '+badge(t),t.id,'ca-status'):''}
      ${t.job?'<p>'+steps(t.job).map((_,i)=>(t.job.items[i]?'✓ ':'')+html(stepName(t.job,i))).join(' → ')+'</p>':''}
    </section>
    <h2>最近对话</h2>${s.threads.filter(v=>v.messages.length||v.input||v===t&&t.showLib).map(v=>
      btn('thread','<span title="'+html(threadName(v))+'">'+html(threadName(v))+'</span><small>'+badge(v)+'</small>',v.id,v===t&&!t.showLib?'on':'')).join('')||'<small>对话会保留在当前标签页</small>'}</div>
    ${overlay?btn('close',icon('back')+'返回页面'):btn('back',icon('panel')+'回原页面继续对话')+btn('exit',icon('back')+'返回创作平台')}
  </aside>`;
}
function refs(t,c){
  const option=(id,name)=>`<option value="${html(id)}">${html(name)}</option>`;
  const group=(key,rows,label)=>rows.length?`<optgroup label="${label}">${rows.map(b=>option(key+b.id,b.title)).join('')}</optgroup>`:'';
  const label=t.job?.bookTitle||t.job?.albumTitle||(t.job?'新故事':c.label);
  return `<label class="ca-ref">参考 <select aria-label="参考作品或页面" data-ref ${t.job||t.busy?'disabled':''}>
    ${option('',label)}${option('auto','跟随当前页面')}${option('none','不参考已有作品')}
    ${group('b',listBooks(),'世界书')}${group('a',albums(),'专辑')}</select></label>`;
}
function anchor(link){
  const u=new URL(link.href,location.origin);
  const local=u.origin===location.origin;
  if(!local&&(u.protocol!=='https:'||u.hostname!=='mp.v.qq.com'))return '';
  return `<a href="${html(local?u.pathname+u.search+u.hash:u.href)}" ${local?'data-link':'target="_blank" rel="noopener noreferrer"'}>${html(link.label)} ↗</a>`;
}
function log(t){
  return t.messages.map((m,i)=>`<div class="ca-msg ${m.role==='user'?'mine':''}">
    <div>${html(m.text)}</div>
    ${m.links?.length?'<div class="ca-actions">'+m.links.map(anchor).join('')+'</div>':''}
    ${m.next&&i===t.messages.length-1&&!t.job&&!t.busy?btn('next',m.next.album?'帮我补写简介':skills[m.next.skill][0]+' →',i,'ca-primary'):''}
    ${m.support?btn('support','查询平台规则 ↗',i):''}</div>`).join('');
}
function progress(t){
  const j=t.job;
  if(!j)return '';
  const ready=j.items.length===steps(j).length,item=j.items[j.index],intro=j.action==='intro';
  const confirmName=intro?'确认填入草稿':j.book?'确认收录':'确认创建世界书';
  return `<div class="ca-draft"><div class="ca-row"><strong>${html(j.albumTitle||j.bookTitle||'新世界书')}</strong><small>${t.busy?'进行中':ready?'待确认':'已暂停'}</small></div>
    <div class="ca-tabs">${steps(j).map((_,i)=>btn('item',(j.items[i]?'✓ ':i+1+' ')+stepName(j,i),i,i===j.index?'on':'')).join('')}</div>
    ${item?`${intro?'':`<input data-edit="title" aria-label="草稿标题" maxlength="100" value="${html(item.title)}" ${t.busy?'readonly':''}>`}
      <textarea data-edit="content" aria-label="草稿正文" maxlength="${intro?150:3000}" ${t.busy?'readonly':''}>${html(item.content)}</textarea>`:''}
    ${!t.busy?`<small>${intro?'仅填入本机专辑草稿，最多 150 字。不会提交审核，刷新页面后重置。':
      j.action==='start'?'确认后一起收录 3 个词条。请核对人名和情节是否一致。':'确认后新增一个词条，已有内容保持不变。'}</small>
    <div class="ca-actions">${btn('discard','放弃')}${ready?btn('save',confirmName,'','ca-primary'):btn('resume','继续生成','','ca-primary')}</div>`:''}</div>`;
}
function content(s,small,overlay){
  const t=s.threads[0],c=context(s,t),started=!!t.messages.length;
  const starters=c.book?['gaps','plot','storyboard']:c.album?['review','intro','insights']:c.topic!=null?['start','role','lore']:currentMode==='kairos'?['start','review','themes']:['start','plot','themes'];
  const placeholder=t.job?'告诉我怎么修改当前草稿':t.waiting?'在这里回答，或补充你的要求':c.book?'例如：接着写下一场戏，让主角陷入两难':c.album?'例如：这部作品发布前还缺什么？':'例如：我想写一部古风漫剧，主角是替人保管秘密的裁缝';
  const top=`<div class="ca-shell ${small?'ca-small':'ca-full'} ${started&&!t.showLib?'ca-active':''}">
    ${small?'':rail(s,t,c,overlay)}
    <div class="ca-pane">
    ${currentMode==='kairos'?'<div class="ca-services-back">'+btn('workspace',icon('back')+'返回创作 AI')+'</div>':''}
    <div class="ca-mini">${!small?btn('rail',icon('panel')+'上下文'):''}${btn('new',icon('plus')+'新对话')}<select data-history aria-label="最近对话"><option value="">最近对话</option>${s.threads.map(v=>`<option value="${v.id}">${html(threadName(v).slice(0,20))}</option>`).join('')}</select></div>`;
  if(t.showLib)return top+library(t)+'</div></div>';
  return top+`<div class="ca-center">
    ${started?`<div class="ca-log" role="log" aria-label="创作AI 对话">${log(t)}
    ${t.waiting?`<div class="ca-actions">${t.waiting.choices.map(([id,name])=>btn('choice',html(name),id)).join('')}${btn('cancel','取消任务')}</div>`:''}
    ${progress(t)}
    ${t.busy?'<div class="ca-busy" role="status">'+html(t.busy)+'</div>':''}
    ${t.error?`<div role="alert">${html(t.error)} ${!t.job&&t.retry?btn('retry','重试'):''}</div>`:''}</div>`:
    `<div class="ca-welcome">${mascot}<div><h1>${c.book?'接下来想怎么写？':c.album?'这部作品需要我做什么？':'今天想做什么？'}</h1>
    <p>说说你的想法，我会结合当前作品，帮你一步步完成。</p></div></div>`}
    <div class="ca-input"><textarea rows="2" data-prompt maxlength="2200" aria-label="告诉创作AI你的需求" placeholder="${placeholder}">${html(t.input)}</textarea>
    <div class="ca-row">${small?refs(t,c):started?btn('library',icon('grid')+'技能库'):'<small>Enter 发送 · Shift + Enter 换行</small>'}${small&&started?btn('library','技能库'):''}<button type="button" data-ca="send" aria-label="发送" class="ca-send" ${t.busy||!t.input.trim()?'disabled':''}>${icon('send')}</button></div></div>
    <p class="ca-hint">${s.memory?'浏览器存储已满，刷新后可能丢失当前对话。':'AI 会参考页面、作品名称和近期对话。保存前由你确认。'}</p>
    ${started?'':recommendations(t,c,starters)}
    </div></div></div>`;
}
function paint(s){
  persist(s);
  if(s!==store()||workspace.visible)return;
  const parent=inPage()?document.querySelector('.ca-page'):dock;
  if(!parent)return;
  const scope=parent.getRootNode(),active=scope.activeElement;
  const cursor=active?.matches('[data-prompt]')?[active.selectionStart,active.selectionEnd]:null;
  const overlay=parent===dock&&parent.dataset.size==='wide';
  parent.innerHTML=content(s,parent===dock&&!overlay,overlay);
  const log=parent.querySelector('.ca-log');
  if(log)log.scrollTop=log.scrollHeight;
  if(cursor&&parent.querySelector('[data-prompt]')){
    const input=parent.querySelector('[data-prompt]');
    input.focus({preventScroll:true});input.setSelectionRange(...cursor);
  }
}
async function run(s,t,params,resume=false){
  if(t.busy)return;
  const repaint=()=>s.threads[0]===t?paint(s):persist(s);
  t.error='';t.busy='正在理解你的需求…';t.showLib=false;
  const waiting=t.waiting;
  repaint();
  try{
    if(resume)await generate(t,repaint);
    else await submit(t,params.text,params.ctx,repaint,params.skill,params.choice);
    t.retry=null;
  }catch(e){
    t.error=e.name==='TimeoutError'?'响应超时，请重试。':e.message;
    if(!t.job){t.waiting=waiting;t.retry=params}
  }finally{t.busy='';repaint()}
}
function send(s,t,text,skill,choice){
  if(!text.trim()||t.busy)return;
  const ctx=context(s,t);
  if(!skill&&!choice)t.input='';
  t.source=readPage()||t.source||s.origin;
  t.messages.push({role:'user',text});
  if(/^(取消|停止|算了|放弃)(任务|草稿)?$/.test(text.trim())&&(t.waiting||t.job)){
    if(!t.job||confirm('放弃当前未保存的草稿？')){
      t.waiting=t.job=t.retry=null;t.error='';add(t,'已取消。没有改动作品。');
    }
    paint(s);return;
  }
  run(s,t,{text,ctx,skill,choice});
}
function bind(parent){
  if(parent.dataset.bound)return;
  parent.dataset.bound='true';
  parent.addEventListener('input',e=>{
    const s=store(),t=s.threads[0],el=e.target;
    if(el.hasAttribute('data-prompt')){
      t.input=el.value;
      parent.querySelector('.ca-send').disabled=!!t.busy||!t.input.trim();
    }else if(el.dataset.edit)t.job.items[t.job.index][el.dataset.edit]=el.value;
    clearTimeout(flushTimer);flushTimer=setTimeout(()=>persist(s),120);
  });
  parent.addEventListener('change',e=>{
    const s=store(),t=s.threads[0],v=e.target.value;
    if(e.target.hasAttribute('data-history')&&v){useThread(s,v);s.threads[0].showLib=false}
    else if(e.target.hasAttribute('data-ref')&&v){
      const b=listBooks().find(x=>'b'+x.id===v),a=albums().find(x=>'a'+x.id===v);
      t.pinned=b?{book:b.id,label:'世界书 · '+b.title}:a?{album:a.id,label:'专辑 · '+a.title}:v==='none'?{none:true,label:'不参考已有作品'}:null;
      t.ref=null;
      if(t.waiting){t.waiting=null;add(t,'参考对象已更换。想让我帮你做什么？')}
    }else return;
    paint(s);
  });
  parent.addEventListener('keydown',e=>{
    if(e.target.hasAttribute('data-prompt')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){
      e.preventDefault();parent.querySelector('.ca-send').click();
    }
  });
  parent.addEventListener('click',e=>{
    const s=store(),t=s.threads[0],local=e.target.closest('[data-link]');
    if(local&&!e.metaKey&&!e.ctrlKey){
      e.preventDefault();e.stopPropagation();
      if(parent!==dock||parent.dataset.size==='wide')window.dispatchEvent(new Event('creator-ai-close'));
      go(local.getAttribute('href'));return;
    }
    const b=e.target.closest('[data-ca]');
    if(!b)return;
    const {ca:k,val:v}=b.dataset;
    if(k==='workspace')return workspace.setService(false);
    if(k==='rail'){
      const rail=parent.querySelector('.ca-rail');
      rail.classList.add('ca-open');
      rail.insertAdjacentHTML('afterbegin',btn('unrail',icon('back')+'收起上下文'));
      rail.querySelector('button').focus();return;
    }
    if(k==='new'||k==='thread'){useThread(s,k==='thread'?v:null);s.threads[0].showLib=false}
    if(k==='rotate')t.batch=(t.batch||0)+1;
    if(k==='topic'){
      const draft=t.topicPrompt&&t.input.startsWith(t.topicPrompt)
        ?t.input.slice(t.topicPrompt.length).trimStart():t.input;
      t.topicPrompt=v;
      t.input=draft.trim()?v+'\n'+draft:v;
      paint(s);parent.querySelector('[data-prompt]').focus();return;
    }
    if(k==='close'){window.dispatchEvent(new Event('creator-ai-close'));return}
    if(k==='back'||k==='exit'){
      go(t.source?.path||s.origin?.path||'/homepage?space='+currentMode);
      window.dispatchEvent(new Event(k==='back'?'creator-ai-open':'creator-ai-close'));return;
    }
    if(k==='support'){window.creatorAskSupport(t.messages[Number(v)].support);return}
    if(k==='library')t.showLib=!parent.querySelector('.ca-grid');
    if(k==='filter')t.filter=v;
    if(k==='item'&&t.job.items[Number(v)])t.job.index=Number(v);
    if(k==='send'){
      const text=t.input.trim(),skill=t.worldSkill;
      if(skill&&text.startsWith(skills[skill][0]+'：')&&context(s,t).book){
        t.input='';t.worldSkill=null;
        return send(s,t,text,skill);
      }
      t.worldSkill=null;
      return send(s,t,text);
    }
    if(k==='next'){
      const {album,title,book,entry,skill='intro'}=t.messages[Number(v)].next;
      t.ref={album,book,entry,label:(album?'专辑 · ':'世界书 · ')+title};
      return send(s,t,'《'+title+'》'+skills[skill][0],skill);
    }
    if(k==='choice')return send(s,t,b.textContent,'',v);
    if(k==='skill'){
      if(badge(t)){
        const ref=context(s,t);
        t.showLib=false;useThread(s,null);
        const next=s.threads[0];
        next.source=t.source;next.ref=ref;
        return send(s,next,skills[v][0],v);
      }
      const text=t.input.trim()||skills[v][0];
      t.input='';
      return send(s,t,text,v);
    }
    if(k==='retry')return run(s,t,t.retry);
    if(k==='resume')return run(s,t,null,true);
    if(k==='cancel'||k==='discard'){
      if(k==='discard'&&!confirm('放弃当前未保存的草稿？'))return;
      t.waiting=t.job=t.retry=null;t.error='';add(t,'已取消。没有改动作品。');
    }
    if(k==='save'){
      try{save(t);t.error='';t.retry=null}
      catch(err){t.error=err.message}
    }
    paint(s);
    if(k==='new')parent.querySelector('[data-prompt]').focus();
  });
}
export function refreshAI(){
  if(!document.body.classList.contains('admin'))return;
  const path=location.pathname+location.search,s=store();
  const changed=lastPath!==path;
  lastPath=path;
  const origin=readPage();
  if(origin)s.origin=origin;
  if(workspace.show({dock,origin,changed}))return;
  if(!inPage()&&origin?.book&&origin.book!==s.threads[0]?.worldContext?.book)selectWorld(s,origin);
  if(inPage()){
    const el=document.querySelector('.ca-page');
    if(!el)return;
    bind(el);
    const q=new URLSearchParams(location.search);
    if(changed&&origin){
      const t=s.threads[0];
      if(t.job||t.waiting||t.busy||t.pinned)useThread(s,null);
      s.threads[0].source=origin;
    }
    if(changed&&q.get('mode')==='review'){
      useThread(s,null);
      send(s,s.threads[0],'检查所有专辑的发布待办','review');return;
    }
  }else if(origin&&s.threads[0])s.threads[0].source=origin;
  paint(s);
}
export function assistantPage(){return '<div class="ca-page"></div>'}
export function mountDock(el){dock=el;bind(el);refreshAI()}
export function expandDock(){
  const s=store();
  s.threads[0].source=s.origin=readPage()||s.origin;
  persist(s);
  if (workspace.visible) workspace.beforeExpand();
  go(url(currentMode==='kairos'&&!workspace.visible?{mode:'services'}:{}));
}
// Keep a book's task separate from a previously open album or another book.
function selectWorld(s,source){
  const matches=t=>(t.job?t.job.book:t.waiting?t.waiting.request.book:
    (t.pinned||t.ref||t.worldContext||t.source)?.book)===source.book;
  const thread=s.threads.find(matches);
  useThread(s,thread?.id);
  const t=s.threads[0];
  t.worldContext=source;
  t.source=source;
  t.showLib=false;
  if(!badge(t)){t.pinned=null;t.ref=null}
  return t;
}
function openWorld(skill){
  const source=readPage();
  if(!source?.book)return;
  workspace.useService();
  const s=store();
  let t=selectWorld(s,source);
  if(skill&&t.worldSkill===skill&&t.input&&!badge(t))skill='';
  if((skill&&(badge(t)||t.input))||(badge(t)&&(t.job||t.waiting?.request)?.entry!==source.entry)){
    useThread(s,null);t=s.threads[0];t.source=t.worldContext=source;
  }
  if(skill){
    t.worldSkill=skill;
    t.input=skills[skill][0]+'：请结合当前设定起草一条'+({lore:'世界规则',role:'人物设定',relation:'人物关系',plot:'剧情'})[skill]+'。';
  }
  window.dispatchEvent(new Event('creator-ai-open'));
  requestAnimationFrame(()=>dock?.querySelector('[data-prompt]')?.focus());
}
window.addEventListener('creator-world-open',e=>openWorld(e.detail.skill));
function openAlbum(id){
  const album=albums().find(a=>a.id===id);
  if(!album)return;
  const s=store();
  const thread=s.threads.find(t=>(t.job||t.waiting?.request||t.pinned||t.ref||t.source)?.album===id);
  useThread(s,thread?.id);
  const t=s.threads[0];
  t.pinned={album:id,label:'专辑 · '+album.title};
  workspace.select(album.title);
  t.source=readPage();
  t.showLib=false;
  window.dispatchEvent(new Event('creator-ai-open'));
  requestAnimationFrame(()=>dock?.querySelector('[data-prompt]')?.focus());
}
document.addEventListener('click',e=>{
  const album=e.target.closest('[data-ai-album]');
  if(album)openAlbum(album.dataset.aiAlbum);
  if(e.target.closest('[data-ai-world]'))openWorld();
  if(e.target.closest('[data-w-action],[data-ai-world]'))queueMicrotask(refreshAI);
});
window.addEventListener('creator-ai-open',refreshAI);
window.addEventListener('pagehide',()=>stores.forEach(persist));
