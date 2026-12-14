import React, { useEffect, useState } from 'react'
import { SHOW_PUBLISH_ALBUM_ENTRY } from '../../config/demoFlags'
import './Sidebar.css'

const ICONS = {
  legacy: 'M7.5 3.5 3 8l4.5 4.5M3.5 8h7.8a4 4 0 0 1 4 4v2',
  home: 'M3 7.5L9 3L15 7.5V15H11V11H7V15H3V7.5Z',
  agent: 'M4 13.5V8a5 5 0 0 1 10 0v5.5M4 10.5h10M7 16v-2M11 16v-2',
  world: 'M9 2.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM2.8 9h12.4M9 2.5c3 3 3 10 0 13M9 2.5c-3 3-3 10 0 13',
  album: 'M3 2.5h12v13H3zM6 6h6M6 9h6M6 12h4',
  video: 'M2.5 5.5h13v8h-13zM6 5.5V3.5M11 5.5V3.5M7 8.2l3.5 2-3.5 2z',
  activity: 'M3 7.2V10.8C3 11.3 3.4 11.7 3.9 11.7H5.6L11 14.8V3.2L5.6 6.3H3.9C3.4 6.3 3 6.7 3 7.2ZM13.6 6.8C14.5 7.5 14.5 10.5 13.6 11.2',
  task: 'M2.5 6.5h13v3.5h-13zM3.5 10v5h11v-5M9 6.5V15',
  revenue: 'M9 2.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM9 5.5v7M11.2 7.2c-.6-.7-1.5-1-2.4-.8-1 .2-1.4.9-1.2 1.5.2.7 1.1 1 2 1.2.9.2 1.6.5 1.8 1.2.2.7-.4 1.4-1.4 1.5-.9.2-1.8-.2-2.4-.8',
  settle: 'M2.8 5.5h12.4v8H2.8zM2.8 8.5h12.4M5 11.2h2.5',
  account: 'M2 4.5h14v10H2zM4 7h6M4 10h4',
  auth: 'M9 2.5 3.5 5v4c0 3.6 2.6 5.6 5.5 6.5 2.9-.9 5.5-2.9 5.5-6.5V5L9 2.5ZM7 9l1.6 1.6L11.5 7.5',
  setting: 'M9 6.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2zM9 2.2v1.6M9 14.2v1.6M2.2 9h1.6M14.2 9h1.6M4.2 4.2l1.1 1.1M12.7 12.7l1.1 1.1M13.8 4.2l-1.1 1.1M5.3 12.7l-1.1 1.1',
  cooperation: 'M9 3L10.5 6.5L14.5 7L11.5 9.5L12.5 13.5L9 11.5L5.5 13.5L6.5 9.5L3.5 7L7.5 6.5L9 3Z',
}

function Icon({ name }) {
  return (
    <svg className="sidebar-svg-icon" width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d={ICONS[name] || ICONS.home} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

/**
 * 左侧栏：按「创作 / 内容管理 / 活动中心 / 结算管理 / 账户管理」分组，
 * 与旧版扁平列表相比只重组入口，不删任何功能。
 */
function Sidebar({
  activePage,
  collapsed,
  onContent,
  onVideo,
  onPublish,
  onPublishSelfMedia,
  onHome,
  onLegacyHome,
  onOpenAgent,
  onOpenIPWorld,
  onRevenueData,
  onSettlement,
  onActivity,
  onTaskCenter,
}) {
  const [publishOpen, setPublishOpen] = useState(false)
  const [expandedItems, setExpandedItems] = useState(['resource', 'finance', 'account'])

  const activeKey = (() => {
    const map = {
      agent: 'home',
      ipWorld: 'world',
      content: 'album',
      video: 'video',
      activity: 'activity',
      taskCenter: 'task',
      revenueData: 'revenue',
      settlement: 'settle',
    }
    return map[activePage] || ''
  })()

  useEffect(() => {
    if (activePage === 'revenueData' || activePage === 'settlement') {
      setExpandedItems((prev) => (prev.includes('finance') ? prev : [...prev, 'finance']))
    }
    if (activePage === 'content' || activePage === 'video') {
      setExpandedItems((prev) => (prev.includes('resource') ? prev : [...prev, 'resource']))
    }
  }, [activePage])

  const toggleExpand = (id) => {
    setExpandedItems((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const publish = (type) => {
    setPublishOpen(false)
    if (onPublish) onPublish(type)
  }

  const groups = [
    {
      id: 'create',
      title: '创作',
      items: [
        { key: 'home', label: '首页', icon: 'home', onClick: onOpenAgent || onHome },
        { key: 'world', label: 'IP 世界', icon: 'world', onClick: onOpenIPWorld },
      ],
    },
    {
      id: 'resource',
      title: '内容管理',
      expandable: true,
      items: [
        { key: 'album', label: '专辑管理', icon: 'album', onClick: onContent },
        { key: 'video', label: '视频管理', icon: 'video', onClick: onVideo },
      ],
    },
    {
      id: 'plaza',
      title: '活动中心',
      items: [
        { key: 'activity', label: '征稿活动', icon: 'activity', onClick: onActivity },
        { key: 'task', label: '任务中心', icon: 'task', onClick: onTaskCenter },
      ],
    },
    {
      id: 'finance',
      title: '结算管理',
      expandable: true,
      items: [
        { key: 'revenue', label: '收益数据', icon: 'revenue', onClick: onRevenueData },
        { key: 'settle', label: '结算管理', icon: 'settle', onClick: onSettlement },
      ],
    },
    {
      id: 'account',
      title: '账户管理',
      expandable: true,
      items: [
        { key: 'auth', label: '官方认证', icon: 'auth' },
        { key: 'setting', label: '账号设置', icon: 'setting' },
        { key: 'cooperation', label: '更多合作', icon: 'cooperation' },
      ],
    },
  ]

  return (
    <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`}>
      <div className="publish-btn-wrapper"
        onMouseEnter={() => setPublishOpen(true)}
        onMouseLeave={() => setPublishOpen(false)}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPublishOpen(false) }}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            setPublishOpen(false)
            e.currentTarget.querySelector('.publish-btn').focus()
          }
        }}>
        <button
          type="button"
          className="publish-btn"
          title="发布作品" aria-label="发布作品" aria-expanded={publishOpen}
          onClick={() => {
            if (SHOW_PUBLISH_ALBUM_ENTRY) publish('album')
            else setPublishOpen(true)
          }}
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <span>发布作品</span>
        </button>
        {publishOpen && <div className="publish-dropdown">
          <button type="button" className="publish-dropdown-item" onClick={() => publish('short-video')}>发布短视频</button>
          {SHOW_PUBLISH_ALBUM_ENTRY && (
            <button type="button" className="publish-dropdown-item" onClick={() => publish('album')}>发布专辑</button>
          )}
          <button type="button" className="publish-dropdown-item" onClick={() => publish('collection')}>创建专辑</button>
          <button type="button" className="publish-dropdown-item" onClick={() => { setPublishOpen(false); onPublishSelfMedia?.() }}>发布自媒体专辑</button>
        </div>}
      </div>

      <nav className="sidebar-menu" aria-label="平台导航">
        {groups.map((group) => {
          const open = collapsed || !group.expandable || expandedItems.includes(group.id)
          return (
            <div className="sidebar-group" key={group.id}>
              <div
                className={`sidebar-group-title${group.expandable ? ' is-toggle' : ''}`}
                onClick={group.expandable ? () => toggleExpand(group.id) : undefined}
                role={group.expandable ? 'button' : undefined}
                aria-expanded={group.expandable ? open : undefined}
                tabIndex={group.expandable && !collapsed ? 0 : undefined}
                onKeyDown={e => {
                  if (group.expandable && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    toggleExpand(group.id)
                  }
                }}
              >
                <span>{group.title}</span>
                {group.expandable && (
                  <svg className={`sidebar-group-arrow${open ? ' expanded' : ''}`} width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M4 5L6 7L8 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              {open && group.items.map((item) => (
                <button
                  type="button"
                  key={item.key}
                  className={`sidebar-item${activeKey === item.key ? ' active' : ''}`}
                  title={item.label} aria-label={item.label}
                  aria-current={activeKey === item.key ? 'page' : undefined}
                  onClick={item.onClick}
                >
                  <Icon name={item.icon} />
                  <span className="sidebar-label">{item.label}</span>
                </button>
              ))}
            </div>
          )
        })}
      </nav>
      {activePage !== 'home' && onLegacyHome && (
        <div className="sidebar-bottom">
          <button type="button" className="sidebar-item sidebar-legacy" aria-label="回到旧版" title="回到旧版" onClick={onLegacyHome}>
            <Icon name="legacy" /><span className="sidebar-label">回到旧版</span>
          </button>
        </div>
      )}
    </aside>
  )
}

export default Sidebar
