/* Homepage revision based on the live Kairos workspace, 2026-11-05. */
const kairosHomeState = { joinedOnly: false, returnFocus: null };
const kairosPreviousHome = homePage;
homePage = function (renderSummary) {
  if (currentMode !== 'kairos') return kairosPreviousHome();
  const old = document.createElement('div');
  old.innerHTML = kairosPreviousHome();
  const cases = old.querySelector('.case-grid')?.outerHTML || '';
  const notices = `<section class="kh-notices"><div class="kh-heading"><h3>公告</h3><a href="/homepage/notice?space=kairos">更多 ›</a></div>${KAIROS_HOME_DATA.notices.map(n => `<a class="kh-notice" href="/neo/kairos/notice/${n.id}"><span>${esc(n.title)}</span><time>${n.date.slice(5,10)}</time></a>`).join('')}</section>`;
  return `<div class="kh-home">
  ${renderSummary ? renderSummary(notices) : notices}
  <a class="kh-banner" href="https://mp.v.qq.com/kairos/opc-intro" target="_blank" rel="noopener" aria-label="了解火龙漫剧创作者成长计划"><img src="/assets/kairos-home/growth-banner.jpg" alt="火龙漫剧创作者成长计划"></a>
  <section class="kh-challenges"><div class="kh-heading"><div><h3>挑战赛专区</h3><span>参与主题创作，赢算力与现金奖励</span></div><button class="kh-joined ${kairosHomeState.joinedOnly?'active':''}" data-kh="joined" aria-pressed="${kairosHomeState.joinedOnly}">${ico('user')} 我参与的</button></div><div class="kh-challenge-scroll" tabindex="0" aria-label="挑战赛列表">${kairosChallengeCards()}</div></section>
  <section class="kh-cases"><div class="kh-heading"><h3>优秀案例</h3></div>${cases}</section></div>`;
};
function kairosRemaining(activity) {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.ceil((Date.parse(activity.end+'T00:00:00Z')-today)/86400000);
  return days < 0 ? '活动已结束' : days === 0 ? '今日结束' : `离结束还有${days}天`;
}
function kairosChallengeCards() {
  const joined = new Set(demo.albums.filter(a => a.status !== '草稿').map(a => a.fields?.stageId));
  const list = KAIROS_HOME_DATA.activities.filter(a => !kairosHomeState.joinedOnly || joined.has(a.id));
  if (!list.length) return `<div class="kh-empty">${ico('video')}<p>暂无参与的挑战赛</p><button data-kh="joined">查看全部挑战赛</button></div>`;
  return `<div class="kh-challenge-grid">${list.map(a => `<article class="kh-challenge"><button class="kh-challenge-open" data-kh="detail" data-id="${a.id}" aria-label="查看${esc(a.title)}活动详情"><img src="${a.image}" alt=""><div><h4>${esc(a.title)}</h4><p title="${esc(a.description)}">${esc(a.description)}</p><span class="kh-reward">${esc(a.reward)}</span><span class="kh-deadline">${kairosRemaining(a)}</span></div></button><a class="kh-submit" href="/kairos/album/create?stageId=${a.id}">投稿</a></article>`).join('')}</div>`;
}
function kairosActivityBody(a) {
  return `<img class="kh-detail-banner" src="${a.banner}" alt="${esc(a.name)}"><div class="kh-detail-content"><h2>${esc(a.name)}</h2><section class="kh-detail-basic"><span class="kh-status">${kairosRemaining(a)==='活动已结束'?'已结束':'进行中'}</span><b>活动时间</b><p>${a.start}—${a.end}</p><b>参与方式</b><p>在腾讯视频创作平台PC端—漫剧创作（火龙漫剧）“挑战赛专区”发布，或发布作品时关联本场指定话题词 #${esc(a.name)}#</p><b>活动奖励</b><p>创作者可获得双周激励与赛季激励，详细激励规则见活动细则</p></section>${a.sections.map(s => `<section class="kh-rule"><h3>${esc(s.title)}</h3><div class="kh-rule-copy">${s.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</div><button data-kh="expand" aria-expanded="false">展开更多⌄</button></section>`).join('')}</div><div class="kh-detail-bottom"><label><input type="checkbox" data-kh-agreement>我已阅读并同意遵守 <a href="https://v.qq.com/biu/agreement?type=Incentiveactivities" target="_blank" rel="noopener">《激励活动合作框架协议》</a></label><button data-kh="contribute" data-id="${a.id}">立即投稿</button><p class="kh-agreement-error" role="alert" hidden>请先阅读并勾选合作协议</p></div>`;
}
function kairosOpenActivity(id, trigger) {
  const a = KAIROS_HOME_DATA.activities.find(a => a.id === id);
  if (!a) return;
  kairosCloseActivity(false);
  kairosHomeState.returnFocus = trigger || document.activeElement;
  const drawer = document.createElement('dialog');
  drawer.id = 'kh-activity-drawer';
  drawer.className = 'kh-detail kh-drawer';
  drawer.setAttribute('aria-label', a.name+'活动详情');
  drawer.innerHTML = `<div class="kh-detail-tools"><a href="/kairos/challenge?stageId=${a.id}" aria-label="全屏打开活动详情">↗</a><button data-kh="close" aria-label="关闭活动详情">×</button></div><div class="kh-detail-scroll">${kairosActivityBody(a)}</div>`;
  document.body.append(drawer);
  drawer.showModal();
  drawer.addEventListener('cancel', e => { e.preventDefault(); kairosCloseActivity(); });
}
function kairosCloseActivity(restore = true) {
  const drawer = document.getElementById('kh-activity-drawer');
  if (drawer) { drawer.close(); drawer.remove(); }
  if (restore && kairosHomeState.returnFocus?.isConnected) kairosHomeState.returnFocus.focus();
}
const kairosHomePreviousPage = adminPage;
adminPage = function (p) {
  if (p.startsWith('/neo/kairos/notice/')) {
    const n = KAIROS_HOME_DATA.notices.find(n => p.endsWith(n.id));
    if (n) return `<article class="kh-notice-page"><a href="/homepage?space=kairos">‹ 返回首页</a><h1>${esc(n.title)}</h1><time>${n.date}</time><div class="kh-notice-body">${n.html}</div></article>`;
  }
  if (p === '/homepage/notice' && currentMode === 'kairos') return `<section class="kh-notice-page"><a href="/homepage?space=kairos">‹ 返回首页</a><h1>公告</h1>${KAIROS_HOME_DATA.notices.map(n=>`<a class="kh-notice" href="/neo/kairos/notice/${n.id}"><span>${esc(n.title)}</span><time>${n.date.slice(0,10)}</time></a>`).join('')}</section>`;
  if (p === '/kairos/challenge') {
    const a = KAIROS_HOME_DATA.activities.find(a=>a.id===new URLSearchParams(location.search).get('stageId'));
    return a ? `<a class="kh-back" href="/homepage?space=kairos">‹ 返回首页</a><article class="kh-detail kh-detail-page">${kairosActivityBody(a)}</article>` : '<section class="panel">未找到活动 <a href="/homepage?space=kairos">返回首页</a></section>';
  }
  return kairosHomePreviousPage(p);
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-kh]');
  if (!b) return;
  switch (b.dataset.kh) {
    case 'joined': kairosHomeState.joinedOnly = !kairosHomeState.joinedOnly; renderAdmin(); document.querySelector('.kh-joined')?.focus(); break;
    case 'detail': kairosOpenActivity(b.dataset.id,b); break;
    case 'close': kairosCloseActivity(); break;
    case 'expand': {const expanded=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(expanded));b.closest('.kh-rule').classList.toggle('expanded',expanded);b.textContent=expanded?'收起⌃':'展开更多⌄';break;}
    case 'contribute': {
      const parent=b.closest('.kh-detail-bottom');
      if (!parent.querySelector('input').checked) { parent.querySelector('.kh-agreement-error').hidden=false; parent.querySelector('input').focus(); return; }
      const id=b.dataset.id;kairosCloseActivity(false);go('/kairos/album/create?stageId='+id);break;
    }
  }
});
// Keep the selected challenge in the draft and resulting album, never mark merely opening it as participating.
const kairosHomeUploadContext = uploadContext;
uploadContext = function(key) {
  const stageId = key==='kairos' ? new URLSearchParams(location.search).get('stageId') : null;
  const activity = KAIROS_HOME_DATA.activities.find(a=>a.id===stageId);
  if (!activity) return kairosHomeUploadContext(key);
  const draftKey = 'kairos:challenge:'+stageId;
  if (!uploadSession.drafts[draftKey]) {
    const base = kairosHomeUploadContext(key);
    uploadSession.drafts[draftKey] = {...base,record:null,draftKey,values:{stageId,stageName:activity.name},files:{},dirty:false};
    for(const f of uploadFieldList(UploadCatalog[key])) {
      if(f.default!==undefined) uploadSession.drafts[draftKey].values[f.key]=structuredClone(f.default);
      if(f.type==='repeat') uploadSession.drafts[draftKey].values[f.key]=Array.from({length:f.minItems??1},()=>({}));
    }
  }
  return uploadSession.drafts[draftKey];
};
const kairosHomeUploadNav = uploadNav;
uploadNav = function(state) {
  const activity=KAIROS_HOME_DATA.activities.find(a=>a.id===state.values.stageId);
  return kairosHomeUploadNav(state)+(activity?`<div class="kh-stage-note"><span>参与挑战赛：<strong>${esc(activity.name)}</strong></span><button type="button" data-kh="detail" data-id="${activity.id}">查看活动规则 ›</button></div>`:'');
};
