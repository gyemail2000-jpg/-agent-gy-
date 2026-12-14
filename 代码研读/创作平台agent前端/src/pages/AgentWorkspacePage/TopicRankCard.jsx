import React from 'react'
import { TOPIC_TABS, TOPIC_TAG_CLASS, topicsOfTab } from './topicRankData'
import './TopicRankCard.css'

export default function TopicRankCard({ message, update, onPick, busy }) {
  const tab = TOPIC_TABS.includes(message.topicTab) ? message.topicTab : '用户想看'
  const pages = topicsOfTab(tab)
  const page = Math.min(Math.max(1, message.topicPage || 1), pages.length)
  const rows = pages[page - 1]
  const half = Math.ceil(rows.length / 2)
  const columns = [rows.slice(0, half), rows.slice(half)]
  const selectTab = (name) => update({ topicTab: name, topicPage: 1 })
  const turn = (next) => update({ topicPage: Math.min(Math.max(1, next), pages.length) })
  const rankOf = (item) => (page - 1) * 12 + rows.indexOf(item) + 1

  return (
    <>
      <div className="aw-topic-tabs" role="group" aria-label="选题热搜分类">
        {TOPIC_TABS.map((name) => <button key={name} type="button" aria-pressed={tab === name} onClick={() => selectTab(name)}>{name}</button>)}
      </div>
      <div className="aw-topic-cols">
        {columns.map((column, columnIndex) => (
          <div className="aw-topic-col" key={columnIndex}>
            {column.map((item) => <button type="button" className="aw-topic-row" key={item.id} disabled={busy} title={`${item.title} · 受众：${item.audience} · ${item.expect} 万人期待`} onClick={() => onPick(item)}>
              <em className={rankOf(item) <= 3 ? `is-top is-top-${rankOf(item)}` : ''}>{rankOf(item)}</em>
              <span>{item.badge && <i className={`aw-topic-tag ${TOPIC_TAG_CLASS[item.badge]}`}>{item.badge}</i>}{item.title}</span>
              <small>{item.expect} 万人期待</small>
            </button>)}
          </div>
        ))}
        {!rows.length && <p className="aw-card-note">暂无相关方向</p>}
      </div>
      <div className="aw-topic-pager">
        <span>共 {pages.reduce((total, list) => total + list.length, 0)} 个方向</span>
        <div>
          <button type="button" aria-label="上一页" disabled={page === 1} onClick={() => turn(page - 1)}>‹</button>
          <span>{page} / {pages.length}</span>
          <button type="button" aria-label="下一页" disabled={page === pages.length} onClick={() => turn(page + 1)}>›</button>
        </div>
      </div>
    </>
  )
}
