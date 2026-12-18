import React from 'react'
import './Header.css'

/**
 * 顶部栏：品牌 / 项目切换 / 积分 / 通知 / 用户。
 * 对话态平台 logo 与项目空间占据最左侧，顶部不放总导航或工作区切换 tab。
 * 「首页」入口下沉到工作台对话区面包屑。
 */
function Header({ onToggleSidebar, sidebarCollapsed, onOpenAssistant, hideSidebar = false }) {
  return (
    <header className="header">
      <div className="header-left">
        {!hideSidebar && <button
          type="button"
          className="header-collapse"
          onClick={() => onToggleSidebar?.()}
          aria-label={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
          title={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="1.5" y="2.5" width="13" height="11" rx="2" stroke="currentColor" strokeWidth="1.2" />
            <line x1="6" y1="2.5" x2="6" y2="13.5" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>}

        <div className="header-brand">
          <img src="/images/creator-platform-logo.png" alt="腾讯视频" className="brand-logo-img" width="600" height="72" />
        </div>

        <img src="/assets/home/icons/project-icon.png" alt="漫剧创作" className="header-project-logo" />

        <div className="header-project">
          <svg className="project-icon-svg" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="1" y="3" width="14" height="10" rx="2" stroke="#666" strokeWidth="1.2" fill="none" />
            <rect x="4" y="6" width="4" height="3" rx="0.5" fill="#666" />
            <line x1="10" y1="7" x2="13" y2="7" stroke="#666" strokeWidth="1" strokeLinecap="round" />
            <line x1="10" y1="9.5" x2="13" y2="9.5" stroke="#666" strokeWidth="1" strokeLinecap="round" />
          </svg>
          <span className="project-text">漫剧创作（火龙漫剧）</span>
          <svg className="project-arrow-svg" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M3 5L6 8L9 5" stroke="#999" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

      </div>

      <div className="header-right">
        {onOpenAssistant && (
          <button type="button" className="global-agent-fab" onClick={onOpenAssistant} aria-label="打开智能助手" title="小火龙智能助手">
            <img src="/assets/creator-mascot.png" alt="" width="36" height="25" />
            <span>小火龙</span>
          </button>
        )}
        <button type="button" className="header-points" title="我的积分">
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M7.6 1L3 8h3l-.6 5L11 6H7.8L7.6 1z" fill="currentColor" />
          </svg>
          <span>240 积分</span>
        </button>

        <div className="header-notice" role="button" tabIndex={0} aria-label="通知">
          <div className="notice-icon-wrapper">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M9 2C6.5 2 4.5 4 4.5 6.5V9.5L3.5 11.5H14.5L13.5 9.5V6.5C13.5 4 11.5 2 9 2Z" stroke="#666" strokeWidth="1.2" fill="none" />
              <path d="M7.5 14C7.5 14.8 8.2 15.5 9 15.5C9.8 15.5 10.5 14.8 10.5 14" stroke="#666" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <span className="notice-dot" />
          </div>
          <span className="notice-text">审核不通过</span>
        </div>

        <div className="header-user">
          <img src="/assets/home/avatars/avatar-logo.jpg" alt="卷卷宝" className="user-avatar" />
          <span className="user-name">卷卷宝</span>
        </div>
      </div>
    </header>
  )
}

export default Header
