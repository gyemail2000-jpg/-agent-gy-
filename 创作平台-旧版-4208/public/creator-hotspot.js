import { HOTSPOT_DATA, formatHeat } from './creator-hotspot-data.js?v=58';

// Local UI inside the assistant panel. The cards are our own prototype surface,
// not fabricated assistant messages: picking a topic sends a real prompt.
const SEND = 'button.chat-input__action-btn--send:not(:disabled), button[title="发送"]:not(:disabled), button[aria-label="发送"]:not(:disabled)';
const TREND_LABEL = { new: '新', up: '升', hot: '热' };

export function isHotspotRequest(value) {
  const text = String(value ?? '').trim().replace(/[\s，。！？、,.!?：:；;~～]/g, '');
  if (!text || text.length > 24) return false;
  if (/(不要|不用|别|取消).{0,6}热点/.test(text)) return false;
  // The lead-in may stack ("给我" + "看看"), so allow a few repeats.
  return /^(?:查|看看|看|给我|我要|我想|想|需要|来|打开|有什么|有哪些|最近有什么){0,3}(?:一下)?(?:全网|平台|站内|最新|今日|近期)?(?:热点创作|热点榜|热点|热门|热榜|选题推荐|爆款选题|选题)(?:列表|榜单|推荐|有哪些|是什么|吧|呢)?$/.test(text);
}

export function askAgent(doc, text) {
  const win = doc.defaultView;
  const editor = doc.querySelector('textarea.chat-input-editor') || doc.querySelector('textarea');
  const setter = win && Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value')?.set;
  if (!editor || !setter) return false;
  setter.call(editor, text);
  editor.dispatchEvent(new win.Event('input', { bubbles: true }));
  // The composer enables its send button asynchronously, so poll briefly.
  let tries = 0;
  const fire = () => {
    const send = doc.querySelector(SEND);
    if (send) { send.click(); return; }
    if (++tries < 20) win.setTimeout(fire, 50);
    else editor.focus();
  };
  win.setTimeout(fire, 0);
  return true;
}

function topicPrompt(topic) {
  return `我想做「${topic.title}」这个方向的漫剧。线索：${topic.brief}。请给我 3 个差异化的选题角度，并为最有把握的那个写出开篇 3 集的钩子设计。`;
}

function button(doc, className, label) {
  const el = doc.createElement('button');
  el.type = 'button'; el.className = className; el.textContent = label;
  return el;
}

function buildBoard(doc, onAsk, initial = {}, onState = () => {}) {
  const data = HOTSPOT_DATA;
  const card = doc.createElement('section');
  card.className = 'creator-hotspot';
  card.setAttribute('aria-label', '全网热点创作');

  const head = doc.createElement('header');
  const title = doc.createElement('strong'); title.textContent = '全网热点创作';
  const stamp = doc.createElement('small'); stamp.textContent = `更新于 ${data.updatedAt}`;
  head.append(title, stamp); card.append(head);

  const tabs = doc.createElement('div');
  tabs.className = 'creator-hotspot__tabs'; tabs.setAttribute('role', 'tablist');
  card.append(tabs);

  const list = doc.createElement('ol');
  list.className = 'creator-hotspot__list';
  card.append(list);

  const foot = doc.createElement('div');
  foot.className = 'creator-hotspot__foot';
  const prev = button(doc, 'creator-hotspot__page', '‹');
  const indicator = doc.createElement('span');
  const next = button(doc, 'creator-hotspot__page', '›');
  prev.setAttribute('aria-label', '上一页'); next.setAttribute('aria-label', '下一页');
  foot.append(prev, indicator, next); card.append(foot);

  const hint = doc.createElement('small');
  hint.className = 'creator-hotspot__hint';
  hint.textContent = '点任意一条，让创作助手帮你展开选题';
  card.append(hint);

  let current = data.categories.find(c => c.key === initial.categoryKey) || data.categories[0];
  let page = Number.isInteger(initial.page) && initial.page >= 0 ? initial.page : 0;

  const renderList = () => {
    const size = data.pageSize;
    const total = Math.max(1, Math.ceil(current.topics.length / size));
    page = Math.min(page, total - 1);
    list.replaceChildren();
    for (const topic of current.topics.slice(page * size, page * size + size)) {
      const row = doc.createElement('li');
      const pick = doc.createElement('button');
      pick.type = 'button'; pick.className = 'creator-hotspot__item';
      const rank = doc.createElement('i'); rank.textContent = String(topic.rank);
      rank.className = topic.rank <= 3 ? 'is-top' : '';
      const name = doc.createElement('span'); name.textContent = topic.title;
      const heat = doc.createElement('em'); heat.textContent = formatHeat(topic.heat);
      pick.append(rank, name, heat);
      if (TREND_LABEL[topic.trend]) {
        const tag = doc.createElement('b');
        tag.className = `creator-hotspot__tag is-${topic.trend}`;
        tag.textContent = TREND_LABEL[topic.trend];
        name.append(tag);
      }
      pick.addEventListener('click', () => onAsk(topicPrompt(topic)));
      row.append(pick); list.append(row);
    }
    indicator.textContent = `${page + 1}/${total}`;
    prev.disabled = page === 0;
    next.disabled = page >= total - 1;
    foot.hidden = total <= 1;
    onState({ categoryKey: current.key, page });
  };

  for (const category of data.categories) {
    const tab = button(doc, 'creator-hotspot__tab', category.name);
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => {
      current = category; page = 0;
      for (const other of tabs.children) other.setAttribute('aria-selected', String(other === tab));
      renderList();
    });
    tab.setAttribute('aria-selected', String(category === current));
    tabs.append(tab);
  }
  prev.addEventListener('click', () => { page -= 1; renderList(); });
  next.addEventListener('click', () => { page += 1; renderList(); });
  renderList();
  return card;
}

export function installHotspot(doc = document) {
  const win = doc.defaultView;
  let board, anchor, currentRequest = '';
  const content = () => doc.querySelector('.chat-shell__content') || doc.querySelector('.chat-shell__list') || doc.getElementById('chat');

  // The SDK renders messages as a Vue fragment of .ag-message-node elements and
  // keeps a trailing anchor. Anything appended as a sibling of that fragment
  // ends up after every future message, because new nodes are inserted before
  // our element. So the board is attached INSIDE the newest top-level message
  // node: later messages are then that node's siblings and land below the board.
  const mountPoint = () => {
    const host = content();
    if (!host) return null;
    const nodes = Array.from(host.querySelectorAll('.ag-message-node'))
      .filter((el) => !el.parentElement?.closest('.ag-message-node'));
    return nodes[nodes.length - 1] || host;
  };

  // The board is local UI, not a Knot message, so a reload would otherwise wipe
  // it while the real conversation comes back from the server. Remember that it
  // was open (plus which tab and page) and re-render it after the frame reloads.
  const STATE_KEY = 'creator-hotspot-board';
  // The request line is part of the context: the board is an answer to it, so
  // it has to survive a reload together with the tab and page.
  const persist = (state) => { try { win.sessionStorage.setItem(STATE_KEY, JSON.stringify({ ...state, request: currentRequest })); } catch {} };
  const forget = () => { try { win.sessionStorage.removeItem(STATE_KEY); } catch {} };

  const clear = () => { board?.remove(); board = undefined; forget(); };

  const showBoard = (request, initial) => {
    currentRequest = request || '';
    board?.remove();
    const host = mountPoint();
    if (!host) return;
    anchor = host;
    board = doc.createElement('div');
    board.className = 'creator-hotspot-turn';
    if (request) {
      // Echo what the user typed, matching the human-support card's convention.
      const bubble = doc.createElement('div');
      bubble.className = 'creator-human-request';
      bubble.textContent = request;
      board.append(bubble);
    }
    board.append(buildBoard(doc, (prompt) => { askAgent(doc, prompt); }, initial || {}, persist));
    host.append(board);
    win.requestAnimationFrame(() => board.scrollIntoView({ block: 'end' }));
    // A late re-render of the host message would drop the board; put it back.
    let checks = 0;
    const keep = setInterval(() => {
      if (++checks > 24 || !board) return clearInterval(keep);
      // Only re-attach to the original host. Falling back to the newest message
      // would silently move the board to the bottom of the conversation.
      if (!board.isConnected) { if (anchor?.isConnected) anchor.append(board); else return clearInterval(keep); }
    }, 250);
  };

  // Called after a reload. The SDK renders its server-side history asynchronously
  // and replaces the list while doing so, so wait for that content to appear and
  // then keep the board attached for a few seconds in case of a late re-render.
  const restore = () => {
    let raw = '';
    try { raw = win.sessionStorage.getItem(STATE_KEY) || ''; } catch {}
    if (!raw || board) return false;
    let initial;
    try { initial = JSON.parse(raw); } catch { forget(); return false; }

    let waited = 0, lastCount = -1, stable = 0;
    const mount = () => {
      // A board opened meanwhile (e.g. the demo frame replaying a pending
      // hotspot request) wins over the restored one.
      if (board) return;
      const host = content();
      // .chat-shell__bottom-sentinel exists from the start, so a children.length
      // check fires too early. Count real message nodes instead, and wait until
      // that count stops growing: the SDK renders history progressively, and
      // mounting on the first node would pin the board above the whole history.
      const count = host ? host.querySelectorAll('.ag-message-node').length : 0;
      stable = count && count === lastCount ? stable + 1 : 0;
      lastCount = count;
      if ((!count || stable < 2) && waited < 8000) { waited += 250; return setTimeout(mount, 250); }
      if (!host) return;
      showBoard(initial.request || '', initial);
    };
    setTimeout(mount, 250);
    return true;
  };

  return { showBoard, restore, clear };
}

// Handles "查热点" style prompts locally: the board is real data we already
// hold, so sending it to the model would only produce a vaguer answer.
export function installHotspotIntent(doc, onHotspot) {
  const win = doc.defaultView;
  const intercept = (event) => {
    const target = event.target;
    if (!(target instanceof win.Element)) return;
    if (event.type === 'keydown') {
      if (!target.matches('textarea') || event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    } else if (!target.closest(SEND)) return;
    const editor = doc.querySelector('textarea.chat-input-editor') || doc.querySelector('textarea');
    const prompt = editor?.value.trim();
    if (!prompt || !isHotspotRequest(prompt)) return;
    event.preventDefault(); event.stopImmediatePropagation();
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value')?.set?.call(editor, '');
    editor.dispatchEvent(new win.Event('input', { bubbles: true }));
    onHotspot(prompt);
  };
  win.addEventListener('keydown', intercept, true);
  win.addEventListener('click', intercept, true);
  return {
    dispose() {
      win.removeEventListener('keydown', intercept, true);
      win.removeEventListener('click', intercept, true);
    }
  };
}
