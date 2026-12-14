import React, { useMemo, useState } from 'react'
import './AssociateAlbumModal.css'

// 可关联的专辑/合集列表（mock）
const albumOptions = [
  { title: '末世第一天，我先囤超市', type: 'album', episodes: 6, updated: 3 },
  { title: '战神归来：雨夜接妻女回家', type: 'album', episodes: 1, updated: 1 },
  { title: '元婴期大佬重返地球去上学·番外合集', type: 'collection', episodes: 4, updated: 4 },
  { title: '修仙日常小剧场·动态漫合集', type: 'collection', episodes: 1, updated: 0, shellOnly: true },
  { title: '重生九零：小辣妻办厂记', type: 'album', episodes: 6, updated: 0, shellOnly: true },
]

/**
 * 关联专辑弹窗
 * @param video  待关联的视频（{ title }）
 * @param onClose     关闭弹窗
 * @param onCreateNew 点击「去创建专辑」（跳转专辑创建页）
 * @param onAssociated 关联成功回调（albumTitle）
 */
function AssociateAlbumModal({ video, onClose, onCreateNew, onAssociated }) {
  const [tab, setTab] = useState('existing') // 'new' | 'existing'
  const [search, setSearch] = useState('')
  const [selectedAlbum, setSelectedAlbum] = useState(null)
  const [episodePos, setEpisodePos] = useState('')

  const filteredAlbums = useMemo(() => {
    const q = search.trim().toLowerCase()
    return albumOptions.filter((a) => !q || a.title.toLowerCase().includes(q))
  }, [search])

  // 专辑满集数拦截
  const isFull = selectedAlbum && selectedAlbum.type === 'album' && selectedAlbum.updated >= selectedAlbum.episodes

  // 可选位置：第 1 ~ updated+1 集（末尾追加）
  const positionOptions = useMemo(() => {
    if (!selectedAlbum || selectedAlbum.type !== 'album') return []
    const next = selectedAlbum.updated + 1
    return Array.from({ length: next }, (_, i) => i + 1)
  }, [selectedAlbum])

  const canConfirm = tab === 'existing' && selectedAlbum && !isFull

  const handleConfirm = () => {
    if (!canConfirm) return
    onAssociated(selectedAlbum.title)
  }

  return (
    <div className="aam-mask" onClick={onClose}>
      <div className="aam-modal" onClick={(e) => e.stopPropagation()}>
        <div className="aam-head">
          <span>将视频加入专辑</span>
          <button type="button" className="aam-close" onClick={onClose}>×</button>
        </div>
        {video?.title && <div className="aam-video">视频：{video.title}</div>}

        <div className="aam-tabs">
          <button type="button" className={tab === 'new' ? 'active' : ''} onClick={() => setTab('new')}>创建新专辑</button>
          <button type="button" className={tab === 'existing' ? 'active' : ''} onClick={() => setTab('existing')}>关联已有专辑</button>
        </div>

        {tab === 'new' ? (
          <div className="aam-body">
            <div className="aam-create-tip">
              前往专辑创建页面，完成剧壳创建后，该视频将作为专辑的第 1 个视频。
            </div>
            <button type="button" className="aam-btn aam-btn-primary aam-create-btn" onClick={onCreateNew}>
              去创建专辑
            </button>
          </div>
        ) : (
          <div className="aam-body">
            <div className="aam-field">
              <input className="aam-album-search" value={search} placeholder="搜索专辑名称" onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="aam-album-list">
              {filteredAlbums.map((album) => (
                <div
                  key={album.title}
                  className={`aam-album-option ${selectedAlbum?.title === album.title ? 'selected' : ''}`}
                  onClick={() => { setSelectedAlbum(album); setEpisodePos('') }}
                >
                  <span className="aam-album-name">{album.title}</span>
                  <span className={`aam-album-tag ${album.type === 'collection' ? 'collection' : ''}`}>
                    {album.type === 'collection' ? '合集' : '专辑'}
                  </span>
                  {album.shellOnly && <span className="aam-album-tag shell">剧壳</span>}
                  <span className="aam-album-count">{album.updated}/{album.episodes} 集</span>
                </div>
              ))}
              {filteredAlbums.length === 0 && <div className="aam-album-empty">未找到匹配专辑</div>}
            </div>

            {selectedAlbum && selectedAlbum.type === 'collection' && (
              <div className="aam-hint">将追加到合集末尾。</div>
            )}
            {selectedAlbum && selectedAlbum.type === 'album' && !isFull && (
              <div className="aam-field">
                <label>挂入位置</label>
                <select value={episodePos || positionOptions[positionOptions.length - 1]} onChange={(e) => setEpisodePos(e.target.value)}>
                  {positionOptions.map((pos) => (
                    <option key={pos} value={pos}>
                      第 {pos} 集{pos === positionOptions[positionOptions.length - 1] ? '（末尾追加）' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {isFull && (
              <div className="aam-error">该专辑已满（{selectedAlbum.updated}/{selectedAlbum.episodes} 集），请先修改总集数后再关联。</div>
            )}
          </div>
        )}

        <div className="aam-foot">
          <button type="button" className="aam-btn aam-btn-ghost" onClick={onClose}>取消</button>
          {tab === 'existing' && (
            <button type="button" className="aam-btn aam-btn-primary" disabled={!canConfirm} onClick={handleConfirm}>
              确认关联
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default AssociateAlbumModal
