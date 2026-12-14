import React, { useEffect, useState } from 'react'
import Header from '../components/Header'
import Sidebar from '../components/Sidebar'
import FloatToolbar from '../components/FloatToolbar'
import { GlobalAgentPanel, useAgent } from '../features/creator-agent'

const COLLAPSE_KEY = 'creator.sidebar.collapsed.v1'

function CreatorLayout({ activePage, conversationActive = false, children, onContent, onVideo, onHome, onLegacyHome, onOpenAgent, onOpenIPWorld, onPublish, onPublishSelfMedia, onRevenueData, onSettlement, onActivity, onTaskCenter }) {
  const { open, setOpen } = useAgent()
  const hideAssistantTools = activePage === 'agent' || activePage === 'newVersion'
  // 手机上的选题卡也沿用对话页的紧凑导航，不覆盖桌面端的折叠偏好。
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 540px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 540px)')
    const resize = () => setNarrow(media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  const compactNavigation = narrow || (activePage === 'agent' && conversationActive)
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
    <div className={`app page-${activePage}${collapsed ? ' sidebar-collapsed' : ''}${open && !hideAssistantTools ? ' has-agent-open' : ''}`}>
      <Header
        sidebarCollapsed={collapsed}
        onToggleSidebar={toggleSidebar}
        onOpenAssistant={hideAssistantTools || open ? undefined : () => setOpen(true)}
      />

      <div className="main-wrapper">
        {activePage !== 'newVersion' && (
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
            onActivity={onActivity}
            onTaskCenter={onTaskCenter}
          />
        )}

        <main className="content-wrapper">
          {children}
        </main>
      </div>

      {!hideAssistantTools && <GlobalAgentPanel supportActions={<FloatToolbar />} />}
    </div>
  )
}

export default CreatorLayout
