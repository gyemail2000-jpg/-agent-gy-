import React, { useState } from 'react'
import { DEMO_ASSETS } from './demoAssets'
import { videoTime } from './storyboard'
import './AssetsPanel.css'

export const ASSET_FORMATS = ['全部', '文件', '图片', '视频', '数据表']

export const ASSET_TYPES = [
  { id: 'brief', name: '创作简报', format: '文件', desc: '下一集简报、上传准备等结构化清单' },
  { id: 'breakdown', name: '分集拆解', format: '文件', desc: '按集列出目标、钩子与时长' },
  { id: 'rewrite', name: '改写草稿', format: '文件', desc: '开场或集尾的可编辑草稿' },
  { id: 'script', name: '分场剧本', format: '文件', desc: '按场景拆分的对白与动作' },
  { id: 'storyboard', name: '分镜清单', format: '文件', desc: '镜号、景别、画面与音效提示' },
  { id: 'title', name: '片名与卖点', format: '文件', desc: '片名、副标题与一句话卖点' },
  { id: 'poster-brief', name: '封面创意简报', format: '文件', desc: '横竖版构图与文案方向' },
  { id: 'review', name: '复审资料包', format: '文件', desc: '简介草稿、封面与模拟提交回执' },
  { id: 'cover', name: '横竖版封面', format: '图片', desc: '封面成图与不同比例裁切' },
  { id: 'episode-thumb', name: '分集缩略图', format: '图片', desc: '每集封面与信息流裁切图' },
  { id: 'clip', name: '高光切片', format: '视频', desc: '30-60 秒竖版宣发切片' },
  { id: 'trailer', name: '预告片花', format: '视频', desc: '前情提要与本集悬念剪辑' },
  { id: 'workrally-video', name: '成片视频', format: '视频', desc: '本地动画样片' },
  { id: 'data', name: '数据看板', format: '数据表', desc: '播放、点赞、评论等已录入指标' },
  { id: 'analysis', name: '留存诊断', format: '数据表', desc: '前后集完播对比与模拟流失点' },
  { id: 'schedule', name: '排播草案', format: '数据表', desc: '待确认的更新时段与平台' },
  { id: 'topic-rank', name: '热搜选题清单', format: '数据表', desc: '全网热点创作方向、期待值与分类趋势' },
]

export const FORMAT_ICONS = {
  文件: 'M12 20H4V4h11l5 5v11z M15 4v5h5 M8 12h7M8 16h5',
  图片: 'M4 4h16v16H4z M4 16l4-4 3 3 4-5 5 6 M15 8h.01',
  视频: 'M4 5h16v14H4z M10 9l5 3-5 3z',
  数据表: 'M4 4h16v16H4z M4 10h16M10 10v10M4 15h16',
}
const EXT_OF_TYPE = { brief: 'MD', breakdown: 'DOCX', rewrite: 'MD', data: 'XLSX', analysis: 'CSV', review: 'ZIP', 'topic-rank': 'CSV' }
const TYPE_OF_CARD = { brief: 'brief', breakdown: 'breakdown', rewrite: 'rewrite', data: 'data', analysis: 'analysis', review: 'review', receipt: 'review', 'topic-rank': 'topic-rank', 'topic-script': 'storyboard', 'workrally-video': 'workrally-video' }

export function collectAssets(tasks) {
  return tasks.flatMap((task) => task.messages.flatMap((message, index) => {
    if (!Object.hasOwn(TYPE_OF_CARD, message.card) || (message.card === 'workrally-video' && message.videoJob?.status !== 'done')) return []
    const type = ASSET_TYPES.find((item) => item.id === TYPE_OF_CARD[message.card])
    const status = message.card === 'rewrite'
      ? (message.saved ? '已保存' : '草稿中')
      : message.card === 'review'
        ? (message.submitted ? '已模拟提交' : '待确认')
        : message.card === 'receipt' ? '演示回执' : '已生成'
    const title = message.title || (message.card === 'analysis' ? `第 ${message.episode || 3} 集留存诊断` : message.card === 'topic-rank' ? '全网热点创作 · 选题热搜榜' : '模拟复审回执')
    return [{
      id: `${task.id}:${index}`, taskId: task.id, index, type: type.id, format: type.format,
      title, desc: type.desc, status, source: task.title || '未命名任务',
      target: message.target || task.target, episode: message.episode || '', result: message.videoJob?.result,
    }]
  })).reverse()
}

function fromChat(asset) {
  const video = asset.result
  return {
    id: asset.id, name: asset.title, format: asset.format,
    ext: video ? (video.mimeType.includes('mp4') ? 'MP4' : 'WEBM') : EXT_OF_TYPE[asset.type] || 'MD',
    size: video ? `${Math.max(1, Math.round(video.size / 1024))} KB` : '本地草稿',
    duration: video ? videoTime(video.duration) : '', workrally: Boolean(video),
    meta: asset.desc, createdAt: '本次会话', source: asset.source,
    status: asset.status, preview: asset.desc, chat: true, index: asset.index, taskId: asset.taskId,
  }
}

function FormatIcon({ format }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={FORMAT_ICONS[format]} /></svg>
}

export default function AssetsPanel({ assets, context, onBack, onOpen }) {
  const [format, setFormat] = useState('全部')
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState(null)
  const all = [...assets.map(fromChat), ...DEMO_ASSETS]
  const normalized = query.trim().toLowerCase()
  const visible = all.filter((item) => (format === '全部' || item.format === format) &&
    (!normalized || `${item.name} ${item.meta} ${item.source} ${item.ext} ${item.format}`.toLowerCase().includes(normalized)))
  const countOf = (name) => all.filter((item) => item.format === name).length
  const groups = ASSET_FORMATS.slice(1).map((name) => ({ name, items: visible.filter((item) => item.format === name) })).filter((group) => group.items.length)
  const openItem = (item) => item.chat ? onOpen(item) : setPreview(item)

  return (
    <section className="aw-assets-market" aria-labelledby="aw-assets-title">
      <div className="aw-skill-top"><button type="button" className="aw-market-back" onClick={onBack}>← 返回对话</button><span className="aw-skill-context" title={context}>当前对象 · {context}</span></div>
      <header className="aw-assets-head">
        <div><h1 id="aw-assets-title">资产与产物</h1><p>按内容形式归档工作台生成的文件、图片、视频与数据表。</p></div>
        <div className="aw-assets-summary">
          <span>{all.length} 项产物</span>
          {ASSET_FORMATS.slice(1).map((item) => <span key={item}>{item} {countOf(item)}</span>)}
        </div>
      </header>
      <div className="aw-skill-toolbar">
        <div className="aw-skill-filters" role="group" aria-label="产物内容形式">
          {ASSET_FORMATS.map((item) => <button key={item} type="button" aria-pressed={format === item} onClick={() => setFormat(item)}>{item}</button>)}
        </div>
        <span role="status">{visible.length} 项</span>
      </div>
      <div className="aw-assets-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4 4" /></svg><input type="search" aria-label="搜索产物" placeholder="搜索文件名，如：封面、改写、留存" value={query} onChange={(event) => setQuery(event.target.value)} /></div>

      {groups.map((group) => (
        <section className="aw-assets-group" key={group.name} aria-label={`${group.name}产物`}>
          <div className="aw-assets-group-head"><span className="aw-assets-group-icon"><FormatIcon format={group.name} /></span><h2>{group.name}</h2><small>{group.items.length} 项</small></div>
          {group.name === '图片' || group.name === '视频' ? (
            <div className="aw-assets-media-grid">
              {group.items.map((item) => (
                <button type="button" className="aw-assets-media" key={item.id} onClick={() => openItem(item)}>
                  <span className={`aw-assets-thumb${item.workrally ? ' is-workrally' : ''}`}>
                    {item.workrally ? <span className="aw-assets-thumb-label">视频 / 9:16</span> : <img src={item.cover} alt="" loading="lazy" />}
                    {item.duration && <><i className="aw-assets-play" aria-hidden="true">▶</i><em>{item.duration}</em></>}
                  </span>
                  <strong title={item.name}>{item.name}</strong>
                  <small>{item.meta} · {item.size}</small>
                </button>
              ))}
            </div>
          ) : (
            <div className="aw-assets-file-list">
              {group.items.map((item) => (
                <button type="button" className="aw-assets-file" key={item.id} onClick={() => openItem(item)}>
                  <span className={`aw-assets-ext is-${item.ext.toLowerCase()}`}>{item.ext}</span>
                  <span className="aw-assets-file-main"><strong>{item.name}</strong><small>{item.meta} · {item.source}</small></span>
                  <span className="aw-assets-file-meta">{item.size}<em>{item.createdAt}</em></span>
                  <span className={`aw-assets-file-status${item.status === '已生成' || item.status === '已保存' ? ' is-done' : ''}`}>{item.status}</span>
                  <span className="aw-assets-file-go">{item.chat ? '回到对话' : '预览'} ↗</span>
                </button>
              ))}
            </div>
          )}
        </section>
      ))}
      {!groups.length && <div className="aw-skill-empty"><strong>没有匹配的产物</strong><p>换个关键词，或切换内容形式看看。</p></div>}

      {preview && <div className="aw-assets-preview" role="dialog" aria-label={preview.name} onClick={() => setPreview(null)}>
        <div className="aw-assets-preview-card" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="aw-assets-preview-close" aria-label="关闭预览" onClick={() => setPreview(null)}>×</button>
          {preview.cover && <img className="aw-assets-preview-img" src={preview.cover} alt="" />}
          <div className="aw-assets-preview-body">
            <span className={`aw-assets-ext is-${preview.ext.toLowerCase()}`}>{preview.ext}</span>
            <h3>{preview.name}</h3>
            {preview.preview && <p>{preview.preview}</p>}
            <dl>
              <div><dt>形式</dt><dd>{preview.format}</dd></div>
              <div><dt>规格</dt><dd>{preview.meta}{preview.duration ? ` · ${preview.duration}` : ''}</dd></div>
              <div><dt>大小</dt><dd>{preview.size}</dd></div>
              <div><dt>来源</dt><dd>{preview.source}</dd></div>
              <div><dt>生成于</dt><dd>{preview.createdAt}</dd></div>
            </dl>
          </div>
        </div>
      </div>}
    </section>
  )
}
