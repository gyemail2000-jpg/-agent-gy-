import { AUTHORS, recommendTopics } from './topicAdvisor.js'

export function selectionFor(choice = {}) {
  const author = AUTHORS.find(({ id }) => id === choice.authorId) || AUTHORS[0]
  const budget = Number.isSafeInteger(choice.budget) && choice.budget >= 0 ? choice.budget : 3000
  const topics = recommendTopics({ authorId: author.id, budget })
  const topic = topics.find(({ id }) => id === choice.topicId) || topics[0]
  return { author, budget, topics, topic }
}

// 只识别明确的选题或换预算请求，给剧本、查榜和既有作品的分析流程留出入口。
export function readTopicRequest(text, choice, inDiscussion = false) {
  const input = text.replace(/[,，](?=\d{3})/g, '').replace(/\s+/g, '')
  if (/改编|热点共创|查热点|热搜榜|查榜|写.{0,8}(剧本|大纲|文案)|改写|续写|审核|选题推演|标题|为什么|为何|理由|怎么算|和.{1,12}比较/.test(input)) return null
  const amounts = input.replace(/([一二两三四五六七八九])(?=[千万])/g, digit => String('零一二三四五六七八九'.indexOf(digit === '两' ? '二' : digit)))
  const amount = amounts.match(/(?:预算(?:有|是|为|上限|只有|控制在|降到|调到|调成|改到|改成|换成|变成|增加到|提高到|减少到)?|[¥￥])(\d+(?:\.\d+)?)(万|千|[kK])?/)
    || amounts.match(/(\d+(?:\.\d+)?)(万|千|[kK])?(?:元|块|预算)/)
    || (inDiscussion && amounts.match(/^(?:那|如果)?(?:改成|调到|换成|降到|只有)?(\d+(?:\.\d+)?)(万|千|[kK])?(?:呢|试试)?[?？。]?$/))
  const author = AUTHORS.find(item => input.includes(item.name))
  const changing = inDiscussion && ((amount && !/回本|收益|分账/.test(input)) || (author && /换|改成|看看/.test(input)))
  const asking = [
    /个性化选题|专属推荐|^选题[？?!！。]?$|选题推荐|(?:推荐|给我|帮我|结合|根据|基于).{0,24}(选题|题材|创作方向|拍什么)/,
    /适合我.{0,10}(创作|拍|做|选题|题材|方向)|我适合.{0,6}(拍|做|创作)|下[一]?[部次].{0,8}([拍做写]点?什么|选题|题材|方向)/,
    /(选题|题材|内容).{0,10}(适合我|回报|赚钱|值得做|有潜力)|[拍做]什么.{0,8}(赚钱|回报|划算|题材|内容)|^我?该?[拍做]什么[？?。]?$/,
  ].some(pattern => pattern.test(input))
  if (!changing && !asking) return null
  const current = selectionFor(choice)
  const budget = amount ? Math.round(Number(amount[1]) * (amount[2] === '万' ? 10000 : amount[2] ? 1000 : 1)) : current.budget
  return { authorId: author?.id || current.author.id, budget }
}

// 首页上可以直接追问眼前的推荐。非选题任务仍走原来的工作台路由。
export function topicFollowUp(text, choice, inDiscussion) {
  if (/查热点|热搜榜|上传|审核|结算|提现|查数据|复审|发布|当前作品|当前专辑|当前视频|(?:创建|新建).{0,8}(?:专辑|作品|剧)|账户|客服/.test(text)) return null
  const { topics, topic, author, budget } = selectionFor(choice)
  if (!topic) return null
  const named = topics.find(row => text.includes(row.title) || text.includes(row.genre))
  const pointsHere = /这个选题|这个题材|这个方向|这个方案|按这个|刚才.{0,6}推荐|推荐理由|为(什么|何).{0,6}(推荐|首选|排第|选它)|测算明细|预估净收益|首周.{0,4}(分账|回本)|换个故事/.test(text)
  if (!inDiscussion && !pointsHere && !named) return null
  const script = /(?:写|生成|做).{0,12}(?:首集|第一集|第1集).{0,5}剧本/.test(text)
  const chosen = named && !/不选|不做|不拍|对比|相比|比较/.test(text) ? named : topic
  return { choice: { authorId: author.id, budget, topicId: chosen.id }, mode: script ? 'script' : 'followUp' }
}

export function topicActionText(choice, mode) {
  const { author, topic, budget } = selectionFor(choice)
  const brief = `按${author.name}的作品表现，预算 ${budget} 元，`
  return mode === 'script'
    ? `${brief}用「${topic.genre}」的方案写《${topic.title}》首集剧本。`
    : `${brief}帮我推演《${topic.title}》。和其他方向比，值得拍吗？怎么用更少的投入验证它？`
}

// 在本机 HY4 的原有请求内携带这次选择的快照，不需要把模拟收入写入真实作品。
export function buildTopicPrompt(text, { choice, mode }) {
  const { author, budget, topic, topics } = selectionFor(choice)
  if (!topic) return text
  const comparison = topics.map(row =>
    `${row.genre}，火龙新作首集均播${row.views}次，周变化${row.growth}%，作者《${row.work}》首集${row.workViews}次，完播率${row.completion}%，试制${row.episodes}集投入${row.cost}元，预计分账${row.revenue}元，净收益${row.net}元。`
  ).join('\n')
  const [first, second] = topic.openings
  const instruction = mode === 'script'
    ? '只写这部全新漫剧的约一分钟首集剧本，严格遵守试拍方案和场景成本，不写测算或分析。用 ### 《片名》第一集 作标题，写三个镜头段落，每段独占一行，以 **场景一｜地点。** 这样的格式开头，紧接动作和角色：「对白」。三段分别写开场、反转和结尾悬念。'
    : mode === 'reason'
      ? '结合新作的具体冲突，比较所选与其他可行方向的收益和风险。解释大盘和作者的差异，不合适就直说。提出一个低成本试拍改法和一条决定能否加投的可观察信号。用三个短段落，220字内。'
      : '围绕这次选择回答作者的追问，简洁具体。'
  const evidence = [
    '当前讨论的是全新选题，以下均为模拟数据，测算只用于比较，不代表真实收入或承诺。不得补造实绩。',
    `作者${author.name}，历史平均完播率${topic.baseline}%。试制总预算上限${budget}元。播放和分账均看首周有效播放，按每千次10元、续看率80%估算。`,
    comparison,
    `同题材${topic.samples}部新作中，“${first[0]}”开场的首集完播率${first[1]}%，“${second[0]}”开场${second[1]}%。只是样本观察，不证明因果。`,
    `当前选择《${topic.title}》${topic.genre}。故事设定：${topic.hook} ${topic.fit}。${topic.plan}，${topic.advice}全片首周预估${topic.estimatedViews}次，${topic.breakEvenViews}次回本。播放低于预期20%时净收益为${topic.lowNet}元。`,
    instruction,
  ].join('\n')
  return text.length + evidence.length < 6000 ? text + '\n' + evidence : text
}
