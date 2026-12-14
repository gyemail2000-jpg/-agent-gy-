import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildWorkPrompt, dataIntent } from '../src/pages/AgentWorkspacePage/dataQuery.js'
import { buildMessages } from './hy4-context.mjs'

test('作品、专辑和分集查数使用工作台报表', () => {
  for (const text of ['这部剧数据怎么样', '帮我分析一下这部剧的数据', '这部剧有多少人看', '查看作品的数据情况', '数据分析', '分析当前作品的数据', '这集表现如何？', '近 7 天播放量', '《战神归来：雨夜接妻女回家》完播率多少', '第 2 集点赞多少']) {
    assert.equal(dataIntent(text), 'report', text)
  }
  assert.equal(dataIntent('那第二集呢？', true), 'report')
  assert.equal(dataIntent('那第二集呢？'), null)
})

test('不接管其他工作台流程', () => {
  for (const text of ['查热点', '为什么预估净收益这么高？', '用以往数据推荐选题', '数据中心在哪里', '怎么查询收益数据', '帮我查审核进度', '帮我写一段高完播剧本', '下一部拍什么？', '生成视频']) {
    assert.equal(dataIntent(text), null, text)
  }
})

test('解读数据时，模型可读到标注为模拟的作品指标和图表，页面建议不当作事实', () => {
  const text = '这部剧为什么流失，怎么提升完播率？'
  assert.equal(dataIntent(text), 'interpret')
  assert.equal(dataIntent('那怎么改？', true), 'interpret')
  assert.equal(dataIntent('这部剧数据怎么样，有哪些改进建议？'), 'interpret')
  const report = { title: '示例专辑', metrics: [{ label: '累计播放', value: '6,420' }], charts: [{ title: '观看留存', points: [{ label: '看完', value: 70 }] }], sections: [{ title: '建议文案' }] }
  const message = buildWorkPrompt(text, report)
  const input = JSON.parse(buildMessages({ message }).at(-1).content).message
  for (const part of [text, report.title, '模拟数据', '6,420', '观看留存', '70']) assert.ok(input.includes(part), part)
  assert.ok(!input.includes('建议文案'))
  assert.equal(buildWorkPrompt(text, null), text)
  const long = '问'.repeat(5900)
  assert.equal(buildWorkPrompt(long, report), long)
})
