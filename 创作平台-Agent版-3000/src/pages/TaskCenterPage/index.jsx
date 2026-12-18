import React, { useMemo, useState } from 'react'
import './TaskCenterPage.css'

const initialTasks = [
  { id: 1, title: '本周有1条成功上传且审核通过的视频', progress: '1/1', points: 10, status: 'claimable', icon: 'video' },
  { id: 2, title: '本周成功上传2条审核通过的视频且参与催更互动', progress: '0/2', points: 20, status: 'todo', icon: 'list' },
  { id: 3, title: '本周有1条成功上传且审核通过的专辑视频', progress: '0/1', points: 20, status: 'todo', icon: 'album' },
  { id: 4, title: '本周有1条成功上传且审核通过的会员分账视频', progress: '0/1', points: 30, status: 'todo', icon: 'member' },
]

const initialRewards = [
  { id: 1, title: '上热门5元优惠券', from: '催更任务奖励', status: 'claim' },
  { id: 3, title: '腾讯视频VIP周卡', from: '算力补贴奖励', status: 'locked', condition: '完成2个催更任务', target: 2 },
  { id: 4, title: '腾讯视频VIP月卡', from: '算力补贴奖励', status: 'locked', condition: '完成3个催更任务', target: 3 },
  { id: 5, title: '上热门20元优惠券', from: '催更任务奖励', status: 'locked', condition: '完成4个催更任务', target: 4 },
  { id: 2, title: '上热门10元优惠券', from: '催更任务奖励', status: 'claimed' },
]

function TaskCenterPage() {
  const [tasks, setTasks] = useState(initialTasks)
  const [rewards, setRewards] = useState(initialRewards)
  const [points, setPoints] = useState(1280)
  const [toast, setToast] = useState(null)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  // 已领取任务数 → 未达成奖励的进度
  const claimedCount = useMemo(() => tasks.filter((t) => t.status === 'claimed').length, [tasks])

  const claimTask = (id) => {
    const task = tasks.find((t) => t.id === id)
    if (!task || task.status !== 'claimable') return

    const nextTasks = tasks.map((t) => (t.id === id ? { ...t, status: 'claimed' } : t))
    const nextClaimedCount = nextTasks.filter((t) => t.status === 'claimed').length

    setTasks(nextTasks)
    setPoints((p) => p + task.points)

    // 解锁达成条件的奖励
    const unlocked = rewards.filter((r) => r.status === 'locked' && nextClaimedCount >= r.target)
    if (unlocked.length > 0) {
      setRewards((prev) => prev.map((r) => (r.status === 'locked' && nextClaimedCount >= r.target ? { ...r, status: 'claim' } : r)))
      showToast(`「${unlocked[0].title}」已解锁，可领取`)
    }
  }

  const claimReward = (id) => {
    setRewards((prev) => prev.map((r) => (r.id === id && r.status === 'claim' ? { ...r, status: 'claimed' } : r)))
  }

  // 排序：可领取 → 未达成（按目标升序）→ 已领取
  const sortedRewards = useMemo(() => {
    const weight = { claim: 0, locked: 1, claimed: 2 }
    return [...rewards].sort((a, b) => weight[a.status] - weight[b.status] || (a.target || 0) - (b.target || 0))
  }, [rewards])

  return (
    <div className="task-page">
      {toast && <div className="tc-toast">{toast}</div>}

      {/* 算力补贴 */}
      <section className="task-card">
        <div className="task-card-header">
          <h2>算力补贴</h2>
        </div>
        <div className="tc-points-row">
          <div className="tc-points">
            <div className="tc-points-label">已获得 workrally 积分</div>
            <div className="tc-points-value">
              <BoltIcon />
              {points.toLocaleString()}
            </div>
            <div className="tc-points-news">积分可用于 workrally AI 创作算力抵扣</div>
          </div>
          <div className="tc-points-actions">
            <button type="button" className="tc-link-btn">规则</button>
            <button type="button" className="tc-link-btn">查看明细</button>
          </div>
        </div>
      </section>

      {/* 催更任务 */}
      <section className="task-card" id="urge-task-section">
        <div className="task-card-header">
          <h2>催更任务</h2>
          <span className="task-card-sub">每周一 0:00 更新</span>
        </div>
        <div className="tc-task-grid">
          {tasks.map((task) => (
            <div className="tc-task-item" key={task.id}>
              <div className={`tc-task-icon tc-task-icon-${task.icon}`}>
                <TaskIcon type={task.icon} />
              </div>
              <div className="tc-task-info">
                <div className="tc-task-title">{task.title}（{task.progress}）</div>
                <div className="tc-task-points">
                  <BoltIcon />+{task.points} workrally积分
                </div>
              </div>
              {task.status === 'claimable' && (
                <button type="button" className="tc-task-btn tc-task-btn-primary" onClick={() => claimTask(task.id)}>领取</button>
              )}
              {task.status === 'todo' && (
                <button type="button" className="tc-task-btn tc-task-btn-ghost">去完成</button>
              )}
              {task.status === 'claimed' && (
                <button type="button" className="tc-task-btn tc-task-btn-disabled" disabled>已领取</button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 奖励专区 */}
      <section className="task-card">
        <div className="task-card-header">
          <h2>奖励专区</h2>
          <span className="task-card-sub">展示你获得的奖励</span>
        </div>
        <div className="tc-reward-grid">
          {sortedRewards.map((reward) => (
            <div className={`tc-reward-item ${reward.status === 'locked' ? 'locked' : ''}`} key={reward.id}>
              <div className="tc-reward-icon">
                <GiftIcon />
              </div>
              <div className="tc-reward-info">
                <div className="tc-reward-title">{reward.title}</div>
                {reward.from !== '算力补贴奖励' && <div className="tc-reward-from">{reward.from}</div>}
                {reward.status === 'locked' && (
                  <div className="tc-reward-progress">
                    <div className="tc-progress-bar">
                      <div className="tc-progress-fill" style={{ width: `${Math.min(100, (claimedCount / reward.target) * 100)}%` }}></div>
                    </div>
                    <div className="tc-progress-text">
                      已完成 {Math.min(claimedCount, reward.target)}/{reward.target}，还差 {Math.max(0, reward.target - claimedCount)} 个任务可领取
                    </div>
                  </div>
                )}
              </div>
              {reward.status === 'claim' && (
                <button type="button" className="tc-task-btn tc-task-btn-primary" onClick={() => claimReward(reward.id)}>领取</button>
              )}
              {reward.status === 'locked' && (
                <button type="button" className="tc-task-btn tc-task-btn-disabled" disabled>待解锁</button>
              )}
              {reward.status === 'claimed' && (
                <button type="button" className="tc-task-btn tc-task-btn-disabled" disabled>已领取</button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function BoltIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M9.5 1.5L3.5 9H7.5L6.5 14.5L12.5 7H8.5L9.5 1.5Z" fill="#FA8C16" stroke="#FA8C16" strokeWidth="0.5" strokeLinejoin="round" />
    </svg>
  )
}

function GiftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="2.5" y="6" width="13" height="3.5" rx="1" fill="#10C0D2" />
      <path d="M3.5 9.5V15H14.5V9.5" stroke="#10C0D2" strokeWidth="1.3" />
      <path d="M9 6V15" stroke="#10C0D2" strokeWidth="1.3" />
      <path d="M9 6C7 6 5.5 5 5.5 3.8C5.5 2.6 6.8 2 7.6 2.6C8.6 3.4 9 6 9 6ZM9 6C11 6 12.5 5 12.5 3.8C12.5 2.6 11.2 2 10.4 2.6C9.4 3.4 9 6 9 6Z" stroke="#10C0D2" strokeWidth="1.3" />
    </svg>
  )
}

function TaskIcon({ type }) {
  if (type === 'list') {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="12" height="12" rx="2" fill="#fff" opacity="0.9" />
        <path d="M6 7H12M6 10H10" stroke="#1890FF" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    )
  }
  if (type === 'album') {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="12" height="12" rx="2" fill="#fff" opacity="0.9" />
        <path d="M7 6.5L11.5 9L7 11.5V6.5Z" fill="#1890FF" />
      </svg>
    )
  }
  if (type === 'member') {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <circle cx="9" cy="9" r="6.5" fill="#fff" opacity="0.9" />
        <path d="M6.5 9.8L8.2 11.5L11.5 7" stroke="#1890FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="6.5" fill="#fff" opacity="0.9" />
      <path d="M7 6.5L11.5 9L7 11.5V6.5Z" fill="#1890FF" />
    </svg>
  )
}

export default TaskCenterPage
