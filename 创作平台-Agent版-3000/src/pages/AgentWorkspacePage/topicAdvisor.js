// 选题演示使用独立的模拟快照。作品名用于对照，数据不写入作品库或结算记录。
export const AUTHORS = [
  {
    id: 'juan', name: '卷卷宝',
    works: [
      { genre: '古风悬疑', title: '一纸婚书掀翻侯府', completion: 72, views: 145000 },
      { genre: '都市甜宠', title: '人前不熟，人后上瘾', completion: 60, views: 124000 },
      { genre: '末日求生', title: '末世第一天，我先囤超市', completion: 48, views: 166000 },
    ],
  },
  {
    id: 'star', name: '星野放映室',
    works: [
      { genre: '古风悬疑', title: '夜半鸣冤鼓', completion: 45, views: 96000 },
      { genre: '都市甜宠', title: '晚风送达', completion: 54, views: 112000 },
      { genre: '末日求生', title: '停电后的第七夜', completion: 75, views: 172000 },
    ],
  },
  {
    id: 'orange', name: '橘子剧场',
    works: [
      { genre: '古风悬疑', title: '深宫旧簿', completion: 55, views: 119000 },
      { genre: '都市甜宠', title: '合租男友今天转正', completion: 77, views: 157000 },
      { genre: '末日求生', title: '重启避难所', completion: 57, views: 132000 },
    ],
  },
]

export const BUDGETS = [1000, 3000, 6000]

// 按上新批次对比已播满 7 天的作品，每部只取首集，排除不同集数带来的口径差异。
const TOPICS = [
  {
    id: 'wedding', genre: '古风悬疑', title: '嫁衣里的求救信',
    hook: '女裁缝在新娘的嫁衣里认出亡母独有的针脚。拆开夹层，里面缝着明天的日期。',
    openings: [['旧物藏密', 68], ['交代身世', 59]],
    current: { starts: 31000000, titles: 200 },
    previous: { starts: 24000000, titles: 192 },
    strength: '沿用你擅长的证物翻案', risk: '先用一个物证讲清悬念，少铺人物关系',
    plans: [
      [1, 980, '绣房独角戏', '用针脚特写代替婚宴群戏，先测观众是否追问日期。'],
      [3, 2210, '复用绣房布景', '一件嫁衣拆出三条线索，把预算留给针脚特写。'],
      [5, 3500, '绣房与祠堂双场景', '前三集共用绣房，揭晓针脚来历时再切祠堂。'],
    ],
  },
  {
    id: 'flowers', genre: '都市甜宠', title: '给前任的婚礼送花',
    hook: '花店老板娘接到前任的婚礼订单。送花当天，新娘席卡上写的却是她的名字。',
    openings: [['意外重逢', 64], ['回忆初恋', 57]],
    current: { starts: 26800000, titles: 200 },
    previous: { starts: 25000000, titles: 200 },
    strength: '用你熟悉的恋人误会推动重逢', risk: '开场就亮出席卡，缩短回忆铺垫',
    plans: [
      [1, 410, '花店双人戏', '用一通电话和一张席卡交代婚礼，省去外景。'],
      [3, 1410, '花店单场景', '用三张订单揭开误会，复用同一套花店布景。'],
      [5, 2350, '双人对手戏', '前四集留在花店，第五集再揭开婚礼现场。'],
    ],
  },
  {
    id: 'lift', genre: '末日求生', title: '电梯停在不存在的楼层',
    hook: '全城断电，唯一运行的电梯每晚只救一人。今晚开门，里面站着昨天失踪的自己。',
    openings: [['限时逃生', 71], ['灾变全景', 61]],
    current: { starts: 44000000, titles: 250 },
    previous: { starts: 35200000, titles: 220 },
    strength: '延续你擅长的限时求生叙事', risk: '先验证密室悬念，暂缓大场面投入',
    plans: [
      [1, 1000, '电梯内景', '用广播声交代灾情，省下城市灾变镜头。'],
      [3, 2940, '电梯密室戏', '每次开门换一条求生规则，复用电梯内景。'],
      [5, 4580, '电梯与走廊双场景', '复用电梯模型，只在关键楼层增加走廊场景。'],
    ],
  },
]

const PAYOUT_PER_THOUSAND = 10
const NEXT_EPISODE_RATE = 0.8
export const METHODOLOGY = '大盘比较近两批各 7 天上新的作品，均看首周首集有效播放。取题材均播与作者同类旧作首集播放的均值，乘以该作完播率与作者平均完播率之比。假设每集有 80% 的观众续看，按每千次有效播放分账 10 元估算首周收入。扣除试制成本，按预算内各题材净收益从高到低推荐。全部为模拟值。'

function estimate([episodes, cost, setting, advice], firstViews) {
  const total = firstViews * (1 - NEXT_EPISODE_RATE ** episodes) / (1 - NEXT_EPISODE_RATE)
  const estimatedViews = Math.round(total)
  const payout = estimatedViews / 1000 * PAYOUT_PER_THOUSAND
  const revenue = Math.round(payout)
  const net = revenue - cost
  return {
    episodes, plan: setting + '，试拍 ' + episodes + ' 集', advice,
    estimatedViews, cost, revenue, net, roi: Math.round(net / cost * 100),
    breakEvenViews: Math.ceil(cost * 1000 / PAYOUT_PER_THOUSAND),
    lowNet: Math.round(payout * 0.8) - cost, highNet: Math.round(payout * 1.2) - cost,
  }
}

const marketAverage = batch => batch.starts / batch.titles
const market = TOPICS.map(topic => ({
  ...topic, views: marketAverage(topic.current),
})).sort((a, b) => b.views - a.views)

export function recommendTopics({ authorId, budget = 3000 } = {}) {
  const { works } = AUTHORS.find(author => author.id === authorId) ?? AUTHORS[0]
  const limit = Number.isFinite(budget) ? budget : 3000
  const baseline = works.reduce((sum, work) => sum + work.completion, 0) / works.length
  return market.flatMap((topic, index) => {
    const { id, genre, title, hook, views } = topic
    const past = works.find(work => work.genre === genre)
    const firstViews = (views + past.views) / 2 * past.completion / baseline
    // 预算是上限。追加集数的分账如果覆盖不了增量成本，就保留较小的试制方案。
    const [best] = topic.plans.filter(([, cost]) => cost <= limit)
      .map(plan => estimate(plan, firstViews))
      .sort((a, b) => b.net - a.net || a.cost - b.cost)
    if (!best) return []
    return {
      id, genre, title, hook, marketRank: index + 1, views,
      samples: topic.current.titles, openings: topic.openings,
      growth: Number(((views / marketAverage(topic.previous) - 1) * 100).toFixed(1)),
      work: past.title, workViews: past.views, completion: past.completion, baseline,
      fit: past.completion > baseline ? topic.strength : topic.risk,
      ...best,
    }
  }).sort((a, b) => b.net - a.net || b.roi - a.roi)
}
