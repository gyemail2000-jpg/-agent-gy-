import React, { useEffect, useRef, useState } from 'react'
import { useAgent, useAgentScene, converseStream, renderMarkdown, readAttachmentFile, buildAttachmentContext, formatFileSize } from '../../features/creator-agent'
import { APP_DEFAULT_SCENE, AGENT_PROFILES, HANDOFF_PROMPT } from '../../features/creator-agent/config/platform'
import { BASE_VERSIONS } from '../AlbumDetailPage/CreativeAnalysisModal'
import { albumRows } from '../ContentManagementPage'
import ObjectPicker, { ObjectTrigger } from './ObjectPicker'
import StartPanel from './StartPanel'
import SkillMarket from './SkillMarket'
import AssetsPanel, { collectAssets } from './AssetsPanel'
import EntryTopicBoard from './EntryTopicBoard'
import { TopicNote } from './PersonalTopic'
import { buildTopicPrompt, readTopicRequest, selectionFor, topicActionText, topicFollowUp } from './personalSelection'
import TopicCandidatesCard from './TopicCandidatesCard'
import TopicAssetCard from './TopicAssetCard'
import TopicAuthorizationDialog from './TopicAuthorizationDialog'
import StoryboardCard from './StoryboardCard'
import WorkrallyVideoCard from './WorkrallyVideoCard'
import PublishReviewCard from './PublishReviewCard'
import DataAnalysisCard from './DataAnalysisCard'
import { analysisWorks, buildDataReport } from './dataAnalysisFlow'
import { dataIntent, buildWorkPrompt } from './dataQuery'
import { buildPublishPrecheck, PRECHECK_PROMPT } from './publishReview'
import { createPublishMaterials } from './publishMaterials'
import { createScriptReply, restoreVideoWorkflow } from './storyboard'
import { generateLocalFilm, dropWorkrallyVideo } from './workrallyPreview'
import CreateAlbumCard from './CreateAlbumCard'
import { NAILONG_WORLD } from '../IPWorldPage/worldData'
import { refreshTopicHistory, getDemoAdaptation } from './topicDemo'
import { albumChoices, findAlbum, registerAlbum } from './albumStore'
import { TOPIC_POOL, topicPrompt } from './topicRankData'
import { getTopicLibrary, getTopicWork, screeningPrompt, parseTopicMatch, fallbackTopicMatch, selectionText, continuationPrompt, fallbackTopicDraft, topicReference, getDemoMatch, getDemoDraft } from './topicCoCreation'
import './AgentWorkspacePage.css'

const STORAGE_KEY = 'creator.workspace.tasks.v1'
const DATA_ANALYSIS_PROMPT = '查看作品的数据情况'
const REVIEW = albumRows.find((album) => album.title === '闪婚后，傅总他失忆了')
const ANALYSIS = albumRows.find((album) => album.title === '一纸婚书掀翻侯府')
const ORIGINAL = '一场闪婚，一次意外，他醒来后却把她当作从未见过的陌生人。'
const SUGGESTION = '为保住母亲的老店，许栀与傅予川签下半年婚约。傅予川意外失去与她相识的记忆，准备终止婚约时，却发现自己早已为那间老店付了三年租金。许栀必须决定，是拿回店铺就离开，还是查清他为什么瞒着自己。'
const SUGGESTIONS = [
  { id: 'review', flag: '审核工作流', label: '处理待复审专辑', detail: REVIEW.title, prompt: `看看《${REVIEW.title}》为什么没过审，能改的先帮我改。` },
  { id: 'analysis', flag: '分集分析', label: '找出第 3 集的流失原因', detail: ANALYSIS.title, prompt: `《${ANALYSIS.title}》第 3 集为什么掉得这么厉害？` },
]
const ENTRY_PROMPTS = {
  upload: '我想上传专辑或视频，需要准备哪些资料和步骤？',
  review: '帮我查询当前作品的审核进度和待补材料',
  data: '分析当前作品的数据',
  consult: '帮我梳理这部作品的下一步创作方向',
}
const number = new Intl.NumberFormat('zh-CN')
const SAMPLE_EPISODES = BASE_VERSIONS[0].episodes
const REWRITE = {
  opening: {
    title: '开场改写',
    original: '官差搜捕逃犯，林知夏当街击鼓，拿出婚书认周怀瑾为入赘夫婿。',
    draft: '【日·县衙门口】第一声鼓响，婚书被林知夏一掌按在案上。\n林知夏：「查人之前，请大人先看这张婚书。」\n县丞刚伸手，她把盖了印的一角摊平。堂兄挤进人群，原本举起的手慢慢放下。\n林知夏回头看着周怀瑾：「还不过来见礼？」',
  },
  ending: {
    title: '集尾优化',
    original: '新房里周怀瑾说出玉佩的来历，门外突然有动静。',
    draft: '【夜·新房】林知夏翻过玉佩，发现背面的刻痕与县丞腰牌上的图样一模一样。\n林知夏：「你不敢进县衙，是因为认识那个人？」\n周怀瑾正要开口，门外有人敲了三声：「周公子，你的玉佩落下了。」\n她低头看向自己手里的玉佩。切黑。',
  },
}

function durationOf(album, video) {
  return video.duration || (album.title === ANALYSIS.title ? SAMPLE_EPISODES.find((item) => item.ep === video.episode)?.duration : '')
}

function workContext(album, video) {
  return {
    albumStatus: album?.albumStatus,
    reviewStatus: album?.reviewStatus,
    albumIntro: album?.intro,
    episodeTitle: video?.title,
    episodeDuration: video && album ? durationOf(album, video) : '',
  }
}

const getAlbum = findAlbum
const episodeLabel = (video) => `第 ${video.episode} 集 · ${video.title || '正片'}`

function makeTask(fields = {}) {
  return { id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`, title: '', target: '', episode: '', messages: [], ...fields }
}

function startFlow(task, flow, text) {
  const entry = SUGGESTIONS.find((item) => item.id === flow)
  const album = flow === 'review' ? REVIEW : ANALYSIS
  const episode = flow === 'analysis' ? String(task.episode || 3) : ''
  return {
    ...task,
    title: `${flow === 'review' ? '复审' : '分集分析'} · ${album.title}`,
    target: album.title,
    scope: flow === 'analysis' ? 'video' : 'album',
    episode,
    messages: [...task.messages, { role: 'user', text: text || entry.prompt }, {
      role: 'assistant',
      text: flow === 'review'
        ? `《${album.title}》目前待上架，专辑资料审核未通过。先改简介，再补横版封面，预览后由你确认。`
        : `我把《${album.title}》的分集数据放在下面。`,
      card: flow,
      episode,
      ...(flow === 'review' ? { draft: SUGGESTION } : {}),
    }],
  }
}

function boardOf(message) {
  // 兼容旧的热搜记录。
  return message.board || {
    topicMode: message.topicTab === '专属推荐' ? 'personal' : 'hot',
    topicTab: message.topicTab, topicPage: message.topicPage,
  }
}

function restorePublishFlow(task) {
  const messages = task.messages.map((message, index) => {
    const restored = restoreVideoWorkflow(refreshTopicHistory(message))
    if (restored.card !== 'publish-precheck') return restored
    const videoIndex = Number.isInteger(restored.videoIndex) ? restored.videoIndex : task.messages.slice(0, index)
      .findLastIndex((item) => item.card === 'workrally-video' && item.videoJob?.status === 'done')
    const video = task.messages[videoIndex]
    if (restored.stage === 'reviewed' && video?.videoJob?.status === 'done') {
      if (video.videoJob.result?.refined) return { ...restored, videoIndex, stage: 'prompt', precheck: undefined, publishDraft: undefined, text: PRECHECK_PROMPT }
      return { ...restored, videoIndex, publishDraft: undefined, precheck: buildPublishPrecheck({ storyboard: {
        title: video.videoJob.storyboardTitle, workTitle: video.target, shots: video.videoJob.shots,
      }, result: video.videoJob.result }) }
    }
    if (restored.stage === 'preparing' || (restored.stage === 'passed' && !restored.materials?.coverPortrait)) return {
      ...restored, videoIndex, stage: 'material-error', error: '生成已中断，请重试。',
    }
    if (restored.stage === 'published' && !restored.materials && restored.publishDraft) return {
      ...restored, videoIndex, materials: { title: restored.publishDraft.title, intro: restored.publishDraft.intro,
        coverPortrait: restored.publishDraft.cover },
    }
    if (restored.stage) return restored
    return { ...restored, videoIndex, stage: 'prompt', precheck: undefined, text: PRECHECK_PROMPT }
  })
  if (messages.some((message) => message.card === 'publish-precheck')) return { ...task, messages }
  const videoIndex = messages.findLastIndex((message) => message.card === 'workrally-video' && message.videoJob?.status === 'done')
  if (videoIndex < 0) return { ...task, messages }
  return { ...task, messages: [...messages, {
    role: 'assistant', card: 'publish-precheck', stage: 'prompt', videoIndex,
    target: messages[videoIndex].target, text: PRECHECK_PROMPT,
  }] }
}

function loadTasks(entry) {
  let saved = []
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (Array.isArray(data)) {
      saved = data.filter((task) => task?.id && Array.isArray(task.messages) && task.messages.length)
        .map(restorePublishFlow)
    }
  } catch { /* Local storage can be unavailable. */ }
  if (entry === 'review') {
    const existing = saved.find((task) => task.messages.some((message) => message.card === 'review'))
    if (existing) return [existing, ...saved.filter((task) => task !== existing)]
    return [startFlow(makeTask(), 'review'), ...saved]
  }
  // A development server restart must not hide the failed turn or auto-resend it.
  if (!entry && saved[0]?.messages.at(-1)?.agentError) return saved
  return [makeTask(), ...saved]
}

function Mark() {
  return <img src="/assets/creator-mascot.png" alt="" />
}

function ReviewCard({ message, update, onFile, preview }) {
  const [fileError, setFileError] = useState('')
  return (
    <article className="aw-card">
      <div className="aw-card-head"><div><span className="aw-eyebrow">审核工作流</span><h3>专辑资料复审</h3></div><span className="aw-badge">{message.submitted ? '已模拟提交' : '退回明细'}</span></div>
      <p className="aw-card-note">已有状态：{REVIEW.message}。需让简介交代人物动机，并补一张横版封面。</p>
      <div className="aw-review-fields">
        <div><span>修改前</span><p>{ORIGINAL}</p></div>
        <label>修改后 · 可直接编辑<textarea rows={4} value={message.draft} disabled={message.submitted} onChange={(event) => update({ draft: event.target.value })} /></label>
      </div>
      {!message.submitted && <label className="aw-file">
        <span>{message.file ? `已选：${message.file}` : '补充横版封面 · PNG / JPG / WebP，10 MB 内'}</span>
        <input type="file" aria-label="补充横版封面" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
          const file = event.target.files?.[0]
          if (!file) return
          if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
            setFileError('请选择 10 MB 以内的 PNG、JPG 或 WebP 图片。')
            event.target.value = ''
            return
          }
          setFileError('')
          onFile(file)
        }} />
      </label>}
      {fileError && <p className="aw-card-note" role="alert">{fileError}</p>}
      {!message.submitted && <button type="button" className="aw-action" disabled={!message.draft.trim() || !message.file} onClick={preview}>预览复审资料 →</button>}
    </article>
  )
}

const COMPLETION = [68, 74, 61, 48, 52]
function AnalysisCard({ episode, inspect }) {
  const chosen = ANALYSIS.videos.findIndex((video) => video.episode === Number(episode))
  const index = chosen < 0 ? 2 : chosen
  const current = ANALYSIS.videos[index]
  const previous = ANALYSIS.videos[index - 1]
  const change = previous ? COMPLETION[index] - COMPLETION[index - 1] : null
  return (
    <article className="aw-card">
      <div className="aw-card-head"><div><span className="aw-eyebrow">分集分析</span><h3>第 {current.episode} 集 · {current.title}</h3></div><span className="aw-badge">模拟数据</span></div>
      <div className="aw-metrics">
        <div><span>累计播放</span><strong>{number.format(current.views)}</strong>{previous && <small>上一集 {number.format(previous.views)}</small>}</div>
        <div><span>完播率</span><strong>{COMPLETION[index]}%</strong>{change !== null && <small>较上集 {change > 0 ? '+' : ''}{change} 个百分点</small>}</div>
        <div><span>评论数</span><strong>{number.format(current.comments)}</strong>{previous && <small>上一集 {number.format(previous.comments)}</small>}</div>
      </div>
      <p className="aw-card-note">{change < 0 ? '播放与完播的变化应分开看。建议先定位流失点，再核对开场有没有及时承接上一集的悬念。' : '本集样本没有显示完播下降。可结合前后集对比，确认开场钩子和集尾悬念是否值得延用。'}</p>
      <button type="button" className="aw-action" onClick={() => inspect(current)}>打开分集侧栏 →</button>
    </article>
  )
}

function ObjectDataCard({ album, video }) {
  if (!album) return null
  const report = buildDataReport({ title: album.title, scope: video ? 'video' : 'album', episode: video?.episode })
  return report ? <DataAnalysisCard stage="report" report={report} /> : null
}

function CreativeResultCard({ message, update, save }) {
  const { card, title, original, draft, saved, lines, target, episode } = message
  return (
    <article className="aw-card">
      <div className="aw-card-head"><div><span className="aw-eyebrow">{target}{episode ? ` · 第 ${episode} 集` : ''}</span><h3>{title}</h3></div><span className="aw-badge">{card === 'rewrite' ? (saved ? '已保存' : message.demo ? '演示草稿' : '创作草稿') : '演示资料'}</span></div>
      {card === 'rewrite' ? <>
        <div className={original ? 'aw-review-fields' : ''}>
          {original && <div><span>原场景 · 摘要</span><p>{original}</p></div>}
          <label className="aw-draft">改写草稿<textarea rows={5} value={draft} readOnly={saved} onChange={(event) => update({ draft: event.target.value })} /></label>
        </div>
        {!saved && <button className="aw-action" type="button" disabled={!draft.trim()} onClick={save}>保存到资产与产物</button>}
      </> : <ul className="aw-result-list">{lines.map((line, index) => <li key={index}>{line}</li>)}</ul>}
    </article>
  )
}

function AgentCapabilityCard({ message, applyDraft, onClarify, onNavigate }) {
  const { fill, clarify, navTarget } = message
  const fields = (fill?.fields || []).filter((field) => field.value !== null && field.value !== '')
  const question = clarify?.question || fill?.clarification?.question
  const suggestions = clarify?.suggestions || fill?.clarification?.suggestions || []
  if (!fields.length && !question && !navTarget) return null
  return (
    <article className="aw-card aw-agent-card">
      {fields.length > 0 && <>
        <div className="aw-card-head"><h3>{fill?.summary || `识别到 ${fields.length} 项可回填字段`}</h3><span className="aw-badge">字段抽取</span></div>
        <ul className="aw-result-list">{fields.map((field, index) => <li key={field.key || index}>{field.label}：{Array.isArray(field.value) ? field.value.join('、') : field.value}</li>)}</ul>
        <button type="button" className="aw-action" onClick={() => applyDraft(fields)}>确认回填 →</button>
      </>}
      {question && <div className="aw-agent-clarify"><span>{question}</span>
        {suggestions.length > 0 && <div>{suggestions.map((item) => <button type="button" key={item} onClick={() => onClarify(item)}>{item}</button>)}</div>}
      </div>}
      {navTarget && <button type="button" className="aw-action" onClick={() => onNavigate(navTarget)}>前往 {navTarget} →</button>}
    </article>
  )
}

export default function AgentWorkspacePage({ entry, entryPrompt, onPromptConsumed, onConversationChange, platform }) {
  const agent = useAgent()
  const [tasks, setTasks] = useState(() => loadTasks(entry))
  const [activeId, setActiveId] = useState(() => tasks[0].id)
  const [input, setInput] = useState('')
  const [topicDraft, setTopicDraft] = useState(null)
  const [pane, setPane] = useState(null)
  const [marketOpen, setMarketOpen] = useState(false)
  const [assetsOpen, setAssetsOpen] = useState(false)
  const [skillQuery, setSkillQuery] = useState('')
  const [focusIndex, setFocusIndex] = useState(null)
  const [images, setImages] = useState({})
  const [pending, setPending] = useState({})
  const [assistantProfile, setAssistantProfile] = useState('home')
  const [attachments, setAttachments] = useState([])
  const [attachmentError, setAttachmentError] = useState('')
  const [objectPickerOpen, setObjectPickerOpen] = useState(false)
  const [agreement, setAgreement] = useState(null)
  const [, setAlbumVersion] = useState(0)
  const urls = useRef(new Map())
  const videoJobs = useRef(new Map())
  const unmounted = useRef(false)
  const thread = useRef(null)
  const composer = useRef(null)
  const attachInput = useRef(null)
  const authorizationOrigin = useRef(null)
  const task = tasks.find((item) => item.id === activeId) || tasks[0]
  const album = findAlbum(task.target)
  const episodes = album?.videos || []
  const videoMode = Boolean(album && (task.scope === 'video' || (!task.scope && task.episode)))
  const video = videoMode ? episodes.find((item) => String(item.episode) === task.episode) : null
  const publishedVideos = tasks.flatMap((item) => item.messages
    .filter((entry) => entry.card === 'publish-precheck' && entry.stage === 'published' && entry.materials?.sourceVideoId)
    .map((entry) => entry.materials))
  const paneReview = pane?.type === 'review' ? task.messages[pane.index] : null
  const currentImage = paneReview && images[`${task.id}:${pane.index}`]
  const busy = agent.sending || Boolean(pending[task.id])
  const profileName = AGENT_PROFILES.find((item) => item.id === assistantProfile)?.label || '智能助手'

  // 与全局浮层共用同一 AgentProvider：注册工作台场景、profile 与实时页面上下文
  useAgentScene({
    key: 'agent-workspace',
    profile: assistantProfile,
    displayName: `Agent 工作台 · ${profileName}`,
    greeting: APP_DEFAULT_SCENE.greeting,
    placeholder: '问问入门指引、流程介绍、审核状态或下一步该做什么…',
    quickQuestions: APP_DEFAULT_SCENE.quickQuestions,
    pageActions: [
      { label: '我要发布新作品', prompt: APP_DEFAULT_SCENE.quickQuestions[0] },
      { label: '查看审核进度', prompt: APP_DEFAULT_SCENE.quickQuestions[1] },
    ],
    handoff: { label: '联系人工客服', prompt: HANDOFF_PROMPT },
    getContext: () => ({
      page: 'agent-workspace',
      albumTitle: album?.title || '',
      scope: videoMode ? 'video' : 'album',
      episode: video ? String(video.episode) : '',
      ...workContext(album, video),
      assistantProfile,
      assetsCount: collectAssets(tasks).length,
      topicRank: { sample: true, topTopics: TOPIC_POOL.slice(0, 5).map((item) => item.title) },
    }),
  })

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks.filter((item) => item.messages.length).slice(0, 25))) } catch { /* Keep the current workspace usable. */ }
  }, [tasks])
  useEffect(() => {
    const feed = thread.current
    if (!feed) return
    const latest = feed.querySelector('.aw-message:last-child')
    // 长卡片从标题开始读，避免窄屏直接落在报表或榜单末尾。
    if (latest?.querySelector('.pt-board, .aw-data-report') && latest.offsetHeight > feed.clientHeight) {
      feed.scrollTop += latest.getBoundingClientRect().top - feed.getBoundingClientRect().top - 12
    } else {
      feed.scrollTop = task.messages.length ? feed.scrollHeight : 0
    }
  }, [activeId, task.messages.length, marketOpen, assetsOpen])
  useEffect(() => {
    if (focusIndex === null) return
    const card = thread.current?.querySelector(`[data-message-index="${focusIndex}"]`)
    card?.scrollIntoView({ block: 'nearest' })
    card?.querySelector('textarea')?.focus({ preventScroll: true })
    setFocusIndex(null)
  }, [focusIndex, activeId, assetsOpen, marketOpen])
  useEffect(() => {
    if (agreement || authorizationOrigin.current === null) return
    const card = thread.current?.querySelector(`[data-message-index="${authorizationOrigin.current}"] .aw-topic-asset`)
    authorizationOrigin.current = null
    card?.scrollIntoView({ block: 'nearest' })
    card?.querySelector('button')?.focus({ preventScroll: true })
  }, [agreement])
  useEffect(() => {
    unmounted.current = false
    return () => {
      unmounted.current = true
      videoJobs.current.forEach((controller) => controller.abort())
      urls.current.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  const updateTask = (id, fn) => setTasks((previous) => previous.map((item) => item.id === id ? fn(item) : item))
  const updateCurrent = (fn) => updateTask(task.id, fn)
  const updateMessage = (id, index, fields) => updateTask(id, (item) => ({ ...item, messages: item.messages.map((message, i) => i === index ? { ...message, ...fields } : message) }))
  const clearComposer = () => { setInput(''); setTopicDraft(null) }
  const switchTask = (id) => {
    if (id !== task.id) {
      clearComposer()
      setAttachments([])
      setAttachmentError('')
    }
    setActiveId(id)
    setPane(null)
    setMarketOpen(false)
    setAssetsOpen(false)
  }
  const newTask = () => {
    const fresh = makeTask()
    setTasks((previous) => [fresh, ...previous.filter((item) => item.messages.length)])
    switchTask(fresh.id)
    agent.newConversation({ open: false })
    composer.current?.focus()
  }
  const removeTask = (id) => {
    videoJobs.current.get(id)?.abort()
    for (const message of tasks.find((item) => item.id === id)?.messages || []) {
      if (message.videoJob?.result?.id) dropWorkrallyVideo(message.videoJob.result.id).catch(() => {})
    }
    const next = tasks.filter((item) => item.id !== id)
    if (!next.length) {
      const fresh = makeTask()
      setTasks([fresh])
      switchTask(fresh.id)
      agent.newConversation({ open: false })
      return
    }
    setTasks(next)
    if (id === task.id) switchTask(next[0].id)
  }
  const selectAlbum = (title) => {
    setPane(null)
    if (!title) {
      setObjectPickerOpen(false)
      composer.current?.focus({ preventScroll: true })
    }
    // 清除引用后不再把旧作品的会话上下文交给模型，保留界面上的消息和输入。
    updateCurrent((item) => ({
      ...item, target: title, scope: 'album', episode: '',
      serverSessionId: title ? item.serverSessionId : null,
    }))
  }
  const createAlbum = (album) => {
    registerAlbum(album)
    platform?.onCreate?.(album)
    setAlbumVersion((version) => version + 1)
    selectAlbum(album.title)
  }
  const selectScope = (scope) => {
    setPane(null)
    const selected = scope === 'video' ? (video || episodes[0]) : null
    updateCurrent((item) => ({ ...item, scope, episode: selected ? String(selected.episode) : '' }))
  }
  const selectVideo = (item) => {
    setPane(null)
    updateCurrent((current) => ({ ...current, scope: 'video', episode: String(item.episode) }))
  }
  const appendTurn = (text, result, context) => {
    clearComposer()
    setPane(null)
    updateCurrent((item) => ({
      ...item, ...context,
      title: item.title || result.title || text,
      messages: [...item.messages, { role: 'user', text }, { role: 'assistant', ...result }],
    }))
  }
  const reportFor = (title, episode) => {
    const work = analysisWorks(title, publishedVideos).find((item) => item.title === title)
    if (!work || (episode && work.kind !== 'album')) return null
    const scope = work.kind === 'album' ? (episode ? 'video' : 'album')
      : work.kind === 'video' ? 'standalone' : 'published'
    return buildDataReport({ title, scope, episode })
  }
  const showWorkData = (text, target = task.target, episode = task.episode) => {
    if (busy) return
    if (!target) return appendTurn(text, { card: 'data-guide', stage: 'work', text: '' })
    const report = reportFor(target, episode)
    if (!report) return appendTurn(text, {
      text: episode ? `《${target}》未录入第 ${episode} 集，请选择已有分集。` : `未找到《${target}》，请重新选择作品。`,
    })
    return appendTurn(text, { card: 'data-guide', stage: 'report', report, title: '数据分析 · ' + target },
      { target, episode, scope: report.scope })
  }
  const startDataAnalysis = () => showWorkData(DATA_ANALYSIS_PROMPT)
  const advanceDataAnalysis = (index, choice, result, context = {}) => {
    if (busy || task.messages[index]?.card !== 'data-guide' || task.messages[index]?.stage === 'done') return
    clearComposer()
    setPane(null)
    updateCurrent((item) => ({ ...item, ...context, title: item.title || DATA_ANALYSIS_PROMPT, messages: [
      ...item.messages.map((message, i) => i === index ? { ...message, stage: 'done', selected: choice } : message),
      { role: 'user', text: choice }, { role: 'assistant', ...result },
    ] }))
  }
  const chooseDataWork = (index, item) => {
    if (item.kind === 'published') {
      const report = buildDataReport({ title: item.title, scope: 'published' })
      return advanceDataAnalysis(index, `分析视频《${item.title}》`, { card: 'data-guide', stage: 'report', report, title: item.title }, { scope: 'video', target: item.title, episode: '' })
    }
    if (item.kind === 'video') {
      const report = buildDataReport({ title: item.title, scope: 'standalone' })
      return advanceDataAnalysis(index, `分析视频《${item.title}》`, { card: 'data-guide', stage: 'report', report, title: item.title }, { scope: 'video', target: item.title, episode: '' })
    }
    advanceDataAnalysis(index, `选择作品《${item.title}》`, { card: 'data-guide', stage: 'scope', title: item.title, text: '' }, { target: item.title, scope: 'album', episode: '' })
  }
  const chooseDataScope = (index, title, scope) => {
    if (scope === 'video') return advanceDataAnalysis(index, '分析单个视频', { card: 'data-guide', stage: 'episode', title, text: '' }, { scope: 'video', target: title, episode: '' })
    const report = buildDataReport({ title, scope: 'album' })
    if (report) advanceDataAnalysis(index, '分析整部专辑', { card: 'data-guide', stage: 'report', report, title }, { target: title, scope: 'album', episode: '' })
  }
  const chooseDataEpisode = (index, title, item) => {
    const report = buildDataReport({ title, scope: 'video', episode: item.episode })
    if (report) advanceDataAnalysis(index, `分析第 ${item.episode} 集 · ${item.title || '正片'}`, { card: 'data-guide', stage: 'report', report, title }, { target: title, scope: 'video', episode: item.episode })
  }
  const analyzeObject = () => {
    if (!album || (videoMode && !video) || agent.sending) return
    const label = video ? episodeLabel(video) : `《${album.title}》`
    showWorkData(`分析${label}的数据`)
  }
  const openAssets = () => {
    setPane(null)
    setMarketOpen(false)
    setAssetsOpen(true)
  }
  const focusMessage = (index, taskId = task.id) => {
    setPane(null)
    setMarketOpen(false)
    setAssetsOpen(false)
    if (taskId !== task.id) switchTask(taskId)
    setFocusIndex(index)
  }
  const runExample = (id, text) => {
    if (busy) return
    clearComposer()
    setPane(null)
    updateCurrent((item) => startFlow({ ...item, episode: item.target === ANALYSIS.title ? item.episode : '' }, id, text))
  }
  const attach = (index, file) => {
    const key = `${task.id}:${index}`
    if (urls.current.has(key)) URL.revokeObjectURL(urls.current.get(key))
    const url = URL.createObjectURL(file)
    urls.current.set(key, url)
    setImages((previous) => ({ ...previous, [key]: url }))
    updateMessage(task.id, index, { file: file.name })
  }
  const submitReview = () => {
    if (!paneReview?.draft.trim() || !paneReview?.file || paneReview.submitted) return
    const index = pane.index
    updateCurrent((item) => ({ ...item, messages: [
      ...item.messages.map((message, i) => i === index ? { ...message, submitted: true } : message),
      { role: 'assistant', text: `已完成《${REVIEW.title}》的模拟复审提交：已确认修改后的简介及封面「${paneReview.file}」。`, card: 'receipt' },
    ] }))
    setPane(null)
  }

  const runTopicTurn = async (text, { topic, attached = [], screeningMessage, screeningIndex, candidate, assetRequest, useCrossover = false }) => {
    if (busy) return
    const id = task.id
    const replyIndex = task.messages.length + 1
    const work = candidate ? getTopicWork(candidate.title) : null
    if (candidate && !work) return
    const originalRequest = screeningMessage?.originalRequest || text
    const reference = topicReference(topic)
    if (useCrossover && (!assetRequest || !task.messages.some((message) => message.card === 'topic-asset' && message.recommendation?.key === assetRequest.key && message.agreementSigned))) return
    const existingAssetIndex = work && !assetRequest
      ? task.messages.findIndex((message) => message.card === 'topic-asset' && message.screeningIndex === screeningIndex && message.candidate?.title === work.title)
      : -1
    if (existingAssetIndex >= 0) {
      updateCurrent((item) => ({ ...item, target: work.title, scope: 'album', episode: '', messages: item.messages.map((message, index) => (
        index === screeningIndex ? { ...message, selectedTopicWork: work.title } : message
      )) }))
      focusMessage(existingAssetIndex)
      return
    }
    // Only the original, unedited sample may use prewritten scripts and IP cards.
    const adaptation = work && screeningMessage?.topicMatch?.demo && reference ? getDemoAdaptation(work.title) : null
    const recommendation = adaptation && !assetRequest ? {
      key: `${id}:${replyIndex}:${NAILONG_WORLD.id}`,
      worldId: NAILONG_WORLD.id, workTitle: work.title, topicTitle: topic.title,
    } : null
    const demoMatch = !work && !attached.length ? getDemoMatch(topic, originalRequest) : null
    const library = work || demoMatch ? undefined : getTopicLibrary()
    const demoDraft = work && screeningMessage.topicMatch.demo ? getDemoDraft(topic, work, originalRequest) : null
    const draft = useCrossover ? adaptation?.crossover : demoDraft
    const localReply = recommendation ? { text: adaptation.transition, card: 'topic-asset', recommendation, screeningIndex, candidate }
      : demoMatch ? { text: '', card: 'topic-match', topic, originalRequest, topicMatch: demoMatch }
        : draft ? createScriptReply(draft, work.title) : null
    const topicCoCreation = work
      ? { stage: 'adapt', topic, reference, originalRequest, work, candidate, factors: screeningMessage.topicMatch.factors }
      : { stage: 'match', topic, reference, library }
    clearComposer()
    setPane(null)
    setObjectPickerOpen(false)
    if (attached.length) {
      setAttachments([])
      setAttachmentError('')
    }
    updateTask(id, (item) => ({
      ...item,
      ...(work ? { target: work.title, scope: 'album', episode: '' } : {}),
      title: item.title || `热点共创 · ${topic.title}`,
      messages: [
        ...item.messages.map((message, index) => work && index === screeningIndex ? { ...message, selectedTopicWork: work.title } : message),
        { role: 'user', text, attachments: attached.map(({ id, name }) => ({ id, name })) },
        { role: 'assistant', ...(localReply || { text: work ? `正在为《${work.title}》编排热点场面…` : '正在匹配适合改编这个热点的作品…', streaming: true }) },
      ],
    }))
    if (localReply) return

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 120000)
    setPending((previous) => ({ ...previous, [id]: true }))
    let answer = ''
    let responseSession = screeningMessage?.topicSessionId
    let failure = ''
    try {
      await converseStream({
        sessionId: work ? responseSession : undefined,
        profile: assistantProfile,
        sceneKey: 'agent-workspace',
        userInput: work ? `${continuationPrompt(text)}${assetRequest && !useCrossover ? '\n本次用户选择不引入关联 IP：只使用该作品已提供的角色和设定，不使用第三方 IP，也不声称获得授权。' : ''}` : screeningPrompt(text),
        pageContext: {
          page: 'agent-workspace', scope: work ? 'album' : 'library', albumTitle: work?.title || '',
          topicCoCreation,
          ...(attached.length ? { attachments: buildAttachmentContext(attached) } : {}),
        },
        signal: controller.signal,
        onEvent: (name, data) => {
          if (name === 'meta' && data?.session_id) responseSession = data.session_id
          if (name === 'error' || (name === 'done' && (data?.error || data?.fallback))) {
            failure ||= data?.message || '共创服务暂时不可用，请稍后重试。'
          }
          if (name === 'text_delta' && typeof data?.content === 'string') {
            answer += data.content
            if (work) updateMessage(id, replyIndex, { text: answer })
          }
        },
      })
      if (failure || !answer.trim()) throw new Error('未收到共创结果')
      if (work) updateMessage(id, replyIndex, { ...createScriptReply(answer.trim(), work.title), streaming: false })
      else updateMessage(id, replyIndex, {
        text: '', card: 'topic-match', topic, originalRequest, topicSessionId: responseSession,
        topicMatch: { ...parseTopicMatch(answer, library), reference: reference?.source }, streaming: false,
      })
    } catch {
      if (controller.signal.aborted) failure = '共创请求超时，请稍后重试。'
      if (work) updateMessage(id, replyIndex, { text: failure || fallbackTopicDraft, streaming: false })
      else updateMessage(id, replyIndex, {
        text: '', card: 'topic-match', topic, originalRequest,
        topicMatch: { ...fallbackTopicMatch, summary: failure || fallbackTopicMatch.summary, needsFiles: attached.length > 0 }, streaming: false,
      })
    } finally {
      window.clearTimeout(timeout)
      setPending((previous) => { const next = { ...previous }; delete next[id]; return next })
    }
  }

  const writeTopicAssetDraft = (asset, useCrossover) => {
    const screeningMessage = task.messages[asset.screeningIndex]
    if (screeningMessage?.card !== 'topic-match') return
    const text = useCrossover ? '用奶龙客串，生成联动创意剧本。' : '不引入关联 IP，生成原作品的创意剧本。'
    return runTopicTurn(text, {
      topic: screeningMessage.topic, screeningMessage, screeningIndex: asset.screeningIndex,
      candidate: asset.candidate, assetRequest: asset.recommendation, useCrossover,
    })
  }

  const appendPublishPrecheck = (id, { target, videoIndex }) => {
    updateTask(id, (item) => {
      if (item.messages.some((message) => message.card === 'publish-precheck' && message.videoIndex === videoIndex)) return item
      return { ...item, messages: [...item.messages, {
        role: 'assistant', card: 'publish-precheck', stage: 'prompt', target, videoIndex,
        text: PRECHECK_PROMPT,
      }] }
    })
  }
  const reviewFilm = async (index) => {
    const message = task.messages[index]
    const video = task.messages[message?.videoIndex]
    if (busy || !['prompt', 'material-error'].includes(message?.stage) || video?.videoJob?.status !== 'done') return
    const id = task.id
    const precheck = buildPublishPrecheck({
      storyboard: { title: video.videoJob.storyboardTitle, workTitle: video.target, shots: video.videoJob.shots },
      result: video.videoJob.result,
    })
    if (!video.videoJob.result?.refined) {
      updateMessage(id, index, { stage: 'reviewed', text: '', precheck })
      return
    }
    updateMessage(id, index, { stage: 'preparing', text: '', precheck, error: '' })
    setPending((previous) => ({ ...previous, [id]: true }))
    try {
      const materials = await createPublishMaterials(video.videoJob, video.target)
      updateMessage(id, index, { stage: 'passed', materials })
    } catch (error) {
      updateMessage(id, index, { stage: 'material-error', error: error?.message || '请稍后重试。' })
    } finally {
      if (!unmounted.current) setPending((previous) => { const next = { ...previous }; delete next[id]; return next })
    }
  }
  const publishFilm = (index) => {
    const message = task.messages[index]
    const materials = message?.materials
    if (busy || message?.stage !== 'passed' || !materials?.title?.trim() || !materials?.intro?.trim()
      || !materials?.coverPortrait?.startsWith('data:image/jpeg;base64,') || !materials?.coverLandscape?.startsWith('data:image/jpeg;base64,')) return
    updateMessage(task.id, index, { stage: 'published', text: '', publishedAt: new Date().toISOString() })
  }

  const generateStoryboardVideo = async (storyboard, chosenShots, { refined = false, reviewIndex } = {}) => {
    const id = task.id
    const shots = chosenShots?.length ? chosenShots : storyboard.shots
    if (busy || !shots?.length || videoJobs.current.has(id)) return
    const jobId = globalThis.crypto?.randomUUID?.() || `workrally-${id}-${Date.now()}-${Math.random().toString(36).slice(2)}`
    const replyIndex = task.messages.length + 1
    const controller = new AbortController()
    videoJobs.current.set(id, controller)
    const job = {
      title: refined ? `${storyboard.title} · 修改版` : storyboard.title, status: 'running', progress: 0,
      storyboardTitle: storyboard.title, shots, refined, reviewIndex,
    }
    appendTurn(refined ? '应用预审修改意见，重新生成本地修改版视频。' : '用 WorkRally 生成成片。', {
      card: 'workrally-video', videoJob: job, title: job.title, target: storyboard.workTitle,
    })
    setPending((previous) => ({ ...previous, [id]: true }))
    const timeout = window.setTimeout(() => controller.abort(), 60000)
    try {
      const result = await generateLocalFilm({ jobId, storyboard, shots, refined }, {
        signal: controller.signal,
        onProgress: (progress) => updateMessage(id, replyIndex, { videoJob: { ...job, progress } }),
      })
      updateMessage(id, replyIndex, { videoJob: { ...job, status: 'done', progress: 100, result } })
      if (Number.isInteger(reviewIndex)) updateMessage(id, reviewIndex, { stage: 'revised', text: '' })
      appendPublishPrecheck(id, { target: storyboard.workTitle, videoIndex: replyIndex })
    } catch (error) {
      updateMessage(id, replyIndex, { videoJob: {
        ...job, status: 'failed', error: controller.signal.aborted ? '生成已停止，可以重新生成。' : error?.message || '视频暂未生成，请重试。',
      } })
    } finally {
      window.clearTimeout(timeout)
      videoJobs.current.delete(id)
      if (!controller.signal.aborted || !unmounted.current) {
        setPending((previous) => { const next = { ...previous }; delete next[id]; return next })
      }
    }
  }

  const applyVideoSuggestions = (index) => {
    const review = task.messages[index]
    const video = task.messages[review?.videoIndex]
    if (busy || review?.stage !== 'reviewed' || !review.precheck?.automaticChanges?.length || video?.videoJob?.status !== 'done') return
    const job = video.videoJob
    generateStoryboardVideo({ title: job.storyboardTitle, workTitle: video.target, shots: job.shots }, job.shots, { refined: true, reviewIndex: index })
  }

  // 首页和对话内共用选题卡。每次比较的选择随消息保存，切换任务不会串用预算。
  const board = task.topicBoard || {}
  const updateBoard = (fields, index) => updateCurrent((item) => {
    const source = index === undefined ? item.topicBoard : boardOf(item.messages[index])
    const topicBoard = { ...source, ...fields }
    return {
      ...item, topicBoard,
      messages: index === undefined ? item.messages : item.messages.map((m, i) => i === index ? { ...m, board: topicBoard } : m),
    }
  })
  const showTopics = (text, topicBoard) => {
    if (busy) return
    appendTurn(text, { card: 'topic-rank', board: topicBoard, text: '' }, { topicBoard })
  }
  const developTopic = (choice = {}, mode) => {
    const { author, topic, budget } = selectionFor(choice)
    if (!topic || busy) return
    const chosen = { authorId: author.id, budget, topicId: topic.id }
    return send(topicActionText(chosen, mode), undefined, { plan: { choice: chosen, mode } })
  }

  const send = async (rawText, skill, extra = {}) => {
    const attached = extra.attachments || []
    const text = (rawText || '').trim() || (attached.length ? `请扫描我上传的 ${attached.length} 个材料，并指出关键信息、风险点和下一步处理建议。` : '')
    if (!text || busy) return
    if (extra.topic) return runTopicTurn(text, { topic: extra.topic, attached })
    if (!attached.length && /^(查热点|全网热点创作|选题热搜榜)$/.test(text)) return welcomeAction('topic')
    const last = task.messages.at(-1)
    const selectedBoard = last?.card === 'topic-rank' && boardOf(last).topicMode === 'personal'
    const discussing = selectedBoard || last?.topicDiscussion
    const discussionChoice = selectedBoard ? boardOf(last).topicChoice : task.messages.at(-2)?.plan?.choice
    const visibleChoice = discussionChoice || board.topicChoice
    const afterReport = last?.card === 'data' || last?.stage === 'report' || last?.dataDiscussion
    // 主页面有自己的榜单和数据。指向左侧页面的问题不能被工作台的默认选题卡或查数流程截走。
    const page = platform?.page
    const pageQuery = !extra.plan && !skill && platform?.asksAboutPage?.(page, text)
    const intent = !pageQuery && !extra.plan && !attached.length && !skill && dataIntent(text, afterReport)
    let plan = extra.plan
    if (!pageQuery && !plan && !attached.length && !skill && !extra.retry) {
      const requestedChoice = readTopicRequest(text, visibleChoice, discussing)
      if (requestedChoice) return showTopics(text, { topicMode: 'personal', topicChoice: requestedChoice })
      const topicContext = discussing || (!last && !task.target && board.topicMode !== 'hot')
      const workQuery = intent === 'report' || (intent === 'interpret' && task.target)
      if (topicContext && !workQuery) {
        plan = topicFollowUp(text, visibleChoice, discussing)
      }
    }
    const localFlow = !attached.length && Boolean(skill || extra.local)
    const choices = albumChoices()
    const named = choices.find((title) => text.includes(`《${title}》`)) || choices.find((title) => text.includes(title))
    const explicitTitle = intent && text.match(/《([^》]+)》/)?.[1]
    const target = plan ? '' : explicitTitle || named || task.target
    const contextAlbum = getAlbum(target)
    const mention = text.match(/第\s*(\d+|[一二三四五六七八九十])\s*集/)?.[1]
    const requested = mention && ('一二三四五六七八九十'.includes(mention) ? String('一二三四五六七八九十'.indexOf(mention) + 1) : String(Number(mention)))
    const wholeAlbum = skill?.scope === 'album' || (intent && /整部|全剧|整个专辑/.test(text) && !requested)
    const episode = wholeAlbum ? '' : requested || (target === task.target ? task.episode : '')
    if (intent === 'report' && !extra.retry) return showWorkData(text, target, episode)
    const evidence = intent && target ? reportFor(target, episode) : null
    if (intent && target && !evidence && !extra.retry) return showWorkData(text, target, episode)
    const selected = contextAlbum?.videos?.find((item) => String(item.episode) === episode)
    const scope = selected ? 'video' : wholeAlbum || target !== task.target ? 'album' : task.scope
    const context = { target, episode: selected || evidence ? episode : '', scope: evidence?.scope || scope }
    const rewrite = /集尾|结尾/.test(text) ? 'ending' : /开场|开头|开篇/.test(text) ? 'opening' : null
    const rewriteAsked = rewrite && /改写|重写|优化|提前|调整|润色|改成/.test(text)
    if (!plan && !attached.length && !localFlow && /(?:新建|创建|建一个|新开|开一部|起一部).{0,20}(?:专辑|作品|剧(?!本|情)|番)|做一部.{0,12}专辑/.test(text)) {
      const wanted = text.match(/[「《"'“]([^」》"'”]{2,32})[」》"'”]/)?.[1]?.trim() || ''
      const category = ['都市', '甜宠', '悬疑', '年代', '玄幻', '科幻', '乡村', '古装', '末世', '奇幻'].find((item) => text.includes(item)) || ''
      const episodes = Number(text.match(/(\d+)\s*集/)?.[1] || 0)
      return appendTurn(text, {
        card: 'create-album', text: '把专辑信息填在下面，我直接在对话里建好，不用跳到发布页。',
        albumDraft: { title: wanted, subTitle: '', category, episodes: episodes || '', schedule: '待定', intro: '', coverLandscape: '', coverPortrait: '' },
        created: null,
      }, context)
    }
    if (localFlow && rewriteAsked && !selected && contextAlbum) {
      return appendTurn(text, { text: '请先在「创作对象」中选择要改写的分集，或直接告诉我集数。' }, context)
    }
    const useSample = target === ANALYSIS.title && selected?.episode === 3 && (
      (rewrite === 'opening' && (/^(改写开场|重写开场)[。！! ]*$/.test(text) || /婚书.*提前.*开场/.test(text))) ||
      (rewrite === 'ending' && /^优化集尾[。！! ]*$/.test(text))
    )
    if (localFlow && rewriteAsked && useSample) {
      const sample = REWRITE[rewrite]
      return appendTurn(text, {
        ...sample, card: 'rewrite', target, episode: context.episode, demo: true,
        text: `这是${episodeLabel(selected)}的${sample.title}示例。可以对照原场景直接修改，再保存为创作草稿。`,
      }, context)
    }
    if (localFlow && contextAlbum && !selected && /分集拆解|下一集简报/.test(text)) {
      const wantsBrief = text.includes('下一集简报')
      const summary = target === ANALYSIS.title ? BASE_VERSIONS[0] : null
      if (!wantsBrief || summary) {
        const lines = wantsBrief
          ? [summary.nextBrief.inheritHook, ...summary.nextBrief.mustActions]
          : (contextAlbum.videos || []).map((item) => {
            const ep = summary?.episodes.find((episode) => episode.ep === item.episode)
            return ep ? `${episodeLabel(item)}：${ep.goal}；集尾：${ep.cliffhanger}` : `${episodeLabel(item)} · ${durationOf(contextAlbum, item) || '时长未录入'}`
          })
        return appendTurn(text, {
          card: wantsBrief ? 'brief' : 'breakdown', target, title: wantsBrief ? summary.nextBrief.workingTitle : '分集拆解',
          text: summary ? '以下基于现有创作资料。' : '该专辑未录入分场剧本，先列出已有分集，补充剧本后才能做剧情拆解。',
          lines: lines.length ? lines : ['暂未录入分集。'],
        }, context)
      }
    }
    if (localFlow && target === REVIEW.title && /审核|复审|过审|驳回/.test(text)) {
      const existing = task.messages.findLastIndex((message) => message.card === 'review' && !message.submitted)
      if (existing === -1) return runExample('review', text)
      setInput('')
      const review = task.messages[existing]
      setPane(review.file && review.draft.trim() ? { type: 'review', index: existing } : null)
      return updateCurrent((item) => ({ ...item, messages: [...item.messages, { role: 'user', text }, {
        role: 'assistant', text: review.file && review.draft.trim()
          ? '已打开上次的复审预览。请核对后再确认，这里不会自动提交。'
          : '这项复审还没完成。请先在上方卡片补齐简介和封面，之后就能预览。',
      }] }))
    }
    if (localFlow && !rewriteAsked && contextAlbum && /分析数据|播放|完播|流失|留存|点赞|评论|为什么掉/.test(text)) {
      if (requested && !selected) return appendTurn(text, { text: `《${target}》未录入第 ${requested} 集，可以在创作对象栏查看已有分集。` })
      if (target === ANALYSIS.title && selected && /完播|流失|留存|为什么掉/.test(text)) {
        setInput('')
        setPane(null)
        return updateCurrent((item) => startFlow({ ...item, episode: context.episode }, 'analysis', text))
      }
      return appendTurn(text, {
        card: 'data', ...context,
        title: `数据分析 · ${selected ? episodeLabel(selected) : target}`,
        text: '以下是当前对象已录入的数据。',
      }, context)
    }
    const id = task.id
    const retrying = extra.retry === true
    const replyIndex = retrying ? task.messages.length - 1 : task.messages.length + 1
    const episodeSample = target === ANALYSIS.title && selected ? SAMPLE_EPISODES.find((item) => item.ep === selected.episode) : null
    setPending((previous) => ({ ...previous, [id]: true }))
    if (!retrying) {
      clearComposer()
      setAttachments([])
      setAttachmentError('')
    }
    setPane(null)
    const topic = plan && selectionFor(plan.choice).topic
    const reference = !plan && page && (pageQuery || (page.kind === 'ranking' && !intent && !attached.length && !skill)) ? page : null
    const sourceKey = reference ? JSON.stringify([reference.label, target, episode]) : ''
    let prompt = plan ? buildTopicPrompt(text, plan) : buildWorkPrompt(text, evidence)
    if (reference) {
      const choice = readTopicRequest(text, visibleChoice) || visibleChoice
      const { author, budget } = selectionFor(choice)
      prompt = platform.pagePrompt(prompt, reference, {
        author, budget, work:target, personal:pageQuery && /我|适合|价值|值得|借鉴|推荐|选题|做什么|拍什么|怎么选|对比|匹配|创作方向/.test(text),
      })
    }
    updateTask(id, (item) => ({ ...item, ...context, sourceKey,
      ...(plan ? { topicBoard: { topicMode: 'personal', topicChoice: plan.choice } } : {}),
      title: item.title || (topic ? '选题 · ' + topic.title : text), messages: [
        ...(retrying ? item.messages.slice(0, -1) : [...item.messages,
          { role: 'user', text, plan, attachments: attached.map((item) => ({ id: item.id, name: item.name })) }]),
        { role: 'assistant', text: '', topicDiscussion: Boolean(plan), dataDiscussion: Boolean(evidence) },
      ],
    }))
    let answer = ''
    let failed = false
    let receivedAction = false
    try {
      // 与全局浮层走同一条 AgentProvider → /agent/converse 事件流
      await agent.send(prompt, {
        ...(plan || platform ? { topicRank: null } : {}),
        ...(attached.length ? { attachments: buildAttachmentContext(attached) } : {}),
        albumTitle: target, scope: context.scope, episode: context.episode,
        ...workContext(contextAlbum, selected),
        ...(platform?.pageLabel && !plan ? { currentStep: platform.pageLabel } : {}),
        episodeOutline: episodeSample && { goal: episodeSample.goal, hook: episodeSample.hook, cliffhanger: episodeSample.cliffhanger, scenes: episodeSample.scenes },
        creativeAction: rewriteAsked && selected ? rewrite : undefined,
      }, {
        displayText: text,
        sessionId: (task.sourceKey || '') === sourceKey ? task.serverSessionId ?? null : null,
        attachments: attached.map(({ contentText, ...item }) => item),
        onEvent: (name, data) => {
          if (name === 'meta' && data?.session_id) {
            updateTask(id, (item) => ({ ...item, serverSessionId: data.session_id }))
            updateMessage(id, replyIndex, { agentProfile: data.profile || assistantProfile })
          }
          if (name === 'text_delta') {
            answer += data?.content || ''
            updateMessage(id, replyIndex, { text: answer })
          }
          if (['fill_form', 'clarification', 'navigate_hint'].includes(name)) receivedAction = true
          if (name === 'fill_form') updateMessage(id, replyIndex, { card: 'fill', fill: data })
          if (name === 'clarification') updateMessage(id, replyIndex, { card: 'clarify', clarify: data })
          if (name === 'navigate_hint' && data?.target) updateMessage(id, replyIndex, { navTarget: data.target })
          if (name === 'error') {
            failed = true
            updateMessage(id, replyIndex, { agentError: data?.message || '对话中断，请稍后重试。', streaming: false })
          }
          if (name === 'text_done' || name === 'done') updateMessage(id, replyIndex, { streaming: false })
        },
      })
      if (failed || receivedAction) return
      if (!answer.trim()) updateMessage(id, replyIndex, { agentError: '这次没有收到回复，请重试。' })
      else if (plan?.mode === 'script' && topic && /(?:场景|镜头|分镜)\s*[一1]/.test(answer)) {
        updateMessage(id, replyIndex, createScriptReply(answer.trim(), topic.title))
      } else if (rewriteAsked && selected) updateMessage(id, replyIndex, {
        card: 'rewrite', target, episode: context.episode, title: REWRITE[rewrite].title,
        text: `这是${episodeLabel(selected)}的改写回复，可编辑并保存为草稿。`, draft: answer.trim(),
      })
    } catch {
      updateMessage(id, replyIndex, { agentError: '对话中断，请稍后重试。', streaming: false })
    } finally {
      setPending((previous) => { const next = { ...previous }; delete next[id]; return next })
    }
  }

  const toggleMarket = () => {
    setPane(null)
    setAssetsOpen(false)
    setSkillQuery('')
    setMarketOpen((open) => !open)
  }
  const openSkillForAsset = (name) => {
    setPane(null)
    setAssetsOpen(false)
    setSkillQuery(name)
    setMarketOpen(true)
  }
  const useSkill = (skill) => {
    if (agent.sending) return
    setMarketOpen(false)
    if (skill.action === 'personal') return welcomeAction('personal')
    if (skill.action === 'review' || skill.action === 'analysis') {
      runExample(skill.action)
      return
    }
    if ((skill.scope && !album) || (skill.scope === 'video' && !video) || (skill.scope === 'object' && videoMode && !video)) {
      appendTurn(`使用「${skill.title}」`, {
        text: skill.scope === 'video' || videoMode
          ? '请先在「创作对象」中选择专辑和一个视频，再使用这项技能。'
          : '请先在「创作对象」中选择一部专辑，再使用这项技能。',
      })
      return
    }
    if (skill.action === 'metrics') analyzeObject()
    else send(skill.command || skill.prompt, skill)
  }

  const welcomeAction = (action) => {
    if (busy) return
    if (action === 'data') return startDataAnalysis()
    if (action === 'personal') return showTopics('结合我的过往作品和火龙大盘，推荐适合我的选题。', { ...board, topicMode: 'personal' })
    if (action === 'topic') return showTopics('看看现在的选题热搜榜', { ...board, topicMode: 'hot' })
    send(ENTRY_PROMPTS[action])
  }
  const startFromTopic = (item) => {
    if (busy) return
    setTopicDraft({ id: item.id, title: item.title })
    setInput(topicPrompt(item))
    setObjectPickerOpen(false)
    requestAnimationFrame(() => {
      composer.current?.focus()
      const length = composer.current?.value.length ?? 0
      composer.current?.setSelectionRange(length, length)
    })
  }
  const editInput = (value) => {
    setInput(value)
    if (topicDraft && !value.includes(topicDraft.title)) setTopicDraft(null)
  }
  const submitComposer = (event) => {
    event.preventDefault()
    if (busy) return
    send(input, undefined, { attachments, topic: topicDraft })
  }
  const pickFiles = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    const room = 5 - attachments.length
    if (room <= 0) { setAttachmentError('最多同时上传 5 个材料'); return }
    const picked = files.slice(0, room)
    if (files.length > room) setAttachmentError('已保留前几个材料，最多同时上传 5 个')
    else setAttachmentError('')
    const parsed = await Promise.all(picked.map(readAttachmentFile))
    setAttachments((previous) => [...previous, ...parsed].slice(0, 5))
  }

  const objectLabel = album ? `${album.title} · ${video ? episodeLabel(video) : videoMode ? '未选择视频' : '整部专辑'}` : task.target || '全部作品'
  const hasConversation = task.messages.length > 0
  const isStart = !hasConversation && !marketOpen && !assetsOpen
  useEffect(() => {
    onConversationChange?.(hasConversation)
    return () => onConversationChange?.(false)
  }, [hasConversation, onConversationChange])
  useEffect(() => { setObjectPickerOpen(false) }, [activeId, isStart, marketOpen, assetsOpen])

  // 从首页 Hero 输入框进来时，直接把用户原话作为第一条提问发出去（只发一次）
  const promptSent = useRef('')
  useEffect(() => {
    if (!entryPrompt || promptSent.current === entryPrompt) return
    promptSent.current = entryPrompt
    send(entryPrompt)
    onPromptConsumed?.()
  }, [entryPrompt])
  const placeholder = platform?.page?.kind === 'ranking' ? '这个榜单里，哪些方向适合我？'
    : platform?.page ? '结合' + platform.page.label + '，帮我分析一下…' : undefined
  const pickerTrigger = <ObjectTrigger label={task.target && objectLabel} placeholder={isStart ? '全部作品' : '选择作品'}
    open={objectPickerOpen} busy={busy} onPick={() => setObjectPickerOpen((open) => !open)} onClear={() => selectAlbum('')} />
  const objectTrigger = platform?.pageControl
    ? <div className="aw-reference-row">{pickerTrigger}{platform.pageControl}</div>
    : pickerTrigger
  const objectPicker = objectPickerOpen ? <ObjectPicker albums={albumChoices()} album={album} episodes={episodes} video={video} videoMode={videoMode}
    onAlbum={selectAlbum} onMode={selectScope} onVideo={selectVideo} onClose={() => setObjectPickerOpen(false)} busy={busy} durationOf={durationOf}
    onAnalyze={() => { setObjectPickerOpen(false); analyzeObject() }}
    onPreview={() => { setObjectPickerOpen(false); setPane({ type: 'video', video, albumTitle: album.title }) }} /> : null
  // 嵌入平台时只在用户切换来源后接收一次引用。重复渲染不能重新选中已清除的作品。
  const request = platform?.request
  const applied = useRef(null)
  useEffect(() => {
    if (!request || applied.current === request || busy) return
    applied.current = request
    if (request.resumeId) {
      if (tasks.some(item => item.id === request.resumeId)) switchTask(request.resumeId)
      return
    }
    const target = request.title && findAlbum(request.title) ? request.title : ''
    if (!target && !request.prompt) return
    if (!request.explicit && (input || attachments.length || task.messages.length || task.target)) return
    if (task.messages.length && (target !== task.target || request.prompt)) {
      const fresh = makeTask({ target, scope: 'album' })
      setTasks(previous => [fresh, ...previous.filter(item => item.messages.length)])
      setActiveId(fresh.id)
    } else if (target !== task.target) selectAlbum(target)
    setPane(null)
    setObjectPickerOpen(false)
    setAssetsOpen(false)
    setMarketOpen(false)
    if (request.prompt && !input) setInput(request.prompt)
  }, [request, busy])
  useEffect(() => { platform?.onTask?.(task.id, busy) }, [task.id, busy, platform?.onTask])

  const openMarket = () => {
    setPane(null)
    setAssetsOpen(false)
    setSkillQuery('')
    setMarketOpen(true)
  }

  return (
    <div className={`aw-workspace${pane ? ' has-pane' : ''}${marketOpen ? ' is-market' : ''}${assetsOpen ? ' is-assets' : ''}${isStart ? ' is-start' : ''}`}>
      {(!isStart || platform) && <aside className="aw-rail" aria-label="任务历史">
        <div className="aw-brand"><span className="aw-mark"><Mark /></span><strong>创作 Agent</strong></div>
        <button type="button" className="aw-new" onClick={newTask}><span aria-hidden="true">＋</span> 新任务</button>
        <div className="aw-rail-label">最近任务</div>
        <div className="aw-task-list">
          {!tasks.some(item => item.messages.length) && <span className="aw-empty-tasks">还没有任务</span>}
          {tasks.filter((item) => item.messages.length).map((item) => (
            <div className={`aw-task${item.id === task.id ? ' is-active' : ''}`} key={item.id}>
              <button type="button" className="aw-task-main" aria-pressed={item.id === task.id} onClick={() => switchTask(item.id)}><strong>{item.title || '未命名任务'}</strong></button>
              <button type="button" className="aw-task-del" aria-label={`删除任务 ${item.title || '未命名任务'}`} onClick={() => removeTask(item.id)}>×</button>
            </div>
          ))}
        </div>
        <div className="aw-rail-foot">
          <button type="button" className="aw-market" aria-pressed={marketOpen} onClick={toggleMarket}>Skill 市场</button>
          <button type="button" className="aw-market" aria-pressed={assetsOpen} onClick={openAssets}>资产与产物</button>
          {platform?.actions}
        </div>
      </aside>}

      {marketOpen ? <SkillMarket key={skillQuery} initialQuery={skillQuery} context={objectLabel} busy={busy} onBack={() => setMarketOpen(false)} onUse={useSkill} />
        : assetsOpen ? <AssetsPanel assets={collectAssets(tasks)} context={objectLabel} onBack={() => setAssetsOpen(false)} onOpen={(asset) => focusMessage(asset.index, asset.taskId)} />
          : <>
      <section className="aw-main" aria-label="创作对话">
        <div className="aw-thread" ref={thread} aria-label="对话记录">
          {!task.messages.length ? (
            <StartPanel placeholder={placeholder} board={board} onBoardChange={updateBoard} onDevelop={developTopic} objectTrigger={objectTrigger} objectPicker={objectPicker} input={input} composer={composer} topicDraft={topicDraft}
              onInput={editInput} onSubmit={submitComposer} onAction={welcomeAction} onTopic={startFromTopic} onSend={send}
              onOpenSkill={openSkillForAsset} onOpenMarket={openMarket} busy={busy} />
          ) : (
            <div className="aw-message-stack">
              {task.messages.map((message, index) => (
                <div className={`aw-message ${message.role}`} key={`${task.id}:${index}`} data-message-index={index}>
                  {message.role === 'assistant' && <span className="aw-message-mark"><Mark /></span>}
                  <div className="aw-message-body">
                    {message.agentError ? (
                      <div className="aw-message-text" role="alert">
                        {message.text && !message.text.startsWith('这次没有收到回复') && <div>{renderMarkdown(message.text)}</div>}
                        {/SSE 请求失败|Failed to fetch|NetworkError/i.test(message.agentError)
                          ? '刚才没能连上创作助手。' : message.agentError}
                        {index === task.messages.length - 1 && task.messages[index - 1]?.role === 'user' &&
                          (task.messages[index - 1].attachments?.length
                            ? <span> 请检查材料后重新发送。</span>
                            : <button type="button" className="aw-retry-chat" disabled={busy}
                                onClick={() => send(task.messages[index - 1].text, undefined, { retry: true, plan: task.messages[index - 1].plan })}>重试</button>)}
                      </div>
                    ) : !['topic-match', 'workrally-video', 'publish-precheck', 'data-guide'].includes(message.card) &&
                      (message.text || (!message.card && !message.navTarget)) && <div className="aw-message-text agent-md">{message.text ? renderMarkdown(message.text) : (busy ? '正在生成回复…' : '上次回复未完成，可以继续提问。')}</div>}
                    {message.plan && <TopicNote plan={message.plan} />}
                    {message.topicDiscussion && message.text && !message.agentError && task.messages[index - 1]?.plan?.mode === 'reason' &&
                      <div className="pt-next">
                        <button type="button" disabled={busy} onClick={() => developTopic(task.messages[index - 1].plan.choice, 'script')}>按这个方案写首集 →</button>
                        <button type="button" disabled={busy} onClick={() => showTopics('再比较一下其他方向。', { topicMode: 'personal', topicChoice: task.messages[index - 1].plan.choice })}>对比其他选题</button>
                      </div>}
                    {message.attachments?.length > 0 && <div className="aw-message-attachments">{message.attachments.map((item) => <span key={item.id || item.name}>📎 {item.name}</span>)}</div>}
                    {['fill', 'clarify'].includes(message.card) || message.navTarget
                      ? <AgentCapabilityCard message={message} applyDraft={agent.applyDraftFields} onClarify={(text) => send(text)} onNavigate={(target) => agent.navigateApp(target)} />
                      : null}
                    {message.card === 'topic-rank' && <EntryTopicBoard
                      board={boardOf(message)}
                      update={(fields) => updateBoard(fields, index)} onTopic={startFromTopic} onDevelop={developTopic} busy={busy} />}
                    {message.card === 'topic-match' && <TopicCandidatesCard match={message.topicMatch} topic={message.topic} selected={message.selectedTopicWork} busy={busy}
                      onPick={(candidate) => runTopicTurn(selectionText(candidate.title, message.topic), { topic: message.topic, screeningMessage: message, screeningIndex: index, candidate })}
                      onRetry={() => runTopicTurn(message.originalRequest, { topic: message.topic })} />}
                    {message.card === 'topic-asset' && <TopicAssetCard status={message.agreementSigned ? 'approved' : undefined}
                      role={getDemoAdaptation(message.recommendation.workTitle)?.role} busy={busy}
                      onAuthorize={() => {
                        authorizationOrigin.current = index
                        setAgreement({ ...message.recommendation, taskId: task.id, index })
                      }}
                      onGenerate={() => writeTopicAssetDraft(message, true)} onSkip={() => writeTopicAssetDraft(message, false)} />}
                    {message.card === 'topic-script' && <StoryboardCard storyboard={message.storyboard} busy={busy}
                      onGenerate={(shots) => generateStoryboardVideo(message.storyboard, shots)} />}
                    {message.card === 'workrally-video' && <WorkrallyVideoCard key={message.videoJob.result?.id || message.videoJob.status} job={message.videoJob} busy={busy}
                      onCancel={() => videoJobs.current.get(task.id)?.abort()}
                      onRetry={() => generateStoryboardVideo({ title: message.videoJob.storyboardTitle, workTitle: message.target, shots: message.videoJob.shots }, message.videoJob.shots,
                        { refined: message.videoJob.refined, reviewIndex: message.videoJob.reviewIndex })} />}
                    {message.card === 'publish-precheck' && <PublishReviewCard stage={message.stage} precheck={message.precheck}
                      materials={message.materials} error={message.error} busy={busy}
                      onReview={() => reviewFilm(index)} onApply={() => applyVideoSuggestions(index)} onPublish={() => publishFilm(index)} />}
                    {message.card === 'create-album' && <CreateAlbumCard message={message} update={(fields) => updateMessage(task.id, index, fields)} onCreate={createAlbum} onOpenAssets={openAssets} />}
                    {message.card === 'review' && <ReviewCard message={message} update={(fields) => updateMessage(task.id, index, fields)} onFile={(file) => attach(index, file)} preview={() => setPane({ type: 'review', index })} />}
                    {message.card === 'analysis' && <AnalysisCard episode={message.episode} inspect={(video) => setPane({ type: 'video', video, albumTitle: ANALYSIS.title, retention: true })} />}
                    {message.card === 'data' && <ObjectDataCard album={getAlbum(message.target)} video={getAlbum(message.target)?.videos?.find((item) => String(item.episode) === message.episode)} />}
                    {message.card === 'data-guide' && <DataAnalysisCard stage={message.stage} currentTitle={task.target}
                      publishedVideos={publishedVideos}
                      title={message.title || message.selected} report={message.report} busy={busy} onChooseWork={(item) => chooseDataWork(index, item)}
                      onChooseScope={(scope) => chooseDataScope(index, message.title, scope)}
                      onChooseEpisode={(episode) => chooseDataEpisode(index, message.title, episode)} />}
                    {['rewrite', 'breakdown', 'brief'].includes(message.card) && <CreativeResultCard message={message} update={(fields) => updateMessage(task.id, index, fields)} save={() => updateMessage(task.id, index, { saved: true })} />}
                    {message.card === 'assets' && <article className="aw-card"><h3>资产与产物</h3>
                      {task.messages.some((item) => item.card === 'rewrite' && item.saved) ? task.messages.map((item, assetIndex) => item.card === 'rewrite' && item.saved && (
                        <button type="button" className="aw-asset-row" key={assetIndex} onClick={() => focusMessage(assetIndex)}>{item.target} · 第 {item.episode} 集 · {item.title} →</button>
                      )) : <p className="aw-card-note">还没有保存的草稿。确认改写后即可在这里找回。</p>}
                    </article>}
                    {message.card === 'receipt' && <span className="aw-badge">提交回执</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {task.messages.length > 0 && <div className="aw-composer-wrap">
          <div className="aw-compose-inner">
            <div className="aw-quick" aria-label="快捷创作">
              <button type="button" disabled={busy} onClick={() => welcomeAction('personal')}>个性化选题</button>
              <button type="button" disabled={busy} onClick={startDataAnalysis}>{DATA_ANALYSIS_PROMPT}</button>
              {APP_DEFAULT_SCENE.quickQuestions.map((label) => <button key={label} type="button" disabled={busy} onClick={() => send(label)}>{label}</button>)}
              {video ? ['改写开场', '优化集尾'].map((label) => <button key={label} type="button" disabled={busy} onClick={() => send(label)}>{label}</button>)
                : album && !videoMode ? ['分集拆解', '下一集简报'].map((label) => <button key={label} type="button" disabled={busy} onClick={() => send(label)}>{label}</button>)
                  : !album ? SUGGESTIONS.map((item) => <button key={item.id} type="button" disabled={busy} onClick={() => runExample(item.id)}>{item.label}</button>) : null}
            </div>
            <form className="aw-composer" onSubmit={submitComposer}>
              {topicDraft ? <div className="aw-topic-draft"><span>热点共创</span><strong>{topicDraft.title}</strong><small>从我的作品中找候选</small></div>
                : objectTrigger}
              {attachments.length > 0 && <div className="aw-attachments">{attachments.map((item) => (
                <span className="aw-attachment-chip" key={item.id} title={item.name}>{item.previewUrl && <img src={item.previewUrl} alt="" />}{item.name}<em>{formatFileSize(item.size)}</em><button type="button" aria-label={`移除 ${item.name}`} onClick={() => setAttachments((previous) => previous.filter((a) => a.id !== item.id))}>×</button></span>
              ))}</div>}
              {attachmentError && <p className="aw-card-note" role="alert">{attachmentError}</p>}
              <div className="aw-input-row">
                <input ref={attachInput} className="aw-file-input" type="file" multiple accept="image/*,.txt,.md,.csv,.tsv,.json,.jsonl,.yaml,.yml,.xml,.html,.log,.pdf,.doc,.docx,.xls,.xlsx" onChange={pickFiles} aria-label="上传材料给助手" />
                <button type="button" className="aw-attach-btn" disabled={busy || attachments.length >= 5} title="上传图片或文件给助手扫描" onClick={() => attachInput.current?.click()} aria-label="上传材料">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M20 12 11 21a6 6 0 0 1-8-9L13 2a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3l9-9"/></svg>
                </button>
                <textarea ref={composer} aria-label="输入创作任务" rows={topicDraft ? 4 : 2} value={input} placeholder={placeholder || agent.activeScene?.placeholder || '输入你想完成的创作任务…'} onChange={(event) => editInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); event.currentTarget.form.requestSubmit() } }} />
                <button className="aw-send" type="submit" aria-label="发送" disabled={busy || (!input.trim() && !attachments.length)}>↑</button>
              </div>
            </form>
            {objectPicker}
          </div>
        </div>}
      </section>

      {pane && <aside className="aw-inspector" aria-label="任务侧栏">
        <div className="aw-inspector-head"><h2>{pane.type === 'review' ? '复审预览' : '分集查看'}</h2><button type="button" aria-label="关闭任务侧栏" onClick={() => setPane(null)}>×</button></div>
        {paneReview && <div className="aw-inspector-body"><h3>{REVIEW.title}</h3>{currentImage && <img className="aw-preview-image" src={currentImage} alt="待复审封面预览" />}<p>封面：{paneReview.file}</p>{!currentImage && <p>暂无封面预览</p>}<p className="aw-preview-copy">{paneReview.draft}</p><button type="button" className="aw-action" disabled={!paneReview.draft.trim() || !paneReview.file} onClick={submitReview}>确认模拟提交复审</button></div>}
        {pane.type === 'video' && <div className="aw-inspector-body">
          <span className="aw-eyebrow">{pane.albumTitle}</span>
          <h3>{episodeLabel(pane.video)}</h3>
          {pane.video.src ? <video className="aw-preview-image" src={pane.video.src} poster={pane.video.cover} controls preload="metadata" /> : <>
            {(pane.video.cover || getAlbum(pane.albumTitle)?.cover) && <img className="aw-preview-image" src={pane.video.cover || getAlbum(pane.albumTitle).cover} alt="分集缩略图" />}
            <p>暂无可播放的视频源，当前展示分集缩略图。</p>
          </>}
          <p>时长：{durationOf(getAlbum(pane.albumTitle), pane.video) || '未录入'}</p>
          {pane.retention && pane.video.episode === 3 && <div className="aw-time-note"><span>00:14 · 流失点</span><p>优先核对本集开场是否接住上一集的悬念。</p></div>}
        </div>}
      </aside>}
      </>}
      {agreement && <TopicAuthorizationDialog request={agreement} onCancel={() => setAgreement(null)}
        onSign={({ taskId, index }) => {
          updateMessage(taskId, index, { agreementSigned: true })
          setAgreement(null)
        }} />}
    </div>
  )
}
