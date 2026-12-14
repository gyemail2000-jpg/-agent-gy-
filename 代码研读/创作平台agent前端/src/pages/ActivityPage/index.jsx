import React, { useState } from 'react'
import './ActivityPage.css'

const ZONES = [
  { key: 'huolong', label: '火龙漫剧征稿专区' },
  { key: 'tencent', label: '腾讯视频征稿专区' },
]

const ACTIVITIES = [
  {
    id: 1,
    zone: 'huolong',
    category: '娱乐',
    title: '播客新势力计划第九季-第1期',
    desc: '播客新势力计划第九季，邀请各位创作者一起共创',
    views: '705.73万',
    reward: '3.5万现金+千万流量，等你共创',
    daysRemaining: 5,
    cover: '/assets/home/covers/cover_2.jpg',
    participated: true,
  },
  {
    id: 2,
    zone: 'huolong',
    category: '游戏',
    title: '秋日游戏故事创作营-第2期',
    desc: '腾讯视频 #秋日游戏故事创作营#第2期 正式开启！解锁游戏导演模式，用游戏讲述你的故事',
    views: '680万',
    reward: '征集优质专辑，赢取万元大奖！',
    daysRemaining: 10,
    cover: '/assets/home/covers/cover_8.jpg',
    participated: false,
  },
  {
    id: 3,
    zone: 'huolong',
    category: '娱乐',
    title: '秋季特刊-短剧专辑-第1期',
    desc: '热爱短剧创作的朋友们，快来参与吧~',
    views: '654.41万',
    reward: '3.5万现金+千万流量，等你共创',
    daysRemaining: 3,
    cover: '/assets/home/covers/cover_5.jpg',
    participated: true,
  },
  {
    id: 4,
    zone: 'huolong',
    category: '娱乐',
    title: '电影追光计划-第1期',
    desc: '光遇流转，佳作不断。欣赏「点亮」系列短片上新，经典影视重塑，无论是星河映照还是人间烟火，都值得被镜头记录',
    views: '527.85万',
    reward: '参与征稿活动，丰富奖金等你来拿',
    daysRemaining: 6,
    cover: '/assets/home/covers/cover_3.jpg',
    participated: false,
  },
  {
    id: 5,
    zone: 'tencent',
    category: '娱乐',
    title: 'AI短剧节目创作季-第1期',
    desc: 'AI短剧节目创作季，邀请各位创作者一起共创',
    views: '692.39万',
    reward: '9万现金+千万流量，等你共创',
    daysRemaining: 17,
    cover: '/assets/home/covers/cover_10.jpg',
    participated: true,
  },
  {
    id: 6,
    zone: 'tencent',
    category: '生活',
    title: '秋日竞技场-第1期',
    desc: '秋日竞技赛，体会强强联合的快乐~参与征稿活动，赢取万元大奖',
    views: '667.59万',
    reward: '参与征稿活动，赢取万元大奖',
    daysRemaining: 7,
    cover: '/assets/home/covers/cover_6.jpg',
    participated: false,
  },
  {
    id: 7,
    zone: 'tencent',
    category: '游戏',
    title: '秋日趣味竞技创作营-第2期',
    desc: '腾讯视频 #秋日趣味竞技创作营#第2期 正式开启！解锁你的游戏高光镜头',
    views: '641.02万',
    reward: '征集优质作品，赢取万元大礼！',
    daysRemaining: 7,
    cover: '/assets/home/covers/cover_7.jpg',
    participated: false,
  },
  {
    id: 8,
    zone: 'tencent',
    category: '动漫',
    title: '诛仙二创集结令-第1期',
    desc: '十载红蓝，共创诛仙',
    views: '600.24万',
    reward: '二创挑战，瓜分万元奖金！',
    daysRemaining: 19,
    cover: '/assets/home/covers/cover_1.jpg',
    participated: true,
  },
]

function ActivityPage() {
  const [zone, setZone] = useState('huolong')
  const [onlyMine, setOnlyMine] = useState(false)

  const list = ACTIVITIES.filter((item) => item.zone === zone)
    .filter((item) => !onlyMine || item.participated)

  return (
    <div className="activity-page">
      {/* 专区 tab */}
      <div className="activity-zone-tabs">
        {ZONES.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`activity-zone-tab ${zone === item.key ? 'active' : ''}`}
            onClick={() => setZone(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 筛选 */}
      <div className="activity-toolbar">
        <button
          type="button"
          className={`activity-mine ${onlyMine ? 'active' : ''}`}
          onClick={() => setOnlyMine((value) => !value)}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M3.5 13C3.8 10.6 5.5 9.2 8 9.2C10.5 9.2 12.2 10.6 12.5 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          我参与的
        </button>
      </div>

      {/* 活动列表 */}
      {list.length > 0 ? (
        <div className="activity-grid">
          {list.map((item) => (
            <article className="activity-card" key={item.id}>
              <div className="activity-card-cover">
                <img src={item.cover} alt={item.title} />
                {item.participated && <span className="activity-joined">已参与</span>}
              </div>
              <div className="activity-card-body">
                <span className={`activity-tag tag-${item.category}`}>{item.category}</span>
                <h3 className="activity-card-title">{item.title}</h3>
                <p className="activity-card-desc">{item.desc}</p>
                <div className="activity-card-views">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <circle cx="7" cy="7" r="5.3" stroke="currentColor" strokeWidth="1.1" />
                    <path d="M5.8 4.9L9 7L5.8 9.1V4.9Z" fill="currentColor" />
                  </svg>
                  {item.views}
                </div>
                <p className="activity-card-reward"><b>奖励：</b>{item.reward}</p>
                <p className="activity-card-deadline">离结束还有{item.daysRemaining}天</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="activity-empty">当前分类暂无活动</div>
      )}
    </div>
  )
}

export default ActivityPage
