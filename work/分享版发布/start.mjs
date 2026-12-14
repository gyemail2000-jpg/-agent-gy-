// 火龙本机演示。仅监听本机，密钥由当前页面提交，只发送至 TokenLink。
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import app from './app.mjs'

if(Number(process.versions.node.split('.')[0])<20){
  console.error('需要 Node.js 20 或更新版本。')
  process.exit(1)
}
const config=JSON.parse(await readFile(new URL('./static.json',import.meta.url),'utf8'))
const mime={js:'application/javascript; charset=utf-8',css:'text/css',json:'application/json',html:'text/html; charset=utf-8',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',webm:'video/webm',mp4:'video/mp4',woff2:'font/woff2'}
const files=new Set(config.files),media=new Set(config.media)
let base
const server=http.createServer(async(req,res)=>{
  const end=(code,body='')=>{res.writeHead(code);res.end(body)}
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"frame-ancestors 'self'; connect-src 'self' blob: data:; form-action 'self'; base-uri 'self'")
  res.setHeader('Cache-Control','no-store')
  try{
    if(!base||req.headers.host!==base.slice(7)||!req.url.startsWith('/')||req.url.startsWith('//'))return end(403)
    const url=new URL(req.url,base)
    if(url.origin!==base)return end(403)
    const pathname=decodeURIComponent(url.pathname)
    if(!['POST','GET','HEAD'].includes(req.method))return end(405)
    if(req.method==='POST'&&(req.headers.origin!==base||!pathname.startsWith('/api/')))return end(403)
    const name=pathname.slice(1)
    // Only redirect large, public images and clips from this specific demo. Never forward request headers or queries.
    if(media.has(name)){
      res.setHeader('Location',config.assets+'/'+name.split('/').map(encodeURIComponent).join('/'))
      return end(302)
    }
    if(files.has(name)){
      const bytes=await readFile(new URL('./public/'+name.split('/').map(encodeURIComponent).join('/'),import.meta.url))
      res.setHeader('Content-Type',mime[name.split('.').pop()]||'application/octet-stream')
      return end(200,bytes)
    }
    let body
    if(req.method==='POST'){
      const buffers=[]
      let size=0
      for await(const data of req){size+=data.length;if(size>500000)return end(413);buffers.push(data)}
      body=Buffer.concat(buffers)
    }
    const result=await app.fetch(new Request(url,{method:req.method,headers:{origin:req.headers.origin||'','content-type':req.headers['content-type']||''},body}),{})
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  }catch{end(500,'Local request failed')}
})
server.on('error',()=>{console.error('启动失败，请确认允许监听本机端口。');process.exitCode=1})
server.listen(0,'127.0.0.1',()=>{
  base='http://127.0.0.1:'+server.address().port
  const link=base+config.page+'#connect-hy4'
  console.log('在浏览器中打开 '+link+'  请保持本窗口打开。按 Ctrl+C 停止。')
  if(process.argv.includes('--no-open'))return
  const [program,args]=process.platform==='win32'?['rundll32.exe',['url.dll,FileProtocolHandler',link]]:process.platform==='darwin'?['open',[link]]:['xdg-open',[link]]
  execFile(program,args,err=>{if(err)console.log('请手动打开上方链接。')})
})
