import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useAgent } from '../../features/creator-agent'
import IPWorldDetail from './IPWorldDetail'
import { BENEFITS, CATEGORY_LABEL, COVER_CHOICES, INITIAL_JOINED, INITIAL_MY_WORLDS, TERM_SECTIONS, WORLDS, WORLD_CATEGORIES } from './worldData'
import './IPWorldPage.css'

const JOINED_KEY = 'creator.ip-world.joined.v1'
const MINE_KEY = 'creator.ip-world.my-worlds.v1'
const VIEW_KEY = 'creator.ip-world.view.v1'
const TERMS_KEY = 'creator.ip-world.terms.v1'

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* 本地存储不可用时保持页面可用 */ }
}

const GLYPHS = {
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21z M4 5.5V21 M8 7h7M8 11h5',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 16l4 4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M4 6h16M4 12h16M4 18h16',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M18 16l.7 2.3L21 19l-2.3.7L18 22l-.7-2.3L15 19l2.3-.7z',
  link: 'M10 13a4 4 0 0 0 5.7 0l2.3-2.3a4 4 0 0 0-5.7-5.7L11 6.3 M14 11a4 4 0 0 0-5.7 0L6 13.3a4 4 0 0 0 5.7 5.7L13 17.7',
  users: 'M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19 M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M20 19v-1.5a3.5 3.5 0 0 0-2.6-3.4 M16 4.2a3 3 0 0 1 0 5.6',
  close: 'M5 5l14 14M19 5L5 19',
}

function Glyph({ name, size = 16 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={GLYPHS[name]} /></svg>
}

function WorldCover({ world, className = '' }) {
  return <img className={`ipw-cover ${className}`} src={world.cover} alt={`${world.title} 封面`} loading="lazy" />
}

function Modal({ children, onClose, label, className = '' }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="ipw-mask" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className={`ipw-modal ${className}`} role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="ipw-modal-close" aria-label="关闭" onClick={onClose}><Glyph name="close" size={14} /></button>
        {children}
      </div>
    </div>
  )
}

export default function IPWorldPage() {
  const { open, setOpen } = useAgent()
  const wasOpen = useRef(false)
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [view, setView] = useState(() => load(VIEW_KEY, 'grid') === 'list' ? 'list' : 'grid')
  const [joined, setJoined] = useState(() => {
    const value = load(JOINED_KEY, INITIAL_JOINED)
    return Array.isArray(value) ? value : INITIAL_JOINED
  })
  const [mine, setMine] = useState(() => {
    const value = load(MINE_KEY, INITIAL_MY_WORLDS)
    return Array.isArray(value) ? value : INITIAL_MY_WORLDS
  })
  const [modal, setModal] = useState(null) // 'benefits' | 'create'
  const [activeWorldId, setActiveWorldId] = useState(null)
  const [extraTerms, setExtraTerms] = useState(() => {
    const value = load(TERMS_KEY, {})
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  })
  const [toast, setToast] = useState('')
  const [draft, setDraft] = useState({ title: '', category: 'fantasy', desc: '', cover: COVER_CHOICES[0] })
  const [formError, setFormError] = useState('')

  useEffect(() => { save(JOINED_KEY, joined) }, [joined])
  useEffect(() => { save(MINE_KEY, mine) }, [mine])
  useEffect(() => { save(VIEW_KEY, view) }, [view])
  useEffect(() => { save(TERMS_KEY, extraTerms) }, [extraTerms])
  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const toggleJoin = (id) => {
    setJoined((previous) => {
      const next = previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]
      setToast(previous.includes(id) ? '已移出我的 IP 世界' : '已加入我的 IP 世界')
      return next
    })
  }

  const worldList = useMemo(() => [...mine, ...WORLDS], [mine])
  const findWorld = (id) => worldList.find((item) => item.id === id)
  const mineWorlds = useMemo(() => {
    const seen = new Set()
    return [...mine, ...joined.map(findWorld).filter(Boolean)].filter((world) => {
      if (seen.has(world.id)) return false
      seen.add(world.id)
      return true
    })
  }, [mine, joined, worldList])
  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return WORLDS.filter((world) => {
      const inCategory = category === 'all' || (category === 'joined' ? joined.includes(world.id) : world.category === category)
      const inQuery = !keyword || `${world.title} ${world.desc} ${CATEGORY_LABEL[world.category]} ${(world.tags || []).join(' ')}`.toLowerCase().includes(keyword)
      return inCategory && inQuery
    })
  }, [category, query, joined])

  const createWorld = (event) => {
    event.preventDefault()
    if (!draft.title.trim()) { setFormError('请填写 IP 世界名称'); return }
    const world = {
      id: `custom-${Date.now()}`,
      title: draft.title.trim(),
      category: draft.category,
      terms: 0,
      cover: draft.cover,
      desc: draft.desc.trim() || '还没有简介，去词条里补充这个世界的设定。',
      tags: [CATEGORY_LABEL[draft.category]],
      author: '我创建的',
      sections: TERM_SECTIONS,
    }
    setMine((previous) => [world, ...previous])
    setJoined((previous) => previous.includes(world.id) ? previous : [...previous, world.id])
    setModal(null)
    setDraft({ title: '', category: 'fantasy', desc: '', cover: COVER_CHOICES[0] })
    setFormError('')
    setToast(`「${world.title}」已创建，可以开始补充词条了`)
  }

  const openWorld = (id) => {
    wasOpen.current = open
    setOpen(false)
    setActiveWorldId(id)
  }
  const closeWorld = () => {
    setActiveWorldId(null)
    if (wasOpen.current) setOpen(true)
  }
  const addTerm = (worldId, term) => setExtraTerms((previous) => ({
    ...previous,
    [worldId]: [...(previous[worldId] || []), term],
  }))

  const activeWorld = activeWorldId ? findWorld(activeWorldId) : null
  if (activeWorld) {
    return <IPWorldDetail world={activeWorld} extraTerms={extraTerms[activeWorld.id] || []}
      joined={joined.includes(activeWorld.id) || mine.some((item) => item.id === activeWorld.id)}
      onToggleJoin={toggleJoin} onAddTerm={addTerm} onBack={closeWorld} />
  }

  return (
    <div className="ipw-page">
      <div className="ipw-shell">
        <header className="ipw-hero">
          <div>
            <h1>IP 世界</h1>
            <p>把人物、关系和故事设定整理成世界书，创作时随时引用。</p>
          </div>
          <div className="ipw-hero-actions">
            <button type="button" className="ipw-hero-btn" onClick={() => setModal('benefits')}><Glyph name="spark" size={15} />了解 IP 世界权益</button>
            <button type="button" className="ipw-primary" onClick={() => setModal('create')}><Glyph name="plus" size={16} />新建 IP 世界</button>
          </div>
        </header>
        <section className="ipw-section" aria-labelledby="ipw-mine-title">
          <div className="ipw-section-head"><h2 id="ipw-mine-title">我的 IP 世界</h2><span>{mineWorlds.length} 本世界书</span></div>
          <div className="ipw-mine-row">
            {mineWorlds.map((world) => (
              <button type="button" className="ipw-mine-card" key={world.id} onClick={() => openWorld(world.id)}>
                <WorldCover world={world} />
                <span className="ipw-mine-info">
                  <strong>{world.title}</strong>
                  <em>{world.terms} 词条 · {CATEGORY_LABEL[world.category]}</em>
                  <small>{world.desc}</small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="ipw-section ipw-discover" aria-labelledby="ipw-discover-title">
          <div className="ipw-discover-head">
            <h2 id="ipw-discover-title">发现更多精彩世界</h2>
            <span>用 IP 世界去完成你的创作</span>
          </div>
          <div className="ipw-toolbar">
            <div className="ipw-cats" aria-label="题材分类">
              {WORLD_CATEGORIES.map((item) => (
                <button key={item.id} type="button" className={`ipw-cat${category === item.id ? ' is-active' : ''}`}
                  aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.label}</button>
              ))}
            </div>
            <div className="ipw-tools">
              <label className="ipw-search"><Glyph name="search" size={14} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索世界 / 题材" aria-label="搜索 IP 世界" />
                {query && <button type="button" aria-label="清空搜索" onClick={() => setQuery('')}>×</button>}
              </label>
              <div className="ipw-view" aria-label="视图切换">
                <button type="button" aria-label="网格视图" aria-pressed={view === 'grid'} className={view === 'grid' ? 'is-active' : ''} onClick={() => setView('grid')}><Glyph name="grid" size={14} /></button>
                <button type="button" aria-label="列表视图" aria-pressed={view === 'list'} className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')}><Glyph name="list" size={14} /></button>
              </div>
            </div>
          </div>
          <div className={`ipw-world-grid${view === 'list' ? ' is-list' : ''}`}>
            {visible.map((world) => (
              <article className="ipw-world-card" key={world.id} onClick={() => openWorld(world.id)} role="button" tabIndex={0}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openWorld(world.id) } }}>
                <WorldCover world={world} />
                <div className="ipw-world-info">
                  <div className="ipw-world-title"><strong>{world.title}</strong><span>{world.terms} 词条</span></div>
                  <p>{world.desc}</p>
                  <div className="ipw-world-foot">
                    <span className="ipw-world-tag">{CATEGORY_LABEL[world.category]}</span>
                    <button type="button" className={`ipw-join${joined.includes(world.id) ? ' is-joined' : ''}`}
                      onClick={(event) => { event.stopPropagation(); toggleJoin(world.id) }}>
                      {joined.includes(world.id) ? '已加入' : '＋ 加入'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!visible.length && <div className="ipw-empty">没有找到相关的 IP 世界，换个题材或关键词试试</div>}
        </section>
      </div>

      {modal === 'benefits' && (
        <Modal label="IP 世界权益" onClose={() => setModal(null)} className="ipw-benefits-modal">
          <span className="ipw-modal-eyebrow">创作者权益</span>
          <h3>IP 世界能帮你做什么</h3>
          <div className="ipw-benefits">
            {BENEFITS.map((item) => (
              <div className="ipw-benefit" key={item.title}>
                <span className="ipw-benefit-icon"><Glyph name={item.icon} size={17} /></span>
                <div><strong>{item.title}</strong><p>{item.desc}</p></div>
              </div>
            ))}
          </div>
          <button type="button" className="ipw-primary" onClick={() => { setModal(null); setToast('已了解权益，去创建一本世界书吧') }}>知道了</button>
        </Modal>
      )}

      {modal === 'create' && (
        <Modal label="新建 IP 世界" onClose={() => setModal(null)} className="ipw-create-modal">
          <span className="ipw-modal-eyebrow">我的 IP 世界</span>
          <h3>新建 IP 世界</h3>
          <p className="ipw-modal-note">先起个名字、选好题材，之后可以随时补充角色、场景与规则词条。</p>
          <form className="ipw-form" onSubmit={createWorld}>
            <label>名称<span className="required">*</span>
              <input value={draft.title} onChange={(event) => { setDraft({ ...draft, title: event.target.value }); setFormError('') }} placeholder="例如：归墟 · 东海篇" maxLength={30} />
            </label>
            <label>题材分类<span className="required">*</span>
              <select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
                {WORLD_CATEGORIES.filter((item) => !['joined', 'all'].includes(item.id)).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <label>简介
              <textarea rows={3} value={draft.desc} onChange={(event) => setDraft({ ...draft, desc: event.target.value })} placeholder="一句话讲清这个世界最特别的设定" maxLength={120} />
            </label>
            <div className="ipw-cover-field"><span>封面</span>
              <div className="ipw-cover-choices">
                {COVER_CHOICES.map((cover) => (
                  <button type="button" key={cover} aria-label="选择封面" aria-pressed={draft.cover === cover}
                    className={draft.cover === cover ? 'is-active' : ''} onClick={() => setDraft({ ...draft, cover })}>
                    <img src={cover} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
            {formError && <p className="ipw-form-error">{formError}</p>}
            <div className="ipw-form-foot">
              <button type="button" className="ipw-ghost" onClick={() => setModal(null)}>取消</button>
              <button type="submit" className="ipw-primary">创建 IP 世界</button>
            </div>
          </form>
        </Modal>
      )}

      {toast && <div className="ipw-toast" role="status">{toast}</div>}
    </div>
  )
}
