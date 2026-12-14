const SOURCES = {
  chenfan: '/assets/characters/chenfan.png',
  quehou: '/assets/characters/quehou.png',
  nailong: '/assets/nailong-portrait.png',
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`角色形象加载失败：${src}`))
    image.src = src
  })
}

function isGreenScreen(r, g, b) {
  return g > 75 && g > r * 1.3 && g > b * 1.25 && g - r > 45 && g - b > 40
}

function cutout(image) {
  const source = document.createElement('canvas')
  source.width = image.naturalWidth; source.height = image.naturalHeight
  const ctx = source.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  const frame = ctx.getImageData(0, 0, source.width, source.height)
  const { data, width, height } = frame
  let minX = width, minY = height, maxX = 0, maxY = 0
  for (let i = 0; i < data.length; i += 4) {
    if (isGreenScreen(data[i], data[i + 1], data[i + 2])) { data[i + 3] = 0; continue }
    if (data[i + 3] < 24) continue
    const pixel = i / 4, x = pixel % width, y = Math.floor(pixel / width)
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  ctx.putImageData(frame, 0, 0)
  if (maxX <= minX || maxY <= minY) throw new Error('角色形象抠图失败')
  const result = document.createElement('canvas')
  result.width = maxX - minX + 1; result.height = maxY - minY + 1
  result.getContext('2d').drawImage(source, minX, minY, result.width, result.height, 0, 0, result.width, result.height)
  return result
}

let pending

export function loadFilmCharacters() {
  if (!pending) {
    pending = Promise.all([
      loadImage(SOURCES.chenfan), loadImage(SOURCES.quehou), loadImage(SOURCES.nailong),
    ]).then(([chenfan, quehou, nailong]) => ({ chenfan: cutout(chenfan), quehou: cutout(quehou), nailong }))
      .catch((error) => { pending = null; throw error })
  }
  return pending
}
