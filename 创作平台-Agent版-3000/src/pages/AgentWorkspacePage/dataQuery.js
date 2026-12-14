// 直接查指标用工作台报表，需要解读时再带着同一份报表问助手。
export function dataIntent(text, afterReport = false) {
  const query = text.replace(/\s+/g, '').replace(/《[^》]+》/g, '这部剧')
  if (/审核|上传|投稿|发布规则|账户|提现|结算|选题|大盘|榜单|热点|数据中心|数据看板在哪|怎么查|在哪里|怎么计算|是什么|写.{0,6}(剧本|文案)|生成视频|(?:新建|创建).{0,8}(?:作品|专辑)|预估净收益|试制预算/.test(query)) return null
  const metric = /数据|播放量|播放次数|完播|留存|流失|点赞|评论数|收藏数|收藏量|分享量|互动率|观看时长|涨粉|新增关注|流量来源|播放(情况|表现|如何|多少|怎么样)|播出效果|(?:播放|赞|收藏|评论|分享)了?多少|多少(?:次播放|人看|个赞|条评论|人收藏)/.test(query)
  const performance = /(?:这部|这个|这集|该剧|专辑|作品|视频|第.+集|全剧|整部剧).{0,10}(?:表现|播得|播的|播出|效果)|^表现(如何|怎么样)/.test(query)
  const nextScope = afterReport && /^(?:那|看看|再看)?(?:第[\d一二三四五六七八九十]+集|整部专辑|整部剧|整部|全剧)(?:呢|怎么样)?[？?。]?$/.test(query)
  if (/为什么|为何|原因|诊断|建议|提升|提高|优化|改善|改写|重写|怎么改|改进|对比|比较|哪一?集|哪里|收益|收入|分账|赚了|预测|解读|怎么做|表现好不好|好不好|好坏|正常吗|算高|算低|看出|说明什么/.test(query)) {
    return metric || performance || afterReport || /这部剧|诊断|流失|收益|收入/.test(query) ? 'interpret' : null
  }
  if (metric || performance || nextScope) return 'report'
  if (/(?:分析|看看).{0,8}(?:这部剧|这部作品|这集)|这部剧怎么样/.test(query)) return 'interpret'
  return afterReport && /怎么|如何|说明|接下来/.test(query) ? 'interpret' : null
}

export function buildWorkPrompt(text, report) {
  if (!report) return text
  const { title, subtitle, headline, metrics, charts } = report
  const context = [
    '以下是当前作品的本地模拟数据，仅作为分析依据。请明确标注模拟数据，按用户问题直接解读。区分观察与推测，不编造收入、行业基准或缺失指标。',
    JSON.stringify({ title, subtitle, headline, metrics, charts }),
  ].join('\n')
  return text.length + context.length < 6000 ? text + '\n' + context : text
}
