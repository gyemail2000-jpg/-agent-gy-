import { BASE_VERSIONS, SAMPLE_SCRIPT } from '../AlbumDetailPage/CreativeAnalysisModal'
import { albumChoices, findAlbum } from './albumStore'
import { topicPrompt } from './topicRankData'

import { DRAW_THE_LINE_REFERENCE, DRAW_THE_LINE_TITLE, MARRIAGE_CONTRACT_TITLE, drawTheLineTopicMatch, getDemoAdaptation } from './topicDemo'

export const topicReference = (topic) => topic.title === DRAW_THE_LINE_TITLE ? DRAW_THE_LINE_REFERENCE : undefined
const isDemoRequest = (topic, text) => Boolean(topicReference(topic)) && [
  topicPrompt(topic),
  topicPrompt(topic).replace('再生成约 1 分钟的剧本。', '再展开具体台词和情节。'),
  topicPrompt(topic).replace('再生成约 1 分钟的剧本。', '再展开约 1 分钟可表演的剧本（完整动作、对白和起承转合），不是 10 秒分镜梗概。'),
].includes(text)

function workMaterial(album) {
  const episodes = (album.videos || []).map(({ episode, title }) => ({ episode, title }))
  const outline = album.title === MARRIAGE_CONTRACT_TITLE ? BASE_VERSIONS[0].episodes.map(({ ep, title, scenes }) => ({ episode: ep, title, scenes })) : []
  const sampleScript = album.title === MARRIAGE_CONTRACT_TITLE ? SAMPLE_SCRIPT : undefined
  return {
    title: album.title,
    category: album.albumCategory,
    status: album.albumStatus,
    intro: album.intro,
    subTitle: album.subTitle,
    episodes,
    outline,
    sampleScript,
    source: [album.intro && '作品简介', episodes.length > 0 && '分集目录', sampleScript && '示例分场剧本', outline.length > 0 && '示例分场提纲'].filter(Boolean).join(' · ') || (album.subTitle ? '仅副标题' : '仅作品名'),
  }
}

export const getTopicLibrary = () => {
  return albumChoices().map(findAlbum).filter(Boolean).map(workMaterial)
    .filter((work) => work.intro?.trim() || work.episodes.some((episode) => episode.title?.trim()) || work.outline.length)
}
export const getTopicWork = (title) => {
  const album = findAlbum(title)
  return album && workMaterial(album)
}

export const screeningPrompt = (text) => `${text}

只从 topicCoCreation.library 中按已有素材推荐最多 3 部，遵循补充要求，不凑数。优先使用 topicCoCreation.reference 中已核实的原梗；只有标题时把猜测标为创作假设，不补写原事件。提炼 2–3 个足以辨认热点的具体元素，例如句式、说话节奏、动作、道具或接梗反差，不用「执念」「反转」等抽象词充数。每部作品只给一句不超过 65 字的改编钩子：谁用哪个热点元素做什么，从而触发什么情节。只在确有材料时定位原场景，不编造原台词、集数或观众反馈。没有合适作品就返回空候选。不要写完整改稿或执行变更。只返回 JSON 对象，无 Markdown：
{"summary":"一句话说明原梗最容易被认出的地方","factors":["具体元素一","具体元素二"],"candidates":[{"title":"目录中的准确作品名","angle":"一句具体的改编钩子"}]}`

export const selectionText = (title, topic) => `我选《${title}》。请把热点「${topic.title}」写进具体的场面、台词和情节。`

export const continuationPrompt = (text) => `${text}

只用 topicCoCreation.work 中选定作品的已知设定，沿用 topicCoCreation.reference、factors 和候选钩子，并遵循 originalRequest 中与本步有关的要求。写一段约 1 分钟可实际表演的文本剧本（含动作、停顿与对白，按实际表演节奏复核；不是 10 秒分镜梗概），用 3–5 个完整场面呈现开场、升级、转折、收尾，每场按约 15–25 秒组织，不用空镜头或重复对白凑时长。开场在台词和画面上至少落地两个可识别的热点元素；中段用同一梗的变体推动人物行动；结尾用这个梗回收并改变剧情结果。若是「我画地为牢啊，厉娜」，保留句末点名和郑重说小事的反差，换成作品人物之间的称呼，让角色真的划线，再用同句式接梗，不能只借自我困住的情绪。每场写明有因果衔接的具体动作和能直接念的原创台词，不歪曲热点，也不把原创桥段说成作品原场；只能从实际剧本或字幕引用原台词，示例资料注明来源，无原片时不编集数。不改原作、不发布。后续 10 秒视频只提炼剧本中的精华片段，不要把剧本本身缩短到 10 秒。`

const clean = (value, maxLength = 240) => typeof value === 'string' ? value.trim().slice(0, maxLength) : ''

export function parseTopicMatch(answer, library) {
  const start = answer.indexOf('{')
  const end = answer.lastIndexOf('}')
  if (start < 0 || end < start) throw new Error('缺少候选结果')
  const payload = JSON.parse(answer.slice(start, end + 1))
  const summary = clean(payload.summary)
  if (!summary || !Array.isArray(payload.candidates) || !Array.isArray(payload.factors)) throw new Error('候选结果格式不正确')
  const seen = new Set()
  const candidates = payload.candidates.flatMap((item) => {
    const title = clean(item?.title, 100).replace(/^《(.+)》$/, '$1')
    const work = library.find((entry) => entry.title === title)
    const angle = clean(item?.angle, 90)
    if (!work || seen.has(title) || !angle) return []
    seen.add(title)
    return [{ title, angle, source: work.source }]
  }).slice(0, 3)
  if (payload.candidates.length && !candidates.length) throw new Error('候选不在作品目录中')
  return { summary, factors: payload.factors.map((factor) => clean(factor, 48)).filter(Boolean).slice(0, 3), candidates }
}

export const getDemoMatch = (topic, request) => isDemoRequest(topic, request) ? drawTheLineTopicMatch : null
export const getDemoDraft = (topic, work, request) => isDemoRequest(topic, request) ? getDemoAdaptation(work.title)?.standalone || null : null

export const fallbackTopicMatch = {
  summary: '暂时无法完成这次匹配。可重新发送，或补充作品简介、分集提纲或字幕后再试。',
  factors: [], candidates: [], fallback: true,
}
export const fallbackTopicDraft = '暂时没能生成改编回复。可以重选作品重试，或补充剧本和字幕后再问。'
