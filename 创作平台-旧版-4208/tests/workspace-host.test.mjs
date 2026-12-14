import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorkspaceHost } from '../public/workspace-host.js'

test('从全屏返回首页时不把工作台移入已收起的侧栏，重开后沿用原会话', () => {
  const container = {
    append(frame) { frame.parentNode = this; frame.isConnected = true },
    moveBefore(frame) { frame.parentNode = this },
  }
  const body = { ...container, classList: { contains: name => name === 'admin' } }
  const dock = { hidden: false, style: {}, parentNode: container }
  const page = { style: {} }
  const frames = []
  globalThis.currentMode = 'kairos'
  globalThis.location = new URL('http://127.0.0.1:4208/homepage?space=kairos')
  globalThis.window = new EventTarget()
  globalThis.MutationObserver = class { disconnect() {} }
  globalThis.document = {
    body,
    querySelector: selector => selector === '.ca-page' ? page : null,
    createElement(tag) {
      assert.equal(tag, 'iframe')
      const frame = { style: {} }
      frames.push(frame)
      return frame
    },
  }
  const workspace = createWorkspaceHost()
  const home = { label: '首页', path: '/homepage?space=kairos' }
  workspace.show({ dock, origin: home, changed: true })
  const [frame] = frames
  assert.equal(frame.parentNode, container)

  location.searchParams.set('tool', 'assistant')
  dock.hidden = true
  workspace.show({ dock, changed: true })
  assert.equal(frame.parentNode, body)
  assert.match(frame.style.cssText, /position:fixed/)

  location.searchParams.delete('tool')
  workspace.show({ dock, origin: home, changed: true })
  assert.equal(frame.style.display, 'none')
  assert.equal(frame.parentNode, body)

  dock.hidden = false
  workspace.show({ dock, origin: home, changed: false })
  assert.equal(frames.length, 1)
  assert.equal(frame.parentNode, container)
  assert.match(frame.style.cssText, /display:block/)
  assert.doesNotMatch(frame.style.cssText, /position:fixed/)
})
