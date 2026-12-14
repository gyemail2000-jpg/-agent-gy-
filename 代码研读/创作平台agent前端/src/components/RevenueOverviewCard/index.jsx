import React from 'react'
import './RevenueOverviewCard.css'

function RevenueOverviewCard({ onOpenRevenue, onOpenUrgeDetail }) {
  return (
    <div className="rev-card">
      <div className="rev-card-header">
        <h3>收益概览</h3>
        <button type="button" className="rev-more" onClick={onOpenRevenue}>更多 ›</button>
      </div>

      <div className="rev-urge-tip">
        <span>您最近一天收到催更数 <b>233</b>，超过了 <b>85.32%</b> 的创作者。催更越多，收益越多~</span>
        <button type="button" className="rev-urge-btn" onClick={onOpenUrgeDetail || onOpenRevenue}>查看催更详情</button>
      </div>

      <div className="rev-metrics">
        <div className="rev-metric">
          <span className="rev-metric-label">我的总收益</span>
          <strong className="rev-metric-value">¥164.00</strong>
        </div>
        <div className="rev-metric">
          <span className="rev-metric-label">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" style={{ marginRight: 3, verticalAlign: '-1px' }}>
              <path d="M7 1.5C4.5 1.5 2.5 3.5 2.5 6V9.5L1.5 11.5H12.5L11.5 9.5V6C11.5 3.5 9.5 1.5 7 1.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M5.5 11.5C5.5 12.3 6.2 13 7 13C7.8 13 8.5 12.3 8.5 11.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
            催更加成
          </span>
          <strong className="rev-metric-value rev-metric-bonus">¥24.00</strong>
        </div>
      </div>
    </div>
  )
}

export default RevenueOverviewCard
