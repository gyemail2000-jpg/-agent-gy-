import test from 'node:test';
import assert from 'node:assert/strict';
import { isHumanSupportRequest, HUMAN_SUPPORT_URL } from '../public/creator-human-support.js';

test('explicit handoff requests bypass the LLM', () => {
  for (const text of ['人工', '人工客服', '客服', '转人工', '请帮我转人工客服，谢谢！', '我想联系人工客服', '如何联系客服', '人工客服在哪里？', ' 客服\n']) assert.equal(isHumanSupportRequest(text), true, text);
});
test('ordinary questions and declined handoffs remain with Knot', () => {
  for (const text of ['', '人工智能剧怎么上传', '客服是什么', '不要人工客服', '我不需要转人工', '无需联系客服', '怎么发布作品', '客服说我的封面不合格怎么办']) assert.equal(isHumanSupportRequest(text), false, text);
});
test('handoff targets the supplied cloud support account', () => {
  const url = new URL(HUMAN_SUPPORT_URL);
  assert.equal(url.origin, 'https://yzf.qq.com');
  assert.equal(url.pathname, '/xv/web/static/chat/index.html');
  assert.equal(url.searchParams.get('uid'), '9000918620');
  assert.equal(url.searchParams.get('c1'), '9000918620');
  assert.equal(url.searchParams.get('c5'), '用户昵称：一品钦差；qq：；账号类型：-');
});
