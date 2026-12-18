import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AskAssistant, useAgent, useAgentScene } from '../../features/creator-agent'
import './AlbumDetailPage.css'

const fallbackAlbum = {
  title: '一纸婚书掀翻侯府',
  cover: '/assets/drama-covers/hunshu.png',
  episodes: 5,
  updated: 5,
  albumStatus: '已上架',
  huolongStatus: '已发布',
  tencentStatus: '已发布',
  createdAt: '2026-05-20 11:13:47',
  contractStatus: '已生效',
}

const detailTabs = ['正片管理', '二创视频', '预告片视频']

const DEFAULT_REJECT_REASON = '因您提供的投诉材料无法证明其版权归属，如需继续投诉，请补充提供版权证明材料（包括但不限于原文首发链接及对应的账号后台运营页面创作者/实名认证信息截图、作品发布截图、影视版权授权文件、账号内容授权书、著作权登记证书等），请提供与账号后台创作者/实名认证信息一致的权利人信息材料，如您是代理人请按照代理投诉流程填写信息、提交材料，谢谢'

const SIMULATE_RESULTS = [
  {
    key: 'approved',
    label: '模拟通过',
    complaintResult: '通过',
    reason: '',
    albumResults: [],
  },
  {
    key: 'rejected',
    label: '模拟未通过',
    complaintResult: '未通过',
    reason: DEFAULT_REJECT_REASON,
    // 对多个相似专辑的投诉结果（展示时不带专辑名，仅按「专辑N」列出原因）
    albumResults: [
      { reason: '您提供的材料无法证明您的账号为该作品的权利人，请补充提供与账号后台创作者/实名认证信息一致的权利人材料' },
      { reason: '投诉材料中缺少作品首发链接及对应的后台运营页面截图，无法佐证作品首发时间与权利归属' },
      { reason: '材料载明的著作权人与被投诉作品的签约主体不一致，请核对后重新提交' },
    ],
  },
]

// 投诉单统一审核结果：审核中 / 通过 / 未通过
function getComplaintStatus(complaint) {
  if (!complaint) return ''
  if (complaint.result === '审核中') return 'pending'
  if (complaint.result === '通过') return 'approved'
  if (complaint.result === '未通过') return 'rejected'
  return ''
}

const videoRows = [
  { order: 1, episode: 1, title: '断粮夜的交易', cover: '/assets/album-detail/video-thumb-01.png', createdAt: '2026-05-20 11:40', views: 218400, likes: 10860, comments: 942, status: '审核通过' },
  { order: 2, episode: 2, title: '祠堂翻案', cover: '/assets/album-detail/video-thumb-02.png', createdAt: '2026-05-22 12:00', views: 186300, likes: 9214, comments: 806, status: '审核通过' },
  { order: 3, episode: 3, title: '契约成婚', cover: '/assets/album-detail/video-thumb-03.png', createdAt: '2026-05-25 12:00', views: 152700, likes: 7640, comments: 655, status: '审核通过' },
  { order: 4, episode: 4, title: '知县夜审', cover: '/assets/album-detail/video-thumb-04.png', createdAt: '2026-05-28 12:00', views: 96400, likes: 4180, comments: 372, status: '审核通过' },
  { order: 5, episode: 5, title: '盐引暗账', cover: '/assets/album-detail/video-thumb-05.png', createdAt: '2026-06-02 12:00', views: 48120, likes: 2360, comments: 208, status: '审核通过' },
].map((video) => ({ ...video, cover: '/assets/drama-covers/hunshu.png' }))

function AlbumDetailPage({ album, onBack, onEdit, onUpgrade, onShellUpload, onComplaintChange, onBackfillVideo, onBackfillAlbum, onBatchSchedule }) {
  const [activeTab, setActiveTab] = useState('正片管理')
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [showRightDefenseModal, setShowRightDefenseModal] = useState(false)
  const [showSupplementModal, setShowSupplementModal] = useState(false)
  const [complaint, setComplaint] = useState(album?.rightsComplaint || null)
  const [showSubmitSuccessModal, setShowSubmitSuccessModal] = useState(false)
  const [supplementMode, setSupplementMode] = useState('new') // 'new' | 'recomplaint'
  const currentAlbum = useMemo(() => ({ ...fallbackAlbum, ...(album || {}) }), [album])
  const isShellOnly = Boolean(currentAlbum.shellOnly)
  const isDuplicateAlbum = Boolean(
    currentAlbum.duplicated || currentAlbum.duplicateAlbums || currentAlbum.duplicateAlbum
  )
  const takenDownInfo = currentAlbum.takenDown || null
  const isTakenDown = Boolean(takenDownInfo)
  const complaintStatus = getComplaintStatus(complaint)

  // 演示用：模拟不同审核结果，真实接入后可删除
  const applyComplaintResult = (preset) => {
    const next = {
      ...complaint,
      result: preset.complaintResult,
      reason: preset.reason || '',
      albumResults: preset.albumResults || [],
      reviewedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    }
    setComplaint(next)
    if (onComplaintChange) onComplaintChange(currentAlbum, next)
  }

  const [currentVideoRows, setCurrentVideoRows] = useState(() => {
    if (currentAlbum.videos) return currentAlbum.videos
    if (isShellOnly) return []
    return videoRows
  })

  useEffect(() => {
    if (currentAlbum.videos) setCurrentVideoRows(currentAlbum.videos)
    else if (isShellOnly) setCurrentVideoRows([])
    else setCurrentVideoRows(videoRows)
  }, [currentAlbum, isShellOnly])

  // 专辑切换时同步该专辑已有的维权投诉单状态，避免覆盖当前弹窗内刚提交的数据
  useEffect(() => {
    setComplaint((prev) => {
      const incoming = album?.rightsComplaint || null
      const same = JSON.stringify({
        result: prev?.result || '',
        reason: prev?.reason || '',
        description: prev?.description || '',
        albumResults: prev?.albumResults || [],
      }) === JSON.stringify({
        result: incoming?.result || '',
        reason: incoming?.reason || '',
        description: incoming?.description || '',
        albumResults: incoming?.albumResults || [],
      })
      return same ? prev : incoming
    })
  }, [album])

  // 移除关联的短视频：从专辑中移除（视频本身保留为独立短视频）
  const handleRemoveVideo = () => {
    if (!removeTarget) return
    setCurrentVideoRows((prev) =>
      prev
        .filter((v) => v.episode !== removeTarget.episode)
        .map((v, index) => ({ ...v, order: index + 1, episode: index + 1 }))
    )
    setRemoveTarget(null)
  }

  const { send, setOpen, appendCard } = useAgent()

  const isSingleEpisode = Number(currentAlbum.episodes) === 1
  const needsSupplement = isShellOnly && currentAlbum.shellType === 'album' && Number(currentAlbum.episodes) === 1

  const handleUploadClick = () => {
    if (isShellOnly) {
      // 剧壳需先补充专辑资料，才能继续上传视频
      if (onUpgrade) onUpgrade(currentAlbum)
      else if (!needsSupplement && onShellUpload) onShellUpload(currentAlbum)
      return
    }
    if (isSingleEpisode) {
      setShowUpgradeModal(true)
      return
    }
    // 多集专辑 / 合集 → 直接进入上传视频页
    if (onShellUpload) onShellUpload(currentAlbum)
  }

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 })
    document.documentElement.scrollTop = 0
  }, [currentAlbum.title])



  useAgentScene({
    key: 'albumDetail',
    profile: 'review',
    displayName: '专辑详情',
    greeting: `已切到《${currentAlbum.title}》详情。我可以解释这部作品的正片审核、上传规范、播放顺序和高光集配置。`,
    placeholder: '问问这部专辑的视频、审核或配置…',
    quickQuestions: [
      '这部专辑当前状态是否正常？',
      '正片管理里哪些视频需要处理？',
      '高光集配置有什么注意事项？',
    ],
    pageActions: [
      {
        label: '整体诊断',
        prompt: `请基于这部专辑《${currentAlbum.title}》的上架状态、正片数量、视频审核状态和分账配置，帮我做一次整体诊断。`,
      },
    ],
    handoff: {
      label: '联系人工客服',
      prompt: `我对这部专辑《${currentAlbum.title}》的处理结果有争议或疑问。请告诉我转人工需要准备哪些信息和怎么联系。`,
    },
    getContext: () => ({
      albums: [
        {
          title: currentAlbum.title,
          episodes: currentAlbum.episodes,
          updated: currentAlbum.updated,
          albumStatus: currentAlbum.albumStatus,
          huolongStatus: currentAlbum.huolongStatus,
          tencentStatus: currentAlbum.tencentStatus,
          contractStatus: currentAlbum.contractStatus,
          createdAt: currentAlbum.createdAt,
        },
      ],
      videos: currentVideoRows.map((video) => ({
        title: `原创 ${video.episode}`,
        order: video.order,
        status: video.status,
        createdAt: video.createdAt,
        views: video.views,
      })),
      focusAlbum: {
        title: currentAlbum.title,
        albumStatus: currentAlbum.albumStatus,
        contractStatus: currentAlbum.contractStatus,
      },
    }),
  })

  const askStatus = (label, value) => {
    setOpen(true)
    send(`这部专辑《${currentAlbum.title}》的${label}是「${value}」，请解释这个状态意味着什么，我接下来要做什么？`)
  }

  const askVideoStatus = (video) => {
    setOpen(true)
    send(`这部专辑《${currentAlbum.title}》的「原创 ${video.episode}」当前视频状态是「${video.status}」，请解释这个状态并给出处理建议。`)
  }

  // 已上架专辑：侧栏给出简化版数据分析报告，并提供进入 Agent 查看详细报告的入口
  const askAiDataAnalysis = () => {
    setOpen(true)
    const videos = currentVideoRows
    const withViews = videos.filter((v) => Number(v.views) > 0)
    const totalViews = withViews.length
      ? withViews.reduce((sum, v) => sum + Number(v.views || 0), 0)
      : Number(currentAlbum.playCount || 0)
    const totalLikes = withViews.reduce((sum, v) => sum + Number(v.likes || 0), 0)
    const totalComments = withViews.reduce((sum, v) => sum + Number(v.comments || 0), 0)
    const avgViews = withViews.length ? Math.round(totalViews / withViews.length) : 0
    const top = withViews.reduce((best, v) => (!best || Number(v.views) > Number(best.views) ? v : best), null)
    const lowest = withViews.reduce((best, v) => (!best || Number(v.views) < Number(best.views) ? v : best), null)
    const format = (n) => Number(n || 0).toLocaleString('zh-CN')
    const episodeCount = videos.length || Number(currentAlbum.episodes || 0)
    const overall = withViews.length
      ? `${withViews.length} 集累计播放 ${format(totalViews)}，集均 ${format(avgViews)}；累计点赞 ${format(totalLikes)}、评论 ${format(totalComments)}。`
      : `共 ${episodeCount} 集，专辑累计播放 ${format(totalViews)}；分集播放明细暂未产出。`
    const spread = withViews.length
      ? `播放最高为第 ${top?.episode ?? '-'} 集（${format(top?.views)}），最低为第 ${lowest?.episode ?? '-'} 集（${format(lowest?.views)}），后续集数的自然衰减属正常，需结合完播率判断是否异常。`
      : '当前没有分集播放数据，暂不做流失归因；建议先观察首轮播后数据再下结论。'
    const answer = `**《${currentAlbum.title}》简化版数据分析**\n\n` +
      `1. **整体表现**：${overall}\n` +
      `2. **分集差异**：${spread}\n` +
      `3. **重点结论**：${withViews.length ? '分集播放随集数递减，优先检查集尾悬念是否承接下一集、开场是否及时给出戏剧动作。' : '已上架作品处于数据积累期，重点是保证更新节奏与首集开场钩子。'}\n` +
      `4. **建议动作**：进入 Agent 查看详细报告，可下钻到分集留存、流失时间点与同题材基准对比。\n\n` +
      `当前状态：${currentAlbum.albumStatus} · 数据口径：站内演示数据。`
    send(`请给出《${currentAlbum.title}》的简化版数据分析报告，包含整体表现、分集差异、重点结论与建议动作。`, undefined, {
      fallbackReply: answer,
    }).then(() => {
      appendCard({
        kind: 'actions',
        title: '详细报告',
        desc: '以上是简化版报告，分集留存与流失归因可在 Agent 中查看。',
        actions: [
          { label: '进入 Agent 查看详细报告', intent: 'agent', navigate: 'conversation' },
        ],
      })
    })
  }

  return (
    <div className="album-detail-page">
      <section className="ad-panel" aria-label="专辑详情">
        <div className="ad-breadcrumb">
          <div className="ad-breadcrumb-main">
            <button type="button" onClick={onBack}>‹ 返回</button>
            <span>/</span>
            <strong>专辑详情</strong>
          </div>
          <AskAssistant
            as="a"
            className="ad-upload-rule"
            prompt="上传视频和正片有哪些规范？格式、码率、时长、封面和审核有什么要求？"
          >
            上传规范 ?
          </AskAssistant>
        </div>

        <div className="ad-summary-card">
          <div className="ad-summary-main">
            <img className="ad-summary-cover" src={currentAlbum.cover} alt={currentAlbum.title} />
            <div className="ad-summary-info">
            <div className="ad-title-line">
              <h1>{currentAlbum.title}</h1>
            </div>
            <div className="ad-summary-stat strong">专辑正片集数：{currentVideoRows.length}/{currentAlbum.episodes}</div>
            <div className="ad-summary-stat">
              <span>全部视频：{currentVideoRows.length}</span>
              <span>会员分账视频：0</span>
              <span>原创视频：{currentVideoRows.length}</span>
            </div>
            {isDuplicateAlbum && (
              <div className={`ad-duplicate-tip ${complaintStatus ? complaintStatus : 'danger'}`} role="status">
                <ShieldAlertIcon />
                {complaintStatus === 'pending' && (
                  <>
                    <span>您的投诉单正在审核中</span>
                    <div className="ad-tip-simulate">
                      {SIMULATE_RESULTS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          className="ad-duplicate-link"
                          onClick={() => applyComplaintResult(preset)}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {complaintStatus === 'approved' && (
                  <span>您对相似专辑的投诉审核通过，您的专辑已自动进入审核，请耐心等待</span>
                )}
                {complaintStatus === 'rejected' && (
                  <span>
                    {'您对相似专辑的投诉审核未通过，您的专辑无法上架。如果您对投诉结果存在疑问，可以点击'}
                    <button
                      type="button"
                      className="ad-duplicate-link"
                      onClick={() => {
                        setSupplementMode('recomplaint')
                        setShowSupplementModal(true)
                      }}
                    >
                      「查看详情」
                    </button>
                    {'查看驳回理由或进行二次投诉'}
                  </span>
                )}
                {!complaintStatus && (
                  <span>
                    您的专辑与站内已上架专辑重复，若您是专辑原始权利人，可点击
                    <button type="button" className="ad-duplicate-link" onClick={() => setShowRightDefenseModal(true)}>
                      「一键维权」
                    </button>
                    投诉重复专辑
                  </span>
                )}
              </div>
            )}
          </div>
            <div className="ad-summary-actions">
              {currentAlbum.albumStatus === '已上架' && (
                <button
                  type="button"
                  className="ad-creative-analysis-btn"
                  title="在侧栏生成简化版数据分析报告"
                  onClick={askAiDataAnalysis}
                >
                  <SparkleIcon />
                  AI 数据分析
                </button>
              )}
              <button
                type="button"
                className="ad-upload-btn"
                onClick={handleUploadClick}
                title={isShellOnly ? '补充专辑资料后可上传视频' : ''}
              >
                {isShellOnly ? '补充专辑资料' : '上传视频'}
              </button>
              {!isShellOnly && (
                <button
                  type="button"
                  className="ad-backfill-images-btn"
                  onClick={() => onBackfillAlbum && onBackfillAlbum(currentAlbum)}
                >
                  <UploadIcon />
                  补传素材图
                  <span className="ad-backfill-recommend">推荐</span>
                </button>
              )}
              <button
                type="button"
                className="ad-edit-btn"
                onClick={onEdit}
              >
                {isShellOnly ? '修改剧壳信息' : '修改资料'}
              </button>
            </div>
          </div>

          {isTakenDown && (
            <div className="ad-takedown-banner" role="alert">
              <ShieldAlertIcon />
              <div className="ad-takedown-content">
                <p>
                  {'经用户投诉并经平台审核，您的专辑被投诉存在侵权行为已被删除，投诉单号：'}
                  {takenDownInfo.ticketNo}
                  {'，申诉码：'}
                  {takenDownInfo.appealCode}
                  {'。如您需查看该投诉详情或对该审核结果有异议，可登录「腾讯文犀·侵权投诉平台」查看及绑定申诉码进行申诉。'}
                </p>
              </div>
            </div>
          )}
        </div>

        <nav className="ad-tabs" aria-label="专辑视频类型">
          {detailTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? 'active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        <div className="ad-tools">
          <div className="ad-batch-tip">
            定时时间将外显为「专辑预计上线时间」
          </div>
          <button type="button">AI 批量标题</button>
          <button type="button">调整播放顺序</button>
          <button type="button" onClick={() => onBatchSchedule && onBatchSchedule(currentAlbum)}>批量定时</button>
          <AskAssistant prompt="什么是高光集？设置高光集对作品有什么影响？怎么挑选高光集？">
            <button type="button">高光集配置</button>
          </AskAssistant>
        </div>

        {activeTab === '正片管理' ? (
          <VideoTable
            videos={currentVideoRows}
            onAskVideoStatus={askVideoStatus}
            onRemoveVideo={(video) => setRemoveTarget(video)}
            onBackfillVideo={(video) => onBackfillVideo && onBackfillVideo(video, currentAlbum)}
          />
        ) : (
          <EmptyTab title={activeTab} />
        )}
      </section>

      {/* 升级引导弹窗 */}
      {showUpgradeModal && (
        <div className="ad-upgrade-modal">
          <div className="ad-upgrade-card">
            <div className="ad-upgrade-title">升级为多集专辑</div>
            <div className="ad-upgrade-desc">
              该专辑总集数为1集，需要修改总集数并补全专辑信息才能继续上传。
            </div>
            <div className="ad-upgrade-actions">
              <button
                type="button"
                className="ad-upgrade-btn ad-upgrade-cancel"
                onClick={() => setShowUpgradeModal(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="ad-upgrade-btn ad-upgrade-confirm"
                onClick={() => {
                  setShowUpgradeModal(false)
                  if (onUpgrade) onUpgrade(currentAlbum)
                }}
              >
                去补全
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 移除关联视频确认弹窗 */}
      {removeTarget && (
        <div className="ad-upgrade-modal">
          <div className="ad-upgrade-card">
            <div className="ad-upgrade-title">移除关联视频</div>
            <div className="ad-upgrade-desc">
              移除后该视频将从专辑中拿掉，视频本身保留为独立短视频。确认移除「第{removeTarget.episode}集」吗？
            </div>
            <div className="ad-upgrade-actions">
              <button
                type="button"
                className="ad-upgrade-btn ad-upgrade-cancel"
                onClick={() => setRemoveTarget(null)}
              >
                取消
              </button>
              <button
                type="button"
                className="ad-upgrade-btn ad-upgrade-confirm"
                onClick={handleRemoveVideo}
              >
                确认移除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 发起维权弹窗 */}
      {showRightDefenseModal && (
        <div className="ad-upgrade-modal">
          <div className="ad-upgrade-card ad-rights-card">
            <div className="ad-upgrade-title">发起维权</div>
            <div className="ad-upgrade-desc">
              检测到您的专辑与站内已上架专辑重复，您可以在补充材料后发起维权，投诉重复专辑下架
            </div>
            <div className="ad-upgrade-actions">
              <button
                type="button"
                className="ad-upgrade-btn ad-upgrade-cancel"
                onClick={() => setShowRightDefenseModal(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="ad-upgrade-btn ad-upgrade-confirm"
                onClick={() => {
                  setSupplementMode('new')
                  setShowRightDefenseModal(false)
                  setShowSupplementModal(true)
                }}
              >
                补充材料
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 补充材料弹窗 */}
      {showSupplementModal && (
        <SupplementModal
          album={currentAlbum}
          isRecomplaint={supplementMode === 'recomplaint'}
          rejectReason={complaint?.reason || ''}
          rejectReasons={(complaint?.albumResults || []).map((item) => item.reason).filter(Boolean)}
          initialValues={{
            contactName: complaint?.contactName || '',
            contactPhone: complaint?.contactPhone || '',
            contactEmail: complaint?.contactEmail || '',
            rightType: complaint?.rightType || '',
            firstPublishUrl: complaint?.firstPublishUrl || '',
            description: complaint?.description || '',
            albumName: complaint?.albumName || '',
            idCard: complaint?.idCard || null,
            attachments: complaint?.attachments || [],
          }}
          onClose={() => setShowSupplementModal(false)}
          onSubmit={(payload) => {
            const next = { ...complaint, ...payload, result: '审核中', reason: '', reviewedAt: '' }
            setComplaint(next)
            setShowSupplementModal(false)
            setSupplementMode('new')
            setShowSubmitSuccessModal(true)
            if (onComplaintChange) onComplaintChange(currentAlbum, next)
          }}
        />
      )}

      {/* 提交成功弹窗 */}
      {showSubmitSuccessModal && (
        <div className="ad-upgrade-modal">
          <div className="ad-upgrade-card ad-success-card">
            <div className="ad-success-icon">
              <CheckCircleIcon />
            </div>
            <div className="ad-upgrade-title">提交成功</div>
            <div className="ad-upgrade-desc">
              您已成功提交投诉，后续投诉结果将通过站内信通知您，您也可以在专辑详情页面查看审核结果。
            </div>
            <div className="ad-upgrade-actions">
              <button
                type="button"
                className="ad-upgrade-btn ad-upgrade-confirm"
                onClick={() => setShowSubmitSuccessModal(false)}
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

const RIGHT_TYPES = ['著作权', '名誉权', '肖像权', '隐私权', '商誉权', '商标权', '其他']

// 演示数据：平台账号已留存的联系人信息，可带入投诉单并支持修改
const DEFAULT_ACCOUNT_CONTACT = {
  name: '陈晓',
  phone: '13800138000',
  email: 'chenxiao@example.com',
}

// 平台已有版权材料（演示数据）
const EXISTING_MATERIAL_GROUPS = [
  {
    key: 'copyright',
    title: '版权证明材料',
    files: [
      { name: '版权登记证书.png', url: '/assets/content-management/album-thumb-01.png' },
      { name: '作品登记受理通知书.png', url: '/assets/content-management/album-thumb-07.png' },
    ],
  },
  {
    key: 'process',
    title: '生成过程和工程文件截图',
    files: [
      { name: '工程文件截图-01.jpg', url: '/assets/content-management/album-thumb-09.png' },
      { name: '工程文件截图-02.jpg', url: '/assets/content-management/album-thumb-03.png' },
      { name: '生成过程截图.jpg', url: '/assets/content-management/album-thumb-05.png' },
    ],
  },
]

function formatFileSize(bytes) {
  if (!bytes) return ''
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  return `${Math.max(1, Math.round(bytes / 1024))}KB`
}

function SupplementModal({ album, initialValues, isRecomplaint, rejectReason, rejectReasons = [], onClose, onSubmit }) {
  // 首次投诉时可修改专辑名称；二次投诉沿用上次提交的名称，不可修改
  const [form, setForm] = useState({
    contactName: initialValues?.contactName || DEFAULT_ACCOUNT_CONTACT.name,
    contactPhone: initialValues?.contactPhone || DEFAULT_ACCOUNT_CONTACT.phone,
    contactEmail: initialValues?.contactEmail || DEFAULT_ACCOUNT_CONTACT.email,
    rightType: initialValues?.rightType || '',
    firstPublishUrl: initialValues?.firstPublishUrl || '',
    description: initialValues?.description || '',
    albumName: initialValues?.albumName || album?.title || '',
  })
  const [submitted, setSubmitted] = useState(false)
  // 二次投诉时回填上次提交的补充材料占位
  const [extraFiles, setExtraFiles] = useState(() =>
    (isRecomplaint ? initialValues?.attachments || [] : []).map((name) => ({
      name,
      size: 0,
      placeholder: true,
    }))
  )
  const [previewFile, setPreviewFile] = useState(null)
  // 二次投诉时回填上次提交的身份证占位（演示用占位图）
  const [idCards, setIdCards] = useState(() => {
    if (!isRecomplaint || !initialValues?.idCard) return { front: null, back: null }
    const toPlaceholder = (name, url) =>
      name ? { name, size: 0, url, placeholder: true } : null
    return {
      front: toPlaceholder(initialValues.idCard.front, '/assets/content-management/album-thumb-01.png'),
      back: toPlaceholder(initialValues.idCard.back, '/assets/content-management/album-thumb-07.png'),
    }
  })
  const fileInputRef = useRef(null)
  const idFrontInputRef = useRef(null)
  const idBackInputRef = useRef(null)

  const rightTypeError = submitted && !form.rightType ? '请选择权利类型' : ''
  const urlError = submitted && !form.firstPublishUrl.trim() ? '请填写首发地址链接' : ''
  const descError = submitted && !form.description.trim() ? '请填写投诉描述' : ''
  const albumNameError = submitted && !form.albumName.trim() ? '请填写专辑名称' : ''
  const contactNameError = submitted && !form.contactName.trim() ? '请填写联系人' : ''
  const contactPhoneError = submitted && !form.contactPhone.trim()
    ? '请填写联系电话'
    : submitted && !/^1\d{10}$/.test(form.contactPhone.trim())
      ? '请填写正确的11位手机号'
      : ''
  const contactEmailError = submitted && !form.contactEmail.trim()
    ? '请填写联系邮箱'
    : submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())
      ? '请填写正确的邮箱地址'
      : ''
  const idCardError = submitted && (!idCards.front || !idCards.back)
    ? (!idCards.front && !idCards.back ? '请上传身份证人像面和国徽面' : !idCards.front ? '请上传身份证人像面' : '请上传身份证国徽面')
    : ''
  const extraFilesError = submitted && extraFiles.length === 0 ? '请上传补充材料' : ''

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const handlePickIdCard = (side, event) => {
    const file = (event.target.files || [])[0]
    if (file) {
      setIdCards((prev) => {
        if (prev[side]?.url?.startsWith('blob:')) URL.revokeObjectURL(prev[side].url)
        return {
          ...prev,
          [side]: { name: file.name, size: file.size, url: URL.createObjectURL(file) },
        }
      })
    }
    event.target.value = ''
  }

  const handleRemoveIdCard = (side) => {
    setIdCards((prev) => {
      if (prev[side]?.url?.startsWith('blob:')) URL.revokeObjectURL(prev[side].url)
      return { ...prev, [side]: null }
    })
  }

  const handlePickFiles = (event) => {
    const picked = Array.from(event.target.files || []).map((file) => ({
      name: file.name,
      size: file.size,
    }))
    if (picked.length) setExtraFiles((prev) => [...prev, ...picked])
    event.target.value = ''
  }

  const handleRemoveFile = (index) => {
    setExtraFiles((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
  }

  const handleSubmit = () => {
    setSubmitted(true)
    if (
      !form.contactName.trim() ||
      !form.contactPhone.trim() ||
      !form.contactEmail.trim() ||
      !form.rightType ||
      !form.firstPublishUrl.trim() ||
      !form.description.trim() ||
      !form.albumName.trim() ||
      !idCards.front ||
      !idCards.back ||
      extraFiles.length === 0
    ) return
    onSubmit({
      contactName: form.contactName.trim(),
      contactPhone: form.contactPhone.trim(),
      contactEmail: form.contactEmail.trim(),
      rightType: form.rightType,
      firstPublishUrl: form.firstPublishUrl.trim(),
      description: form.description.trim(),
      attachments: extraFiles.map((file) => file.name),
      albumTitle: album.title,
      albumName: form.albumName.trim(),
      idCard: {
        front: idCards.front.name,
        back: idCards.back.name,
      },
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    })
  }

  return (
    <div className="ad-supplement-modal">
      <div className="ad-supplement-card">
        <div className="ad-supplement-head">
          <div>
            <h3>{isRecomplaint ? '投诉详情' : '发起投诉'}</h3>
          </div>
          <button type="button" className="ad-supplement-close" onClick={onClose}>×</button>
        </div>

        <div className="ad-supplement-body">
          {isRecomplaint && (rejectReasons.length > 0 || rejectReason) && (
            <section className="ad-supplement-section">
              <div className="ad-supplement-reject">
                {rejectReasons.length > 0 ? (
                  <>
                    <p>您对以下相似专辑的投诉未通过审核，具体原因如下：</p>
                    {rejectReasons.map((reason, index) => (
                      // 仅按「专辑N」展示，不展示具体专辑名
                      <p key={index}>专辑{index + 1}：{reason}</p>
                    ))}
                  </>
                ) : (
                  <p>{rejectReason}</p>
                )}
              </div>
            </section>
          )}

          <section className="ad-supplement-section">
            <h4>联系人信息</h4>
            <div className="ad-contact-grid">
              <div className="ad-field">
                <label htmlFor="complaint-contact-name">
                  联系人<span className="required">*</span>
                </label>
                <input
                  id="complaint-contact-name"
                  type="text"
                  placeholder="请填写联系人姓名"
                  value={form.contactName}
                  onChange={(event) => updateField('contactName', event.target.value)}
                />
                {contactNameError && <em className="ad-field-error">{contactNameError}</em>}
              </div>
              <div className="ad-field">
                <label htmlFor="complaint-contact-phone">
                  联系电话<span className="required">*</span>
                </label>
                <input
                  id="complaint-contact-phone"
                  type="text"
                  maxLength={11}
                  placeholder="请填写11位手机号"
                  value={form.contactPhone}
                  onChange={(event) => updateField('contactPhone', event.target.value.replace(/\D/g, ''))}
                />
                {contactPhoneError && <em className="ad-field-error">{contactPhoneError}</em>}
              </div>
              <div className="ad-field">
                <label htmlFor="complaint-contact-email">
                  联系邮箱<span className="required">*</span>
                </label>
                <input
                  id="complaint-contact-email"
                  type="text"
                  placeholder="请填写联系邮箱"
                  value={form.contactEmail}
                  onChange={(event) => updateField('contactEmail', event.target.value)}
                />
                {contactEmailError && <em className="ad-field-error">{contactEmailError}</em>}
              </div>
            </div>
          </section>

          <section className="ad-supplement-section">
            <h4>专辑信息</h4>
            <div className="ad-field">
              <label htmlFor="complaint-album-name">
                专辑名称<span className="required">*</span>
              </label>
              <input
                id="complaint-album-name"
                type="text"
                placeholder="请填写专辑名称"
                value={form.albumName}
                readOnly={isRecomplaint}
                onChange={(event) => updateField('albumName', event.target.value)}
              />
              <p className="ad-field-hint">需与提交的版权材料以及站外首发链接的作品名称一致</p>
              {albumNameError && <em className="ad-field-error">{albumNameError}</em>}
            </div>

            <div className="ad-field">
              <span className="ad-field-label">已有版权材料<span className="required">*</span></span>
              {EXISTING_MATERIAL_GROUPS.map((group) => (
                <div className="ad-material-group" key={group.key}>
                  <div className="ad-material-group-title">{group.title}</div>
                  <ul className="ad-material-list">
                    {group.files.map((file) => (
                      <li key={file.name}>
                        <button type="button" className="ad-material-item" onClick={() => setPreviewFile(file)}>
                          <span className="ad-material-icon"><FileIcon /></span>
                          <span className="ad-material-name">{file.name}</span>
                          <em>预览</em>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="ad-field">
              <span className="ad-field-label">
                原始权利人身份证信息<span className="required">*</span>
              </span>
              <div className="ad-idcard-row">
                {[
                  { side: 'front', label: '人像面', ref: idFrontInputRef },
                  { side: 'back', label: '国徽面', ref: idBackInputRef },
                ].map(({ side, label, ref }) => (
                  <div className="ad-idcard-item" key={side}>
                    {idCards[side] ? (
                      <div className="ad-idcard-preview">
                        <img src={idCards[side].url} alt={idCards[side].name} />
                        {idCards[side].placeholder && (
                          <span className="ad-idcard-placeholder-badge">已上传</span>
                        )}
                        <div className="ad-idcard-preview-ops">
                          <button type="button" onClick={() => ref.current?.click()}>重新上传</button>
                          <button type="button" className="danger" onClick={() => handleRemoveIdCard(side)}>删除</button>
                        </div>
                      </div>
                    ) : (
                      <button type="button" className="ad-idcard-trigger" onClick={() => ref.current?.click()}>
                        <UploadIcon />
                        <span>上传身份证{label}</span>
                        <em>支持 jpg/png 格式</em>
                      </button>
                    )}
                    <input
                      ref={ref}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={(event) => handlePickIdCard(side, event)}
                      hidden
                    />
                  </div>
                ))}
              </div>
              {idCardError && <em className="ad-field-error">{idCardError}</em>}
            </div>

            <div className="ad-field">
              <span className="ad-field-label">
                权利类型<span className="required">*</span>
              </span>
              <select
                className="ad-select"
                value={form.rightType}
                onChange={(event) => updateField('rightType', event.target.value)}
              >
                <option value="">请选择权利类型</option>
                {RIGHT_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              {rightTypeError && <em className="ad-field-error">{rightTypeError}</em>}
            </div>

            <div className="ad-field">
              <label htmlFor="first-publish-url">
                首发地址链接<span className="required">*</span>
              </label>
              <input
                id="first-publish-url"
                type="text"
                placeholder="请填写作品首发地址链接，用于证明您是原始权利人"
                value={form.firstPublishUrl}
                onChange={(event) => updateField('firstPublishUrl', event.target.value)}
              />
              {urlError && <em className="ad-field-error">{urlError}</em>}
            </div>
          </section>

          <section className="ad-supplement-section">
            <h4>投诉信息</h4>
            {isRecomplaint && (
              <p className="ad-supplement-tip">补充材料提交后将重新发起投诉，平台会重新审核。</p>
            )}
            <div className="ad-field">
              <label htmlFor="complaint-description">
                投诉描述<span className="required">*</span>
              </label>
              <textarea
                id="complaint-description"
                rows={4}
                placeholder="请说明作品的创作与手法情况，用于证明您是原始权利人"
                value={form.description}
                onChange={(event) => updateField('description', event.target.value)}
              />
              {descError && <em className="ad-field-error">{descError}</em>}
            </div>

            <div className="ad-field">
              <span className="ad-field-label">补充材料<span className="required">*</span></span>
              <div className="ad-upload-row">
                <button type="button" className="ad-upload-trigger" onClick={() => fileInputRef.current?.click()}>
                  <UploadIcon />
                  上传文件
                </button>
                <span className="ad-upload-hint">支持上传多个文件</span>
                <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.zip" onChange={handlePickFiles} hidden />
              </div>
              {extraFiles.length > 0 && (
                <ul className="ad-file-list">
                  {extraFiles.map((file, index) => (
                    <li key={`${file.name}-${index}`}>
                      <FileIcon />
                      <span className="ad-file-name">{file.name}</span>
                      <span className="ad-file-size">{formatFileSize(file.size)}</span>
                      <button type="button" className="ad-file-remove" onClick={() => handleRemoveFile(index)}>移除</button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="ad-material-requirements">
                <p>您需要上传以下材料：</p>
                <ol>
                  <li>该作品生成过程：因创建专辑时您已提供相应材料，此项可以在之前的基础上进行补充。至少4张根据提示词或分镜图生成人物、场景和视频的截图，以及对应视频片段的剪辑工程文件截图；</li>
                  <li>该作品首发平台的过审截图，图中需要包含发布账号的头像、昵称；</li>
                  <li>发布账号的首发平台（抖音、红果、快手等）后台个人信息页面截图，如是红果后台截图，个人信息页截图需为“版权方的认证”或者是“创作者身份信息”认证；</li>
                  <li>与首发平台签署的授权合同，必须提供【授权性质】所在页，不能打码；</li>
                  <li>其他能证明版权的影视版权授权文件、视听/美术作品的著作权登记证书（如有建议提供）</li>
                </ol>
              </div>
              {extraFilesError && <em className="ad-field-error">{extraFilesError}</em>}
            </div>
          </section>
        </div>

        <div className="ad-supplement-foot">
          <button type="button" className="ad-supplement-btn cancel" onClick={onClose}>
            取消
          </button>
          <button type="button" className="ad-supplement-btn submit" onClick={handleSubmit}>
            {isRecomplaint ? '提交并再次投诉' : '提交'}
          </button>
        </div>
      </div>

      {previewFile && (
        <div className="ad-preview-mask" onClick={() => setPreviewFile(null)}>
          <div className="ad-preview-card" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="ad-preview-close" onClick={() => setPreviewFile(null)}>×</button>
            <img src={previewFile.url} alt={previewFile.name} />
            <p>{previewFile.name}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function FileIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3.2 1.8H8.4L10.8 4.2V12.2H3.2V1.8Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M8.4 1.8V4.2H10.8" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  )
}

function SparkleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1.4 8.3 5.1 12 6.4 8.3 7.7 7 11.4 5.7 7.7 2 6.4 5.7 5.1 7 1.4Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M11.3 1.8v2M10.3 2.8h2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 9.5V2.5M7 2.5 4.3 5.2M7 2.5l2.7 2.7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.5 9.2v2.1h9V9.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
      <circle cx="17" cy="17" r="15" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10.5 17.4 15 21.8 23.6 12.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ShieldAlertIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 1.8 13.2 3.4V8c0 3.2-2.2 5.4-5.2 6.2-3 -.8-5.2-3-5.2-6.2V3.4L8 1.8Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M8 5.2v3.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="8" cy="10.6" r=".7" fill="currentColor" />
    </svg>
  )
}

function VideoTable({ videos, onAskVideoStatus, onRemoveVideo, onBackfillVideo }) {
  if (!videos.length) {
    return (
      <div className="ad-empty-videos">
        <strong>暂无视频</strong>
        <p>补充专辑资料后可上传视频</p>
      </div>
    )
  }

  return (
    <table className="ad-video-table">
      <thead>
        <tr>
          <th>播放顺序</th>
          <th>视频</th>
          <th>视频状态</th>
          <th>付费类型</th>
          <th>分账权益到期日</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        {videos.map((video) => (
          <tr key={video.order}>
            <td className="ad-order-cell">{video.order}</td>
            <td>
              <div className="ad-video-info">
                {video.cover ? (
                  <img src={video.cover} alt={video.title || `第${video.episode}集`} />
                ) : (
                  <div className="ad-video-cover-empty">暂无封面</div>
                )}
                <div className="ad-video-meta">
                  <div className="ad-video-title">
                    <span>第{video.episode}集</span>
                    {video.title || '正片'}
                  </div>
                  <div className="ad-video-date">{video.createdAt}</div>
                  <div className="ad-video-stats" aria-label="视频数据">
                    <span className="ad-stat-icon ad-stat-play" />{video.views}
                    <span className="ad-stat-icon ad-stat-like" />{video.likes}
                    <span className="ad-stat-icon ad-stat-comment" />{video.comments}
                  </div>
                </div>
              </div>
            </td>
            <td>
              <button
                type="button"
                className={`ad-pass-status ${video.status === '审核中' ? 'reviewing' : ''}`}
                onClick={() => onAskVideoStatus(video)}
              >
                <span />
                {video.status}
              </button>
            </td>
            <td>免费</td>
            <td>-</td>
            <td>
              <div className="ad-video-ops">
                <button type="button" className="ad-backfill-btn" onClick={() => onBackfillVideo(video)}>
                  补传素材图
                  <span className="ad-backfill-recommend">推荐</span>
                </button>
                <button type="button">编辑</button>
                {video.associated ? (
                  <button type="button" className="danger" onClick={() => onRemoveVideo(video)}>移除</button>
                ) : (
                  <button type="button" className="danger">删除</button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function EmptyTab({ title }) {
  return (
    <div className="ad-empty-tab">
      <strong>{title}</strong>
      <p>暂无视频内容</p>
    </div>
  )
}

export default AlbumDetailPage
