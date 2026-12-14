import React, { useState } from 'react'
import './ChallengeZone.css'

const challenges = [
  {
    id: 1,
    category: '娱乐',
    title: '漫剧爆款计划·第2期',
    subtitle: '爆梗不停，打造下一部人气漫剧',
    views: '720万',
    reward: '5.5万现金 + 千万流量',
    daysRemaining: 4,
    status: 'ongoing',
    cover: '/assets/home/covers/cover_2.jpg',
    detailImage: '/assets/challenges/summer-special.png',
    participated: true,
  },
  {
    id: 2,
    category: '动漫',
    title: '新春2创作激励计划·第1期',
    subtitle: '这一刀，由你来剪！',
    views: '692.66万',
    reward: '夺取人气榜，万元奖励等你拿',
    daysRemaining: 20,
    status: 'ongoing',
    cover: '/assets/home/covers/cover_5.jpg',
    detailImage: '/assets/challenges/zhanshen-plan.png',
    participated: false,
  },
  {
    id: 3,
    category: '游戏',
    title: '秋日漫剧故事创作营·第1期',
    subtitle: '解锁漫剧新玩法，讲出你的热血故事',
    views: '706.46万',
    reward: '优质作品专属曝光，最高万元大礼',
    daysRemaining: 0,
    status: 'ended',
    cover: '/assets/home/covers/cover_8.jpg',
    detailImage: '/assets/challenges/entertainment-plan.png',
    participated: true,
  },
  {
    id: 4,
    category: '短剧',
    title: 'AI漫剧创作季·第1期',
    subtitle: 'AI赋能创作季，邀请有创意的你一起共创',
    views: '677.88万',
    reward: '9万现金 + 千万流量，等你共创',
    daysRemaining: 15,
    status: 'ongoing',
    cover: '/assets/home/covers/cover_10.jpg',
    detailImage: '/assets/challenges/ai-season.png',
    participated: false,
  },
]

function ChallengeZone({ onSubmit }) {
  const [onlyParticipated, setOnlyParticipated] = useState(false)
  const [activeChallenge, setActiveChallenge] = useState(null)

  const visibleChallenges = onlyParticipated
    ? challenges.filter((item) => item.participated)
    : challenges

  return (
    <>
    <section className="challenge-zone">
      <div className="challenge-header">
        <div className="challenge-heading">
          <h3>挑战赛专区</h3>
          <span>参与主题创作，赢现金奖励与平台流量</span>
        </div>
        <button
          type="button"
          className={`challenge-mine ${onlyParticipated ? 'active' : ''}`}
          onClick={() => setOnlyParticipated((value) => !value)}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M3.5 13C3.8 10.6 5.5 9.2 8 9.2C10.5 9.2 12.2 10.6 12.5 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          我参与的
        </button>
      </div>

      {visibleChallenges.length > 0 ? (
        <div className="challenge-grid">
          {visibleChallenges.map((item) => (
            <article className="challenge-item" key={item.id}>
              <button
                type="button"
                className="challenge-cover-wrap challenge-detail-trigger"
                onClick={() => setActiveChallenge(item)}
                aria-label={`查看${item.title}活动介绍`}
              >
                <img className="challenge-cover" src={item.cover} alt="" />
                {item.participated && <span className="challenge-joined">已参与</span>}
              </button>
              <div className="challenge-info">
                <div className="challenge-title-line">
                  <button type="button" className="challenge-title-button" onClick={() => setActiveChallenge(item)}>{item.title}</button>
                </div>
                <p className="challenge-subtitle">{item.subtitle}</p>
                <div className="challenge-views">
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <circle cx="7" cy="7" r="5.3" stroke="currentColor" strokeWidth="1.1" />
                    <path d="M5.8 4.9L9 7L5.8 9.1V4.9Z" fill="currentColor" />
                  </svg>
                  {item.views}
                </div>
                <div className="challenge-reward"><b>奖励：</b>{item.reward}</div>
                <div className={`challenge-deadline ${item.status === 'ended' ? 'ended' : ''}`}>
                  {onlyParticipated
                    ? (item.status === 'ended' ? '已结束' : '进行中')
                    : (item.status === 'ended' ? '已结束' : `离结束还有${item.daysRemaining}天`)}
                </div>
              </div>

              {item.status === 'ongoing' && (
                <button
                  type="button"
                  className="challenge-action challenge-submit"
                  onClick={(event) => {
                    event.stopPropagation()
                    onSubmit?.(item)
                  }}
                >
                  投稿
                </button>
              )}
              {onlyParticipated && item.status === 'ended' && (
                <button type="button" className="challenge-action challenge-awards">查看获奖名单</button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="challenge-empty">当前分类暂无已参与活动</div>
      )}
    </section>

    {activeChallenge && (
      <div className="challenge-drawer-mask" onClick={() => setActiveChallenge(null)}>
        <aside className="challenge-drawer" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="challenge-drawer-close"
            onClick={() => setActiveChallenge(null)}
            aria-label="关闭活动介绍"
          >
            ×
          </button>
          <div className="challenge-drawer-scroll">
            <img
              className="challenge-drawer-poster"
              src={activeChallenge.detailImage}
              alt={`${activeChallenge.title}活动介绍`}
            />
          </div>
          {activeChallenge.status === 'ongoing' && (
            <div className="challenge-drawer-footer">
              <button
                type="button"
                onClick={() => {
                  setActiveChallenge(null)
                  onSubmit?.(activeChallenge)
                }}
              >
                立即投稿
              </button>
            </div>
          )}
        </aside>
      </div>
    )}
    </>
  )
}

export default ChallengeZone
