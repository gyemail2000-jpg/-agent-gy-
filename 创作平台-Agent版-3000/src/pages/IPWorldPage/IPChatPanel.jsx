import React, { useEffect, useRef, useState } from 'react'
import { renderMarkdown } from '../../features/creator-agent'
import { converseStream } from '../../features/creator-agent/api/agentClient'
import { QUICK_PROMPTS } from './worldDocument'
import './IPChatPanel.css'

export default function IPChatPanel({ world, doc, draft, setDraft, inputRef }) {
  const [messages, setMessages] = useState([])
  const [busy, setBusy] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const sessionRef = useRef(null)
  const scrollRef = useRef(null)
  const answerRef = useRef('')

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  const updateLast = (fields) => setMessages((previous) => previous.map((item, index) => index === previous.length - 1 ? { ...item, ...fields } : item))

  const send = async (raw) => {
    const text = String(raw || '').trim()
    if (!text || busy) return
    setDraft('')
    setLibraryOpen(false)
    setBusy(true)
    answerRef.current = ''
    let failure = ''
    setMessages((previous) => [...previous, { role: 'user', text }, { role: 'assistant', text: '', streaming: true }])
    try {
      await converseStream({
        sessionId: sessionRef.current,
        profile: 'home',
        sceneKey: `ipWorld:${world.id}`,
        userInput: text,
        brandName: '创作平台智能助手',
        pageContext: {
          source: 'IP 世界详情',
          ipWorld: {
            title: world.title,
            category: world.category,
            terms: world.terms,
            description: world.desc,
            profile: doc.profile,
            chapters: doc.chapters.map(({ title, type, paragraphs }) => ({ title, type, paragraphs })),
            sections: doc.sections,
          },
        },
        onEvent: (name, data) => {
          if (name === 'meta' && data?.session_id) sessionRef.current = data.session_id
          if (name === 'text_delta') {
            answerRef.current += data?.content || ''
            updateLast({ text: answerRef.current })
          }
          if (name === 'error' || (name === 'done' && (data?.error || data?.fallback))) {
            failure ||= data?.message || '暂时无法完成这次共创，请稍后重试。'
          }
        },
      })
    } catch {
      failure ||= '创作助手连接中断，请重新发送。'
    }
    const answer = answerRef.current.trim()
    if (!answer && !failure) failure = '没有收到回复，请重新发送。'
    if (failure) setDraft(text)
    updateLast({ text: answer, error: failure, streaming: false })
    setBusy(false)
  }

  const insertTerm = (name) => {
    setDraft((previous) => `${previous}${previous && !previous.endsWith(' ') ? ' ' : ''}@${name} `)
    setLibraryOpen(false)
    inputRef.current?.focus()
  }

  return (
    <aside className="ipc-panel" aria-label={`${world.title} IP 对话`}>
      <div className="ipc-head">
        <img className="ipc-head-mark" src="/assets/creator-mascot.png" alt="小火龙" />
        <h3>和小火龙聊《{world.title}》</h3>
        <p>可以查设定、核对资料，也可以根据词条起草剧情。</p>
      </div>

      <div className="ipc-quick">
        {QUICK_PROMPTS.map((item) => (
          <button type="button" key={item.label} title={item.prompt} disabled={busy} onClick={() => send(item.prompt)}>
            <span><strong>{item.label}</strong><small>{item.prompt}</small></span><i aria-hidden="true">↗</i>
          </button>
        ))}
      </div>

      <div className="ipc-messages" ref={scrollRef} aria-live="polite">
        {!messages.length && <p className="ipc-empty">试着问一个关于这个世界的问题</p>}
        {messages.map((message, index) => (
          <div className={`ipc-msg ${message.role}${message.role === 'assistant' ? ' agent-md' : ''}`} key={index}>
            {message.role === 'assistant' ? renderMarkdown(message.text) : message.text}
            {message.error && <p role="alert">{message.error}</p>}
            {message.streaming && !message.text && <span className="ipc-typing">正在查阅这个世界…</span>}
          </div>
        ))}
      </div>

      <div className="ipc-input">
        {libraryOpen && (
          <div className="ipc-library">
            <div className="ipc-library-head"><strong>我的资料库 · 词条</strong><button type="button" aria-label="关闭资料库" onClick={() => setLibraryOpen(false)}>×</button></div>
            <div className="ipc-library-list">
              {doc.termNames.slice(0, 12).map((name) => <button type="button" key={name} onClick={() => insertTerm(name)}>@{name}</button>)}
            </div>
          </div>
        )}
        <textarea ref={inputRef} rows={2} value={draft} placeholder="请输入你的想法" disabled={busy}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(draft) } }} />
        <div className="ipc-input-foot">
          <button type="button" className="ipc-library-btn" aria-expanded={libraryOpen} onClick={() => setLibraryOpen((value) => !value)}>＋ 我的资料库</button>
          <button type="button" className="ipc-send" aria-label="发送" disabled={busy || !draft.trim()} onClick={() => send(draft)}>↑</button>
        </div>
      </div>
    </aside>
  )
}
