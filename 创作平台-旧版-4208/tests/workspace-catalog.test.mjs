import test from 'node:test'
import assert from 'node:assert/strict'
import { platformAlbum } from '../workspace/catalog.js'

test('4208 本地专辑分集数、播放合计和首集完播与原看板一致', () => {
  const row = { id: 'kairos-demo-3', title: '毛茸茸的伙伴', status: '已上架', plays: 117, episodes: 5, rate: '41.55%' }
  const mapped = platformAlbum(row)
  assert.deepEqual(mapped.videos.map(v => v.episode), [1, 2, 3, 4, 5])
  assert.equal(mapped.videos[0].completion, 41.55)
  assert.equal(mapped.videos.reduce((sum, v) => sum + v.views, 0), row.plays)
  assert.equal(mapped.platformId, row.id)
  assert.equal(mapped.albumStatus, row.status)
})

test('不为未发布或没有播放记录的作品生成分集消费数据', () => {
  for (const status of ['草稿', '待上架', '审核中']) {
    assert.deepEqual(platformAlbum({ status, episodes: 2, plays: 10 }).videos, [])
  }
  assert.deepEqual(platformAlbum({ status: '已上架', episodes: 5, plays: 0 }).videos, [])
})
