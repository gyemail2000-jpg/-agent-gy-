import React from 'react'
import './NoticeCard.css'

const notices = [
  {
    id: 1,
    text: '【重磅首发】火龙个人创作者扶持计划升级：专属曝光 + 算力补贴 + 催更加成三轨并行！立即传作品参与>>',
    date: '08-13',
  },
  {
    id: 2,
    text: '【功能上新】剧壳功能正式上线：先创建剧壳再上传视频，专辑发布更灵活，审核期间也可传片>>',
    date: '09-01',
  },
  {
    id: 3,
    text: '【限时活动】催更任务周奖励翻倍：完成每周催更任务，workrally 积分翻倍领，算力补贴拿到手软>>',
    date: '09-03',
  },
]

function NoticeCard() {
  return (
    <div className="notice-card">
      <div className="notice-header">
        <h3 className="notice-title">最新公告</h3>
        <span className="notice-more">更多 ›</span>
      </div>
      <div className="notice-list">
        {notices.map((notice) => (
          <div className="notice-item" key={notice.id}>
            <span className="notice-dot"></span>
            <span className="notice-text">{notice.text}</span>
            <span className="notice-date">{notice.date}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default NoticeCard
