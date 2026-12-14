import http from 'node:http'
import path from 'node:path'
import fs from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=fileURLToPath(new URL('../../sites/',import.meta.url))
const mime={js:'application/javascript',css:'text/css',json:'application/json',html:'text/html',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',webm:'video/webm',mp4:'video/mp4',woff2:'font/woff2'}
for(const [port,slug] of [[15300,'huolong-agent-3000'],[15420,'huolong-studio-4208']]){
const dist=path.join(root,slug,'dist')
const app=(await import(pathToFileURL(path.join(dist,'server/index.js')).href)).default
const base='http://127.0.0.1:'+port
const client=path.join(dist,'client')
http.createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,base).pathname)
  if(req.headers.host!=='127.0.0.1:'+port||req.method!=='GET'){res.writeHead(403);res.end();return}
  const file=path.resolve(client,'.'+pathname)
  if(file.startsWith(client+path.sep)&&(await fs.stat(file).catch(()=>null))?.isFile()){
   res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream'})
   res.end(await fs.readFile(file));return
  }
  const resp=await app.fetch(new Request(base+req.url),{})
  res.writeHead(resp.status,Object.fromEntries(resp.headers));res.end(Buffer.from(await resp.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Local '+base))
}

