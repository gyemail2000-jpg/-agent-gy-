/**
 * 客服能力与转人工流程的确定性逻辑。
 * 只统计「用户有效提问 → AI 有效回复」的配对，3 轮后给出转人工入口；
 * 转人工生成会话摘要与前端工单/排队状态，不接真实工单/IM。
 */

export const SUPPORT_ROUND_LIMIT = 3
export const SERVICE_HOURS = '工作日 09:00–21:00'

const GREETING_ONLY = /^(?:你好|您好|hi|hello|在吗|在么|谢谢|thanks|好的|嗯|哦|收到|ok|是的|对)[。！!？?\s，,~]*$/i
const FEEDBACK_ONLY = /^(?:已解决|还没解决|未解决|问题已解决|继续|不用了|没有了)[。！!？?\s]*$/
const SENSITIVE = /(金额争议|结算金额|提现状态有争议|申诉|封禁|封号|账号被封|投诉)/
const EARLY_HANDOFF = /(转人工|人工客服|找真人|真人客服|人工服务|转接人工)/

/** 用户主动要求转人工或涉及敏感争议时，不受轮数限制。 */
export function shouldEarlyHandoff(text) {
  const value = String(text || '')
  return EARLY_HANDOFF.test(value) || SENSITIVE.test(value)
}

/** 有效提问：过滤欢迎语、寒暄、回执、短语与同义重复追问。 */
export function isEffectiveQuestion(text, prevText = '') {
  const value = String(text || '').trim()
  if (value.length < 3 || GREETING_ONLY.test(value) || FEEDBACK_ONLY.test(value)) return false
  const normalize = (s) => String(s || '').replace(/[\s\p{P}]/gu, '').toLowerCase()
  if (normalize(value) === normalize(prevText)) return false
  return true
}

const SUPPORT_KINDS = ['support', 'support-closed', 'handoff']

/** 轮数口径：以最后一张客服卡为界；关闭/转人工后归零；欢迎语（welcome:true）不计轮。 */
export function countSupportRounds(messages = []) {
  const boundary = messages.findLastIndex((m) => m.role === 'card' && SUPPORT_KINDS.includes(m.card?.kind))
  if (boundary < 0 || messages[boundary].card?.kind !== 'support') return 0
  let rounds = 0
  let pending = ''
  let lastQuestion = ''
  for (const m of messages.slice(boundary + 1)) {
    if (m.role === 'card' && SUPPORT_KINDS.includes(m.card?.kind)) return 0
    if (m.role === 'user') {
      if (!m.welcome && isEffectiveQuestion(m.text, lastQuestion)) {
        pending = String(m.text || '').trim()
        lastQuestion = pending
      }
      continue
    }
    if (m.role === 'assistant' && !m.streaming && String(m.text || '').trim() && pending) {
      rounds += 1
      pending = ''
    }
  }
  return rounds
}

/** 会话摘要：问题描述、当前页面与对象、已尝试方案、已提供材料。 */
export function buildSupportSummary(messages = [], scene = {}) {
  const boundary = messages.findLastIndex((m) => m.role === 'card' && m.card?.kind === 'support')
  const after = boundary < 0 ? [] : messages.slice(boundary + 1)
  const questions = after.filter((m) => m.role === 'user' && !m.welcome && isEffectiveQuestion(m.text))
  const answers = after.filter((m) => m.role === 'assistant' && !m.streaming && String(m.text || '').trim())
  const question = String(questions[0]?.text || '').trim() || '创作者未明确描述，需人工查看会话记录'
  const tried = answers.slice(0, 2).map((m) => String(m.text || '').replace(/[*\n#>`]/g, ' ').trim().slice(0, 60))
  const materials = Array.from(new Set(
    questions.flatMap((m) => String(m.text || '').match(/[\dA-Za-z-]{4,}|《[^》]{2,20}》/g) || [])
  )).slice(0, 5)
  return {
    question: question.slice(0, 120),
    page: scene.displayName || scene.key || '当前页面',
    tried,
    materials,
    rounds: countSupportRounds(messages),
  }
}

/** 第一期只做前端状态：工单号、排队位、预计等待、服务时段、会话摘要。 */
export function createHandoffSession(messages = [], scene = {}) {
  const stamp = new Date()
  const date = `${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(stamp.getDate()).padStart(2, '0')}`
  const suffix = String(Math.floor(1000 + Math.random() * 9000))
  return {
    ticketId: `HD${date}${suffix}`,
    status: 'queued',
    position: 2,
    waitMinutes: 8,
    serviceHours: SERVICE_HOURS,
    createdAt: stamp.getTime(),
    summary: buildSupportSummary(messages, scene),
  }
}

export function summaryBody(summary) {
  const tried = summary.tried?.length
    ? summary.tried.map((item, i) => `- 第 ${i + 1} 次排查：${item}`).join('\n')
    : '- 暂无'
  const materials = summary.materials?.length ? summary.materials.join('、') : '未提供'
  return `**工单摘要（已随会话转交，无需重复描述）**\n\n- 问题描述：${summary.question}\n- 当前页面与对象：${summary.page}\n- 已排查轮数：${summary.rounds} 轮\n\n**已尝试方案**\n${tried}\n\n**已提供材料**\n- ${materials}`
}

export function handoffCard(session) {
  return {
    kind: 'handoff',
    title: '人工客服已接入',
    desc: `工单号 ${session.ticketId} · 当前状态：排队中（前面还有 ${session.position - 1} 位）· 预计等待 ${session.waitMinutes} 分钟 · 服务时段 ${session.serviceHours}`,
    body: `${summaryBody(session.summary)}\n\nAI 助手已暂停自动回复，本次会话已保留在历史对话中；人工处理结束后可点下方按钮返回 AI 助手。`,
    actions: [{ label: '返回 AI 助手', handoffBack: true }],
  }
}

export function handoffAskCard() {
  return {
    kind: 'handoff-ask',
    title: '还需要人工帮你继续处理吗？',
    desc: `已陪你排查 ${SUPPORT_ROUND_LIMIT} 轮。AI 不能改审核结论、不能动账、也不能查后台工单；点「转人工」会携带当前会话摘要转接，不需要重新描述问题。`,
    actions: [
      { label: '转人工', handoff: true, intent: 'handoff' },
      { label: '已解决', supportResolved: true },
    ],
  }
}

export function supportClosedCard() {
  return {
    kind: 'support-closed',
    title: '已返回 AI 助手',
    desc: '本次客服会话已归档，可在历史对话中查看结论与摘要；需要时点「联系客服」重新开始自助排查。',
  }
}
