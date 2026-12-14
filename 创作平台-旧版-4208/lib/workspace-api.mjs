import { pipeline } from 'node:stream/promises';
import { createHy4, ServiceError } from './workspace/hy4-client.mjs';
import { readJSON } from './workspace/hy4-setup.mjs';
import { localChat } from './workspace/local-creator-agent.mjs';

const peer = 'http://127.0.0.1:3000';
const profiles = '/api/agent/profiles';
const converse = '/api/agent/converse';
const setup = '/api/agent/setup';
const maxBytes = 384000;

function reply(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(text);
}

// Never copy request headers, arbitrary targets or setup credentials into the shared service.
async function conversationBody(req) {
  const { user_input, page_context, session_id, profile, scene_key, brand_name } = await readJSON(req, maxBytes);
  if (typeof user_input !== 'string' || !user_input.trim() || user_input.length > 6000) {
    throw new ServiceError('请发送 1 到 6000 字的消息。');
  }
  return JSON.stringify({ user_input, page_context, session_id, profile, scene_key, brand_name },
    (key, value) => /^(authorization|cookie|set-cookie|api[_-]?key|(?:access[_-]?)?token|secret)$/i.test(key) ? undefined : value);
}

// Keep independent HY4 credentials and sessions in this process only. Existing providers
// continue serving their original endpoints and do not donate credentials to port 3000.
export function createWorkspaceApi({ hy = createHy4({ token: '' }), upstream = fetch, call } = {}) {
  const local = localChat({ absent: async () => true, hy, call });
  const handles = path => path === setup || path === profiles || path === converse;
  async function handle(req, res, origin) {
    const path = req.url;
    const post = req.method === 'POST';
    if (!handles(path)) return reply(res, 404, '接口不存在');
    if (req.headers.host !== new URL(origin).host ||
        ((post || req.headers.origin) && req.headers.origin !== origin) ||
        ['same-site', 'cross-site'].includes(req.headers['sec-fetch-site'])) {
      return reply(res, 403, '仅支持本机同源请求');
    }
    if (post ? path === profiles : req.method !== 'GET' || path === converse) return reply(res, 405, '不支持此请求方式');
    if (post && req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return reply(res, 415, '请使用 JSON');
    if (Number(req.headers['content-length']) > (path === setup ? 4096 : maxBytes)) return reply(res, 413, '请求内容过长');

    const localOnly = () => local(req, res, () => reply(res, 404, '接口不存在'));
    if (path === setup || hy.ready) return localOnly();

    const abort = new AbortController();
    res.once('close', () => abort.abort());
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(105000)]);
    try {
      // Verify the loopback service before sending any work or attachments. Only a
      // refused *probe* can select the offline path. Never retry an attempted generation.
      let probe;
      try {
        probe = await upstream(peer + profiles, {
          headers: { Origin: peer }, redirect: 'error',
          signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
        });
      } catch (error) {
        if (error.cause?.code === 'ECONNREFUSED' && !signal.aborted) return localOnly();
        throw error;
      }
      if (!probe.ok) {
        await probe.body?.cancel();
        return reply(res, probe.status, '无法获取创作助手状态，请稍后重试。');
      }
      const info = await probe.json();
      if (info.model !== 'hy4' || !['direct-hy4', 'legacy-text'].includes(info.mode)) {
        return reply(res, 503, '未找到兼容的创作服务。请在本机 /api/agent/setup 连接 HY4。');
      }
      if (path === profiles) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: info.ok, model: info.model, mode: info.mode, features: info.features }));
        return;
      }

      const body = await conversationBody(req);
      const response = await upstream(peer + converse, {
        method: 'POST', redirect: 'error', signal, body,
        headers: { Origin: peer, 'Content-Type': 'application/json' },
      });
      if (!response.ok || !response.body || !/^text\/event-stream\b/i.test(response.headers.get('content-type') || '')) {
        await response.body?.cancel();
        return reply(res, response.ok ? 502 : response.status, response.status === 429 ? '请求达到上限，请稍后重试。' : '创作服务暂不可用。');
      }
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' });
      await pipeline(response.body, res, { signal });
    } catch (error) {
      if (res.destroyed) return;
      if (res.headersSent) return res.destroy();
      if (error instanceof ServiceError) return reply(res, 400, error.message);
      if (signal.aborted || error.name === 'TimeoutError') return reply(res, 504, '创作服务响应超时。');
      reply(res, 502, '创作服务暂不可用。可在本机 /api/agent/setup 连接 HY4。');
    }
  }
  return { handles, handle };
}
