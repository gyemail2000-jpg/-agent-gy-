// Daily demo facts: plays, estimated revenue (fen), watched minutes, new favorites.
const dailyExamples = [
  [15,42,32,0], [17,57,39,0], [16,52,35,0], [19,60,45,0], [23,80,51,1],
  [31,112,73,0], [29,98,70,0], [21,68,42,0], [20,67,43,0], [23,75,53,0],
  [21,70,46,0], [27,85,65,0], [35,125,91,0], [32,113,77,1], [25,80,50,0],
  [23,74,55,0], [26,89,60,0], [28,96,63,0], [30,101,72,0], [38,135,95,0],
  [36,126,86,0], [29,98,61,0], [28,93,61,0], [32,109,76,0], [33,114,81,0],
  [35,128,87,1], [39,141,99,0], [45,168,122,0], [43,156,104,1], [37,139,88,0],
];
const sampleEnd = Date.UTC(2026, 11, 7);
const day = 86400000;
const money = new Intl.NumberFormat('zh-CN', {style:'currency', currency:'CNY'});
const numbers = new Intl.NumberFormat('zh-CN');
const dateTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
let days = 7;
const sampleReviews = [
  {id:'kairos-demo-5', title:'草地上的朋友', review:'未通过', at:'2026-12-07T15:40:00+08:00', sample:true},
  {id:'kairos-demo-3', title:'毛茸茸的伙伴', review:'待签署合同', at:'2026-12-06T10:20:00+08:00', sample:true},
];

function reviewRows(albums) {
  const submissions = albums.filter(a => a.review === '审核中' && Number.isFinite(Date.parse(a.reviewSubmittedAt)))
    .map(a => ({id:a.id, review:a.review, at:new Date(a.reviewSubmittedAt).toISOString()}));
  const byId = new Map(albums.map(a => [a.id, a]));
  const rows = [...submissions, ...sampleReviews].filter(event => {
    const album = byId.get(event.id);
    return album && album.review === event.review && (!event.sample || (album.title === event.title));
  }).sort((a,b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 2);
  if (!rows.length) return '<p class="kho-empty">暂无带时间的审核记录</p>';
  return `<ul class="kho-list">${rows.map(event => {
    const album = byId.get(event.id);
    const id = encodeURIComponent(album.id);
    const fix = event.review === '未通过';
    const route = fix ? '/kairos/list/edit?cid=' + id : '/kairos/list/' + id;
    const status = fix ? '审核未通过' : event.review === '待签署合同' ? '审核通过，待签约' : '已提交审核';
    return `<li><div><b>${esc(album.title || '未命名专辑')}</b>
      <span>${status} · <time datetime="${event.at}">${dateTime.format(new Date(event.at))}</time>${event.sample ? ' · 示例' : ''}</span></div>
      <a href="${route}">${fix ? '修改资料' : '查看详情'} ›</a></li>`;
  }).join('')}</ul>`;
}

const measures = {
  plays: {label:'播放量', field:0, unit:'次', fromRaw:n=>n, format:n=>numbers.format(n)},
  hours: {label:'观看时长', field:2, unit:'小时', fromRaw:n=>n/60, format:n=>n.toFixed(1)},
  favorites: {label:'新增收藏', field:3, unit:'次', fromRaw:n=>n, format:n=>numbers.format(n)},
};
let selected = 'plays';

function sum(rows, field) {
  return rows.reduce((subtotal, row) => subtotal + row[field], 0);
}
function dateAt(offset) {
  return new Date(sampleEnd + offset * day).toISOString().slice(0, 10);
}
export function homeRevenue() {
  const metrics = [[1,'昨日'],[7,'近7天'],[30,'近30天']].map(([length,label]) =>
    `<div class="kho-metric"><span class="kho-label">${label}预估分账</span>
      <strong class="kho-number">${money.format(sum(dailyExamples.slice(-length), 1) / 100)}</strong></div>`);
  return `<section class="kho-panel kho-revenue" aria-labelledby="kho-revenue-heading">
    <div class="kho-heading"><h3 id="kho-revenue-heading">收益概览</h3><small>演示数据 · 截至 12 月 7 日</small>
      <a href="/kairos/income">查看收益 ›</a></div><div class="kho-metrics">${metrics.join('')}</div></section>`;
}

function trendChart(rows, measure) {
  const width = 600, height = 100;
  const values = rows.map(row => measure.fromRaw(row[measure.field]));
  const peak = Math.max(...values);
  const stepTarget = Math.max(peak / 2, selected === 'hours' ? 0.1 : 1);
  const magnitude = 10 ** Math.floor(Math.log10(stepTarget));
  const step = [1, 2, 2.5, 5, 10].map(n => n * magnitude)
    .find(n => n >= stepTarget && (selected === 'hours' || Number.isInteger(n)));
  const ceiling = step * 2;
  const points = values.map((value,i) => ({
    x: (i * width / (rows.length - 1)).toFixed(2),
    y: ((1 - value / ceiling) * height).toFixed(2),
    date: dateAt(i + 1 - rows.length),
    raw: rows[i][measure.field],
  }));
  const line = points.map(p => p.x+','+p.y).join(' ');
  const exactLabel = p => p.date+'，'+p.raw+(selected === 'hours' ? '分钟' : measure.unit);
  const dates = (days === 7 ? [0,1,2,3,4,5,6] : [0,7,14,22,29]).map(i =>
    '<span>'+points[i].date.slice(5)+'</span>').join('');
  const marks = points.map(p => `<circle class="kho-point" cx="${p.x}" cy="${p.y}" r="3"><title>${exactLabel(p)}</title></circle>`).join('');
  return `<div class="kho-chart">
    <div class="kho-ylabels" aria-hidden="true">${[ceiling,step,0].map(n=>'<span>'+numbers.format(n)+'</span>').join('')}</div>
    <svg class="kho-plot" role="img" aria-labelledby="kho-trend-title kho-trend-desc" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
      <title id="kho-trend-title">近${days}天${measure.label}趋势（${measure.unit}）</title>
      <desc id="kho-trend-desc">${points.map(exactLabel).join('。')}</desc>
      ${[0,50,100].map(y=>`<line class="kho-gridline" x1="0" y1="${y}" x2="${width}" y2="${y}" vector-effect="non-scaling-stroke"/>`).join('')}
      <polygon class="kho-area" points="0,${height} ${line} ${width},${height}"/>
      <polyline class="kho-line" points="${line}" fill="none" vector-effect="non-scaling-stroke"/>
      ${marks}
    </svg><div class="kho-xlabels" aria-hidden="true">${dates}</div></div>`;
}
function consumptionBody() {
  const rows = dailyExamples.slice(-days);
  const measure = measures[selected];
  const tiles = Object.entries(measures).map(([key,item]) => `<button type="button" class="kho-metric"
      data-kho-metric="${key}" aria-pressed="${key === selected}">
      <span class="kho-label">${item.label}${key === 'hours' ? '（小时）' : ''}</span>
      <strong class="kho-number">${item.format(item.fromRaw(sum(rows,item.field)))}</strong></button>`);
  return `<div class="kho-heading"><h3 id="kho-consumption-heading">数据概览</h3><small>演示数据</small><a href="/kairos/analysis/vcuid">查看数据 ›</a></div>
    <div class="kho-metrics" role="group" aria-label="选择趋势指标">${tiles.join('')}</div>
    <div class="kho-chart-head"><select data-kho-days aria-label="数据概览统计周期">${[7,30].map(n=>
      `<option value="${n}" ${n === days ? 'selected' : ''}>近${n}天</option>`).join('')}</select>
      <span class="kho-legend">${measure.label}（${measure.unit}）</span></div>
    ${trendChart(rows, measure)}
    <small class="kho-period">${dateAt(1-days).replaceAll('-','.')} – ${dateAt(0).slice(5).replace('-','.')}</small>`;
}
export function homeConsumption() {
  return `<section class="kho-panel kho-consumption" aria-labelledby="kho-consumption-heading">${consumptionBody()}</section>`;
}
export function homeReviews() {
  return `<section class="kho-panel kho-reviews" aria-labelledby="kho-review-heading"><div class="kho-heading">
    <h3 id="kho-review-heading">最新审核动态</h3><a href="/kairos/list">内容管理 ›</a></div>
    ${reviewRows(kmRecords())}</section>`;
}
function updateConsumption(control, focusSelector) {
  const panel = control.closest('.kho-consumption');
  panel.innerHTML = consumptionBody();
  panel.querySelector(focusSelector).focus({preventScroll:true});
}
document.addEventListener('click', e => {
  const button=e.target.closest('.kho-consumption [data-kho-metric]');
  if(!button || button.dataset.khoMetric === selected) return;
  selected=button.dataset.khoMetric;
  updateConsumption(button,'[data-kho-metric="'+selected+'"]');
});
document.addEventListener('change', e => {
  if(!e.target.matches('.kho-consumption [data-kho-days]')) return;
  days=e.target.value === '30' ? 30 : 7;
  updateConsumption(e.target,'[data-kho-days]');
});
