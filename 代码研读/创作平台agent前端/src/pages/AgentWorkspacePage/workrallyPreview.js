import { VIDEO_SPEC, videoLength, fitShotsToDuration, reviseFilmShots } from './storyboard.js'
import { drawFilmFrame } from './filmScenes.js'
import { loadFilmCharacters } from './characterAssets.js'

const DB_NAME = 'creator-workrally-previews'
const STORE = 'videos'

async function accessVideo(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      const request = operation(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
      transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

export const readWorkrallyVideo = (id) => accessVideo('readonly', (store) => store.get(id))
export const dropWorkrallyVideo = (id) => accessVideo('readwrite', (store) => store.delete(id))

function record({ storyboard, shots, characters, refined, signal, onProgress }) {
  const canvas = document.createElement('canvas')
  canvas.width = refined ? 720 : VIDEO_SPEC.width
  canvas.height = refined ? 1280 : VIDEO_SPEC.height
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx?.scale(canvas.width / VIDEO_SPEC.width, canvas.height / VIDEO_SPEC.height)
  const mime = globalThis.MediaRecorder && ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find((type) => MediaRecorder.isTypeSupported(type))
  if (!ctx || !canvas.captureStream || !mime) throw new Error('当前浏览器不支持本地视频生成，请用较新的 Chrome、Edge 或 Safari 重试。')

  const duration = videoLength(shots)
  drawFilmFrame(ctx, storyboard, shots[0], 0, 0, characters, refined)
  const stream = canvas.captureStream(24)
  const chunks = []
  return new Promise((resolve, reject) => {
    let recorder
    let frame
    let lastProgress = -1
    let shotIndex = 0
    let shotStart = 0
    const release = () => {
      cancelAnimationFrame(frame)
      signal?.removeEventListener('abort', abort)
      stream.getTracks().forEach((track) => track.stop())
    }
    const abort = () => {
      if (recorder?.state === 'recording') recorder.stop()
      release()
      reject(new DOMException('生成已取消', 'AbortError'))
    }
    try {
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: refined ? 2600000 : 1100000 })
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data) }
      recorder.onerror = () => { release(); reject(new Error('浏览器录制失败，请重试。')) }
      recorder.onstop = () => {
        release()
        const blob = new Blob(chunks, { type: recorder.mimeType || mime })
        if (!blob.size) reject(new Error('没有生成可播放的视频，请重试。'))
        else resolve(blob)
      }
      if (signal?.aborted) { abort(); return }
      signal?.addEventListener('abort', abort, { once: true })
      recorder.start()
      const started = performance.now()
      const draw = (now) => {
        try {
          const elapsed = Math.min(duration, Math.max(0, (now - started) / 1000))
          while (shotIndex < shots.length - 1 && elapsed >= shotStart + shots[shotIndex].duration) {
            shotStart += shots[shotIndex++].duration
          }
          drawFilmFrame(ctx, storyboard, shots[shotIndex], elapsed - shotStart, elapsed, characters, refined)
          const progress = Math.min(98, Math.floor(elapsed / duration * 98 / 5) * 5)
          if (progress !== lastProgress) { lastProgress = progress; onProgress(progress) }
          if (elapsed >= duration) recorder.stop()
          else frame = requestAnimationFrame(draw)
        } catch (error) {
          if (recorder.state === 'recording') recorder.stop()
          release()
          reject(error)
        }
      }
      frame = requestAnimationFrame(draw)
    } catch (error) { release(); reject(error) }
  })
}

export async function generateLocalFilm({ jobId, storyboard, shots, refined = false }, { signal, onProgress = () => {} } = {}) {
  if (!jobId || !shots.length) throw new Error('当前剧本没有可用的内容，请先生成剧本。')
  const filmShots = refined ? reviseFilmShots(shots) : fitShotsToDuration(shots, VIDEO_SPEC.duration)
  const characters = await loadFilmCharacters()
  signal?.throwIfAborted()
  const blob = await record({ storyboard, shots: filmShots, characters, refined, signal, onProgress })
  signal?.throwIfAborted()
  await accessVideo('readwrite', (store) => store.put(blob, jobId))
  if (signal?.aborted) { await dropWorkrallyVideo(jobId); signal.throwIfAborted() }
  return { id: jobId, duration: videoLength(filmShots), size: blob.size, mimeType: blob.type, source: 'local-animation',
    width: refined ? 720 : VIDEO_SPEC.width, height: refined ? 1280 : VIDEO_SPEC.height, refined }
}
