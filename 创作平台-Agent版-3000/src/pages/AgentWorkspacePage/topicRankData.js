/**
 * 选题热搜榜演示样本：全网热点创作方向与「人期待」量级。
 * 只用于工作台演示，不代表平台真实热度；接入真实榜单时替换本文件即可。
 */
export const TOPIC_TABS = ['用户想看', '高热', '年代逆袭', '甜宠言情', '悬疑反转', '玄幻脑洞', '上升最快']
export const TOPIC_TAG_CLASS = { 爆: 'is-boom', 热: 'is-hot', 新: 'is-new' }

const RAW = [
  ['厉娜，我画地为牢啊', '71.2', 712, 'new', ['甜宠言情'], '女频'],
  ['复仇者联盟5上海见面会', '58.0', 580, '—', [], '泛人群'],
  ['日落小屋里还有多少故事', '54.0', 540, 'new', [], '泛人群'],
  ['美国传奇歌手唐麦林因心脏病去世，张…', '48.0', 480, '↑3', [], '泛人群'],
  ['无名之辈开口就是洋芋味', '43.0', 430, 'new', [], '泛人群'],
  ['大S去世2周年未公开照片曝光，具俊晔…', '39.0', 390, 'new', [], '泛人群'],
  ['银行姐被屏蔽后用中文攻击中国网友', '35.0', 350, '↑5', [], '泛人群'],
  ['中老年恋综嘉宾连麦像在走亲戚', '30.0', 300, 'new', [], '泛人群'],
  ['张萌让青稚把她删了', '26.0', 260, '↑2', [], '泛人群'],
  ['声生不息合唱南海姑娘', '22.0', 220, '—', [], '泛人群'],
  ['金志文小熊冬日陪伴感拉满', '18.0', 180, '↑1', [], '泛人群'],
  ['金志文小熊抱着我歌词太戳心', '15.0', 150, '—', [], '泛人群'],
  ['沈腾三天创作三句半谁捣乱', '12.0', 120, '↑4', [], '泛人群'],
]

function badgeOf(heat, trend) {
  if (trend === 'new') return heat >= 100 ? '爆' : '新'
  if (heat >= 200 || (trend.startsWith('↑') && Number(trend.slice(1)) >= 4)) return '热'
  return ''
}

export const TOPIC_POOL = RAW.map(([title, expect, heat, trend, tags, audience], index) => ({
  id: `topic-${index + 1}`, title, expect, heat, trend, tags, audience, badge: badgeOf(heat, trend),
}))

const trendWeight = (item) => item.trend === 'new' ? 10 : item.trend.startsWith('↑') ? Number(item.trend.slice(1)) : 0

export function topicsOfTab(tab, pageSize = 12) {
  let list = [...TOPIC_POOL]
  if (tab === '高热') list = list.filter((item) => item.tags.includes('高热') || item.heat >= 100).sort((a, b) => b.heat - a.heat)
  else if (tab === '上升最快') list = [...list].sort((a, b) => trendWeight(b) - trendWeight(a) || b.heat - a.heat)
  else if (TOPIC_TABS.includes(tab) && tab !== '用户想看') list = list.filter((item) => item.tags.includes(tab)).sort((a, b) => b.heat - a.heat)
  else list.sort((a, b) => b.heat - a.heat)
  const pages = []
  for (let i = 0; i < list.length; i += pageSize) pages.push(list.slice(i, i + pageSize))
  return pages.length ? pages : [[]]
}

export const HOT_TOP_ITEMS = TOPIC_POOL.slice(0, 8)

export const topicPrompt = (item) =>
  `结合我的作品，看看怎么改编热点「${item.title}」。请保留能一眼认出热点的句式、动作或场面，不只借用情绪。先推荐合适的作品，每部用一句话写清热点如何进入剧情；等我选定，再生成约 1 分钟的剧本。`
