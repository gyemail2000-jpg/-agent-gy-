import React, { useState } from 'react'
import { useAgentScene, useAgent } from '../../features/creator-agent'
import './AccountDataPage.css'

const METRICS = [
  { label: '专辑发布量', sub: '累计发布专辑数', value: '778' },
  { label: '播放量', sub: '累计点播播放量', value: '310,990,758' },
  { label: '收藏量', sub: '累计总收藏量', value: '180,404' },
  { label: '催更量', sub: '累计总催更量', value: '0' },
]

// 近 30 天「专辑发布量」演示数据：整体在 780～860 之间缓慢回落
const BAR_VALUES = [
  850, 845, 848, 842, 838, 845, 840, 836, 838, 834,
  830, 832, 828, 825, 830, 824, 820, 822, 818, 815,
  812, 810, 808, 805, 800, 798, 795, 790, 785, 782,
]

const DATES = BAR_VALUES.map((_, i) => {
  const d = new Date(2026, 10, 17 + i)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})

const ALBUM_ROWS = [
  {
    title: '海游奇遇·探秘寻海中万物', cover: '/assets/home/covers/cover_6.jpg',
    publishedAt: '2026-11-06\n10:11', ctr: '2.66%', plays: '4468.56万',
    firstFinish: '53.57%', allFinish: '39.42%', avgEpisodes: '61.02', favorites: '1.29万', urges: '0',
  },
  {
    title: '透视神眼·从农民到古玩大宗师', cover: '/assets/home/covers/cover_2.jpg',
    publishedAt: '2026-09-29\n15:13', ctr: '3.01%', plays: '1521.29万',
    firstFinish: '36.6%', allFinish: '37.05%', avgEpisodes: '48.44', favorites: '3643', urges: '0',
  },
  {
    title: '重生八零：航海自带「全家」', cover: '/assets/home/covers/cover_3.jpg',
    publishedAt: '2026-11-09\n13:27', ctr: '4.02%', plays: '359.3万',
    firstFinish: '60.91%', allFinish: '60.59%', avgEpisodes: '50.70', favorites: '952', urges: '0',
  },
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

function AiIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1.5 8.3 5.1 12 6.4 8.3 7.7 7 11.3 5.7 7.7 2 6.4 5.7 5.1Z" fill="currentColor" />
      <path d="M11.5 10.2 12 11.5 13.3 12 12 12.5 11.5 13.8 11 12.5 9.7 12 11 11.5Z" fill="currentColor" opacity=".65" />
    </svg>
  )
}

/** 近 30 天柱状趋势图，Y 轴 0-1000，X 轴按日期隔日标注 */
function TrendBars({ metricLabel }) {
  const W = 1000
  const H = 190
  const left = 40
  const right = 8
  const top = 8
  const bottom = 26
  const plotW = W - left - right
  const plotH = H - top - bottom
  const step = plotW / BAR_VALUES.length
  const barW = step * 0.52
  const ticks = [0, 200, 400, 600, 800, 1000]

  return (
    <svg className="adp-bars" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${metricLabel}近 30 天趋势`}>
      {ticks.map((t) => {
        const y = top + plotH - (t / 1000) * plotH
        return (
          <g key={t}>
            <line x1={left} y1={y} x2={W - right} y2={y} stroke="#eef1f2" strokeWidth="1" />
            <text x={left - 8} y={y + 3.5} textAnchor="end" className="adp-axis-text">{t.toLocaleString('en-US')}</text>
          </g>
        )
      })}
      {BAR_VALUES.map((v, i) => {
        const h = (v / 1000) * plotH
        return (
          <rect
            key={i}
            x={left + i * step + (step - barW) / 2}
            y={top + plotH - h}
            width={barW}
            height={h}
            rx="1"
            fill="#10C0D2"
          />
        )
      })}
      {DATES.map((d, i) => (i % 2 === 0 ? (
        <text key={d} x={left + i * step + step / 2} y={H - 8} textAnchor="middle" className="adp-axis-text">{d}</text>
      ) : null))}
    </svg>
  )
}

/** 基于明细行真实数据生成单部专辑结论 */
function albumConclusion(row) {
  return `**《${row.title}》专辑结论**\n\n` +
    `1. **整体表现**：专辑播放量 ${row.plays}，封面点击率 ${row.ctr}，收藏 ${row.favorites}，人均观看 ${row.avgEpisodes} 集。\n` +
    `2. **留存结构**：首集完播率 ${row.firstFinish}，全集完播率 ${row.allFinish}。` +
    (Number.parseFloat(row.firstFinish) > Number.parseFloat(row.allFinish)
      ? '首集到全集有明显衰减，优先检查中段剧情钩子与集尾悬念。'
      : '首集与全集完播接近，说明追看用户稳定，可重点放大封面曝光。') + '\n' +
    `3. **下一步**：` +
    (Number.parseFloat(row.ctr) < 3
      ? `封面点击率 ${row.ctr} 低于明细中 3% 以上的作品，建议先做封面与标题 A/B，再观察播放变化。`
      : `封面点击率 ${row.ctr} 表现不错，重点是维持更新节奏、放大高完播集数的分发。`) + '\n\n' +
    `想看分集流失与素材效果，可点下方「进入专辑数据页」。`
}

export default function AccountDataPage({ onOpenAlbum, onViewAllAlbums }) {
  const [metric, setMetric] = useState('专辑发布量')
  const { send, setOpen, appendCard } = useAgent()

  // 数据趋势旁「AI解读」：注入提示词并给出趋势结论
  const askTrendInterpret = () => {
    setOpen(true)
    const answer = `**账号数据趋势解读**\n\n` +
      `1. **当前选中指标**：${metric}（累计 ${METRICS.find((m) => m.label === metric)?.value || '—'}）。\n` +
      `2. **近 30 天走势**：柱状图从 2026-11-17 的约 850 缓慢回落到 12-16 的约 780，整体平稳、无突增突降，属于存量账号的稳定期。\n` +
      `3. **账号体量**：累计发布专辑 778、累计点播播放量 310,990,758、累计总收藏量 180,404、累计总催更量 0。\n` +
      `4. **建议**：增长动能主要来自新专辑供给，可先看「专辑数据明细」里 TOP3 的封面点击率与完播率，再决定优化封面还是剧情节奏。`
    send('近 30 天账号数据有什么变化？', undefined, { fallbackReply: answer })
  }

  // 专辑数据明细操作栏「AI解读」
  const askDetailInterpret = () => {
    setOpen(true)
    const top = ALBUM_ROWS[0]
    const answer = `**专辑数据明细解读**\n\n` +
      `1. **表现最好**：《${top.title}》，播放 ${top.plays}、收藏 ${top.favorites}，明显高于另外两部。\n` +
      `2. **结构差异**：《${ALBUM_ROWS[2].title}》封面点击率 ${ALBUM_ROWS[2].ctr} 最高、首集完播率 ${ALBUM_ROWS[2].firstFinish} 最高，但播放量只有 ${ALBUM_ROWS[2].plays}，说明封面与开场有效、分发量不足。\n` +
      `3. **下一步**：优先放大高完播作品的曝光；对《${ALBUM_ROWS[1].title}》检查首集完播率 ${ALBUM_ROWS[1].firstFinish} 偏低的原因，必要时调整开场钩子。`
    send('请基于专辑数据明细，告诉我近 30 天表现最好的专辑是哪一个、好在哪里，以及下一步该优化哪一处。', undefined, {
      fallbackReply: answer,
    })
  }

  // 便捷技能「TOP 专辑诊断」：返回 3 部专辑列表卡，选择后给出结论，并可跳专辑数据页
  const askTopAlbums = () => {
    setOpen(true)
    const list = ALBUM_ROWS.map((r) => `《${r.title}》（${r.plays}）`).join('、')
    const answer = `**TOP 专辑诊断**\n\n` +
      `近 30 天播放量最高的 3 部专辑：${list}。\n\n` +
      `选择下方任意一部，我会给出整体表现、留存结构与下一步优化动作；也可以直接进入专辑数据页查看分集与素材明细。`
    send('哪些专辑表现最好？请返回可选择的专辑列表，并在我选择后给出该专辑结论。', undefined, {
      fallbackReply: answer,
    }).then(() => {
      appendCard({
        kind: 'list',
        title: 'TOP 专辑诊断',
        desc: '选择一部专辑查看结论，或进入专辑数据页查看详细数据。',
        items: ALBUM_ROWS.map((row) => ({
          label: `《${row.title}》`,
          meta: `${row.plays} 播放`,
          prompt: `请给我《${row.title}》的专辑结论：整体表现、主要问题和下一步优化动作。`,
          fallbackReply: albumConclusion(row),
        })),
        actions: [{ label: '进入专辑数据页', intent: 'navigate', navigate: 'albumData' }],
      })
    })
  }

  useAgentScene({
    key: 'accountData',
    profile: 'revenue',
    displayName: '账号数据',
    greeting: '已切到账号数据。我能帮你看懂近 30 天的数据趋势和指标含义，找出表现最好的专辑，告诉你下一步该优化哪一处。',
    placeholder: '问问数据趋势、专辑表现、优化建议…',
    quickQuestions: ['近 30 天账号数据有什么变化？', '哪个专辑表现最好？', '封面点击率应该怎么看？'],
    pageActions: [
      { label: '解读账号趋势', onClick: () => askTrendInterpret() },
      { label: 'TOP 专辑诊断', onClick: () => askTopAlbums() },
    ],
    handoff: {
      label: '联系人工客服',
      prompt: '我对账号数据口径或统计结果有疑问，需要转人工核查。请告诉我需要准备哪些信息以及怎么联系。',
    },
    getContext: () => ({
      page: 'accountData',
      metric,
      range: '近 30 天（2026-11-17 ~ 2026-12-16）',
      accountSummary: METRICS.map((m) => ({ label: m.label, value: m.value })),
      topAlbums: ALBUM_ROWS.map((r) => ({
        title: r.title, ctr: r.ctr, plays: r.plays,
        firstFinish: r.firstFinish, allFinish: r.allFinish, avgEpisodes: r.avgEpisodes,
      })),
    }),
  })

  return (
    <div className="adp-page">
      <div className="adp-shell">
        <section className="adp-card adp-trend-card">
          <div className="adp-card-title-row">
            <div className="adp-card-title">数据趋势 <InfoIcon /></div>
            <button type="button" className="adp-ai-btn" onClick={askTrendInterpret}><AiIcon />AI解读</button>
          </div>
          <div className="adp-metrics">
            {METRICS.map((m) => (
              <button
                key={m.label}
                type="button"
                className={`adp-metric${metric === m.label ? ' active' : ''}`}
                onClick={() => setMetric(m.label)}
              >
                <span className="adp-metric-label"><i />{m.label}</span>
                <span className="adp-metric-sub">{m.sub}</span>
                <strong className="adp-metric-value">{m.value}</strong>
              </button>
            ))}
          </div>
          <div className="adp-chart-head">
            <span className="adp-legend"><i />{metric}</span>
            <div className="adp-tools">
              <button type="button" className="adp-tool-select">累计 <span>⌄</span></button>
              <button type="button" className="adp-tool-select">近30天 <CalendarIcon /></button>
              <button type="button" className="adp-download">下载数据 <DownloadIcon /></button>
            </div>
          </div>
          <TrendBars metricLabel={metric} />
        </section>

        <section className="adp-card adp-detail-card">
          <div className="adp-detail-head">
            <h2>专辑数据明细</h2>
            <div className="adp-head-actions">
              <button type="button" className="adp-ai-btn" onClick={askDetailInterpret}><AiIcon />AI解读</button>
              <button type="button" className="adp-link" onClick={onViewAllAlbums}>查看全部专辑</button>
            </div>
          </div>
          <p className="adp-detail-desc">此处展示近30天播放量最高的3个专辑</p>
          <div className="adp-table-wrap">
            <table className="adp-table">
              <thead>
                <tr>
                  <th>专辑名称</th>
                  <th>发布时间</th>
                  <th>封面点击率 <InfoIcon /></th>
                  <th>专辑播放量 <InfoIcon /></th>
                  <th>首集完播率 <InfoIcon /></th>
                  <th>全集完播率 <InfoIcon /></th>
                  <th>人均观看集数</th>
                  <th>专辑收藏量</th>
                  <th>专辑催更量</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {ALBUM_ROWS.map((row) => (
                  <tr key={row.title}>
                    <td>
                      <div className="adp-album-cell">
                        <img src={row.cover} alt="" />
                        <span>{row.title}</span>
                      </div>
                    </td>
                    <td className="adp-two-line">{row.publishedAt}</td>
                    <td>{row.ctr}</td>
                    <td>{row.plays}</td>
                    <td>{row.firstFinish}</td>
                    <td>{row.allFinish}</td>
                    <td>{row.avgEpisodes}</td>
                    <td>{row.favorites}</td>
                    <td>{row.urges}</td>
                    <td><button type="button" className="adp-link" onClick={() => onOpenAlbum?.(row)}>查看</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
