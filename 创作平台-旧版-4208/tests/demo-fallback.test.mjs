import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startLocalAgent} from '../scripts/local-agent-server.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const read = (name) => readFileSync(join(PUBLIC, name), 'utf8');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(html|js|css)$/.test(path)) out.push(path);
  }
  return out;
}

test('new demo frame assets are served and clearly labelled as non-AI', async () => {
  const {server, origin} = await startLocalAgent({provider: 'knot', knot: {agentId: 'test-agent', webKey: ''}, port: 0, databasePath: ':memory:'});
  try {
    for (const route of ['/creator-demo-frame.html', '/creator-demo-frame.js', '/creator-demo-frame.css']) {
      const response = await fetch(origin + route);
      assert.equal(response.status, 200, route + ' must be reachable');
      assert.ok((await response.text()).length > 100, route + ' must not be empty');
    }
    const html = await (await fetch(origin + '/creator-demo-frame.html')).text();
    assert.match(html, /演示模式/);
    assert.match(html, /不调用 AI/);
    assert.match(html, /chat-shell__content/);
    assert.match(html, /chat-input__action-btn--send/);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('demo frame keeps the DOM contract the injected cards rely on', () => {
  const html = read('creator-demo-frame.html');
  const js = read('creator-demo-frame.js');
  const hotspot = read('creator-hotspot.js');
  const human = read('creator-human-support.js');
  const nav = read('creator-page-navigation.js');
  // installHotspot mounts inside .ag-message-node and looks for a content host.
  assert.match(hotspot, /chat-shell__content/);
  assert.match(js, /ag-message-node/);
  assert.match(html, /chat-shell__content/);
  // Human support and navigation both listen on the SDK composer classes.
  assert.match(human, /chat-input__action-btn--send/);
  assert.match(nav, /chat-input__action-btn--send/);
  assert.match(html, /chat-input__action-btn--send/);
  assert.match(html, /chat-input-editor/);
  // The demo reports the same host protocol as the real frame.
  for (const type of ['ready', 'streaming-start', 'streaming-stop', 'creator-navigate', 'creator-demo-switch']) {
    assert.ok(js.includes(type) || html.includes(type), 'demo must speak ' + type);
  }
});

test('host falls back on knot-error or a stalled SDK, and can be switched back', () => {
  const host = read('knot-agent.js');
  assert.match(host, /creator-demo-frame\.html\?v=58/);
  assert.match(host, /knot-error/);
  assert.match(host, /creator-demo-switch/);
  assert.match(host, /forcedKnot/);
  assert.match(host, /readyTimer=setTimeout/);
  // Acceptance switch: on a logged-in machine the demo layer still needs to be reachable.
  assert.match(host, /forceDemo/);
  assert.match(host, /let mode=forceDemo\?'demo':'knot'/);
  // A pending hotspot request must survive the iframe swap.
  assert.match(host, /if\(hotspotShown\|\|wantsHotspot\)wantsHotspot=true/);
  // The fallback is auto-only: an explicit user choice is never auto-undone.
  assert.match(host, /if\(mode==='demo'\|\|forcedKnot\)return/);
});

test('real frame hides the raw browser error and reports it to the host', () => {
  const frame = read('knot-agent-frame.js');
  const css = read('knot-agent-theme.css');
  assert.match(frame, /Failed to fetch/);
  assert.match(frame, /Load failed/);
  assert.match(frame, /installErrorGuard/);
  assert.match(frame, /report\('knot-error'\)/);
  assert.match(frame, /fallback:true/);
  // The iOA login dialog is the other dead end: it must also trigger a fallback.
  assert.match(frame, /auth:login-required/);
  assert.match(frame, /用演示模式继续/);
  assert.match(css, /creator-knot-fallback/);
});

test('a board already on screen wins over the restored one', () => {
  assert.match(read('creator-hotspot.js'), /if \(board\) return;/);
});

test('every asset reference was bumped past v=57 so cached files cannot win', () => {
  const stale = walk(PUBLIC).filter(path => readFileSync(path, 'utf8').includes('v=57'));
  assert.deepEqual(stale, [], 'stale version references: ' + stale.join(', '));
  assert.match(read('index.html'), /creator-agent\.js\?v=58/);
  assert.match(read('knot-agent-frame.html'), /knot-agent-frame\.js\?v=58/);
  assert.match(read('creator-agent.js'), /knot-agent\.js\?v=58/);
});
