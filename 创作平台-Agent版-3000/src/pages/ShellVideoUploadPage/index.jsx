import React, { useEffect, useRef, useState } from 'react'
import { useAgent, preAuditPromptCard } from '../../features/creator-agent'
import './ShellVideoUploadPage.css'

const mockUploadedVideos = [
  {
    id: 1,
    fileName: 'EP01_断粮夜的交易_终版.mov',
    size: '184.48MB',
    progress: 27.6,
    title: '第1集 断粮夜的交易',
    cover: '/assets/album-detail/video-thumb-01.png',
    extraImage: '',
    coverOptions: [
      { label: '默认封面', url: '/assets/album-detail/video-thumb-01.png' },
      { label: 'AI推荐封面', url: '/assets/album-detail/video-thumb-02.png' },
      { label: 'AI推荐封面', url: '/assets/album-detail/video-thumb-03.png' },
    ],
    syncToTencent: false,
    memberShare: true,
    original: true,
    isScheduled: false,
    isHighlight: false,
    declares: [],
  },
]

const declareOptions = ['剧情演绎，仅供娱乐', '取材网络，谨慎甄别', '个人观点，仅供参考', '未成年人请勿学习模仿', '内容由AI生成']

function ShellVideoUploadPage({ album, onBack, onSubmit }) {
  const { appendCard, setOpen, runPreAuditLocal } = useAgent()
  const [phase, setPhase] = useState('upload') // 'upload' | 'edit'
  const [videos, setVideos] = useState([])
  const [agreed, setAgreed] = useState(false)
  const [toast, setToast] = useState(null)
  const [activeCoverId, setActiveCoverId] = useState(null)
  const [activeExtraId, setActiveExtraId] = useState(null)

  const coverInputRef = useRef(null)
  const extraInputRef = useRef(null)

  const albumTitle = album?.title || '一纸婚书掀翻侯府'

  const showToast = (title, msg) => {
    setToast({ title, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const handleUpload = () => {
    if (!agreed) {
      showToast('请先同意协议', '上传前请勾选《火龙漫剧内容上传服务协议》。')
      return
    }
    setVideos(mockUploadedVideos.map((v) => ({ ...v })))
    setPhase('edit')
  }

  const updateVideo = (id, patch) => {
    setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)))
  }

  const toggleDeclare = (id, option) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === id
          ? { ...v, declares: v.declares.includes(option) ? v.declares.filter((d) => d !== option) : [...v.declares, option] }
          : v
      )
    )
  }

  const handleCoverChange = (event) => {
    const file = (event.target.files || [])[0]
    event.target.value = ''
    if (!file || activeCoverId === null) return
    if (!/\.(png|jpe?g)$/i.test(file.name)) {
      showToast('格式不支持', '仅支持 png / jpg 格式的图片。')
      return
    }
    updateVideo(activeCoverId, { cover: URL.createObjectURL(file) })
    setActiveCoverId(null)
  }

  const handleExtraChange = (event) => {
    const file = (event.target.files || [])[0]
    event.target.value = ''
    if (!file || activeExtraId === null) return
    if (!/\.(png|jpe?g)$/i.test(file.name)) {
      showToast('格式不支持', '仅支持 png / jpg 格式的图片。')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('图片过大', '图片大小不能超过 10MB。')
      return
    }
    updateVideo(activeExtraId, { extraImage: URL.createObjectURL(file) })
    setActiveExtraId(null)
  }

  // AI 预审：就地注入本页视频资料上下文，返回报告卡，不离开页面
  const videoContext = {
    videoSpec: {
      videos: videos.map((item) => ({
        title: item.title, file: Boolean(item.fileName), cover: Boolean(item.cover), declares: Boolean(item.declares?.length),
      })),
      episodeOrder: videos.length > 0, subtitle: videos.length > 0,
    },
  }
  const runPreAudit = () => runPreAuditLocal('video', { context: videoContext })
  const preAuditAsked = useRef(false)
  useEffect(() => {
    if (preAuditAsked.current || phase !== 'edit' || !videos.length) return
    if (!videos.every((item) => item.title.trim() && item.declares?.length)) return
    preAuditAsked.current = true
    appendCard(preAuditPromptCard('video', videoContext))
    setOpen(true)
  }, [phase, videos, appendCard, setOpen])

  const handleSubmit = () => {
    const invalid = videos.find((v) => !v.title.trim())
    if (invalid) {
      showToast('视频信息未填写完整', '请为每个视频填写标题。')
      return
    }
    const rows = videos.map((v, index) => ({
      order: index + 1,
      episode: index + 1,
      title: v.title,
      cover: v.cover,
      createdAt: '2026-09-02 17:34',
      views: 0,
      likes: 0,
      comments: 0,
      status: '审核中',
    }))
    if (onSubmit) onSubmit(rows)
  }

  return (
    <div className="svu-page">
      {toast && (
        <div className="up-toast show">
          <span className="up-toast-icon">!</span>
          <div className="up-toast-body">
            <div className="up-toast-title">{toast.title}</div>
            <div className="up-toast-msg">{toast.msg}</div>
          </div>
        </div>
      )}

      <div className="svu-inner">
        <div className="svu-breadcrumb">
          <div className="svu-breadcrumb-left">
            <button type="button" onClick={onBack}>
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-1px' }}>
                <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              返回
            </button>
            <span>/</span>
            <strong>添加正片</strong>
          </div>
          {phase === 'edit' && (
            <div className="svu-breadcrumb-actions">
              <span className="svu-rule-link">上传规范 <em>?</em></span>
              <span className="svu-rule-link">什么是高光集</span>
              <button type="button" className="svu-top-upload-btn" onClick={() => setPhase('upload')}>上传视频</button>
            </div>
          )}
        </div>

        {phase === 'upload' ? (
          <div className="svu-upload-card">
            <div className="svu-upload-tips">
              <span>开篇黄金5s-30s，有吸引力很重要</span>
              <span>每日最多可上传9999个视频，今日还能上传9999个</span>
            </div>
            <div className="svu-drop-zone">
              <svg width="72" height="72" viewBox="0 0 96 96" fill="none">
                <defs>
                  <linearGradient id="svuCloud" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E0F9F9" />
                    <stop offset="100%" stopColor="#B5F0F0" />
                  </linearGradient>
                </defs>
                <path d="M48 16C58.5 16 67 24.5 67 35C74.5 35.5 80 41.5 80 49C80 57.2 73.2 64 65 64H31C22.7 64 16 57.3 16 49C16 41.5 21.5 35.5 28.5 35C29.5 24.5 38 16 48 16Z" fill="url(#svuCloud)" />
                <path d="M48 38V58M48 38L40 46M48 38L56 46" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="svu-drop-title">拖拽视频到此也可上传</div>
              <div className="svu-drop-desc">请选择清晰度720p以上，时长30秒至90分钟的视频</div>
              <button type="button" className="svu-upload-btn" onClick={handleUpload}>上传视频</button>
              <div className="svu-audit-badge">
                <span className="svu-audit-tag">标清</span>
                预计30分钟内审核完成
              </div>
            </div>
            <div className="svu-rules">
              <span>禁止发布的视频内容</span>
              <span>视频大小</span>
              <span>视频规格</span>
              <span>视频时长</span>
              <span>高清视频</span>
            </div>
            <label className="svu-agreement">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>我已阅读并同意遵守<a href="#" onClick={(e) => e.preventDefault()}>《火龙漫剧内容上传服务协议》</a></span>
            </label>
          </div>
        ) : (
          <div className="svu-edit-layout">
            <div className="svu-edit-main">
              {videos.map((video) => (
                <div className="svu-video-block" key={video.id}>
                  <div className="svu-video-head">
                    <div className="svu-video-no">视频{video.id}</div>
                    <div className="svu-video-status">
                      <span>{video.size}</span>
                      <span>上传中{video.progress}%</span>
                      <button
                        type="button"
                        className="svu-video-del"
                        onClick={() => setVideos((prev) => prev.filter((v) => v.id !== video.id))}
                      >
                        删除
                      </button>
                    </div>
                  </div>

                  <p className="svu-video-note">推荐等专享内容仅限获得了“剧集”权益</p>

                  {/* 封面设置 */}
                  <div className="svu-row">
                    <div className="svu-label">
                      封面设置<em>*</em>
                    </div>
                    <div className="svu-content">
                      <div className="svu-cover-row">
                        <div className="svu-cover-main">
                          {video.cover ? <img src={video.cover} alt="" /> : <div className="svu-cover-empty">暂无封面</div>}
                          <div className="svu-cover-mask">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCoverId(video.id)
                                coverInputRef.current?.click()
                              }}
                            >
                              替换
                            </button>
                            <button type="button">编辑</button>
                          </div>
                        </div>
                        {video.coverOptions.map((option, index) => (
                          <button
                            type="button"
                            className="svu-cover-thumb"
                            key={`${option.label}-${index}`}
                            onClick={() => updateVideo(video.id, { cover: option.url })}
                          >
                            <img src={option.url} alt="" />
                            <span>{option.label}</span>
                          </button>
                        ))}
                        <div className="svu-cover-slot" />
                        <div className="svu-cover-slot" />
                      </div>
                    </div>
                  </div>

                  {/* 推荐素材图 */}
                  <div className="svu-row">
                    <div className="svu-label svu-label-recommend">
                      <span className="svu-label-text">
                        推荐素材图<em>*</em>
                        <span className="svu-recommend-badge">推荐</span>
                      </span>
                    </div>
                    <div className="svu-content">
                      {video.extraImage ? (
                        <div className="svu-recommend-preview">
                          <img src={video.extraImage} alt="" />
                          <div className="svu-recommend-ops">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveExtraId(video.id)
                                extraInputRef.current?.click()
                              }}
                            >
                              替换
                            </button>
                            <button type="button" className="danger" onClick={() => updateVideo(video.id, { extraImage: '' })}>
                              删除
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="svu-recommend-trigger"
                          onClick={() => {
                            setActiveExtraId(video.id)
                            extraInputRef.current?.click()
                          }}
                        >
                          <PlusIcon />
                          <span>上传推荐素材图</span>
                          <em>尺寸：1920*1176px</em>
                        </button>
                      )}
                      <p className="svu-hint">
                        文件支持JPG/JPEG/PNG，文件小于 10M，
                        <a href="#" className="svu-spec-link" onClick={(e) => e.preventDefault()}>点击查看素材规范</a>
                      </p>
                      <p className="svu-recommend-hint">补传清晰封面有机会获得更多曝光与推荐流量</p>
                    </div>
                  </div>

                  {/* 标题 */}
                  <div className="svu-row">
                    <div className="svu-label">
                      标题<em>*</em>
                    </div>
                    <div className="svu-content">
                      <div className="svu-input-wrap">
                        <input value={video.title} maxLength={80} onChange={(e) => updateVideo(video.id, { title: e.target.value })} />
                        <span>{video.title.length}/80</span>
                      </div>
                      <p className="svu-hint">推荐使用「剧名+集数+本集看点」的命名方式起标题，更吸引观众哦~</p>
                    </div>
                  </div>

                  {/* 文件名 */}
                  <div className="svu-row">
                    <div className="svu-label">文件名</div>
                    <div className="svu-content">
                      <span className="svu-text">{video.fileName}</span>
                    </div>
                  </div>

                  {/* 所属专辑 */}
                  <div className="svu-row">
                    <div className="svu-label">所属专辑</div>
                    <div className="svu-content">
                      <span className="svu-text">{albumTitle}</span>
                    </div>
                  </div>

                  {/* 关联话题 */}
                  <div className="svu-row">
                    <div className="svu-label">关联话题</div>
                    <div className="svu-content">
                      <div className="svu-topic-input">暂无关联话题</div>
                    </div>
                  </div>

                  {/* 开关组 */}
                  <div className="svu-row">
                    <div className="svu-label">内容同步</div>
                    <div className="svu-content svu-inline">
                      <label className="svu-switch">
                        <input
                          type="checkbox"
                          checked={video.syncToTencent}
                          onChange={(e) => updateVideo(video.id, { syncToTencent: e.target.checked })}
                        />
                        <i />
                      </label>
                      <span className="svu-switch-hint">可以同步多平台获取收益哦~</span>
                    </div>
                  </div>

                  <div className="svu-row">
                    <div className="svu-label">会员分账</div>
                    <div className="svu-content svu-inline">
                      <label className="svu-switch">
                        <input
                          type="checkbox"
                          checked={video.memberShare}
                          onChange={(e) => updateVideo(video.id, { memberShare: e.target.checked })}
                        />
                        <i />
                      </label>
                    </div>
                  </div>

                  <div className="svu-row">
                    <div className="svu-label">原创声明</div>
                    <div className="svu-content svu-inline">
                      <label className="svu-switch">
                        <input
                          type="checkbox"
                          checked={video.original}
                          onChange={(e) => updateVideo(video.id, { original: e.target.checked })}
                        />
                        <i />
                      </label>
                    </div>
                  </div>

                  <div className="svu-row">
                    <div className="svu-label">定时发布</div>
                    <div className="svu-content svu-inline">
                      <label className="svu-switch">
                        <input
                          type="checkbox"
                          checked={video.isScheduled}
                          onChange={(e) => updateVideo(video.id, { isScheduled: e.target.checked })}
                        />
                        <i />
                      </label>
                    </div>
                  </div>

                  {/* 创作声明 */}
                  <div className="svu-row">
                    <div className="svu-label">创作声明</div>
                    <div className="svu-content">
                      <div className="svu-declares">
                        {declareOptions.map((option) => (
                          <label key={option} className="svu-declare">
                            <input
                              type="checkbox"
                              checked={video.declares.includes(option)}
                              onChange={() => toggleDeclare(video.id, option)}
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="svu-row">
                    <div className="svu-label">是否为高光集</div>
                    <div className="svu-content svu-inline">
                      <label className="svu-switch">
                        <input
                          type="checkbox"
                          checked={video.isHighlight}
                          onChange={(e) => updateVideo(video.id, { isHighlight: e.target.checked })}
                        />
                        <i />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="svu-preview">
              <div className="svu-preview-tabs">
                <span className="active">个人页</span>
                <span>推荐页</span>
              </div>
              <div className="svu-phone">
                <div className="svu-phone-screen">
                  {videos[0] && <img src={videos[0].cover} alt="" />}
                </div>
              </div>
            </aside>
          </div>
        )}

        {phase === 'edit' && (
          <>
            <div className="svu-upload-float">
              <span>正在上传（0/{videos.length}）</span>
              <div className="svu-upload-float-ops">
                <button type="button" aria-label="收起">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2.5 7.5 6 4l3.5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button type="button" aria-label="关闭">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="svu-footer">
              <button type="button" className="svu-btn" onClick={() => showToast('已保存', '草稿已保存。')}>保存草稿</button>
              <button type="button" className="svu-btn" onClick={onBack}>取消</button>
              <button type="button" className="svu-btn" onClick={runPreAudit}>AI预审</button>
              <button type="button" className="svu-btn primary" onClick={handleSubmit}>提交</button>
            </div>
          </>
        )}

        <input ref={coverInputRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden onChange={handleCoverChange} />
        <input ref={extraInputRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden onChange={handleExtraChange} />
      </div>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path d="M11 4.4v13.2M4.4 11h13.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export default ShellVideoUploadPage
