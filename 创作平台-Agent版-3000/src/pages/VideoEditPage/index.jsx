import React, { useEffect, useRef, useState } from 'react'
import { readWorkrallyVideo } from '../AgentWorkspacePage/workrallyPreview'
import { useAgent, preAuditPromptCard } from '../../features/creator-agent'
import './VideoEditPage.css'

const MAX_TOPICS = 3

const topicOptions = [
  { name: '燃战新赛季', hot: true },
  { name: '户外挑战团第二季', hot: true },
  { name: 'AI短剧创作分享', hot: true },
  { name: '秋日游戏故事创作营', hot: true },
  { name: '秋季特刊/短剧节', hot: true },
  { name: '金秋鉴赏进行时', hot: true },
  { name: '秋日起爆技能营·第2期', hot: true },
  { name: '尚公主全民征稿二创好饭', hot: true },
]

const declareOptions = ['剧情演绎，仅供娱乐', '取材网络，谨慎甄别', '个人观点，仅供参考', '未成年人请勿学习模仿', '内容由AI生成']

const MAX_IMAGE_SIZE = 10 * 1024 * 1024

function VideoEditPage({ video, onBack, onSubmit }) {
  const { appendCard, setOpen, runPreAuditLocal } = useAgent()
  const [cover, setCover] = useState(video?.cover || '')
  const [newCover, setNewCover] = useState(null)
  const [title, setTitle] = useState(video?.title || '')
  const [topics, setTopics] = useState(video?.topics || [])
  const [sync, setSync] = useState(Boolean(video?.syncToTencent))
  const [share, setShare] = useState(video?.allowDistribute !== false)
  const [original, setOriginal] = useState(video?.watermark !== false)
  const [scheduled, setScheduled] = useState(Boolean(video?.isScheduled))
  const [declares, setDeclares] = useState(video?.declares || [])
  const [toast, setToast] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoError, setVideoError] = useState('')
  useEffect(() => {
    if (!video?.sourceVideoId) return
    let active = true
    let url
    readWorkrallyVideo(video.sourceVideoId).then((blob) => {
      if (!active) return
      if (!blob?.size) { setVideoError('本机成片已不可用，请返回对话重新生成。'); return }
      url = URL.createObjectURL(blob)
      setVideoUrl(url)
    }).catch(() => { if (active) setVideoError('无法读取本机成片。') })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [video?.sourceVideoId])

  const coverInputRef = useRef(null)
  const newCoverInputRef = useRef(null)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const pickImage = async (event, onDone) => {
    const file = (event.target.files || [])[0]
    event.target.value = ''
    if (!file) return
    if (!/\.(png|jpe?g)$/i.test(file.name)) {
      showToast('仅支持 png / jpg 格式的图片')
      return
    }
    if (file.size > MAX_IMAGE_SIZE) {
      showToast('图片大小不能超过 10MB')
      return
    }
    if (!video?.sourceVideoId) { onDone(file, URL.createObjectURL(file)); return }
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 360; canvas.height = 640
      const ctx = canvas.getContext('2d')
      const scale = Math.max(canvas.width / image.width, canvas.height / image.height)
      ctx.drawImage(image, (canvas.width - image.width * scale) / 2, (canvas.height - image.height * scale) / 2,
        image.width * scale, image.height * scale)
      onDone(file, canvas.toDataURL('image/jpeg', 0.7))
    } catch { showToast('封面读取失败，请更换图片重试') } finally { URL.revokeObjectURL(url) }
  }

  const toggleTopic = (name) => {
    setTopics((prev) => {
      if (prev.includes(name)) return prev.filter((t) => t !== name)
      if (prev.length >= MAX_TOPICS) return prev
      return [...prev, name]
    })
  }

  const toggleDeclare = (option) => {
    setDeclares((prev) => (prev.includes(option) ? prev.filter((d) => d !== option) : [...prev, option]))
  }

  // AI 预审：就地注入本页视频资料上下文，返回报告卡，不离开页面
  const videoContext = {
    videoSpec: {
      title: title.trim(), cover: Boolean(cover || newCover), declares: declares.length > 0,
      videoFile: Boolean(video?.sourceVideoId || videoUrl || video?.fileName), subtitle: true, episodeOrder: true,
    },
  }
  const runPreAudit = () => runPreAuditLocal('video', { context: videoContext })
  const preAuditAsked = useRef(false)
  useEffect(() => {
    if (preAuditAsked.current || !title.trim() || !(cover || newCover) || !declares.length) return
    preAuditAsked.current = true
    appendCard(preAuditPromptCard('video', videoContext))
    setOpen(true)
  }, [title, cover, newCover, declares, appendCard, setOpen])

  const handleSubmit = () => {
    if (!title.trim()) {
      showToast('请填写视频标题')
      return
    }
    if (onSubmit) {
      onSubmit({
        title: title.trim(),
        cover,
        newCover: newCover ? newCover.url : '',
      })
    }
  }

  const remainingTopics = Math.max(0, MAX_TOPICS - topics.length)
  const fileName = video?.fileName || `${video?.title || '01'}.mp4`

  return (
    <div className="ve-page">
      {toast && <div className="ve-toast">{toast}</div>}

      <section className="ve-card">
        <div className="ve-card-title">编辑视频</div>
        <div className="ve-video-no">视频1</div>

        <div className="ve-form">
          {/* 封面设置 */}
          <div className="ve-row">
            <div className="ve-label">
              封面设置<em>*</em>
            </div>
            <div className="ve-content">
              <div className="ve-cover">
                {cover ? <img src={cover} alt="" /> : <div className="ve-cover-empty">暂无封面</div>}
                <button type="button" className="ve-cover-mask" onClick={() => coverInputRef.current?.click()}>
                  替换&nbsp;&nbsp;编辑
                </button>
              </div>
              <input ref={coverInputRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                onChange={(event) => pickImage(event, (_file, url) => setCover(url))} />
            </div>
          </div>

          {/* 推荐素材图 */}
          <div className="ve-row">
            <div className="ve-label">
              <span className="ve-label-text">
                推荐素材图<em>*</em>
                <span className="ve-recommend-badge">推荐</span>
              </span>
            </div>
            <div className="ve-content">
              <div className="ve-backfill">
                <div className="ve-backfill-box">
                  {newCover ? (
                    <div className="ve-backfill-preview">
                      <img src={newCover.url} alt={newCover.name} />
                      <div className="ve-backfill-ops">
                        <button type="button" onClick={() => newCoverInputRef.current?.click()}>替换</button>
                        <button type="button" className="danger" onClick={() => setNewCover(null)}>删除</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="ve-backfill-trigger" onClick={() => newCoverInputRef.current?.click()}>
                      <PlusIcon />
                      <span>补传推荐素材图</span>
                      <em>尺寸：1920*1176px</em>
                    </button>
                  )}
                </div>
              </div>
              <div className="ve-spec-block">
                <p className="ve-spec-line">
                  文件支持JPG/JPEG/PNG，文件小于 10M，
                  <a href="#" className="ve-spec-link" onClick={(e) => e.preventDefault()}>点击查看素材规范</a>
                </p>
              </div>
              <p className="ve-encourage">补传清晰封面有机会获得更多曝光与推荐流量</p>
              <input ref={newCoverInputRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                onChange={(event) => pickImage(event, (file, url) => setNewCover({ name: file.name, url }))} />
            </div>
          </div>

        {/* 视频文件 */}
        <div className="ve-row">
          <div className="ve-label">
            视频<em>*</em>
          </div>
          <div className="ve-content ve-content-between">
            <div className="ve-video-file">
              <span className="ve-text">{fileName}</span>
              {video?.sourceVideoId && (videoUrl
                ? <video aria-label="作品视频预览" className="ve-video-player" src={videoUrl} controls playsInline preload="metadata" />
                : <span role="status" className="ve-text">{videoError || '正在读取本机成片…'}</span>)}
            </div>
            {!video?.sourceVideoId && <button type="button" className="ve-link">
              更换视频
              <span className="ve-info">i</span>
            </button>}
          </div>
        </div>

        {/* 标题 */}
        <div className="ve-row">
          <div className="ve-label">
            标题<em>*</em>
          </div>
          <div className="ve-content">
            <div className="ve-input-wrap">
              <input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
              <span>{title.length}/80</span>
            </div>
            <p className="ve-hint">推荐使用「剧名+集数+本集看点」的命名方式起标题，更吸引观众哦~</p>
          </div>
        </div>

        {/* 所属专辑 */}
        <div className="ve-row">
          <div className="ve-label">所属专辑</div>
          <div className="ve-content">
            <span className="ve-text">{video?.album || '《重生之我在都市当神医》'}</span>
          </div>
        </div>

        {/* 关联话题 */}
        <div className="ve-row">
          <div className="ve-label">关联话题</div>
          <div className="ve-content">
            <p className="ve-hint-top">
              {remainingTopics > 0 ? `还可以添加${remainingTopics}个话题` : '已达到话题上限'}
            </p>
            <div className="ve-topics">
              {topicOptions.map((topic) => (
                <button
                  key={topic.name}
                  type="button"
                  className={`ve-topic ${topics.includes(topic.name) ? 'active' : ''}`}
                  onClick={() => toggleTopic(topic.name)}
                >
                  {topic.hot && <span className="ve-topic-hot">🔥</span>}#{topic.name}
                </button>
              ))}
              <button type="button" className="ve-topic-more">更多话题</button>
            </div>
          </div>
        </div>

        {/* 开关组 */}
        <div className="ve-row">
          <div className="ve-label">内容同步</div>
          <div className="ve-content ve-inline">
            <label className="ve-switch">
              <input type="checkbox" checked={sync} onChange={(event) => setSync(event.target.checked)} />
              <i />
            </label>
            <span className="ve-switch-hint">可以同步多平台获取收益哦~</span>
          </div>
        </div>

        <div className="ve-row">
          <div className="ve-label">
            会员分账
            <span className="ve-info">i</span>
          </div>
          <div className="ve-content ve-inline">
            <label className="ve-switch">
              <input type="checkbox" checked={share} onChange={(event) => setShare(event.target.checked)} />
              <i />
            </label>
          </div>
        </div>

        <div className="ve-row">
          <div className="ve-label">
            原创声明
            <span className="ve-info">i</span>
          </div>
          <div className="ve-content ve-inline">
            <label className="ve-switch">
              <input type="checkbox" checked={original} onChange={(event) => setOriginal(event.target.checked)} />
              <i />
            </label>
          </div>
        </div>

        <div className="ve-row">
          <div className="ve-label">定时发布</div>
          <div className="ve-content ve-inline">
            <label className="ve-switch">
              <input type="checkbox" checked={scheduled} onChange={(event) => setScheduled(event.target.checked)} />
              <i />
            </label>
          </div>
        </div>

        {/* 创作声明 */}
        <div className="ve-row">
          <div className="ve-label">创作声明</div>
          <div className="ve-content">
            <div className="ve-declares">
              {declareOptions.map((option) => (
                <label key={option} className="ve-declare">
                  <input type="checkbox" checked={declares.includes(option)} onChange={() => toggleDeclare(option)} />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        </div>
      </section>

      <div className="ve-footer">
        <button type="button" className="ve-btn" onClick={onBack}>取消</button>
        <button type="button" className="ve-btn" onClick={runPreAudit}>AI预审</button>
        <button type="button" className="ve-btn primary" onClick={handleSubmit}>提交</button>
      </div>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3.4v9.2M3.4 8h9.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export default VideoEditPage
