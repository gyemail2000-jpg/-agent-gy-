import { initialVideoRows } from '../VideoManagementPage'
import { albumChoices, findAlbum } from './albumStore'

const hasNumber = (value) => Number.isFinite(value)
const fmt = (value) => Number(value).toLocaleString('zh-CN')
const ratio = (numerator, denominator) => hasNumber(numerator) && hasNumber(denominator) && denominator > 0
  ? `${(numerator / denominator * 100).toFixed(1)}%` : '—'
const mmss = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`

const SAMPLE_EPISODE_TITLES = {
  三千庇护: ['永夜营门的第一道光', '墙角的照明死角', '把光借过线'],
  '人前不熟，人后上瘾': ['花店门口的取花线', '线外的那束花', '他当众写下名字'],
  '重生九零：小辣妻办厂记': ['小厂开张第一天', '第一笔订单', '原料涨价的考验'],
  '修仙日常小剧场·动态漫合集': ['今日修炼又出岔子'],
}

function seedFor(value) {
  return [...String(value)].reduce((hash, char) => (hash * 31 + char.codePointAt(0)) >>> 0, 17)
}

function reportEpisodes(album) {
  if (album.videos?.length) return album.videos
  if (album.albumStatus !== '已上架' && !album.playCount) return []
  const count = Math.min(100, Math.max(1, Number(album.episodes) || 3))
  const names = SAMPLE_EPISODE_TITLES[album.title] || [
    `${album.title} · 开局`, `${album.title} · 意外转折`, `${album.title} · 关键抉择`, `${album.title} · 新的线索`,
  ]
  // 有专辑总数但未录入明细时，按集分配示例播放，保留原有总量。
  return Array.from({ length: count }, (_, index) => ({
    episode: index + 1, title: names[index] || `${album.title} · 后续进展`,
    views: hasNumber(album.playCount)
      ? Math.floor(album.playCount / count) + Number(index < album.playCount % count)
      : undefined,
  }))
}

export function analysisWorks(currentTitle = '', publishedVideos = []) {
  const titles = albumChoices()
  const albums = titles.map((title) => ({ id: `album:${title}`, title, kind: 'album' }))
  const standalone = initialVideoRows.filter((item) => !item.album).map((item) => ({ id: `video:${item.title}`, title: item.title, kind: 'video' }))
  const seen = new Set(titles)
  const published = publishedVideos.filter(({ title }) => title && !seen.has(title) && seen.add(title))
    .map(({ title, sourceVideoId }) => ({ id: `published:${sourceVideoId}`, title, kind: 'published', sourceVideoId }))
  return [...published, ...albums, ...standalone].sort((a, b) => Number(b.title === currentTitle) - Number(a.title === currentTitle))
}

export function analysisEpisodes(title) {
  const album = findAlbum(title)
  if (!album) return []
  return reportEpisodes(album)
    .map(({ episode, title: name }) => ({ episode: String(episode), title: name }))
}

function episodeRecord(album, item) {
  const seed = seedFor(`${album.title}:${item.episode}`)
  const duration = 62 + seed % 28
  const views = hasNumber(item.views)
    ? item.views
    : Math.round((42000 + seedFor(album.title) % 76000) / (1 + (item.episode - 1) * 0.19) * (0.91 + seed % 15 / 100))
  const likes = hasNumber(item.likes) ? item.likes : Math.round(views * (0.031 + seed % 18 / 1000))
  const comments = hasNumber(item.comments) ? item.comments : Math.round(views * (0.0019 + seed % 11 / 10000))
  const collects = Math.round(likes * (0.21 + seed % 9 / 100))
  const shares = Math.round(likes * (0.08 + seed % 6 / 100))
  const follows = Math.round(views * (0.0022 + seed % 7 / 10000))
  const completion = hasNumber(item.completion) ? item.completion : Math.max(41, 68 - (item.episode - 1) * 4 + seed % 7)
  return {
    ...item, duration, views, likes, comments, collects, shares, follows, completion,
    avgWatch: Math.round(duration * (completion + 6) / 100),
    early: seed % 9,
  }
}

function albumSeries(album) {
  return reportEpisodes(album).map((item) => episodeRecord(album, item))
}

const weeklyShare = (seed) => 0.18 + seed % 9 / 100

function dailyTrend(cumulative, seed) {
  const total = Math.round(cumulative * weeklyShare(seed))
  const weights = [0.11, 0.13, 0.12, 0.15, 0.17, 0.18, 0.14].map((base, index) => base * (0.88 + (seed >> index & 7) / 24))
  const sum = weights.reduce((a, b) => a + b, 0)
  return ['12/06', '12/07', '12/08', '12/09', '12/10', '12/11', '12/12']
    .map((label, index) => ({ label, value: Math.round(total * weights[index] / sum) }))
}

function traffic(seed) {
  const recommend = 52 + seed % 17
  const search = 12 + seed % 9
  const follow = 9 + seed % 7
  return [
    { label: '推荐流', value: recommend },
    { label: '搜索', value: search },
    { label: '关注页', value: follow },
    { label: '主页与其他', value: 100 - recommend - search - follow },
  ]
}

function retentionCurve(completion, early = 0) {
  const gap = 100 - completion
  const at3 = Math.round(100 - gap * (0.38 + early / 100))
  const at10 = Math.round(at3 - gap * 0.22)
  const at30 = Math.round(at10 - gap * 0.18)
  return [
    { label: '开场', value: 100 },
    { label: '第 3 秒', value: at3 },
    { label: '第 10 秒', value: at10 },
    { label: '第 30 秒', value: at30 },
    { label: '看完', value: completion },
  ]
}

function biggestDrop(curve) {
  const names = ['开场 0–3 秒', '3–10 秒', '10–30 秒', '30 秒至结尾']
  return curve.slice(1).map((point, index) => ({ name: names[index], value: curve[index].value - point.value }))
    .reduce((top, item) => item.value > top.value ? item : top)
}

function delta(value, baseline) {
  if (!baseline) return undefined
  const change = Math.round((value / baseline - 1) * 1000) / 10
  return Math.abs(change) < 0.1 ? '与专辑均值持平' : `较均值 ${change > 0 ? '+' : ''}${change.toFixed(1)}%`
}

function storySuggestion(title, scene = '') {
  if (/三千庇护/.test(title)) return /墙角|光/.test(scene)
    ? '把诡火、铁片与台阶的位置关系拍清楚，让光斑先照到缺口，再给解释台词。'
    : '开头用营门的照明死角建立危险，结尾用车轮安全通过兑现「借光」的结果。'
  if (/人前不熟/.test(title)) return '先建立花店取花线的规则，再让错拿的花束越线；规则越清楚，认领的反差越成立。'
  if (/婚书|侯府/.test(title)) return '开头先展示米和灶火只够一锅，再让碗越线，改婚契的选择才有因果。'
  if (/九零|办厂|商/.test(title)) return '先给订单或成本的具体压力，再展示解决动作，不只靠旁白交代逆袭。'
  return '用可见的道具或行动交代人物目标，转折前先立规则，结尾让选择产生看得见的结果。'
}

export function buildDataReport({ title, scope, episode }) {
  if (scope === 'published' || scope === 'standalone') {
    const video = scope === 'standalone' ? initialVideoRows.find((item) => item.title === title) : null
    if (scope === 'standalone' && !video) return null
    const pseudo = { title, episode: 1, views: video?.play, likes: video?.like, comments: video?.comment }
    const record = episodeRecord({ title }, pseudo)
    const seed = seedFor(title)
    const curve = retentionCurve(record.completion, record.early)
    const drop = biggestDrop(curve)
    const weekly = dailyTrend(record.views, seed)
    const weekViews = weekly.reduce((sum, point) => sum + point.value, 0)
    return {
      title, scope: 'video', badge: '累计 + 近 7 天',
      subtitle: video ? '独立视频' : '本地发布作品',
      headline: `累计播放 ${fmt(record.views)}，近 7 天新增 ${fmt(weekViews)}，完播率 ${record.completion}%，平均观看 ${mmss(record.avgWatch)}；${drop.name}流失最多（${drop.value} 个百分点）。`,
      metrics: [
        { label: '累计播放', value: fmt(record.views), delta: `近 7 天 +${fmt(weekViews)}` },
        { label: '点赞', value: fmt(record.likes), delta: `点赞率 ${ratio(record.likes, record.views)}` },
        { label: '评论', value: fmt(record.comments), delta: `评论率 ${ratio(record.comments, record.views)}` },
        { label: '完播率', value: `${record.completion}%`, delta: `第 3 秒留存 ${curve[1].value}%` },
        { label: '平均观看', value: mmss(record.avgWatch), delta: `时长 ${mmss(record.duration)}` },
        { label: '互动率', value: ratio(record.likes + record.comments + record.collects + record.shares, record.views), delta: `收藏 ${fmt(record.collects)} · 分享 ${fmt(record.shares)}` },
      ],
      charts: [
        { title: '近 7 天播放', unit: '次', points: weekly },
        { title: '观看留存', unit: '%', points: curve },
        { title: '流量来源', unit: '%', kind: 'share', points: traffic(seed) },
      ],
      sections: [
        { title: '表现观察', items: [
          `点赞率 ${ratio(record.likes, record.views)}，评论率 ${ratio(record.comments, record.views)}，收藏 ${fmt(record.collects)} 次、分享 ${fmt(record.shares)} 次；互动健康，但分享偏低。`,
          `新增关注 ${fmt(record.follows)} 人，关注转化 ${ratio(record.follows, record.views)}；建议在结尾加一句明确的追更引导。`,
        ] },
        { title: '内容判断', items: [
          storySuggestion(title),
          `${drop.name}流失 ${drop.value} 个百分点，是最大流失段；若冲突在第 5 秒后才出现，可把关键动作提前。`,
        ] },
        { title: '下一步', items: [
          '剪两个开场版本，分别测试「直接抛冲突」和「先给结果再回溯」，对比 3 秒留存。',
          '把结尾的追更引导固定为一句短台词，连续三集后再看关注转化变化。',
        ] },
      ],
    }
  }
  const album = findAlbum(title)
  if (!album) return null
  const series = albumSeries(album)
  if (!series.length) return {
    title, scope: 'album', subtitle: album.albumStatus || '暂无数据',
    headline: '这部作品还没有播出记录。上架并产生播放后，再来查看播放、互动和完播表现。',
    metrics: [], charts: [], sections: [],
  }
  const seed = seedFor(title)
  const single = series.length === 1
  const trendSeed = (item) => single ? seed : seed + Number(item.episode)
  const totalViews = series.reduce((sum, item) => sum + item.views, 0)
  const totalLikes = series.reduce((sum, item) => sum + item.likes, 0)
  const totalComments = series.reduce((sum, item) => sum + item.comments, 0)
  const totalCollects = series.reduce((sum, item) => sum + item.collects, 0)
  const totalShares = series.reduce((sum, item) => sum + item.shares, 0)
  const totalFollows = series.reduce((sum, item) => sum + item.follows, 0)
  const avgView = Math.round(totalViews / series.length)
  const avgCompletion = Math.round(series.reduce((sum, item) => sum + item.completion, 0) / series.length)
  const avgWatch = Math.round(series.reduce((sum, item) => sum + item.avgWatch, 0) / series.length)

  if (scope === 'video' || single) {
    const current = scope === 'video' ? series.find((item) => String(item.episode) === String(episode)) : series[0]
    if (!current) return null
    const previous = series.find((item) => item.episode === current.episode - 1)
    const best = series.reduce((top, item) => item.completion > top.completion ? item : top)
    const curve = retentionCurve(current.completion, current.early)
    const drop = biggestDrop(curve)
    const weekly = dailyTrend(current.views, trendSeed(current))
    const weekViews = weekly.reduce((sum, point) => sum + point.value, 0)
    return {
      title: scope === 'album' ? title : `第 ${current.episode} 集 · ${current.title || '正片'}`,
      scope, badge: scope === 'album' ? '整部专辑' : '本集',
      subtitle: `${scope === 'album' ? '共 1 集' : '《' + title + '》'} · 时长 ${mmss(current.duration)}`,
      headline: `累计播放 ${fmt(current.views)}（近 7 天 +${fmt(weekViews)}），完播率 ${current.completion}%，平均观看 ${mmss(current.avgWatch)}；${drop.name}流失最多。`,
      metrics: [
        { label: '累计播放', value: fmt(current.views), delta: single ? `近 7 天 +${fmt(weekViews)}` : delta(current.views, avgView) },
        { label: '点赞', value: fmt(current.likes), delta: `点赞率 ${ratio(current.likes, current.views)}` },
        { label: '评论', value: fmt(current.comments), delta: `评论率 ${ratio(current.comments, current.views)}` },
        { label: '完播率', value: `${current.completion}%`, delta: single ? `第 3 秒留存 ${curve[1].value}%` : `专辑均值 ${avgCompletion}%` },
        { label: '平均观看', value: mmss(current.avgWatch), delta: `时长 ${mmss(current.duration)}` },
        { label: '互动率', value: ratio(current.likes + current.comments + current.collects + current.shares, current.views), delta: `收藏 ${fmt(current.collects)} · 分享 ${fmt(current.shares)}` },
      ],
      charts: [
        { title: '观看留存', unit: '%', points: curve },
        { title: '流量来源', unit: '%', kind: 'share', points: traffic(trendSeed(current)) },
        { title: '近 7 天播放', unit: '次', points: weekly },
      ],
      sections: [
        { title: '表现观察', items: single ? [
          `新增关注 ${fmt(current.follows)} 人，关注转化率 ${ratio(current.follows, current.views)}。`,
          `目前只有 1 集，可用本集的完播率和关注转化率作为后续分集的对比基准。`,
        ] : [
          previous
            ? `相较第 ${previous.episode} 集的 ${fmt(previous.views)} 次播放，本集${current.views >= previous.views ? '增长' : '回落'} ${Math.abs((current.views / previous.views - 1) * 100).toFixed(1)}%；同步核对两集发布时间与封面差异。`
            : '这是首集，缺少前集对比；可把本集作为后续分集的播放基准。',
          best.episode === current.episode
            ? `本集是全专辑完播率最高的一集（${best.completion}%），开场结构可复用到后续分集。`
            : `全专辑完播率最高的是第 ${best.episode} 集（${best.completion}%），可参考它的开场结构。`,
        ] },
        { title: '留存与节奏', items: [
          `第 3 秒留存 ${curve[1].value}%，第 10 秒 ${curve[2].value}%，第 30 秒 ${curve[3].value}%，看完 ${current.completion}%；${drop.name}流失 ${drop.value} 个百分点，是最大流失段。`,
          `平均观看 ${mmss(current.avgWatch)}，占单集时长 ${ratio(current.avgWatch, current.duration)}。`,
        ] },
        { title: '内容与节奏', items: [storySuggestion(title, current.title)] },
        { title: '下一步', items: [
          `先只改${drop.name}对应的片段，其余镜头不动，便于对比留存变化。`,
          '结尾补一句追更引导，并观察下一集的关注转化是否提升。',
        ] },
      ],
    }
  }

  const peak = series.reduce((top, item) => item.views > top.views ? item : top)
  const weakest = series.reduce((low, item) => item.completion <= low.completion ? item : low)
  const change = series[0].views > 0 ? (series.at(-1).views / series[0].views - 1) * 100 : 0
  const bestCompletion = series.reduce((best, item) => item.completion > best.completion ? item : best)
  const trends = series.map((item) => dailyTrend(item.views, trendSeed(item)))
  const weekly = trends[0].map(({ label }, index) => ({
    label, value: trends.reduce((sum, trend) => sum + trend[index].value, 0),
  }))
  const weekViews = weekly.reduce((sum, point) => sum + point.value, 0)
  const cumulative = hasNumber(album.playCount) ? Math.max(album.playCount, totalViews) : totalViews
  return {
    title: album.title, scope: 'album', badge: '累计 + 近 7 天',
    subtitle: `${series.length} 集 · 单集时长约 ${mmss(avgWatch + 20)} · 近 7 天播放 ${fmt(weekViews)}`,
    headline: `累计播放 ${fmt(cumulative)}，近 7 天新增 ${fmt(weekViews)}，平均完播率 ${avgCompletion}%；第 ${peak.episode} 集《${peak.title}》播放最高，末集较首集${change >= 0 ? '增长' : '回落'} ${Math.abs(change).toFixed(1)}%。`,
    metrics: [
      { label: '累计播放', value: fmt(cumulative), delta: `近 7 天 +${fmt(weekViews)} · 日均 ${fmt(Math.round(weekViews / 7))}` },
      { label: '平均完播率', value: `${avgCompletion}%`, delta: `最高第 ${bestCompletion.episode} 集` },
      { label: '平均观看', value: mmss(avgWatch), delta: `单集时长约 ${mmss(avgWatch + 20)}` },
      { label: '点赞合计', value: fmt(totalLikes), delta: `点赞率 ${ratio(totalLikes, totalViews)}` },
      { label: '评论合计', value: fmt(totalComments), delta: `评论率 ${ratio(totalComments, totalViews)}` },
      { label: '新增关注', value: fmt(totalFollows), delta: `关注转化 ${ratio(totalFollows, totalViews)}` },
    ],
    charts: [
      { title: '分集播放走势', unit: '次', points: series.map((item) => ({ label: `第 ${item.episode} 集`, value: item.views })) },
      { title: '近 7 天播放', unit: '次', points: weekly },
      { title: '流量来源', unit: '%', kind: 'share', points: traffic(seed) },
    ],
    sections: [
      { title: '整体表现', items: [
        `第 ${peak.episode} 集播放最高（${fmt(peak.views)}），第 ${weakest.episode} 集完播率最低（${weakest.completion}%）；播放高不等于留存好，两项要分开看。`,
        `收藏 ${fmt(totalCollects)} 次、分享 ${fmt(totalShares)} 次，分享率 ${ratio(totalShares, totalViews)} 偏低，传播更多依赖推荐流。`,
      ] },
      { title: '分集走势', items: [
        `首集 ${fmt(series[0].views)} 次 → 末集 ${fmt(series.at(-1).views)} 次，整体${change >= 0 ? '上升' : '下滑'} ${Math.abs(change).toFixed(1)}%；若下滑集中在某一集，优先检查该集开头是否承接上一集悬念。`,
        `第 ${weakest.episode} 集《${weakest.title}》平均观看 ${mmss(weakest.avgWatch)}，可在中段前补一个明确的小目标，减少跳失。`,
      ] },
      { title: '流量与互动', items: [
        '推荐流是主要入口；搜索与关注页占比偏低，说明片名关键词和追更习惯还有提升空间。',
        `评论率 ${ratio(totalComments, totalViews)}，可在结尾抛一个可回答的问题，把观看转成讨论。`,
      ] },
      { title: '优先行动', items: [
        `先改第 ${weakest.episode} 集的开场：${storySuggestion(title, weakest.title)}`,
        '把第 1 集作为引流入口，在片尾明确指向高完播的那一集，减少新观众的选择成本。',
        '连续两周保持相近发布时间，再对比推荐流占比和完播率是否同步变化。',
      ] },
    ],
  }
}
