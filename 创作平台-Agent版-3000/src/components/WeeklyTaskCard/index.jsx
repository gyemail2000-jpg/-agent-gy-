import React, { useState } from 'react'
import './WeeklyTaskCard.css'

const initialTasks = [
  { id: 1, title: '本周有1条成功上传且审核通过的视频', progress: '1/1', points: 10, status: 'claimable', icon: 'send' },
  { id: 2, title: '本周成功上传2条审核通过的视频且参与催更互动', progress: '0/2', points: 20, status: 'todo', icon: 'list' },
  { id: 3, title: '本周有1条成功上传且审核通过的专辑视频', progress: '0/1', points: 20, status: 'todo', icon: 'album' },
]

function WeeklyTaskCard({ onOpenTaskCenter }) {
  const [tasks, setTasks] = useState(initialTasks)
  const [points, setPoints] = useState(1280)

  const claimTask = (id) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id === id && task.status === 'claimable') {
          setPoints((p) => p + task.points)
          return { ...task, status: 'claimed' }
        }
        return task
      })
    )
  }

  return (
    <div className="wtc-card">
      <div className="wtc-header">
        <h3>每周限时任务</h3>
        <button type="button" className="wtc-more" onClick={onOpenTaskCenter}>更多 ›</button>
      </div>

      <div className="wtc-summary">
        <div className="wtc-summary-left">
          <div className="wtc-points-line">
            已有 <strong>{points.toLocaleString()}</strong>
            <BoltIcon />
          </div>
          <div className="wtc-points-sub">可用于 workrally 算力抵扣</div>
        </div>
        <div className="wtc-summary-right">
          <div className="wtc-total">8,000</div>
          <div className="wtc-total-sub">累计获得 workrally 积分</div>
        </div>
      </div>

      <div className="wtc-task-list">
        {tasks.map((task) => (
          <div className="wtc-task" key={task.id}>
            <div className="wtc-task-icon">
              <TaskIcon type={task.icon} />
            </div>
            <div className="wtc-task-info">
              <div className="wtc-task-title">
                {task.title}
                <span className="wtc-task-progress">（{task.progress}）</span>
              </div>
              <div className="wtc-task-points">
                <BoltIcon />+{task.points}
              </div>
            </div>
            {task.status === 'claimable' && (
              <button type="button" className="wtc-btn wtc-btn-claim" onClick={() => claimTask(task.id)}>领取</button>
            )}
            {task.status === 'todo' && (
              <button type="button" className="wtc-btn wtc-btn-todo" onClick={onOpenTaskCenter}>去完成</button>
            )}
            {task.status === 'claimed' && (
              <button type="button" className="wtc-btn wtc-btn-done" disabled>已领取</button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function BoltIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M9.5 1.5L3.5 9H7.5L6.5 14.5L12.5 7H8.5L9.5 1.5Z" fill="#FA8C16" stroke="#FA8C16" strokeWidth="0.5" strokeLinejoin="round" />
    </svg>
  )
}

function TaskIcon({ type }) {
  if (type === 'list') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5 5H11M5 8H11M5 11H9" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    )
  }
  if (type === 'album') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" stroke="#fff" strokeWidth="1.4" />
        <path d="M7 6L10 8L7 10V6Z" fill="#fff" />
      </svg>
    )
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8L13 3L10 13L7.5 9.5L3 8Z" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}

export default WeeklyTaskCard
