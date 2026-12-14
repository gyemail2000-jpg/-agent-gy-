import React from 'react'
import { useAgent } from '../../features/creator-agent'
import './FloatToolbar.css'

function FloatToolbar() {
  const { send, setOpen, sending } = useAgent()

  const askFAQ = () => {
    setOpen(true)
    send('请列出最近创作者最常问的几个问题，以及对应的简短解答；让我快速看看有没有我关心的。')
  }

  const askContactSupport = () => {
    setOpen(true)
    send('我有一些助手解决不了的问题，需要联系人工客服。请告诉我怎么联系，需要准备哪些资料？')
  }

  return (
    <div className="float-toolbar">
      <button type="button" className="ga-action" disabled={sending} onClick={askFAQ}>常见问题</button>
      <button type="button" className="ga-action" disabled={sending} onClick={askContactSupport}>联系客服</button>
    </div>
  )
}

export default FloatToolbar
