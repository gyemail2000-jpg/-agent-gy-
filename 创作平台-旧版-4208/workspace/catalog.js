// Preserve the demo's recorded totals. Only derive episode estimates for published works.
export function platformAlbum(row) {
  const count = Math.min(200, Math.max(0, Math.trunc(Number(row.episodes) || 0)))
  const playCount = Math.max(0, Math.trunc(Number(row.plays) || 0))
  const available = playCount > 0 && ['已上架', '已下架'].includes(row.status)
  const n = available ? count || 1 : 0
  const first = parseFloat(row.rate)
  const totalWeight = n * (n + 1) / 2
  let previous = 0
  const videos = Array.from({ length: n }, (_, index) => {
    const episode = index + 1
    const total = Math.round(playCount * (episode * (2 * n - index) / 2) / totalWeight)
    const views = total - previous
    previous = total
    return {
      episode, title: row.title + ' 第' + episode + '集', views,
      ...(index === 0 && first >= 0 && first <= 100 ? {completion:first} : {}),
    }
  })
  return {
    title: row.title, albumStatus: row.status, reviewStatus: row.review,
    intro: row.intro, albumCategory: '火龙漫剧', episodes: count, videos, playCount,
    platformId: row.id, cover: row.cover,
  }
}
