import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rankingContext } from '../public/center-ranking.js'
import { asksAboutPage, pagePrompt } from '../workspace/page-reference.js'
import { buildMessages } from '../lib/workspace/hy4-context.mjs'

const ranking = (query = '') => ({
  ...rankingContext({ pathname: '/homepage', search: '?space=kairos&tool=hot' + query }),
  kind: 'ranking',
})
const question = '这个榜单哪些对我有价值'
const info = {
  personal: true, budget: 3000, work: '人前不熟，人后上瘾',
  author: { name: '示例作者', works: [{ title: '往期作品', genre: '爱情', completion: 72, views: 1800, private: '未公开资料' }] },
}

test('从榜单侧栏提问时传入当前条目和作者依据，同时保留单独的作品查数入口', () => {
  const page = ranking()
  assert.equal(asksAboutPage(page, question), true)
  assert.equal(asksAboutPage(page, '这部剧数据怎么样'), false)
  assert.equal(asksAboutPage(page, '结合左侧和这部剧分析'), true)
  assert.equal(asksAboutPage(null, question), false)
  const message = pagePrompt(question, page, info)
  const input = JSON.parse(buildMessages({ message, page: { currentStep: page.label, topicRank: null } }).at(-1).content)
  assert.equal(input.currentStep, '火龙题材综合榜')
  assert.equal(input.topicRank, undefined)
  const data = JSON.parse(input.message.split('\n').at(-1))
  assert.match(data.displayed, /第5名.*先婚后爱.*3,620/)
  assert.equal(data.selectedWork, info.work)
  assert.equal(data.author.history[0].首集完播率, '72%')
  assert.doesNotMatch(input.message, /未公开资料/)
})

test('更换筛选后按新榜回答，无需个性化时不提交作者历史或已选作品', () => {
  const page = ranking('&board=3&genre=1')
  const query = '左侧榜单前两部是什么？'
  const prompt = pagePrompt(query, page, { ...info, personal: false })
  assert.match(prompt, /火龙热播榜 · 古风/)
  assert.match(prompt, /花笺错.*长街递帖人/)
  assert.doesNotMatch(prompt, /综合榜|6,850|人前不熟|示例作者|往期作品/)
  assert.equal(pagePrompt(query, null, info), query)
})

test('页面参考不会截断作者的原始请求或超过服务端限制', () => {
  const page = ranking()
  for (const n of [4600, 5000, 5999, 6000]) {
    const request = '问'.repeat(n)
    const prompt = pagePrompt(request, page, info)
    assert.ok(prompt.startsWith(request))
    assert.ok(prompt.length <= 6000)
    assert.doesNotThrow(() => buildMessages({ message: prompt }))
  }
})
