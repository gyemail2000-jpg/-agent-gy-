/** 新版本：先留一块干净画布，后续在这里共建。 */
import React from 'react'
import './NewVersionPage.css'

export default function NewVersionPage({ onBack }) {
  return (
    <div className="nv-page">
      <div className="nv-bar">
        <button type="button" onClick={onBack}>← 返回首页</button>
        <span className="nv-bar-tag">新版本 · 共建中</span>
      </div>
      <div className="nv-canvas" aria-label="新版本画布">
        <span className="nv-placeholder">这里留给我们一起共建新版本</span>
      </div>
    </div>
  )
}
