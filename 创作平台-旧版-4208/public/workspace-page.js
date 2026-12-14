// Read only the displayed creator fields. Do not serialize the document, drafts,
// account settings, uploaded files, dialogs with agreements, or chat history.
const clean = (s, limit = 90) => (s || '').replace(/\s+/g, ' ').trim().slice(0, limit)
const read = (root, selector, limit) => clean(root.querySelector(selector)?.textContent, limit)
const values = (root, selector, max, project = el => clean(el.textContent)) =>
  Array.from(root.querySelectorAll(selector)).slice(0, max).map(project).filter(Boolean)
const row = (...fields) => fields.filter(Boolean).join(' · ')
function snapshot(label, lines) {
  const text = lines.filter(Boolean).join('\n').slice(0, 1100)
  return text ? { label: clean(label, 60), text } : null
}

function home(root) {
  const metrics = section => values(root, section + ' .kho-metric', 3, metric =>
    read(metric, '.kho-label') + ' ' + read(metric, '.kho-number')).join('，')
  const joined = root.querySelector('.kh-joined[aria-pressed="true"]')
  const challenges = values(root, '.kh-challenge', 6, card =>
    row(read(card, 'h4'), read(card, '.kh-reward'), read(card, '.kh-deadline')))
  const reviews = values(root, '.kho-reviews .kho-list li', 2, li =>
    row(read(li, 'b'), read(li, 'span')))
  const trend = read(root, '#kho-trend-desc', 680).split('。').slice(-7).join('，')
  return snapshot('火龙首页', [
    row(read(root, '.kho-revenue small'), metrics('.kho-revenue')),
    row(read(root, '.kho-period'), metrics('.kho-consumption')),
    row('最新审核动态', ...reviews, read(root, '.kho-reviews .kho-empty')),
    row(joined ? '我参与的挑战赛' : '挑战赛', ...challenges, read(root, '.kh-challenges .kh-empty p')),
    row('公告', ...values(root, '.kh-notice span', 3)),
    row(read(root, '#kho-trend-title'), '末7日', trend),
  ])
}

function challenge(root) {
  const title = read(root, 'h2')
  return snapshot('挑战赛 · ' + title, [
    row(title, read(root, '.kh-status')),
    ...values(root, '.kh-detail-basic p', 3),
    ...values(root, '.kh-rule', 3, rule => row(read(rule, 'h3'), read(rule, '.kh-rule-copy p', 200))),
  ])
}

function library(root) {
  const albums = values(root, '.km-list .km-row', 10, item => {
    const plays = read(item, '.km-plays')
    const review = read(item, '.km-review-tag') || (item.querySelector('[data-km="contract"]') ? '待签约' : '')
    return row(clean(item.querySelector('.km-cover img')?.alt, 42),
      read(item, '.km-status-tag'), review, read(item, '.km-cover small'), plays && '播放 ' + plays)
  })
  return snapshot('内容管理', [
    row('当前页', '状态 ' + read(root, '.km-status .active'), '审核 ' + read(root, '.km-review .active')),
    ...(albums.length ? albums : ['当前筛选下没有专辑']),
  ])
}

function analytics(root) {
  const title = read(root, '.km-selected b')
  const rows = values(root, '.km-table[data-audit-table="km-top"] tr, .km-table[data-audit-table="km-all"] tr', 6,
    tr => values(tr, 'th:not(:last-child), td:not(:last-child)', 8).join(' / '))
  const chart = root.querySelector('.km-chart-controls + .km-chart')
  const series = chart ? values(chart, 'rect title, circle title', 90).filter(s => !title || s.includes('播放量')) : []
  const period = values(root, '.km-chart-controls option:checked', 2).join(' ')
  const episodes = values(root, '#km-performance .km-legend + .km-chart circle title', 120)
    .filter(s => /^第[1-9]集 /.test(s))
  return snapshot(title ? '专辑数据 · ' + title : '专辑数据', [
    row(title, read(root, '.km-selected p')),
    ...values(root, '.km-trend-metrics button, .km-six-metrics > div', 6,
      item => row(read(item, 'span'), read(item, 'strong'))),
    read(root, '.km-muted'), ...rows,
    series.length && row(period, read(root, '.km-trend-metrics .active h3'), '最近数据点', ...series.slice(-7)),
    ...episodes,
  ])
}

// Called at the point of reference so that filters and selected terms always
// reflect the current render, even when they change without a URL transition.
export function creatorPageContext(origin) {
  if (document.body.dataset.space !== 'kairos' || !document.body.classList.contains('admin')) return null
  const root = document.querySelector('#workspace')
  if (!root) return null
  const page = document.body.dataset.page
  if (page === '/homepage') {
    const detail = document.querySelector('#kh-activity-drawer[open] .kh-detail-content')
    if (detail) return challenge(detail)
    if (root.querySelector('.kh-home')) return home(root)
    if (root.querySelector('.wb-shelf')) return snapshot('IP 世界', [
      '我的世界书', ...values(root, '.wb-book', 10, card => row(read(card, 'h3'), read(card, 'small'))),
    ])
    const entry = root.querySelector('.wb-editor .wb-paper')
    if (entry) return snapshot(origin?.book ? origin.label : 'IP 世界', [
      read(root, '.wb-toolbar .wb-name').replace(/ ✎$/, ''),
      row(read(entry, '.wb-row span'), read(entry, 'h1')), read(entry, '.wb-prose', 550),
      ...values(entry, '.wb-related button', 8, item => clean(item.textContent, 42)),
    ])
    const assets = root.querySelector('.cs-studio[data-cs-tool="assets"]')
    if (assets) return snapshot('IP 世界 · 素材库', [
      read(assets, '.cs-tags .cs-dark'), ...values(assets, '.cs-main h3', 12), read(assets, '.cs-empty p'),
    ])
  }
  if (page === '/kairos/challenge' && root.querySelector('.kh-detail-page')) return challenge(root)
  if (page === '/kairos/list' && root.querySelector('.km-content')) return library(root)
  if (page?.startsWith('/kairos/list/') && root.querySelector('.kv-detail')) {
    return snapshot('专辑详情', [
      read(root, '.kv-detail-summary h3'), ...values(root, '.kv-detail-summary p', 2),
      read(root, '.kv-tabs .active'),
      ...values(root, '.kv-detail tbody tr', 5, tr => row(read(tr, '.kv-video-cell'), read(tr, 'td:nth-child(3)'))),
    ])
  }
  if (page?.startsWith('/kairos/analysis/')) return analytics(root)
  return null
}
