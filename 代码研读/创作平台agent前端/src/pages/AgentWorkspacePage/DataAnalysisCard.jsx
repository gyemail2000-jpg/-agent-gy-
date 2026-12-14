import React, { useState } from 'react'
import { analysisEpisodes, analysisWorks } from './dataAnalysisFlow'
import './DataAnalysisCard.css'

const formatValue = (value, unit) => unit === '%' ? `${value}%` : value.toLocaleString('zh-CN')

function MiniChart({ chart }) {
  const { title, unit, kind, points } = chart
  if (kind === 'share') return <section className="aw-mini-chart" aria-label={title}>
    <h4>{title}</h4>
    <div className="aw-mini-share" aria-hidden="true">{points.map((point, index) => <i key={point.label} className={`is-${index}`} style={{ width: `${point.value}%` }} />)}</div>
    <ul className="aw-mini-legend">{points.map((point, index) => <li key={point.label}><i className={`is-${index}`} />{point.label}<b>{point.value}%</b></li>)}</ul>
  </section>
  const max = Math.max(1, ...points.map((point) => point.value))
  const summary = unit === '%' ? `看完 ${points.at(-1).value}%` : `合计 ${points.reduce((sum, point) => sum + point.value, 0).toLocaleString('zh-CN')}`
  return <section className="aw-mini-chart" aria-label={title}>
    <h4>{title}<small>{summary}</small></h4>
    <div className="aw-mini-bars" role="img" aria-label={points.map((point) => `${point.label} ${formatValue(point.value, unit)}`).join('，')}>
      {points.map((point) => <span key={point.label} title={`${point.label}：${formatValue(point.value, unit)}`}><i style={{ height: `${Math.max(6, point.value / max * 100)}%` }} /></span>)}
    </div>
    <div className="aw-mini-axis"><span>{points[0].label}</span><span>{points.at(-1).label}</span></div>
  </section>
}

function Charts({ charts }) {
  if (!charts.length) return null
  return <div className="aw-mini-charts">{charts.map((chart) => <MiniChart key={chart.title} chart={chart} />)}</div>
}

export default function DataAnalysisCard({ stage, currentTitle, publishedVideos, title, report, busy, onChooseWork, onChooseScope, onChooseEpisode }) {
  const [query, setQuery] = useState('')
  if (stage === 'done') return <p className="aw-data-choice-done">已确认，继续查看下方分析。</p>
  if (stage === 'report') return <article className="aw-card aw-data-report" aria-label="数据分析报告">
    <div className="aw-card-head"><div><span className="aw-eyebrow">作品数据分析 · 模拟数据</span><h3>{report.title}</h3></div>{report.badge && <span className="aw-badge">{report.badge}</span>}</div>
    <p className="aw-card-note">{report.subtitle}</p>
    {report.headline && <p className="aw-data-headline">{report.headline}</p>}
    {report.metrics.length > 0 && <div className="aw-metrics">{report.metrics.map(({ label, value, delta: note }) => <div key={label}>
      <span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}
    </div>)}</div>}
    <Charts charts={report.charts || []} />
    {report.sections?.map((section) => <section className="aw-data-section" key={section.title}>
      <h4>{section.title}</h4><ul>{section.items.map((line) => <li key={line}>{line}</li>)}</ul>
    </section>)}
  </article>
  if (stage === 'work') {
    const works = analysisWorks(currentTitle, publishedVideos).filter((item) => item.title.toLowerCase().includes(query.trim().toLowerCase()))
    return <div className="aw-data-guide" aria-label="选择要分析的作品">
      <p>想分析哪部作品？选好后再确认分析整部专辑还是单个视频。</p>
      <input aria-label="搜索作品" type="search" placeholder="搜索作品名称" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="aw-data-options">{works.map((item) => <button type="button" key={item.id} title={item.title} disabled={busy} onClick={() => onChooseWork(item)}>
        <strong>{item.title}</strong><small>{item.kind === 'album' ? '专辑' : item.kind === 'published' ? '已发布视频' : '独立视频'}</small>
      </button>)}</div>
      {!works.length && <p>没有找到匹配的作品。</p>}
    </div>
  }
  if (stage === 'scope') return <div className="aw-data-guide" aria-label="选择分析范围">
    <p>已选《{title}》。要分析整部专辑，还是其中一个视频？</p>
    <div className="aw-data-options is-inline">
      <button type="button" disabled={busy} onClick={() => onChooseScope('album')}>分析整部专辑</button>
      <button type="button" disabled={busy || !analysisEpisodes(title).length} onClick={() => onChooseScope('video')}>分析单个视频</button>
    </div>
  </div>
  if (stage === 'episode') return <div className="aw-data-guide" aria-label="选择要分析的视频">
    <p>《{title}》的哪一集视频？</p>
    <div className="aw-data-options">{analysisEpisodes(title).map((item) => <button type="button" key={item.episode} title={item.title} disabled={busy} onClick={() => onChooseEpisode(item)}>
      <strong>第 {item.episode} 集 · {item.title || '正片'}</strong>
    </button>)}</div>
  </div>
  return null
}
