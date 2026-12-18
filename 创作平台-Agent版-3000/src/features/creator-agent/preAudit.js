/**
 * 「AI预审」能力的确定性逻辑：发布专辑 / 视频前按维度预检。
 * Agent 工作台与全局侧边栏共用同一套报告结构，不依赖后端。
 * 边界：预审只给建议与整改动作，平台审核以实际提交结果为准，AI 不代提交。
 */

export const AI_PREAUDIT_SKILL = {
  id: 'ai-preaudit',
  category: 'diagnosis',
  title: 'AI预审',
  desc: '发布前预审专辑资料或视频：按维度给出风险清单、整改建议与复查',
  action: 'ai-preaudit',
  prompt: '帮我预审一下',
}

export const PREAUDIT_GREETING = '你要预审专辑资料还是某个视频？'
export const PREAUDIT_PROMPT = '帮我预审一下'
export const PREAUDIT_SCOPE = 'AI预审基于当前资料与平台规则提供建议，平台审核以实际提交结果为准；AI 不会代为提交。'

const INTENT = /(?:帮我|请|我想|我要|想要|想|要)?\s*(?:做一次|做|来一次|进行一次)?\s*(?:AI\s*)?预审|这个视频能过审吗|提交前帮我查一遍|发布前.{0,6}(?:检查|查一遍|预审)|能不能过审/

export function isPreAuditIntent(text) {
  return INTENT.test(String(text || ''))
}

export const LEVELS = {
  block: { key: 'block', label: '🔴 阻断', tone: 'danger' },
  warn: { key: 'warn', label: '🟡 建议', tone: 'warning' },
  tip: { key: 'tip', label: '🟢 提示', tone: 'safe' },
}

const ALBUM_RULES = [
  { key: 'title', dimension: '必填与资质材料', label: '专辑标题', rule: '专辑标题为必填，需与作品内容一致', fix: '补充 15 字内的剧名，避免与站内已有专辑重复', missing: true },
  { key: 'subTitle', dimension: '内容厚度', label: '副标题', rule: '副标题需补充一句话设定或卖点', fix: '用一句话写清人物处境或核心反差', missing: true },
  { key: 'intro', dimension: '内容厚度', label: '内容简介', rule: '简介需交代人物、处境与核心冲突，控制在 120 字内', fix: '补齐人物动机与冲突，删掉空泛形容', applyKey: 'intro', missing: true },
  { key: 'subjectType', dimension: '制作质量', label: '题材类型', rule: '题材类型是发布必填项', fix: '在第一步选择最匹配的题材分类', missing: true },
  { key: 'coverLandscape', dimension: '视觉风格', label: '横版封面', rule: '封面需清晰无水印，与素材图对应', fix: '上传 1920×1080 横版封面并核对素材图', missing: true },
  { key: 'coverPortrait', dimension: '视觉风格', label: '竖版封面', rule: '封面需清晰无水印，与素材图对应', fix: '上传 770×1080 竖版封面并核对素材图', missing: true },
  { key: 'episodesCount', dimension: '制作质量', label: '专辑集数', rule: '集数决定后续分集与排播校验', fix: '填写预计集数', missing: true },
  { key: 'episodeDuration', dimension: '制作质量', label: '单集时长', rule: '单集时长需与上传视频规格一致', fix: '填写单集分钟数', missing: true },
  { key: 'roles', dimension: '内容厚度', label: '主要角色', rule: '角色信息用于推荐价值判断', fix: '补齐主要角色名称与角色图', missing: true },
  { key: 'cost', dimension: '必填与资质材料', label: '投资成本', rule: '资质文件信息需填写投资成本', fix: '在第二步填写投资成本', missing: true },
  { key: 'recordNumber', dimension: '必填与资质材料', label: '上线备案号', rule: '上线备案号为送审必备材料', fix: '在第二步填写备案号并上传对应文件', missing: true },
  { key: 'coopNature', dimension: '商业推广', label: '合作性质', rule: '合作性质影响分发与付费配置', fix: '在第三步选择独家 / 非独家', missing: true },
]

const VIDEO_RULES = [
  { key: 'videoFile', dimension: '格式规格', label: '视频文件', rule: '需上传正式上线版视频以供审核备案', fix: '上传正式版视频并核对时长、分辨率与格式', missing: true, replace: true },
  { key: 'title', dimension: '叙事节奏', label: '视频标题', rule: '视频标题为必填，需与本集内容一致', fix: '补充本集标题，避免剧透或夸大表述', missing: true },
  { key: 'cover', dimension: '画风统一', label: '视频封面', rule: '封面需与专辑主视觉保持统一、清晰无水印', fix: '替换或重新选择推荐封面', missing: true, replace: true },
  { key: 'declares', dimension: '创作声明与分集一致性', label: '创作声明', rule: 'AI 生成、原创等内容需如实勾选创作声明', fix: '核对并勾选创作声明项', missing: true },
  { key: 'subtitle', dimension: '字幕与音效', label: '字幕与音效', rule: '字幕需完整、无错别字，音画需同步', fix: '检查字幕时间轴与音量，必要时重新导出', replace: true },
  { key: 'episodeOrder', dimension: '创作声明与分集一致性', label: '分集顺序', rule: '分集顺序与排播计划需一致', fix: '核对分集顺序后再提交', missing: true },
]

const EXAGGERATED = /(全网第一|绝对|必火|最强|唯一|百分之百|100%|史上最)/

/** 把不同来源的上下文归一化成同一份「资料快照」。 */
function snapshot(scope, context = {}, preset = null) {
  const album = { ...(context.albumForm || {}), ...(context.qualificationForm || {}), ...(context.publishForm || {}) }
  const video = { ...(context.videoSpec || {}) }
  if (preset?.kind === 'intake') {
    for (const field of preset.fields || []) album[field.key] = field.value
    Object.assign(album, preset.draft || {})
    if (preset.draft?.category) album.subjectType = preset.draft.category
  }
  if (preset?.kind === 'draft') {
    Object.assign(album, preset.draft || {})
    if (preset.draft?.episodes) album.episodesCount = preset.draft.episodes
    if (preset.draft?.category) album.subjectType = preset.draft.category
  }
  if (preset?.kind === 'precheck') {
    video.precheck = preset.precheck
    if (preset.precheck?.title) video.title = preset.precheck.title
  }
  if (context.fields) for (const field of context.fields) album[field.key] = field.value
  for (const key of ['title', 'cover', 'declares', 'videos', 'videoFile', 'duration', 'resolution', 'format', 'subtitle', 'isHighlight']) {
    if (context[key] != null) video[key] = context[key]
  }
  const rows = Array.isArray(video.videos) ? video.videos : []
  if (rows.length) {
    video.videoFile = rows.some((row) => row.file || row.videoUrl) || video.videoFile
    video.title = rows.some((row) => (row.title || '').trim()) || video.title
    video.cover = rows.some((row) => row.cover || row.coverFile) || video.cover
    video.declares = rows.some((row) => row.declares?.length || row.isOriginal) || video.declares
    video.episodeOrder = rows.length || video.episodeOrder
  }
  return { album, video, scope, reviewStatus: context.reviewStatus || preset?.reviewStatus || '', reviewMessage: context.message || '' }
}

function albumItems(snap) {
  const a = snap.album
  const items = []
  const filled = (key) => {
    const value = a[key]
    return Array.isArray(value) ? value.length > 0 : value != null && String(value).trim() !== ''
  }
  for (const rule of ALBUM_RULES) {
    if (!filled(rule.key)) {
      items.push({
        id: `album-${rule.key}`, level: rule.key === 'title' || rule.key === 'coverLandscape' || rule.key === 'coverPortrait' || rule.key === 'recordNumber' ? 'block' : 'warn',
        dimension: rule.dimension, rule: rule.rule, field: rule.label, fix: rule.fix,
        source: '发布页表单 / 已解析字段', missing: true, navigate: 'publish',
      })
    }
  }
  if (a.intro && EXAGGERATED.test(String(a.intro))) {
    items.push({
      id: 'album-exaggerated', level: 'block', dimension: '价值导向', rule: '简介不得使用绝对化、夸大或误导表述',
      field: '内容简介', fix: '删除绝对化用词，改为可核查的人物处境描述',
      source: '内容简介文本', navigate: 'publish',
      applyFields: [{ key: 'intro', label: '内容简介', value: String(a.intro).replace(EXAGGERATED, '').slice(0, 120) }],
    })
  }
  if (snap.reviewStatus === '未通过') {
    items.push({
      id: 'album-rejected', level: 'block', dimension: '真实性', rule: '平台已有驳回结论，需先完成整改再提交',
      field: '审核结果', fix: snap.reviewMessage || '按审核意见整改对应字段或素材', source: '内容管理 · 审核结果', navigate: 'content',
    })
  }
  if (!items.length) {
    items.push({ id: 'album-tip-1', level: 'tip', dimension: '视觉风格', rule: '封面需清晰无水印', field: '封面图', fix: '提交前再看一眼横竖版封面与素材图是否对应', source: '平台审核规则' })
    items.push({ id: 'album-tip-2', level: 'tip', dimension: '商业推广', rule: '合作性质与付费配置需相互匹配', field: '发布配置', fix: '若改了合作性质，回头核对分发平台与付费类型', source: '平台审核规则' })
  }
  return items.map(normalizeItem)
}

function videoItems(snap) {
  const v = snap.video
  const items = []
  for (const rule of VIDEO_RULES) {
    if (v[rule.key]) continue
    // 「字幕音效」「分集顺序」属于建议项，不因缺少显式数据判为阻断
    const level = rule.key === 'videoFile' || rule.key === 'title' ? 'block' : rule.key === 'subtitle' || rule.key === 'episodeOrder' ? 'warn' : 'block'
    items.push({
      id: `video-${rule.key}`, level, dimension: rule.dimension, rule: rule.rule, field: rule.field, fix: rule.fix,
      source: '视频发布页资料 / 成片预审', missing: Boolean(rule.missing), replace: Boolean(rule.replace), navigate: 'video',
    })
  }
  for (const [index, suggestion] of (v.precheck?.suggestions || []).entries()) {
    items.push({
      id: `video-precheck-${index}`, level: 'warn', dimension: index % 2 ? '叙事节奏' : '画风统一',
      rule: '成片预审建议项', field: suggestion, fix: '应用修改意见并重新生成视频，或手动调整后复查',
      source: '工作台 · 成片预审', replace: true, navigate: 'conversation',
    })
  }
  if (!items.length) {
    items.push({ id: 'video-tip', level: 'tip', dimension: '格式规格', rule: '提交后以平台实际审核结果为准', field: '视频文件', fix: '确认封面、标题、声明与分集顺序一致后再提交', source: '平台审核规则' })
  }
  return items.map(normalizeItem)
}

function normalizeItem(item) {
  return { ...item, levelLabel: LEVELS[item.level]?.label || LEVELS.tip.label, tone: LEVELS[item.level]?.tone || 'safe' }
}

/**
 * 生成 / 复查预审核报告。
 * @param {{scope?:'album'|'video', target?:string, context?:object, preset?:object, recheck?:object}} input
 */
export function buildPreAuditReport({ scope = 'album', target = '', context = {}, preset = null, recheck = null } = {}) {
  const snap = snapshot(scope, context, preset)
  let items = scope === 'video' ? videoItems(snap) : albumItems(snap)
  let resolvedCount = 0
  if (recheck?.items?.length) {
    const previous = new Set(recheck.items.map((item) => item.id))
    resolvedCount = recheck.items.filter((item) => !items.some((current) => current.id === item.id)).length
    items = items.filter((item) => previous.has(item.id) || item.level === 'tip')
  }
  const blocking = items.filter((item) => item.level === 'block')
  const warning = items.filter((item) => item.level === 'warn')
  const missing = blocking.filter((item) => item.missing)
  const conclusion = missing.length ? 'missing' : blocking.length || warning.length ? 'fix' : 'ready'
  const conclusionLabel = conclusion === 'missing' ? '需补充材料' : conclusion === 'fix' ? '建议整改后提交' : '可提交'
  const remaining = blocking.length + warning.length
  const groups = []
  for (const item of items) {
    let group = groups.find((entry) => entry.dimension === item.dimension)
    if (!group) { group = { dimension: item.dimension, items: [] }; groups.push(group) }
    group.items.push(item)
  }
  const body = [
    `**总体结论**：${conclusionLabel}｜剩余 ${remaining} 项待处理${resolvedCount ? `｜本次复查已消除 ${resolvedCount} 项` : ''}`,
    '',
    ...groups.flatMap((group) => [
      `**${group.dimension}**`,
      ...group.items.map((item) => `- ${item.levelLabel} ${item.field}：${item.fix}（规则：${item.rule}；来源：${item.source}）`),
      '',
    ]),
    `> ${PREAUDIT_SCOPE}`,
  ].join('\n')
  return {
    id: `preaudit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    scope, target: target || snap.album.title || snap.video.title || '',
    conclusion, conclusionLabel, remaining, resolvedCount, items, groups, body,
    summary: `已完成${scope === 'video' ? '视频' : '专辑'}预审：${conclusionLabel}，共 ${items.length} 项，其中 ${blocking.length} 项阻断、${warning.length} 项建议、剩余 ${remaining} 项待处理。`,
    checkedAt: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
    autoFixFields: items.flatMap((item) => item.applyFields || []),
  }
}

const scopeLabel = (scope) => scope === 'video' ? '视频' : '专辑'

/** 侧栏声明式报告卡：body 为分组风险清单，actions 为整改 / 复查动作。 */
export function preAuditCard(report) {
  return {
    kind: 'preaudit-report',
    title: `AI预审报告 · ${scopeLabel(report.scope)}`,
    desc: `${report.conclusionLabel}｜剩余 ${report.remaining} 项待处理｜${report.checkedAt}`,
    body: report.body,
    actions: [
      ...(report.autoFixFields.length ? [{ label: '【一键修改】', intent: 'navigate', apply: true, fields: report.autoFixFields }] : []),
      { label: '【去修改】', intent: 'navigate', navigate: report.scope === 'video' ? 'video' : 'publish' },
      { label: '【重新预审】', intent: 'navigate', preAudit: true, recheck: true, scope: report.scope },
      ...(report.scope === 'video' ? [{ label: '替换视频 / 重新导出', intent: 'navigate', navigate: 'video' }] : []),
    ],
  }
}

/** 资料填完后的自动询问卡；context 为精简的页面上下文（可序列化）。 */
export function preAuditPromptCard(scope, context = {}) {
  return {
    kind: 'notice',
    title: '资料已填完，要不要先做一次 AI 预审？',
    desc: `我可以在提交前按维度帮你查一遍${scopeLabel(scope)}资料，给出风险清单和整改建议，不会代为提交。`,
    actions: [{ label: '开始 AI 预审', intent: 'navigate', preAudit: true, scope, context }],
  }
}
