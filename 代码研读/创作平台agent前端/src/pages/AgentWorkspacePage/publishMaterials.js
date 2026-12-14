import { readWorkrallyVideo } from './workrallyPreview'

function waitForMedia(video, event, timeout = 12000) {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => finish(new Error('视频画面读取超时，请重试。')), timeout)
    const onReady = () => finish()
    const onError = () => finish(new Error('无法读取视频画面，请重新生成成片。'))
    const finish = (error) => {
      window.clearTimeout(timer)
      video.removeEventListener(event, onReady)
      video.removeEventListener('error', onError)
      error ? reject(error) : resolve()
    }
    video.addEventListener(event, onReady, { once: true })
    video.addEventListener('error', onError, { once: true })
  })
}

function coverFrame(video, width, height, title, landscape = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器无法制作封面，请更换浏览器重试。')
  if (landscape) {
    ctx.save()
    ctx.filter = 'blur(26px) brightness(0.42)'
    ctx.drawImage(video, -45, -220, width + 90, height + 440)
    ctx.restore()
    const frameWidth = height * video.videoWidth / video.videoHeight
    ctx.drawImage(video, (width - frameWidth) / 2, 0, frameWidth, height)
  } else {
    ctx.drawImage(video, 0, 0, width, height)
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height * 0.45)
  shade.addColorStop(0, 'rgba(9, 28, 36, .77)')
  shade.addColorStop(1, 'rgba(9, 28, 36, 0)')
  ctx.fillStyle = shade; ctx.fillRect(0, 0, width, height * 0.45)
  ctx.fillStyle = '#e9ffff'; ctx.textAlign = 'center'
  ctx.font = `600 ${landscape ? 32 : 30}px 'PingFang SC', sans-serif`
  ctx.fillText(title.slice(0, 14), width / 2, landscape ? 62 : 77, width - 50)
  return canvas.toDataURL('image/jpeg', 0.68)
}

export async function createPublishMaterials(videoJob, workTitle = '') {
  const blob = await readWorkrallyVideo(videoJob?.result?.id)
  if (!blob?.size) throw new Error('本地成片已不可用，无法自动生成封面。请重新生成视频。')
  const rawTitle = videoJob.storyboardTitle || videoJob.title || '成片'
  const title = rawTitle.split(/[：:]/).at(-1).replace(/ · 修改版$/, '').trim().slice(0, 15) || '创意短片'
  const cameo = /×\s*奶龙/.test(rawTitle)
  const intro = workTitle === '三千庇护'
    ? cameo
      ? '永夜庇护所里，瘸猴沿诡火划线，却把自己圈住。奶龙举起亮铁片，将光反射到墙角；陈凡借着亮斑，引导运料车安全通过。'
      : '永夜庇护所里，瘸猴沿诡火划线，却把自己圈住。陈凡借亮铁片将光引过墙角，让运料车看清台阶。'
    : `${workTitle ? `《${workTitle}》` : '本片'}创意短片《${title}》，用十秒竖屏动画呈现剧本中的关键转折。`
  const video = document.createElement('video')
  video.muted = true; video.playsInline = true; video.preload = 'auto'
  const url = URL.createObjectURL(blob)
  try {
    const loaded = waitForMedia(video, 'loadedmetadata')
    video.src = url
    await loaded
    const duration = [video.duration, videoJob.result?.duration].find((value) => Number.isFinite(value) && value > 0) || 10
    const target = Math.min(duration * 0.5, Math.max(0, duration - 0.2))
    try {
      const seeked = waitForMedia(video, 'seeked', 2500)
      video.currentTime = target
      await seeked
    } catch {
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitForMedia(video, 'loadeddata')
    }
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitForMedia(video, 'loadeddata')
    return {
      title, intro,
      coverPortrait: coverFrame(video, 360, 640, title),
      coverLandscape: coverFrame(video, 960, 540, title, true),
      sourceVideoId: videoJob.result.id,
    }
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
