import React, { useState } from 'react'
import { useAgentScene, useAgent } from '../../features/creator-agent'
import './AlbumDataPage.css'

const ALBUM = {
  title: '牛魔王现代打工记',
  cover: '/assets/home/covers/cover_9.jpg',
  publishedAt: '2026-11-26 12:02:10',
  videoCount: 88,
}

const METRICS = [
  { label: '封面点击率', value: '2.66%' },
  { label: '专辑播放量', value: '11,064' },
  { label: '首集完播率', value: '26.65%' },
  { label: '全集完播率', value: '20.79%' },
  { label: '人均观看集数', value: '20.55集' },
  { label: '收藏量', value: '8' },
  { label: '催更量', value: '0' },
]

const TREND_DATES = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(2026, 10, 17 + i)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})

// 播放量：11-27 起开始产生数据，逐步爬升到 11,000 左右
const PLAY_SERIES = TREND_DATES.map((_, i) => (i < 10 ? null : Math.round(3000 + 8000 * Math.pow((i - 10) / 19, 0.72))))
const CTR_SERIES = TREND_DATES.map(() => 2.6)
const ZERO_SERIES = TREND_DATES.map(() => 0)

const EPISODE_COUNT = 88
const EPISODE_PLAY = Array.from({ length: EPISODE_COUNT }, (_, i) => {
  if (i === 0) return 1100
  return Math.max(90, Math.round(420 * Math.exp(-i / 18) + 110 + (i > 78 ? (i - 78) * 6 : 0)))
})
const EPISODE_RETAIN = Array.from({ length: EPISODE_COUNT }, (_, i) => Math.max(8, 62 - i * 1.9))
const EPISODE_FINISH = Array.from({ length: EPISODE_COUNT }, (_, i) => {
  const base = 88 + Math.sin(i / 5) * 8
  if (i === 81) return 42
  if (i > 84) return Math.max(30, base - (i - 84) * 18)
  return base
})

const MATERIAL_ROWS = [
  { name: '竖图', cover: ALBUM.cover, status: '当前展示', exposure: '1,653', clicks: '46', ctr: '2.78%' },
  { name: '5:4静态图', cover: '/assets/home/covers/cover_10.jpg', status: '当前展示', exposure: '114', clicks: '1', ctr: '0.88%' },
]

const TRAFFIC_SOURCES = [
  { label: '找片', value: 26.92, color: '#B9F1F3' },
  { label: '剧集', value: 26.52, color: '#7BE0E5' },
  { label: '个人中心', value: 15.73, color: '#3CC9D4' },
  { label: '搜索', value: 30.83, color: '#0E8A96' },
]

function InfoIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.6" stroke="currentColor" strokeWidth="1.1" />
      <path d="M7 6.2v3.4M7 4.3v.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 2.5v6.2M4.7 6.7 7 9l2.3-2.3M2.8 11.2h8.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2" y="3.2" width="10" height="9" rx="1.2" stroke="currentColor" strokeWidth="1.1" />
      <path d="M2 5.8h10M4.6 2.2v2M9.4 2.2v2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

function GearIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M9 2.2v1.5M9 14.3v1.5M2.2 9h1.5M14.3 9h1.5M4.2 4.2l1.1 1.1M12.7 12.7l1.1 1.1M13.8 4.2l-1.1 1.1M5.3 12.7l-1.1 1.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function AiIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1.5 8.3 5.1 12 6.4 8.3 7.7 7 11.3 5.7 7.7 2 6.4 5.7 5.1Z" fill="currentColor" />
      <path d="M11.5 10.2 12 11.5 13.3 12 12 12.5 11.5 13.8 11 12.5 9.7 12 11 11.5Z" fill="currentColor" opacity=".65" />
    </svg>
  )
}

const LEGEND = [
  { label: '播放量', color: '#10C0D2' },
  { label: '收藏量', color: '#F5A623' },
  { label: '催更量', color: '#F26D6D' },
  { label: '封面点击率', color: '#3A8DFF', dash: true },
]

const EPISODE_LEGEND = [
  { label: '播放量', color: '#10C0D2' },
  { label: '续播率', color: '#4CC38A' },
  { label: '完播率', color: '#3A8DFF', dash: true },
]

function ChartLegend({ items, extra }) {
  return (
    <div className="abd-legend-row">
      {items.map((item) => (
        <span className="abd-legend" key={item.label}>
          <i style={{ background: item.dash ? 'transparent' : item.color, borderTop: item.dash ? `2px dashed ${item.color}` : undefined }} />
          {item.label}
        </span>
      ))}
      {extra}
    </div>
  )
}

function axisPath(values, x, y, max, skipNull = false) {
  let d = ''
  let started = false
  values.forEach((v, i) => {
    if (v == null) { started = false; return }
    const px = x(i)
    const py = y(v / max)
    d += `${started ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)} `
    started = true
  })
  return d.trim()
}

/** 数据表现 · 近 30 天双轴趋势 */
function DataTrendChart() {
  const W = 1000
  const H = 230
  const left = 46
  const right = 42
  const top = 10
  const bottom = 28
  const pw = W - left - right
  const ph = H - top - bottom
  const x = (i) => left + (i / (TREND_DATES.length - 1)) * pw
  const yLeft = (ratio) => top + ph - ratio * ph
  const leftTicks = [0, 2000, 4000, 6000, 8000, 10000, 12000]
  const rightTicks = ['0%', '0.5%', '1%', '1.5%', '2%', '2.5%', '3%']

  return (
    <svg className="abd-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="近 30 天数据趋势">
      {leftTicks.map((t, i) => {
        const gy = top + ph - (i / (leftTicks.length - 1)) * ph
        return (
          <g key={t}>
            <line x1={left} y1={gy} x2={W - right} y2={gy} stroke="#eef1f2" strokeWidth="1" />
            <text x={left - 8} y={gy + 3.5} textAnchor="end" className="abd-axis-text">{t.toLocaleString('en-US')}</text>
            <text x={W - right + 8} y={gy + 3.5} textAnchor="start" className="abd-axis-text">{rightTicks[i]}</text>
          </g>
        )
      })}
      <path d={axisPath(CTR_SERIES.map((v) => v / 3), x, yLeft, 1)} fill="none" stroke="#3A8DFF" strokeWidth="1.6" strokeDasharray="5 4" />
      <path d={axisPath(ZERO_SERIES, x, yLeft, 1)} fill="none" stroke="#F5A623" strokeWidth="1.6" />
      <path d={axisPath(ZERO_SERIES, x, yLeft, 1)} fill="none" stroke="#F26D6D" strokeWidth="1.6" />
      <path d={axisPath(PLAY_SERIES, x, yLeft, 12000, true)} fill="none" stroke="#10C0D2" strokeWidth="2" strokeLinejoin="round" />
      {TREND_DATES.map((d, i) => (i % 2 === 0 ? (
        <text key={d} x={x(i)} y={H - 8} textAnchor="middle" className="abd-axis-text">{d}</text>
      ) : null))}
    </svg>
  )
}

/** 分集趋势 · 88 集双轴 */
function EpisodeTrendChart() {
  const W = 1000
  const H = 210
  const left = 44
  const right = 44
  const top = 10
  const bottom = 28
  const pw = W - left - right
  const ph = H - top - bottom
  const x = (i) => left + (i / (EPISODE_COUNT - 1)) * pw
  const yLeft = (ratio) => top + ph - ratio * ph
  const leftTicks = [0, 200, 400, 600, 800, 1000, 1200]
  const rightTicks = ['0%', '20%', '40%', '60%', '80%', '100%', '120%']

  return (
    <svg className="abd-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="分集数据趋势">
      {leftTicks.map((t, i) => {
        const gy = top + ph - (i / (leftTicks.length - 1)) * ph
        return (
          <g key={t}>
            <line x1={left} y1={gy} x2={W - right} y2={gy} stroke="#eef1f2" strokeWidth="1" />
            <text x={left - 8} y={gy + 3.5} textAnchor="end" className="abd-axis-text">{t.toLocaleString('en-US')}</text>
            <text x={W - right + 8} y={gy + 3.5} textAnchor="start" className="abd-axis-text">{rightTicks[i]}</text>
          </g>
        )
      })}
      <path d={axisPath(EPISODE_FINISH.map((v) => v / 120), x, yLeft, 1)} fill="none" stroke="#3A8DFF" strokeWidth="1.6" strokeDasharray="5 4" />
      <path d={axisPath(EPISODE_RETAIN.map((v) => v / 120), x, yLeft, 1)} fill="none" stroke="#4CC38A" strokeWidth="1.6" />
      <path d={axisPath(EPISODE_PLAY.map((v) => v / 1200), x, yLeft, 1)} fill="none" stroke="#10C0D2" strokeWidth="1.8" />
      {Array.from({ length: 30 }, (_, k) => k * 3).filter((i) => i < EPISODE_COUNT).map((i) => (
        <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="abd-axis-text">第{i + 1}集</text>
      ))}
    </svg>
  )
}

/** 流量来源环形图 */
function TrafficDonut() {
  const r = 62
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg className="abd-donut" viewBox="0 0 180 180" role="img" aria-label="流量来源分布">
      <g transform="rotate(-90 90 90)">
        {TRAFFIC_SOURCES.map((s) => {
          const len = (s.value / 100) * c
          const circle = (
            <circle
              key={s.label}
              cx="90" cy="90" r={r}
              fill="none" stroke={s.color} strokeWidth="22"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
            />
          )
          offset += len
          return circle
        })}
      </g>
      <text x="90" y="94" textAnchor="middle" className="abd-donut-label">流量来源分布</text>
    </svg>
  )
}

const PERFORMANCE_PROMPT = '请基于当前专辑数据，告诉我封面点击率、完播率、分集趋势、素材表现里最值得处理的 3 个问题，以及对应的优化动作。'
const MATERIAL_COMPARE_PROMPT = '竖图和 5:4 静态图哪个更好？'

const PERFORMANCE_ANSWER = `**《牛魔王现代打工记》专辑表现诊断**\n\n` +
  `1. **素材效率**：封面点击率 2.66%，竖图 CTR 2.78% 而 5:4 静态图只有 0.88%，效率差约 3 倍；建议把 5:4 静态图换成竖图同款构图再测一轮。\n` +
  `2. **完播与分集**：首集完播率 26.65%、全集完播率 20.79%，衰减不算大；但分集趋势里第 1 集播放约 1,100 后快速回落，第 82 集完播率出现 42% 的低谷，建议检查开场钩子与该集附近的剧情断点。\n` +
  `3. **互动激活**：收藏量 8、催更量 0，而人均观看 20.55 集说明留下来的用户在持续追看，可在集尾补收藏与催更引导。\n\n` +
  `优先顺序：先换素材 → 再修开场与低谷集 → 最后做互动引导。`

const MATERIAL_ANSWER = `**素材对比结论**\n\n` +
  `1. **竖图**：曝光 1,653、点击 46、CTR 2.78%。\n` +
  `2. **5:4静态图**：曝光 114、点击 1、CTR 0.88%。\n\n` +
  `竖图 CTR 约为 5:4 静态图的 3.2 倍，且曝光量级更大，结论更稳。建议保留竖图为主展示素材；5:4 静态图曝光仅 114，样本不足，可换成与竖图一致的主体构图后再积累一轮曝光观察，不要直接按 0.88% 判定素材不可用。`

const TRAFFIC_ANSWER = `**流量来源解读**\n\n` +
  `1. **结构**：搜索 30.83% 为第一来源，找片 26.92% 与剧集 26.52% 接近，个人中心 15.73% 为存量回访，四项分布较均衡，没有单一渠道依赖。\n` +
  `2. **搜索**：占比最高，说明剧名与关键词带来的主动检索是主要入口，优先补齐标题关键词、简介与标签，强化搜索承接。\n` +
  `3. **推荐位**：找片 + 剧集合计 53.44%，配合 CTR 2.78% 的竖图做封面 A/B，可放大这部分曝光效率。\n` +
  `4. **回访**：个人中心 15.73%，与人均观看 20.55 集一致，可用集尾收藏/催更引导提升回访。`

export default function AlbumDataPage({ onSwitchAlbum }) {
  const [activeTab, setActiveTab] = useState('数据表现')
  const { send, setOpen } = useAgent()

  // 各卡片顶部右侧「AI解读」：注入预设提示词并直接生成对话
  const askPerformance = () => {
    setOpen(true)
    send(PERFORMANCE_PROMPT, undefined, { fallbackReply: PERFORMANCE_ANSWER })
  }

  const askMaterial = () => {
    setOpen(true)
    send(MATERIAL_COMPARE_PROMPT, undefined, { fallbackReply: MATERIAL_ANSWER })
  }

  const askTraffic = () => {
    setOpen(true)
    send('流量主要来自哪里，该怎么放大？', undefined, { fallbackReply: TRAFFIC_ANSWER })
  }

  useAgentScene({
    key: 'albumData',
    profile: 'revenue',
    displayName: '专辑数据',
    greeting: '已切到《牛魔王现代打工记》专辑数据。我能帮你看懂封面点击率与完播率、定位流失集数、比较素材效果、判断流量主要来自哪里。',
    placeholder: '问问完播率、分集流失、素材表现、流量来源…',
    quickQuestions: ['首集完播率偏低怎么改？', '哪一集流失最明显？', '流量主要来自哪里？'],
    pageActions: [
      { label: '诊断专辑表现', onClick: () => askPerformance() },
      { label: '素材对比', onClick: () => askMaterial() },
    ],
    handoff: {
      label: '联系人工客服',
      prompt: '我对专辑数据的统计口径有疑问，需要转人工核查。请告诉我需要准备哪些信息以及怎么联系。',
    },
    getContext: () => ({
      page: 'albumData',
      album: { title: ALBUM.title, publishedAt: ALBUM.publishedAt, videoCount: ALBUM.videoCount },
      activeTab,
      metrics: METRICS.map((m) => ({ label: m.label, value: m.value })),
      trafficSources: TRAFFIC_SOURCES.map((s) => ({ label: s.label, value: `${s.value}%` })),
      materials: MATERIAL_ROWS.map((m) => ({ name: m.name, ctr: m.ctr, exposure: m.exposure })),
    }),
  })

  const scrollTo = (tab) => {
    setActiveTab(tab)
    const id = { 数据表现: 'abd-performance', 素材诊断: 'abd-material', 流量来源: 'abd-traffic' }[tab]
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="abd-page">
      <div className="abd-shell">
        <section className="abd-album-bar">
          <img className="abd-album-cover" src={ALBUM.cover} alt="" />
          <div className="abd-album-info">
            <h1>{ALBUM.title}</h1>
            <p>发布时间: {ALBUM.publishedAt} <span className="abd-dot">·</span> 视频数: {ALBUM.videoCount}个</p>
          </div>
          <button type="button" className="abd-primary-btn" onClick={onSwitchAlbum}>切换专辑</button>
        </section>

        <nav className="abd-tabs" aria-label="专辑数据导航">
          {['数据表现', '素材诊断', '流量来源'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? 'active' : ''}
              onClick={() => scrollTo(tab)}
            >{tab}</button>
          ))}
          <button type="button" className="abd-gear" aria-label="设置"><GearIcon /></button>
        </nav>

        <section className="abd-card" id="abd-performance">
          <div className="abd-card-head">
            <h2 className="abd-card-title">数据表现</h2>
            <button type="button" className="abd-ai-btn" onClick={askPerformance}><AiIcon />AI解读</button>
          </div>
          <div className="abd-metrics">
            {METRICS.map((m) => (
              <div className="abd-metric" key={m.label}>
                <span>{m.label} {['封面点击率', '专辑播放量', '首集完播率', '全集完播率'].includes(m.label) && <InfoIcon />}</span>
                <strong>{m.value}</strong>
              </div>
            ))}
          </div>

          <div className="abd-block">
            <div className="abd-block-title">数据趋势</div>
            <ChartLegend items={LEGEND} />
            <div className="abd-chart-tools">
              <button type="button" className="abd-tool-select">累计 <span>⌄</span></button>
              <button type="button" className="abd-tool-select">近30天 <CalendarIcon /></button>
              <button type="button" className="abd-download">下载数据 <DownloadIcon /></button>
            </div>
            <DataTrendChart />
          </div>

          <div className="abd-block">
            <div className="abd-block-head">
              <div className="abd-block-title">分集趋势</div>
              <div className="abd-block-head-right">
                <ChartLegend items={EPISODE_LEGEND} extra={<span className="abd-legend abd-star">★ 高光集</span>} />
                <button type="button" className="abd-download">下载数据 <DownloadIcon /></button>
              </div>
            </div>
            <EpisodeTrendChart />
            <div className="abd-range"><span className="abd-range-handle left" /><span className="abd-range-handle right" /></div>
          </div>
        </section>

        <section className="abd-card" id="abd-material">
          <div className="abd-section-head">
            <h2 className="abd-card-title">素材诊断</h2>
            <div className="abd-section-tools">
              <button type="button" className="abd-ai-btn" onClick={askMaterial}><AiIcon />AI解读</button>
              <button type="button" className="abd-tool-select">素材上传/修改 <span>↗</span></button>
              <button type="button" className="abd-download">下载数据 <DownloadIcon /></button>
            </div>
          </div>
          <div className="abd-table-wrap">
            <table className="abd-table">
              <thead>
                <tr><th>素材名称</th><th>素材</th><th>素材预览</th><th>状态</th><th>数据指标 <InfoIcon /></th></tr>
              </thead>
              <tbody>
                {MATERIAL_ROWS.map((row) => (
                  <tr key={row.name}>
                    <td>{row.name}</td>
                    <td><img src={row.cover} alt="" /></td>
                    <td><button type="button" className="abd-link">点击预览</button></td>
                    <td><span className="abd-status">当前展示</span></td>
                    <td className="abd-metrics-cell">曝光 {row.exposure}<br />点击 {row.clicks}<br />CTR {row.ctr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="abd-card" id="abd-traffic">
          <div className="abd-card-head">
            <h2 className="abd-card-title">流量来源</h2>
            <button type="button" className="abd-ai-btn" onClick={askTraffic}><AiIcon />AI解读</button>
          </div>
          <div className="abd-traffic-body">
            <TrafficDonut />
            <div className="abd-traffic-legend">
              {TRAFFIC_SOURCES.map((s) => (
                <div className="abd-traffic-item" key={s.label}>
                  <i style={{ background: s.color }} />
                  <span>{s.label}</span>
                  <strong>{s.value}%</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
