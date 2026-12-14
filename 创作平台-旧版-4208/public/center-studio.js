import { HOTSPOT_DATA, formatHeat } from './creator-hotspot-data.js?v=58';

const types = {
  story: ['故事', '故事梗概', '主角想做什么？谁在阻止他？故事会怎样结束？', '帮我完善故事冲突，给出两个不同的开篇。'],
  role: ['角色', '角色设定', '写下人物的身份、外貌、性格、动机和关系。', '请完善这个角色的动机，并设计一个能表现其性格的场景。'],
  board: ['分镜', '分镜脚本', '按镜头描述画面、景别、动作、对白和时长。', '请检查镜头衔接和节奏，给出逐镜修改建议。']
};
const html = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);
const buffers = new Map();
const ipFilters = new Map();
const recordsForSpace = () => Object.keys(localStorage).filter(k=>k.startsWith(prefix()))
  .map(k=>JSON.parse(localStorage.getItem(k))).filter(Boolean).sort((a,b)=>b.updated-a.updated);
const ipNames = records => [...new Set(records.map(r=>r.ip).filter(Boolean))];
const params = () => new URLSearchParams(location.search);
const space = () => document.body.dataset.space || params().get('space') || 'self';
const prefix = () => 'creator-studio:v1:' + encodeURIComponent(space()) + ':';
const url = (tool, extra = {}) => '/homepage?' + new URLSearchParams({space:space(), tool, ...(tool==='assets'?{library:1}:{}), ...extra});
const link = (tool, label, extra, primary=false) => `<a class="cs-btn${primary?' cs-dark':''}" href="${html(url(tool,extra))}">${label}</a>`;
const hint = '仅在当前浏览器中按创作空间保存，不同步到云端。';
const heading = (title, description, action='') => `<div class="cs-heading"><div><h2>${title}</h2><p>${description}</p></div>${action}</div>`;
const topicFor = seed => {
  const [key, rank] = (seed || '').split('.');
  return HOTSPOT_DATA.categories.find(c=>c.key===key)?.topics.find(t=>t.rank===Number(rank));
};

function hot() {
  const { categories, updatedAt } = HOTSPOT_DATA;
  const cat = categories.find(c=>c.key===params().get('category')) || categories[0];
  return heading('热点选题', `示例榜单 · ${html(updatedAt)} 更新`) +
    `<div class="cs-tags">${categories.map(c=>link('hot', html(c.name), {category:c.key}, c===cat)).join('')}</div>
    <div class="cs-legend"><span>排名</span><span>选题与上榜理由</span><span>热度</span><span></span></div>
    <ol class="cs-list cs-ranking">${cat.topics.map(t=>`<li>
      <span class="cs-rank">${t.rank}</span>
      <div class="cs-main"><h3>${html(t.title)}<span class="cs-trend" data-trend="${html(t.trend)}">${({up:'上升',new:'新',hot:'热'})[t.trend] || ''}</span></h3><p>${html(t.brief)}</p></div>
      <div class="cs-heat">${html(formatHeat(t.heat).replace('w','万'))}
        <meter aria-label="本组相对热度" value="${t.heat}" max="${Math.max(...cat.topics.map(x=>x.heat))}"></meter>
      </div>
      ${link('story', '写故事', {seed:cat.key+'.'+t.rank})}
    </li>`).join('')}</ol>`;
}

function library() {
  const records = recordsForSpace();
  const names = ipNames(records);
  if (!names.includes(ipFilters.get(space()))) ipFilters.delete(space());
  const ip = ipFilters.get(space());
  const select = `<select data-cs-ip aria-label="筛选所属 IP"><option value="">全部 IP</option>
    ${names.map(name=>`<option value="${html(name)}" ${name===ip?'selected':''}>${html(name)}</option>`).join('')}</select>`;
  const filter = params().get('filter');
  const visible = records.filter(r=>(!filter || r.tool===filter) && (!ip || r.ip===ip));
  return heading('素材库', hint, select) + `<div class="cs-tags">${link('assets','全部',{},!filter)}
    ${Object.entries(types).map(([t,[name]])=>link('assets',name,{filter:t},filter===t)).join('')}</div>` +
    (visible.length ? `<ul class="cs-list">${visible.map(r=>`<li>
       <div class="cs-main"><h3>${html(r.title)}</h3><p>${html(r.content.slice(0,80))}</p>
       <small>${r.ip?html(r.ip)+" · ":""}${types[r.tool][0]} · ${new Date(r.updated).toLocaleString('zh-CN')}</small></div>
       <div class="cs-actions">${link(r.tool,'编辑',{item:r.id})}${link(r.tool,'用作新稿',{source:r.id})}
       <button class="cs-btn" data-cs-delete="${html(r.id)}">删除</button></div></li>`).join('')}</ul>` :
    `<div class="cs-empty"><p>这里还没有保存的${Object.hasOwn(types,filter)?types[filter][0]:'素材'}</p>
      ${link(Object.hasOwn(types,filter)?filter:'story','开始创作',{},true)}</div>`);
}

function editor(tool) {
  const [name, label, placeholder] = types[tool];
  const q = params(), id=q.get('item'), source=q.get('source'), seed=q.get('seed');
  const key = JSON.stringify([space(),tool,id,source,seed]);
  const record = id || source ? JSON.parse(localStorage.getItem(prefix()+(id || source))) : null;
  const top = heading(name, hint, link('assets','素材库'));
  if ((id || source) && record?.tool!==tool) return top+'<p>当前空间中找不到这份素材，请从素材库重新选择。</p>';
  const topic = tool==='story' && topicFor(seed);
  const draft = buffers.get(key) || (record ?
    {...record, title:record.title+(source?'（副本）':'')} :
    {title:topic?.title || '',content:''});
  let names = [];
  try { names = ipNames(recordsForSpace()); } catch { /* Allow composing even when storage is unavailable. */ }
  return top + `<form class="cs-form" data-key="${html(key)}">
      ${topic ? '<p>选题参考 · ' + html(topic.brief) + '</p>' : ''}
      <div class="cs-fields"><label>${name}名称<input name="title" placeholder="给${name}起个名字" required value="${html(draft.title)}"></label>
      <label>所属 IP（选填）<input name="ip" list="cs-known-ips" autocomplete="off" placeholder="选择或输入 IP 名称" value="${html(draft.ip ?? (!record ? ipFilters.get(space()) : ''))}"></label>
      <datalist id="cs-known-ips">${names.map(ip=>`<option value="${html(ip)}"></option>`).join('')}</datalist></div>
      <label>${label}<textarea name="content" placeholder="${placeholder}" required>${html(draft.content)}</textarea></label>
      <p>需要建议时，复制提问到创作助手，确认内容后再发送。</p>
      <div class="cs-actions"><button type="submit" class="cs-btn cs-dark">${id?'保存修改':'保存到素材库'}</button>
        <button type="button" class="cs-btn" data-cs-ask>复制提问</button>${id?link(tool,'新建'+name):''}</div>
    </form>`;
}

export function studioPage(tool) {
  let content;
  try {
    if (tool==='hot') content = hot();
    else if (tool==='assets') content = library();
    else if (Object.hasOwn(types,tool)) content = editor(tool);
    else return '';
  } catch { content = '<p>无法读取本地素材，请检查浏览器存储权限。</p>'; }
  return `<section class="cs-studio" data-cs-tool="${html(tool)}">${content}<div class="cs-status" role="status"></div></section>`;
}

function status(root, text) { root.querySelector('.cs-status').textContent=text; }
function values(form) { return Object.fromEntries(new FormData(form)); }
document.addEventListener('change', e=>{
  if (!e.target.matches('[data-cs-ip]')) return;
  ipFilters.set(space(),e.target.value);
  e.target.closest('.cs-studio').outerHTML=studioPage('assets');
  document.querySelector('[data-cs-ip]')?.focus();
});
document.addEventListener('input', e=>{
  const form = e.target.closest('.cs-form');
  if (!form) return;
  buffers.set(form.dataset.key,values(form));
  status(form.parentElement,'有未保存的修改');
});

document.addEventListener('submit', e=>{
  const form = e.target;
  if (!form.matches('.cs-form')) return;
  e.preventDefault();
  const root=form.parentElement, tool=root.dataset.csTool, draft=values(form);
  if (!draft.title.trim() || !draft.content.trim()) return status(root,'请填写名称和内容。');
  draft.ip=(draft.ip || "").trim();
  const id=params().get('item') || crypto.randomUUID();
  try {
    localStorage.setItem(prefix()+id,JSON.stringify({...draft,tool,id,updated:Date.now()}));
  } catch { return status(root,'保存失败，请检查浏览器的存储空间和权限。'); }
  if (ipFilters.get(space())) ipFilters.set(space(),draft.ip);
  buffers.delete(form.dataset.key);
  history.replaceState(history.state,'',url(tool,{item:id}));
  root.outerHTML = studioPage(tool);
  status(document.querySelector('.cs-studio'),'已保存到当前空间的素材库');
});

document.addEventListener('click', async e=>{
  const btn=e.target.closest('[data-cs-delete],[data-cs-ask]');
  if (!btn) return;
  const root = btn.closest('.cs-studio');
  if (btn.hasAttribute('data-cs-delete')) {
    if (!confirm('确认从当前空间删除这份本地素材？删除后无法恢复。')) return;
    try { localStorage.removeItem(prefix()+btn.dataset.csDelete); }
    catch { return status(root,'删除失败，请检查浏览器存储权限。'); }
    root.outerHTML=studioPage('assets');
    return;
  }
  const {title,content}=values(btn.form);
  if (!content.trim()) return status(root,'请先填写创作内容。');
  const prompt=[types[root.dataset.csTool][3],title,content].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(prompt); }
  catch {
    status(root,'无法自动复制，请手动复制下方提问。');
    const box = document.createElement('textarea');
    box.value=prompt; box.readOnly=true;
    root.querySelector('.cs-status').append(box);
    box.select();
    return;
  }
  status(root,'已复制，请粘贴到创作助手后发送。');
});
