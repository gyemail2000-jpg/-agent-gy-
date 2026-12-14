import { installHumanSupport } from './creator-human-support.js?v=58';
import { installPageNavigation } from './creator-page-navigation.js?v=58';
import { installHotspot, installHotspotIntent, isHotspotRequest } from './creator-hotspot.js?v=58';

/* A login-free stand-in for the Knot conversation.

   Why this exists: the real SDK talks to knot.woa.com from a cross-origin
   iframe and needs an iOA login. Without that session it renders a raw browser
   error ("Failed to fetch" on Chrome, "Load failed" on iOS WebKit) into the
   message list. A prototype handed to other people cannot depend on every
   viewer being logged in, so the host falls back here instead.

   The markup mirrors only the DOM contract our injected cards rely on:
   .chat-shell__content / .ag-message-node / textarea.chat-input-editor /
   button.chat-input__action-btn--send. Everything in this file is local and
   clearly labelled as sample content; it never pretends to be an AI answer. */

const list = document.getElementById('messages');
const editor = document.querySelector('textarea.chat-input-editor');
const send = document.querySelector('button.chat-input__action-btn--send');
const report = (type, extra = {}) => window.parent.postMessage({ type, ...extra }, location.origin);

const humanSupport = installHumanSupport(document);
const hotspot = installHotspot(document);
const hotspotIntent = installHotspotIntent(document, (request) => hotspot.showBoard(request));
const pageNavigation = installPageNavigation(document, (key) =>
  window.parent.postMessage({ type: 'creator-navigate', key }, location.origin));

const NOTE = '<small class="demo-note">以上为演示模式示例回复，未调用 AI。连接真实助手后可获得模型回答。</small>';

/* The sidebar must never invent conversations. In demo mode it shows the
   prompts this viewer actually sent, persisted locally and explicitly marked
   as demo sessions by the shell. */
const DEMO_SESSIONS_KEY = 'creator-demo-sessions';
let demoSessions = [], currentTitle = '';
try { demoSessions = JSON.parse(sessionStorage.getItem(DEMO_SESSIONS_KEY)) || []; } catch {}
if (!Array.isArray(demoSessions)) demoSessions = [];
const saveDemoSessions = () => { try { sessionStorage.setItem(DEMO_SESSIONS_KEY, JSON.stringify(demoSessions.slice(0, 14))); } catch {} };
const reportSessions = () => report('creator-session-list', { items: demoSessions.slice(0, 14), active: currentTitle, source: 'demo' });
function recordSession(title) {
  const value = String(title || '').trim().slice(0, 28);
  if (!value) return;
  const index = demoSessions.indexOf(value);
  if (index >= 0) demoSessions.splice(index, 1);
  if (demoSessions[0] === '新对话') demoSessions.shift();
  demoSessions.unshift(value);
  demoSessions = demoSessions.slice(0, 14);
  currentTitle = value;
  saveDemoSessions(); reportSessions();
}
function resetSession() {
  currentTitle = '新对话';
  demoSessions = ['新对话', ...demoSessions.filter(t => t !== '新对话')].slice(0, 14);
  saveDemoSessions(); reportSessions();
}
function openDemoSession(title) {
  humanSupport.clear(); hotspot.clear(); pending++;
  list.replaceChildren(); welcome();
  currentTitle = title;
  node('user', escapeHtml(title));
  node('assistant', `<p>演示模式只记录了这条会话标题，本地没有保存当时的消息，所以这里重放一轮开头。正式接入后应由服务端直接恢复完整会话。</p>${NOTE}`);
  reportSessions(); report('creator-session-opened', { title });
}

function node(role, html) {
  const wrap = document.createElement('div');
  wrap.className = 'ag-message-node';
  const bubble = document.createElement('div');
  bubble.className = `demo-bubble is-${role}`;
  bubble.innerHTML = html;
  wrap.append(bubble);
  list.append(wrap);
  scroll();
  return wrap;
}

function scroll() { list.parentElement.scrollTop = list.parentElement.scrollHeight; }

function welcome() {
  const wrap = document.createElement('div');
  wrap.className = 'demo-welcome';
  wrap.innerHTML = '<h1>今天想从哪里开始？</h1><p>可以直接问选题、开篇钩子、封面规范，或点右下角推送卡查看本期热点。真实助手未连接时，这里用示例回复演示交互链路。</p>';
  list.append(wrap);
}

/* Sample answers are canned on purpose. They demonstrate the interaction
   contract (question -> answer -> follow-up) without inventing model output. */
const ANSWERS = [
  {
    test: /(选题|角度|开篇|开头|钩子|怎么写|如何写|剧情|改编|创意|差异化)/,
    html: `<p>把一个热点做成能拍的选题，先定「冲突」，再定「钩子集数」，最后才补世界观。可以按这个顺序拆：</p>
      <ol>
        <li><b>找缺口</b>：确认这个方向是「用户想看、站内供给少」，而不是单纯热度高。</li>
        <li><b>换视角</b>：同一题材换主角身份或叙事次序，比堆设定更容易做出差异。</li>
        <li><b>前三集钩子</b>：第 1 集抛出不可逆的处境，第 2 集给出反常识信息，第 3 集留一个必须点开下一集的抉择。</li>
      </ol>
      <p>从热点榜里点任一条，我会把这条线索套进上面的骨架，给你 3 个角度。</p>${NOTE}`
  },
  {
    test: /(封面|尺寸|标题|规范|审核|原创声明|格式|分辨率)/,
    html: `<p>上线前最容易卡审核的是素材规格和声明，建议先过这三关：</p>
      <ol>
        <li><b>封面</b>：竖版 770×1080，主标题放中间安全区，避免被角标遮挡。</li>
        <li><b>标题与简介</b>：不写绝对化表述，不蹭无关热点词。</li>
        <li><b>原创声明</b>：改编、素材授权、AI 辅助生成都要如实勾选，能显著减少驳回。</li>
      </ol>${NOTE}`
  },
  {
    test: /(收益|结算|提现|分成|账单|打款)/,
    html: `<p>收益相关口径分两层看：<b>当期可结算</b>与<b>累计待结算</b>不是一回事，后者常受结算周期和审核状态影响。</p>
      <p>查具体数字要走左侧「收益管理」，那里按作品和账期拆开；口径有疑问时再转人工客服核对，别用对话里的估算值对账。</p>${NOTE}`
  },
  {
    test: /(数据|播放|完播|表现|流量|冷启动)/,
    html: `<p>看数据先看漏斗而不是单点：曝光 → 点击 → 前 3 秒留存 → 完播。完播掉在前 3 秒，通常是开篇钩子问题；点击率低而完播高，才是封面和标题的问题。</p>
      <p>左侧「数据管理」可以按作品对比这几段，定位到是哪一环掉人后再改内容，效率比整体重做高很多。</p>${NOTE}`
  },
  {
    test: /(上传|发布|投稿|传作品|发作品)/,
    html: `<p>已经帮你打开「发布作品」入口。填片单时先备齐正片、竖版封面和原创声明，这三样缺一样都会在提交阶段被打回。</p>${NOTE}`
  },
  {
    test: /(你好|hi|hello|在吗|能做什么|帮什么)/i,
    html: `<p>我可以陪你走创作流程：查本期热点、把热点展开成选题角度、回答封面与审核规范、按你的话跳转到对应功能页。</p>
      <p>试试输入「查热点」，或者点首页右下角弹出的热点推送卡。</p>${NOTE}`
  },
  {
    test: /(总结|未读|消息|汇总|复盘|周报)/,
    html: `<p>演示模式里没有真实消息数据，所以不复述一份看起来很像、其实是编出来的摘要。正式接入时这类请求应该拆成两步：<b>先由平台接口按创作号取未读清单</b>，<b>再让模型做归纳</b>。</p>
      <p>这条边界值得先定下来：能查到的事实走接口，判断和措辞才交给助手；反过来做，助手就会开始编数字。</p>${NOTE}`
  },
  {
    test: /(专属线索|线索|想了解|奇迹少女)/,
    html: `<p>「专属线索」和全站热度榜不是一回事：它要拿你的赛道、历史作品表现去和热点知识库对齐，再按匹配度排序，而不是把最热的那条推给所有人。</p>
      <p>现在可以先看本期公开热点榜，点任一条，我把那条线索展开成选题角度和开篇钩子。</p>${NOTE}`
  }
];

const FALLBACK = `<p>这条我记下了。演示模式下只提供示例回复，主要用来走通「提问 → 回答 / 卡片 → 一键继续」这条链路。</p>
  <p>你可以试试这些：<b>查热点</b>、<b>怎么设计开篇钩子</b>、<b>封面有什么规范</b>、<b>怎么传作品</b>、<b>转人工</b>。</p>${NOTE}`;

function answerFor(prompt, navKey) {
  if (navKey) return ANSWERS.find((a) => a.test.test('发布'))?.html || FALLBACK;
  const hit = ANSWERS.find((a) => a.test.test(prompt));
  return hit ? hit.html : FALLBACK;
}

let pending = 0;
function submit(raw) {
  const prompt = String(raw || '').trim();
  if (!prompt) return;
  recordSession(prompt.slice(0, 28));
  node('user', escapeHtml(prompt));
  editor.value = '';
  send.disabled = true;
  report('streaming-start');
  const typing = node('assistant', '<span class="demo-typing">正在整理回答…</span>');
  const serial = ++pending;
  window.setTimeout(() => {
    if (serial !== pending) return;
    const key = pageNavigationKey(prompt);
    typing.querySelector('.demo-bubble').innerHTML = answerFor(prompt, key);
    scroll();
    report('streaming-stop');
  }, 420);
}

/* installPageNavigation already reports the intent on send. Reuse the same
   detector here so the canned answer matches the page that just opened. */
function pageNavigationKey(prompt) {
  return /^(怎么|如何|怎样|哪里|在哪|哪儿|哪个|打开|进入|跳转|切换|前往|去|找到|看一下|看看|我要|我想|想要|需要|帮我|给我)/.test(prompt)
    && /(上传|发布|投稿|传作品|发作品|传视频|发视频)/.test(prompt) ? 'upload' : '';
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Registered last: the intent handlers above run first in the capture phase
// and cancel the event when a prompt is served by a local card instead.
const onSend = (event) => {
  const target = event.target;
  if (event.type === 'keydown') {
    if (target !== editor || event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
  } else if (target !== send && !target.closest?.('button.chat-input__action-btn--send')) return;
  event.preventDefault();
  submit(editor.value);
};
window.addEventListener('keydown', onSend, true);
window.addEventListener('click', onSend, true);
editor.addEventListener('input', () => { send.disabled = !editor.value.trim(); });

document.getElementById('demo-switch').addEventListener('click', () => report('creator-demo-switch'));

window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'creator-chat-command') return;
  const action = event.data.action;
  if (action === 'hotspot') { hotspot.showBoard('立即查看热点'); return; }
  if (action === 'ask' && typeof event.data.text === 'string') {
    const text = event.data.text.trim();
    // Sidebar capability cards bypass the composer, so the hotspot intent has
    // to be honoured here too: "查热点" should open the board, not a canned reply.
    if (isHotspotRequest(text)) {
      recordSession(text);
      hotspot.showBoard(text);
    } else submit(text);
    return;
  }
  if (action === 'new') {
    humanSupport.clear(); hotspot.clear(); pending++;
    list.replaceChildren(); welcome();
    editor.value = ''; send.disabled = true;
    resetSession();
    return;
  }
  if (action === 'open-session' && typeof event.data.text === 'string') { openDemoSession(event.data.text); return; }
  if (action === 'refresh-history' || action === 'show-all-history') { reportSessions(); return; }
  if (action === 'history') node('assistant', `<p>演示模式不保存服务端会话历史；刷新后会恢复最近一次打开的热点榜。</p>${NOTE}`);
});

window.addEventListener('pagehide', () => {
  humanSupport.dispose(); hotspotIntent.dispose(); pageNavigation.dispose();
}, { once: true });

welcome();
hotspot.restore();
report('ready');
reportSessions();
