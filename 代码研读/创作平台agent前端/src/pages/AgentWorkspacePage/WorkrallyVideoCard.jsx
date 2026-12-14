import React, { useEffect, useState } from 'react'
import { readWorkrallyVideo } from './workrallyPreview'
import './StoryboardCard.css'

export default function WorkrallyVideoCard({ job, busy, onCancel, onRetry }) {
  const [media, setMedia] = useState(null)
  const [mediaError, setMediaError] = useState('')
  const result = job.result
  useEffect(() => {
    if (!result || job.status !== 'done') return
    let stopped = false
    let url
    readWorkrallyVideo(result.id).then((blob) => {
      if (stopped) return
      if (!blob?.size) { setMediaError('这份本机样片已不可用，可以重新生成。'); return }
      url = URL.createObjectURL(blob)
      setMedia({ id: result.id, url })
    }).catch(() => { if (!stopped) setMediaError('无法读取本机样片，请重新生成。') })
    return () => { stopped = true; if (url) URL.revokeObjectURL(url) }
  }, [result, job.status])

  const url = media?.id === result?.id && media?.url
  const ext = result?.mimeType?.includes('mp4') ? 'MP4' : 'WebM'
  return (
    <div className="aw-film-inline" aria-label="成片结果">
      {job.status === 'running' ? <>
        <progress aria-label="视频生成进度" max="100" value={job.progress} />
        <div className="aw-film-inline-actions"><span>正在生成竖屏成片…</span><button type="button" onClick={onCancel}>取消生成</button></div>
      </> : job.status === 'done' && !mediaError ? <>
        {url ? <>
          <video className="aw-film-player" aria-label="成片视频" src={url} controls preload="metadata" playsInline onError={() => setMediaError('视频无法播放，可以重新生成。')} />
          <div className="aw-film-inline-actions"><a href={url} download={`${job.title.replace(/[\\/:*?"<>|]/g, ' ')}.${ext.toLowerCase()}`}>下载视频</a></div>
        </> : <p role="status">正在读取视频…</p>}
      </> : <>
        <p role="status">{mediaError || job.error}</p>
        <div className="aw-film-inline-actions"><button type="button" disabled={busy} onClick={onRetry}>重新生成</button></div>
      </>}
    </div>
  )
}
