import React, { useEffect, useRef } from 'react'

export function ObjectTrigger({ label, placeholder, open, busy, onPick, onClear }) {
  return (
    <div className="aw-object-chip">
      <button type="button" className="aw-entry-object" onClick={onPick} disabled={busy}
        aria-expanded={open} aria-haspopup="dialog" aria-label="选择专辑或视频" title={label || '选择专辑或视频'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7h8" />
        </svg>
        <strong>{label || placeholder}</strong>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {label && <button type="button" className="aw-object-clear" aria-label="清除已选作品" title="清除已选作品" disabled={busy} onClick={onClear}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg>
      </button>}
    </div>
  )
}

export default function ObjectPicker({ albums, album, episodes, video, videoMode, onAlbum, onMode, onVideo, onClose, onAnalyze, onPreview, busy, durationOf }) {
  const box = useRef(null)
  useEffect(() => {
    const onDown = (event) => {
      if (!box.current?.contains(event.target) && !event.target.closest?.('.aw-object-chip, .aw-entry-plus')) onClose()
    }
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [onClose])

  return (
    <div className="aw-object-picker" ref={box} role="dialog" aria-label="选择创作对象">
      <div className="aw-object-picker-head"><h3>选择创作对象</h3><button type="button" aria-label="关闭对象选择" onClick={onClose}>×</button></div>
      <select aria-label="选择专辑" value={album?.title || ''} onChange={(event) => onAlbum(event.target.value)}>
        <option value="">全部作品</option>
        {albums.map((title) => <option key={title} value={title}>{title}</option>)}
      </select>
      {album && <div className="aw-scope" role="group" aria-label="对象范围">
        <button type="button" aria-pressed={!videoMode} onClick={() => onMode('album')}>整部专辑</button>
        <button type="button" aria-pressed={videoMode} onClick={() => onMode('video')}>单个视频</button>
      </div>}
      {album && videoMode && <div className="aw-object-picker-list" role="group" aria-label="分集列表">
        {episodes.length ? episodes.map((item) => (
          <button type="button" className="aw-episode" key={item.episode} aria-pressed={video?.episode === item.episode} onClick={() => onVideo(item)}>
            {(item.cover || album.cover) && <img src={item.cover || album.cover} alt="" />}
            <span><strong>第 {item.episode} 集 · {item.title || '正片'}</strong><small>{durationOf(album, item) || '时长未录入'}</small></span>
          </button>
        )) : <p className="aw-card-note">当前专辑没有可选视频。</p>}
      </div>}
      <div className="aw-object-picker-foot">{album ? `${album.title} · ${video ? `第 ${video.episode} 集` : videoMode ? '未选择视频' : '整部专辑'}` : '全部作品'}
        {album && (!videoMode || video) && <button type="button" className="aw-object-action" disabled={busy} onClick={onAnalyze}>分析数据</button>}
        {video && <button type="button" className="aw-object-action" onClick={onPreview}>查看当前视频 →</button>}
      </div>
    </div>
  )
}
