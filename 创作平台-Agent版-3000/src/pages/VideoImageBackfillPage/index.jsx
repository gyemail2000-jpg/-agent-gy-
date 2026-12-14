import React, { useRef, useState } from 'react'
import './VideoImageBackfillPage.css'

const ACCEPT = 'image/png,image/jpeg,image/jpg'
const MAX_SIZE = 5 * 1024 * 1024

function VideoImageBackfillPage({ album, onBack, onSubmit }) {
  const [videos, setVideos] = useState(() => (album?.videos || []).map((v) => ({ ...v })))
  const [picked, setPicked] = useState({}) // order -> File
  const [activeOrder, setActiveOrder] = useState(null)
  const [toast, setToast] = useState('')
  const fileInputRef = useRef(null)

  const pickedCount = Object.keys(picked).length

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const handlePick = (event) => {
    const file = (event.target.files || [])[0]
    event.target.value = ''
    if (!file || activeOrder === null) return
    if (!/\.(png|jpe?g)$/i.test(file.name)) {
      showToast('仅支持 png / jpg 格式的图片')
      return
    }
    if (file.size > MAX_SIZE) {
      showToast('图片大小不能超过 5MB')
      return
    }
    setPicked((prev) => {
      if (prev[activeOrder]?.url) URL.revokeObjectURL(prev[activeOrder].url)
      return { ...prev, [activeOrder]: { name: file.name, size: file.size, url: URL.createObjectURL(file) } }
    })
    setActiveOrder(null)
  }

  const handleCancelPick = (order) => {
    setPicked((prev) => {
      if (prev[order]?.url) URL.revokeObjectURL(prev[order].url)
      const next = { ...prev }
      delete next[order]
      return next
    })
  }

  const handleSubmit = () => {
    if (pickedCount === 0) {
      showToast('请先为至少一个视频上传封面')
      return
    }
    const nextVideos = videos.map((v) => {
      const file = picked[v.order]
      if (!file) return v
      return { ...v, cover: file.url, needImage: false, imageStatus: '审核中' }
    })
    setVideos(nextVideos)
    showToast(`已提交 ${pickedCount} 张封面，预计30分钟内完成审核`)
    if (onSubmit) onSubmit(nextVideos)
  }

  return (
    <div className="vb-page">
      {toast && <div className="vb-toast">{toast}</div>}

      <div className="vb-breadcrumb">
        <button type="button" onClick={onBack}>
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-1px' }}>
            <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          返回
        </button>
        <span>/</span>
        <strong>补传图片</strong>
      </div>

      <section className="vb-card vb-album-card">
        <img className="vb-album-cover" src={album?.cover} alt="" />
        <div className="vb-album-info">
          <div className="vb-album-title">{album?.title || '专辑'}</div>
          <ul className="vb-spec-list">
            <li>尺寸：建议 1920*1080px，横版 16:9</li>
            <li>格式：支持 png / jpg</li>
            <li>大小：单张不超过 5MB</li>
            <li>内容：画面清晰无水印、无边框，主体居中，避免关键信息被裁切</li>
          </ul>
          <p className="vb-encourage">
            <BulbIcon />
            补传清晰封面有机会获得更多曝光与推荐流量，建议优先补充前 3 集
          </p>
        </div>
      </section>

      <section className="vb-card">
        <div className="vb-table-head">
          <span>视频信息</span>
          <span>新增封面</span>
          <span>视频状态</span>
          <span>付费类型</span>
          <span className="vb-table-head-ops">
            操作{pickedCount > 0 ? ` · 已选 ${pickedCount} 张` : ''}
          </span>
        </div>

        {videos.map((video) => {
          const file = picked[video.order]
          return (
            <div className="vb-row" key={video.order}>
              <div className="vb-cell-video">
                <div className="vb-cover-wrap">
                  {video.cover ? (
                    <img className="vb-cover" src={video.cover} alt="" />
                  ) : (
                    <div className="vb-cover-empty">暂无封面</div>
                  )}
                </div>

                <div className="vb-info">
                  <div className="vb-video-title">
                    第{video.episode || video.order}集{video.title ? `：${video.title}` : ''}
                  </div>
                  <div className="vb-date">{video.createdAt || '-'}</div>
                  <button type="button" className="vb-play" aria-label="播放预览">
                    <PlayIcon />
                  </button>
                </div>
              </div>

              <div className="vb-new-cover">
                {file ? (
                  <>
                    <img src={file.url} alt={file.name} title={file.name} />
                    {video.imageStatus && <span className="vb-review-tag">{video.imageStatus}</span>}
                  </>
                ) : (
                  <button
                    type="button"
                    className="vb-new-cover-empty"
                    onClick={() => {
                      setActiveOrder(video.order)
                      fileInputRef.current?.click()
                    }}
                  >
                    待上传
                  </button>
                )}
              </div>

              <div className="vb-status">
                <CheckCircleIcon />
                {video.status || '审核通过'}
              </div>

              <div className="vb-pay">{video.payType || '免费'}</div>

              <div className="vb-ops">
                {file ? (
                  <>
                    <button
                      type="button"
                      className="vb-op-btn"
                      onClick={() => {
                        setActiveOrder(video.order)
                        fileInputRef.current?.click()
                      }}
                    >
                      替换
                    </button>
                    <button type="button" className="vb-op-btn danger" onClick={() => handleCancelPick(video.order)}>
                      移除
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="vb-op-btn primary"
                    onClick={() => {
                      setActiveOrder(video.order)
                      fileInputRef.current?.click()
                    }}
                  >
                    上传封面
                  </button>
                )}
              </div>
            </div>
          )
        })}

        {videos.length === 0 && (
          <div className="vb-empty">该专辑下暂无视频</div>
        )}
      </section>

      <div className="vb-footer">
        <button type="button" className="vb-btn" onClick={onBack}>取消</button>
        <button type="button" className="vb-btn primary" onClick={handleSubmit}>提交</button>
      </div>

      <input ref={fileInputRef} type="file" accept={ACCEPT} onChange={handlePick} hidden />
    </div>
  )
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.6" stroke="currentColor" strokeWidth="1.1" />
      <path d="M5.9 4.9 9 7 5.9 9.1V4.9Z" fill="currentColor" />
    </svg>
  )
}

function BulbIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 1.6a3.9 3.9 0 0 0-2.3 7v1.1h4.6V8.6A3.9 3.9 0 0 0 7 1.6Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M5.6 11.9h2.8" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <circle cx="6" cy="6" r="5.2" fill="#52C41A" />
      <path d="M3.4 6.1 5.2 7.9 8.7 4.2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default VideoImageBackfillPage
