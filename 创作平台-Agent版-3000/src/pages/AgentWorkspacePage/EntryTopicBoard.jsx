import React from 'react'
import TopicRankCard from './TopicRankCard'
import PersonalTopic, { TopicSettings } from './PersonalTopic'
import { selectionFor } from './personalSelection'
import './PersonalTopic.css'

export default function EntryTopicBoard({ board, update, onTopic, onDevelop, onView, busy }) {
  const hot = board.topicMode === 'hot'
  const choice = board.topicChoice
  const selection = selectionFor(choice)
  const changeMode = (mode) => update({ topicMode: mode })
  return (
    <section className="pt-board" aria-label="选题工作台">
      <div className="pt-toolbar">
        <div className="pt-tabs" role="group" aria-label="选题方式">
          <button type="button" aria-pressed={!hot} onClick={() => changeMode('personal')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3c.9 6 2.6 7.8 8 9-5.4 1.2-7.1 3-8 9-.9-6-2.6-7.8-8-9 5.4-1.2 7.1-3 8-9ZM19 2v6m-3-3h6"/></svg>
            个性化选题
          </button>
          <button type="button" aria-pressed={hot} onClick={() => changeMode('hot')}>全网热点创作</button>
        </div>
        {hot ? <div className="pt-hot-tools"><span>模拟热度</span>{onView && <button type="button" onClick={onView}>在对话中查看 →</button>}</div>
          : <TopicSettings selection={selection} onChange={(topicChoice) => update({ topicChoice })} busy={busy} />}
      </div>
      {hot
        ? <TopicRankCard message={board} update={update} onPick={onTopic} busy={busy} />
        : <PersonalTopic selection={selection} busy={busy}
            onPick={(topicId) => update({ topicChoice: { ...choice, topicId } })}
            onDevelop={(mode) => onDevelop(choice, mode)} />}
    </section>
  )
}
