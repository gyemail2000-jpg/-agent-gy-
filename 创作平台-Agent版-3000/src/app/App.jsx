import React, { useCallback, useEffect, useMemo, useState } from 'react'
import ActivityPage from '../pages/ActivityPage'
import AgentWorkspacePage from '../pages/AgentWorkspacePage'
import AlbumDetailPage from '../pages/AlbumDetailPage'
import AccountDataPage from '../pages/AccountDataPage'
import AlbumDataPage from '../pages/AlbumDataPage'
import BatchSchedulePage from '../pages/BatchSchedulePage'
import AlbumInfoEditPage from '../pages/AlbumInfoEditPage'
import CreateShellPage from '../pages/CreateShellPage'
import ShellVideoUploadPage from '../pages/ShellVideoUploadPage'
import CreatorLayout from '../layouts/CreatorLayout'
import ContentManagementPage, { albumRows } from '../pages/ContentManagementPage'
import HomePage from '../pages/HomePage'
import IPWorldPage from '../pages/IPWorldPage'
import NewVersionPage from '../pages/NewVersionPage'
import RevenueDataPage from '../pages/RevenueDataPage'
import SelfMediaAlbumPage from '../pages/SelfMediaAlbumPage'
import SettlementPage from '../pages/SettlementPage'
import TaskCenterPage from '../pages/TaskCenterPage'
import UploadPage from '../pages/UploadPage'
import VideoEditPage from '../pages/VideoEditPage'
import VideoManagementPage from '../pages/VideoManagementPage'
import { AgentProvider } from '../features/creator-agent'
import { BRAND_NAME, APP_INTENT_RULES, APP_DEFAULT_SCENE } from '../features/creator-agent/config/platform'
import './App.css'
import '../pages/managementPolish.css'

const AGENT_TASKS_KEY = 'creator.workspace.tasks.v1'

function findLocalWork(videoId) {
  try {
    const tasks = JSON.parse(localStorage.getItem(AGENT_TASKS_KEY) || '[]')
    for (const task of tasks) {
      const published = task.messages?.find((message) => message.card === 'publish-precheck'
        && message.stage === 'published' && message.materials?.sourceVideoId === videoId)
      if (published) return {
        sourceVideoId: videoId, title: published.materials.title, cover: published.materials.coverPortrait,
        intro: published.materials.intro, album: published.target || task.target || '创作作品',
        fileName: `${published.materials.title}.${task.messages[published.videoIndex]?.videoJob?.result?.mimeType?.includes('mp4') ? 'mp4' : 'webm'}`,
      }
    }
  } catch { /* The local work may have been removed. */ }
  return null
}

function updateLocalWork(videoId, saved) {
  try {
    const tasks = JSON.parse(localStorage.getItem(AGENT_TASKS_KEY) || '[]')
    let changed = false
    for (const task of tasks) for (const message of task.messages || []) {
      if (message.card !== 'publish-precheck' || message.stage !== 'published' || message.materials?.sourceVideoId !== videoId) continue
      message.materials.title = saved.title || message.materials.title
      if (saved.newCover?.startsWith('data:image/') || saved.cover?.startsWith('data:image/')) {
        message.materials.coverPortrait = saved.newCover?.startsWith('data:image/') ? saved.newCover : saved.cover
      }
      changed = true
    }
    if (changed) localStorage.setItem(AGENT_TASKS_KEY, JSON.stringify(tasks))
  } catch { /* Keep editing usable if local storage is unavailable. */ }
}

function App() {
  const [currentPage, setCurrentPage] = useState('agent')
  const [agentEntry, setAgentEntry] = useState(null)
  const [agentPrompt, setAgentPrompt] = useState('')
  const [agentConversationActive, setAgentConversationActive] = useState(false)
  const [agentConversationSignal, setAgentConversationSignal] = useState(0)
  const openAgentWorkspace = (intent) => {
    setAgentPrompt('')
    setAgentEntry(typeof intent === 'string' ? intent : null)
    setAgentConversationSignal((value) => (intent && typeof intent === 'object' && intent.conversation ? value + 1 : 0))
    setCurrentPage('agent')
  }
  const [selectedAlbum, setSelectedAlbum] = useState(null)
  const [publishType, setPublishType] = useState('album') // 'album' | 'short-video'
  const [shellType, setShellType] = useState('album') // 'album' | 'collection'
  const [upgradeAlbum, setUpgradeAlbum] = useState(null)
  const [upgradeReturnPage, setUpgradeReturnPage] = useState('content')
  const [supplementAlbum, setSupplementAlbum] = useState(null)
  const [supplementReturnPage, setSupplementReturnPage] = useState('content')
  const [shellEditMode, setShellEditMode] = useState(false)
  const [shellUploadAlbum, setShellUploadAlbum] = useState(null)
  const [editingVideo, setEditingVideo] = useState(null)
  const [editedVideoResult, setEditedVideoResult] = useState(null)
  const [videoEditReturn, setVideoEditReturn] = useState('video') // 'video' | 'content' | 'albumDetail'
  const [videoEditMode, setVideoEditMode] = useState('edit') // 'edit' | 'backfill'
  useEffect(() => {
    const openLinkedWork = () => {
      const match = window.location.hash.match(/^#\/video-edit\/([^/?#]+)$/)
      if (!match) return
      let videoId
      try { videoId = decodeURIComponent(match[1]) } catch { return }
      const work = findLocalWork(videoId)
      if (!work) { window.history.replaceState(null, '', window.location.pathname + window.location.search); return }
      setEditingVideo(work)
      setVideoEditMode('edit')
      setVideoEditReturn('agent')
      setCurrentPage('videoEdit')
    }
    openLinkedWork()
    window.addEventListener('hashchange', openLinkedWork)
    return () => window.removeEventListener('hashchange', openLinkedWork)
  }, [])
  const [backfilledAlbum, setBackfilledAlbum] = useState(null)

  const openAlbumDetail = (album) => {
    setSelectedAlbum(album)
    setCurrentPage('albumDetail')
  }

  const openUpgrade = (album) => {
    setUpgradeAlbum(album)
    setUpgradeReturnPage(currentPage === 'albumDetail' ? 'albumDetail' : 'content')
    setCurrentPage('upgrade')
  }

  const backFromUpgrade = () => {
    if (upgradeReturnPage === 'albumDetail' && upgradeAlbum) {
      setSelectedAlbum(upgradeAlbum)
      setCurrentPage('albumDetail')
      return
    }
    setCurrentPage('content')
  }

  // 剧壳详情 / 内容管理 → 补充专辑资料：进入剧壳资料页第 2 步「合作信息」
  const openSupplement = (album) => {
    setSelectedAlbum(album)
    setShellType(album.shellType || 'album')
    setSupplementAlbum(album)
    setShellEditMode(false)
    setSupplementReturnPage(currentPage === 'albumDetail' ? 'albumDetail' : 'content')
    setCurrentPage('createShell')
  }

  const finishSupplement = (shell) => {
    setSupplementAlbum(null)
    setShellEditMode(false)
    openAlbumDetail({ ...shell, shellOnly: false, albumStatus: '审核中' })
  }

  // 剧壳详情 → 修改剧壳信息：带入已有资料，编辑后仍是剧壳
  const openShellEdit = (album) => {
    setSelectedAlbum(album)
    setShellType(album.shellType || 'album')
    setSupplementAlbum(album)
    setShellEditMode(true)
    setSupplementReturnPage('albumDetail')
    setCurrentPage('createShell')
  }

  const buildEditedShell = (shell) => ({
    ...(supplementAlbum || {}),
    title: shell.title,
    subTitle: shell.subTitle,
    intro: shell.intro,
    episodes: shell.episodes,
    shellType: shell.shellType,
    shellOnly: true,
    cover: supplementAlbum?.cover || shell.cover,
  })

  const finishShellEdit = (shell) => {
    const merged = buildEditedShell(shell)
    setSupplementAlbum(null)
    setShellEditMode(false)
    openAlbumDetail(merged)
  }

  // 助手内 `app://xxx` 链接 → 实际路由动作
  // target 值域：home / publish / content / video / revenue / settlement / album/<id>
  const handleAgentNavigate = useCallback((target /*, meta */) => {
    if (!target) return
    const t = String(target).replace(/^app:\/\//, '').replace(/^\//, '')
    if (t === 'home') return setCurrentPage('agent')
    if (t === 'publish' || t === 'upload') return setCurrentPage('upload')
    if (t === 'content') return setCurrentPage('content')
    if (t === 'video') return setCurrentPage('video')
    if (t === 'ipWorld') return setCurrentPage('ipWorld')
    if (t === 'revenue' || t === 'revenueData') return setCurrentPage('revenueData')
    if (t === 'settlement') return setCurrentPage('settlement')
    if (t === 'accountData') return setCurrentPage('accountData')
    if (t === 'albumData') return setCurrentPage('albumData')
    // 边栏「专辑资料补齐」列表：按专辑名跳到对应专辑资料页（补充专辑资料流程）
    if (t.startsWith('supplement/')) {
      const title = decodeURIComponent(t.slice('supplement/'.length))
      const target = albumRows.find((row) => row.title === title)
      if (target) return openSupplement(target)
      return setCurrentPage('content')
    }
    // 边栏「进入 Agent 查看详细报告」：进入对话态 Agent 主页面
    if (t === 'conversation') return openAgentWorkspace({ conversation: true })
    if (t.startsWith('album/')) {
      // album/<id|title>：暂时只切到内容管理页（后续可对照 id 打开详情）
      return setCurrentPage('content')
    }
    console.warn('[App] unhandled agent navigation target:', target)
  }, [])

  // 业务配置稳定化：避免每次渲染触发 Provider 重算
  const intentRules = useMemo(() => APP_INTENT_RULES, [])
  const defaultScene = useMemo(() => APP_DEFAULT_SCENE, [])

  return (
    <AgentProvider
      navigator={handleAgentNavigate}
      shellLayout={{ topOffset: 48, leftOffset: 150 }}
      brandName={BRAND_NAME}
      intentRules={intentRules}
      defaultScene={defaultScene}
    >
      <CreatorLayout
        conversationActive={agentConversationActive}
        pageKey={currentPage}
        activePage={
          currentPage === 'albumDetail' ||
          currentPage === 'albumEdit' ||
          currentPage === 'batchSchedule' ||
          (currentPage === 'videoEdit' && videoEditReturn !== 'video')
            ? 'content'
            : currentPage === 'videoEdit'
              ? 'video'
              : currentPage === 'selfMediaAlbum'
                ? 'upload'
                : currentPage
        }
        onContent={() => setCurrentPage('content')}
        onVideo={() => setCurrentPage('video')}
        onHome={() => setCurrentPage('home')}
        onLegacyHome={() => setCurrentPage('home')}
        onOpenAgent={() => openAgentWorkspace()}
        onOpenAgentConversation={() => openAgentWorkspace({ conversation: true })}
        onOpenIPWorld={() => setCurrentPage('ipWorld')}
        onPublishSelfMedia={() => setCurrentPage('selfMediaAlbum')}
        onPublish={(type = 'album') => {
          if (type === 'collection') {
            setSupplementAlbum(null)
            setShellEditMode(false)
            setShellType('collection')
            setCurrentPage('createShell')
            return
          }
          setPublishType(type)
          setCurrentPage('upload')
        }}
        onRevenueData={() => setCurrentPage('revenueData')}
        onSettlement={() => setCurrentPage('settlement')}
        onAccountData={() => setCurrentPage('accountData')}
        onAlbumData={() => setCurrentPage('albumData')}
        onActivity={() => setCurrentPage('activity')}
        onTaskCenter={() => setCurrentPage('taskCenter')}
      >
        {currentPage === 'albumDetail' ? (
          <AlbumDetailPage
            album={selectedAlbum}
            onBack={() => setCurrentPage('content')}
            onEdit={() => {
              if (selectedAlbum?.shellOnly) {
                openShellEdit(selectedAlbum)
                return
              }
              setCurrentPage('upload')
            }}
            onUpgrade={openSupplement}
            onShellUpload={(album) => {
              setShellUploadAlbum(album)
              setCurrentPage('shellUpload')
            }}
            onComplaintChange={(target, complaint) => {
              setSelectedAlbum({ ...target, rightsComplaint: complaint })
            }}
            onBackfillAlbum={(album) => {
              setSelectedAlbum(album)
              setCurrentPage('albumEdit')
            }}
            onBatchSchedule={() => setCurrentPage('batchSchedule')}
            onBackfillVideo={(video, targetAlbum) => {
              setEditingVideo({
                ...video,
                title: video.title || `第${video.episode}集`,
                cover: video.cover || '',
                album: targetAlbum.title,
                albumTitle: targetAlbum.title,
                albumVideos: targetAlbum.videos || [],
              })
              setVideoEditMode('backfill')
              setVideoEditReturn('albumDetail')
              setCurrentPage('videoEdit')
            }}
          />
        ) : currentPage === 'batchSchedule' ? (
          <BatchSchedulePage onBack={() => setCurrentPage('albumDetail')} />
        ) : currentPage === 'selfMediaAlbum' ? (
          <SelfMediaAlbumPage
            onBack={() => setCurrentPage('upload')}
            onPublish={() => setCurrentPage('content')}
          />
        ) : currentPage === 'albumEdit' && selectedAlbum ? (
          <AlbumInfoEditPage
            album={selectedAlbum}
            onBack={() => setCurrentPage('albumDetail')}
            onSubmit={(data) => {
              setSelectedAlbum((prev) =>
                prev
                  ? {
                      ...prev,
                      title: data.name,
                      subTitle: data.subTitle,
                      intro: data.intro,
                      cover: data.coverLandscape || prev.cover,
                      coverLandscape: data.coverLandscape,
                      coverPortrait: data.coverPortrait,
                      payType: data.payType,
                    }
                  : prev
              )
              setCurrentPage('albumDetail')
            }}
          />
        ) : currentPage === 'upgrade' ? (
          <UploadPage
            publishType="album"
            upgradeAlbum={upgradeAlbum}
            onBack={backFromUpgrade}
            onUpgradeSubmit={(album) => {
              setSelectedAlbum(album)
              setCurrentPage('albumDetail')
            }}
          />
        ) : currentPage === 'createShell' ? (
          <CreateShellPage
            publishType={shellType}
            supplementMode={Boolean(supplementAlbum) && !shellEditMode}
            editMode={shellEditMode}
            supplementAlbum={supplementAlbum}
            onBack={() => {
              const returnPage = supplementAlbum ? supplementReturnPage : 'content'
              setSupplementAlbum(null)
              setShellEditMode(false)
              setCurrentPage(returnPage)
            }}
            onShellOnly={(shell) => {
              setSupplementAlbum(null)
              setShellEditMode(false)
              openAlbumDetail(shell)
            }}
            onContinue={(shell) => {
              if (shellEditMode) {
                finishShellEdit(shell)
                return
              }
              if (supplementAlbum) {
                finishSupplement(shell)
                return
              }
              setPublishType('album')
              openUpgrade(shell)
            }}
            onAddTrailer={(shell) => {
              const merged = shellEditMode ? buildEditedShell(shell) : shell
              setSupplementAlbum(null)
              setShellEditMode(false)
              setShellUploadAlbum(merged)
              setCurrentPage('shellUpload')
            }}
            onUpload={(shell) => {
              if (shellEditMode) {
                finishShellEdit(shell)
                return
              }
              if (supplementAlbum) {
                finishSupplement(shell)
                return
              }
              setShellUploadAlbum(shell)
              setCurrentPage('shellUpload')
            }}
          />
        ) : currentPage === 'shellUpload' ? (
          <ShellVideoUploadPage
            album={shellUploadAlbum}
            onBack={() => openAlbumDetail(shellUploadAlbum)}
            onSubmit={(videos) => {
              const existing = shellUploadAlbum?.videos || []
              const merged = [
                ...existing,
                ...videos.map((v, i) => ({
                  ...v,
                  order: existing.length + i + 1,
                  episode: existing.length + i + 1,
                })),
              ]
              openAlbumDetail({
                ...shellUploadAlbum,
                videos: merged,
                updated: merged.length,
                shellOnly: false,
                albumStatus: merged.length >= Number(shellUploadAlbum?.episodes || 0) ? '已上架' : '审核中',
              })
            }}
          />
        ) : currentPage === 'videoEdit' && editingVideo ? (
          <VideoEditPage
            video={editingVideo}
            mode={videoEditMode}
            onBack={() => {
              if (videoEditReturn === 'agent') window.history.replaceState(null, '', window.location.pathname + window.location.search)
              setEditingVideo(null)
              setCurrentPage(videoEditReturn)
            }}
            onSubmit={(saved) => {
              if (videoEditReturn === 'agent' && editingVideo.sourceVideoId) {
                updateLocalWork(editingVideo.sourceVideoId, saved)
                window.history.replaceState(null, '', window.location.pathname + window.location.search)
              } else if (videoEditReturn === 'content') {
                setBackfilledAlbum({
                  title: editingVideo.albumTitle,
                  videos: (editingVideo.albumVideos || []).map((item) =>
                    item.title === editingVideo.title
                      ? { ...item, cover: saved.newCover || saved.cover || item.cover, title: saved.title || item.title }
                      : item
                  ),
                })
              } else if (videoEditReturn === 'albumDetail') {
                setSelectedAlbum((prev) =>
                  prev
                    ? {
                        ...prev,
                        videos: (prev.videos || []).map((item) =>
                          item.episode === editingVideo.episode
                            ? {
                                ...item,
                                cover: saved.newCover || saved.cover || item.cover,
                                title: saved.title || item.title,
                              }
                            : item
                        ),
                      }
                    : prev
                )
              } else {
                setEditedVideoResult({
                  originalTitle: editingVideo.title,
                  title: saved.title || editingVideo.title,
                  cover: saved.newCover || saved.cover || editingVideo.cover,
                })
              }
              setEditingVideo(null)
              setCurrentPage(videoEditReturn)
            }}
          />
        ) : currentPage === 'video' ? (
          <VideoManagementPage
            editedVideo={editedVideoResult}
            onEditVideo={(video) => {
              setEditingVideo(video)
              setVideoEditMode('edit')
              setVideoEditReturn('video')
              setCurrentPage('videoEdit')
            }}
            onBackfillVideo={(video) => {
              setEditingVideo(video)
              setVideoEditMode('backfill')
              setVideoEditReturn('video')
              setCurrentPage('videoEdit')
            }}
            onConvertToAlbum={(video) => {
              setPublishType('album')
              setCurrentPage('upload')
            }}
            onViewAlbum={(video) => {
              // 跳转到对应专辑详情（简化：先跳到专辑管理）
              setCurrentPage('content')
            }}
          />
        ) : currentPage === 'content' ? (
          <ContentManagementPage
            backfilledAlbum={backfilledAlbum}
            onOpenDetail={openAlbumDetail}
            onSupplement={openSupplement}
            onPublish={() => {
              setPublishType('album')
              setCurrentPage('upload')
            }}
            onUploadVideo={openUpgrade}
            onShellUploadVideo={(album) => {
              setShellUploadAlbum(album)
              setCurrentPage('shellUpload')
            }}
            onBackfillVideo={(album) => {
              const firstVideo = (album.videos || [])[0]
              setEditingVideo({
                ...(firstVideo || {}),
                title: firstVideo?.title || `第1集`,
                cover: firstVideo?.cover || '',
                album: album.title,
                albumTitle: album.title,
                albumVideos: album.videos || [],
              })
              setVideoEditMode('backfill')
              setVideoEditReturn('content')
              setCurrentPage('videoEdit')
            }}
          />
        ) : currentPage === 'agent' ? (
          <AgentWorkspacePage entry={agentEntry} entryPrompt={agentPrompt} conversationSignal={agentConversationSignal} onPromptConsumed={() => setAgentPrompt('')} onConversationChange={setAgentConversationActive} />
        ) : currentPage === 'home' ? (
          <HomePage
            onOpenAgent={openAgentWorkspace}
            onPublish={() => {
              setPublishType('album')
              setCurrentPage('upload')
            }}
            onOpenRevenue={() => setCurrentPage('revenueData')}
            onOpenTaskCenter={() => setCurrentPage('taskCenter')}
          />
        ) : currentPage === 'accountData' ? (
          <AccountDataPage
            onViewAllAlbums={() => setCurrentPage('content')}
            onOpenAlbum={(row) => openAlbumDetail({ title: row.title, cover: row.cover })}
          />
        ) : currentPage === 'albumData' ? (
          <AlbumDataPage onSwitchAlbum={() => setCurrentPage('content')} />
        ) : currentPage === 'revenueData' ? (
          <RevenueDataPage onGoContent={() => setCurrentPage('content')} />
        ) : currentPage === 'settlement' ? (
          <SettlementPage />
        ) : currentPage === 'activity' ? (
          <ActivityPage />
        ) : currentPage === 'taskCenter' ? (
          <TaskCenterPage />
        ) : currentPage === 'collection' ? (
          <CollectionPage />
        ) : currentPage === 'ipWorld' ? (
          <IPWorldPage />
        ) : currentPage === 'newVersion' ? (
          <NewVersionPage onBack={() => openAgentWorkspace()} />
        ) : (
          <UploadPage
            publishType={publishType}
            onCreateAlbum={() => setPublishType('album')}
            onPublishSelfMedia={() => setCurrentPage('selfMediaAlbum')}
            onBack={() => setCurrentPage('content')}
          />
        )}
      </CreatorLayout>
    </AgentProvider>
  )
}

export default App
