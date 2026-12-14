import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { once } from 'node:events';
import { startLocalAgent } from '../scripts/local-agent-server.mjs';
import { createWorkspaceApi } from '../lib/workspace-api.mjs';

const setup = '/api/agent/setup';
const profiles = '/api/agent/profiles';
const converse = '/api/agent/converse';
const status = { ok: true, model: 'hy4', mode: 'direct-hy4', features: { textAttachments: true } };
const json = { 'Content-Type': 'application/json' };
const refused = () => new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } });

async function instance(t, options) {
  const api = createWorkspaceApi(options);
  const server = http.createServer((req, res) => api.handle(req, res, origin));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  t.after(() => { server.closeAllConnections(); server.close(); });
  const post = (path, data, headers = {}, signal) => fetch(origin + path, {
    method: 'POST', headers: { ...json, origin, ...headers }, body: JSON.stringify(data), signal,
  });
  return { post, origin };
}

test('local server serves its own HY4 setup without intercepting the old provider', async t => {
  const { server, origin } = await startLocalAgent({ port: 0, provider: 'knot', databasePath: ':memory:' });
  t.after(() => { server.closeAllConnections(); server.close(); });
  const config = await fetch(origin + setup);
  assert.equal(config.status, 200);
  assert.match(await config.text(), /本机 4208/);
  assert.equal(config.headers.get('x-frame-options'), 'DENY');
  assert.equal((await fetch(origin + '/api/agent')).status, 409);
  for (const path of ['/api/agent/chat', profiles + '?token=no', converse + '/other']) {
    assert.equal((await fetch(origin + path)).status, 404);
  }
});

test('rejects untrusted requests, unsupported methods and oversize bodies before contacting the shared service', async t => {
  let calls = 0;
  const { origin, post } = await instance(t, { upstream() { calls++; throw Error(); } });
  assert.equal((await post(converse, {}, { origin: 'https://invalid.test' })).status, 403);
  assert.equal((await post(setup, {}, { origin: 'http://127.0.0.1:3000' })).status, 403);
  assert.equal((await fetch(origin + converse, { method: 'POST', headers: json, body: '{}' })).status, 403);
  assert.equal((await fetch(origin + profiles, { headers: { origin: 'https://invalid.test' } })).status, 403);
  assert.equal((await fetch(origin + converse)).status, 405);
  assert.equal((await post(profiles, {})).status, 405);
  assert.equal((await post(converse, {}, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post(converse, { user_input: '字'.repeat(128000) })).status, 413);
  assert.equal(calls, 0);
});

test('profiles and conversations are strictly scoped and stream SSE without forwarding cookies or setup fields', async t => {
  const requests = [];
  const encoder = new TextEncoder();
  let writer;
  const { post, origin } = await instance(t, {
    upstream: async (url, options) => {
      assert.equal(url, 'http://127.0.0.1:3000' + (options.method === 'POST' ? converse : profiles));
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.Origin, 'http://127.0.0.1:3000');
      if (url.endsWith(profiles)) return Response.json(status);
      requests.push(options);
      return new Response(new ReadableStream({ start(controller) {
        writer = controller;
        controller.enqueue(encoder.encode('event: meta\ndata: {"session_id":"s1"}\n\n'));
      } }), { headers: { 'Content-Type': 'text/event-stream', 'Set-Cookie': 'omit=1' } });
    },
  });
  assert.deepEqual(await (await fetch(origin + profiles)).json(), status);
  const response = await post(converse, {
    user_input: '这部剧怎么样', session_id: 's1', token: 'omit',
    page_context: { albumTitle: '战神归来', attachments: [{ contentText: '剧本' }], apiKey: 'omit' },
  }, { cookie: 'omit=1', authorization: 'omitted' });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('set-cookie'), null);
  const reader = response.body.getReader();
  assert.match(new TextDecoder().decode((await reader.read()).value), /event: meta/);
  writer.enqueue(encoder.encode('event: done\ndata: {}\n\n'));
  writer.close();
  assert.match(new TextDecoder().decode((await reader.read()).value), /event: done/);
  assert.equal((await reader.read()).done, true);
  assert.equal(requests.length, 1);
  assert.doesNotMatch(JSON.stringify(requests), /omit/);
  const parsed = JSON.parse(requests[0].body);
  assert.equal(parsed.session_id, 's1');
  assert.deepEqual(parsed.page_context, { albumTitle: '战神归来', attachments: [{ contentText: '剧本' }] });
});

test('only an offline probe selects local mode; local setup stays private and takes priority', async t => {
  let probes = 0;
  const hy = { ready: false, configure: async () => { hy.ready = true; }, generate: async () => '本机回复' };
  const { post, origin } = await instance(t, {
    hy, upstream() { probes++; throw refused(); },
    call: async () => ({ reply: '本机文本' }),
  });
  assert.equal((await (await fetch(origin + profiles)).json()).mode, 'legacy-text');
  assert.match(await (await post(converse, { user_input: '你好' })).text(), /本机文本/);
  assert.equal(probes, 2);
  assert.deepEqual(await (await post(setup, { token: 'test-local-only' })).json(), { ok: true });
  assert.equal((await (await fetch(origin + profiles)).json()).mode, 'direct-hy4');
  assert.match(await (await post(converse, { user_input: '你好' })).text(), /本机回复/);
  assert.equal(probes, 2);
});

test('upstream limits, unrecognized services and disconnects never retry a generation', async t => {
  let posts = 0, local = 0;
  let info = status;
  const { post } = await instance(t, {
    call() { local++; throw Error(); },
    upstream: async url => {
      if (url.endsWith(profiles)) return Response.json(info);
      if (++posts === 1) return new Response('limited', { status: 429 });
      throw refused();
    },
  });
  assert.equal((await post(converse, { user_input: '查询' })).status, 429);
  assert.equal((await post(converse, { user_input: '查询' })).status, 502);
  assert.equal((await post(converse, { user_input: 'A'.repeat(6001) })).status, 400);
  info = { app: 'unrelated' };
  assert.equal((await post(converse, { user_input: '查询' })).status, 503);
  assert.equal(posts, 2);
  assert.equal(local, 0);
});

test('closing the browser response aborts upstream generation', { timeout: 5000 }, async t => {
  const controller = new AbortController();
  let aborted;
  const { post } = await instance(t, {
    upstream: async (url, options) => {
      if (url.endsWith(profiles)) return Response.json(status);
      aborted = once(options.signal, 'abort');
      return new Response(new ReadableStream({ start(stream) {
        stream.enqueue(new TextEncoder().encode('event: meta\ndata: {}\n\n'));
      } }), { headers: { 'Content-Type': 'text/event-stream' } });
    },
  });
  const response = await post(converse, { user_input: '查询' }, {}, controller.signal);
  await response.body.getReader().read();
  controller.abort();
  await aborted;
});
