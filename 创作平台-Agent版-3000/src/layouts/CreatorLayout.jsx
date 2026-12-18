import React, { useEffect, useState } from 'react'
import Header from '../components/Header'
import Sidebar from '../components/Sidebar'
import FloatToolbar from '../components/FloatToolbar'
import AgentFab from '../components/AgentFab'
import { GlobalAgentPanel, useAgent } from '../features/creator-agent'

const COLLAPSE_KEY = 'creator.sidebar.collapsed.v1'

function CreatorLayout({ activePage, pageKey, conversationActive = false, children, onContent, onVideo, onHome, onLegacyHome, onOpenAgent, onOpenAgentConversation, onOpenIPWorld, onPublish, onPublishSelfMedia, onRevenueData, onSettlement, onAccountData, onAlbumData, onActivity, onTaskCenter }) {
  const { open, setOpen } = useAgent()
  const hideAssistantTools = activePage === 'agent' || activePage === 'newVersion'
  // 功能页面默认展开 Agent 常驻侧边栏（含专辑详情页），进入 Agent 主页面时自动收起，不与主页面并存。
  // pageKey 用真实路由值：activePage 会把专辑详情映射成 content，仅靠它无法感知切页。
  useEffect(() => { setOpen(!hideAssistantTools) }, [hideAssistantTools, pageKey, setOpen])
  // 进入对话后平台侧栏让位给工作台自己的任务栏；未进入对话的起始页只保留平台侧栏。
  const showAgentRail = activePage === 'agent' && conversationActive
  // 手机上的选题卡也沿用对话页的紧凑导航，不覆盖桌面端的折叠偏好。
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 540px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 540px)')
    const resize = () => setNarrow(media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  const compactNavigation = narrow
  const [conversationSidebarCollapsed, setConversationSidebarCollapsed] = useState(true)
  useEffect(() => {
    setConversationSidebarCollapsed(true)
  }, [compactNavigation, activePage])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(COLLAPSE_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, sidebarCollapsed ? '1' : '0')
    } catch {
      // 隐私模式下忽略写入失败
    }
  }, [sidebarCollapsed])

  const collapsed = compactNavigation ? conversationSidebarCollapsed : sidebarCollapsed
  const toggleSidebar = () => {
    const setCollapsed = compactNavigation ? setConversationSidebarCollapsed : setSidebarCollapsed
    setCollapsed((value) => !value)
  }

  return (
    <div className={`app page-${activePage}${collapsed ? ' sidebar-collapsed' : ''}${open && !hideAssistantTools ? ' has-agent-open' : ''}${showAgentRail ? ' agent-conversation' : ''}`}>
      <Header
        sidebarCollapsed={collapsed}
        onToggleSidebar={toggleSidebar}
        hideSidebar={showAgentRail}
        onOpenAssistant={hideAssistantTools || open ? undefined : () => setOpen(true)}
      />

      <div className="main-wrapper">
        {activePage !== 'newVersion' && !showAgentRail && (
          <Sidebar
            activePage={activePage}
            collapsed={collapsed}
            onContent={onContent}
            onVideo={onVideo}
            onPublish={onPublish}
            onPublishSelfMedia={onPublishSelfMedia}
            onHome={onHome}
            onLegacyHome={onLegacyHome}
            onOpenAgent={onOpenAgent}
            onOpenIPWorld={onOpenIPWorld}
            onRevenueData={onRevenueData}
            onSettlement={onSettlement}
            onAccountData={onAccountData}
            onAlbumData={onAlbumData}
            onActivity={onActivity}
            onTaskCenter={onTaskCenter}
          />
        )}

        <main className="content-wrapper">
          {children}
        </main>

        {/* 功能页面：面板嵌入主内容右侧，与专辑列表并排，不用浮层覆盖 */}
        {!hideAssistantTools && (
          <GlobalAgentPanel
            supportActions={<FloatToolbar />}
            onJumpToAgent={() => {
              setOpen(false)
              onOpenAgent?.()
            }}
            onOpenAgentConversation={() => {
              setOpen(false)
              onOpenAgentConversation?.()
            }}
          />
        )}
      </div>

      {!hideAssistantTools && !open && <AgentFab />}
    </div>
  )
}

export default CreatorLayout
