import {assistantPage,refreshAI} from './center-assistant.js';
import { importDrafts } from './workspace-host.js';
import { studioPage } from './center-studio.js';
import { rankingPage } from './center-ranking.js';
import { worldPage } from './center-world.js';
import './center-insights.js';
import {homeRevenue, homeConsumption, homeReviews} from './kairos-home-overview.js';

const tools = [
  ['hot', '热点选题', '从热榜找创作灵感', 'ranking', '0e322943848f7b71.jpg'],
  ['story', '故事', '梳理主线与情节', 'ip', '236560e870eadefc.jpg'],
  ['role', '角色', '设计人物与关系', 'user', 'audit/directions/c3292k8gmb7.jpg'],
  ['board', '分镜', '把剧情拆成镜头', 'video', 'audit/directions/a32975h89ue.jpg'],
  ['assets', 'IP 世界', '和 AI 共创世界书', 'ip', 'world-harbor.webp'],
];
const destinations = tools.filter(([key]) => key === 'hot' || key === 'assets');
const editors = tools.filter(item => !destinations.includes(item));
const homeURL = () => '/homepage?space=' + currentMode;
const toolURL = key => homeURL() + '&tool=' + key;
function selectedTool() {
  if (document.body.dataset.page !== '/homepage') return '';
  const key = new URLSearchParams(location.search).get('tool');
  return key === 'assistant' || tools.some(([id]) => key === id) ? key : '';
}
function isKairosHome() {
  return currentMode === 'kairos' && document.body.dataset.page === '/homepage' && !selectedTool();
}
function header() {
  importDrafts();
  queueMicrotask(refreshAI);
  document.body.classList.toggle('kh-online-mode', isKairosHome());
  const tool = selectedTool();
  const active = editors.some(([id])=> id===tool) ? 'assets' : tool;
  const kairos = currentMode==='kairos';
  const tabs = [['', '首页', '', 'home'], ...destinations, ['assistant','创作AI']];
  return `<div class="cc-identity">
      <a class="cc-brand" href="${homeURL()}"><img src="/assets/logo-dark.svg" alt="腾讯视频"></a>
      <label class="cc-space" title="切换创作空间">
        ${kairos?'<img src="/assets/huolong-brand.png" alt="">':''}
        <span aria-hidden="true">${kairos?'火龙漫剧':esc(spaceName())}</span>
        <select id="space-select" aria-label="切换创作空间">${SPACE_OPTIONS.map(([id, name]) =>
          `<option value="${id}" ${id === currentMode ? 'selected' : ''}>${name}</option>`).join('')}</select>
      </label>
    </div>
    <nav class="cc-tabs" aria-label="智能创作">${tabs.map(([id,name]) =>
      `<a href="${id ? toolURL(id) : homeURL()}" ${id === active ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
    <div class="cc-controls">
      <button data-admin="messages" aria-label="创作平台消息通知" title="消息通知">${auditIcon('bell')}</button>
      <button class="profile-button" data-admin="profile-menu" aria-label="账号菜单"><img src="/assets/audit/avatar.svg" alt=""></button>
    </div>`;
}

function publishing() {
  if (currentMode === 'self') return [
    ['发布视频', '上传单条视频', 'video', '/publishVideo/video'],
    ['发布专辑', '发布系列内容', 'grid', '/publishVideo/cover'],
    ['视频管理', '查看发布状态', 'chart', '/manage/0'],
    ['专辑管理', '更新专辑内容', 'task', '/cover'],
  ];
  if (currentMode === 'kairos') return [
    ['新建专辑', '填写漫剧资料', 'grid', '/kairos/album/create'],
    ['上传正片', '先选择专辑', 'video', '/kairos/list'],
    ['专辑管理', '查看审核进度', 'task', '/kairos/list'],
    ['挑战赛', '参与主题创作', 'ranking', 'challenges'],
  ];
  if (currentMode === 'vertical_short_series') return [
    ['上传剧本', '提交剧本资料', 'ip', '/shortSeries/create'],
    ['剧本管理', '查看评估进度', 'task', '/shortSeries'],
  ];
  return [
    currentMode === 'tiny_program'
      ? ['发布专辑','前往自媒体', 'grid','publish-self-album']
      : ['新建项目','发起合作申请', 'video','new-project'],
    ['项目管理', '查看合作进度', 'task',vipPath()],
    ['收益管理', '查看分账收益', 'wallet',vipPath('profit/income')+'/total'],
    ['结算管理', '查看结算明细', 'chart',vipPath('profit/settlement')],
  ];
}

function publishItem([name, description, icon, target], compact = false, glyph = ico) {
  const content = `<i class="cc-badge">${glyph(icon)}</i><strong>${name}</strong>${compact ? '' : '<small>'+description+'</small>'}`;
  if (target.startsWith('/')) return `<a href="${target}">${content}</a>`;
  return `<button type="button" data-space-action="${target}">${content}</button>`;
}
const previousSidebar = sideBar;
function sidebar() {
  if (isKairosHome()) return previousSidebar();
  const wrapper = document.createElement('div');
  wrapper.innerHTML = previousSidebar();
  const home = wrapper.querySelector('[href="/homepage"]');
  home.href = homeURL();
  if (selectedTool()) home.classList.remove('selected');
  const publish = wrapper.querySelector('.publish-nav');
  publish.hidden = true; // The assistant reads this canonical publishing route.
  publish.insertAdjacentHTML('afterend', `<details class="cc-publish-menu"><summary aria-label="展开发布入口">${ico('publish')}${publishTitle()}<span>⌄</span></summary>
    <div>${publishing().map(item => publishItem(item, true)).join('')}</div></details>`);
  const tool = selectedTool();
  if (tool) {
    const links = tool === 'hot' ? destinations : [['assets', '我的素材库', '', 'ip'], ...editors];
    const aside = wrapper.querySelector('aside');
    aside.innerHTML = `<div hidden>${aside.innerHTML}</div>` + links.map(([id, label, , icon]) =>
      `<a class="nav-item ${id===tool?'selected':''}" aria-label="${label}" href="${toolURL(id)}${id==='assets' && tool!=='hot'?'&library=1':''}">${ico(icon)}${label}</a>`).join('') +
      `<a class="nav-item" href="${homeURL()}" aria-label="返回首页">${ico('home')}返回首页</a>`;
  }
  wrapper.querySelector('aside').insertAdjacentHTML('beforeend',
    '<div class="cc-help"><button type="button" data-admin="help">常见问题</button><button type="button" data-admin="support">客服</button></div>');
  return wrapper.innerHTML;
}

function publishTitle() {
  return isPartnerSpace() ? '项目合作' : currentMode === 'vertical_short_series' ? '剧本合作' : '作品发布';
}
function records() {
  if (currentMode === 'kairos') return kmRecords();
  if (isPartnerSpace()) return demo.spaceProjects[currentMode];
  if (currentMode === 'vertical_short_series') return demo.scripts;
  return demo.videos;
}
function resumeLink(list) {
  const item = list.find(row => row.status === '草稿' || (isPartnerSpace() && row.stage === 0));
  if (!item) return '';
  const id = encodeURIComponent(item.id);
  const route = isPartnerSpace() ? vipPath('project/info')+'/' :
    currentMode === 'kairos' ? '/kairos/list/edit?cid=' :
    currentMode === 'vertical_short_series' ? '/shortSeries/edit?id=' : '/publishVideo/video?id=';
  return `<a href="${route + id}" title="${esc(item.title)}">继续编辑 ›</a>`;
}
function profile(list) {
  const stats = isPartnerSpace()
    ? [['项目',list.length],['待补充资料',list.filter(r=>r.stage===0).length]]
    : [[currentMode==='kairos' ? '专辑' : currentMode==='self' ? '视频' : '剧本',list.length],
       ['草稿',list.filter(r=>r.status==='草稿').length],
       ['待修改',list.filter(r=>r.status==='未通过' || r.review==='未通过').length]];
  return `<div class="cc-profile"><a href="/account"><img src="/assets/audit/avatar.svg" alt="账号设置"></a>
    <div><div><b>${esc(demo.profile.name)}</b><span>${esc(spaceName())}</span><span>${esc(demo.profile.bio)}</span></div>
    <div>${stats.map(([name,value])=>`<span>${name} <b>${value}</b></span>`).join('')}</div></div>
    ${currentMode==='kairos'?`<a class="cc-assistant-link" href="${toolURL('assistant')}&mode=review"><img src="/assets/creator-mascot.png" alt="">检查专辑待办 ›</a>`:''}</div>`;
}

const oldHome = homePage;
function toolCards(items) {
  return `<div class="cc-tools">${items.map(([key,name,desc,,cover]) =>
    `<a href="${toolURL(key)}"><span class="cc-art"><img src="/assets/${cover}" alt=""></span><span><strong>${name}</strong><small>${desc}</small></span></a>`).join('')}</div>`;
}
function recentItems(list) {
  const rows = list.slice(0,2).map(item => {
    let route, status = item.status;
    const id = encodeURIComponent(item.id);
    if (isPartnerSpace()) {
      status = projectSteps()[item.stage];
      route = vipPath('project/info') + '/' + id;
    } else if (currentMode === 'vertical_short_series') route = '/shortSeries/edit?id=' + id;
    else if (currentMode === 'kairos') route = status === '草稿' ? '/kairos/list/edit?cid='+id : '/kairos/list/'+id;
    else route = status === '已发布' ? '/analysis/video/'+id : '/publishVideo/video?id='+id;
    return `<a href="${route}"><span>${esc(item.title)}</span><small>${esc(status)} ›</small></a>`;
  });
  return rows.length ? `<div class="cc-recent"><b>${isPartnerSpace()?'近期项目':'近期作品'}</b>${rows.join('')}</div>` : '';
}
function centerHome() {
  const tool = selectedTool();
  const params = new URLSearchParams(location.search);
  if (tool === 'assistant') return assistantPage();
  if (tool === 'hot') return rankingPage();
  if (tool === 'assets') {
    if (params.has('library') || params.has('filter')) return `<div class="cc-home"><section class="cc-card cc-world"><a href="${toolURL('assets')}">‹ 我的世界书</a>${toolCards(editors)}</section>${studioPage(tool)}</div>`;
    return worldPage();
  }
  if (tool) return studioPage(tool);
  if (currentMode === 'kairos') {
    return oldHome(noticeSection => `<div class="kh-dashboard">
      <div class="kh-dashboard-primary">${homeRevenue()}${homeConsumption()}</div>
      <div class="kh-dashboard-side">${homeReviews()}${noticeSection}</div>
    </div>`);
  }
  const rest = document.createElement('div');
  rest.innerHTML = oldHome();
  const noticesHTML = notices();
  rest.querySelectorAll('.partner-home>.space-top,.script-home>aside>section:first-child,.dashboard-left>.panel:first-child').forEach(n=>n.remove());
  rest.querySelectorAll('.dashboard-right>.panel').forEach(n=>{
    if (n.querySelector('.notice-row')) n.remove();
  });
  const list = records();
  return `<div class="cc-home">${profile(list)}<div class="cc-grid">
    <section class="cc-card"><div class="cc-heading"><h2>${publishTitle()}</h2>${resumeLink(list)}</div><div class="cc-publish">${publishing().map(item=>publishItem(item)).join('')}</div>${recentItems(list)}</section>
    <section class="cc-card cc-creative"><h2>智能创作</h2>${toolCards(destinations)}</section>
    ${window.centerInsights(currentMode)}
    <section class="cc-card"><div class="cc-heading"><h2>通知</h2><a href="/homepage/notice?space=${currentMode}">查看更多 ›</a></div>
    <div class="cc-notices">${noticesHTML}</div></section>
    </div><div class="cc-more">${rest.innerHTML}</div></div>`;
}

adminHeader = header;
sideBar = sidebar;
homePage = centerHome;
document.addEventListener('click', e => {
  if (e.target.closest('[data-space-action="challenges"]')) {
    if (!document.querySelector('.kh-challenges')) go(homeURL());
    document.querySelector('.kh-challenges')?.scrollIntoView({ block: 'start' });
  }
  const menu = document.querySelector('.cc-publish-menu[open]');
  if (menu && !e.target.closest('.cc-publish-menu summary')) menu.open = false;
});
