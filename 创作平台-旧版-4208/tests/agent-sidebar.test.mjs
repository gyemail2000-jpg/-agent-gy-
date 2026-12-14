import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const read = (name) => readFileSync(join(PUBLIC, name), 'utf8');

test('wide panel spans from the left navigation to the viewport edge', () => {
  const css = read('creator-agent.css');
  assert.match(css, /left:min\(176px,12vw\)/);
  assert.match(css, /:host\(\[data-size=wide\]\) section\{[^}]*width:auto[^}]*bottom:0/);
  assert.doesNotMatch(css, /width:min\(920px,64vw\)/);
});

test('wide panel has a conversation sidebar and a capability view', () => {
  const css = read('creator-agent.css');
  for (const selector of ['.agent-body', '.agent-content', '.agent-sidebar', '.agent-sidebar__list', '.agent-skills__grid', '.agent-view', '.sidebar-toggle']) {
    assert.ok(css.includes(selector), 'missing style ' + selector);
  }
  assert.match(css, /:host\(\[data-size=wide\]\) \.agent-sidebar\{display:flex\}/);
  assert.match(css, /:host\(\[data-sidebar=closed\]\) \.agent-sidebar\{display:none\}/);
});

test('shell template contains the sidebar structure and closes its wrappers', () => {
  const js = read('creator-agent.js');
  for (const marker of ['agent-sidebar__fold', 'data-side="new"', 'data-side="skills"', 'data-side="saved"', 'data-side="auto"', 'data-side="memory"', 'data-side="guide"', 'agent-sidebar__list', 'agent-view__head', 'sidebar-toggle']) {
    assert.ok(js.includes(marker), 'missing template marker ' + marker);
  }
  assert.ok(js.includes('</div></div></section>'), 'agent-body / agent-content must be closed');
});

test('capability library stays interactive, but history is owned by the frame', () => {
  const js = read('creator-agent.js');
  assert.match(js, /const SKILLS=\[/);
  assert.match(js, /const PLACEHOLDERS=\{/);
  for (const fn of ['startSession', 'selectSession', 'openSkills', 'openPlaceholder', 'renderHistory', 'refreshHistory']) {
    assert.ok(js.includes(fn), 'missing behaviour ' + fn);
  }
  assert.match(js, /creator-agent-command/);
  assert.match(js, /creator-agent-sessions/);
  // The shell must not manufacture a second conversation list any more.
  assert.doesNotMatch(js, /DEFAULT_HISTORY|creator-agent-sessions-v1|saveSessions/);
  assert.match(js, /暂无历史会话/);
});

test('host forwards sidebar commands into whichever chat frame is active', () => {
  const host = read('knot-agent.js');
  assert.match(host, /panel\.querySelector\('\.agent-content'\)\|\|panel/);
  assert.match(host, /addEventListener\('creator-agent-command'/);
  assert.match(host, /creator-session-title/);
  assert.match(host, /postMessage\(\{type:'creator-chat-command',action,text\},originFor\(\)\)/);
});

test('both chat frames accept sidebar commands and report their session list', () => {
  const demo = read('creator-demo-frame.js');
  assert.match(demo, /isHotspotRequest/);
  assert.match(demo, /action === 'ask'/);
  assert.match(demo, /action === 'open-session'/);
  assert.match(demo, /creator-session-list/);
  assert.match(demo, /source: 'demo'/);
  const knot = read('knot-agent-frame.js');
  assert.match(knot, /action==='ask'/);
  assert.match(knot, /askAgent\(document/);
  assert.match(knot, /collectHistory/);
  assert.match(knot, /creator-session-list/);
});

test('history has a single entry point: the left sidebar', () => {
  const host = read('knot-agent.js');
  assert.doesNotMatch(host, /\['history','历史会话'/);
  assert.match(host, /creator-agent-sessions/);
  const shell = read('creator-agent.js');
  assert.match(shell, /command\('open-session',item\.title\)/);
  assert.match(shell, /command\('refresh-history'\)/);
  assert.doesNotMatch(shell, /查看全部历史/);
  const frame = read('knot-agent-frame.js');
  assert.match(frame, /ag-conversation-history__btn/);
  assert.match(frame, /搜索历史会话/);
});

test('large panels keep the conversation and hotspot board readable', () => {
  assert.match(read('creator-demo-frame.css'), /max-width: 1120px/);
  assert.match(read('knot-agent-theme.css'), /max-width:1120px/);
  assert.match(read('index.html'), /creator-agent\.js\?v=58/);
});

test('SDK bridge tracing and the demo acceptance switch are opt-in only', () => {
  const host = read('knot-agent.js');
  assert.match(host, /new URLSearchParams\(location\.search\)\.has\('debug'\)/);
  assert.match(host, /new URLSearchParams\(location\.search\)\.get\('demo'\)==='1'/);
  const frame = read('knot-agent-frame.js');
  assert.match(frame, /const DEBUG=new URLSearchParams\(location\.search\)\.has\('debug'\)/);
  assert.match(frame, /if\(!DEBUG\)return/);
  assert.match(frame, /debugLog\('OPEN-SESSION: '/);
});
