#!/usr/bin/env node
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'node_modules', '.bin', 'workrally')
const OUTPUT = path.join(ROOT, 'public', 'assets', 'films')
const run = promisify(execFile)

const PROMPT = '《三千庇护》联动短番《把光借过线》，10 秒 9:16 竖屏动画：永夜营地，诡火摇曳。瘸猴沿诡火光边撒白灰划线，一不留神把自己也圈进去，郑重说「我画地为牢啊，少爷」；陈凡穿深炭蓝长风衣、胸口浮着淡青色领主面板光纹，指着墙角说运木料的车看不见台阶。奶龙捡起亮铁片照鼻尖的白灰，意外把诡火反射到墙角，照出两级湿台阶。陈凡把铁片卡进墙缝，车轮沿着亮起来的台阶安全拐弯，瘸猴擦掉脚边的白线重新沿路边划。严格保持第一张参考图的陈凡、第二张参考图的瘸猴、第三张参考图的奶龙的人物长相与服装一致。电影感冷蓝夜色与暖橙诡火对比，缓慢推镜，轻微镜头运动，片尾字幕「我画的是路啊，少爷」，无水印。'

function parseJson(text) {
  const clean = String(text || '').trim()
  for (const char of ['{', '[']) {
    let from = clean.indexOf(char)
    while (from >= 0) {
      try { return JSON.parse(clean.slice(from)) } catch { from = clean.indexOf(char, from + 1) }
    }
  }
  return null
}

async function workrally(args) {
  try {
    const env = { ...process.env, WORKRALLY_CONFIG_DIR: path.join(ROOT, '.workrally'), WORKRALLY_NO_UPDATE_CHECK: '1' }
    if (env.WORKRALLY_API_KEY && !env.WORKRALLY_API_KEY.startsWith('zmcp_')) delete env.WORKRALLY_API_KEY
    const { stdout } = await run(CLI, [...args, '-o', 'json'], {
      cwd: ROOT, maxBuffer: 20 * 1024 * 1024, env,
    })
    return parseJson(stdout) ?? { raw: stdout.trim() }
  } catch (error) {
    const detail = [error.stderr, error.stdout, error.message].filter(Boolean).join('\n').trim()
    throw new Error(`WorkRally ${args.slice(0, 3).join(' ')} 调用失败：${detail}`)
  }
}

const pick = (value, keys) => {
  if (!value || typeof value !== 'object') return undefined
  for (const key of keys) if (value[key]) return value[key]
  for (const nested of ['data', 'result', 'asset', 'output']) {
    const found = pick(value[nested], keys)
    if (found) return found
  }
  if (Array.isArray(value)) for (const item of value) { const found = pick(item, keys); if (found) return found }
  return undefined
}

function selectModels(models) {
  const providers = (models.subject_to_video_providers || []).filter((item) => {
    const durations = item.duration_options || []
    const values = durations.map((value) => Number(typeof value === 'object' ? value.value ?? value.duration : value))
    return values.includes(10) && item.can_upload_image && item.max_image_count >= 3
  })
  return providers.find((item) => item.is_recommend) || providers[0]
}

async function main() {
  console.log('读取 WorkRally 视频模型…')
  const models = await workrally(['generate', 'video-models'])
  const model = selectModels(models)
  if (!model?.provider) throw new Error('WorkRally 未返回支持 10 秒且可参考三张角色图的视频模型。')
  const projects = await workrally(['project', 'list'])
  const projectId = projects.project_list?.[0]?.project_id
  if (!projectId) throw new Error('WorkRally 中没有可用项目，角色图片无法入媒资库。')

  const files = [
    path.join(ROOT, 'public/assets/characters/chenfan.png'),
    path.join(ROOT, 'public/assets/characters/quehou.png'),
    path.join(ROOT, 'public/assets/nailong-portrait.png'),
  ]
  const urls = []
  for (const file of files) {
    console.log(`上传角色形象：${path.basename(file)}`)
    const uploaded = await workrally(['upload', file])
    const url = pick(uploaded, ['url', 'cdn_url', 'file_url', 'download_url'])
    if (typeof url !== 'string') throw new Error(`未取得角色形象的官方媒资 URL：${path.basename(file)}`)
    await workrally(['asset', 'create', '--url', url, '--project-id', projectId, '--name', path.basename(file)])
    urls.push(url)
  }

  const args = ['generate', 'video', '--prompt', PROMPT, '--model', String(model.provider),
    '--mode', 'SubjectToVideo', '--duration', '10', '--aspect-ratio', '9:16', '--name', '三千庇护_把光借过线_10s', '--poll']
  args.push('--reference-assets', JSON.stringify(urls.map((url) => ({ type: 'image', url }))))

  console.log(`提交 WorkRally 10 秒成片（${model.label || model.provider} · SubjectToVideo）…`)
  const generated = await workrally(args)
  if (generated.state === 5 || generated.state === 6) {
    throw new Error(`WorkRally 任务 ${generated.task_id || ''} 生成失败：${generated.error_message || generated.state_desc || '平台未提供详细原因'}`)
  }
  const assetId = pick(generated, ['asset_id', 'material_id', 'output_asset_id'])
  if (!assetId) throw new Error(`WorkRally 未返回成片素材：${JSON.stringify(generated).slice(0, 400)}`)
  console.log('下载 WorkRally 成片…')
  await workrally(['download', String(assetId), '-d', OUTPUT])
  console.log(`完成：${OUTPUT}`)
}

main().catch((error) => { console.error(error.message); process.exitCode = 1 })
