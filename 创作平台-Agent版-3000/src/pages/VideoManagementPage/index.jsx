import React, { useEffect, useMemo, useState } from 'react'
import AssociateAlbumModal from '../../components/AssociateAlbumModal'
import './VideoManagementPage.css'

export const initialVideoRows = [
  { title: '重生之我在都市当神医 第3集·假药风波反手打脸', album: '《重生之我在都市当神医》', albumStatus: '已上架', shelfStatus: '已上架', publishLabel: '已发布', time: '2026-09-03 09:12', play: 82300, like: 3560, comment: 288, duration: '01:12', cover: '/assets/home/covers/cover_1.jpg', urgeCount: 6 },
  { title: '重生之我在都市当神医 第2集·医馆被人堵门', album: '《重生之我在都市当神医》', albumStatus: '已上架', shelfStatus: '已上架', publishLabel: '已发布', time: '2026-09-02 15:30', play: 106920, like: 4218, comment: 365, duration: '01:08', cover: '/assets/home/covers/cover_2.jpg', urgeCount: 11 },
  { title: '重生之我在都市当神医 第1集·一针救活豪门老太太', album: '《重生之我在都市当神医》', albumStatus: '已上架', shelfStatus: '已上架', publishLabel: '已发布', time: '2026-09-01 20:05', play: 128640, like: 5320, comment: 412, duration: '01:15', cover: '/assets/home/covers/cover_3.jpg', urgeCount: 20 },
  { title: '元婴期大佬重返地球去上学 第119集·天劫落在操场上', album: '《元婴期大佬重返地球去上学第六季》', albumStatus: '已上架', time: '2026-09-02 10:08', status: '审核通过，待发布', duration: '01:06', cover: '/assets/home/covers/cover_4.jpg', urgeCount: 12 },
  { title: '元婴期大佬重返地球去上学 第118集·同桌竟是渡劫大佬', album: '《元婴期大佬重返地球去上学第六季》', albumStatus: '已上架', time: '2026-09-01 18:08', status: '审核通过，待发布', duration: '01:04', cover: '/assets/home/covers/cover_5.jpg', urgeCount: 8 },
  { title: '元婴期大佬重返地球去上学 第117集·月考第一的代价', album: '《元婴期大佬重返地球去上学第六季》', albumStatus: '已上架', time: '2026-09-01 10:12', play: 12400, like: 486, comment: 52, duration: '00:59', cover: '/assets/home/covers/cover_6.jpg', urgeCount: 23 },
  { title: '元婴期大佬重返地球去上学 第116集·校霸来踢馆', album: null, time: '2026-08-31 18:08', play: 9650, like: 312, comment: 28, duration: '01:09', cover: '/assets/home/covers/cover_7.jpg', urgeCount: 5 },
  { title: '元婴期大佬重返地球去上学 第115集·一粒灵米的价钱', album: null, time: '2026-08-31 10:10', play: 8720, like: 295, comment: 31, duration: '01:02', cover: '/assets/home/covers/cover_8.jpg', urgeCount: 18, urgeTip: '18位观众催更，关联专辑并更新' },
  { title: '元婴期大佬重返地球去上学 第114集·放学后的御剑练习', album: null, time: '2026-08-30 16:22', play: 7680, like: 240, comment: 19, duration: '01:05', cover: '/assets/home/covers/cover_9.jpg', urgeCount: 3 },
].map((v) => ({
  ...v,
  cover: v.title.includes('神医') ? '/assets/drama-covers/shenyi.png' : '/assets/drama-covers/xiuxian.png',
}))

const statusTabs = ['全部', '已发布', '审核中', '未通过', '草稿']

function VideoManagementPage({ onConvertToAlbum, onViewAlbum, onEditVideo, onBackfillVideo, editedVideo }) {
  const [statusTab, setStatusTab] = useState('全部')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('最新创建时间')
  const [videoList, setVideoList] = useState(initialVideoRows)
  const [associateVideo, setAssociateVideo] = useState(null)
  const [toast, setToast] = useState('')

  // 从编辑页返回后，用最新提交的标题 / 封面刷新列表
  useEffect(() => {
    if (!editedVideo) return
    setVideoList((prev) =>
      prev.map((v) =>
        v.title === editedVideo.originalTitle
          ? { ...v, title: editedVideo.title, cover: editedVideo.cover }
          : v
      )
    )
  }, [editedVideo])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return videoList.filter((row) => {
      const queryMatched = !normalizedQuery || row.title.toLowerCase().includes(normalizedQuery)
      return queryMatched
    })
  }, [query, videoList])

  const handleAssociated = (albumTitle) => {
    setVideoList((prev) => prev.map((v) => (v.title === associateVideo.title ? { ...v, album: `《${albumTitle}》` } : v)))
    setAssociateVideo(null)
    showToast(`已关联到《${albumTitle}》`)
  }

  return (
    <div className="video-management-page">
      {toast && <div className="vm-toast">{toast}</div>}

      <section className="vm-shell" aria-label="视频管理">
        <div className="vm-topbar">
          <div className="vm-tabs" role="tablist" aria-label="视频状态">
            {statusTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`vm-tab ${statusTab === tab ? 'active' : ''}`}
                onClick={() => setStatusTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="vm-toolbar">
            <label className="vm-sort">
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="最新创建时间">发布时间从近到远</option>
                <option value="最早创建时间">发布时间从远到近</option>
              </select>
            </label>
            <label className="vm-search" aria-label="搜索视频">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="输入视频名"
              />
              <SearchIcon />
            </label>
          </div>
        </div>

        <div className="vm-list">
          {filteredRows.map((row, index) => (
            <article className="vm-row" key={`${row.title}-${index}`}>
              <div className="vm-cover-wrap">
                {row.cover ? (
                  <img className="vm-cover" src={row.cover} alt="" />
                ) : (
                  <div className="vm-cover vm-cover-empty">暂无封面</div>
                )}
                {row.shelfStatus && <span className="vm-shelf-tag">{row.shelfStatus}</span>}
                <span className="vm-duration">{row.duration}</span>
              </div>
              <div className="vm-info">
                <div className="vm-title-line">
                  <div className="vm-title">{row.title}</div>
                  {row.album && row.albumStatus === '已上架' && (
                    <button
                      type="button"
                      className="vm-title-backfill"
                      onClick={() => onBackfillVideo && onBackfillVideo(row)}
                    >
                      <BackfillIcon />
                      补传图片
                      <span className="vm-title-backfill-arrow">›</span>
                    </button>
                  )}
                </div>
                {row.album && <div className="vm-album">所属专辑：{row.album}</div>}
                <div className="vm-time">{row.time} {row.publishLabel || '定时发布'}</div>
                {row.status ? (
                  <div className="vm-status">
                    <ClockIcon />
                    {row.status}
                  </div>
                ) : (
                  <div className="vm-stats">
                    <span className="vm-stat"><PlayIcon />{row.play}</span>
                    <span className="vm-stat"><LikeIcon />{row.like}</span>
                    <span className="vm-stat"><CommentIcon />{row.comment}</span>
                    {row.urgeCount !== undefined && (
                      <span className="vm-stat vm-stat-urge">
                        <UrgeIcon />
                        {row.urgeCount}人催更
                      </span>
                    )}
                  </div>
                )}
                {row.urgeTip && (
                  <div className="vm-urge-tip">
                    <UrgeTipIcon />
                    {row.urgeTip}
                  </div>
                )}
              </div>
              <div className="vm-actions">
                {row.album ? (
                  <button
                    className="vm-action-btn"
                    type="button"
                    onClick={() => onViewAlbum && onViewAlbum(row)}
                  >
                    <AlbumIcon />
                    查看专辑
                  </button>
                ) : (
                  <button
                    className="vm-action-btn"
                    type="button"
                    onClick={() => setAssociateVideo(row)}
                  >
                    <LinkIcon />
                    关联专辑
                  </button>
                )}
                <button className="vm-action-btn" type="button">
                  <PinIcon />
                  置顶
                </button>
                <button
                  className="vm-action-btn"
                  type="button"
                  onClick={() => onEditVideo && onEditVideo(row)}
                >
                  <EditIcon />
                  编辑
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {associateVideo && (
        <AssociateAlbumModal
          video={associateVideo}
          onClose={() => setAssociateVideo(null)}
          onCreateNew={() => {
            setAssociateVideo(null)
            if (onConvertToAlbum) onConvertToAlbum(associateVideo)
          }}
          onAssociated={handleAssociated}
        />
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

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.6" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.8 4.9L9 7L5.8 9.1V4.9Z" fill="currentColor" />
    </svg>
  )
}

function LikeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 12.5C4 10 1.5 7.6 1.5 4.8C1.5 2.9 3 1.5 4.7 1.5C5.7 1.5 6.6 2 7 2.7C7.4 2 8.3 1.5 9.3 1.5C11 1.5 12.5 2.9 12.5 4.8C12.5 7.6 10 10 7 12.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
    </svg>
  )
}

function CommentIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M12.5 8.5C12.5 10.4 10.4 12 7.7 12C6.4 12 5.2 11.7 4.3 11.1L1.5 12.5L2.6 10C1.9 9.3 1.5 8.4 1.5 7.5C1.5 4.6 4.3 2.5 7.7 2.5C10.4 2.5 12.5 4.1 12.5 6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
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

function AlbumIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M8.5 2.5H3.5V11.5H10.5V4.5L8.5 2.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M8.5 2.5V4.5H10.5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  )
}

function LinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M5.5 8.5L8.5 5.5M4.5 6.5L3.5 7.5C2.7 8.3 2.7 9.6 3.5 10.4C4.3 11.2 5.6 11.2 6.4 10.4L7.5 9.4M6.5 4.6L7.6 3.6C8.4 2.8 9.7 2.8 10.5 3.6C11.3 4.4 11.3 5.7 10.5 6.5L9.5 7.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function PinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M8.5 2.5L11.5 5.5L8 7.5L7 10.5L3.5 7L6.5 6L8.5 2.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M3.5 7L2.5 11.5L7 10.5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M9.5 3L11 4.5L5 10.5L3 11L3.5 9L9.5 3Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M8.5 4L10 5.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 9.8V2.6M7 2.6 4.2 5.4M7 2.6 9.8 5.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.4 9.4v2.2h9.2V9.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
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

export default VideoManagementPage
