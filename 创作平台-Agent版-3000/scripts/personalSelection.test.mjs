import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildTopicPrompt, readTopicRequest, selectionFor, topicActionText, topicFollowUp } from '../src/pages/AgentWorkspacePage/personalSelection.js'
import { AUTHORS } from '../src/pages/AgentWorkspacePage/topicAdvisor.js'

test('直接问选题和修改预算，对同一作者重新排序', () => {
  const first = readTopicRequest('预算 3,000 元，结合我过去的作品，推荐适合我的选题')
  assert.equal(selectionFor(first).topic.genre, '古风悬疑')
  for (const input of ['预算改成一千', '那1000呢', '我只有 1k 元', '换成0.1万']) {
    const changed = readTopicRequest(input, first, true)
    assert.equal(changed.budget, 1000)
    assert.equal(selectionFor(changed).topic.genre, '都市甜宠')
  }
  assert.equal(readTopicRequest('换成星野放映室看看', first, true).authorId, AUTHORS[1].id)
  assert.equal(readTopicRequest('我下一部该拍什么？').budget, 3000)
  assert.equal(readTopicRequest('什么内容有潜力，什么适合我做').budget, 3000)
  assert.equal(selectionFor(readTopicRequest('只有200元预算，帮我选题')).topic, undefined)
})

test('具体追问可以引用当前卡片，独立的查询和已有专辑不带入选题', () => {
  const choice = readTopicRequest('我下一部拍什么？')
  assert.equal(readTopicRequest('为什么推荐古风悬疑？', choice, true), null)
  assert.equal(selectionFor(topicFollowUp('为什么推荐这个题材？', choice, false).choice).topic.genre, '古风悬疑')
  assert.equal(selectionFor(topicFollowUp('按末日求生的方案写首集剧本', choice, true).choice).topic.genre, '末日求生')
  assert.equal(topicFollowUp('按这个选题写首集剧本', choice, false).mode, 'script')
  for (const text of ['查热点', '我想上传专辑', '查询当前作品的审核进度', '收入怎么提现', '我的账户需要认证吗']) {
    assert.equal(readTopicRequest(text, choice, true), null)
    assert.equal(topicFollowUp(text, choice, true), null)
  }
  assert.equal(topicFollowUp('你好', choice, false), null)
})

test('真实对话输入有选题、数据口径、创作约束，保留作者可读的问题', () => {
  const choice = { authorId: AUTHORS[1].id, budget: 3000 }
  const user = topicActionText(choice, 'script')
  const model = buildTopicPrompt(user, { choice, mode: 'script' })
  assert.match(user, /电梯停在不存在的楼层/)
  assert.doesNotMatch(user, /首集均播/)
  assert.ok(model.startsWith(user))
  assert.match(model, /首集均播176000次/)
  assert.match(model, /停电后的第七夜/)
  assert.match(model, /模拟数据/)
  assert.match(model, /投入2940元/)
  assert.match(model, /限时逃生/)
  assert.match(model, /场景一/)
  assert.doesNotMatch(model, /一纸婚书掀翻侯府/)
  assert.ok(model.length < 1200)
})
