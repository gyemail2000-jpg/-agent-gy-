import React, { useState } from 'react'
import IPWorldPage from '@creator/pages/IPWorldPage'
import VideoEditPage from '@creator/pages/VideoEditPage'
import { GlobalAgentPanel } from '@creator/features/creator-agent'
import './ToolPage.css'

const UploadPage = React.lazy(() => import('@creator/pages/UploadPage'))

const TASKS_KEY = 'creator.workspace.tasks.v1'

// 工作台在任务里存发布材料，成片保留在 IndexedDB，由 VideoEditPage 加载。
function publishedWork(id) {
  const tasks = JSON.parse(localStorage.getItem(TASKS_KEY) || '[]')
  if (!id || !Array.isArray(tasks)) return null
  for (const task of tasks) {
    if (!Array.isArray(task?.messages)) continue
    const entry = task.messages.find((message) => message?.card === 'publish-precheck'
      && message.stage === 'published' && message.materials?.sourceVideoId === id)
    if (entry) return { tasks, task, entry }
  }
  return null
}

function loadVideo(id) {
  try {
    const work = publishedWork(id)
    if (!work) return { error: '本浏览器中找不到这部已发布的作品。请返回创作 AI 查看任务记录。' }
    const { task, entry } = work
    const { title, intro, coverPortrait } = entry.materials
    const mimeType = task.messages[entry.videoIndex]?.videoJob?.result?.mimeType || ''
    return { video: {
      sourceVideoId: id, title, intro, cover: coverPortrait,
      album: entry.target || task.target || '创作作品',
      fileName: title + (mimeType.includes('mp4') ? '.mp4' : '.webm'),
    } }
  } catch {
    return { error: '无法读取本地任务，请检查浏览器的存储设置。' }
  }
}

function WorkEditor({ id, onBack }) {
  const [{ video, error }] = useState(() => loadVideo(id))
  const [saveError, setSaveError] = useState('')

  function save({ title, cover, newCover }) {
    try {
      // 提交时重新读取，避免用打开编辑器时的旧快照覆盖其他任务。
      const work = publishedWork(id)
      if (!work) {
        setSaveError('原作品已移除，无法保存本次修改。')
        return
      }
      const materials = work.entry.materials
      materials.title = title
      const portrait = [newCover, cover].find((url) => url?.startsWith('data:image/'))
      if (portrait) materials.coverPortrait = portrait
      localStorage.setItem(TASKS_KEY, JSON.stringify(work.tasks))
    } catch {
      setSaveError('未能保存修改，请检查本地存储空间后重试。')
      return
    }
    onBack()
  }

  if (error) return <p className="creator-tool-error" role="alert">{error}</p>
  return <>
    {saveError && <p className="creator-tool-error" role="alert">{saveError}</p>}
    <VideoEditPage video={video} mode="edit" onBack={onBack} onSubmit={save} />
  </>
}

export default function ToolPage({ tool, onBack }) {
  return (
    <section className="creator-tool" aria-label={{ip:'IP 世界',video:'编辑视频',publish:'发布助手'}[tool.type]}>
      <div className="creator-tool-bar">
        <button type="button" onClick={() => onBack()}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 3 2 8l5 5M2 8h12" />
          </svg>
          返回创作 AI
        </button>
        {tool.type === 'publish' && <span>本地演示，不会提交到线上</span>}
        {tool.type === 'video' && <span>仅在本机保存标题和封面</span>}
      </div>
      <div className="creator-tool-content">
        {tool.type === 'ip' && <IPWorldPage />}
        {tool.type === 'video' && <WorkEditor key={tool.id} id={tool.id} onBack={onBack} />}
        {tool.type === 'publish' && <React.Suspense fallback={<p role="status">正在打开发布表单…</p>}>
          <UploadPage onBack={onBack} />
          <GlobalAgentPanel />
        </React.Suspense>}
      </div>
    </section>
  )
}
