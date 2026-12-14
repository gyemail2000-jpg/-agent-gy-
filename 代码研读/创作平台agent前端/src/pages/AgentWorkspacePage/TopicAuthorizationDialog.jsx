import React, { useEffect, useRef, useState } from 'react'
import { NAILONG_WORLD } from '../IPWorldPage/worldData'
import './TopicAuthorizationDialog.css'

const TERMS = [
  ['使用范围', '仅限本次会话中的联动文本剧本，角色以客串形式出现。', 'M3 5h18v14H3z M8 5v14 M16 5v14'],
  ['素材限制', '不提供官方形象、配音、标识或其他素材。', 'M4 4h16v16H4z M4 16l5-5 4 4 2-2 5 5'],
  ['发布限制', '不授予对外发布、商用或转授权权利。', 'M12 3l8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6z'],
]

export default function TopicAuthorizationDialog({ request, onCancel, onSign }) {
  const dialog = useRef(null)
  const [accepted, setAccepted] = useState(false)
  useEffect(() => {
    const node = dialog.current
    if (!node.open) node.showModal()
    return () => { if (node.open) node.close() }
  }, [])

  return (
    <dialog ref={dialog} className="aw-ip-agreement" aria-labelledby="aw-ip-agreement-title" aria-describedby="aw-ip-agreement-note"
      onCancel={(event) => { event.preventDefault(); onCancel() }}
      onClick={(event) => { if (event.target === event.currentTarget) onCancel() }}>
      <form className="aw-ip-paper" onSubmit={(event) => { event.preventDefault(); if (accepted) onSign(request) }}>
        <button type="button" className="aw-ip-close" aria-label="关闭授权协议" onClick={onCancel} autoFocus>×</button>
        <header className="aw-ip-masthead">
          <div><span>IP 世界 · {NAILONG_WORLD.title}</span><h2 id="aw-ip-agreement-title">授权协议</h2></div>
          <img src={NAILONG_WORLD.avatar} alt="" />
        </header>
        <section className="aw-ip-sheet" aria-label="协议条款">
          <div className="aw-ip-sheet-band">协议条款</div>
          <ul>{TERMS.map(([title, text, icon]) => <li key={title}>
            <span className="aw-ip-term-icon"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d={icon} /></svg></span>
            <strong>{title}</strong><p>{text}</p>
          </li>)}</ul>
        </section>
        <p id="aw-ip-agreement-note" className="aw-ip-note">仅记录本次会话的签署确认，不构成权利方授权。对外使用须另行取得许可。</p>
        <label className="aw-ip-consent"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />我已阅读并同意上述条款</label>
        <button type="submit" className="aw-ip-sign" disabled={!accepted}>签署协议并引入</button>
      </form>
    </dialog>
  )
}
