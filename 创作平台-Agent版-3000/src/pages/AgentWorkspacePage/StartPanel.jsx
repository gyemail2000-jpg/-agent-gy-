import React from 'react'
import EntryTopicBoard from './EntryTopicBoard'

const QUICK = [
  { id: 'upload', label: '上传专辑 / 视频', icon: 'M12 16V4m0 0-4 4m4-4 4 4M4 16v3h16v-3' },
  { id: 'review', label: '查询审核进度', icon: 'M12 3 3 7v5c0 5 4 8 9 9 5-1 9-4 9-9V7z M9 12l2 2 4-4' },
  { id: 'data', label: '查数据', icon: 'M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6' },
  { id: 'topic', label: '查热点', icon: 'M12 3a6 6 0 0 1 3 11.2V17H9v-2.8A6 6 0 0 1 12 3z M10 20h4' },
  { id: 'diagnose', label: '作品诊断', prompt: '帮我诊断当前作品，指出下一步最该做什么', icon: 'M12 3a9 9 0 1 0 9 9 M12 7v5l3 2' },
  { id: 'compare', label: '爆款对比', prompt: '对比当前作品和同题材爆款，找出钩子、人设和节奏上的差距；资料不足时先问我，不要编造数据', icon: 'M4 19V9m5 10V5m5 14v-7m5 7V8' },
  { id: 'plan', label: '排播建议', prompt: '为当前专辑起草一份排播计划。先确认待发布的集数、日期、时区和发布平台，再列候选时段；不要执行发布', icon: 'M4 6h16v13H4z M4 10h16M8 4v4m8-4v4' },
]

const RECOMMENDED = [
  { name: '题材热度扫描', desc: '扫描近期赛道，给三个差异化方向', icon: 'M3 12l9-9 9 9-9 9z M12 8v8m-4-4h8' },
  { name: '作品数据看板', desc: '查看已录入的播放、点赞与评论', icon: 'M4 4v16h16M8 16v-3m4 3V9m4 7V5' },
  { name: '分集留存诊断', desc: '对比前后两集，定位流失点', icon: 'M12 3 3 7v5c0 5 4 8 9 9 5-1 9-4 9-9V7z M9 12l2 2 4-4' },
]

function Icon({ path }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

export default function StartPanel({ placeholder, objectTrigger, objectPicker, input, composer, topicDraft, onInput, onSubmit, onAction, onTopic, board, onBoardChange, onDevelop, onSend, onOpenSkill, onOpenMarket, busy }) {

  return (
    <section className="aw-entry" aria-label="开始创作">
      <div className="aw-entry-hero">
        <img width="78" height="54" src="/assets/creator-mascot.png" alt="小火龙" />
        <h2>下一部拍什么？一起找灵感</h2>
      </div>

      <div className="aw-entry-compose-wrap">
        <form className="aw-entry-composer" onSubmit={onSubmit}>
          {topicDraft && <div className="aw-topic-draft"><span>热点共创</span><strong>{topicDraft.title}</strong><small>从我的作品中找候选</small></div>}
          <textarea ref={composer} aria-label="输入创作话题" rows={topicDraft ? 4 : 2} value={input} placeholder={placeholder || '比如，预算 3,000 元，结合我的过往作品，下一部适合拍什么？'} disabled={busy}
            onChange={(event) => onInput(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); event.currentTarget.form.requestSubmit() } }} />
          <div className="aw-entry-compose-foot">
            {objectTrigger}
            <button type="submit" className="aw-entry-send" aria-label="发送" disabled={busy || !input.trim()}><Icon path="M12 20V4m-7 7 7-7 7 7"/></button>
          </div>
        </form>
        {objectPicker}
      </div>

      <div className="aw-entry-chips" aria-label="快捷能力">
        {QUICK.map((item) => (
          <button key={item.id} type="button" disabled={busy} onClick={() => item.prompt ? onSend(item.prompt) : onAction(item.id)}><Icon path={item.icon} />{item.label}</button>
        ))}
      </div>

      <div className="aw-entry-modules">
        <EntryTopicBoard board={board} update={onBoardChange} onTopic={onTopic} busy={busy}
          onDevelop={onDevelop} onView={() => onAction('topic')} />
        <div className="aw-entry-module">
          <div className="aw-entry-label"><h3>推荐技能</h3><button type="button" onClick={onOpenMarket}>查看全部 →</button></div>
          <div className="aw-entry-skill-grid">
            {RECOMMENDED.map((item) => (
              <button type="button" className="aw-entry-skill" key={item.name} onClick={() => onOpenSkill(item.name)}>
                <span className="aw-entry-skill-icon"><Icon path={item.icon} /></span>
                <span><strong>{item.name}</strong><small>{item.desc}</small></span><Icon path="m9 6 6 6-6 6" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
