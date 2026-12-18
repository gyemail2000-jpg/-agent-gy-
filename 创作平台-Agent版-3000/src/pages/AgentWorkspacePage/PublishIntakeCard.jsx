import React from 'react'
import './PublishIntakeCard.css'

/** 文件解析结果字段卡：已识别字段 / 缺失或待确认项 / 来源 + 两个去向按钮。 */
export default function PublishIntakeCard({ message, busy, onCreateDraft, onNavigate, onPreAudit }) {
  const parsed = message.intake || { fields: [], missing: [], source: '粘贴文字' }
  const fields = parsed.fields || []
  const missing = parsed.missing || []

  return (
    <article className="aw-card aw-intake-card" aria-label="专辑资料解析结果">
      <div className="aw-card-head"><h3>专辑资料已解析</h3><span className="aw-badge">作品文件解析</span></div>
      <div className="aw-intake-section">
        <h4>已识别字段 <span>{fields.length}</span></h4>
        {fields.length
          ? <div className="aw-intake-fields">{fields.map((item) => (
              <div className="aw-intake-field" key={item.key}><span>{item.label}</span><strong title={item.display}>{item.display}</strong></div>
            ))}</div>
          : <p className="aw-card-note">暂未识别到可直接回填的字段，可补充更完整的作品文件或文字。</p>}
      </div>
      <div className="aw-intake-section">
        <h4>缺失或待确认项 <span>{missing.length}</span></h4>
        {missing.length
          ? <div className="aw-intake-missing">{missing.map((item) => <span key={item.key}>{item.label}</span>)}</div>
          : <p className="aw-card-note">主要字段已齐，可直接创建或回填。</p>}
      </div>
      <div className="aw-intake-section">
        <h4>来源</h4>
        <p className="aw-card-note">{parsed.source}</p>
      </div>
      <div className="aw-intake-actions">
        <button type="button" className="aw-action" disabled={busy} onClick={onCreateDraft}>在对话中创建专辑 →</button>
        <button type="button" className="aw-intake-secondary" disabled={busy} onClick={onNavigate}>去专辑管理页面 →</button>
        <button type="button" className="aw-preaudit-link" disabled={busy} onClick={onPreAudit}>AI预审 →</button>
      </div>
    </article>
  )
}
