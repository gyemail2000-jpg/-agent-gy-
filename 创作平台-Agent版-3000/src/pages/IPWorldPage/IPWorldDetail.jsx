import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORY_LABEL, NAILONG_WORLD } from './worldData'
import { buildDocument } from './worldDocument'
import IPChatPanel from './IPChatPanel'
import './IPWorldDetail.css'

export default function IPWorldDetail({ world, extraTerms, joined, onToggleJoin, onBack, onAddTerm }) {
  const isDemoWorld = world.id === NAILONG_WORLD.id
  const doc = useMemo(() => buildDocument(world, extraTerms), [world, extraTerms])
  const [outlineQuery, setOutlineQuery] = useState('')
  const [activeId, setActiveId] = useState('intro')
  const [draft, setDraft] = useState('')
  const [termModal, setTermModal] = useState(false)
  const [termDraft, setTermDraft] = useState({ name: '', group: doc.sections[0]?.label || '角色' })
  const [notice, setNotice] = useState('')
  const chatInputRef = useRef(null)

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 2400)
    return () => window.clearTimeout(timer)
  }, [notice])

  const scrollTo = (id) => {
    document.getElementById(`ipd-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActiveId(id)
  }
  const insertReference = (text) => {
    setDraft((previous) => `${previous}${previous && !previous.endsWith(' ') ? ' ' : ''}${text} `)
    chatInputRef.current?.focus()
  }
  const submitTerm = (event) => {
    event.preventDefault()
    const name = termDraft.name.trim()
    if (!name) return
    onAddTerm(world.id, { name, group: termDraft.group })
    setTermModal(false)
    setTermDraft({ name: '', group: termDraft.group })
    setNotice(`已把「${name}」补进${termDraft.group}词条分组`)
  }

  const outline = doc.outline.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.label.includes(outlineQuery.trim())),
  })).filter((group) => group.items.length)

  const renderBody = (chapter) => {
    if (chapter.type === 'table') {
      return <div className="ipd-table">{chapter.rows.map((row) => (
        <div key={row.label}><span>{row.label}</span><strong>{row.value}</strong></div>
      ))}</div>
    }
    if (chapter.type === 'terms') {
      return <div className="ipd-terms">{chapter.groups.map((group, index) => (
        <div className="ipd-term-group" id={`ipd-terms-${index}`} key={group.label}>
          <strong>{group.label}</strong>
          <div>{group.items.map((item) => (
            <button type="button" key={item} title="引用到右侧对话" onClick={() => insertReference(`@${item}`)}>@{item}</button>
          ))}</div>
        </div>
      ))}</div>
    }
    if (chapter.type === 'list') {
      return <ul className="ipd-works">{chapter.items.map((item) => <li key={item}>{item}</li>)}</ul>
    }
    return chapter.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
  }

  return (
    <div className="ipd-page">
      <div className="ipd-topbar">
        <div className="ipd-topbar-left">
          <button type="button" className="ipd-back" onClick={onBack}>← IP 世界</button>
          <span className="ipd-crumb">/ {world.title}</span>
          <span className="ipd-tag">{CATEGORY_LABEL[world.category]}</span>
        </div>
        <div className="ipd-topbar-actions">
          <button type="button" onClick={() => insertReference(`[引用] @《${world.title}》`)}>引用操作</button>
          <button type="button" onClick={() => setTermModal(true)}>＋ 加入词条</button>
          <span className="ipd-progress">{isDemoWorld ? '创作资产' : '第 3 话'}</span>
          <button type="button" className={`ipd-join${joined ? ' is-joined' : ''}`} onClick={() => onToggleJoin(world.id)}>{joined ? '已加入' : '＋ 加入世界'}</button>
        </div>
      </div>

      <div className="ipd-columns">
        <aside className="ipd-outline" aria-label="世界观目录">
          <div className="ipd-outline-title"><strong>世界观目录</strong><span>角色结果</span></div>
          <label className="ipd-outline-search">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M16 16l4 4" strokeLinecap="round" /></svg>
            <input value={outlineQuery} onChange={(event) => setOutlineQuery(event.target.value)} placeholder="搜索目录" aria-label="搜索目录" />
          </label>
          <div className="ipd-outline-body">
            {outline.map((group) => (
              <div className="ipd-outline-group" key={group.group}>
                <span>{group.group}</span>
                {group.items.map((item) => (
                  <button type="button" key={item.id} className={activeId === item.id ? 'is-active' : ''} onClick={() => scrollTo(item.id)}>{item.label}</button>
                ))}
              </div>
            ))}
            {!outline.length && <p className="ipd-outline-empty">没有匹配的目录项</p>}
          </div>
          <div className="ipd-outline-foot">资料库 · {world.terms} 条词条</div>
        </aside>

        <main className="ipd-doc-scroll" aria-label={`${world.title} 设定档案`}>
          <div className="ipd-doc">
            <header className="ipd-doc-head">
              <img className="ipd-head-cover" src={world.cover} alt={`${world.title} 封面`} />
              <div className="ipd-head-info">
                <h1>{world.title}</h1>
                <div className="ipd-head-tags"><span>{CATEGORY_LABEL[world.category]}</span>{isDemoWorld ? <span>角色客串</span> : <><span>社区成员</span><span>引用进度</span></>}</div>
                <p className="ipd-head-meta">创建者：{world.author || '平台共建'} · 已沉淀 {world.terms} 条词条</p>
                <p className="ipd-head-desc">{world.desc}</p>
              </div>
            </header>

            {doc.chapters.map((chapter) => (
              <section className={`ipd-chapter${chapter.id === 'intro' ? ' ipd-chapter-intro' : ''}`} id={`ipd-${chapter.id}`} key={chapter.id}>
                <h2>{chapter.title}</h2>
                {chapter.id === 'intro' ? (
                  <div className="ipd-chapter-cols">
                    <div className="ipd-chapter-text">{renderBody(chapter)}</div>
                    <aside className="ipd-gallery">
                      <div className="ipd-gallery-img"><img src={doc.gallery.cover} alt="基础信息资料卡" /><span>{doc.gallery.index}</span></div>
                      <strong>{doc.gallery.caption}</strong>
                      {doc.gallery.rows.map((row) => <div key={row.label}><span>{row.label}</span><em>{row.value}</em></div>)}
                    </aside>
                  </div>
                ) : renderBody(chapter)}
              </section>
            ))}
          </div>
        </main>

        <IPChatPanel world={world} doc={doc} draft={draft} setDraft={setDraft} inputRef={chatInputRef} />
      </div>

      {termModal && (
        <div className="ipd-mask" onMouseDown={(event) => { if (event.target === event.currentTarget) setTermModal(false) }}>
          <form className="ipd-term-modal" onSubmit={submitTerm} role="dialog" aria-modal="true" aria-label="加入词条">
            <h3>＋ 加入词条</h3>
            <p>补充一条设定，会同步出现在词条目录与 IP 对话的资料库里。</p>
            <label>词条名称<span className="required">*</span>
              <input value={termDraft.name} onChange={(event) => setTermDraft({ ...termDraft, name: event.target.value })} placeholder="例如：无灯渡口的潮时" maxLength={24} autoFocus />
            </label>
            <label>所属分组
              <select value={termDraft.group} onChange={(event) => setTermDraft({ ...termDraft, group: event.target.value })}>
                {doc.sections.map((section) => <option key={section.label} value={section.label}>{section.label}</option>)}
              </select>
            </label>
            <div className="ipd-term-foot">
              <button type="button" onClick={() => setTermModal(false)}>取消</button>
              <button type="submit" disabled={!termDraft.name.trim()}>加入词条</button>
            </div>
          </form>
        </div>
      )}
      {notice && <div className="ipd-notice" role="status">{notice}</div>}
    </div>
  )
}
