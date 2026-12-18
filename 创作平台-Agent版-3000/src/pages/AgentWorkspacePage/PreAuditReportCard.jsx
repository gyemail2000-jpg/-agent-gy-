import React from 'react'
import './PreAuditCards.css'

const TONE_LABEL = { danger: '🔴 阻断', warning: '🟡 建议', safe: '🟢 提示' }

/** 预审核报告卡：总体结论 + 按维度分组的风险清单 + 整改 / 复查动作。 */
export default function PreAuditReportCard({ message, busy, onFix, onApply, onRecheck, onReplace }) {
  const report = message.report
  if (!report) return null
  return (
    <article className="aw-card aw-preaudit-report" aria-label="AI预审报告">
      <div className="aw-card-head">
        <h3>AI预审报告 · {report.scope === 'video' ? '视频' : '专辑'}</h3>
        <span className={`aw-preaudit-conclusion ${report.conclusion}`}>总体结论 · {report.conclusionLabel}</span>
      </div>
      <div className="aw-preaudit-meta">
        剩余 <strong>{report.remaining}</strong> 项待处理 · 阻断 {report.items.filter((item) => item.level === 'block').length} 项
        · 建议 {report.items.filter((item) => item.level === 'warn').length} 项
        {report.resolvedCount > 0 && ` · 本次复查已消除 ${report.resolvedCount} 项`}
        <span>{report.checkedAt}</span>
      </div>
      {report.target && <p className="aw-card-note">预审对象：{report.target}</p>}
      {report.groups.map((group) => (
        <section className="aw-preaudit-group" key={group.dimension}>
          <h4>{group.dimension}</h4>
          {group.items.map((item) => (
            <div className={`aw-preaudit-item ${item.tone}`} key={item.id}>
              <div className="aw-preaudit-item-head">
                <span className={`aw-preaudit-level ${item.tone}`}>{TONE_LABEL[item.tone]}</span>
                <strong>{item.field}</strong>
                <span className="aw-preaudit-source">来源：{item.source}</span>
              </div>
              <p className="aw-preaudit-fix">{item.fix}</p>
              <p className="aw-card-note">对应规则：{item.rule}</p>
              <div className="aw-preaudit-item-actions">
                {item.applyFields?.length > 0 && (
                  <button type="button" disabled={busy} onClick={() => onApply(item.applyFields)}>【一键修改】</button>
                )}
                {item.replace && report.scope === 'video' && (
                  <button type="button" disabled={busy} onClick={() => onReplace(item)}>替换视频 / 重新导出</button>
                )}
                <button type="button" disabled={busy} onClick={() => onFix(item)}>【去修改】</button>
              </div>
            </div>
          ))}
        </section>
      ))}
      <p className="aw-card-note">AI预审基于当前资料与平台规则提供建议，平台审核以实际提交结果为准；AI 不会代为提交。</p>
      <div className="aw-preaudit-actions">
        <button type="button" className="aw-action" disabled={busy} onClick={onRecheck}>【重新预审】</button>
      </div>
    </article>
  )
}
