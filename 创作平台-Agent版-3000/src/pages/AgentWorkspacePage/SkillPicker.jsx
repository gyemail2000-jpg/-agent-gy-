import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, SKILL_CATALOG } from './SkillMarket'
import './SkillPicker.css'

const RECOMMENDED_IDS = ['ai-preaudit', 'album-upload', 'trend', 'metrics', 'script-toolkit', 'opening', 'retention', 'reject']
const MAX_RESULTS = 7

/** 选中技能后挂在输入区顶部的技能条，点击可查看简洁的技能介绍。 */
export function SkillChip({ skill, onRemove }) {
  const [open, setOpen] = useState(false)
  const group = CATEGORIES[skill.category]
  const icon = group?.icon || 'M12 3.5l2.3 6.2 6.2 2.3-6.2 2.3-2.3 6.2-2.3-6.2L3.5 12l6.2-2.3L12 3.5z'

  useEffect(() => {
    if (!open) return
    const onDoc = (event) => {
      if (event.target.closest('.aw-skill-chip, .aw-skill-info')) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <span className="aw-skill-chip">
      <button type="button" className="aw-skill-chip-main" aria-expanded={open} title={`查看「${skill.title}」介绍`} onClick={() => setOpen((value) => !value)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
        {skill.title}
      </button>
      {onRemove && <button type="button" className="aw-skill-chip-remove" aria-label={`移除技能 ${skill.title}`} onClick={() => { setOpen(false); onRemove() }}>×</button>}
      {open && (
        <div className="aw-skill-info" role="dialog" aria-label="技能介绍">
          <div className="aw-skill-info-head">
            <span className="aw-skill-info-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg></span>
            <div><strong>{skill.title}</strong><small>{group?.label || '技能'}</small></div>
          </div>
          <p>{skill.desc || '选中后可在输入框直接提问。'}</p>
          {onRemove && <button type="button" className="aw-skill-info-remove" onClick={() => { setOpen(false); onRemove() }}>移除技能</button>}
        </div>
      )}
    </span>
  )
}

/** 输入框左下角「技能」入口的浮层：搜索技能 + 推荐技能列表，不跳转 Skill 市场。 */
export default function SkillPicker({ onPick, onManage, onClose, busy }) {
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)

  useEffect(() => {
    searchRef.current?.focus()
  }, [])

  useEffect(() => {
    const onDoc = (event) => {
      if (event.target.closest('.aw-skill-picker, .aw-skill-picker-trigger')) return
      onClose?.()
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [onClose])

  const skills = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) {
      return RECOMMENDED_IDS.map((id) => SKILL_CATALOG.find((s) => s.id === id)).filter(Boolean)
    }
    return SKILL_CATALOG.filter((s) => {
      const group = CATEGORIES[s.category]
      return [s.title, s.desc, group?.label].some((v) => v?.toLowerCase().includes(q))
    }).slice(0, MAX_RESULTS)
  }, [query])

  return (
    <div className="aw-skill-picker" role="dialog" aria-label="选择技能">
      <div className="aw-skill-picker-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4 4" /></svg>
        <input ref={searchRef} type="search" aria-label="搜索技能" placeholder="搜索技能" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="aw-skill-picker-list">
        {skills.length ? skills.map((skill) => {
          const group = CATEGORIES[skill.category]
          return (
            <button key={skill.id} type="button" className="aw-skill-picker-item" disabled={busy} onClick={() => onPick(skill)}>
              <span className={`aw-skill-picker-icon is-${group.color}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={group.icon} /></svg></span>
              <span className="aw-skill-picker-text"><strong>{skill.title}</strong><small>{skill.desc}</small></span>
            </button>
          )
        }) : <div className="aw-skill-picker-empty">没有找到相关技能，试试「剧本」「数据」「审核」</div>}
      </div>
      <button type="button" className="aw-skill-picker-manage" onClick={onManage}>管理技能 <span aria-hidden="true">→</span></button>
    </div>
  )
}
