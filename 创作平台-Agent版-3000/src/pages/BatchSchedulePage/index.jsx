import React, { useState } from 'react'
import './BatchSchedulePage.css'

const DEFAULT_ROWS = [
  {
    id: 1,
    order: 1,
    title: '第1集 断粮夜的交易',
    cover: '/assets/drama-covers/hunshu.png',
    status: '已上架',
    schedule: '已上架',
  },
]

function BatchSchedulePage({ onBack }) {
  const [rows, setRows] = useState(() => DEFAULT_ROWS.map((r) => ({ ...r })))

  const [selected, setSelected] = useState(() => rows.map((r) => r.id))
  const [scheduleTime, setScheduleTime] = useState('2026-11-04T15:08')
  const [onlyUnpublished, setOnlyUnpublished] = useState(false)
  const [toast, setToast] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const visibleRows = onlyUnpublished ? [] : rows
  const allChecked = visibleRows.length > 0 && visibleRows.every((r) => selected.includes(r.id))

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const toggleAll = () => {
    setSelected(allChecked ? [] : visibleRows.map((r) => r.id))
  }

  const toggleRow = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleApply = () => {
    if (selected.length === 0) {
      showToast('请先选择需要设置定时发布的视频')
      return
    }
    if (!scheduleTime) {
      showToast('请先选择发布时间')
      return
    }
    setConfirmOpen(true)
  }

  const handleConfirm = () => {
    const displayTime = scheduleTime.replace('T', ' ')
    setRows((prev) =>
      prev.map((row) => (selected.includes(row.id) ? { ...row, schedule: displayTime } : row))
    )
    setConfirmOpen(false)
    showToast(`已为 ${selected.length} 个视频设置定时发布：${displayTime}`)
  }

  return (
    <div className="bs-page">
      {toast && <div className="bs-toast">{toast}</div>}

      <div className="bs-breadcrumb">
        <button type="button" onClick={onBack}>
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          返回
        </button>
        <span>/</span>
        <button type="button" className="bs-crumb-link" onClick={onBack}>专辑详情</button>
        <span>/</span>
        <strong>批量修改定时发布</strong>
      </div>

      <section className="bs-panel">
        <h1 className="bs-title">批量修改定时发布</h1>
        <p className="bs-notice">
          <InfoIcon />
          定时时间将外显为「专辑预计上线时间」
        </p>
        <div className="bs-desc">
          <p>点击「应用所有视频」，将一键修改所有已选视频的定时发布时间。可设置时间范围</p>
          <p>未设置定时且审核中：可选「此刻起」20分钟后至90天内的时间。</p>
          <p>已设置定时且已通过审核：将设定时间前调整，可选「此刻起」2小时后至90天内的时间；将设定时间后调整，可选已设定时间后至90天内的时间。</p>
        </div>

        <div className="bs-toolbar">
          <label className="bs-check">
            <input type="checkbox" checked={allChecked} onChange={toggleAll} />
            全选
          </label>

          <div className="bs-time-group">
            <span>设置时间（北京时间）：</span>
            <input
              type="datetime-local"
              value={scheduleTime}
              onChange={(event) => setScheduleTime(event.target.value)}
              aria-label="设置时间（北京时间）"
            />
          </div>

          <button type="button" className="bs-apply-btn" onClick={handleApply}>应用所有视频</button>

          <label className="bs-check bs-only">
            <input
              type="checkbox"
              checked={onlyUnpublished}
              onChange={(event) => setOnlyUnpublished(event.target.checked)}
            />
            仅显示未上架
          </label>
        </div>

        <div className="bs-table">
          <div className="bs-table-head">
            <span className="bs-col-check" />
            <span>播放顺序</span>
            <span>视频</span>
            <span>上架状态</span>
            <span>当前定时时间</span>
          </div>

          {visibleRows.map((row) => (
            <div className="bs-row" key={row.id}>
              <label className="bs-col-check">
                <input
                  type="checkbox"
                  checked={selected.includes(row.id)}
                  onChange={() => toggleRow(row.id)}
                  aria-label={`选择第${row.order}集`}
                />
              </label>
              <span className="bs-order">{row.order}</span>
              <div className="bs-video">
                <img src={row.cover} alt="" />
                <span>{row.title}</span>
              </div>
              <span className="bs-status">{row.status}</span>
              <span className="bs-schedule">{row.schedule}</span>
            </div>
          ))}

          {visibleRows.length === 0 && (
            <div className="bs-empty">暂无未上架视频</div>
          )}
        </div>
      </section>

      {confirmOpen && (
        <div className="bs-modal">
          <div className="bs-modal-card" role="dialog" aria-modal="true">
            <div className="bs-modal-text">
              您设置的正片定时时间已外显，频繁改动会影响预约效果，是否需要修改
            </div>
            <div className="bs-modal-actions">
              <button type="button" className="bs-modal-btn" onClick={() => setConfirmOpen(false)}>否</button>
              <button type="button" className="bs-modal-btn primary" onClick={handleConfirm}>是</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function InfoIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.6" stroke="currentColor" strokeWidth="1.1" />
      <path d="M7 6.2v3.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="7" cy="4.3" r="0.7" fill="currentColor" />
    </svg>
  )
}

export default BatchSchedulePage
