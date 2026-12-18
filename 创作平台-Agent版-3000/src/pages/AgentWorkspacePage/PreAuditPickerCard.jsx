import React from 'react'
import './PreAuditCards.css'

/** 选对象卡：已绑定对象时由外层跳过；专辑走列表卡，视频走 ObjectPicker 的 video 模式。 */
export default function PreAuditPickerCard({ albums = [], busy, onPickAlbum, onPickVideo }) {
  return (
    <article className="aw-card aw-preaudit-picker" aria-label="选择预审对象">
      <div className="aw-card-head"><h3>选择预审对象</h3><span className="aw-badge">AI预审</span></div>
      <h4>专辑资料</h4>
      <div className="aw-preaudit-albums">
        {albums.map((album) => (
          <button type="button" key={album.title} disabled={busy} onClick={() => onPickAlbum(album)}>
            <span className="aw-preaudit-cover" style={album.cover ? { backgroundImage: `url(${album.cover})` } : undefined} />
            <span className="aw-preaudit-album-title">{album.title}</span>
            <span className="aw-preaudit-album-meta">{album.episode || album.status || '专辑资料'}</span>
          </button>
        ))}
      </div>
      <h4>视频</h4>
      <button type="button" className="aw-action" disabled={busy} onClick={onPickVideo}>选某个视频 →</button>
      <p className="aw-card-note">选完对象后我会自动开始预审；也可以继续在输入框里说明要查什么。</p>
    </article>
  )
}
