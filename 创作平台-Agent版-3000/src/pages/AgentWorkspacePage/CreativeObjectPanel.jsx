import React from 'react'

export default function CreativeObjectPanel({ albums, album, episodes, video, videoMode, busy, onAlbum, onMode, onVideo, onAnalyze, onPreview, durationOf }) {
  return (
    <aside className="aw-objects" aria-label="创作对象">
      <div className="aw-object-controls">
        <label htmlFor="aw-album">创作对象</label>
        <select id="aw-album" aria-label="选择专辑" value={album?.title || ''} onChange={(event) => onAlbum(event.target.value)}>
          <option value="">全部作品</option>
          {albums.map((title) => <option key={title} value={title}>{title}</option>)}
        </select>
        {album && <div className="aw-scope" role="group" aria-label="对象范围">
          <button type="button" aria-pressed={!videoMode} onClick={() => onMode('album')}>整部专辑</button>
          <button type="button" aria-pressed={videoMode} onClick={() => onMode('video')}>单个视频</button>
        </div>}
      </div>
      {!album ? <div className="aw-object-empty"><strong>还未指定作品</strong><p>选择专辑后可查看简介或切到单集。也可以直接在对话中提到作品。</p></div> : (
        <div className="aw-object-body">
          {!videoMode ? <>
            {album.cover && <img className="aw-object-cover" src={album.coverLandscape || album.cover} alt="专辑封面" />}
            <div className="aw-object-heading"><h2>{album.title}</h2><button className="aw-object-action" type="button" disabled={busy} onClick={onAnalyze}>分析数据</button></div>
            <div className="aw-object-meta">{album.albumCategory} · {album.albumStatus}{album.episodes > 0 ? ` · 已更 ${album.updated ?? 0}/${album.episodes} 集` : ' · 暂无分集'}</div>
            <p className="aw-object-intro">{album.intro || album.subTitle || '暂未填写专辑简介。'}</p>
          </> : <>
            <div className="aw-object-heading"><h2>视频列表 <span>{episodes.length}</span></h2>{video && <button className="aw-object-action" type="button" disabled={busy} onClick={onAnalyze}>分析数据</button>}</div>
            {episodes.length ? <div className="aw-episodes" role="group" aria-label="分集列表">
              {episodes.map((item) => <button type="button" className="aw-episode" key={item.episode} aria-pressed={video?.episode === item.episode} onClick={() => onVideo(item)}>
                {(item.cover || album.cover) && <img src={item.cover || album.cover} alt="" />}
                <span><strong>第 {item.episode} 集 · {item.title || '正片'}</strong><small>{durationOf(album, item) || '时长未录入'}</small></span>
              </button>)}
            </div> : <p className="aw-object-intro">当前专辑没有可选视频。可以切回整部专辑继续创作。</p>}
            {video && <button type="button" className="aw-object-action aw-video-preview" onClick={onPreview}>查看当前视频 →</button>}
          </>}
        </div>
      )}
    </aside>
  )
}
