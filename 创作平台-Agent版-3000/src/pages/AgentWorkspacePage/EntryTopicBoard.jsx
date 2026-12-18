import React from 'react'
import TopicRankCard from './TopicRankCard'
import PersonalTopic, { TopicSettings } from './PersonalTopic'
import { selectionFor } from './personalSelection'
import './PersonalTopic.css'

// 「个性化选题」tab 的显示开关。当前暂时下线，保留实现与数据，
// 后续直接改回 true 即可恢复；关闭时看板固定为「全网热点创作」。
const SHOW_PERSONAL_TOPIC = false

export default function EntryTopicBoard({ board, update, onTopic, onDevelop, busy }) {
  const hot = !SHOW_PERSONAL_TOPIC || board.topicMode === 'hot'
  const choice = board.topicChoice
  const selection = selectionFor(choice)
  const changeMode = (mode) => update({ topicMode: mode })
  return (
    <section className="pt-board" aria-label="选题工作台">
      <div className="pt-toolbar">
        <div className="pt-tabs" role="group" aria-label="选题方式">
          {SHOW_PERSONAL_TOPIC && (
            <button type="button" aria-pressed={!hot} onClick={() => changeMode('personal')}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3c.9 6 2.6 7.8 8 9-5.4 1.2-7.1 3-8 9-.9-6-2.6-7.8-8-9 5.4-1.2 7.1-3 8-9ZM19 2v6m-3-3h6"/></svg>
              个性化选题
            </button>
          )}
          <button type="button" aria-pressed={hot} onClick={() => changeMode('hot')}>全网热点创作</button>
        </div>
        {!hot && <TopicSettings selection={selection} onChange={(topicChoice) => update({ topicChoice })} busy={busy} />}
      </div>
      {hot
        ? <TopicRankCard message={board} update={update} onPick={onTopic} busy={busy} />
        : <PersonalTopic selection={selection} busy={busy}
            onPick={(topicId) => update({ topicChoice: { ...choice, topicId } })}
            onDevelop={(mode) => onDevelop(choice, mode)} />}
    </section>
  )
}
