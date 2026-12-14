import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Browser-facing modules with no Node entry: load them as data URLs, and strip
// the cache-busting query from the data import so it resolves offline.
const load = async (name, rewrite = (s) => s) => {
  const source = rewrite(readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8'));
  return import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
};

const dataSource = readFileSync(new URL('../public/creator-hotspot-data.js', import.meta.url), 'utf8');
const dataUrl = 'data:text/javascript;base64,' + Buffer.from(dataSource).toString('base64');
const {HOTSPOT_DATA, formatHeat} = await import(dataUrl);
// Version-agnostic on purpose: the cache-busting query changes on every deploy.
const {isHotspotRequest} = await load('creator-hotspot.js', (s) =>
  s.replace(/'\.\/creator-hotspot-data\.js(\?v=\d+)?'/, JSON.stringify(dataUrl)));

test('explicit hotspot requests open the board', () => {
  for (const prompt of [
    '查热点', '看热点', '热点', '热榜', '热点榜', '有什么热点', '有哪些热点',
    '给我看看热点', '我想看热点', '最新热点', '全网热点', '选题推荐', '查选题'
  ]) assert.equal(isHotspotRequest(prompt), true, prompt);
});

test('substantive questions still go to the model', () => {
  for (const prompt of [
    '热点怎么选', '怎么蹭热点', '热点选题要注意什么', '帮我把这个热点写成剧本',
    '不要热点', '别给我热点', '最近有什么好看的漫剧', '怎么提高播放量', ''
  ]) assert.equal(isHotspotRequest(prompt), false, prompt);
});

test('dataset keeps the shape the renderer depends on', () => {
  assert.ok(HOTSPOT_DATA.categories.length >= 4);
  assert.ok(Number.isInteger(HOTSPOT_DATA.pageSize) && HOTSPOT_DATA.pageSize > 0);
  for (const category of HOTSPOT_DATA.categories) {
    assert.ok(category.key && category.name, 'category needs key and name');
    assert.ok(category.topics.length > 0, `${category.key} has no topics`);
    for (const topic of category.topics) {
      assert.equal(typeof topic.title, 'string');
      assert.ok(topic.title.length > 0 && topic.title.length <= 30, topic.title);
      assert.ok(Number.isFinite(topic.heat) && topic.heat > 0, topic.title);
      assert.ok(['new', 'up', 'hot'].includes(topic.trend), `${topic.title}: ${topic.trend}`);
      assert.ok(topic.brief && topic.brief.length <= 60, topic.title);
    }
    // Ranks must be contiguous from 1 so pagination lines up with the labels.
    assert.deepEqual(category.topics.map(t => t.rank), category.topics.map((_, i) => i + 1));
  }
});

test('heat formatting matches the product copy', () => {
  assert.equal(formatHeat(6565), '6565人想看');
  assert.equal(formatHeat(38000), '3.8w人想看');
  assert.equal(formatHeat(20000), '2w人想看');
  assert.equal(formatHeat(Number.NaN), '');
});
