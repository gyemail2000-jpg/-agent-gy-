import React, { useState } from 'react'
import './CreateAlbumCard.css'

const CATEGORIES = ['都市', '甜宠', '悬疑', '年代', '玄幻', '科幻', '乡村', '古装', '末世', '奇幻']
const SCHEDULES = ['待定', '每天', '周三、周五', '周末']
const FALLBACK_COVER = '/assets/content-management/album-thumb-01.png'

function readCover(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => resolve('')
    reader.readAsDataURL(file)
  })
}

export default function CreateAlbumCard({ message, update, onCreate, onOpenAssets, onPreAudit }) {
  const draft = message.albumDraft || {}
  const created = message.created
  const [error, setError] = useState('')
  const set = (fields) => update({ albumDraft: { ...draft, ...fields } })
  const pick = async (key, file) => {
    if (!file) return
    if (file.size > 3 * 1024 * 1024) { setError('封面请控制在 3 MB 内'); return }
    const dataUrl = await readCover(file)
    if (dataUrl) { set({ [key]: dataUrl }); setError('') }
  }
  const submit = () => {
    const title = (draft.title || '').trim()
    if (!title) { setError('请填写专辑名称'); return }
    if (!draft.category) { setError('请选择题材分类'); return }
    const album = {
      title,
      subTitle: (draft.subTitle || '').trim(),
      intro: (draft.intro || '').trim(),
      albumCategory: draft.category,
      episodes: Number(draft.episodes) || 0,
      updated: 0,
      albumStatus: '待发布',
      reviewStatus: '草稿',
      schedule: draft.schedule || '待定',
      cover: draft.coverLandscape || draft.coverPortrait || FALLBACK_COVER,
      coverLandscape: draft.coverLandscape || FALLBACK_COVER,
      coverPortrait: draft.coverPortrait || FALLBACK_COVER,
      videos: [],
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-'),
      createdByAgent: true,
    }
    setError('')
    onCreate(album)
    update({ created: album })
  }

  if (created) return (
    <article className="aw-card aw-create-card">
      <div className="aw-card-head"><h3>专辑已创建</h3><span className="aw-badge">待发布</span></div>
      <div className="aw-create-done">
        <img src={created.cover} alt="" />
        <div><strong>{created.title}</strong><small>{created.albumCategory} · {created.episodes || '待定'} 集 · {created.schedule}更新</small><small>已设为当前对象，可在创作对象栏切换</small></div>
      </div>
      <button type="button" className="aw-action" onClick={onOpenAssets}>查看创作资产 →</button>
    </article>
  )

  return (
    <article className="aw-card aw-create-card">
      <div className="aw-card-head"><h3>新建专辑</h3><span className="aw-badge">对话内创建</span></div>
      <div className="aw-create-grid">
        <label className="aw-create-field"><span>专辑名称<span className="required">*</span></span><input aria-label="专辑名称" value={draft.title || ''} placeholder="例如：重生成为机甲女王" onChange={(event) => set({ title: event.target.value })} /></label>
        <label className="aw-create-field"><span>副标题</span><input aria-label="副标题" value={draft.subTitle || ''} placeholder="一句话补充设定" onChange={(event) => set({ subTitle: event.target.value })} /></label>
        <label className="aw-create-field"><span>题材分类<span className="required">*</span></span><select aria-label="题材分类" value={draft.category || ''} onChange={(event) => set({ category: event.target.value })}><option value="">请选择</option>{CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="aw-create-field"><span>预计集数</span><input aria-label="预计集数" type="number" min="0" value={draft.episodes || ''} placeholder="例如：12" onChange={(event) => set({ episodes: event.target.value })} /></label>
        <label className="aw-create-field"><span>更新排播</span><select aria-label="更新排播" value={draft.schedule || '待定'} onChange={(event) => set({ schedule: event.target.value })}>{SCHEDULES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="aw-create-field is-wide"><span>专辑简介</span><textarea aria-label="专辑简介" rows={2} value={draft.intro || ''} placeholder="讲清人物、处境与核心冲突" onChange={(event) => set({ intro: event.target.value })} /></label>
      </div>
      <div className="aw-create-covers">
        {[['coverLandscape', '横版封面', 'cover-landscape-box'], ['coverPortrait', '竖版封面', 'cover-portrait-box']].map(([key, label, className]) => (
          <label className={`aw-create-cover ${className}`} key={key}>
            <input type="file" accept="image/*" aria-label={`上传${label}`} onChange={(event) => pick(key, event.target.files?.[0])} />
            {draft[key] ? <img src={draft[key]} alt={`${label}预览`} /> : <span className="aw-create-cover-empty"><i>＋</i>{label}<small>点击上传，选填</small></span>}
          </label>
        ))}
      </div>
      {error && <p className="aw-card-note" role="alert">{error}</p>}
      <div className="aw-create-foot"><small>封面选填，未上传时使用默认占位图</small>
        <button type="button" className="aw-preaudit-link" onClick={onPreAudit}>AI预审 →</button>
        <button type="button" className="aw-action" onClick={submit}>创建专辑 →</button></div>
    </article>
  )
}
