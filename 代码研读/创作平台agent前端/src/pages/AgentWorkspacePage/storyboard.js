const SCENE_HEADING = /^\s*(?:#{1,6}\s+|[-*]\s+)?(?:\*\*)?((?:镜头|分镜|场景)\s*[一二三四五六七八九十\d]+|开场|开头|转折|中段|收尾|结尾)(?:\s*[｜|]\s*([^*。:：\n]+))?[。:：、.．]?(?:\*\*)?\s*/
const NON_SCENE = /^(?:原创|改编示例|联动创意剧本|角色客串|保留这|创作说明|对外使用|非官方)/
const plain = (text) => text.replace(/\*\*|`/g, '').trim()

export const VIDEO_SPEC = { width: 540, height: 960, ratio: '9:16', duration: 10 }

export function fitShotsToDuration(shots, duration = VIDEO_SPEC.duration) {
  if (!shots.length) return shots
  const total = shots.reduce((sum, shot) => sum + (shot.duration || 1), 0)
  const raw = shots.map((shot) => (shot.duration || 1) / total * duration)
  const seconds = raw.map((value) => Math.max(1, Math.floor(value)))
  let spare = duration - seconds.reduce((sum, value) => sum + value, 0)
  const order = raw.map((value, index) => ({ index, fraction: value - Math.floor(value) })).sort((a, b) => b.fraction - a.fraction)
  for (let step = 0; spare > 0 && order.length; spare--, step++) seconds[order[step % order.length].index]++
  for (let step = 0; spare < 0; spare++) {
    const longest = seconds.indexOf(Math.max(...seconds))
    if (seconds[longest] > 1) seconds[longest]--
  }
  return shots.map((shot, index) => ({ ...shot, duration: seconds[index] }))
}

export function reviseFilmShots(shots) {
  if (shots.length < 2) return fitShotsToDuration(shots)
  const highlight = shots.findIndex((shot) => Number(shot.number) === 2)
  const focus = highlight >= 0 ? highlight : Math.floor(shots.length / 2)
  const adjusted = shots.map((shot, index) => ({ ...shot, duration: index === focus ? shot.duration + 3 : Math.max(1, shot.duration - 1) }))
  return fitShotsToDuration(adjusted)
}

export function buildStoryboard(script, workTitle = '') {
  const title = plain(script.match(/^\s*#{1,6}\s+(.+)$/m)?.[1] || (workTitle ? `《${workTitle}》分镜` : '创意分镜'))
  const scenes = []
  let current
  for (const line of script.split('\n')) {
    const heading = line.match(SCENE_HEADING)
    if (heading) {
      current = { title: plain(heading[2] || heading[1]).replace(/[。:：]+$/, ''), body: line.slice(heading[0].length) }
      scenes.push(current)
    } else if (line.trim() && current) {
      const lineText = plain(line.replace(/^\s*#{1,6}\s+/, ''))
      if (NON_SCENE.test(lineText) || /^\s*#/.test(line)) current = null
      else current.body += ` ${lineText}`
    }
  }
  const outlined = scenes.filter(({ body }) => body.trim())
  const material = outlined.length ? outlined : script.split(/\n\s*\n/)
    .map((text) => plain(text)).filter((text) => text && !text.startsWith('#') && !NON_SCENE.test(text) && text.length >= 12)
    .map((body, index) => ({ body, title: `镜头 ${index + 1}` }))

  const shots = material.slice(0, 6).map((scene, index) => {
    const body = plain(scene.body).replace(/\s+/g, ' ')
    const dialogue = body.match(/[:：]\s*(?:「([^」]+)」|“([^”]+)”)/) || body.match(/「([^」]+)」|“([^”]+)”/)
    const visual = body.replace(/「[^」]+」|“[^”]+”/g, '').replace(/[:：][。；]/g, '。').slice(0, 280)
    return {
      id: `shot-${index + 1}`, number: String(index + 1).padStart(2, '0'), title: scene.title.slice(0, 45), visual: visual || body,
      dialogue: (dialogue?.[1] || dialogue?.[2] || '').slice(0, 70), duration: index === 1 ? 4 : 3,
    }
  })
  return { title, workTitle, shots: fitShotsToDuration(shots) }
}

export function createScriptReply(text, workTitle) {
  const storyboard = buildStoryboard(text, workTitle)
  return storyboard.shots.length ? { text, card: 'topic-script', storyboard, title: storyboard.title, target: workTitle } : { text }
}

export function restoreVideoWorkflow(message) {
  if (message?.card === 'workrally-video' && message.videoJob?.status === 'running') {
    return { ...message, videoJob: { ...message.videoJob, status: 'failed', error: '生成已中断，可以重新生成。' } }
  }
  if (message?.role !== 'assistant' || message.card || typeof message.text !== 'string') return message
  const workTitle = message.text.match(/^###\s*《([^》]+)》/m)?.[1]
  if (!workTitle || !/\*\*(?:原创联动草稿|原创番外|改编示例 · 非原剧)/.test(message.text)) return message
  return { ...message, ...createScriptReply(message.text, workTitle) }
}

export const videoLength = (shots) => shots.reduce((total, shot) => total + shot.duration, 0)
export const videoTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
