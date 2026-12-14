import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AUTHORS, BUDGETS, recommendTopics } from '../src/pages/AgentWorkspacePage/topicAdvisor.js'

test('同一大盘下，不同作者推荐不同新作', () => {
  const rankings = AUTHORS.map(({ id }) => recommendTopics({ authorId: id, budget: 3000 }))
  const toMarket = results => results
    .map(({ marketRank, views, growth, id }) => ({ marketRank, views, growth, id }))
    .sort((a, b) => a.marketRank - b.marketRank)
  for (const results of rankings) assert.deepEqual(toMarket(results), toMarket(rankings[0]))
  assert.deepEqual(rankings.map(([top]) => top.genre), ['古风悬疑', '末日求生', '都市甜宠'])
  assert.equal(rankings[0][0].marketRank, 2)
  assert.equal(rankings[0][0].growth, 24)
})

test('同一作者缩小预算时切换题材，放宽预算时无需花完', () => {
  const options = budget => recommendTopics({ authorId: AUTHORS[0].id, budget })
  const [small] = options(1000)
  const [medium] = options(2000)
  const [normal] = options(3000)
  const [large] = options(6000)
  assert.equal(small.genre, '都市甜宠')
  assert.equal(small.episodes, 1)
  assert.equal(medium.genre, small.genre)
  assert.equal(medium.episodes, 3)
  assert.equal(normal.genre, '古风悬疑')
  assert.equal(large.episodes, 5)
  assert.ok(large.cost < 6000)
  assert.equal(options(6000).find(x => x.genre === '末日求生').episodes, 3)
  assert.deepEqual(options(0), [])
  assert.deepEqual(options(500), [small])
})

test('金额按首周有效播放推算，保留亏损风险', () => {
  const [top] = recommendTopics()
  // 首集 (15.5万 + 14.5万) / 2 × 72 / 60 = 18万，三集按 80% 续看。
  assert.equal(top.estimatedViews, 180000 + 144000 + 115200)
  assert.equal(top.revenue, 4392)
  assert.equal(top.cost, 2210)
  assert.equal(top.breakEvenViews, 221000)
  assert.equal(top.net, 2182)
  assert.equal(top.roi, 99)
  assert.ok(recommendTopics({ authorId: AUTHORS[1].id, budget: 1000 }).some(x => x.net < 0))
})

test('每个推荐均能回溯至作者历史，按预算内预计净收益排列', () => {
  for (const { id, works } of AUTHORS) {
    for (const budget of [...BUDGETS, 2100, 2800, 5100]) {
      const results = recommendTopics({ authorId: id, budget })
      assert.equal(new Set(results.map(x => x.id)).size, 3)
      for (const [index, row] of results.entries()) {
        const past = works.find(x => x.genre === row.genre)
        assert.equal(row.work, past.title)
        assert.equal(row.completion, past.completion)
        assert.equal(row.baseline, works.reduce((sum, x) => sum + x.completion, 0) / works.length)
        assert.ok(row.cost <= budget)
        assert.equal(row.net, row.revenue - row.cost)
        assert.ok(row.lowNet < row.net && row.net < row.highNet)
        if (index) assert.ok(row.net <= results[index - 1].net)
      }
    }
  }
})
