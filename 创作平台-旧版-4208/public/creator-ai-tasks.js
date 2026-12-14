import * as wiki from './assistant-books.js';
import * as ops from './creator-ai-ops.js';
import {themes} from './center-ranking.js';
import {isHumanSupportRequest} from './creator-human-support.js';
import {detectNavigation} from './creator-page-navigation.js';

export const skills = {
  themes:['题材推荐','选题灵感','从榜单里挑一个创作方向','trend'],
  start:['首集创作','内容创作','把一个点子写成人物、关系和首集','play'],
  plot:['续写剧情','内容创作','沿用世界书，接着写下一场戏','pen'],
  role:['角色设计','内容创作','把人物的欲望和弱点写具体','person'],
  relation:['人物关系','内容创作','设计能推动剧情的冲突','nodes'],
  lore:['世界观搭建','内容创作','给故事建立规则和代价','world'],
  gaps:['设定检查','内容创作','查找世界书中待补充的设定','check'],
  storyboard:['分镜草稿','内容创作','把一场戏拆成镜头和对白','film'],
  intro:['专辑简介','作品经营','起草简介，确认后填入专辑草稿','text'],
  review:['发布检查','作品经营','找出待补资料和审核待办','check'],
  insights:['作品复盘','作品经营','比较播放、收藏和作品表现','stats'],
  activities:['挑战赛推荐','选题灵感','查看可参与的活动和截止时间','flag'],
  support:['平台问答','客服问答','查询合作、发布和收益规则','help'],
  human:['转人工','客服问答','联系平台客服','talk']
};
export const url=extra=>'/homepage?'+new URLSearchParams({space:currentMode,tool:'assistant',...extra});
export const inPage=()=>['/homepage','/homepage/'].includes(location.pathname)&&new URLSearchParams(location.search).get('tool')==='assistant';
const bookBy=id=>id&&wiki.listBooks().find(b=>b.id===id);
const albumBy=id=>id&&ops.albums().find(a=>a.id===id);

export function readPage(){
  const q=new URLSearchParams(location.search);
  const book=bookBy(q.get('world')||q.get('book'));
  const path=location.pathname+location.search;
  if(book){
    const entryId=document.querySelector('.wb-editor [data-w-action="focus"].current')?.dataset.id??q.get('entry');
    const entry=book.entries.find(e=>e.id===entryId);
    return {label:'世界书 · '+book.title+(entry?' / '+entry.title:''),book:book.id,entry:entry?.id,
      path:url({tool:'assets',world:book.id,...(entry?{entry:entry.id}:{})})};
  }
  const topic=q.get('topic');
  if(topic!=null&&/^\d+$/.test(topic)&&themes[topic])return {topic,label:'热点选题 · '+themes[topic][0],path:url({tool:'hot',topic})};
  if(inPage())return null;
  const album=ops.currentAlbum();
  if(album)return {label:'专辑 · '+album.title,album:album.id,path};
  const label=({hot:'热点选题',assets:'IP 世界',story:'故事',role:'角色',board:'分镜'})[q.get('tool')]||
    (location.pathname==='/homepage'?'首页':document.querySelector('.sidebar a.selected')?.textContent.trim()||'创作平台');
  return {label,path};
}
export function add(t,text,extra={}){
  t.messages.push({role:'assistant',text,...extra});
}
const sequence=['role','relation','plot'];
// Planning and writing share a three-second burst limit on the local server.
let nextRequest=0;
async function pace(t){
  const delay=Math.max(0,nextRequest-Date.now());
  nextRequest=Date.now()+delay+3250;
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
  validateSpace(t);
}
export const steps=job=>job.action==='start'?sequence:[job.action];
export const stepName=(job,i)=>job.action==='start'?['主角','人物关系','首集剧情'][i]:skills[job.action][0];
const instructions={
  role:'设计一个主角，写出欲望和弱点。用姓名作标题。',
  relation:'沿用已有角色，设计一段能推进冲突的人物关系。',
  lore:'建立一条具体的世界规则，写出破例的代价。',
  plot:'沿用人物和规则，写下一场戏，写出转折和结尾悬念。',
  storyboard:'将这一场戏写成分镜，逐镜列出景别、时长、动作和对白，换行写。',
  intro:'正文只写一段 80 至 120 字的作品简介，严格少于150字，不添加未提供的剧情或宣传承诺。'
};
function validateSpace(t){if(currentMode!==t.space)throw Error('切换创作空间后已暂停。返回原空间即可继续。')}
function contextBook(job){
  const book=bookBy(job.book);
  if(job.book&&(!book||(book.rev||0)!==job.rev))throw Error('世界书已更新，请先复制草稿，再基于最新词条重新发起任务。');
  return book||null;
}
export async function generate(t,notify,revision=''){
  const job=t.job,all=steps(job),items=job.items;
  while(items.length<all.length||revision){
    validateSpace(t);
    const i=revision?job.index:items.length,action=all[i];
    const book=contextBook(job);
    const type=action==='intro'||action==='storyboard'?'plot':action;
    const ctx=book?{...book,entries:[...book.entries]}:
      {id:'draft',key:wiki.prefix()+'draft',title:job.albumTitle||'',seed:job.brief,entries:[],history:[]};
    ctx.entries.push(...items.filter((_,idx)=>idx!==i).map((item,idx)=>({...item,id:'draft'+idx})));
    const guide=job.action==='start'&&action==='plot'?'依据刚写的人物和关系写第一集，包含开场、转折和结尾悬念，标题用作品名。':instructions[action];
    t.busy=(revision?'正在修改':'正在写')+stepName(job,i)+'…';
    notify();
    const msg=guide+'\n'+job.brief.slice(0,revision?1300:2300)+(revision?'\n最新修改要求：'+revision.slice(0,1450):'');
    await pace(t);
    const result=await wiki.propose(ctx,type,msg,revision?items[i]:null,job.entry);
    items[i]={type,...result};job.index=i;
    if(revision)break;
  }
  if(!revision)job.index=0;
}
export function save(t){
  validateSpace(t);
  const j=t.job;
  if(!j||t.busy||steps(j).length!==j.items.length)return;
  if(j.action==='intro'){
    const result=ops.applyIntro(j.album,j.original,j.items[0].content.trim());
    t.ref={album:j.album,label:'专辑 · '+j.albumTitle,from:t.source?.path};
    add(t,result.text,{links:result.links});
  }else{
    const {book,entry}=wiki.adoptPack(contextBook(j),j.brief,j.items,j.entry);
    if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('creator-world-saved',{detail:{book,entry}}));
    t.ref={book:book.id,entry:entry.id,label:'世界书 · '+book.title,from:t.source?.path};
    add(t,'已把 '+j.items.length+' 个词条收录到《'+book.title+'》。'+j.items.at(-1).question,
      {links:[{label:'查看世界书',href:url({tool:'assets',world:book.id,entry:entry.id})}]});
  }
  t.job=null;
}
function wait(t,request,kind,text,choices=[]){
  t.waiting={request,kind,choices};add(t,text);
}
const generic=/^(?:帮我|请|想要|给我|我想|我想要|来|写|创作|生成|做|一个|一部|一集|个|新|故事|短剧|漫剧|首集|第[一1]集|剧情|主角|角色|人物|简介|专辑|作品|一下|吧|[\s，。？！])+$/;
async function execute(t,r,notify){
  const {action}=r;
  const book=bookBy(r.book),album=albumBy(r.album);
  const choices=wiki.listBooks().map(b=>[b.id,b.title]);
  if(['ask','chat'].includes(action)){add(t,r.reply);return}
  if(action==='gaps'){
    if(!book)return wait(t,r,'book','要检查哪本世界书？',choices);
    const counts=Object.entries(wiki.labels).map(([id,label])=>[id,label,book.entries.filter(e=>e.type===id).length]);
    const missing=counts.filter(([, ,n])=>!n);
    const isolated=book.entries.filter(e=>!wiki.related(book,e).length);
    const target=missing[0]?.[0]||'plot';
    t.ref={book:book.id,label:'世界书 · '+book.title,entry:r.entry,from:t.source?.path};
    add(t,'《'+book.title+'》已收录 '+book.entries.length+' 个词条。\n'+
      counts.map(([,label,n])=>label+' '+n).join('  ·  ')+
      (isolated.length?'\n有 '+isolated.length+' 个词条还没有关联，例如《'+isolated[0].title+'》。':'')+
      (book.proposal?'\n还有一份待确认的草稿，未计入。':'')+
      (missing.length?'\n建议先补一条'+wiki.labels[target]+'。':'\n四类设定都有了，可以继续写下一场戏。'),
      {next:{skill:target,book:book.id,title:book.title,entry:r.entry},links:[{label:'查看世界书',href:url({tool:'assets',world:book.id})}]});
    return;
  }
  if(action==='support'){
    if(!r.brief)return wait(t,r,'brief','你想了解哪一项平台规则？');
    add(t,'我可以用平台知识库核对这个问题。仅发送这条问题，不附带作品或对话。',{support:r.brief});return;
  }
  if(['human','review','activities','insights'].includes(action)){
    const result=ops.operate(action,r.album);
    const next=action==='review'&&album?.status==='草稿'&&!ops.introOf(album.id)
      ?{skill:'intro',album:album.id,title:album.title}:null;
    add(t,result.text,{links:result.links,next});return;
  }
  if(action==='themes'){
    const rows=themes.map((theme,i)=>[String(i),theme[0],theme[5],theme[1]]);
    rows.sort((a,b)=>Number((r.brief||'').includes(b[1]))-Number((r.brief||'').includes(a[1]))||b[3]-a[3]);
    const top=rows.slice(0,3);
    return wait(t,{action:'start'},'topic','火龙题材榜（示例数据）里可以参考这三个方向。选一个，我会继续帮你构思首集。\n'+top.map(([,label,ideas])=>label+' · '+ideas).join('\n'),top);
  }
  if(action==='intro'&&!album){
    const drafts=ops.albums().filter(a=>a.status==='草稿');
    if(!drafts.length){add(t,'没有可填写简介的专辑草稿。请先在火龙空间创建并保存专辑。');return}
    return wait(t,r,'album','想为哪部专辑写简介？',drafts.map(a=>[a.id,a.title]));
  }
  if(action==='intro'&&album.status!=='草稿'){add(t,'《'+album.title+'》不是草稿，我不能更改它的简介。');return}
  if(!book&&!r.fresh&&!['intro','start'].includes(action)){
    return wait(t,r,'book','想参考哪本世界书？也可以从一个新想法开始。',[...choices,['new','新故事']]);
  }
  const original=action==='intro'?ops.introOf(album.id):'';
  const genericIntro=action==='intro'&& !r.answered &&
    (!r.brief || /^(?:这部|这个|这份|当前|写|补|生成|填|完善|起草|润色|修改|改|想|我|需要|帮|给|请|的|它|为|做|个|一段|一版|一个|下|专辑|作品|内容|简介|草稿|吧|一下|[《》\s，。！？!?,.])+$/.test(r.brief.replace(album.title,'')));
  if((!r.brief||generic.test(r.brief)||genericIntro)&&!book&&!original){
    const theme=themes[r.topic];
    return wait(t,r,'brief',action==='intro'?'《'+album.title+'》讲了什么故事？告诉我主角和他遇到的难题。':
      (theme?'就写「'+theme[0]+'」。':'')+'主角是谁，或故事从什么事开始？一句话就够。',theme?[['auto','请你构思']]:[]);
  }
  let brief=r.brief||instructions[action]||'围绕已有设定创作首集';
  if(original)brief+='\n原简介：'+original;
  if(r.topic!=null&&themes[r.topic])brief+='\n参考题材：'+themes[r.topic][0]+'。可选元素：'+themes[r.topic][5];
  const entry=book?.entries.find(e=>e.id===r.entry);
  t.job={action,brief:brief.slice(0,2900),book:book?.id,bookTitle:book?.title,entry:entry?.id,
    album:album?.id,albumTitle:album?.title,original,rev:book?.rev||0,items:[],index:0};
  // Verbatim author text needs no model and still goes through approval.
  const literal=action==='intro'&&r.brief?.match(/简介\s*(?:改为|改成|写成|填为|填入|设为)\s*[：:]\s*([\s\S]+)/);
  if(literal){
    t.job.items.push({type:'plot',title:album.title,content:literal[1].trim(),question:''});
    add(t,'这是你指定的简介。请核对后确认填入《'+album.title+'》。');
    return;
  }
  add(t,(book?'我会参考《'+book.title+'》'+(entry?'的「'+entry.title+'」':'')+'。':'')+
    (action==='start'?'先写主角和人物关系，再写首集剧情。':'我先起草'+skills[action][0]+'。')+'你确认后再保存。');
  await generate(t,notify);
}
function direct(text){
  if(isHumanSupportRequest(text))return 'human';
  if(/(推荐|找|查|有哪些|适合|看看).*(挑战赛|主题活动)/.test(text))return 'activities';
  if(/(推荐|找|选|看看).*(题材|热点|选题)/.test(text)&&!/(首集|第一集)/.test(text))return 'themes';
  if(/(复盘|播放表现|播放数据|数据表现|哪部.*播放)/.test(text))return 'insights';
  if(/(分账|结算|签约|合作|审核|开通).*(规则|政策|流程|条件)|怎么参与.*合作/.test(text))return 'support';
  if(/(缺什么|缺哪些|缺资料|缺材料|缺项|待补|待办|检查|还差什么|能发布|能发吗|还要补)/.test(text)&&!/(剧情|人物关系|续写|故事|角色|世界书)/.test(text))return 'review';
  if(/(写|改|填|润色).*简介|简介\s*(改为|改成|写成|填为|填入|设为)/.test(text))return 'intro';
  if(/(写|做|创作|生成).*(首集|第[一1]集)/.test(text))return 'start';
  if(/续写|下一场|下一集/.test(text))return 'plot';
  return '';
}
function named(rows,text){return rows.filter(r=>text.includes(r.title)).sort((a,b)=>b.title.length-a.title.length)[0]}
async function plan(t,text,ctx,books,albums){
  await pace(t);
  const history=t.messages.slice(-7,-1).map(m=>({role:m.role,content:m.text.slice(0,600)}));
  const mentioned=[text,ctx.label,...history.map(m=>m.content)].join('\n');
  const titles=rows=>rows.map(row=>row.title).filter(name=>name&&mentioned.includes(name)).slice(0,60);
  const response=await fetch('/api/creator-plan',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({message:text,context:ctx.label,history,books:titles(books),albums:titles(albums)}),
    signal:AbortSignal.timeout(45000)});
  const r=await response.json();
  if(!response.ok)throw Error(r.error||'暂时无法理解这个请求，请稍后重试。');
  return r;
}
export async function submit(t,text,ctx,notify,skill='',choice=''){
  if(!t.job&&!t.waiting&&!skill&&!choice&&/^讨论一下/.test(text)){
    const p=await plan(t,text,ctx,ctx.none?[]:wiki.listBooks(),ctx.none?[]:ops.albums());
    validateSpace(t);
    if(!p.reply)throw Error('暂时没能整理出讨论建议，请重试。');
    add(t,p.reply);return;
  }
  if(isHumanSupportRequest(text)&&!choice)return execute(t,{action:'human'},notify);
  if(t.job){
    if(t.job.items.length<steps(t.job).length)return generate(t,notify);
    if(/^(确认|保存|收录|确定|好|可以|确认保存|确认收录)[！。]?$/.test(text)){
      add(t,'请检查草稿，点击下方确认按钮保存。');return;
    }
    return generate(t,notify,text);
  }
  const w=t.waiting;
  t.waiting=null;
  const bookCheck=/(缺什么|缺哪|还差|检查|下一步|补什么|完善)/.test(text)&&
    !/(专辑|发布|简介|审核)/.test(text)&&(ctx.book||/世界书|设定/.test(text)||named(wiki.listBooks(),text));
  const explicit=skill||(bookCheck?'gaps':direct(text));
  if(w&&!skill&&(choice||!explicit||explicit===w.request.action)){
    const r={...w.request},m=text.match(/^第?([一二三四五六七八九]|\d+)个?$/);
    const ordinal=m?(Number(m[1])||'一二三四五六七八九'.indexOf(m[1])+1):0;
    const selected=w.choices.find(([id,title])=>choice===id||text.includes(title))||w.choices[ordinal-1];
    if(w.kind==='brief'){r.brief=text;r.answered=true}
    else if(selected){
      if(w.kind==='book'&&selected[0]==='new')r.fresh=true;
      else r[w.kind]=selected[0];
      if(!choice&&!ordinal&&text!==selected[1])r.brief=[r.brief,text].filter(Boolean).join('。');
    }else if(w.kind==='topic'){r.brief=text}
    else return wait(t,r,w.kind,'请选择下方的作品，或者告诉我完整名称。',w.choices);
    return execute(t,r,notify);
  }
  const books=wiki.listBooks(),albums=ops.albums();
  if(!explicit&&currentMode==='kairos'){
    const nav=detectNavigation(text);
    if(nav==='income'||nav==='content'||nav==='upload'){
      const links=nav==='income'?[{label:'查看收益',href:'/kairos/income'},{label:'查看结算',href:'/kairos/settlement'}]:
        [{label:'打开专辑管理',href:'/kairos/list'},{label:'创建专辑',href:'/kairos/album/create'}];
      add(t,nav==='income'?'可以查看本机演示的收益和结算明细。':
        '可以先选择专辑，或创建新专辑。我也可以检查发布前还缺什么。',{links});
      return;
    }
    if(nav==='data')return execute(t,{action:'insights',album:named(albums,text)?.id||ctx.album},notify);
  }
  const p=explicit?{action:explicit,brief:skill&&text===skills[skill][0]?'':text}:await plan(t,text,ctx,ctx.none?[]:books,ctx.none?[]:albums);
  validateSpace(t);
  const fresh=ctx.none||/新(的)?故事|新建世界|从零/.test(text);
  const book=named(books,text)||books.find(b=>b.title===p.book)||bookBy(ctx.book);
  const album=named(albums,text)||albums.find(a=>a.title===p.album)||albumBy(ctx.album);
  const brief=p.brief;
  const targetBook=!fresh&&book&&(!album||p.action!=='intro'||text.includes(book.title))?book.id:null;
  const r={...p,brief,book:targetBook,entry:targetBook===ctx.book?ctx.entry:'',album:/全部|所有/.test(text)?null:album?.id,topic:ctx.topic,fresh};
  if(p.action==='support'&&!skill)r.brief=text;
  if(p.action==='review'&&r.album)t.ref={label:'专辑 · '+album.title,album:album.id,from:t.source?.path};
  if(p.action==='review'&&/(写|填|起草|补).*简介/.test(text)){
    await execute(t,r,notify);
    return execute(t,{...r,action:'intro',brief:text.split(/[：:]/).slice(1).join('：')},notify);
  }
  return execute(t,r,notify);
}
