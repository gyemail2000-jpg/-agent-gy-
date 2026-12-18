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
  cooperation: 'M9 15.2 3.8 10a3.6 3.6 0 0 1 5.2-5 3.6 3.6 0 0 1 5.2 5L9 15.2Z',
  data: 'M3 3.5h12v11H3zM5.5 11.5l2.5-2.5 2 1.5 3-3.5',
}

function Icon({ name }) {
  return (
    <svg className="sidebar-svg-icon" width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d={ICONS[name] || ICONS.home} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

/**
 * 左侧栏：创作（首页、IP 世界）+ 精简后的功能页面导航。
 * 功能页面只保留内容管理、数据管理、收益管理、账号管理与更多合作五组入口。
 */
function Sidebar({
  activePage,
  collapsed,
  onContent,
  onPublish,
  onPublishSelfMedia,
  onLegacyHome,
  onOpenAgent,
  onOpenIPWorld,
  onRevenueData,
  onSettlement,
  onAccountData,
  onAlbumData,
}) {
  const [publishOpen, setPublishOpen] = useState(false)
  const [expandedItems, setExpandedItems] = useState(['data', 'finance', 'account'])

  const activeKey = (() => {
    const map = {
      agent: 'agentHome',
      ipWorld: 'world',
      content: 'album',
      accountData: 'accountData',
      albumData: 'albumData',
      revenueData: 'revenue',
      settlement: 'settle',
    }
    return map[activePage] || ''
  })()

  useEffect(() => {
    if (activePage === 'revenueData' || activePage === 'settlement') {
      setExpandedItems((prev) => (prev.includes('finance') ? prev : [...prev, 'finance']))
    }
    if (activePage === 'accountData' || activePage === 'albumData') {
      setExpandedItems((prev) => (prev.includes('data') ? prev : [...prev, 'data']))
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
        { key: 'agentHome', label: '首页', icon: 'home', onClick: onOpenAgent },
        { key: 'world', label: 'IP 世界', icon: 'world', onClick: onOpenIPWorld },
      ],
    },
    { id: 'content', single: true, key: 'album', label: '内容管理', icon: 'album', onClick: onContent },
    {
      id: 'data',
      title: '数据管理',
      icon: 'data',
      expandable: true,
      items: [
        { key: 'accountData', label: '账号数据', onClick: onAccountData },
        { key: 'albumData', label: '专辑数据', onClick: onAlbumData },
      ],
    },
    {
      id: 'finance',
      title: '收益管理',
      icon: 'revenue',
      expandable: true,
      items: [
        { key: 'revenue', label: '收益数据', onClick: onRevenueData },
        { key: 'settle', label: '结算管理', onClick: onSettlement },
      ],
    },
    {
      id: 'account',
      title: '账号管理',
      icon: 'account',
      expandable: true,
      items: [
        { key: 'auth', label: '官方认证' },
        { key: 'setting', label: '账号设置' },
      ],
    },
    { id: 'cooperation', single: true, key: 'cooperation', label: '更多合作', icon: 'cooperation' },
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
          if (group.single) return (
            <div className="sidebar-group" key={group.id}>
              <button
                type="button"
                className={`sidebar-item${activeKey === group.key ? ' active' : ''}`}
                title={group.label} aria-label={group.label}
                aria-current={activeKey === group.key ? 'page' : undefined}
                onClick={group.onClick}
              >
                <Icon name={group.icon} />
                <span className="sidebar-label">{group.label}</span>
              </button>
            </div>
          )
          const open = collapsed || !group.expandable || expandedItems.includes(group.id)
          return (
            <div className="sidebar-group" key={group.id}>
              <div
                className={`sidebar-group-title${group.expandable ? ' is-toggle has-icon' : ''}`}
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
                <span className="sidebar-group-label">
                  {group.icon && <Icon name={group.icon} />}
                  <span>{group.title}</span>
                </span>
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
                  className={`sidebar-item${group.expandable ? ' is-sub' : ''}${activeKey === item.key ? ' active' : ''}`}
                  title={item.label} aria-label={item.label}
                  aria-current={activeKey === item.key ? 'page' : undefined}
                  onClick={item.onClick}
                >
                  {item.icon && <Icon name={item.icon} />}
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
