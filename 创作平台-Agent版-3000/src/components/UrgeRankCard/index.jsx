import React from 'react'
import './UrgeRankCard.css'

const rankData = [
  { rank: 1, title: '全民转职：我即是天灾', author: '极限幻境', count: '104.45万', trend: '-', avatarBg: 'linear-gradient(135deg,#FFD666,#FAAD14)', avatarText: '天' },
  { rank: 2, title: '重生后我成了仙尊', author: '河马剧场', count: '30.91万', trend: '-', avatarBg: 'linear-gradient(135deg,#FF7875,#F5222D)', avatarText: '仙' },
  { rank: 3, title: '开局觉醒满级系统', author: '不仅文化', count: '338.59万', trend: '-', avatarBg: 'linear-gradient(135deg,#595959,#1F1F1F)', avatarText: '满' },
  { rank: 4, title: '我的弟子遍布诸天', author: '抖漫工作室', count: '89.91万', trend: '+1', avatarBg: 'linear-gradient(135deg,#597EF7,#2F54EB)', avatarText: '诸' },
  { rank: 5, title: '这一世我要当至尊', author: '奇想超长漫', count: '317.09万', trend: '-1', avatarBg: 'linear-gradient(135deg,#FF9C6E,#FA541C)', avatarText: '尊' },
  { rank: 6, title: '魔法鹅的异世界冒险', author: '阅文动漫魔法鹅', count: '40.98万', trend: '-', avatarBg: 'linear-gradient(135deg,#FFC069,#FA8C16)', avatarText: '魔' },
  { rank: 7, title: '龙族：重启命运之门', author: '多拉格文化', count: '3.82万', trend: 'new', avatarBg: 'linear-gradient(135deg,#B37FEB,#722ED1)', avatarText: '龙' },
  { rank: 8, title: '末世超级系统', author: '阅文动漫', count: '383.35万', trend: '+1', avatarBg: 'linear-gradient(135deg,#69C0FF,#1890FF)', avatarText: '末' },
  { rank: 9, title: '星灵王座', author: '星灵动漫', count: '314.98万', trend: '-2', avatarBg: 'linear-gradient(135deg,#FF85C0,#EB2F96)', avatarText: '星' },
  { rank: 10, title: '大奉打更人', author: '阅文动漫鹅', count: '458.61万', trend: '-2', avatarBg: 'linear-gradient(135deg,#5CDBD3,#13C2C2)', avatarText: '奉' },
  { rank: 11, title: '我在末日搬金砖', author: '漫酱制作所', count: '276.33万', trend: '-1', avatarBg: 'linear-gradient(135deg,#95DE64,#52C41A)', avatarText: '砖' },
  { rank: 12, title: '史上最强炼体老祖', author: '快看动漫', count: '251.08万', trend: '+2', avatarBg: 'linear-gradient(135deg,#FFE58F,#FAAD14)', avatarText: '炼' },
  { rank: 13, title: '星辰变：逆天改命', author: '星辰文化', count: '233.45万', trend: '-', avatarBg: 'linear-gradient(135deg,#85A5FF,#2F54EB)', avatarText: '辰' },
  { rank: 14, title: '青柠味的夏天', author: '青柠动漫', count: '198.77万', trend: '+1', avatarBg: 'linear-gradient(135deg,#B7EB8F,#389E0D)', avatarText: '柠' },
  { rank: 15, title: '白夜追凶录', author: '白夜工作室', count: '176.02万', trend: 'new', avatarBg: 'linear-gradient(135deg,#8C8C8C,#434343)', avatarText: '夜' },
]

const trendClassMap = {
  '+': 'up',
  '-': 'down',
  'n': 'new',
}

function getTrendClass(trend) {
  if (trend === 'new') return 'new'
  if (trend.startsWith('+')) return 'up'
  if (trend.startsWith('-') && trend !== '-') return 'down'
  return 'flat'
}

function UrgeRankCard() {
  return (
    <div className="urge-rank-card">
      <div className="urge-rank-header">
        <h3 className="urge-rank-title">
          催更榜
          <span className="urge-rank-dimension">按作品</span>
          <span className="urge-rank-help">?</span>
        </h3>
        <span className="urge-rank-more">更多 ›</span>
      </div>
      <div className="urge-rank-list">
        {rankData.map((item) => (
          <div className="urge-rank-row" key={item.rank}>
            <div className="urge-rank-pos">
              {item.rank <= 3 ? (
                <CrownIcon rank={item.rank} />
              ) : (
                <span className="urge-rank-num">{item.rank}</span>
              )}
              <span className={`urge-rank-trend ${getTrendClass(item.trend)}`}>{item.trend}</span>
            </div>
            <img
              className="urge-rank-cover"
              src={`/assets/home/covers/cover_${((item.rank - 1) % 10) + 1}.jpg`}
              alt=""
            />
            <div className="urge-rank-content">
              <span className="urge-rank-work">{item.title}</span>
              <span className="urge-rank-author">{item.author}</span>
            </div>
            <span className="urge-rank-count">
              <BellIcon />
              {item.count}催更
            </span>
          </div>
        ))}
      </div>

      {/* 我的排名 */}
      <div className="urge-rank-mine">
        <div className="urge-mine-row">
          <div className="urge-mine-label">我的排名</div>
          <div className="urge-mine-value">第 28 名</div>
          <span className="urge-mine-count">
            <BellIcon />
            23人催更
          </span>
        </div>
        <div className="urge-mine-tip">距第 15 名还差 154 人催更，再更新 2 集预计可冲榜</div>
      </div>
    </div>
  )
}

function CrownIcon({ rank }) {
  const colors = {
    1: ['#FFE58F', '#FAAD14'],
    2: ['#E8E8E8', '#8C8C8C'],
    3: ['#FFD591', '#D46B08'],
  }
  const [light, dark] = colors[rank]
  return (
    <svg className="urge-rank-crown" width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M2.5 6L6 9L10 3.5L14 9L17.5 6L16 14H4L2.5 6Z" fill={dark} />
      <path d="M10 3.5L12.5 6.5L10 8L7.5 6.5L10 3.5Z" fill={light} />
      <rect x="4" y="15" width="12" height="1.6" rx="0.8" fill={dark} />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1.5C4.5 1.5 2.5 3.5 2.5 6V9.5L1.5 11.5H12.5L11.5 9.5V6C11.5 3.5 9.5 1.5 7 1.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 11.5C5.5 12.3 6.2 13 7 13C7.8 13 8.5 12.3 8.5 11.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export default UrgeRankCard
