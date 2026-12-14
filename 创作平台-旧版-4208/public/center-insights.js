(() => {
  const states = new Map();
  const fmt = n => n.toLocaleString('zh-CN', {maximumFractionDigits: 2});
  const day = 86400000;
  const dateOf = r => Date.parse(String(r.created || r.date || '').slice(0, 10));

  // Demo charts have no daily API. Split totals deterministically so overlapping
  // dates always show the same value, including after changing the range.
  function split(total, count, seed) {
    const weights = Array.from({length: count}, (_, i) =>
      1 + .29 * Math.sin(i * 1.5 + seed) + .18 * Math.cos(i * 2.2));
    const sum = weights.reduce((a, b) => a + b, 0);
    let used = 0;
    return weights.map(w => {
      const previous = Math.round(used);
      used += w * total / sum;
      return Math.round(used) - previous;
    });
  }

  function dataset(mode) {
    const self = mode === 'self', manga = mode === 'kairos', script = mode === 'vertical_short_series';
    if (!self && !manga) initSpaceState();
    const records = self ? [] : manga ? kmRecords() : script ? demo.scripts : demo.spaceProjects[mode] || [];
    const end = Math.max(Date.parse('2026-09-10'), ...records.map(dateOf).filter(Number.isFinite));
    const dates = Array.from({length:30}, (_, i) => end - (29 - i) * day);
    const count = (test = () => true) => dates.map(d =>
      records.filter(r => (dateOf(r) || end) === d && test(r)).length);
    const sample = (week, month, seed) => [...split(month - week, 23, seed), ...split(week, 7, seed)];
    let link, metrics;
    if (self) {
      link = '/analysis/overview';
      metrics = [['播放量', sample(4506, 18682, 1)], ['有效播放量', sample(2155, 8420, 2)],
        ['播放时长（小时）', sample(3897, 3897, 3).map(n => n / 100)]];
    } else if (manga) {
      link = '/kairos/analysis/vcuid';
      const plays = records.reduce((sum, r) => sum + (Number(r.plays) || 0), 0);
      metrics = [['播放量', sample(plays, plays, 1)], ['收藏量', sample(4, 4, 2)], ['新增专辑', count()]];
    } else if (script) {
      link = '/shortSeries';
      metrics = [['新增剧本', count()], ['进行中', count(r => r.status === '进行中')], ['未通过', count(r => r.status === '未通过')]];
    } else {
      link = vipPath('data/statistics');
      metrics = [['新增项目', count()], ['评估中', count(r => r.stage === 1)], ['签约中', count(r => r.stage === 2)]];
    }
    return {link, metrics, dates:dates.map(d => new Date(d).toISOString().slice(5,10))};
  }

  function plot(state) {
    const {dates, values, label} = state;
    const peak = Math.max(...values, 1);
    const step = 10 ** Math.max(0, Math.floor(Math.log10(peak)) - 1);
    const max = Math.ceil(peak / (step * 2)) * step * 2;
    state.max = max;
    const points = values.map((v, i) => [i * 600 / (values.length - 1), 100 - v * 100 / max]);
    const path = points.map(([x,y],i) => {
      if (!i) return 'M0 '+y;
      const [px,py] = points[i-1], mid = (x + px) / 2;
      return `C${mid},${py} ${mid},${y} ${x},${y}`;
    }).join(' ');
    return `<div class="ci-plot">
      <div class="ci-scale">${[max, max / 2, 0].map(v => `<span>${fmt(v)}</span>`).join('')}</div>
      <div class="ci-chart" style="--end:${points.at(-1)[1]}%" tabindex="0" aria-label="${label}每日趋势，方向键切换日期">
        <svg aria-hidden="true" viewBox="0 0 600 100" preserveAspectRatio="none">
          <defs><linearGradient id="ci-fill" x2="0" y2="1"><stop stop-color="#6266ec" stop-opacity=".19"/><stop offset="1" stop-color="#6266ec" stop-opacity=".01"/></linearGradient></defs>
          <path d="M0 0 H600 M0 50 H600 M0 100 H600" stroke="#e6e7ee" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
          <path d="${path} L600 100 H0Z" fill="url(#ci-fill)"/>
          <path d="${path}" fill="none" stroke="#6167eb" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="ci-guide" hidden><i></i><span role="status"></span></div>
      </div>
      <div class="ci-dates">${dates.map((d,i) => i % (dates.length === 7 ? 1 : 5) && i !== dates.length-1 ? '' : `<span style="left:${100*i/(dates.length-1)}%">${d}</span>`).join('')}</div>
    </div>`;
  }

  function body(mode) {
    const state = states.get(mode), {days, metric} = state;
    const {link, metrics, dates} = dataset(mode);
    state.dates = dates.slice(-days);
    state.label = metrics[metric][0];
    state.values = metrics[metric][1].slice(-days);
    const projects = mode !== 'self' && mode !== 'kairos';
    return `<div class="ci-top"><h2>数据中心</h2><span title="${projects?'按创建日期统计当前状态':'每日趋势为模拟分布'}">演示数据</span>
      <select aria-label="统计周期" data-ci-range>${[7,30].map(n => `<option value="${n}" ${n===days?'selected':''}>近${n}日</option>`).join('')}</select>
      <a href="${link}">查看更多<span aria-hidden="true"> ›</span></a></div>
      <div class="ci-metrics">${metrics.map(([name, data], i) =>
        `<button type="button" data-ci-metric="${i}" aria-pressed="${metric===i}"><span>${name}</span><strong>${fmt(data.slice(-days).reduce((a,b)=>a+b,0))}</strong></button>`).join('')}</div>
      ${plot(state)}`;
  }

  window.centerInsights = (space = currentMode) => {
    const mode = SPACE_OPTIONS.some(([key]) => key === space) ? space : currentMode;
    if (!states.has(mode)) states.set(mode, {days:7, metric:0});
    return `<section class="center-insights" data-ci-space="${mode}">${body(mode)}</section>`;
  };
  function update(control, key, value, selector) {
    const card = control.closest('.center-insights'), mode = card.dataset.ciSpace;
    states.get(mode)[key] = value;
    card.innerHTML = body(mode);
    card.querySelector(selector).focus({preventScroll:true});
  }
  document.addEventListener('change', e => {
    if (e.target.matches('[data-ci-range]')) update(e.target, 'days', +e.target.value, '[data-ci-range]');
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-ci-metric]');
    if (button) update(button, 'metric', +button.dataset.ciMetric, '[aria-pressed=true]');
  });

  function inspect(e) {
    const chart = e.target.closest('.ci-chart');
    if (!chart) return;
    const guide = chart.querySelector('.ci-guide');
    if (e.type === 'focusout' || e.type === 'pointerout') {
      if (!chart.contains(e.relatedTarget)) guide.hidden = true;
      return;
    }
    const {dates, values, max, label} = states.get(chart.closest('.center-insights').dataset.ciSpace);
    const last = values.length - 1;
    let i = Number(chart.dataset.index ?? last);
    if (e.type === 'keydown') {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      i += e.key === 'ArrowLeft' ? -1 : 1;
    } else if (e.type !== 'focusin') {
      const rect = chart.getBoundingClientRect();
      i = Math.round((e.clientX - rect.left) / rect.width * last);
    }
    i = Math.min(last, Math.max(0, i));
    if (!guide.hidden && +chart.dataset.index === i) return;
    chart.dataset.index = i;
    guide.hidden = false;
    guide.style.left = i / last * 100 + '%';
    guide.firstElementChild.style.bottom = values[i] / max * 100 + '%';
    guide.lastElementChild.style.transform = 'translateX(-' + (100*i/last) + '%)';
    guide.lastElementChild.textContent = dates[i] + '　' + label + ' ' + fmt(values[i]);
  }
  ['pointermove','pointerdown','pointerout','focusin','focusout','keydown'].forEach(type => document.addEventListener(type, inspect));
})();
