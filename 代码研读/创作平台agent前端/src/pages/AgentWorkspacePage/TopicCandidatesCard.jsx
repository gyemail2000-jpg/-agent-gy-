import React from 'react'
import './TopicCandidatesCard.css'

export default function TopicCandidatesCard({ match, topic, selected, busy, onPick, onRetry }) {
  const { summary, factors, candidates, fallback, reference, workSource } = match
  return (
    <article className="aw-card aw-topic-match" aria-label="热点共创候选作品">
      <div className="aw-topic-match-head">
        <div><span className="aw-topic-match-step">热点共创</span><h3>「{topic.title}」</h3></div>
        <span className="aw-badge">{fallback ? '暂未完成' : match.demo ? '预设示例' : '改编方向'}</span>
      </div>
      <p className="aw-topic-match-summary">{summary}</p>
      {factors.length > 0 && <ul className="aw-topic-factors" aria-label="选题因子">{[...new Set(factors)].map((factor) => <li key={factor}>{factor}</li>)}</ul>}
      {candidates.length > 0 ? <>
        <div className="aw-topic-match-divider"><span>候选作品</span></div>
        <ul className="aw-topic-works">
          {candidates.map((work) => (
            <li key={work.title} className={selected === work.title ? 'is-selected' : undefined}>
              <div className="aw-topic-work-copy">
                <div className="aw-topic-work-head"><h4>{work.title}</h4><small>{work.source}</small></div>
                <p className="aw-topic-work-angle">{work.angle}</p>
              </div>
              <button type="button" className="aw-topic-work-action" disabled={busy} onClick={() => onPick(work)} aria-label={`${selected === work.title ? '继续共创' : '选择'} ${work.title}`}>
                {selected === work.title ? '已选 · 继续共创' : '选这部'}
              </button>
            </li>
          ))}
        </ul>
        {(reference || workSource) && <div className="aw-topic-sources">{[reference, workSource].filter(Boolean).map(({ label, url }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">{label} ↗</a>
        ))}</div>}
      </> : !fallback && <p className="aw-card-note">暂无可选作品。可补充作品简介、分集提纲或字幕后再试。</p>}
      {fallback && (match.needsFiles
        ? <p className="aw-card-note">请重新选择热点并附上材料后发送。</p>
        : <button type="button" className="aw-topic-work-action aw-topic-retry" disabled={busy} onClick={onRetry}>重新匹配 <span aria-hidden="true">↻</span></button>)}
    </article>
  )
}
