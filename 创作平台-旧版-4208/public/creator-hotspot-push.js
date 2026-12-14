import { HOTSPOT_DATA } from './creator-hotspot-data.js?v=58';

// Page-level push bubble anchored above the collapsed launcher. It lives in the
// host shadow root, not in the conversation, so it shows before the Knot iframe
// has even been mounted.
// The creator center exposes the board in the header and on the home page.
const SEEN_KEY = 'creator-hotspot-seen';
const isHome = () => /^\/homepage\/?$/.test(location.pathname);

const CSS = `
.hotspot-push{position:absolute;right:0;bottom:100%;margin-bottom:14px;width:430px;max-width:calc(100vw - 48px);padding:22px 26px 24px;border:1px solid #cfe9ec;border-radius:18px;background:linear-gradient(180deg,#f4fdfd 0%,#fff 46%);box-shadow:0 14px 44px #12343e2e;animation:hotspot-rise .22s ease-out}
.hotspot-push::after{content:'';position:absolute;right:34px;top:100%;border:8px solid transparent;border-top-color:#fff;filter:drop-shadow(0 2px 1px #cfe9ec)}
:host(:not([data-state=compact])) .hotspot-push{display:none}
@keyframes hotspot-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.hotspot-push{animation:none}}
.hotspot-push strong{display:block;padding-right:26px;font-size:17px;font-weight:600;color:#1f2d30;letter-spacing:.2px}
.hotspot-push strong::before{content:'';display:inline-block;width:8px;height:8px;margin:0 9px 2px 0;border-radius:50%;background:#ff7a45}
.hotspot-push p{margin:9px 0 16px;font-size:14px;line-height:1.65;color:#5d757b}
.hotspot-push ul{margin:0 0 20px;padding:0;list-style:none}
.hotspot-push li{position:relative;padding-left:24px;margin-bottom:9px;font-size:14px;line-height:1.6;color:#445c61}
.hotspot-push li::before{content:'';position:absolute;left:5px;top:6px;width:6px;height:10px;border:2px solid #00bdc5;border-top:0;border-left:0;transform:rotate(40deg)}
.hotspot-push .hotspot-push-cta{display:block;width:100%;padding:13px 0;border-radius:10px;background:#00b9c2;color:#fff;font-size:15px;font-weight:600;text-align:center}
.hotspot-push .hotspot-push-cta:hover{background:#00a5ae}
.hotspot-push .hotspot-push-close{position:absolute;top:12px;right:12px;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;color:#8aa3a8;font-size:18px;line-height:1}
.hotspot-push .hotspot-push-close:hover{background:#eef6f7;color:#486a70}
`;

export function installHotspotPush({ root, onOpen }) {
  const doc = root.ownerDocument || document;
  const style = doc.createElement('style');
  style.textContent = CSS;
  root.append(style);

  let card;
  const hide = () => { card?.remove(); card = undefined; };
  const markSeen = () => {
    hide();
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch {}
  };

  const maybeShow = () => {
    if (isHome() || doc.querySelector('.cc-tabs')) {
      hide();
      return;
    }
    if (card) return;
    try { if (sessionStorage.getItem(SEEN_KEY)) return; } catch {}

    const wanted = HOTSPOT_DATA.categories.find(c => c.key === 'wanted')?.topics.length || 0;
    card = doc.createElement('aside');
    card.className = 'hotspot-push';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-label', '热点推送');

    const close = doc.createElement('button');
    close.type = 'button'; close.className = 'hotspot-push-close';
    close.textContent = '×'; close.setAttribute('aria-label', '关闭热点推送');
    close.addEventListener('click', markSeen);

    const title = doc.createElement('strong');
    title.textContent = '热点榜上新了';
    const lead = doc.createElement('p');
    lead.textContent = `发现 ${wanted} 个用户想看、但站内还没人做的方向，帮你抢占内容蓝海。`;

    const points = doc.createElement('ul');
    for (const text of ['缺口挖掘：找出搜得到、看不到的题材', '创作引导：给选题方向和开篇设计', '时效提醒：热度标注，抢先发布收益高']) {
      const li = doc.createElement('li'); li.textContent = text; points.append(li);
    }

    const cta = doc.createElement('button');
    cta.type = 'button'; cta.className = 'hotspot-push-cta';
    cta.textContent = '立即查看热点';
    // Engaging counts as seen, so the bubble does not reappear on every page.
    cta.addEventListener('click', () => { markSeen(); onOpen(); });

    card.append(close, title, lead, points, cta);
    root.append(card);
  };

  return { maybeShow, hide, markSeen };
}
