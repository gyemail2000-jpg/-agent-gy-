import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The module is browser-facing and has no Node entry, so load it as text.
const source = readFileSync(new URL('../public/creator-page-navigation.js', import.meta.url), 'utf8');
const {detectNavigation} = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

test('explicit "where do I do X" questions open the matching page', () => {
  for (const prompt of ['怎么传', '怎么上传作品', '如何发布视频', '在哪投稿', '我要发布', '打开发布', '去投稿'])
    assert.equal(detectNavigation(prompt), 'upload', prompt);
  for (const prompt of ['收益在哪看', '怎么提现', '哪里看结算', '打开收益管理'])
    assert.equal(detectNavigation(prompt), 'income', prompt);
  for (const prompt of ['怎么看数据', '播放量在哪看', '打开数据管理'])
    assert.equal(detectNavigation(prompt), 'data', prompt);
  for (const prompt of ['怎么管理作品', '我的作品在哪', '打开内容管理'])
    assert.equal(detectNavigation(prompt), 'content', prompt);
});

test('knowledge questions stay in the conversation', () => {
  // These mention a target word but ask for a rule, a reason or an improvement.
  for (const prompt of [
    '怎么提高播放量', '如何提升收益', '封面标题有什么规范', '发布规范是什么',
    '为什么我的作品被限流', '审核不通过怎么申诉', '收益比例是多少', '结算要多久',
    '发布需要什么资格', '能不能发布长视频',
    // A wish word appearing after the topic is still a knowledge question.
    '发布要注意什么', '上传有哪些要求', '投稿和发布的区别'
  ]) assert.equal(detectNavigation(prompt), '', prompt);
});

test('refusals, empty input and overlong text never navigate', () => {
  for (const prompt of ['不要跳转', '别打开发布', '不用进入数据', '', '   ', null, undefined])
    assert.equal(detectNavigation(prompt), '');
  assert.equal(detectNavigation('怎么上传' + '啊'.repeat(60)), '');
});

test('a bare topic word without intent does not navigate', () => {
  // Mentioning "收益" or "发布" alone is not a request to move the page.
  for (const prompt of ['收益', '发布', '数据', '我的作品很好'])
    assert.equal(detectNavigation(prompt), '', prompt);
});
