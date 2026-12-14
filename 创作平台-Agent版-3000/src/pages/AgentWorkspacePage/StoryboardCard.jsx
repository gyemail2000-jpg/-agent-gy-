import React, { useState } from 'react'
import { VIDEO_SPEC, videoLength, videoTime } from './storyboard'
import { SHELTER_TITLE } from './topicDemo'
import './StoryboardCard.css'

export default function StoryboardCard({ storyboard, busy, onGenerate }) {
  const [selected, setSelected] = useState(() => storyboard.shots.map((shot) => shot.id))
  const shots = storyboard.shots.filter((shot) => selected.includes(shot.id))
  const toggle = (id) => setSelected((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id])
  return (
    <div className="aw-film-launch" aria-label="成片生成">
      <div className="aw-shot-options" role="group" aria-label="可选镜头">
        {storyboard.shots.map((shot) => (
          <label key={shot.id} className={selected.includes(shot.id) ? 'is-selected' : undefined}>
            <input type="checkbox" checked={selected.includes(shot.id)} disabled={busy} onChange={() => toggle(shot.id)} />
            <span>镜头 {shot.number} · {shot.title}</span><small>{shot.duration}s</small>
          </label>
        ))}
      </div>
      <div className="aw-film-launch-row">
        <button type="button" className="aw-film-button" disabled={busy || !shots.length} onClick={() => onGenerate(shots)}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3" width="9" height="10" rx="2" stroke="currentColor"/><path d="m10.5 6 4-2v8l-4-2" stroke="currentColor" strokeLinejoin="round"/></svg>
          生成成片
        </button>
        <span>{VIDEO_SPEC.ratio} 竖屏 · 约 {videoTime(videoLength(storyboard.shots))}{storyboard.workTitle === SHELTER_TITLE ? ' · 使用作品角色形象' : ''}</span>
      </div>
    </div>
  )
}
