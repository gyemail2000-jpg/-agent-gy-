import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../..')
const agent=path.resolve(root,'代码研读/创作平台agent前端'), platformRoot=path.resolve(root,'创作平台-旧版-4208')
const require=createRequire(path.join(agent,'package.json'))
const esbuild=require('esbuild')
const {build}=await import(path.join(agent,'node_modules/vite/dist/node/index.js'))
const publicPath=path.join(platformRoot,'public')
const read=p=>fs.readFile(p,'utf8')
const stamp=html=>html.replaceAll('/creator-agent.js?v=58','/creator-agent.js?v=deepseek1').replace(/\/huolong-visitor\.js(?:\?v=[\w-]+)?"/g,'/huolong-visitor.js?v=deepseek1"')
const inject=html=>html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]+>/g,'').replace(/<head>/i,'<head><meta name="robots" content="noindex,nofollow"><script src="/huolong-visitor.js"></script>')
for(const [port,slug] of [[3000,'huolong-agent-3000'],[4208,'huolong-studio-4208']]){
 if(process.argv[2]&&Number(process.argv[2])!==port)continue
 const platform=port===4208
 const site=path.join(root,'sites',slug),out=path.join(site,'dist'),client=path.join(out,'client'),server=path.join(out,'server')
 const manifest=JSON.parse(await read(path.join(site,'.openai/hosting.json')))
 if(!manifest.project_id||manifest.static)throw Error('Project not initialized for Worker')
 await fs.mkdir(client,{recursive:true});await fs.mkdir(server,{recursive:true})
 let home,frame=''
 if(process.env.WORKER_ONLY){
   home=platform?inject(await read(path.join(publicPath,'homepage/index.html'))):await read(path.join(client,'index.html'))
   if(platform)frame=inject(await read(path.join(publicPath,'agent-workspace/index.html'))).replaceAll('"./assets/','"/agent-workspace/assets/')
 }else if(!platform){
  await build({root:agent,base:'/',mode:'production',envFile:false,logLevel:'error',build:{outDir:client,emptyOutDir:false,sourcemap:false}})
  home=inject(await read(path.join(client,'index.html')))
  await fs.writeFile(path.join(client,'index.html'),home)
 }else{
  home=inject(await read(path.join(publicPath,'homepage/index.html')))
  frame=inject(await read(path.join(publicPath,'agent-workspace/index.html'))).replaceAll('"./assets/','"/agent-workspace/assets/')
  for(const file of await fs.readdir(publicPath,{withFileTypes:true})){
    if(!['assets','agent-workspace'].includes(file.name)&&!(file.isFile()&&/(\.(js|css)|data\.json|creator-demo-frame\.html)$/.test(file.name)))continue
    if(file.name==='knot-agent-frame.js')continue
    await fs.cp(path.join(publicPath,file.name),path.join(client,file.name),{recursive:true,filter:src=>!['.DS_Store','index.html'].includes(path.basename(src))})
  }
  const host=path.join(client,'workspace-host.js')
  await fs.writeFile(host,(await read(host)).replace("'/agent-workspace/index.html'","'/agent-workspace/'"))
 }
 home=stamp(home)
 frame=stamp(frame)
 if(!platform)await fs.writeFile(path.join(client,'index.html'),home)
 else{
   // These changes belong to the shared site only. Leave the local HY installation intact.
   const agentJs=(await read(path.join(publicPath,'creator-agent.js')))
     .replace('<option value="hy3">HY3</option><option value="hy4">HY4</option>','<option value="deepseek-flash">DeepSeek Flash</option>')
     .replace(/  try\{q\('select'\).value=sessionStorage[^\n]+/,"  q('select').value='deepseek-flash';")
     .replaceAll("q('select').value='hy4'","q('select').value='deepseek-flash'")
     .replaceAll("HY3 / HY4","DeepSeek").replace('model.toUpperCase()',"'DeepSeek Flash'")
   if(/\bhy[34]\b|tokenlink/i.test(agentJs))throw Error('Legacy model in shared UI')
   await fs.writeFile(path.join(client,'creator-agent.js'),agentJs)
 }
 await fs.copyFile(path.join(here,'visitor.js'),path.join(client,'huolong-visitor.js'))
 const files={
  'entries.mjs':'export const home='+JSON.stringify(home)+',frame='+JSON.stringify(frame)+',platform='+platform,
  'hy4-context.mjs':await read(path.join(agent,'scripts/hy4-context.mjs')),
 }
 for(const [module,handler] of [['hy-agent','handleAgent'],['creator-plan','handleCreatorPlan'],['world-coauthor','handleWorldCoauthor']]){
   const content=await read(path.join(platformRoot,'lib',module+'.mjs'))
   // Use TokenLink's per-token quota. Never copy the machine-wide SQLite tables into a demo.
   files[module+'.mjs']=platform?content.replace(/^import .+agent-quota.mjs';/m,'').replace(/ && env\.DB|\|\|!env\.DB/g,'').replace(/  try\s*\{\s*if\s*\(\s*!await reserveQuota[^]*?catch\s*\{[^]*?\}\s*(?=try\s*\{|const system)/g,'\n  '):'export const '+handler+'=null'
   if(platform)files[module+'.mjs']=files[module+'.mjs']
     .replaceAll('https://tokenlink.woa.com/openapi/v1/chat/completions','https://api.deepseek.com/chat/completions')
     .replaceAll('HY_API_KEY','DEEPSEEK_API_KEY')
     .replace("['hy3','hy4']","['deepseek-flash']")
     .replace(/'hy[34]'/g,"'deepseek-flash'")
     .replace('HY3 或 HY4','DeepSeek Flash')
     .replace(/reasoning_effort:\s*'no_think',/g,'')
   if(/env\.DB|reserveQuota|tokenlink|\bhy[34]\b|no_think/i.test(files[module+'.mjs']))throw new Error(module+' adapter incomplete')
 }
 const worker=await read(path.join(here,'worker.mjs'))
 await esbuild.build({stdin:{contents:worker,resolveDir:here,sourcefile:'worker.mjs'},format:'esm',bundle:true,platform:'browser',target:'es2022',outfile:path.join(server,'index.js'),plugins:[{name:'scoped',setup(b){
    b.onResolve({filter:/^\.\/.*\.mjs$/},args=>({path:args.path.slice(2),namespace:'source'}))
    b.onLoad({filter:/.*/,namespace:'source'},args=>({contents:files[args.path],loader:'js'}))
 }}]})
 await fs.writeFile(path.join(site,'package.json'),JSON.stringify({name:slug,private:true,type:'module'},null,2)+'\n')
 const all=await fs.readdir(out,{recursive:true,withFileTypes:true})
 const alerts=[]
 for(const f of all){
   if(f.isSymbolicLink())throw Error('Symlink '+f.name)
   if(!f.isFile())continue
   if(f.parentPath===client&&f.name==='huolong-local-'+port+'.zip')continue
   if(!/\.(html|js|css|json|svg|png|jpg|jpeg|webp|webm|gif|mp4|ico|woff2?|ttf|pdf)$/i.test(f.name))alerts.push(f.name)
   if(/\.(html|js|css|json|svg)$/i.test(f.name)){
     const data=await read(path.join(f.parentPath,f.name))
     if(/-----BEGIN (?:RSA )?PRIVATE KEY-----|(?:sk-|sk_)[\w-]{28,}|Bearer [A-Za-z0-9_-]{30,}|(?:HY_API_KEY|X-Huolong-Token)["']?\s*[:=]\s*["'][A-Za-z0-9_-]{16,}|\/Users\/yummywang\//.test(data))alerts.push(f.name+' sensitive')
   }
 }
 if(alerts.length)throw Error(alerts.join(', '))
 console.log(port,all.filter(i=>i.isFile()).length,'files ready')
}
