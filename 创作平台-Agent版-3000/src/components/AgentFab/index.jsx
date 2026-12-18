import React, { useEffect, useRef, useState } from 'react'
import { useAgent } from '../../features/creator-agent'
import './AgentFab.css'

/**
 * 右下角常驻 AI 入口。
 * - 点击唤起全局智能助手浮层
 * - 隔一段时间弹一条气泡提示，告诉创作者这里能问什么
 * - Agent 工作台页面不渲染（那里本身就是 AI 主场）
 */
const HINTS = [
  '点我查看审核进度',
  '专辑被退回了？我帮你看原因',
  '不知道下一条拍什么，问我就行',
  '收益怎么算，我可以解释给你听',
  '发布材料齐不齐，我先帮你过一遍',
]

const FIRST_DELAY = 6000      // 首次弹出延迟
const SHOW_DURATION = 7000    // 气泡停留时长
const CYCLE = 26000           // 两次提示之间间隔

function AgentFab() {
  const { setOpen, open } = useAgent()
  const [hintVisible, setHintVisible] = useState(false)
  const [hintIndex, setHintIndex] = useState(-1)
  const [muted, setMuted] = useState(false)
  const timers = useRef([])

  useEffect(() => {
    if (muted || open) {
      setHintVisible(false)
      return undefined
    }
    const clearAll = () => {
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
    }
    const schedule = (delay) => {
      const id = window.setTimeout(() => {
        setHintIndex((i) => (i + 1) % HINTS.length)
        setHintVisible(true)
        const hideId = window.setTimeout(() => {
          setHintVisible(false)
          schedule(CYCLE)
        }, SHOW_DURATION)
        timers.current.push(hideId)
      }, delay)
      timers.current.push(id)
    }
    clearAll()
    schedule(FIRST_DELAY)
    return clearAll
  }, [muted, open])

  const handleOpen = () => {
    setHintVisible(false)
    setOpen(true)
  }

  const handleMute = (event) => {
    event.stopPropagation()
    setMuted(true)
    setHintVisible(false)
  }

  return (
    <div className={`agent-fab${hintVisible ? ' has-hint' : ''}`}>
      {hintVisible && (
        <div className="agent-fab-hint" role="status">
          <span className="agent-fab-hint-text">{HINTS[hintIndex]}</span>
          <button
            type="button"
            className="agent-fab-hint-close"
            onClick={handleMute}
            aria-label="不再提示"
            title="不再提示"
          >
            ×
          </button>
        </div>
      )}
      <button
        type="button"
        className="agent-fab-btn"
        onClick={handleOpen}
        aria-label="打开小火龙"
        title="小火龙"
      >
        <img src="/assets/creator-mascot.png" alt="" className="agent-fab-mascot" />
        <span className="agent-fab-label">小火龙</span>
      </button>
    </div>
  )
}

export default AgentFab
