/** 把 IP 世界数据整理成「设定档案」文档：目录、章节、基础档案与资料卡。 */
import { CATEGORY_LABEL } from './worldData'

const CUSTOM = {
  nailong: {
    introTitle: 'IP 简介',
    intro: ['奶龙可作为客串角色纳入联动草稿，不代表官方合作。'],
    rules: ['条目不提供官方形象或音色；公开发布或商业使用须取得权利方许可。'],
    works: ['《三千庇护》热点番外（联动草稿）'],
    tips: ['让客串角色用反光等动作提供线索，把解决问题的决定留给原作主角。'],
  },
  guixu: {
    introTitle: '世界简介',
    intro: [
      '归墟是东海尽头一片没有航线的海域。所有驶入的船只都不再返航，唯一回来的人失去了自己的名字，只记得一盏没有熄灭的灯。',
      '这是一个由失踪案展开的东方奇幻世界：海商七家、守灯人与无名归人共同维持着「灯不灭方可返航」的古老秩序。',
    ],
    rules: [
      '船只越过海眼后，船员的姓名会从岸上的户籍、书信与记忆里被一并抹去。归人若想留在岸上，必须借用一个仍被记得的称谓。',
      '无灯渡口只在退潮时浮现，守灯人负责为每一艘归船点灯。灯灭即代表船已选择留在归墟，岸上不再为其留位。',
      '沉船书库保存着所有被抹去的名字。查阅名字需要付出一段自己的记忆作为代价，因此书库管理员通常是记得最多、也最沉默的人。',
    ],
    works: ['《归墟·无名归人》系列（第 1—3 话）', '《守灯人阿沅》角色番外', '《沉船书库》设定集'],
    tips: [
      '写悬疑线时，优先从「名字消失」这一规则制造信息差；不要在第 1 话就解释海眼的成因。',
      '角色对话中禁止直呼旧姓名，可用职业、器物和地点代称，既能强化规则，也能制造辨识度。',
    ],
  },
  'shan-huo': {
    introTitle: '世界简介',
    intro: [
      '从第一批山货出村开始，这个年代乡村世界把人物、亲戚关系与乡土规则都沉淀进同一本设定档案。',
      '故事发生在物资尚不宽裕的山村，赶集、收购站与生产队构成主要场景，冲突多来自「谁先知道消息」和「谁有资格分到份额」。',
    ],
    rules: [
      '村里的重要消息先在亲戚网络里流转，再由收购站或大队广播确认，信息差是推动剧情的主要动力。',
      '山货买卖讲究口头信誉，欠条与人情可以替代部分现金；一旦有人绕过这套规则，就会被整个村子排斥。',
    ],
    works: ['《回村后我带全村卖山货》正片', '《第一批山货》分集大纲'],
    tips: [
      '每集开头用一个具体的物资或价格变化切入，比直接交代人物关系更容易让观众进入年代感。',
      '逆袭节奏建议按「一次试卖—一次被截胡—一次全村合伙」三段推进，爽点落在集体分成。',
    ],
  },
}

export function buildDocument(world, extraTerms = []) {
  const custom = CUSTOM[world.id] || {}
  const category = CATEGORY_LABEL[world.category] || '未分类'
  const sections = (world.sections || []).map((section) => ({ label: section.label, items: [...section.items] }))
  extraTerms.forEach((term) => {
    let group = sections.find((section) => section.label === term.group)
    if (!group) { group = { label: term.group, items: [] }; sections.push(group) }
    if (!group.items.includes(term.name)) group.items.push(term.name)
  })
  const termNames = sections.flatMap((section) => section.items)
  const tags = world.tags || []

  const profile = [
    { label: '世界名称', value: world.title },
    { label: '题材分类', value: category },
    { label: '创建者', value: world.author || '平台共建' },
    { label: '词条规模', value: `${world.terms} 条` },
    { label: '引用进度', value: world.id === 'nailong' ? '未关联正式作品' : '第 3 话 · 已归档' },
  ]

  const introTitle = custom.introTitle || '世界简介'
  const intro = custom.intro || [
    world.desc,
    `《${world.title}》属于${category}题材，围绕${tags.slice(0, 2).join('、') || '核心人物关系'}展开，已有 ${world.terms} 条设定词条沉淀在词条目录中。`,
  ]
  const rules = custom.rules || [
    `本世界的核心规则记录在「${sections[2]?.label || '规则'}」分组下，包含${(sections[2]?.items || termNames.slice(0, 3)).join('、')}等条目，创作时需先确认是否触发。`,
    `主要场景与人物关系由「${sections[0]?.label || '角色'}」「${sections[1]?.label || '场景'}」两组词条约束，新增设定应与既有条目保持口径一致。`,
    `词条可以被分集简报、剧本改写和 AI 创作直接引用；若修改了底层规则，建议同步检查已归档的剧集是否出现矛盾。`,
  ]
  const works = custom.works || [`《${world.title}》系列正片`, `${world.title} · 角色番外与设定集`]
  const tips = custom.tips || [
    `开篇优先使用已归档的${termNames[0] || '核心设定'}制造钩子，再逐步展开${tags[0] || category}这条主线。`,
    '涉及世界观的新设定先补进词条目录，再写到分集里，方便后续创作与共建时反复引用。',
  ]

  const chapters = [
    { id: 'intro', title: introTitle, type: 'text', paragraphs: intro },
    { id: 'profile', title: '基础档案', type: 'table', rows: profile },
    { id: 'rules', title: '世界规则', type: 'text', paragraphs: rules },
    { id: 'terms', title: '词条目录', type: 'terms', groups: sections },
    { id: 'works', title: '关联作品', type: 'list', items: works },
    { id: 'tips', title: '创作提示', type: 'text', paragraphs: tips },
  ]

  return {
    profile,
    introTitle,
    chapters,
    sections,
    gallery: { cover: world.cover, caption: '基础信息', index: '1/3', rows: profile.slice(0, 3) },
    outline: [
      { group: '世界设定', items: chapters.filter((item) => item.type !== 'terms').map(({ id, title }) => ({ id, label: title })) },
      { group: '词条目录', items: sections.map((section, index) => ({ id: `terms-${index}`, label: section.label })) },
    ],
    termNames,
  }
}

export const QUICK_PROMPTS = [
  { label: '认识这个世界', prompt: '用三句话带我认识这个世界，并指出最值得写成开篇的钩子。' },
  { label: '查询考据', prompt: '帮我梳理词条目录里的关键设定，指出哪些规则在创作时最容易写矛盾。' },
  { label: '创作文学小品', prompt: '基于这个世界的基础档案，写一段 200 字以内的开场片段。' },
]
