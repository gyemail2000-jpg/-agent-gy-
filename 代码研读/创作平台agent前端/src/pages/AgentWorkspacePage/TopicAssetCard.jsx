import React from 'react'
import { NAILONG_WORLD } from '../IPWorldPage/worldData'

export default function TopicAssetCard({ status, role, busy, onAuthorize, onGenerate, onSkip }) {
  const approved = status === 'approved'
  return (
    <article className="aw-card aw-topic-asset" aria-label="匹配创作资产">
      <div className="aw-topic-asset-head">
        <img className="aw-topic-asset-icon" src={NAILONG_WORLD.avatar} width="40" height="40" alt="" />
        <div><span className="aw-topic-match-step">匹配创作资产</span><h3>{NAILONG_WORLD.title} <small>· 角色客串</small></h3></div>
        <span className="aw-badge" role="status">{approved ? '已签署' : '未签署'}</span>
      </div>
      <p>{role}</p>
      {!approved && <p className="aw-topic-asset-note">来自 IP 世界 · 可在对话内签署授权协议。</p>}
      <div className="aw-topic-asset-actions">
        {approved ? <button type="button" className="aw-topic-work-action is-primary" disabled={busy} onClick={onGenerate}>生成联动剧本</button>
          : <button type="button" className="aw-topic-work-action is-primary" disabled={busy} onClick={onAuthorize} aria-haspopup="dialog">获取授权</button>}
        <button type="button" className="aw-topic-work-action" disabled={busy} onClick={onSkip}>不引入，生成剧本</button>
      </div>
    </article>
  )
}
