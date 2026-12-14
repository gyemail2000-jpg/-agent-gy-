import fs from 'node:fs/promises'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url))
for(const [port,site] of [[3000,'huolong-agent-3000'],[4208,'huolong-studio-4208']]){
  const dist=path.resolve(here,'../../sites',site,'dist'),client=path.join(dist,'client')
  const temp=await fs.mkdtemp(path.join(here,'package-'+port+'-'))
  const name='huolong-local-'+port
  const dest=path.join(temp,name)
  await fs.mkdir(dest)
  const cfg={page:port===4208?'/homepage?space=kairos':'/',assets:'https://'+site+'.yummywang.chatgpt.site',files:[],media:[]}
  const files=await fs.readdir(client,{recursive:true,withFileTypes:true})
  for(const f of files){
    if(!f.isFile()||f.name===name+'.zip')continue
    const src=path.join(f.parentPath,f.name),rel=path.relative(client,src)
    if(!/\.(html|js|css|json|svg|png|jpg|jpeg|webp|webm|gif|mp4|ico|woff2?|ttf|pdf)$/i.test(rel)||rel.startsWith('..'))throw Error('Unexpected file '+rel)
    if(/\.(jpe?g|webp|png|mp4|webm)$/i.test(rel)&&(await fs.stat(src)).size>64000){cfg.media.push(rel);continue}
    const to=path.join(dest,'public',rel)
    await fs.mkdir(path.dirname(to),{recursive:true})
    await fs.copyFile(src,to)
    cfg.files.push(rel)
  }
  await fs.writeFile(path.join(dest,'static.json'),JSON.stringify(cfg))
  await fs.copyFile(path.join(dist,'server/index.js'),path.join(dest,'app.mjs'))
  await fs.copyFile(path.join(here,'start.mjs'),path.join(dest,'start.mjs'))
  await fs.writeFile(path.join(dest,'start.command'),'#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nif ! command -v node >/dev/null; then echo "请先安装 Node.js 20 或更高版本"; exit 1; fi\nexec node ./start.mjs\n',{mode:0o755})
  await fs.writeFile(path.join(dest,'start.cmd'),'@echo off\r\ncd /d "%~dp0"\r\nnode start.mjs\r\nif errorlevel 1 pause\r\n')
  await fs.writeFile(path.join(dest,'使用说明.txt'),[
    '火龙创作 AI 本机版 '+port,
    '需要 Node.js 20 或更新版本，以及能访问 TokenLink 的网络与个人 HY4 权限。',
    '解压整个文件夹。Mac 打开 start.command，Windows 打开 start.cmd，或在解压目录执行 node start.mjs。',
    '浏览器会打开本机页面。点击「连接 AI」，只在本机页面填写完整的 TokenLink API Key。',
    '仅监听 127.0.0.1 的随机端口。本机服务将验证请求、提问和必要上下文直接发至 TokenLink。密钥不写入文件或浏览器存储，断开或刷新后清除。',
    '大图和视频来自公开演示站。使用模拟素材，不要上传未获授权的内容。演示站的历史对话不会自动转到本机版。',
    '保持终端窗口打开，结束体验时先断开，再按 Ctrl+C 停止服务。'
  ].join('\n'))
  const bytes=execFileSync('/usr/bin/zip',['-X','-q','-r','-',name],{cwd:temp,maxBuffer:24000000})
  await fs.writeFile(path.join(client,name+'.zip'),bytes)
  console.log(port,'local kit',bytes.length,'bytes',cfg.files.length,'local',cfg.media.length,'public media',dest)
}
