/**
 * 全局智能助手面板：所有页面共享，支持三种形态。
 * - 形态：sidebar（默认侧边）/ floating（浮窗，可拖动）/ fullscreen（全屏）
 * - 多会话：切场景自动切分对话；右上角可查看历史并切换；支持新建对话
 * - 头部 extras 插槽 / 中间消息列表 / 底部输入框
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAgent } from '../../provider/AgentProvider'
import { renderMarkdown } from '../markdown'
import { SUPPORT_ROUND_LIMIT, countSupportRounds, shouldEarlyHandoff } from '../../serviceSupport'
import './GlobalAgentPanel.css'

// 侧边模式尺寸限制
const SIZE_MIN = { width: 320, height: 420 }
const SIZE_DEFAULT = { width: 372, height: null /* 用 100vh-80 兜底 */ }
const SIZE_LS_KEY = 'ga.panel.size.v1'
const MAX_ATTACHMENTS = 5
const MAX_TEXT_CHARS = 12000
const TEXT_FILE_EXT = /\.(txt|md|markdown|csv|tsv|json|jsonl|yaml|yml|xml|html|css|js|jsx|ts|tsx|log)$/i
const TEXT_MIME_RE = /^(text\/|application\/json|application\/xml|application\/x-yaml)/

// 浮窗模式尺寸（固定，可拖动位置）
const FLOAT_SIZE = { width: 400, height: 580 }

function loadSize() {
  try {
    const raw = localStorage.getItem(SIZE_LS_KEY)
    if (!raw) return SIZE_DEFAULT
    const parsed = JSON.parse(raw)
    return {
      width: typeof parsed.width === 'number' ? parsed.width : SIZE_DEFAULT.width,
      height: typeof parsed.height === 'number' ? parsed.height : SIZE_DEFAULT.height,
    }
  } catch {
    return SIZE_DEFAULT
  }
}

function GlobalAgentPanel({ supportActions, onJumpToAgent, onOpenAgentConversation }) {
  const {
    activeScene,
    messages,
    sending,
    send,
    retryLast,
    resetConversation,
    triggerHandoff,
    handoffSession,
    endHandoff,
    resolveSupport,
    appendSupportAsk,
    open,
    setOpen,
    // 多会话
    activeConversationId,
    // 形态
    panelMode,
    floatingPos,
    setFloatingPos,
    shellLayout,
  } = useAgent()

  const [inputValue, setInputValue] = useState('')
  const [extrasOpen, setExtrasOpen] = useState(false)
  const [pendingAttachments, setPendingAttachments] = useState([])
  const [attachmentError, setAttachmentError] = useState('')
  const chatRef = useRef(null)
  const headerRef = useRef(null)
  const fileInputRef = useRef(null)

  // ===== 侧边模式：尺寸调节 =====
  const [size, setSize] = useState(loadSize)
  const dragSizeRef = useRef(null)

  useEffect(() => {
    try { localStorage.setItem(SIZE_LS_KEY, JSON.stringify(size)) } catch { /* ignore */ }
  }, [size])

  const onResizeStart = useCallback((mode) => (e) => {
    e.preventDefault()
    e.stopPropagation()
    const point = e.touches ? e.touches[0] : e
    const panel = e.currentTarget.closest('.global-agent-panel')
    const rect = panel?.getBoundingClientRect()
    dragSizeRef.current = {
      mode,
      startX: point.clientX,
      startY: point.clientY,
      startW: size.width || rect?.width || 372,
      startH: size.height || rect?.height || (window.innerHeight - 80),
    }
    document.body.classList.add('ga-resizing')
  }, [size])

  useEffect(() => {
    const onMove = (e) => {
      const ctx = dragSizeRef.current
      if (!ctx) return
      const point = e.touches ? e.touches[0] : e
      const dx = point.clientX - ctx.startX
      const dy = point.clientY - ctx.startY
      let next = { width: ctx.startW, height: ctx.startH }
      if (ctx.mode === 'left' || ctx.mode === 'corner') {
        next.width = Math.max(SIZE_MIN.width, Math.min(window.innerWidth - 32, ctx.startW - dx))
      }
      if (ctx.mode === 'bottom' || ctx.mode === 'corner') {
        next.height = Math.max(SIZE_MIN.height, Math.min(window.innerHeight - 80, ctx.startH + dy))
      }
      setSize(next)
    }
    const onEnd = () => {
      if (!dragSizeRef.current) return
      dragSizeRef.current = null
      document.body.classList.remove('ga-resizing')
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onEnd)
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onEnd)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
    }
  }, [])

  // ===== 浮窗模式：拖动位置 =====
  const dragMoveRef = useRef(null)
  const onFloatDragStart = useCallback((e) => {
    if (panelMode !== 'floating') return
    // 不在 button / 输入控件上才允许拖动
    const target = e.target
    if (target.closest('button, input, textarea, select, .ga-history-panel, .ga-mode-menu')) return
    e.preventDefault()
    const point = e.touches ? e.touches[0] : e
    dragMoveRef.current = {
      startX: point.clientX,
      startY: point.clientY,
      startPosX: floatingPos.x,
      startPosY: floatingPos.y,
    }
    document.body.classList.add('ga-floating-dragging')
  }, [panelMode, floatingPos])

  useEffect(() => {
    const onMove = (e) => {
      const ctx = dragMoveRef.current
      if (!ctx) return
      const point = e.touches ? e.touches[0] : e
      const dx = point.clientX - ctx.startX
      const dy = point.clientY - ctx.startY
      const margin = 8
      const maxX = window.innerWidth - FLOAT_SIZE.width - margin
      const maxY = window.innerHeight - 80 - margin
      const nextX = Math.max(margin, Math.min(maxX, ctx.startPosX + dx))
      const nextY = Math.max(margin, Math.min(maxY, ctx.startPosY + dy))
      setFloatingPos({ x: nextX, y: nextY })
    }
    const onEnd = () => {
      if (!dragMoveRef.current) return
      dragMoveRef.current = null
      document.body.classList.remove('ga-floating-dragging')
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onEnd)
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onEnd)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
    }
  }, [setFloatingPos])

  // ===== 计算面板内联样式 =====
  const panelStyle = useMemo(() => {
    if (panelMode === 'fullscreen') {
      const topOffset = Number(shellLayout?.topOffset || 0)
      const leftOffset = `var(--ga-full-left, var(--sidebar-width, ${Number(shellLayout?.leftOffset || 0)}px))`
      return {
        top: topOffset,
        left: leftOffset,
        right: 0,
        bottom: 0,
        width: `calc(100vw - ${leftOffset})`,
        height: `calc(100dvh - ${topOffset}px)`,
        borderRadius: 0,
      }
    }
    if (panelMode === 'floating') {
      const width = `min(${FLOAT_SIZE.width}px, 100vw - 16px)`
      const height = `min(${FLOAT_SIZE.height}px, 100dvh - 64px)`
      return {
        top: `clamp(56px, ${floatingPos.y}px, 100dvh - ${height} - 8px)`,
        left: `clamp(8px, ${floatingPos.x}px, 100vw - ${width} - 8px)`,
        right: 'auto', width, height,
      }
    }
    // sidebar
    return { width: size.width || undefined, height: size.height || undefined }
  }, [panelMode, floatingPos, size, shellLayout])

  // ===== 智能滚动到底：仅当用户已贴近底部时自动跟进；否则保留用户当前阅读位置 =====
  // 解决：streaming 时用户向上滚查阅会被瞬间拉回底部
  const wasNearBottomRef = useRef(true)
  // 在 messages 变更前先记录"用户当前是否贴近底部"
  useEffect(() => {
    const el = chatRef.current
    if (!el) return
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight
      wasNearBottomRef.current = distance < 60  // 距底 60px 内视为"贴底"
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const el = chatRef.current
    if (!el) return
    if (wasNearBottomRef.current) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages])

  // 切换到不同的会话：强制滚到底（新会话视角）
  useEffect(() => {
    const el = chatRef.current
    if (!el) return
    wasNearBottomRef.current = true
    el.scrollTop = el.scrollHeight
  }, [activeConversationId])

  const handleSubmit = (event) => {
    event.preventDefault()
    if ((!inputValue.trim() && pendingAttachments.length === 0) || sending || handoffSession) return
    const attachments = pendingAttachments
    const text = inputValue.trim() || `请扫描我上传的 ${attachments.length} 个材料，并指出关键信息、风险点和下一步处理建议。`
    const attachmentContext = buildAttachmentContext(attachments)
    setInputValue('')
    setPendingAttachments([])
    setAttachmentError('')
    // 主动要求转人工或涉及敏感争议：不受 3 轮限制
    if (shouldEarlyHandoff(text)) {
      triggerHandoff()
      return
    }
    send(text, { attachments: attachmentContext }, {
      attachments: attachmentContext.map(({ contentText, ...item }) => item),
    })
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const pageActions = activeScene?.pageActions || []
  const handoff = activeScene?.handoff
  const extras = activeScene?.getExtras?.()
  const lastMessage = messages[messages.length - 1]
  const showRetry = !sending && lastMessage?.role === 'assistant' && lastMessage?.error
  const canSend = !sending && !handoffSession && (inputValue.trim() || pendingAttachments.length > 0)
  // 客服流程：只统计「用户有效提问 → AI 有效回复」的配对，欢迎语 / 寒暄 / 重复追问不计轮
  const supportRounds = countSupportRounds(messages)
  const showHumanSupport = supportRounds >= SUPPORT_ROUND_LIMIT && !handoffSession

  // 3 轮后自动给询问卡（同一客服会话只插入一次）
  useEffect(() => {
    if (!showHumanSupport) return
    const boundary = messages.findLastIndex((m) => m.role === 'card' && m.card?.kind === 'support')
    const asked = messages.slice(boundary + 1).some((m) => m.role === 'card' && m.card?.kind === 'handoff-ask')
    if (!asked) appendSupportAsk?.()
  }, [showHumanSupport, messages, appendSupportAsk])

  const handlePickFiles = () => {
    fileInputRef.current?.click()
  }

  const handleFilesChange = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    setAttachmentError('')
    const room = MAX_ATTACHMENTS - pendingAttachments.length
    if (room <= 0) {
      setAttachmentError(`最多同时上传 ${MAX_ATTACHMENTS} 个材料`)
      return
    }
    const selected = files.slice(0, room)
    if (files.length > room) {
      setAttachmentError(`已保留前 ${room} 个材料，最多同时上传 ${MAX_ATTACHMENTS} 个`)
    }
    const parsed = await Promise.all(selected.map(readAttachmentFile))
    setPendingAttachments((prev) => [...prev, ...parsed])
  }

  const removeAttachment = (id) => {
    setPendingAttachments((prev) => prev.filter((item) => item.id !== id))
  }

  if (!open) return null

  const panelClass = `global-agent-panel ga-mode-${panelMode}`
  const isSidebar = panelMode === 'sidebar'

  return (
    <aside className={panelClass} style={panelStyle}>
      {/* 仅 sidebar 模式显示边缘拖拽手柄 */}
      {isSidebar && (
        <>
          <div className="ga-resizer ga-resizer-left" onMouseDown={onResizeStart('left')} onTouchStart={onResizeStart('left')} title="拖动调整宽度" />
          <div className="ga-resizer ga-resizer-bottom" onMouseDown={onResizeStart('bottom')} onTouchStart={onResizeStart('bottom')} title="拖动调整高度" />
          <div className="ga-resizer ga-resizer-corner" onMouseDown={onResizeStart('corner')} onTouchStart={onResizeStart('corner')} title="拖动调整大小" />
        </>
      )}

      <header
        className="ga-header"
        ref={headerRef}
        onMouseDown={panelMode === 'floating' ? onFloatDragStart : undefined}
        onTouchStart={panelMode === 'floating' ? onFloatDragStart : undefined}
      >
        <div className="ga-header-left">
          <div className="ga-avatar">
            <img src="/assets/creator-mascot.png" alt="" />
          </div>
          <div className="ga-titles">
            <h2>创作 Agent</h2>
            {activeScene?.displayName && (
              <span className="ga-scene-tag">{activeScene.displayName}</span>
            )}
          </div>
        </div>
        <div className="ga-header-actions">
          {onJumpToAgent && (
            <button type="button" className="ga-open-agent" title="打开 Agent 主页面" onClick={onJumpToAgent}>
              打开 Agent
            </button>
          )}
          <button
            type="button"
            className="ga-icon-btn ga-mini ga-history-trigger"
            title="历史对话"
            onClick={() => onOpenAgentConversation?.()}
          >
            <HistoryIcon />
          </button>

          <button
            type="button"
            className="ga-icon-btn ga-mini"
            title="收起助手"
            onClick={() => setOpen(false)}
          >
            ✕
          </button>
        </div>
      </header>

      {extras && (
        <div className="ga-toolstrip">
          <CollapsibleStrip
            icon="◷"
            title="创建进度"
            open={extrasOpen}
            onToggle={() => setExtrasOpen((v) => !v)}
          >
            {extras}
          </CollapsibleStrip>
        </div>
      )}

      <section className="ga-chat" ref={chatRef}>
        {messages.length === 0 ? (
          <EmptyHero scene={activeScene} />
        ) : (
          <>
            {messages.map((message) => (
              <Message key={message.id} message={message} />
            ))}
            {showRetry && (
              <div className="ga-retry-bar">
                <button type="button" onClick={retryLast}>↻ 重新尝试</button>
              </div>
            )}
          </>
        )}
      </section>

      {(handoffSession || pageActions.length > 0 || handoff || supportActions) && (
        <div className="ga-actions-bar">
          {handoffSession ? (
            <button type="button" className="ga-action intent-handoff" onClick={endHandoff}>返回 AI 助手</button>
          ) : (
          <>
          {pageActions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={`ga-action ${action.intent ? `intent-${action.intent}` : ''}`}
              disabled={sending}
              onClick={() => {
                if (action.onClick) {
                  action.onClick({ send, setOpen })
                  return
                }
                if (action.prompt) {
                  setOpen(true)
                  send(action.prompt)
                }
              }}
            >
              {action.label}
            </button>
          ))}
          {supportActions}
          {showHumanSupport && (
            <button
              type="button"
              className="ga-action intent-handoff"
              disabled={sending}
              onClick={() => triggerHandoff()}
            >
              转人工
            </button>
          )}
          </>
          )}
        </div>
      )}

      <form className="ga-input" onSubmit={handleSubmit}>
        {activeScene?.skill && (
          <div className="ga-scene-skill" aria-label="当前技能">
            <span className="ga-scene-skill-icon">✦</span>
            <strong>{activeScene.skill.title}</strong>
            <small title={activeScene.skill.desc}>{activeScene.skill.desc}</small>
          </div>
        )}
        {pendingAttachments.length > 0 && (
          <div className="ga-attachments">
            {pendingAttachments.map((item) => (
              <div className="ga-attachment-chip" key={item.id} title={item.name}>
                {item.previewUrl ? (
                  <img src={item.previewUrl} alt="" />
                ) : (
                  <span className="ga-attachment-icon"><AttachmentIcon /></span>
                )}
                <span className="ga-attachment-name">{item.name}</span>
                <em>{formatFileSize(item.size)}</em>
                <button type="button" onClick={() => removeAttachment(item.id)} aria-label={`移除 ${item.name}`}>×</button>
              </div>
            ))}
          </div>
        )}
        {attachmentError && <div className="ga-attachment-error">{attachmentError}</div>}
        <div className="ga-input-row">
          <input
            ref={fileInputRef}
            type="file"
            className="ga-file-input"
            multiple
            accept="image/*,.txt,.md,.csv,.tsv,.json,.jsonl,.yaml,.yml,.xml,.html,.log,.pdf,.doc,.docx,.xls,.xlsx"
            onChange={handleFilesChange}
          />
          <button
            type="button"
            className="ga-attach-btn"
            onClick={handlePickFiles}
            disabled={sending || Boolean(handoffSession) || pendingAttachments.length >= MAX_ATTACHMENTS}
            title="上传图片或文件给助手扫描"
          >
            <AttachmentIcon />
          </button>
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              handoffSession
                ? '人工客服处理中，点上方「返回 AI 助手」后可继续提问…'
                : pendingAttachments.length > 0
                  ? '输入扫描要求，或直接发送…'
                  : activeScene?.placeholder || '问问当前页面的状态、规则或下一步该做什么…'
            }
            rows={2}
            disabled={sending || Boolean(handoffSession)}
            onKeyDown={onKeyDown}
          />
          <button type="submit" disabled={!canSend}>
            {sending ? '回复中…' : '发送'}
          </button>
        </div>
      </form>
    </aside>
  )
}

export async function readAttachmentFile(file) {
  const isImage = file.type?.startsWith('image/')
  const isText = TEXT_MIME_RE.test(file.type || '') || TEXT_FILE_EXT.test(file.name || '')
  const id = `att-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
  let previewUrl = ''
  let contentText = ''
  let scanStatus = 'metadata_only'

  if (isImage && file.size <= 3 * 1024 * 1024) {
    previewUrl = await readAsDataUrl(file).catch(() => '')
  }
  if (isText) {
    const raw = await readAsText(file).catch(() => '')
    contentText = raw.slice(0, MAX_TEXT_CHARS)
    scanStatus = raw.length > MAX_TEXT_CHARS ? 'truncated' : raw ? 'text_extracted' : 'read_failed'
  } else if (isImage) {
    scanStatus = 'image_preview_only'
  }

  return {
    id,
    name: file.name,
    type: file.type || inferFileType(file.name),
    size: file.size,
    kind: isImage ? 'image' : isText ? 'text' : 'file',
    previewUrl,
    contentText,
    scanStatus,
  }
}

export function buildAttachmentContext(attachments) {
  return attachments.map((item) => ({
    id: item.id,
    name: item.name,
    type: item.type,
    size: item.size,
    kind: item.kind,
    scanStatus: item.scanStatus,
    contentText: item.contentText || '',
  }))
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file, 'utf-8')
  })
}

function inferFileType(name) {
  const ext = (name.match(/\.([^.]+)$/)?.[1] || '').toLowerCase()
  return ext ? `.${ext}` : 'unknown'
}

export function formatFileSize(size = 0) {
  if (size < 1024) return `${size}B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)}KB`
  return `${(size / 1024 / 1024).toFixed(1)}MB`
}

// ===== 模式菜单 =====
function ModeMenu({ current, onPick }) {
  const items = [
    { key: 'sidebar', label: '侧边栏', Icon: ModeSidebarIcon },
    { key: 'floating', label: '浮窗', Icon: ModeFloatingIcon },
  ]
  return (
    <div className="ga-mode-menu" role="menu">
      {items.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          role="menuitem"
          className={`ga-mode-item ${current === key ? 'is-active' : ''}`}
          onClick={() => onPick(key)}
        >
          <Icon />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

// ===== 空态欢迎背景：还没发起对话时居中展示助手介绍 =====
function EmptyHero({ scene }) {
  // 使用统一问候，保留各页面的场景说明。
  const text = (scene?.greeting || '').trim()
  let secondary = ''
  if (text) {
    // 优先按句号 / 感叹号切；否则整段都进 secondary
    const m = text.match(/^([^。！!.?？\n]{2,30}[。！!.?？\n])\s*([\s\S]*)$/)
    if (m) {
      secondary = m[2].trim()
    } else {
      secondary = text
    }
  }

  return (
    <div className="ga-empty-hero">
      <div className="ga-empty-avatar">
        <img src="/assets/creator-mascot.png" alt="" />
      </div>
      <div className="ga-empty-title">
        {greetingByHour()}，我是小火龙
      </div>
      {secondary && (
        <p className="ga-empty-desc">{secondary}</p>
      )}
    </div>
  )
}

function greetingByHour() {
  const h = new Date().getHours()
  if (h < 6) return '凌晨好'
  if (h < 11) return '早上好'
  if (h < 13) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}
function HistoryPanel({ conversations, activeId, onPick, onDelete, onNew }) {
  const sorted = useMemo(
    () => [...conversations].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
    [conversations]
  )
  return (
    <div className="ga-history-panel" role="menu">
      <div className="ga-history-header">
        <span>历史对话</span>
      </div>
      <div className="ga-history-list">
        {sorted.map((c) => {
          const userCount = c.messages.filter((m) => m.role === 'user').length
          const titleText = c.title || c.sceneDisplayName || '新对话'
          return (
            <div key={c.id} className={`ga-history-item ${c.id === activeId ? 'is-active' : ''}`}>
              <button type="button" className="ga-history-pick" onClick={() => onPick(c.id)}>
                <span className="ga-history-title" title={titleText}>{titleText}</span>
                <span className="ga-history-meta">
                  {c.sceneDisplayName && <em>{c.sceneDisplayName}</em>}
                  <span>{userCount} 轮</span>
                  <span>{formatTime(c.updatedAt)}</span>
                </span>
              </button>
              <button
                type="button"
                className="ga-history-del"
                title="删除"
                onClick={(e) => { e.stopPropagation(); onDelete(c.id) }}
              >
                ✕
              </button>
            </div>
          )
        })}
        {sorted.length === 0 && <div className="ga-history-empty">还没有历史对话</div>}
      </div>
    </div>
  )
}

const formatTime = (ts) => {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  if (sameDay) return `${hh}:${mm}`
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${m}-${day} ${hh}:${mm}`
}

// ===== 图标 =====
function ModeSidebarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1.5" y="2" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <line x1="9" y1="2" x2="9" y2="12" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
function ModeFloatingIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="3" y="3.5" width="9" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <rect x="1.5" y="6" width="6" height="6" rx="1.5" fill="white" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
function ModeFullscreenIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1.5" y="2" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
function HistoryIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.4" stroke="currentColor" strokeWidth="1.2" />
      <path d="M7 4v3l2 1.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}
function NewChatIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2 11.5l1-2.5 6-6 1.5 1.5-6 6-2.5 1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9.5 3l1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function ClearIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3 4.5h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M5.5 4.5V3.2c0-.5.4-.9.9-.9h1.2c.5 0 .9.4.9.9v1.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M4 4.5l.6 6.5c.04.45.42.8.87.8h2.86c.45 0 .83-.35.87-.8L9.8 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function AttachmentIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M4.2 7.4l3.7-3.7a2.1 2.1 0 113 3L6.6 11a3 3 0 01-4.2-4.2l4.5-4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.3 8.5l3.6-3.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

// ===== 消息 =====
function Message({ message }) {
  if (message.role === 'meta') {
    return <div className="ga-meta">— {message.text} —</div>
  }
  if (message.role === 'draft') {
    return <DraftCard message={message} />
  }
  if (message.role === 'card') {
    return <AgentCard message={message} />
  }
  if (message.role === 'assistant') {
    return <AssistantMessage message={message} />
  }
  return (
    <div className="ga-message ga-user">
      <div>{message.text}</div>
      {Array.isArray(message.attachments) && message.attachments.length > 0 && (
        <div className="ga-message-attachments">
          {message.attachments.map((item) => (
            <span key={item.id || item.name}>
              <AttachmentIcon />
              {item.name}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ===== 业务页注入的结构化卡片：可选列表 / 动作按钮 / 说明文本 =====
function AgentCard({ message }) {
  const { send, navigateApp, triggerHandoff, endHandoff, resolveSupport, applyDraftFields, runPreAuditLocal } = useAgent()
  const card = message.card || {}
  const items = Array.isArray(card.items) ? card.items : []
  const actions = Array.isArray(card.actions) ? card.actions : []

  const run = (item) => {
    if (item.handoff) return triggerHandoff()
    if (item.handoffBack) return endHandoff()
    if (item.supportResolved) return resolveSupport()
    if (item.preAudit) return runPreAuditLocal(item.scope || 'album', { context: item.context || {}, recheck: item.recheck })
    if (item.apply) return applyDraftFields(item.fields || [])
    if (item.navigate) return navigateApp(item.navigate)
    if (item.prompt) return send(item.prompt, undefined, { fallbackReply: item.fallbackReply || '' })
  }

  return (
    <div className={`ga-agent-card ga-agent-card-${card.kind || 'notice'}`}>
      {card.title && <div className="ga-agent-card-title">{card.title}</div>}
      {card.desc && <div className="ga-agent-card-desc">{card.desc}</div>}
      {card.body && <div className="ga-agent-card-body agent-md">{renderMarkdown(card.body)}</div>}
      {items.length > 0 && (
        <div className="ga-agent-card-items">
          {items.map((item, i) => (
            <button
              type="button"
              className="ga-agent-card-item"
              key={`${item.label}-${i}`}
              onClick={() => run(item)}
            >
              <span>{item.label}</span>
              {item.meta && <em>{item.meta}</em>}
              <i>›</i>
            </button>
          ))}
        </div>
      )}
      {actions.length > 0 && (
        <div className="ga-agent-card-actions">
          {actions.map((action, i) => (
            <button
              type="button"
              className={`ga-action ${action.intent ? `intent-${action.intent}` : ''}`}
              key={`${action.label}-${i}`}
              onClick={() => run(action)}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function CollapsibleStrip({ icon, title, badge, open, onToggle, children }) {
  return (
    <div className={`ga-strip ${open ? 'open' : ''}`}>
      <button type="button" className="ga-strip-head" onClick={onToggle}>
        <span className="ga-strip-icon">{icon}</span>
        <span className="ga-strip-title">{title}</span>
        {badge != null && <span className="ga-strip-badge">{badge}</span>}
        <span className="ga-strip-caret">{open ? '⌃' : '⌄'}</span>
      </button>
      {open && <div className="ga-strip-body">{children}</div>}
    </div>
  )
}

function AssistantMessage({ message }) {
  const text = message.text || ''
  const sections = parseDiagnosisSections(text)
  const hasDiagnosis = sections.length >= 2

  if (hasDiagnosis) {
    return (
      <div className="ga-diagnosis-card">
        {sections.map((sec, i) => (
          <div className={`ga-diag-section ga-diag-${sec.tone}`} key={i}>
            <div className="ga-diag-label">{sec.label}</div>
            <div className="ga-diag-body agent-md">{renderMarkdown(sec.body)}</div>
          </div>
        ))}
        {message.streaming && <span className="ga-cursor">▍</span>}
      </div>
    )
  }
  return (
    <div className="ga-message ga-assistant agent-md">
      {renderMarkdown(text)}
      {message.streaming && <span className="ga-cursor">▍</span>}
    </div>
  )
}

const SECTION_TONE_MAP = {
  当前状态: 'state', 现状: 'state', 分析结论: 'state',
  原因解释: 'reason', 原因: 'reason', 判断依据: 'reason',
  建议处理: 'action', 建议动作: 'action', 下一步: 'action', 接下来: 'action',
}

function parseDiagnosisSections(text) {
  const lines = text.split('\n')
  const result = []
  let current = null
  for (const raw of lines) {
    const line = raw.trimEnd()
    const m =
      line.match(/^#{2,3}\s*(.+?)\s*$/) ||
      line.match(/^\*\*(.+?)\*\*[:：]?\s*$/)
    if (m) {
      const label = m[1].replace(/[:：]$/, '').trim()
      const tone = SECTION_TONE_MAP[label]
      if (tone) {
        if (current) result.push(current)
        current = { label, tone, body: '' }
        continue
      }
    }
    if (current) {
      current.body += (current.body ? '\n' : '') + raw
    }
  }
  if (current) result.push(current)
  return result.map((s) => ({ ...s, body: s.body.trim() })).filter((s) => s.body)
}

function DraftCard({ message }) {
  const { markDraftApplied, removeMessage, send } = useAgent()
  const draft = message.draft
  const fields = draft.fields || []
  const clarification = draft.clarification
  const onlyClarification = draft.onlyClarification

  const handleApply = () => {
    draft.onApply?.(fields)
    markDraftApplied(message.id)
  }
  const handleDismiss = () => {
    draft.onDismiss?.()
    removeMessage(message.id)
  }
  const handleClarifyClick = (text) => {
    if (!text) return
    send(text)
  }

  if (onlyClarification && clarification) {
    return (
      <div className="ga-draft ga-clarify">
        <div className="ga-clarify-q">
          <span className="ga-clarify-icon">?</span>
          <span>{clarification.question}</span>
        </div>
        {Array.isArray(clarification.suggestions) && clarification.suggestions.length > 0 && (
          <div className="ga-clarify-suggestions">
            {clarification.suggestions.map((s) => (
              <button key={s} type="button" className="ga-clarify-chip" onClick={() => handleClarifyClick(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        <div className="ga-draft-actions">
          <button onClick={handleDismiss} className="ga-draft-secondary">先不回答</button>
        </div>
      </div>
    )
  }

  return (
    <div className={`ga-draft ${draft.applied ? 'applied' : ''} ${draft._orphan ? 'is-orphan' : ''}`}>
      <div className="ga-draft-head">
      </div>
      <div className="ga-draft-list">
        {fields.map((f, i) => {
          const display = Array.isArray(f.value) ? f.value.join('、') : f.value
          return (
            <div className="ga-draft-row" key={f.key || `${f.label}-${i}`}>
              <span className="ga-draft-label">{f.label}</span>
              <strong className="ga-draft-value">{display}</strong>


            </div>
          )
        })}
      </div>
      {clarification && !draft.applied && !draft._orphan && (
        <div className="ga-clarify-inline">
          <div className="ga-clarify-q">
            <span className="ga-clarify-icon">?</span>
            <span>{clarification.question}</span>
          </div>
          {Array.isArray(clarification.suggestions) && clarification.suggestions.length > 0 && (
            <div className="ga-clarify-suggestions">
              {clarification.suggestions.map((s) => (
                <button key={s} type="button" className="ga-clarify-chip" onClick={() => handleClarifyClick(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!draft.applied && !draft._orphan && (
        <div className="ga-draft-actions">
          <button onClick={handleApply}>确认回填</button>
<button onClick={handleDismiss} className="ga-draft-secondary">重新识别</button>
        </div>
      )}
    </div>
  )
}

export default GlobalAgentPanel
