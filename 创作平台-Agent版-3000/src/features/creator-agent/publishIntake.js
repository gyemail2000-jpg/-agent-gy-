/**
 * 「专辑上传 / 作品发布文件解析填写专辑资料」能力的确定性逻辑。
 * Agent 工作台与全局侧边栏共用：意图识别、字段解析、字段卡、逐步建议。
 * 不依赖后端模型，保证本地演示与离线状态下链路完整。
 */

export const PUBLISH_INTAKE_SKILL = {
  id: 'album-upload',
  category: 'operations',
  title: '专辑上传',
  desc: '作品发布文件解析填写专辑资料：发文件/粘贴文字，解析字段并回填或对话内创建',
  action: 'publish-intake',
}

export const PUBLISH_INTAKE_GREETING = '你可以发给我作品文件或粘贴一段文字，我帮你解析出专辑资料'

const PUBLISH_INTENT = /^(?:请|帮我)?\s*(?:我)?\s*(?:想要|想|要|准备|打算|需要|可以)?\s*(?:发布|上传|上线|投稿)\s*(?:一部|一个|一部新|新的|新)?\s*(?:专辑|作品|漫剧|视频|剧)(?:吧|呢)?[。！!？?\s]*$/

/** 「我想要发布专辑」这类自然语言意图（不抢「新建/创建专辑」的既有分支）。 */
export function isPublishIntakeIntent(text) {
  return PUBLISH_INTENT.test(String(text || ''))
}

const SUBJECT_MAP = {
  都市: 'urban', 年代: 'urban', 乡村: 'urban', 逆袭: 'urban', 商战: 'urban',
  奇幻: 'fantasy', 玄幻: 'fantasy', 末世: 'fantasy', 科幻: 'fantasy',
  古装: 'ancient', 仙侠: 'ancient', 宫斗: 'ancient',
  言情: 'romance', 甜宠: 'romance', 豪门: 'romance',
  悬疑: 'suspense', 推理: 'suspense', 复仇: 'suspense',
  喜剧: 'comedy', 动作: 'action',
}
const SUBJECT_LABEL = {
  urban: '都市', fantasy: '奇幻', ancient: '古装', romance: '言情',
  suspense: '悬疑', comedy: '喜剧', action: '动作',
}
const DAY_MAP = { 周一: '1', 周二: '2', 周三: '3', 周四: '4', 周五: '5', 周六: '6', 周日: '7' }

/** 字段定义：label 与 UploadPage.applyFormDraft 的 LABEL_TO_KEY 对齐，可直接用于【应用】批量回填。 */
const FIELD_DEFS = [
  { key: 'title', label: '专辑标题' },
  { key: 'subTitle', label: '副标题' },
  { key: 'intro', label: '内容简介' },
  { key: 'subjectType', label: '题材类型' },
  { key: 'episodesCount', label: '专辑集数' },
  { key: 'episodeDuration', label: '单集时长' },
  { key: 'scheduleDay', label: '每周几更新' },
  { key: 'scheduleTime', label: '更新时间' },
  { key: 'scheduleEps', label: '每次更新集数' },
  { key: 'roles', label: '主要角色' },
  { key: 'cost', label: '投资成本' },
  { key: 'recordNumber', label: '上线备案号' },
  { key: 'coopNature', label: '合作性质' },
]
const REQUIRED_LABELS = ['专辑标题', '副标题', '内容简介', '题材类型', '专辑集数', '单集时长', '主要角色', '合作性质']
const DISPLAY_ORDER = ['title', 'subTitle', 'intro', 'subjectType', 'episodesCount', 'episodeDuration', 'scheduleDay', 'scheduleTime', 'scheduleEps', 'roles', 'cost', 'recordNumber', 'coopNature']

const line = (raw, re) => {
  const matched = String(raw || '').match(re)
  return matched ? String(matched[1] || matched[2] || '').trim() : ''
}

function extract(raw) {
  const values = {}
  const title = line(raw, /[《「"“]([^》」"”]{2,32})[》」"”]/) || line(raw, /(?:专辑标题|标题|剧名|专辑名称|作品名)\s*[:：]\s*([^\n，。；,]{2,32})/)
  const subTitle = line(raw, /(?:副标题|一句话简介)\s*[:：]\s*([^\n。；;]{2,32})/)
  const intro = line(raw, /(?:内容简介|简介|故事梗概|剧情简介|剧情)\s*[:：]\s*([^\n]{4,180})/)
  const subjectWord = Object.keys(SUBJECT_MAP).find((word) => raw.includes(word)) || ''
  const episodesCount = line(raw, /(\d{1,3})\s*集/)
  const episodeDuration = line(raw, /(?:每集|单集)\s*(?:约\s*)?(\d{1,2})\s*分钟/) || line(raw, /单集时长\s*[:：]\s*(\d{1,2})/)
  const days = Array.from(new Set((raw.match(/周[一二三四五六日天]/g) || [])
    .map((day) => DAY_MAP[day.replace('天', '日')] || '')
    .filter(Boolean)))
  const time = line(raw, /(?:晚\s*|每[天日周]\s*)?(\d{1,2}[:：]\d{2})\s*(?:更新|上线|播出)?/) || line(raw, /更新时间\s*[:：]\s*(\d{1,2}[:：]\d{2})/)
  const scheduleEps = line(raw, /(?:每次|每周)?更新\s*(\d{1,2})\s*集/) || line(raw, /每次更新集数\s*[:：]\s*(\d{1,2})/)
  const roles = line(raw, /(?:主要角色|男女主|主演|角色|人物)\s*[:：]?\s*([^\n。；;，,]{2,40})/)
  const cost = line(raw, /(?:投资成本|成本|预算)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*万?/) || line(raw, /(\d+(?:\.\d+)?)\s*万(?:元)?/)
  const recordNumber = line(raw, /(网微剧备字[^\n，。；,\s]{2,40})/) || line(raw, /(?:上线备案号|备案号)\s*[:：]\s*([^\n，。；,\s]{2,40})/)
  const coop = /非独家/.test(raw) ? 'non-exclusive' : /独家/.test(raw) ? 'exclusive' : ''

  if (title) values.title = title
  if (subTitle) values.subTitle = subTitle
  if (intro) values.intro = intro
  if (subjectWord) values.subjectType = SUBJECT_MAP[subjectWord]
  if (episodesCount) values.episodesCount = episodesCount
  if (episodeDuration) values.episodeDuration = episodeDuration
  if (days.length) values.scheduleDay = days
  if (time) values.scheduleTime = time.replace('：', ':')
  if (scheduleEps) values.scheduleEps = scheduleEps
  if (roles) values.roles = roles.split(/[、,，和与/]+/)
    .map((name) => name.trim())
    .filter((name) => name && name.length <= 6 && !/\d|成本|备案|题材|更新|独家|简介|标题|集数/.test(name))
    .slice(0, 5).join('、')
  if (cost) values.cost = cost
  if (recordNumber) values.recordNumber = recordNumber
  if (coop) values.coopNature = coop
  // 没有显式简介时，用文件里最长的一段有效文本作为待确认简介，保证字段卡有可用内容
  if (!values.intro) {
    const paragraph = String(raw || '').split(/[\n\r]+/).map((item) => item.trim())
      .filter((item) => item.length >= 12 && !/^[:：]/.test(item))
      .sort((a, b) => b.length - a.length)[0]
    if (paragraph) values.intro = paragraph.slice(0, 120)
  }
  return values
}

const displayValue = (key, value) => {
  if (Array.isArray(value)) return value.join('、')
  if (key === 'subjectType') return SUBJECT_LABEL[value] || String(value)
  if (key === 'coopNature') return value === 'exclusive' ? '独家' : value === 'non-exclusive' ? '非独家' : String(value)
  if (key === 'scheduleDay') return String(value).split('、').map((day) => Object.keys(DAY_MAP).find((label) => DAY_MAP[label] === day) || day).join('、')
  return String(value)
}

/**
 * 从粘贴文字 / 附件正文解析专辑资料。
 * @param {{text?:string, attachments?:Array<{name?:string,contentText?:string}>}} input
 */
export function parseAlbumIntake({ text = '', attachments = [] } = {}) {
  const names = attachments.map((item) => item?.name).filter(Boolean)
  const bodies = attachments.map((item) => item?.contentText).filter(Boolean)
  const pasted = String(text || '').replace(/请扫描我上传的 \d+ 个材料[^\n]*/g, '').trim()
  const raw = [pasted, ...bodies, ...names].filter(Boolean).join('\n').slice(0, 24000)
  const values = extract(raw)
  const source = names.length ? `作品文件：${names.join('、')}` : '粘贴文字'
  const fields = DISPLAY_ORDER.filter((key) => values[key] != null && values[key] !== '')
    .map((key) => ({
      key,
      label: FIELD_DEFS.find((item) => item.key === key)?.label || key,
      value: values[key],
      display: displayValue(key, values[key]),
      source,
    }))
  const missing = REQUIRED_LABELS
    .map((label) => FIELD_DEFS.find((item) => item.label === label))
    .filter((item) => item && (values[item.key] == null || values[item.key] === ''))
  const recognizedText = fields.length
    ? fields.map((item) => `- ${item.label}：${item.display}`).join('\n')
    : '- 暂未识别到可直接回填的字段，可补充更完整的作品文件或文字'
  const missingText = missing.length
    ? missing.map((item) => `- ${item.label}（待确认/待补充）`).join('\n')
    : '- 主要字段已齐，可直接回填'
  const body = `**已识别字段**\n${recognizedText}\n\n**缺失或待确认项**\n${missingText}\n\n**来源**\n- ${source}`
  return {
    id: `intake-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fields,
    missing,
    source,
    body,
    summary: `已解析完毕。识别到 ${fields.length} 个字段，还有 ${missing.length} 项需要确认或补充。`,
    draft: {
      title: values.title || '',
      subTitle: values.subTitle || '',
      intro: values.intro || '',
      category: SUBJECT_LABEL[values.subjectType] || '',
      episodes: values.episodesCount || '',
      schedule: values.scheduleDay?.length ? '待定' : '待定',
      coverLandscape: '',
      coverPortrait: '',
    },
  }
}

/** 侧栏解析结果卡（声明式，可随会话持久化）。 */
export function intakeCard(parsed, { inherited = false } = {}) {
  return {
    kind: 'publish-fields',
    title: inherited ? '已继承对话中的专辑资料' : '已解析完毕',
    desc: inherited
      ? '下面是刚才在对话中解析出的专辑资料，可以继续填写左侧表单，点【应用】批量回填。'
      : parsed.summary,
    body: parsed.body,
    actions: [{ label: '【应用】批量回填', intent: 'navigate', apply: true, fields: parsed.fields }],
  }
}

const STEP_TIPS = {
  1: '第一步「填写专辑信息」建议先补齐专辑标题、副标题、内容简介、题材类型与横竖版封面；简介写清人物、处境与核心冲突，控制在 120 字内更容易过审。',
  2: '第二步「资质文件信息」建议核对投资成本、上线备案号与版权材料；独家合作需额外确认片头片尾署名。',
  3: '第三步「发布配置」建议确认合作性质（独家/非独家）、分发平台、付费类型与前几集免费策略。',
  4: '第四步「上传视频」建议核对分集顺序、时长与封面一致性后提交。',
}

/** 用户填完一个步骤后，基于真实表单状态给出确定性建议。 */
export function stepAdvice(step, forms = {}) {
  const album = forms.albumForm || {}
  const qualification = forms.qualificationForm || {}
  const publish = forms.publishForm || {}
  const missing = []
  if (!album.title) missing.push('专辑标题')
  if (!album.subTitle) missing.push('副标题')
  if (!album.intro) missing.push('内容简介')
  if (!album.subjectType) missing.push('题材类型')
  if (!album.coverLandscape || !album.coverPortrait) missing.push('横/竖版封面')
  if (!album.episodesCount) missing.push('专辑集数')
  if (!album.roles?.some?.((item) => item?.name)) missing.push('主要角色')
  if (!qualification.cost) missing.push('投资成本')
  if (!publish.coopNature) missing.push('合作性质')
  const missingText = missing.length ? `当前还缺：${missing.slice(0, 6).join('、')}。` : '主要字段已齐。'
  const relation = /独家/.test(publish.coopNature || '') ? '独家' : '非独家'
  return `第 ${step} 步已填完，下一步建议：${STEP_TIPS[step + 1] || STEP_TIPS[4]}\n\n${missingText}\n简介、标签与封面建议围绕同一核心卖点表达，合作信息按「${relation}」口径核对；点侧栏字段卡的【应用】可以批量回填已解析的字段。`
}
