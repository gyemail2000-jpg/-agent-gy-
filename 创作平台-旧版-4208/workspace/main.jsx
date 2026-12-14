import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@creator/styles/index.css'
import { AgentProvider } from '@creator/features/creator-agent'
import { BRAND_NAME, APP_DEFAULT_SCENE, APP_INTENT_RULES } from '@creator/features/creator-agent/config/platform'
import AgentWorkspacePage from '@creator/pages/AgentWorkspacePage'
import { albumRows } from '@creator/pages/ContentManagementPage'
import { platformAlbum } from './catalog.js'
import ToolPage from './ToolPage'
import { asksAboutPage, pagePrompt } from './page-reference.js'
import './workspace.css'

const embedded = parent !== window
function notify(action, detail) {
  if (embedded) parent.postMessage({channel: 'huolong-workspace', action, detail}, location.origin)
}

const examples = albumRows.slice()
function Workspace() {
  const [context, setContext] = useState({})
  const [usePage, setUsePage] = useState(true)
  const [tool, setTool] = useState(null)
  const [busy, setBusy] = useState(false)
  const currentTask = useRef(null)
  const onTask = useCallback((id, working) => { currentTask.current = id; setBusy(working) }, [])
  const navigate = useCallback(raw => {
    const target = String(raw).replace(/^app:\/\//, '').replace(/^\//, '')
    if (target === 'publish' || target === 'upload') return setTool({type:'publish'})
    if (target === 'home') return setTool(null)
    if (target === 'ipWorld') return setTool({type: 'ip'})
    notify('navigate', target)
  }, [])
  useEffect(() => {
    function receive(event) {
      if (!embedded || event.origin !== location.origin || event.source !== parent ||
          event.data?.channel !== 'huolong-context') return
      const {albums, request, pageLabel, full, reference} = event.data
      if (!albums && Object.hasOwn(event.data, 'reference')) {
        setContext(prev => ({...prev, reference}))
        return
      }
      if (!Array.isArray(albums)) return
      // Only this isolated document sees the host's catalog. Keep all sample flows available.
      albumRows.splice(0, albumRows.length, ...albums.filter(item => !item.id?.startsWith('aw-')).map(platformAlbum), ...examples)
      setContext(prev => ({pageLabel, full, reference, request: request || prev.request}))
      if (request?.explicit) setTool(null)
    }
    function editVideo() {
      const match = location.hash.match(/^#\/video-edit\/([^/?#]+)$/)
      if (match) {
        const id = decodeURIComponent(match[1])
        history.replaceState(null, '', location.pathname + location.search)
        setTool({type:'video', id})
      }
    }
    window.addEventListener('message', receive)
    window.addEventListener('hashchange', editVideo)
    editVideo()
    notify('ready')
    return () => {
      window.removeEventListener('message', receive)
      window.removeEventListener('hashchange', editVideo)
    }
  }, [])
  const back = () => {
    if (tool?.type === 'video') setContext(prev => ({ ...prev, request: { resumeId: currentTask.current } }))
    setTool(null)
  }
  const page = usePage ? context.reference : null
  const pageControl = context.reference && (
    <button type="button" className="aw-reference" aria-pressed={usePage}
      title={(usePage ? '停止参考' : '恢复参考') + ' · ' + context.reference.label}
      onClick={() => setUsePage(active => !active)}>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <rect x="1.5" y="2" width="13" height="12" rx="2" /><path d="M6 2v12" />
        {usePage && <path d="M8 8l1.5 1.5 3-3.5" />}
      </svg>
      <span>{usePage ? '参考' : '未参考'} · {context.reference.label}</span>
    </button>
  )
  const actions = <>
    <button className="aw-market" type="button" disabled={busy} onClick={() => navigate('ipWorld')}>IP 共创</button>
    <button className="aw-market" type="button" disabled={busy} onClick={() => navigate('publish')}>发布助手</button>
    {embedded && <button className="aw-market" type="button" onClick={() => notify('services')}>平台服务</button>}
    {context.full && <button className="aw-market" type="button" onClick={() => notify('collapse')}>收起为侧栏</button>}
  </>
  return <AgentProvider navigator={navigate} shellLayout={{ topOffset:42, leftOffset:0 }}
    brandName={BRAND_NAME} defaultScene={APP_DEFAULT_SCENE} intentRules={APP_INTENT_RULES}>
    {tool?.type !== 'video' && <div className="workspace-surface" hidden={!!tool}>
      <AgentWorkspacePage platform={{actions, onTask, request:context.request, page, pageControl,
        pageLabel:usePage ? page?.label || context.pageLabel : '', asksAboutPage, pagePrompt, onCreate: () => notify('create')}} />
    </div>}
    {tool && <ToolPage tool={tool} onBack={back} />}
  </AgentProvider>
}

createRoot(document.getElementById('root')).render(<Workspace />)
