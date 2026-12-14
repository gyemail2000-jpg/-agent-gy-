// Turn an explicit "where do I do X" question into a page jump on the left side.
// The prompt is NOT intercepted: the assistant still answers, and because the panel
// is docked the answer stays visible next to the page it just opened.

export const NAV_LABELS = {
  upload: '发布作品',
  content: '内容管理',
  data: '数据管理',
  income: '收益管理'
};

// Asking how to improve something, or what a rule is, is a knowledge question.
// Those must stay in the conversation instead of yanking the page away.
const KNOWLEDGE = /(提高|提升|增加|涨|优化|改善|变多|更多|为什么|为何|原因|规范|要求|标准|规则|条件|资格|门槛|比例|多少|几天|多久|能不能|可不可以|会不会|是否|审核|驳回|不通过|申诉|违规|限流|注意|哪些|区别|什么意思)/;

// An explicit intent to go somewhere, not merely a mention of the topic.
// Includes plain wishes ("我要发布") as well as questions about location.
const INTENT = /(怎么|如何|怎样|哪里|在哪|哪儿|哪个|打开|进入|跳转|切换|前往|去|找到|看一下|看看|我要|我想|想要|需要|帮我|给我)/;

const TARGETS = [
  ['upload', /(上传|发布|投稿|发作品|传作品|传视频|发视频|交片|提交作品)/],
  ['income', /(收益|结算|提现|分成|账单|钱在哪|打款)/],
  ['data', /(数据|播放量|播放数|观看量|内容表现|作品表现)/],
  ['content', /(内容管理|作品管理|管理作品|我的作品|视频管理|专辑管理|作品列表|内容列表)/],
  // Bare verbs like "怎么传" only count right after an intent word, so that
  // "宣传" or "流传" in an ordinary sentence cannot move the page.
  ['upload', /(怎么|如何|怎样|哪里|在哪|哪儿|想|要|帮我|打开|进入|前往|去)(一下)?(传|发)(作品|视频|片子|内容)?$/]
];

export function detectNavigation(value) {
  const text = String(value ?? '').trim().replace(/[\s，。！？、,.!?：:；;~～]/g, '');
  if (!text || text.length > 40) return '';
  if (/(不要|不用|别|不想|无需|取消).{0,6}(跳转|打开|进入|切换|前往)/.test(text)) return '';
  if (KNOWLEDGE.test(text)) return '';
  if (!INTENT.test(text)) return '';
  // Later rules win only when nothing earlier matched, so a question that names
  // two areas resolves to the more specific one listed first.
  for (const [key, re] of TARGETS) if (re.test(text)) return key;
  return '';
}

// Watches the SDK composer and reports intent to the host page before the send
// continues. Never calls preventDefault, so the assistant reply is unaffected.
export function installPageNavigation(doc = document, notify) {
  const win = doc.defaultView;
  // Match the composer structurally rather than by one class name, because the
  // hosted SDK ships UI updates that rename its internal classes.
  const SEND = 'button.chat-input__action-btn--send:not(:disabled), button[title="发送"]:not(:disabled), button[aria-label="发送"]:not(:disabled)';
  const editor = () => doc.querySelector('textarea.chat-input-editor') || doc.querySelector('textarea');
  const onSend = (event) => {
    const target = event.target;
    if (!(target instanceof win.Element)) return;
    if (event.type === 'keydown') {
      if (!target.matches('textarea') || event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    } else if (!target.closest(SEND)) return;
    const prompt = editor()?.value.trim();
    if (!prompt) return;
    const key = detectNavigation(prompt);
    if (key) notify(key);
  };
  // Capture phase, because the SDK stops propagation on its own composer events.
  // Registering after human support means a prompt it cancels with
  // stopImmediatePropagation never reaches this listener, so the page stays put.
  win.addEventListener('keydown', onSend, true);
  win.addEventListener('click', onSend, true);
  return {
    dispose() {
      win.removeEventListener('keydown', onSend, true);
      win.removeEventListener('click', onSend, true);
    }
  };
}
