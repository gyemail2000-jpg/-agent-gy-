import React from 'react'
import { AUTHORS, BUDGETS, METHODOLOGY } from './topicAdvisor'
import { selectionFor } from './personalSelection'

const number = new Intl.NumberFormat('zh-CN')
const money = n => (n < 0 ? '−' : '') + '¥' + number.format(Math.abs(n))
const plays = n => Number((n / 10000).toFixed(2)) + ' 万'
const change = n => (n > 0 ? '+' : '') + n + '%'

function Icon({ path }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
}

export function TopicSettings({ selection: { author, budget }, onChange, busy }) {
  const budgets = BUDGETS.includes(budget) ? BUDGETS : [...BUDGETS, budget].sort((a, b) => a - b)
  return (
    <div className="pt-settings">
      <span className="pt-sample">模拟数据</span>
      <label>作者
        <select aria-label="模拟作者" value={author.id} disabled={busy} onChange={e => onChange({ authorId: e.target.value, budget })}>
          {AUTHORS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <Icon path="m6 9 6 6 6-6" />
      </label>
      <label>试制预算
        <select aria-label="试制预算" value={budget} disabled={busy} onChange={e => onChange({ authorId: author.id, budget: Number(e.target.value) })}>
          {budgets.map(value => <option key={value} value={value}>{money(value)}</option>)}
        </select>
        <Icon path="m6 9 6 6 6-6" />
      </label>
    </div>
  )
}

function Comparison({ selection: { topics, topic, author } }) {
  const [opening, other] = topic.openings
  return (
    <details className="pt-details">
      <summary>测算明细<Icon path="m6 9 6 6 6-6" /></summary>
      <div className="pt-evidence">
        <div className="pt-table-wrap">
          <table>
            <caption>首周回报对比 · {author.name}的历史平均完播率 {topic.baseline}%</caption>
            <thead><tr>
              <th>题材与同类旧作</th><th>大盘首集均播</th><th>旧作首集播放</th><th>旧作完播率</th><th>试制投入</th><th>预计总播放</th><th>预计分账</th><th>净收益</th>
            </tr></thead>
            <tbody>{topics.map(row => (
              <tr key={row.id} aria-current={row.id === topic.id}>
                <th>{row.genre}<small>《{row.work}》</small></th>
                <td>{plays(row.views)}</td><td>{plays(row.workViews)}</td><td>{row.completion}%</td>
                <td>{money(row.cost)}<small>{row.episodes} 集</small></td><td>{plays(row.estimatedViews)}</td>
                <td>{money(row.revenue)}</td><td>{money(row.net)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p><b>《{topic.title}》</b>需要 {plays(topic.breakEvenViews)} 次有效播放才能回本。若播放量比预期少 20%，首周{topic.lowNet < 0 ? '将亏损' : '净收益约为'} <b>{money(Math.abs(topic.lowNet))}</b>。</p>
        <p>本批 {topic.samples} 部{topic.genre}中，“{opening[0]}”开场的首集完播率为 {opening[1]}%，“{other[0]}”为 {other[1]}%。这个差异用于设计开场，不计入分账测算。</p>
        <p>{METHODOLOGY}回报率为净收益除以试制成本。</p>
      </div>
    </details>
  )
}

function TopicList({ topics, topic, onPick, busy }) {
  const max = Math.max(1, ...topics.map(row => Math.abs(row.net)))
  return (
    <div className="pt-options" role="group" aria-label="按首周预估净收益排序">
      <div className="pt-labels"><span>推荐顺序</span><span>首周预估净收益</span></div>
      {topics.map((row, index) => (
        <button key={row.id} type="button" aria-pressed={topic.id === row.id} disabled={busy} onClick={() => onPick(row.id)}>
          <span className="pt-order">0{index + 1}</span>
          <strong>{row.genre}</strong>
          <span className={row.net < 0 ? 'pt-loss' : 'pt-net'}>{money(row.net)}</span>
          <small>大盘第 {row.marketRank}</small>
          <span className="pt-bar" aria-hidden="true"><i style={{ width: Math.abs(row.net) / max * 100 + '%' }} /></span>
        </button>
      ))}
    </div>
  )
}

function TradeOff({ topic, topics }) {
  if (topic.net < 0) return <span className="pt-loss">预计首周亏损 {money(-topic.net)}，建议先换方向。</span>
  if (topic.lowNet < 0) return <span className="pt-loss">若播放量少于预期 20%，预计亏损 {money(-topic.lowNet)}。</span>
  const compare = topics.find(row => row.id !== topic.id && row.marketRank === 1)
    || topics.find(row => row.id !== topic.id)
  if (!compare) return <span>首周有效播放达到 {plays(topic.breakEvenViews)} 次可回本</span>
  const diff = topic.net - compare.net
  const costDiff = topic.cost - compare.cost
  return <span>比{compare.marketRank === 1 ? '大盘第一的' : ''}{compare.genre}{costDiff === 0 ? '投入相同' : (costDiff > 0 ? '多投 ' : '少投 ') + money(Math.abs(costDiff))}，预计{diff > 0 ? '多赚' : '少赚'} {money(Math.abs(diff))}</span>
}

export function TopicNote({ plan }) {
  const { topic } = selectionFor(plan.choice)
  if (!topic || plan.mode === 'followUp') return null
  return <div className="pt-note">模拟测算 · {topic.genre} · 试拍 {topic.episodes} 集 · 投入 {money(topic.cost)} · 首周预估净收益 {money(topic.net)}</div>
}

export default function PersonalTopic({ selection, onPick, onDevelop, busy }) {
  const { topic, topics, budget } = selection
  if (!topic) return <p className="pt-empty" role="status">在 {money(budget)} 以内，暂时没有可试制的方案。可以调高预算再比较。</p>
  const diff = topic.completion - topic.baseline
  const [opening, other] = topic.openings
  return (
    <>
      <div className="pt-main">
        <TopicList topics={topics} topic={topic} onPick={onPick} busy={busy} />
        <div className="pt-reading" aria-live="polite" aria-atomic="true">
          <h3>{topic.title}<span>{topic.genre}</span></h3>
          <p className="pt-hook">{topic.hook}</p>
          <dl>
            <div><dt><Icon path="M3 17l6-6 4 4 8-10m-6 0h6v6"/>火龙大盘</dt>
              <dd>首集均播 <b>{plays(topic.views)}</b>，环比 <b className="pt-accent">{change(topic.growth)}</b>。“{opening[0]}”开场比“{other[0]}”完播率高 {opening[1] - other[1]} 个百分点。</dd></div>
            <div><dt><Icon path="M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 6 0 0 1 16 0"/>你的作品</dt>
              <dd>《{topic.work}》完播率 <b>{topic.completion}%</b>，{diff ? <>{diff > 0 ? '高于' : '低于'}个人均值 <b>{Math.abs(diff)}</b> 个百分点</> : '与个人均值持平'}。</dd></div>
            <div><dt><Icon path="M8 16c0-4-3-4-3-8a7 7 0 0 1 14 0c0 4-3 4-3 8H8Zm2 4h4"/>试制建议</dt>
              <dd><b>{topic.plan}。</b>{topic.advice}</dd></div>
          </dl>
          <div className="pt-projection">
            <span>投入 <b>{money(topic.cost)}</b></span><Icon path="M3 12h18m-6-6 6 6-6 6" />
            <span>首周预估分账 <b>{money(topic.revenue)}</b></span>
            <span>回报率 <b className={topic.roi < 0 ? 'pt-loss' : 'pt-accent'}>{change(topic.roi)}</b></span>
          </div>
        </div>
      </div>
      <div className="pt-footer">
        <Comparison selection={selection} />
        <div className="pt-tradeoff"><TradeOff topic={topic} topics={topics} /></div>
        <div className="pt-actions">
          <button type="button" disabled={busy} onClick={() => onDevelop('reason')}><Icon path="M10 3c.9 6 2.6 7.8 8 9-5.4 1.2-7.1 3-8 9-.9-6-2.6-7.8-8-9 5.4-1.2 7.1-3 8-9ZM19 2v6m-3-3h6"/>AI 推演选题</button>
          <button type="button" disabled={busy} onClick={() => onDevelop('script')}>生成首集剧本<Icon path="M4 12h16m-6-6 6 6-6 6" /></button>
        </div>
      </div>
    </>
  )
}
