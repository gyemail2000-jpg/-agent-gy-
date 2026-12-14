import {draftErrors} from './assistant-review.js';

const names={fix:'待修改',sign:'待签约',draft:'草稿',recent:'最近更新'};
let group,feed='notice',featuredId;
const byDate=(a,b)=>String(b.updated||b.created||'').localeCompare(String(a.updated||a.created||''));
// Homepage art belongs to the two seeded examples only. Never write it to the album.
const samplePosters={
  'kairos-demo-0':{title:'山野来信',file:'mountain-letter',intro:'乡村邮递员林夏在旧邮局找到一封无名来信。'},
  'kairos-demo-2':{title:'萌宠日记',file:'pet-diary',intro:'小狗第一次坐上火车，也第一次看见了海。'}
};
function poster(a){
  const sample=samplePosters[a?.id];
  return sample&&a.title===sample.title?sample:null;
}
const illustration=a=>poster(a)?'/assets/kairos-home/'+poster(a).file+'.webp':a?.image;
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
const sparkle='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4c1 5 2 7 8 8-6 1-7 3-8 8-1-5-2-7-8-8 6-1 7-3 8-8ZM19 2v6m-3-3h6"/></svg>';
const chevron='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
function spotlight(list,step=0){
  const drafts=list.filter(a=>a.status==='草稿').sort(byDate);
  const selected=Math.max(0,drafts.findIndex(a=>a.id===featuredId));
  const index=drafts.length?(selected+step+drafts.length)%drafts.length:0;
  const a=drafts[index],sample=poster(a);
  featuredId=a?.id;
  const title=a?(a.title||'未命名专辑'):'开始一部新漫剧';
  const intro=a?.fields?.intro||a?.intro||sample?.intro||(a?'':'从一段故事或一个角色开始。');
  const link=a?'/kairos/list/edit?cid='+encodeURIComponent(a.id):'/kairos/album/create';
  return `<div class="kd-scene">
    ${a?`<a class="kd-draft-cover" title="${esc(intro)}" href="${link}" aria-label="编辑${esc(title)}">
      ${esc(Array.from(title)[0])}${illustration(a)?`<img class="kd-scene-art" src="${esc(illustration(a))}" alt="">`:''}
    </a>`:''}
    <div class="kd-caption" aria-live="polite">
      <div class="kd-kicker">${a?'最近草稿':'火龙漫剧'}
        ${drafts.length>1?`<div class="kd-pager">
          <button type="button" data-kd-step="-1" aria-label="上一部草稿">${chevron}</button>
          <span>${index+1} / ${drafts.length}</span>
          <button type="button" data-kd-step="1" aria-label="下一部草稿">${chevron}</button></div>`:''}
      </div>
      <h2 title="${esc(title)}"><a href="${link}">${esc(title)}</a></h2>
      <p>${esc(a?draftStatus(a):intro)}</p>
    </div>
    <div class="kd-scene-actions">
      <a href="${link}">${a?'继续创作':'新建专辑'} ${arrow}</a>
      ${a?`<button type="button" data-ai-album="${esc(a.id)}">${sparkle} 和 AI 共创</button>`:
        `<a href="/homepage?space=kairos&tool=assets">新建世界书</a>`}
    </div>
  </div>`;
}
const category=a=>a.review==='未通过'?'fix':a.review==='待签署合同'?'sign':a.status==='草稿'?'draft':'recent';
function draftStatus(a){
  const issues=draftErrors(a);
  if(!issues.length)return '资料已填齐，待复核';
  const field=issues[0].message.split('：')[0];
  return '待完善'+field+(issues.length>1?'等 '+issues.length+' 项':'');
}

function row(a){
  const id=encodeURIComponent(a.id),kind=category(a);
  const title=a.title||'未命名专辑';
  const detail='/kairos/list/'+id,edit='/kairos/list/edit?cid='+id;
  const route=kind==='draft'||kind==='fix'?edit:detail;
  const status=kind==='fix'?'资料审核未通过':kind==='sign'?'审核通过，待签署合同':
    kind==='draft'?draftStatus(a):a.review||a.status;
  const action=kind==='sign'?kmButton('查看状态','contract','data-id="'+esc(a.id)+'"'):
    '<a href="'+route+'">'+({fix:'修改资料',draft:'继续编辑',recent:'查看详情'})[kind]+'</a>';
  return `<li data-kind="${kind}"><a class="kd-item" href="${route}">
    <span class="kd-cover" aria-hidden="true">${esc(Array.from(title)[0])}${illustration(a)?`<img src="${esc(illustration(a))}" alt="">`:''}</span>
    <span><strong>${esc(title)}</strong><small>${esc(status)}</small></span>
    </a><span class="kd-next">${action}</span></li>`;
}

function work(list){
  const groups={fix:[],sign:[],draft:[],recent:[...list].sort(byDate)};
  for(const a of groups.recent)if(category(a)!=='recent')groups[category(a)].push(a);
  if(!group)group=Object.keys(names).find(k=>groups[k].length)||'recent';
  const rows=groups[group];
  return `<div class="kd-title"><h2>我的专辑</h2>
    <a href="/homepage?space=kairos&tool=assistant&mode=review">检查待办</a>
    <a href="/kairos/list">全部 ${list.length} 部 ${chevron}</a></div>
    <section class="kd-feature" aria-label="最近草稿">${spotlight(list)}</section>
    <div class="kd-filters" role="group" aria-label="筛选专辑">${Object.entries(names).map(([key,label])=>
      `<button type="button" data-kd-group="${key}" aria-pressed="${key===group}">${label}${key==='recent'?'':' <span>'+groups[key].length+'</span>'}</button>`).join('')}</div>
    ${rows.length?`<ul class="kd-list" aria-label="${names[group]}专辑">${rows.map(row).join('')}</ul>`:
      `<div class="kd-empty">${list.length?'暂无'+names[group]+'专辑':'还没有专辑。<a href="/kairos/album/create">新建专辑 ›</a>'}</div>`}`;
}
function homeChallenges(rest) {
  const section = rest.querySelector('.kh-challenges');
  if (!section) return '';
  const heading = section.querySelector('.kh-heading > div');
  const title = document.createElement('h1');
  title.textContent = '挑战赛专区';
  heading.replaceChildren(title);
  const grid = section.querySelector('.kh-challenge-grid');
  if (grid) {
    grid.id = 'kd-contest-list';
    const count = grid.children.length;
    section.insertAdjacentHTML('beforeend', `<button type="button" class="kd-show-contests"
      aria-controls="kd-contest-list" aria-expanded="false">
      <span>查看全部 ${count} 场</span><span>收起赛事</span>${chevron}</button>`);
  }
  return `<div class="kh-home kd-contests">${section.outerHTML}</div>`;
}
export function kairosDesk(list,notices,rest){
  return `<div class="kd-home">
    ${homeChallenges(rest)}
    <div class="kd-main">
      <section class="kd-works">${work(list)}</section>
      ${window.centerInsights('kairos')}
    </div>
    <section class="kd-feed"><div class="kd-title">
      ${[['notice','公告'],['cases','优秀案例']].map(([k,v])=>
        `<button type="button" data-kd-feed="${k}" aria-pressed="${feed===k}">${v}</button>`).join('')}
      <a href="https://mp.v.qq.com/kairos/opc-intro" target="_blank" rel="noopener">创作者成长计划 ↗</a>
    </div>
    <div data-kd-panel="notice" ${feed==='notice'?'':'hidden'}>
      ${notices}<a class="kd-more" href="/homepage/notice?space=kairos">全部公告 ›</a>
    </div>
    <div class="kh-home" data-kd-panel="cases" ${feed==='cases'?'':'hidden'}>${rest.querySelector('.kh-cases')?.outerHTML||''}</div>
    </section></div>`;
}

document.addEventListener('error',e=>{
  if(e.target.matches?.('.kd-cover img,.kd-scene-art'))e.target.remove();
},true);
document.addEventListener('click',e=>{
  const more = e.target.closest('.kd-show-contests');
  if(more){
    const expanded = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(expanded));
    more.closest('.kh-challenges').classList.toggle('kd-expanded', expanded);
    return;
  }
  const button=e.target.closest('[data-kd-group],[data-kd-feed],[data-kd-step]');
  if(!button)return;
  if(button.dataset.kdStep){
    const feature=button.closest('.kd-feature');
    feature.innerHTML=spotlight(kmRecords(),Number(button.dataset.kdStep));
    feature.querySelector('[data-kd-step="'+button.dataset.kdStep+'"]')?.focus({preventScroll:true});
    return;
  }
  if(button.dataset.kdGroup){
    group=button.dataset.kdGroup;
    const section=button.closest('.kd-works');
    section.innerHTML=work(kmRecords());
    section.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    return;
  }
  feed=button.dataset.kdFeed;
  const section=button.closest('.kd-feed');
  section.querySelectorAll('[data-kd-feed]').forEach(b=>b.setAttribute('aria-pressed',b===button));
  section.querySelectorAll('[data-kd-panel]').forEach(panel=>panel.hidden=panel.dataset.kdPanel!==feed);
});
