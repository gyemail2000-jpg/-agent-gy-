import { creatorPageContext } from './workspace-page.js'
import { themes, rankingContext } from './center-ranking.js'
import { inPage } from './creator-ai-tasks.js'
import { introOf } from './creator-ai-ops.js'

const paths = {
  home: '/homepage?space=kairos', content: '/kairos/list',
  upload: '/kairos/album/create', publish: '/kairos/album/create', video: '/kairos/list',
  ipWorld: '/homepage?space=kairos&tool=assets', revenue: '/kairos/income',
  revenueData: '/kairos/income', settlement: '/kairos/settlement',
}
const home = '/homepage?space=kairos'
const active = () => currentMode === 'kairos' && document.body.classList.contains('admin')

function catalog() {
  return kmRecords().filter(a=>a.title).map(a=>({
    id:a.id, title:a.title, status:a.status, review:a.review, episodes:a.episodes,
    plays:a.plays, rate:a.rate, intro: introOf(a.id), cover:asset(a.image),
  }))
}

// A draft made in the agent is also visible in the host's local content manager.
let lastDrafts
export function importDrafts() {
  if (!active() || typeof demo === 'undefined' || !Array.isArray(demo.albums)) return
  let items
  try {
    const stored = localStorage.getItem('aw-agent-created-albums')
    if (!stored || stored === lastDrafts) return
    items = JSON.parse(stored)
    lastDrafts = stored
  } catch { return }
  if (!Array.isArray(items)) return
  const existing = new Set(kmRecords().map(a=>a.title))
  for (const item of items) {
    if (!item?.createdByAgent || typeof item.title !== 'string' || !item.title || existing.has(item.title)) continue
    existing.add(item.title)
    const created = String(item.createdAt || '').replace(/[^0-9 :\-]/g, '').slice(0,19)
    // IDs also appear unescaped in 4208 route parameters and must round-trip through URLSearchParams.
    const id = 'aw-' + Array.from(new TextEncoder().encode(item.title), b=>b.toString(16).padStart(2, '0')).join('')
    const image = /^(?:data:image\/(?:jpeg|png|webp);base64,|\/agent-workspace\/media\/)/.test(item.cover)
      ? item.cover : '/assets/creator-mascot.png'
    demo.albums.unshift({
      id, space:'kairos', title:item.title,
      status:'草稿', review:'资料待完善', intro:item.intro, image, created, updated:created,
      episodes:Number(item.episodes)||0, plays:0, fields:{title:item.title, intro:item.intro, subTitle:item.subTitle},
    })
  }
}

// This frame is part of 4208. Keep it outside the portion replaced by the SPA so that
// a running task, unsent text, open file and media preview survive resizing / expansion.
export function createWorkspaceHost(refresh) {
  let frame, ready = false, service = false, latest, pending, previousAlbum
  let reference = null
  let expanding = false
  function currentReference() {
    if (inPage()) return reference
    const ranked = rankingContext()
    if (ranked) return { ...ranked, kind:'ranking' }
    const current = creatorPageContext(latest)
    return current ? { ...current, kind:'page' } : null
  }
  // Filters, dashboard tabs and open activity details can change without a route change.
  // Only allowlisted, rendered fields ever cross the frame boundary.
  function updateReference() {
    if (!ready || !active() || inPage() || service || !frame?.isConnected) return
    const next = currentReference()
    if (next?.text === reference?.text && next?.label === reference?.label) return
    reference = next
    frame.contentWindow.postMessage({channel:'huolong-context', reference}, location.origin)
  }
  const observer = new MutationObserver(updateReference)
  function send() {
    if (!ready || !active() || !latest || service) return
    reference = currentReference()
    frame.contentWindow.postMessage({
      channel:'huolong-context', reference, full:inPage(), pageLabel:latest.label,
      albums:catalog(), request:pending,
    }, location.origin)
    pending = null
  }
  function setService(value) {
    service = value
    refresh()
  }
  function message(e) {
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow ||
        e.data?.channel !== 'huolong-workspace') return
    const {action, detail} = e.data
    if (action === 'ready') { ready = true; send(); return }
    if (!active()) return
    if (action === 'create') { importDrafts(); send(); return }
    if (action === 'services') return setService(true)
    if (action === 'collapse') {
      const dest = latest?.path || home
      go(dest)
      window.dispatchEvent(new Event('creator-ai-open'))
    }
    if (action === 'navigate' && typeof detail === 'string') {
      const path = detail.startsWith('album/') ? paths.content : Object.hasOwn(paths,detail) && paths[detail]
      if (path) { window.dispatchEvent(new Event('creator-ai-close')); go(path) }
    }
  }
  window.addEventListener('message', message)
  function show({dock, origin, changed}) {
    observer.disconnect()
    const full = inPage()
    const parent = full ? document.querySelector('.ca-page') : dock
    if (!active()) {
      reference = latest = pending = previousAlbum = null
      expanding = false
      service = false
      if (frame) frame.style.display = 'none'
      if (parent) parent.style.display = ''
      return false
    }
    if (changed && full) {
      if (!expanding) reference = null
      expanding = false
      const q = new URLSearchParams(location.search)
      service = q.get('mode') === 'review' || q.get('mode') === 'services' || !!origin?.book
      if (origin?.topic != null) {
        const detail = rankingContext({ pathname:'/homepage', search:'?tool=hot&topic=' + origin.topic })
        if (detail) reference = { ...detail, kind:'ranking' }
        const theme = themes[origin.topic]
        if (theme) pending = {explicit:true, prompt:'以「' + theme[0] + '」为题材，结合' + theme[5] + '，帮我写一集约一分钟的漫剧剧本。'}
      }
    }
    if (!full) reference = null
    if (origin) latest = origin
    if (!latest) latest = {label:'创作AI', path:home}
    if (changed && !full && !origin?.book) service = false
    // Moving a live, fixed iframe into a hidden shadow tree can leave its old
    // layout on screen in Chrome. Park it in place until the dock reopens.
    if (!parent || service || (!full && parent.hidden)) {
      if (frame) frame.style.display = 'none'
      if (parent && !parent.hidden) parent.style.display = ''
      return false
    }
    if (!pending?.explicit && origin?.album && previousAlbum !== origin.album) {
      const item = kmRecords().find(a=>a.id === origin.album)
      if (item) pending = {title:item.title}
    }
    previousAlbum = origin?.album
    if (!frame) {
      frame = document.createElement('iframe')
      frame.title = '火龙创作 AI 工作台'
      frame.src = '/agent-workspace/index.html'
      frame.id = 'huolong-workspace'
    }
    parent.style.display = 'none'
    const container = full ? document.body : dock.parentNode
    if (frame.parentNode !== container) {
      if (container.moveBefore && frame.isConnected) container.moveBefore(frame, null)
      else { ready = false; container.append(frame) }
    }
    frame.style.cssText = 'border:0;background:white;display:block;width:100%;' + (full
      ? 'position:fixed;inset:var(--cc-head,64px) 0 0;z-index:5;height:calc(100dvh - var(--cc-head,64px))'
      : 'height:100%;min-height:0;')
    if (!full && !rankingContext()) {
      const main = document.querySelector('#app')
      if (main) observer.observe(main, { subtree:true, childList:true, characterData:true,
        attributes:true, attributeFilter:['aria-pressed', 'aria-selected', 'open'] })
    }
    send()
    return true
  }
  return {
    show, setService,
    beforeExpand() { expanding = true },
    useService() { service = true },
    select(title) { service = false; pending = {title, explicit:true} },
    get visible() { return active() && !service && frame && frame.style.display !== 'none' },
  }
}
