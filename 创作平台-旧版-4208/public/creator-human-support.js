export const HUMAN_SUPPORT_URL = 'https://yzf.qq.com/xv/web/static/chat/index.html?sign=37ef9b97d07304ce7010cbee1db2e76a0222afbd294af7bbf13c02e84e57e89664cb6f520edebc63edcd12256001c484273aa562&uid=9000918620&c1=9000918620&c2=1&c3=-&c4=&c5=%E7%94%A8%E6%88%B7%E6%98%B5%E7%A7%B0%EF%BC%9A%E4%B8%80%E5%93%81%E9%92%A6%E5%B7%AE%EF%BC%9Bqq%EF%BC%9A%EF%BC%9B%E8%B4%A6%E5%8F%B7%E7%B1%BB%E5%9E%8B%EF%BC%9A-';

export function isHumanSupportRequest(value) {
  const text = String(value ?? '').trim().replace(/[\s，。！？、,.!?：:]/g, '');
  if (/(不要|不想|不用|无需|不需要|别|取消).{0,8}(人工|客服)/.test(text)) return false;
  return /^(你好)?(请|麻烦)?(帮我|给我)?(我想要|我想|我要|我需要|想要|想|需要)?(转接|转到|转|联系|找|接通|呼叫)?(一下)?(人工客服|人工服务|真人客服|人工|客服)(入口|服务)?(一下)?(可以吗|好吗|吧|谢谢|在哪里|在哪|怎么联系)?$/.test(text)
    || /^(怎么|如何)(联系|找|转接|转到|接通)(人工客服|人工|客服)$/.test(text);
}

// Handle explicit handoff requests before the SDK sends a prompt to its LLM.
// This card is local UI, not a fabricated Knot conversation or a support ticket.
export function installHumanSupport(doc = document) {
  const win = doc.defaultView;
  let card;
  const clear = () => { card?.remove(); card = undefined; };
  const show = (prompt) => {
    clear();
    card = doc.createElement('section');
    card.className = 'creator-human-support';
    card.setAttribute('aria-label', '人工客服入口');
    card.setAttribute('aria-live', 'polite');
    const bubble = doc.createElement('div');
    bubble.className = 'creator-human-request';
    bubble.textContent = prompt;
    const answer = doc.createElement('div');
    answer.className = 'creator-human-answer';
    const title = doc.createElement('strong'); title.textContent = '联系人工客服';
    const description = doc.createElement('p'); description.textContent = '可以，点击下方入口，前往云客服咨询。';
    const link = doc.createElement('a');
    link.href = HUMAN_SUPPORT_URL; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = '进入人工客服 ↗';
    const hint = doc.createElement('small'); hint.textContent = '进入后输入“人工” · 人工服务时间 9:00–18:00';
    link.setAttribute('aria-label', '进入人工客服（新页面打开）');
    answer.append(title, description, link, hint); card.append(bubble, answer);
    const list = doc.querySelector('.chat-shell__list');
    (list || doc.getElementById('chat')).append(card);
    card.scrollIntoView({ block: 'end' });
  };
  const intercept = (event) => {
    const target = event.target;
    if (!(target instanceof win.Element)) return;
    if (event.type === 'keydown') {
      if (!target.matches('textarea.chat-input-editor') || event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    } else if (!target.closest('button.chat-input__action-btn--send:not(:disabled)')) return;
    const editor = doc.querySelector('textarea.chat-input-editor');
    const prompt = editor?.value.trim();
    if (!prompt) return;
    if (!isHumanSupportRequest(prompt)) { clear(); return; }
    event.preventDefault(); event.stopImmediatePropagation();
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value').set.call(editor, '');
    editor.dispatchEvent(new win.Event('input', { bubbles: true }));
    show(prompt);
  };
  win.addEventListener('keydown', intercept, true);
  win.addEventListener('click', intercept, true);
  return { clear, dispose() { clear(); win.removeEventListener('keydown', intercept, true); win.removeEventListener('click', intercept, true); } };
}
