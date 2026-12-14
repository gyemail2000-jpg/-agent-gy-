import React, { useState } from 'react'
import { AskAssistant, AssistantHelpIcon, useAgentScene } from '../../features/creator-agent'
import './RevenueDataPage.css'

const PLATFORMS = ['火龙漫剧收益', '腾讯视频收益']
const HUOLONG_CATEGORIES = ['全部收益', '流量分成', '活动收益']
const TENCENT_CATEGORIES = ['全部收益', '流量分成', '流量分成-关联正片', '专辑-会员分账', '专辑-单点付费分账', '活动收益']

const huolongAlbumRows = [
  { title: '一纸婚书掀翻侯府', cover: '/assets/home/covers/cover_1.jpg', base: '0.00', active: '0.00', upload: '0.00', total: '0.00' },
  { title: '豪门月嫂她藏了马甲', cover: '/assets/home/covers/cover_2.jpg', base: '0.00', active: '0.00', upload: '0.00', total: '0.00' },
  { title: '末世第一天，我先囤超市', cover: '/assets/home/covers/cover_3.jpg', base: '0.00', active: '0.00', upload: '0.00', total: '0.00' },
  { title: '元婴期大佬重返地球去上学', cover: '/assets/home/covers/cover_4.jpg', base: '0.00', active: '0.00', upload: '0.00', total: '0.00' },
  { title: '重生之我在都市当神医', cover: '/assets/home/covers/cover_5.jpg', base: '0.00', active: '0.00', upload: '0.00', total: '0.00' },
]

const tencentAlbumRows = [
  { title: '元婴期大佬重返地球去上学', cover: '/assets/home/covers/cover_4.jpg', vip: '¥0', flow: '¥0', related: '¥0', paid: '¥0', total: '¥0.00' },
  { title: '穿成炮灰九公主后我摆烂了', cover: '/assets/home/covers/cover_7.jpg', vip: '¥0.00', flow: '¥0.00', related: '¥0', paid: '¥0', total: '¥0.00' },
  { title: '一纸婚书掀翻侯府', cover: '/assets/home/covers/cover_1.jpg', vip: '¥0', flow: '¥0', related: '¥0', paid: '¥0', total: '¥0.00' },
  { title: '全家听见我心声后杀疯了', cover: '/assets/home/covers/cover_8.jpg', vip: '¥0.00', flow: '¥0', related: '¥0', paid: '¥0', total: '¥0.00' },
  { title: '重生九零：小辣妻办厂记', cover: '/assets/home/covers/cover_3.jpg', vip: '¥0', flow: '¥0.00', related: '¥0', paid: '¥0', total: '¥0.00' },
]

const tencentTrendRows = [
  { date: '2026-05-31', amount: '¥0.00', point: 0, flow: '1', playMinutes: '3' },
  { date: '2026-06-01', amount: '¥0.13', point: 0.13, flow: '40', playMinutes: '2' },
  { date: '2026-06-02', amount: '¥0.02', point: 0.02, flow: '32', playMinutes: '1' },
  { date: '2026-06-03', amount: '¥0.15', point: 0.15, flow: '8', playMinutes: '2' },
  { date: '2026-06-04', amount: '¥0.00', point: 0, flow: '3', playMinutes: '1' },
]

// 活动收益统一包含挑战赛活动收益与催更激励收益；上下明细表复用同一数据
// 激励档位：催更激励收益有值，挑战赛收益无值
const challengeRevenueRows = [
  { date: '2026-06', project: '催更激励收益', incentiveTier: '第1档-第4档', amount: '¥8.60' },
  { date: '2026-05', project: '催更激励收益', incentiveTier: '第2档-第3档', amount: '¥3.10' },
  { date: '2026-04', project: '挑战赛一期', incentiveTier: '', amount: '¥4.40' },
  { date: '2026-04', project: '挑战赛二期', incentiveTier: '', amount: '¥3.10' },
  { date: '2026-04', project: '挑战赛三期', incentiveTier: '', amount: '¥2.40' },
  { date: '2026-04', project: '挑战赛四期', incentiveTier: '', amount: '¥1.80' },
  { date: '2026-04', project: '挑战赛五期', incentiveTier: '', amount: '¥1.20' },
]

// 专辑明细按“专辑 × 收益项目”拆行；同一专辑产生多种活动收益时展示多条
const activityAlbumRevenueRows = [
  { title: '一纸婚书掀翻侯府', cover: '/assets/home/covers/cover_1.jpg', project: '催更激励收益', incentiveTier: '第1档', amount: '¥4.80' },
  { title: '一纸婚书掀翻侯府', cover: '/assets/home/covers/cover_1.jpg', project: '挑战赛一期', incentiveTier: '', amount: '¥2.40' },
  { title: '豪门月嫂她藏了马甲', cover: '/assets/home/covers/cover_2.jpg', project: '催更激励收益', incentiveTier: '第2档', amount: '¥3.10' },
  { title: '末世第一天，我先囤超市', cover: '/assets/home/covers/cover_3.jpg', project: '挑战赛二期', incentiveTier: '', amount: '¥3.10' },
  { title: '元婴期大佬重返地球去上学', cover: '/assets/home/covers/cover_4.jpg', project: '挑战赛三期', incentiveTier: '', amount: '¥2.40' },
  { title: '元婴期大佬重返地球去上学', cover: '/assets/home/covers/cover_4.jpg', project: '催更激励收益', incentiveTier: '第3档', amount: '¥1.80' },
  { title: '重生之我在都市当神医', cover: '/assets/home/covers/cover_5.jpg', project: '挑战赛五期', incentiveTier: '', amount: '¥1.20' },
]

const dramaCoverOf = (title) => {
  if (/婚书|侯府/.test(title)) return '/assets/drama-covers/hunshu.png'
  if (/元婴|修仙/.test(title)) return '/assets/drama-covers/xiuxian.png'
  if (/神医/.test(title)) return '/assets/drama-covers/shenyi.png'
  if (/末世/.test(title)) return '/assets/drama-covers/moshi.png'
  if (/九零/.test(title)) return '/assets/drama-covers/niandai.png'
  if (/心声/.test(title)) return '/assets/drama-covers/mengwa.png'
  if (/不熟|闪婚|月嫂/.test(title)) return '/assets/drama-covers/tianchong.png'
  return '/assets/drama-covers/shunv.png'
}

// 收益列表的缩略图统一使用对应剧集海报
;[huolongAlbumRows, tencentAlbumRows, activityAlbumRevenueRows].forEach((rows) => {
  rows.forEach((row) => { row.cover = dramaCoverOf(row.title) })
})

function RevenueDataPage({ onGoContent = null }) {
  const [summaryPlatform, setSummaryPlatform] = useState('火龙漫剧收益')
  const [detailPlatform, setDetailPlatform] = useState('火龙漫剧收益')
  const [albumPlatform, setAlbumPlatform] = useState('火龙漫剧收益')
  const [detailCategory, setDetailCategory] = useState('流量分成')
  const [albumCategory, setAlbumCategory] = useState('流量分成')

  useAgentScene({
    key: 'revenue',
    profile: 'revenue',
    displayName: '收益数据',
    greeting:
    '您可以咨询我相关的收益计算规则',
    placeholder: '问问收益构成、双端差异、专辑表现…',
    quickQuestions: [
      '收益来自哪里？',
      '腾讯视频和火龙收益差异是什么？',
      '收益明细和可提现金额为什么对不上？',
    ],
    pageActions: [
      {
        label: '解读当前筛选',
        prompt: '请基于当前选中的平台和分类，告诉我这一类收益主要来自哪里、有什么经营建议。',
      },
    ],
    handoff: {
      label: '金额异常转人工',
      prompt: '我对当前看到的收益金额有疑问，可能存在异常。请告诉我转人工核查需要准备哪些信息（平台、时间范围、专辑名等），以及怎么联系。',
    },
    getContext: () => ({
      summaryPlatform,
      detailPlatform,
      detailCategory,
      albumPlatform,
      albumCategory,
      dateRange: summaryPlatform === '腾讯视频收益' ? '2026.05.31 － 2026.06.06' : '2026-04  ~  2026-04',
    }),
  })

  const switchToPlatform = (platform) => {
    setSummaryPlatform(platform)
    setDetailPlatform(platform)
    setAlbumPlatform(platform)
    const firstCategory = platform === '腾讯视频收益' ? '全部收益' : '流量分成'
    setDetailCategory(firstCategory)
    setAlbumCategory(firstCategory)
  }

  const onDetailPlatformChange = (platform) => {
    setDetailPlatform(platform)
    setSummaryPlatform(platform)
    setDetailCategory(platform === '腾讯视频收益' ? '全部收益' : '流量分成')
  }

  const onAlbumPlatformChange = (platform) => {
    setAlbumPlatform(platform)
    setSummaryPlatform(platform)
    setAlbumCategory(platform === '腾讯视频收益' ? '全部收益' : '流量分成')
  }

  return (
    <div className="revenue-agent-layout">
      <div className="revenue-agent-main">
        <div className="revenue-page">
          {/* 催更收益卡片 */}
          <section className="revenue-card urge-card">
            <div className="urge-header">
              <div className="urge-title-wrap">
                <span className="urge-title-icon">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 1.5C5 1.5 2.8 3.7 2.8 6.7V10.3L1.5 12.5H14.5L13.2 10.3V6.7C13.2 3.7 11 1.5 8 1.5Z" fill="#36CBCB"/>
                    <path d="M6.3 13.2C6.3 14.1 7.1 14.8 8 14.8C8.9 14.8 9.7 14.1 9.7 13.2" stroke="#36CBCB" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                </span>
                <h2>催更收益</h2>
                <span className="urge-subtitle">观众催更带来的额外激励收益</span>
              </div>
              <button className="urge-rule-btn">
                催更规则
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                  <path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            <div className="urge-body">
              {/* 左侧：渐变数据卡 */}
              <div className="urge-total">
                <div className="urge-stat-block">
                  <div className="urge-stat-label">累计催更收益</div>
                  <div className="urge-stat-value">¥24.00</div>
                </div>
                <div className="urge-stat-mini">
                  <span>本周新增催更</span>
                  <strong>23 人 <i className="urge-trend-up">↗</i></strong>
                </div>
                <div className="urge-action">
                  <div className="urge-level-text">再更新 <strong>2</strong> 集<br/>预计收益 <strong>+¥4.80</strong></div>
                  <button type="button" className="urge-go-btn" onClick={onGoContent}>
                    去更新
                    <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                      <path d="M4.5 2.5L8 6L4.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              </div>

              {/* 右侧：排行榜 */}
              <div className="urge-records">
                <div className="urge-records-header">
                  <span>催更专辑排行榜</span>
                </div>
                <div className="urge-record-list">
                  {[
                    { rank: 1, title: '元婴期大佬重返地球去上学', count: '23人催更', amount: '+¥4.40', cover: '/assets/content-management/album-thumb-01.png' },
                    { rank: 2, title: '人前不熟，人后上瘾', count: '18人催更', amount: '+¥3.10', cover: '/assets/content-management/album-thumb-03.png' },
                    { rank: 3, title: '闪婚后，傅总他失忆了', count: '15人催更', amount: '+¥2.40', cover: '/assets/content-management/album-thumb-05.png' },
                    { rank: 4, title: '末世第一天，我先囤超市', count: '12人催更', amount: '+¥1.80', cover: '/assets/content-management/album-thumb-07.png' },
                    { rank: 5, title: '穿成炮灰九公主后我摆烂了', count: '8人催更', amount: '+¥1.20', cover: '/assets/content-management/album-thumb-09.png' },
                  ].map((item) => (
                    <div className="urge-record-item" key={item.rank}>
                      <span className={`urge-record-rank ${item.rank <= 3 ? `top top-${item.rank}` : ''}`}>{item.rank}</span>
                      <img className="urge-record-cover" src={dramaCoverOf(item.title)} alt="" />
                      <span className="urge-record-title">《{item.title}》</span>
                      <span className="urge-record-meta">{item.count}</span>
                      <span className="urge-record-amount">{item.amount}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <RevenueDetailCard
            platform={detailPlatform}
            category={detailCategory}
            onPlatformChange={onDetailPlatformChange}
            onCategoryChange={setDetailCategory}
          />

          <AlbumDetailCard
            platform={albumPlatform}
            category={albumCategory}
            onPlatformChange={onAlbumPlatformChange}
            onCategoryChange={setAlbumCategory}
          />
        </div>
      </div>
    </div>
  )
}

function RevenueDetailCard({ platform, category, onPlatformChange, onCategoryChange }) {
  const isTencent = platform === '腾讯视频收益'
  const categories = isTencent ? TENCENT_CATEGORIES : HUOLONG_CATEGORIES
  const emptyTencentCategory = isTencent && ['流量分成-关联正片', '专辑-单点付费分账'].includes(category)

  return (
    <section className="revenue-card">
      <div className="revenue-card-title-row">
        <h2>收益明细</h2>
        {isTencent && <button className="revenue-download-btn">下载数据 <span>↓</span></button>}
      </div>
      <div className="revenue-filter-row">
        <Dropdown label="平台" value={platform} options={PLATFORMS} onChange={onPlatformChange} />
        <Dropdown label="分类" value={category} options={categories} onChange={onCategoryChange} wide />
        <DateFilter isTencent={isTencent} />
      </div>

      {isTencent && (
        <>
          <RevenueChartHeader label={category} value={category === '全部收益' ? '0.32' : category === '流量分成' ? '0.00' : '0'} />
          <RevenueLineChart points={category === '全部收益' ? tencentTrendRows.map(row => row.point) : [0, 0, 0, 0, 0, 0, 0]} />
        </>
      )}

      <div className="mgmt-table-scroll" role="region" aria-label="收益明细" tabIndex={0}>
        {isTencent ? (
          <TencentRevenueTable category={category} empty={emptyTencentCategory} />
        ) : (
          <HuolongRevenueTable category={category} />
        )}
      </div>
    </section>
  )
}

function AlbumDetailCard({ platform, category, onPlatformChange, onCategoryChange }) {
  const isTencent = platform === '腾讯视频收益'
  const categories = isTencent ? TENCENT_CATEGORIES : HUOLONG_CATEGORIES
  return (
    <section className="revenue-card">
      <div className="revenue-card-title-row">
        <h2>专辑明细</h2>
        {isTencent && <button className="revenue-download-btn">下载数据 <span>↓</span></button>}
      </div>
      <div className="revenue-filter-row revenue-album-filters">
        <Dropdown label="平台" value={platform} options={PLATFORMS} onChange={onPlatformChange} />
        <Dropdown label="专辑名称" value="全部专辑" options={['全部专辑', '元婴期大佬重返地球去上学', '一纸婚书掀翻侯府']} wide />
        <Dropdown label="收益类型" value={category} options={categories} onChange={onCategoryChange} wide />
        <DateFilter isTencent={isTencent} />
      </div>

      {isTencent && <RevenueChartHeader label="全部专辑收益" value="0.32" />}

      <div className="mgmt-table-scroll" role="region" aria-label="专辑明细" tabIndex={0}>
        {isTencent ? <TencentAlbumTable category={category} /> : <HuolongAlbumTable category={category} />}
      </div>
      <Pagination isTencent={isTencent} />
    </section>
  )
}

function ChallengeRevenueTable() {
  return (
    <table className="revenue-table revenue-activity-table">
      <thead>
        <tr>
          <th>时间</th>
          <th>收益项目</th>
          <th>激励档位</th>
          <th>总金额</th>
        </tr>
      </thead>
      <tbody>
        {challengeRevenueRows.map((row) => (
          <tr key={row.project}>
            <td>{row.date}</td>
            <td>{row.project}</td>
            <td>{row.incentiveTier || '——'}</td>
            <td><strong>{row.amount}</strong></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ActivityAlbumRevenueTable() {
  return (
    <table className="revenue-table revenue-album-table revenue-activity-album-table">
      <thead>
        <tr>
          <th>专辑名称</th>
          <th>收益项目</th>
          <th>激励档位</th>
          <th>总金额</th>
        </tr>
      </thead>
      <tbody>
        {activityAlbumRevenueRows.map((row, index) => (
          <tr key={`${row.title}-${row.project}-${index}`}>
            <td><AlbumCell row={row} /></td>
            <td>{row.project}</td>
            <td>{row.incentiveTier || '——'}</td>
            <td><strong>{row.amount}</strong></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function HuolongRevenueTable({ category }) {
  const isFlow = category === '流量分成'
  const isActivity = category === '活动收益'

  if (isActivity) {
    return <ChallengeRevenueTable />
  }

  return (
    <table className="revenue-table">
      <thead>
        <tr>
          <th>时间</th>
          {isFlow ? (
            <>
              <th>基础分成 <Help prompt="火龙漫剧的'基础分成'是怎么计算的？依据是什么？" /></th>
              <th>持续创作激励 <Help prompt="什么是'持续创作激励'？要满足什么条件才能拿到？发放节奏是怎样？" /></th>
              <th>内容上榜激励 <Help prompt="'内容上榜激励'是怎么算的？作品要进哪些榜、上多久才有？" /></th>
              <th>总金额</th>
            </>
          ) : (
            <>
              <th>收益项目</th>
              <th>总金额</th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>2026-04</td>
          {isFlow ? (
            <>
              <td>0.11</td>
              <td>0.00</td>
              <td>0.00</td>
              <td>0.11</td>
            </>
          ) : (
            <>
              <td>全部收益</td>
              <td>0.11</td>
            </>
          )}
        </tr>
      </tbody>
    </table>
  )
}

function TencentRevenueTable({ category, empty }) {
  if (empty) {
    return (
      <table className="revenue-table">
        <thead>
          <tr>
            <th>时间</th>
            <th>收益项目</th>
            <th>{category === '流量分成-关联正片' ? '结算流量' : '总金额'} <Help prompt={category === '流量分成-关联正片' ? "腾讯视频'流量分成-关联正片'里的结算流量是怎么定义的？" : "腾讯视频该分类下的总金额是怎么算出来的？"} /></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan="3">
              <div className="revenue-empty">
                <div className="revenue-empty-illustration"></div>
                <span>暂无数据</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    )
  }

  const isAll = category === '全部收益'
  const isFlow = category === '流量分成'
  const isVip = category === '专辑-会员分账'
  const isActivity = category === '活动收益'

  if (isActivity) {
    return <ChallengeRevenueTable />
  }

  return (
    <table className="revenue-table revenue-wide-table">
      <thead>
        <tr>
          <th>时间</th>
          <th>收益项目</th>
          {isFlow && <th>结算流量 <Help prompt="腾讯视频流量分成里的'结算流量'是怎么算出来的？和总播放量是同一个数吗？" /></th>}
          {isVip && <th>会员播放时长（单位：分钟） <Help prompt="腾讯视频会员分账中的'会员播放时长'是怎么统计的？只统计 VIP 用户吗？" /></th>}
          {isAll ? (
            <th>总金额</th>
          ) : isVip ? (
            <>
              <th>会员开通贡献 <Help prompt="'会员开通贡献'是什么意思？因为我作品而开通会员的人怎么归因？" /></th>
              <th>内容播放贡献 <Help prompt="'内容播放贡献'怎么计算？和会员播放时长有什么关系？" /></th>
              <th>基础分账金额 <Help prompt="腾讯视频会员分账里的'基础分账金额'是按什么规则算的？" /></th>
              <th>独家或首发补贴金额 <Help prompt="什么情况下能拿到'独家或首发补贴'？补贴比例怎么算？" /></th>
              <th>总金额 <Help prompt="腾讯视频会员分账下的总金额是怎么把上面四项加总的？" /></th>
            </>
          ) : (
            <>
              <th>基础收益 <Help prompt="腾讯视频流量分成里的'基础收益'是什么？由什么决定？" /></th>
              <th>推荐方向创作补贴 <Help prompt="'推荐方向创作补贴'是什么？我的作品要符合哪些方向才能拿到？" /></th>
              <th>私域补贴 <Help prompt="'私域补贴'是什么？要绑定什么渠道才能产生？" /></th>
              <th>总金额 <Help prompt="腾讯视频流量分成下的总金额是怎么计算的？" /></th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {tencentTrendRows.map((row) => (
          <tr key={row.date}>
            <td>{row.date}</td>
            <td>{category}</td>
            {isFlow && <td>{row.flow}</td>}
            {isVip && <td>{row.playMinutes}</td>}
            {isAll ? (
              <td>{row.amount}</td>
            ) : isVip ? (
              <>
                <td>¥0.00</td>
                <td>¥0.00</td>
                <td>¥0.00</td>
                <td>¥0.00</td>
                <td><strong>¥0.00</strong></td>
              </>
            ) : (
              <>
                <td>¥0.00</td>
                <td>¥0.00</td>
                <td>¥0.00</td>
                <td><strong>¥0.00</strong></td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function HuolongAlbumTable({ category }) {
  const isFlow = category === '流量分成'
  const isActivity = category === '活动收益'

  if (isActivity) {
    return <ActivityAlbumRevenueTable />
  }

  return (
    <table className="revenue-table revenue-album-table">
      <thead>
        <tr>
          <th>专辑名称</th>
          {isFlow ? (
            <>
              <th>基础分成 <Help prompt="专辑维度上'基础分成'怎么算？是不是把这个专辑下所有有效播放都算进去？" /></th>
              <th>持续创作激励 <Help prompt="专辑层面的'持续创作激励'怎么归集？是按这个专辑的更新节奏算的吗？" /></th>
              <th>内容上榜激励 <Help prompt="专辑维度的'内容上榜激励'是怎么统计的？要看专辑里哪几集上榜吗？" /></th>
              <th>总金额</th>
            </>
          ) : (
            <th>总金额</th>
          )}
        </tr>
      </thead>
      <tbody>
        {huolongAlbumRows.map((row) => (
          <tr key={row.title}>
            <td><AlbumCell row={row} /></td>
            {isFlow ? (
              <>
                <td>{row.base}</td>
                <td>{row.active}</td>
                <td>{row.upload}</td>
                <td>{row.total}</td>
              </>
            ) : (
              <td>{row.total}</td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function TencentAlbumTable({ category }) {
  const isActivity = category === '活动收益'

  if (isActivity) {
    return <ActivityAlbumRevenueTable />
  }

  return (
    <table className="revenue-table revenue-album-table revenue-wide-table">
      <thead>
        <tr>
          <th>专辑名称</th>
          <th>专辑-会员分账</th>
          <th>流量分成</th>
          <th>流量分成-关联正片</th>
          <th>专辑-单点付费分账</th>
          <th>总金额</th>
        </tr>
      </thead>
      <tbody>
        {tencentAlbumRows.map((row) => (
          <tr key={row.title}>
            <td><AlbumCell row={row} /></td>
            <td>{row.vip}</td>
            <td>{row.flow}</td>
            <td>{row.related}</td>
            <td>{row.paid}</td>
            <td><strong>{row.total}</strong></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function RevenueChartHeader({ label, value }) {
  return (
    <div className="revenue-chart-title">
      <strong>近7天{label}</strong>
      <span>{value}</span>
    </div>
  )
}

function RevenueLineChart({ points }) {
  const max = Math.max(...points, 0.15, 1)
  const coords = points.map((value, index) => {
    const x = 28 + index * (744 / Math.max(points.length - 1, 1))
    const y = 190 - (value / max) * 170
    return [x, y]
  })
  const path = coords.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x},${y}`).join(' ')
  const area = `${path} L${coords[coords.length - 1][0]},190 L${coords[0][0]},190 Z`

  return (
    <div className="revenue-chart">
      <svg viewBox="0 0 800 224" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((line) => (
          <line key={line} x1="28" x2="772" y1={20 + line * 42} y2={20 + line * 42} className="chart-grid" />
        ))}
        <path d={area} className="chart-area" />
        <path d={path} className="chart-line" />
        {coords.map(([x, y], index) => <circle key={index} cx={x} cy={y} r="3" className="chart-point" />)}
      </svg>
      <div className="revenue-chart-axis">
        {['2026-05-31', '2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04', '2026-06-05', '2026-06-06'].map((date) => (
          <span key={date}>{date}</span>
        ))}
      </div>
    </div>
  )
}

function Dropdown({ label, value, options, onChange, wide }) {
  return (
    <label className={`revenue-filter ${wide ? 'wide' : ''}`}>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange?.(event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  )
}

function DateFilter({ isTencent }) {
  return (
    <div className="revenue-date-filter">
      <span>时间</span>
      <button className="active">{isTencent ? '近7天' : '近一月'}</button>
      <button>{isTencent ? '近30天' : '近半年'}</button>
      <button className="date-range">{isTencent ? '2026.05.31 － 2026.06.06' : '2026-04  ~  2026-04'}</button>
    </div>
  )
}

function AlbumCell({ row }) {
  return (
    <div className="revenue-album-cell">
      <img src={row.cover} alt="" />
      <span>{row.title}</span>
    </div>
  )
}

function Help({ prompt }) {
  if (!prompt) return <em className="revenue-help">?</em>
  return <AssistantHelpIcon prompt={prompt} className="revenue-help-btn" />
}

function Pagination({ isTencent }) {
  return (
    <div className="revenue-pagination">
      <button disabled>上一页</button>
      <button className="active">1</button>
      {isTencent ? <button>2</button> : <><button>2</button><button>3</button></>}
      <button>下一页</button>
    </div>
  )
}

export default RevenueDataPage
