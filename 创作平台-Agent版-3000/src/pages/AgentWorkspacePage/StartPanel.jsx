import React from 'react'
import EntryTopicBoard from './EntryTopicBoard'
import SkillPicker, { SkillChip } from './SkillPicker'
import { formatFileSize } from '../../features/creator-agent'
import { QUICK_CAPABILITIES } from './quickCapabilities'

// 起始页「全网热点创作」看板常驻展示。
// 其中「个性化选题」tab 由 EntryTopicBoard 内的开关单独控制。
const SHOW_TOPIC_BOARD = true

const RECOMMENDED = [
  { name: '题材热度扫描', desc: '扫描近期赛道，给三个差异化方向', icon: 'M3 12l9-9 9 9-9 9z M12 8v8m-4-4h8' },
  { name: '作品数据看板', desc: '查看已录入的播放、点赞与评论', icon: 'M4 4v16h16M8 16v-3m4 3V9m4 7V5' },
  { name: '剧本创作工具', desc: '从设定到分集，梳理剧本创作要点', icon: 'M12 20H4V4h11l5 5v4m-6-9v6h6m-8 8 6-6 2 2-6 6h-2z' },
]

function Icon({ path }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

export default function StartPanel({ placeholder, objectTrigger, objectPicker, input, composer, topicDraft, onInput, onSubmit, onQuick, onTopic, onSend, onOpenSkill, onOpenMarket, busy,
  board, onBoardChange, onDevelop, attachments, attachmentError, attachInputRef, onPickFiles, onRemoveAttachment,
  skillPickerOpen, onToggleSkillPicker, onCloseSkillPicker, onPickSkill, activeSkill, onRemoveSkill, hasHistory = false, onOpenHistory }) {
  return (
    <section className="aw-entry" aria-label="开始创作">
      <div className="aw-history-anchor">
        <button type="button" className="aw-history-trigger" disabled={!hasHistory} onClick={() => onOpenHistory?.()}
          title={hasHistory ? '查看历史对话' : '还没有历史对话'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M12 7v5l3 2M4 12a8 8 0 1 0 2.3-5.6M4 4v3.5h3.5" /></svg>
          历史对话
        </button>
      </div>
      <div className="aw-entry-hero">
        <img width="78" height="54" src="/assets/creator-mascot.png" alt="小火龙" />
        <h2>创作过程中遇到问题？我帮你解决</h2>
      </div>

      <div className="aw-entry-compose-wrap">
        <form className="aw-entry-composer" onSubmit={onSubmit}>
          <div className="aw-entry-object-row">{objectTrigger}</div>
          <div className="aw-entry-input-wrap">
            {activeSkill && <div className="aw-skill-chip-row aw-skill-chip-inline"><SkillChip skill={activeSkill} onRemove={onRemoveSkill} /></div>}
            <textarea ref={composer} aria-label="输入创作话题" rows={topicDraft ? 4 : 2} value={input} placeholder={placeholder || '自由描述创作意图'} disabled={busy}
              className={activeSkill ? 'has-skill' : ''} style={activeSkill ? { textIndent: `${57 + activeSkill.title.length * 12}px` } : undefined}
              onChange={(event) => onInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); event.currentTarget.form.requestSubmit() } }} />
          </div>
          {attachments.length > 0 && <div className="aw-attachments">{attachments.map((item) => (
            <span className="aw-attachment-chip" key={item.id} title={item.name}>{item.previewUrl && <img src={item.previewUrl} alt="" />}{item.name}<em>{formatFileSize(item.size)}</em><button type="button" aria-label={`移除 ${item.name}`} onClick={() => onRemoveAttachment(item.id)}>×</button></span>
          ))}</div>}
          {attachmentError && <p className="aw-card-note" role="alert">{attachmentError}</p>}
          <div className="aw-entry-compose-foot">
            <div className="aw-entry-tools">
              <input ref={attachInputRef} className="aw-file-input" type="file" multiple accept="image/*,.txt,.md,.csv,.tsv,.json,.jsonl,.yaml,.yml,.xml,.html,.log,.pdf,.doc,.docx,.xls,.xlsx" onChange={onPickFiles} aria-label="上传材料给助手" />
              <button type="button" className="aw-attach-btn" disabled={busy || attachments.length >= 5} title="上传图片或文件给助手扫描" onClick={() => attachInputRef.current?.click()} aria-label="上传材料">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.1a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>
              </button>
              <div className="aw-skill-picker-anchor">
                <button type="button" className="aw-attach-btn aw-skill-btn aw-skill-picker-trigger" disabled={busy} title="选择技能" aria-label="选择 Skill" aria-expanded={skillPickerOpen} onClick={onToggleSkillPicker}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5l2.3 6.2 6.2 2.3-6.2 2.3-2.3 6.2-2.3-6.2L3.5 12l6.2-2.3L12 3.5z"/></svg>
                </button>
                {skillPickerOpen && <SkillPicker busy={busy} onClose={onCloseSkillPicker} onPick={onPickSkill} onManage={onOpenMarket} />}
              </div>
            </div>
            <button type="submit" className="aw-entry-send" aria-label="发送" disabled={busy || (!input.trim() && !attachments.length)}><Icon path="M12 20V4m-7 7 7-7 7 7"/></button>
          </div>
        </form>
        {objectPicker}
      </div>

      <div className="aw-entry-chips" aria-label="快捷能力">
        {QUICK_CAPABILITIES.map((item) => (
          <button key={item.id} type="button" disabled={busy} onClick={() => onQuick(item.skill)}><Icon path={item.icon} />{item.label}</button>
        ))}
      </div>

      <div className="aw-entry-modules">
        {SHOW_TOPIC_BOARD && (
          <EntryTopicBoard board={board} update={onBoardChange} onTopic={onTopic} busy={busy}
            onDevelop={onDevelop} />
        )}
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
