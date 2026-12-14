import React, { useEffect, useMemo, useState } from 'react'
import { useAgent, useAgentScene } from '../../features/creator-agent'
import './ContentManagementPage.css'

// 按题材匹配生成的短剧封面，统一注入专辑、角色与单集
const DRAMA_COVERS = [
  { match: /九零|回村|山货/, cover: '/assets/drama-covers/niandai.png' },
  { match: /战神/, cover: '/assets/drama-covers/zhanshen.png' },
  { match: /修仙|元婴/, cover: '/assets/drama-covers/xiuxian.png' },
  { match: /末世|丧尸/, cover: '/assets/drama-covers/moshi.png' },
  { match: /神医/, cover: '/assets/drama-covers/shenyi.png' },
  { match: /心声|萌娃/, cover: '/assets/drama-covers/mengwa.png' },
  { match: /婚书|侯府/, cover: '/assets/drama-covers/hunshu.png' },
  { match: /侯门|庶女|公主|疯批/, cover: '/assets/drama-covers/shunv.png' },
  { match: /不熟|上瘾|闪婚|月嫂/, cover: '/assets/drama-covers/tianchong.png' },
]
const dramaCoverOf = (title) =>
  (DRAMA_COVERS.find((item) => item.match.test(title || '')) || {}).cover || '/assets/drama-covers/hunshu.png'

const rawAlbumRows = [
  {
    title: '重生九零：小辣妻办厂记',
    cover: '/assets/content-management/album-thumb-02.png',
    shellOnly: true,
    shellType: 'album',
    episodes: 6,
    updated: 0,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-09-02 17:30',
  },
  {
    title: '战神归来：雨夜接妻女回家',
    cover: '/assets/content-management/album-thumb-03.png',
    episodes: 1,
    updated: 1,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-09-02 17:20',
    videos: [
      { order: 1, episode: 1, title: '雨夜接妻女回家', cover: '/assets/album-detail/video-thumb-01.png', createdAt: '2026-09-02 17:34', views: 6420, likes: 318, comments: 42, status: '审核通过' },
    ],
  },
  {
    title: '修仙日常小剧场·动态漫合集',
    cover: '/assets/content-management/album-thumb-04.png',
    shellOnly: true,
    shellType: 'collection',
    episodes: 1,
    updated: 0,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-09-02 17:10',
  },
  {
    title: '末世第一天，我先囤超市',
    cover: '/assets/content-management/album-thumb-05.png',
    shellType: 'album',
    episodes: 6,
    updated: 3,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-09-01 15:20',
    playCount: 486356,
    listCount: 0,
    videos: [
      { order: 1, episode: 1, title: '末日求生第一天', cover: '/assets/album-detail/video-thumb-01.png', createdAt: '2026-09-01 15:30', views: 218400, likes: 9620, comments: 731, status: '审核通过' },
      { order: 2, episode: 2, title: '妈呀，我被丧尸包围了', cover: '/assets/album-detail/video-thumb-02.png', createdAt: '2026-09-01 16:10', views: 176230, likes: 7412, comments: 508, status: '审核通过' },
      { order: 3, episode: 3, title: '安全区里的交易', cover: '/assets/album-detail/video-thumb-03.png', createdAt: '2026-09-01 17:05', views: 91726, likes: 4105, comments: 296, status: '审核通过', associated: true },
    ],
  },
  {
    title: '重生之我在都市当神医',
    cover: '/assets/content-management/album-thumb-09.png',
    shellType: 'album',
    episodes: 4,
    updated: 4,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-09-05 10:20',
    playCount: 362840,
    listCount: 0,
    videos: [
      { order: 1, episode: 1, title: '一针救活豪门老太太', cover: '/assets/album-detail/video-thumb-01.png', createdAt: '2026-09-05 10:30', views: 128640, likes: 5320, comments: 412, status: '审核通过' },
      { order: 2, episode: 2, title: '医馆被人堵门', cover: '/assets/album-detail/video-thumb-02.png', createdAt: '2026-09-05 11:10', views: 106920, likes: 4218, comments: 365, status: '审核通过' },
      { order: 3, episode: 3, title: '假药风波反手打脸', cover: '/assets/album-detail/video-thumb-03.png', createdAt: '2026-09-05 14:05', views: 82300, likes: 3560, comments: 288, status: '审核通过' },
      { order: 4, episode: 4, title: '院长亲自来请人', cover: '/assets/album-detail/video-thumb-04.png', createdAt: '2026-09-05 16:40', views: 44980, likes: 1876, comments: 140, status: '审核通过' },
    ],
  },
  {
    title: '元婴期大佬重返地球去上学·番外合集',
    cover: '/assets/content-management/album-thumb-06.png',
    shellType: 'collection',
    episodes: 4,
    updated: 4,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-08-30 10:12',
    playCount: 725130,
    listCount: 0,
    videos: [
      { order: 1, episode: 1, title: '开学第一天吊打校霸', cover: '/assets/album-detail/video-thumb-01.png', createdAt: '2026-08-30 10:20', views: 236150, likes: 11240, comments: 864, status: '审核通过' },
      { order: 2, episode: 2, title: '食堂里的灵气复苏', cover: '/assets/album-detail/video-thumb-02.png', createdAt: '2026-08-30 11:05', views: 198420, likes: 9032, comments: 720, status: '审核通过' },
      { order: 3, episode: 3, title: '期末考试的御剑答案', cover: '/assets/album-detail/video-thumb-03.png', createdAt: '2026-08-31 09:40', views: 158310, likes: 7318, comments: 601, status: '审核通过' },
      { order: 4, episode: 4, title: '毕业典礼惊动修真界', cover: '/assets/album-detail/video-thumb-04.png', createdAt: '2026-08-31 14:22', views: 132250, likes: 6104, comments: 455, status: '审核通过', associated: true },
    ],
  },
  {
    title: '人前不熟，人后上瘾',
    subTitle: '契约婚姻，人前客气人后上瘾',
    intro: '为保住外婆留下的花店，苏暖与陆氏掌权人陆景珩签下一年婚契。人前他们是最客气的合伙人，人后他却一次次为她破例。直到白月光回国，那份婚契被重新摆上桌面。',
    subjectType: '甜宠',
    isCompleted: 'no',
    isScheduled: 'yes',
    scheduleDay: ['周一', '周三', '周五'],
    scheduleTime: '12:00',
    scheduleEps: '1',
    episodeDuration: '3',
    cover: '/assets/content-management/album-thumb-01.png',
    coverLandscape: '/assets/content-management/album-thumb-01.png',
    coverPortrait: '/assets/content-management/album-thumb-01.png',
    coverBanner: '/assets/content-management/album-thumb-01.png',
    roles: [
      { id: 1, name: '苏暖', photo: '/assets/content-management/album-thumb-01.png' },
      { id: 2, name: '陆景珩', photo: '/assets/content-management/album-thumb-01.png' },
    ],
    episodes: 1,
    updated: 1,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-05-20 14:42:20',
    playCount: 128640,
    listCount: 0,
    urgeCount: 23,
    urgeTip: '23位观众催更，更新第2集可提升收益',
    sync: true,
  },
  {
    title: '疯批美人她不讲道理',
    cover: '/assets/content-management/album-thumb-02.png',
    episodes: 0,
    updated: 0,
    albumStatus: '待上架',
    reviewStatus: '审核中',
    createdAt: '2026-05-20 14:29:09',
    message: '专辑内容审核中',
    messageTone: 'warning',
  },
  {
    title: '人前不熟，人后上瘾',
    cover: '/assets/content-management/album-thumb-03.png',
    episodes: 1,
    updated: 1,
    albumStatus: '待上架',
    reviewStatus: '未通过',
    createdAt: '2026-05-20 14:26:34',
    message: '您的专辑由于与站内专辑重复未通过审核，可点击「一键维权」投诉重复专辑',
    messageTone: 'danger',
    playCount: 0,
    listCount: 0,
    sync: true,
    duplicated: true,
  },
  {
    title: '全家听见我心声后杀疯了',
    cover: '/assets/content-management/album-thumb-04.png',
    episodes: 5,
    updated: 5,
    albumStatus: '待上架',
    reviewStatus: '审核中',
    createdAt: '2026-05-20 11:29:08',
    message: '专辑内容审核中',
    messageTone: 'warning',
    urgeCount: 5,
  },
  {
    title: '一纸婚书掀翻侯府',
    subTitle: '孤女以婚契为局，借盐引暗账翻族田旧案',
    intro: '族田被夺、母亲病故，孤女林知夏在断粮之夜与落难书生周怀瑾立下一纸假婚契。她借婚书入祠堂翻案，他借她的族谱查盐引暗账，两人从互相利用到并肩对局，一步步把侯府的旧案掀到御史面前。',
    subjectType: '古装复仇',
    cover: '/assets/content-management/album-thumb-05.png',
    coverLandscape: '/assets/content-management/album-thumb-05.png',
    coverPortrait: '/assets/content-management/album-thumb-05.png',
    coverBanner: '/assets/content-management/album-thumb-05.png',
    roles: [
      { id: 1, name: '林知夏', photo: '/assets/content-management/album-thumb-05.png' },
      { id: 2, name: '周怀瑾', photo: '/assets/content-management/album-thumb-05.png' },
    ],
    episodes: 5,
    updated: 5,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-05-20 11:13:47',
    playCount: 604320,
    listCount: 0,
    urgeCount: 12,
    videos: [
      { order: 1, episode: 1, title: '断粮夜的交易', cover: '/assets/album-detail/video-thumb-01.png', createdAt: '2026-05-20 11:40', views: 218400, likes: 10860, comments: 942, status: '审核通过' },
      { order: 2, episode: 2, title: '祠堂翻案', cover: '/assets/album-detail/video-thumb-02.png', createdAt: '2026-05-22 12:00', views: 186300, likes: 9214, comments: 806, status: '审核通过' },
      { order: 3, episode: 3, title: '契约成婚', cover: '/assets/album-detail/video-thumb-03.png', createdAt: '2026-05-25 12:00', views: 152700, likes: 7640, comments: 655, status: '审核通过' },
      { order: 4, episode: 4, title: '知县夜审', cover: '/assets/album-detail/video-thumb-04.png', createdAt: '2026-05-28 12:00', views: 96400, likes: 4180, comments: 372, status: '审核通过' },
      { order: 5, episode: 5, title: '盐引暗账', cover: '/assets/album-detail/video-thumb-01.png', createdAt: '2026-06-02 12:00', views: 48120, likes: 2360, comments: 208, status: '审核通过' },
    ],
  },
  {
    title: '回村后我带全村卖山货',
    cover: '/assets/content-management/album-thumb-06.png',
    episodes: 0,
    updated: 0,
    albumStatus: '草稿',
    reviewStatus: '影片待提交',
    createdAt: '2026-05-14 19:10:03',
    playCount: 0,
    listCount: 0,
    sync: true,
  },
  {
    title: '侯门庶女她装疯十三年',
    cover: '/assets/content-management/album-thumb-07.png',
    episodes: 0,
    updated: 0,
    albumStatus: '草稿',
    reviewStatus: '资料待完善',
    createdAt: '2026-05-14 11:48:20',
    playCount: 0,
    listCount: 0,
    sync: true,
  },
  {
    title: '闪婚后，傅总他失忆了',
    cover: '/assets/content-management/album-thumb-08.png',
    episodes: 1,
    updated: 1,
    albumStatus: '待上架',
    reviewStatus: '未通过',
    createdAt: '2026-05-13 15:14:52',
    message: '专辑资料审核未通过，请重新编辑',
    messageTone: 'danger',
    sync: true,
  },
  {
    title: '穿成炮灰九公主后我摆烂了',
    cover: '/assets/content-management/album-thumb-09.png',
    episodes: 5,
    updated: 5,
    albumStatus: '已上架',
    reviewStatus: '',
    createdAt: '2026-04-14 11:53:48',
    playCount: 286540,
    listCount: 0,
    sync: true,
  },
  {
    title: '豪门月嫂她藏了马甲',
    cover: '/assets/content-management/album-thumb-10.png',
    episodes: 5,
    updated: 5,
    albumStatus: '已下架',
    reviewStatus: '未通过',
    createdAt: '2026-04-14 11:46:49',
    message: '经用户投诉及平台审核，您的专辑已被投诉下架',
    messageTone: 'danger',
    playCount: 45230,
    listCount: 0,
    sync: true,
    takenDown: {
      ticketNo: 'ST2026041411464912',
      appealCode: 'APL-8F2C-90D1-4B7E',
      sysUrl: 'https://wenxi.qq.com/infringement-complaint',
    },
  },
]

const previewAlbumTitles = [
  '穿成炮灰九公主后我摆烂了',
  '闪婚后，傅总他失忆了',
  '豪门月嫂她藏了马甲',
]
const albumCategoryOf = (row) => {
  // 剧壳与草稿阶段的专辑都归在「剧壳专辑」，正片专辑不含草稿态
  if (row.shellOnly || row.albumStatus === '草稿') return '剧壳专辑'
  return previewAlbumTitles.includes(row.title) ? '预告片专辑' : '正片专辑'
}

export const albumRows = rawAlbumRows.map((row) => {
  const cover = dramaCoverOf(row.title)
  return {
    ...row,
    cover,
    albumCategory: albumCategoryOf(row),
    ...(row.coverLandscape ? { coverLandscape: cover, coverPortrait: cover, coverBanner: cover } : {}),
    ...(row.roles ? { roles: row.roles.map((role) => ({ ...role, photo: cover })) } : {}),
    ...(row.videos ? { videos: row.videos.map((video) => ({ ...video, cover })) } : {}),
  }
})

// 各专辑类型下的状态项：预告片与正片专辑都没有草稿态
const statusTabsByKind = {
  全部: ['全部', '草稿', '待上架', '已上架', '已下架'],
  剧壳专辑: ['全部', '草稿', '待上架', '已上架', '已下架'],
  预告片专辑: ['全部', '待上架', '已上架', '已下架'],
  正片专辑: ['全部', '待上架', '已上架', '已下架'],
}
const albumKinds = ['全部', '剧壳专辑', '预告片专辑', '正片专辑']
const reviewTabs = ['全部', '审核中', '未通过']

const statusToneMap = {
  审核中: 'neutral',
  未通过: 'neutral',
  影片待提交: 'warm',
  资料待完善: 'warm',
}

// 审核提示中的「一键维权」渲染为可点击链接，其余文案保持纯文本
function MessageContent({ message, onRights }) {
  const marker = '「一键维权」'
  const index = message.indexOf(marker)
  if (index === -1) return message

  return (
    <>
      {message.slice(0, index)}
      <button
        type="button"
        className="cm-rights-link"
        onClick={(event) => {
          event.stopPropagation()
          onRights()
        }}
      >
        一键维权
      </button>
      {message.slice(index + marker.length)}
    </>
  )
}

// 已上架专辑下存在视频时，才需要补传新图（当前所有视频都缺这张新图）
function canBackfillImages(album) {
  return Boolean(album && album.albumStatus === '已上架' && Array.isArray(album.videos) && album.videos.length > 0)
}

function ContentManagementPage({ onOpenDetail, onPublish, onUploadVideo, onShellUploadVideo, onBackfillVideo, backfilledAlbum, onSupplement, onCreativeAnalysis }) {
  const [albumKind, setAlbumKind] = useState('全部')
  const [primaryTab, setPrimaryTab] = useState('全部')
  const [reviewTab, setReviewTab] = useState('全部')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('最新创建时间')
  const [aiTargetIndex, setAiTargetIndex] = useState(0)
  const [upgradeAlbum, setUpgradeAlbum] = useState(null)
  const [albumList, setAlbumList] = useState(albumRows)
  const { send, setOpen } = useAgent()

  // 补图页提交后回写该专辑下的封面
  useEffect(() => {
    if (!backfilledAlbum) return
    setAlbumList((prev) =>
      prev.map((row) =>
        row.title === backfilledAlbum.title ? { ...row, videos: backfilledAlbum.videos } : row
      )
    )
  }, [backfilledAlbum])

  const handleUploadVideo = (album) => {
    // 剧壳：合集 / 多集专辑 → 直接上传视频页，不弹窗
    if (album.shellOnly) {
      if (album.shellType === 'album' && Number(album.episodes) === 1) {
        // 1 集专辑剧壳 → 提示补充材料
        setUpgradeAlbum(album)
        return
      }
      if (onShellUploadVideo) onShellUploadVideo(album)
      return
    }
    if (Number(album.episodes) === 1) {
      setUpgradeAlbum(album)
      return
    }
    // 多集专辑 / 合集 → 直接进入上传视频页
    if (onShellUploadVideo) onShellUploadVideo(album)
  }

  const visibleTabs = statusTabsByKind[albumKind]
  const switchAlbumKind = (kind) => {
    setAlbumKind(kind)
    setPrimaryTab('全部')
  }

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const nextRows = albumList.filter((row) => {
      const kindMatched = albumKind === '全部' || (row.albumCategory || albumCategoryOf(row)) === albumKind
      const primaryMatched = primaryTab === '全部' || row.albumStatus === primaryTab
      const reviewMatched = reviewTab === '全部' || row.reviewStatus === reviewTab
      const queryMatched = !normalizedQuery || row.title.toLowerCase().includes(normalizedQuery)
      return kindMatched && primaryMatched && reviewMatched && queryMatched
    })

    if (sort === '最早创建时间') {
      return [...nextRows].reverse()
    }
    return nextRows
  }, [albumList, albumKind, primaryTab, query, reviewTab, sort])

  useAgentScene({
    key: 'review',
    profile: 'review',
    displayName: '内容管理',
    greeting:
      '已切到内容管理。我会基于当前列表里的专辑状态来解释审核进展、驳回原因、合同/资料阻塞，给出处理建议。',
    placeholder: '问问审核进度、驳回原因、卡审、合同影响…',
    quickQuestions: [
      '哪些专辑需要我处理？',
      '审核不通过应该怎么改？',
      '审核中一般要等多久？',
      '合同异常会影响发布吗？',
    ],
    pageActions: [
      {
        label: '盘点待处理专辑',
        prompt: '请基于当前列表，告诉我哪些专辑现在需要我优先处理？分别该怎么处理？',
      },
    ],
    handoff: {
      label: '联系人工客服',
      prompt: '我对审核结果有争议或者助手解释不了的问题，需要转人工。请告诉我怎么联系客服、要准备哪些信息（专辑名、状态截图等）。',
    },
    getContext: () => ({
      albums: (filteredRows.length ? filteredRows : albumRows).map((a) => ({
        title: a.title,
        episodes: a.episodes,
        updated: a.updated,
        albumStatus: a.albumStatus,
        reviewStatus: a.reviewStatus,
        createdAt: a.createdAt,
        message: a.message,
      })),
      filters: { primaryTab, reviewTab, query, sort },
    }),
  })

  const askAgent = (row) => {
    setOpen(true)
    send(`请解释这个专辑当前状态，并告诉我接下来要做什么。（专辑名：《${row.title}》）`)
  }

  const aiTargetValue = filteredRows.length ? Math.min(aiTargetIndex, filteredRows.length - 1) : 0
  const aiTarget = filteredRows.length ? filteredRows[aiTargetValue] : null
  const startCreativeAnalysis = (row, options = {}) => {
    if (row) onCreativeAnalysis?.(row, options)
  }

  return (
    <div className="content-management-page">
      <section className="cm-shell" aria-label="内容管理">
        {/* 页面顶部通栏：AI 创作工作台主入口 */}
        <section className="cm-ai-studio" aria-label="AI 创作工作台">
          <div className="cm-ai-studio-lead">
            <span className="cm-ai-badge">
              <SparkleIcon />
              AI 创作工作台
            </span>
          </div>

          <div className="cm-ai-studio-controls">
            <label className="cm-ai-target">
              <span>针对专辑</span>
              <select
                value={aiTargetValue}
                disabled={!filteredRows.length}
                onChange={(event) => setAiTargetIndex(Number(event.target.value))}
              >
                {!filteredRows.length && <option value={0}>暂无匹配专辑</option>}
                {filteredRows.map((row, index) => (
                  <option key={`${row.title}-${index}`} value={index}>
                    {row.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="cm-ai-action primary"
              disabled={!aiTarget}
              onClick={() => startCreativeAnalysis(aiTarget, { tab: 'overview' })}
            >
              开始创作分析 <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className="cm-ai-action"
              disabled={!aiTarget}
              onClick={() => startCreativeAnalysis(aiTarget, { tab: 'overview', scriptOpen: true })}
            >
              上传剧本精拆
            </button>
            <button
              type="button"
              className="cm-ai-action"
              disabled={!aiTarget}
              onClick={() => startCreativeAnalysis(aiTarget, { tab: 'brief' })}
            >
              生成下一集
            </button>
          </div>

          <div className="cm-ai-studio-stats">
            <button
              type="button"
              className="cm-ai-stat"
              disabled={!aiTarget}
              title="创作健康度 76/100 · 点击打开定位与数据侧写"
              onClick={() => startCreativeAnalysis(aiTarget, { tab: 'overview' })}
            >
              <strong>76<em>/100</em></strong>
            </button>
            <button
              type="button"
              className="cm-ai-stat"
              disabled={!aiTarget}
              title="3 项可执行优化 · 点击打开优化方向清单"
              onClick={() => startCreativeAnalysis(aiTarget, { tab: 'optimize' })}
            >
              <strong>3<em> 项</em></strong>
            </button>
            <button
              type="button"
              className="cm-ai-stat"
              disabled={!aiTarget}
              title={`第 ${(aiTarget?.updated || 0) + 1} 集创作简报 · 点击带简报去生成`}
              onClick={() => startCreativeAnalysis(aiTarget, { tab: 'brief' })}
            >
              <strong>第 {(aiTarget?.updated || 0) + 1} 集</strong>
            </button>
          </div>
        </section>

        <div className="cm-topbar">
          <div className="cm-toolbar">
            <label className="cm-search" aria-label="搜索专辑">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="输入专辑名"
              />
              <SearchIcon />
            </label>
            <label className="cm-sort">
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="最新创建时间">最新创建时间</option>
                <option value="最早创建时间">最早创建时间</option>
              </select>
            </label>
            <button type="button" className="cm-create" onClick={onPublish}>
              新建专辑
            </button>
          </div>
        </div>

        <div className="cm-tabs">
          <div className="cm-kind-switch" role="tablist" aria-label="专辑状态">
            <span className="cm-kind-label">专辑状态：</span>
            {albumKinds.map((kind) => (
              <button
                key={kind}
                type="button"
                className={`cm-kind-btn ${albumKind === kind ? 'active' : ''}`}
                onClick={() => switchAlbumKind(kind)}
              >
                {kind}
              </button>
            ))}
          </div>
          <div className="cm-primary-tabs" role="tablist" aria-label="上架状态">
            {visibleTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`cm-tab ${primaryTab === tab ? 'active' : ''}`}
                onClick={() => setPrimaryTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="cm-review-tabs" role="tablist" aria-label="审核状态">
            {reviewTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`cm-subtab ${reviewTab === tab ? 'active' : ''}`}
                onClick={() => setReviewTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="cm-list">
          {filteredRows.map((row, index) => (
            <article className="cm-row" key={`${row.title}-${index}`}>
              <button className="cm-cover-button" type="button" onClick={() => onOpenDetail(row)}>
                <img className="cm-cover" src={row.cover} alt="" />
              </button>
              <div className="cm-info">
                <div className="cm-title-line">
                  <button type="button" className="cm-album-title" onClick={() => onOpenDetail(row)}>
                    {row.title}
                  </button>
                  {canBackfillImages(row) && (
                    <button
                      type="button"
                      className="cm-title-backfill"
                      onClick={() => onOpenDetail(row)}
                    >
                      <BackfillIcon />
                      补传素材图
                      <span className="cm-title-backfill-arrow">›</span>
                    </button>
                  )}
                  {row.shellOnly && <span className="cm-shell-tag">剧壳</span>}
                  {row.sync && <SyncIcon />}
                  {row.reviewStatus && (
                    <button
                      type="button"
                      className={`cm-status cm-status-${statusToneMap[row.reviewStatus] || 'neutral'}`}
                      onClick={() => askAgent(row)}
                    >
                      {row.reviewStatus}
                    </button>
                  )}
                  <button
                    type="button"
                    className="cm-ai-chip"
                    title="打开这部专辑的 AI 创作分析"
                    onClick={(event) => {
                      event.stopPropagation()
                      startCreativeAnalysis(row, { tab: 'overview' })
                    }}
                  >
                    <SparkleIcon />
                    AI 分析
                    <span className="cm-ai-chip-arrow" aria-hidden="true">›</span>
                  </button>
                </div>
                <div className="cm-created">{row.createdAt} 创建</div>
                {(row.playCount !== undefined || row.listCount !== undefined || row.message || row.urgeCount) && (
                  <div className="cm-meta-line">
                    {row.playCount !== undefined && (
                      <span className="cm-meta">
                        <PlayIcon />
                        {row.playCount}
                      </span>
                    )}
                    {row.listCount !== undefined && (
                      <span className="cm-meta">
                        <ListIcon />
                        {row.listCount}
                      </span>
                    )}
                    {row.urgeCount !== undefined && (
                      <span className="cm-meta cm-meta-urge">
                        <UrgeIcon />
                        {row.urgeCount}人催更
                      </span>
                    )}
                    {row.message && (
                      <span
                        role="button"
                        tabIndex={0}
                        className={`cm-review-message cm-review-message-${row.messageTone}`}
                        onClick={() => askAgent(row)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') askAgent(row)
                        }}
                      >
                        {row.messageTone === 'danger' ? <ErrorIcon /> : <ClockIcon />}
                        <MessageContent
                          message={row.message}
                          onRights={() => {
                            if (onOpenDetail) onOpenDetail(row)
                          }}
                        />
                      </span>
                    )}
                    {row.urgeTip && (
                      <button
                        type="button"
                        className="cm-review-message cm-review-message-urge"
                        onClick={() => askAgent(row)}
                      >
                        <UrgeTipIcon />
                        {row.urgeTip}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="cm-actions">
                {row.shellOnly ? (
                  <>
                    <button
                      className="cm-action-btn"
                      type="button"
                      onClick={() => onSupplement && onSupplement(row)}
                    >
                      <SupplementIcon />
                      补充专辑资料
                    </button>
                    <button
                      className="cm-action-btn"
                      type="button"
                      onClick={() => onOpenDetail(row)}
                    >
                      <DetailIcon />
                      专辑详情
                    </button>
                  </>
                ) : (
                  <>
                    {row.shellType === 'collection' && (
                      <button
                        className="cm-action-btn"
                        type="button"
                        onClick={() => setUpgradeAlbum(row)}
                      >
                        <UpgradeIcon />
                        升级为剧集专辑
                      </button>
                    )}
                    <button
                      className="cm-action-btn"
                      type="button"
                      onClick={() => handleUploadVideo(row)}
                    >
                      <UploadIcon />
                      上传视频
                    </button>
                    {canBackfillImages(row) && (
                      <button
                        className="cm-action-btn"
                        type="button"
                        onClick={() => onOpenDetail(row)}
                      >
                        <UploadIcon />
                        补传素材图
                      </button>
                    )}
                    <button className="cm-action-btn" type="button">
                      <TrailerIcon />
                      上传预告片
                    </button>
                    <button
                      className="cm-action-btn"
                      type="button"
                      onClick={() => onOpenDetail(row)}
                    >
                      <DetailIcon />
                      专辑详情
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}

          {filteredRows.length === 0 && (
            <div className="cm-empty">
              <div>未找到匹配专辑</div>
              <p>换一个状态或关键词再试试</p>
            </div>
          )}
        </div>

        <div className="cm-pagination">
          <button type="button" disabled>
            上一页
          </button>
          {[1, 2, 3, 4].map((page) => (
            <button key={page} type="button" className={page === 1 ? 'active' : ''}>
              {page}
            </button>
          ))}
          <button type="button">下一页</button>
        </div>
      </section>

      {/* 升级引导弹窗 */}
      {upgradeAlbum && (
        <div className="cm-upgrade-modal">
          <div className="cm-upgrade-card">
            <div className="cm-upgrade-title">
              {upgradeAlbum.shellType === 'collection' ? '升级为剧集专辑' : '升级为多集专辑'}
            </div>
            <div className="cm-upgrade-desc">
              {upgradeAlbum.shellType === 'collection'
                ? '合集升级为剧集专辑后，需要补充资质文件信息等材料才能继续上传。'
                : '该专辑总集数为1集，需要修改总集数并补全专辑信息才能继续上传。'}
            </div>
            <div className="cm-upgrade-actions">
              <button
                type="button"
                className="cm-upgrade-btn cm-upgrade-cancel"
                onClick={() => setUpgradeAlbum(null)}
              >
                取消
              </button>
              <button
                type="button"
                className="cm-upgrade-btn cm-upgrade-confirm"
                onClick={() => {
                  const target = upgradeAlbum.shellType === 'collection'
                    ? { ...upgradeAlbum, shellType: 'album', shellOnly: true }
                    : upgradeAlbum
                  setUpgradeAlbum(null)
                  if (onUploadVideo) onUploadVideo(target)
                }}
              >
                去补全
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="4.8" stroke="currentColor" strokeWidth="1.3" />
      <path d="M11.8 11.8L15 15" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 10.5V2.5M7 2.5L4 5.5M7 2.5L10 5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.5 10.5V11.5H11.5V10.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function TrailerIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="10" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5.8 5.4L8.8 7L5.8 8.6V5.4Z" fill="currentColor" />
    </svg>
  )
}

function DetailIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M8.5 2.5H3.5V11.5H10.5V4.5L8.5 2.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M8.5 2.5V4.5H10.5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  )
}

// 补充专辑资料（文档 + 加号）
function SupplementIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M8 2.5H3.5V11.5H9V4.5L8 2.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M8 2.5V4.5H9" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M11 8V12M9 10H13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function UpgradeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 11V4M7 4L4.5 6.5M7 4L9.5 6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.5 2.5H11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function SyncIcon() {
  return (
    <svg className="cm-sync" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M10.8 4.7A4.2 4.2 0 0 0 3 4.4L2 5.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.6 9.3a4.2 4.2 0 0 0 7.8.3L12 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.8 2.6v2.1H8.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.2 11.4V9.3h2.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.6" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.8 4.9L9 7L5.8 9.1V4.9Z" fill="currentColor" />
    </svg>
  )
}

function ListIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M5.4 4H11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M5.4 7H11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M5.4 10H11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M3 4h.1M3 7h.1M3 10h.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.4" fill="currentColor" />
      <path d="M7 4.1V7.2L9.1 8.4" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ErrorIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.4" fill="currentColor" />
      <path d="M7 3.8V7.3" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="7" cy="9.8" r=".75" fill="#FFFFFF" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="4.5" r="1" fill="currentColor" />
      <circle cx="9" cy="9" r="1" fill="currentColor" />
      <circle cx="9" cy="13.5" r="1" fill="currentColor" />
    </svg>
  )
}

function UrgeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1.5C4.5 1.5 2.5 3.5 2.5 6V9.5L1.5 11.5H12.5L11.5 9.5V6C11.5 3.5 9.5 1.5 7 1.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5.5 11.5C5.5 12.3 6.2 13 7 13C7.8 13 8.5 12.3 8.5 11.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function UrgeTipIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.4" fill="currentColor" />
      <path d="M7 3.8V7.3" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="7" cy="9.8" r=".75" fill="#FFFFFF" />
    </svg>
  )
}

function BackfillIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#FA8C16" />
      <path d="M8 11.2V5.1M8 5.1 5.5 7.6M8 5.1l2.5 2.5" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SparkleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M6.4 1.6l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" fill="currentColor" />
      <path d="M11.2 9.2l.45 1.35 1.35.45-1.35.45-.45 1.35-.45-1.35-1.35-.45 1.35-.45.45-1.35Z" fill="currentColor" opacity=".65" />
    </svg>
  )
}

export default ContentManagementPage
