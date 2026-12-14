import React from 'react'
import './UrgePlanBanner.css'

function UrgePlanBanner() {
  return (
    <div className="upb-banner">
      {/* 装饰层 */}
      <div className="upb-glow upb-glow-1"></div>
      <div className="upb-glow upb-glow-2"></div>
      <div className="upb-coin upb-coin-1">¥</div>
      <div className="upb-coin upb-coin-2">¥</div>
      <div className="upb-coin upb-coin-3">¥</div>
      <span className="upb-spark upb-spark-1">✦</span>
      <span className="upb-spark upb-spark-2">✦</span>
      <span className="upb-spark upb-spark-3">✧</span>

      {/* 内容层 */}
      <div className="upb-content">
        <span className="upb-pill">超级创作者扶持计划 · 正式启动</span>
        <div className="upb-title">初创元年，做火龙的第一批头部创作者</div>
        <div className="upb-sub">专属曝光 + 算力补贴 + 催更加成，键盘冒烟就有钱</div>
      </div>
      <button type="button" className="upb-cta">立即参与</button>
    </div>
  )
}

export default UrgePlanBanner
