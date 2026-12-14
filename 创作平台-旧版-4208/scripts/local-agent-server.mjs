import http from 'node:http';
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { handleAgent } from '../lib/hy-agent.mjs';
import { handleDifyAgent } from '../lib/dify-agent.mjs';
import { handleWorldCoauthor } from '../lib/world-coauthor.mjs';
import { handleCreatorPlan } from '../lib/creator-plan.mjs';
import { createWorkspaceApi } from '../lib/workspace-api.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const publicRoot = path.join(project, 'public');
const assetRoot = path.join(project, 'dist/assets');
const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.mp4':'video/mp4','.pdf':'application/pdf'};
const inside = (file, root) => file === root || file.startsWith(root + path.sep);

// Local-only adapter. Hosted requests continue to use Sites authentication.
export async function startLocalAgent({key, port=4208, databasePath, fetcher=fetch, provider='hy', knot={}, dify={}}={}) {
  if (!['hy','knot','dify'].includes(provider)) throw new Error('不支持的 Agent 服务。');
  if (provider==='hy' && !key?.trim()) throw new Error('请先输入 API Token。');
  const knotIds={agentId:String(knot.agentId||'').trim(),webKey:String(knot.webKey||'').trim()};
  if ([knotIds.agentId,knotIds.webKey].some(value=>value.length>512||/[\s<>]/.test(value))) throw new Error('Knot 标识格式无效。');
  // Another provider must not expose the saved Knot identifiers to the page.
  const knotConfig=provider==='knot'?{enabled:true,...knotIds}:{enabled:false,agentId:'',webKey:''};
  const difyConfig={apiKey:String(dify.apiKey||'').trim(),baseUrl:String(dify.baseUrl||'').trim()};
  if (provider==='dify' && !difyConfig.apiKey) throw new Error('请先配置 Dify API Key。');
  if (difyConfig.apiKey.length>256 || (difyConfig.apiKey && /[\s<>]/.test(difyConfig.apiKey))) throw new Error('Dify API Key 格式无效。');
  if (difyConfig.baseUrl && !/^https?:\/\/[^\s<>]+$/.test(difyConfig.baseUrl)) throw new Error('Dify 接口地址无效。');
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('端口无效。');
  databasePath ??= path.join(project, '.sites-runtime/local-agent.sqlite');
  if (databasePath !== ':memory:') await fs.mkdir(path.dirname(databasePath), {recursive:true});
  const sql = new DatabaseSync(databasePath);
  sql.exec(`CREATE TABLE IF NOT EXISTS agent_requests(id TEXT PRIMARY KEY,user_hash TEXT NOT NULL,created_at INTEGER NOT NULL,day TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS agent_requests_day ON agent_requests(day);
    CREATE INDEX IF NOT EXISTS agent_requests_user_time ON agent_requests(user_hash,created_at);`);
  sql.prepare('DELETE FROM agent_requests WHERE created_at < ?').run(Date.now()-7*86400000);
  const env = {HY_API_KEY:key,HY_DAILY_LIMIT:'100',AGENT_DAILY_LIMIT:'100',DIFY_API_KEY:difyConfig.apiKey,DIFY_API_BASE:difyConfig.baseUrl,DIFY_SESSIONS:new Map(),DB:{prepare(query){return {bind(...args){return {async run(){return {meta:{changes:sql.prepare(query).run(...args).changes}};}};}};}}};
  const workspaceApi = createWorkspaceApi();
  let origin;
  const server = http.createServer(async (req,res) => {
    const reply = (status,text) => {res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(text);};
    try {
      if (req.headers.host !== new URL(origin).host) return reply(403,'仅支持本机访问');
      const url = new URL(req.url,origin);
      if (workspaceApi.handles(req.url)) return await workspaceApi.handle(req, res, origin);
      if (/^\/(schemes|integrated)(\/|$)/.test(url.pathname)) {
        res.writeHead(302, {'Location':'/', 'Cache-Control':'no-store'}); res.end(); return;
      }
      if (url.pathname === '/api/knot') {
        if(req.method!=='GET')return reply(405,'不支持此请求方式');
        res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
        res.end(JSON.stringify(knotConfig));return;
      }
      const creatorHandler = url.pathname === '/api/world-coauthor' ? handleWorldCoauthor
        : url.pathname === '/api/creator-plan' ? handleCreatorPlan : null;
      if (creatorHandler || url.pathname === '/api/agent') {
        if(!creatorHandler && provider==='knot')return reply(409,'当前使用 Knot，请通过 Knot 窗口对话。');
        if (!['GET','POST'].includes(req.method)) return reply(405,'不支持此请求方式');
        // Check origin before reading a body or assigning a local identity.
        if (req.method==='POST' && req.headers.origin!==origin) return reply(403,'请求来源不受支持');
        let size=0; const parts=[];
        for await (const chunk of req) {size+=chunk.length;if(size>100000)return reply(413,'对话过长');parts.push(chunk);}
        const headers=new Headers(req.headers);
        headers.set('oai-authenticated-user-id','local-creator');
        const handler=creatorHandler ?? (provider==='dify'?handleDifyAgent:handleAgent);
        const response=await handler(new Request(url,{method:req.method,headers,...(req.method==='POST'?{body:Buffer.concat(parts)}:{})}),env,fetcher);
        res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return;
      }
      if (url.pathname.startsWith('/api/')) return reply(404,'接口不存在');
      if (!['GET','HEAD'].includes(req.method)) return reply(405,'不支持此请求方式');
      let file=path.resolve(publicRoot,'.'+decodeURIComponent(url.pathname));
      if (!inside(file,publicRoot)) return reply(403,'路径无效');
      const stat=await fs.stat(file).catch(()=>null);
      if (stat?.isDirectory()) file=path.join(file,'index.html');
      if (!stat && !path.extname(url.pathname)) file=path.join(publicRoot,'index.html');
      const real=await fs.realpath(file).catch(()=>null);
      if (!real) return reply(404,'文件不存在');
      if (!inside(real,publicRoot) && !inside(real,assetRoot)) return reply(403,'路径无效');
      const info=await fs.stat(real);
      if (!info.isFile()) return reply(404,'文件不存在');
      res.writeHead(200,{'Content-Type':mime[path.extname(real)]||'application/octet-stream','Content-Length':info.size,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
      if(req.method==='HEAD')return res.end();
      createReadStream(real).on('error',()=>res.destroy()).pipe(res);
    } catch { if(!res.headersSent)reply(500,'本机服务处理失败，请重试');else res.destroy(); }
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);}).catch(error=>{sql.close();throw error;});
  origin=`http://127.0.0.1:${server.address().port}`;
  server.once('close',()=>sql.close());
  return {server,origin};
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.CREATOR_AGENT_PORT||4208);
  try {
    const readConfig=async name=>JSON.parse(await fs.readFile(path.join(project,`.sites-runtime/${name}`),'utf8').catch(error=>{if(error.code==='ENOENT')return '{}';throw error;}));
    const saved=await readConfig('knot-config.json'),difySaved=await readConfig('dify-config.json');
    // An explicit provider always wins, so Knot and Dify can be switched without editing config files.
    const provider=process.env.CREATOR_AGENT_PROVIDER||'knot';
    const {server,origin}=await startLocalAgent({key:process.env.HY_API_KEY,port,provider,
      knot:{agentId:process.env.KNOT_AGENT_ID??saved.agentId??'cc1a3605352e4b3c814ce699c45c5884',webKey:process.env.KNOT_WEB_KEY??saved.webKey},
      dify:{apiKey:process.env.DIFY_API_KEY??difySaved.apiKey,baseUrl:process.env.DIFY_API_BASE??difySaved.baseUrl}});
    delete process.env.HY_API_KEY;delete process.env.DIFY_API_KEY;
    const label={knot:'Knot',dify:'Dify',hy:'HY3 / HY4'}[provider];
    console.log(`\n创作平台本机版已启动：${origin}/\n火龙空间：${origin}/homepage?space=kairos\nAgent：${label}；保持此窗口运行，按 Ctrl+C 停止。\n`);
    for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{server.close(()=>process.exit(0));server.closeAllConnections();});
  }catch(error){console.error(error.code==='EADDRINUSE'?`${port} 端口已被占用；请使用已启动的本机页面，或关闭旧服务后重试。`:error.message);process.exitCode=1;}
}
