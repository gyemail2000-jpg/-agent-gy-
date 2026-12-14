import {buildMessages} from './hy4-context.mjs'
import {handleCreatorPlan} from './creator-plan.mjs'
import {handleAgent} from './hy-agent.mjs'
import {handleWorldCoauthor} from './world-coauthor.mjs'
import {home,frame,platform} from './entries.mjs'
const endpoint='https://api.deepseek.com/chat/completions'
const model='deepseek-flash'
const noCache={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const json=(obj, status=200)=>Response.json(obj,{status,headers:noCache})
const event=(name,data)=>'event: '+name+'\ndata: '+JSON.stringify(data)+'\n\n'
const sse=body=>new Response(body,{headers:{...noCache,'Content-Type':'text/event-stream; charset=utf-8'}})
const failure=message=>sse(event('error',{message})+event('done',{error:true}))
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const converse='/api/agent/converse'
const verify='/api/agent/setup'
const legacy=new Map([['/api/creator-plan',handleCreatorPlan],['/api/world-coauthor',handleWorldCoauthor],['/api/agent',handleAgent]])
const unavailable='演示站暂时连不上 DeepSeek，请稍后重试。你仍可浏览选题和作品数据。'
class ModelError extends Error {
  constructor(message, status=400, code='model_error'){
    super(message)
    this.status=status
    this.code=code
  }
}
// Only return known errors. Never expose upstream responses, which may contain keys.
async function providerError(r){
  // An empty or non-JSON 401 may be a gateway, not a rejection by the provider.
  if(r.status===401){
    let upstream
    try{upstream=await r.json()}catch{}
    if(!upstream?.error)return new ModelError('未收到 DeepSeek 的密钥校验结果，请稍后重试。',502,'gateway')
  }else await r.body?.cancel()
  const known={
    400:['DeepSeek 无法处理本次请求，请检查输入或缩短内容。','bad_request'],
    401:['DeepSeek API Key 验证失败。请在开放平台复制完整、有效的密钥。','key_rejected'],
    402:['DeepSeek 账户余额不足，请充值或更换 API Key。','insufficient_balance'],
    403:['DeepSeek 拒绝访问，请检查账户权限和网络。','access_denied'],
    422:['DeepSeek 不支持本次请求参数，请精简内容后重试。','invalid_parameters'],
    429:['DeepSeek 请求过于频繁，请稍后重试。','rate_limit'],
    503:['DeepSeek 服务繁忙，请稍后重试。','busy']
  }
  if(r.redirected||r.status>=300&&r.status<400||/text\/html/i.test(r.headers.get('content-type')||'')){
    return new ModelError('未能连接 DeepSeek 官方接口，请稍后重试。',502,'gateway')
  }
  const entry=known[r.status]
  return entry?new ModelError(entry[0],r.status,entry[1]):new ModelError(unavailable,502,'transport')
}
async function generate(secret, messages, setup) {
  const signal=AbortSignal.timeout(setup?20000:105000)
  const payload=JSON.stringify({model,stream:false,thinking:{type:'disabled'},max_tokens:setup?40:4096,messages})
  for (let i=0;i<2;i++) {
    const r=await fetch(endpoint,{method:'POST',redirect:'manual',signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:payload})
    if(r.status===429&&i===0&&!setup){
      const retry=r.headers.get('retry-after')
      const ms=!retry?3500:/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-Date.now()
      if(ms<=15000){await r.body?.cancel();await wait(Math.max(ms,3200));continue}
    }
    if(!r.ok||/text\/html/i.test(r.headers.get('content-type')||''))throw await providerError(r)
    const response=await r.json()
    const choice=response?.choices?.[0]
    if(choice?.finish_reason==='length')throw new ModelError('生成内容过长，请缩短任务后重试。')
    const content=choice?.message?.content
    if(typeof content!=='string'||!content.trim())throw new ModelError('DeepSeek 没有返回有效文本，请检查模型权限。')
    return content.trim()
  }
}
async function api(req,url){
  const path=url.pathname
  const old=platform&&legacy.get(path)
  const isSetup=path===verify, isChat=path===converse
  const fail=(message,status,code)=>isChat?failure(message):json({error:message,ok:false,code},status)
  if(req.method==='GET'){
    if(path==='/api/knot')return json({enabled:false,agentId:'',webKey:''})
    if(path==='/api/agent/profiles')return json({model,mode:'visitor-key',provider:'deepseek',ok:false})
    if(old)return json({authenticated:true,configured:true,available:true,models:[model],defaultModel:model,provider:'deepseek'})
    if(isSetup)return new Response(null,{status:302,headers:{...noCache,Location:(platform?'/homepage?space=kairos':'/')+'#connect-deepseek'}})
    return json({error:'接口不存在'},404)
  }
  if(req.method!=='POST'||!(old||isSetup||isChat))return json({error:'接口不支持此操作'},405)
  if(req.headers.get('origin')!==url.origin||req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return json({error:'需要从本站发送。'},403)
  // Use a private POST body; do not put a visitor credential in request URLs, headers, telemetry or model input.
  const max=isSetup?4096:old?104096:424096
  if(Number(req.headers.get('content-length'))>max)return fail('请求内容过长，请拆分后发送。',413)
  const raw=await req.text()
  if(raw.length>max)return fail('请求内容过长，请拆分后发送。',413)
  let secret,body,provider
  try{({deepseekKey:secret,payload:body,provider}=JSON.parse(raw)??{})}catch{return fail('请求格式有误。',400)}
  if(provider!=='deepseek')return fail('在线版已切换到 DeepSeek。请刷新页面，使用 DeepSeek API Key 重新连接。',409,'refresh_required')
  if(typeof secret!=='string'||!/^sk-[a-zA-Z0-9_-]{8,512}$/.test(secret))return fail('请点击右上角「连接 AI」，填写个人 DeepSeek API Key。',401,'invalid_format')
  if(!body||typeof body!=='object'||Array.isArray(body))return fail('请求格式有误。',400)
  if(old){
    // Legacy handlers require a user and quota. The hosted version uses the visitor's own provider quota.
    const headers=new Headers({'Content-Type':'application/json',Origin:url.origin,'oai-authenticated-user-id':req.headers.get('oai-authenticated-user-id')||crypto.randomUUID()})
    if(path==='/api/agent')body.model=model
    let upstreamFailure
    const result=await old(new Request(req.url,{method:'POST',headers,body:JSON.stringify(body)}),{DEEPSEEK_API_KEY:secret},
      async(to,options)=>{
        if(to!==endpoint)throw Error('Invalid endpoint')
        const {messages,max_tokens}=JSON.parse(options.body)
        const response=await fetch(endpoint,{method:'POST',signal:options.signal,redirect:'manual',
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},
          body:JSON.stringify({model,stream:false,thinking:{type:'disabled'},messages,max_tokens})})
        if(!response.ok)upstreamFailure=await providerError(response)
        return response
      })
    return upstreamFailure?fail(upstreamFailure.message,upstreamFailure.status,upstreamFailure.code):result
  }
  let messages
  if(isSetup)messages=[{role:'user',content:'连接检查，请只回复 OK'}]
  else {
    try{
      messages=buildMessages({message:body.user_input,page:body.page_context,scene:body.scene_key,profile:body.profile,history:body.recent})
    }catch(e){return fail(e.message,400)}
  }
  try{
    const content=await generate(secret,messages,isSetup)
    if(isSetup)return json({ok:true,provider:'deepseek',model})
    const id=/^hl-[a-f0-9-]{36}$/.test(body.session_id)?body.session_id:'hl-'+crypto.randomUUID()
    return sse(event('meta',{session_id:id})+event('text_delta',{content})+event('text_done',{})+event('done',{}))
  }catch(e){
    if(!(e instanceof ModelError)){
      const detail=String(e?.message || '')
      const fault=/redirect/i.test(detail)?'redirect':/dns|resolve|host.*found/i.test(detail)?'dns':/connect|network|failed to fetch/i.test(detail)?'network':/forbidden|block|denied|restricted|access/i.test(detail)?'unavailable':e?.name==='SyntaxError'?'unexpected-format':e?.name==='TypeError'?'request-format':'unknown'
      console.error('DeepSeek transport',fault)
    }
    const message=e instanceof ModelError?e.message:e.name==='TimeoutError'?'DeepSeek 响应超时，请稍后再试。':unavailable
    return e instanceof ModelError ? fail(message,e.status,e.code) : fail(message,502,'transport')
  }
}
const page=html=>new Response(html,{headers:{...noCache,'Content-Type':'text/html; charset=UTF-8','X-Robots-Tag':'noindex, nofollow'}})
export default {async fetch(req,env){
  const url=new URL(req.url), path=url.pathname
  if(path.startsWith('/api/'))return api(req,url)
  if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405})
  if(platform&&path==='/')return new Response(null,{status:302,headers:{...noCache,Location:'/homepage?space=kairos'}})
  if(platform&&/^\/agent-workspace\/(index\.html)?$/.test(path))return page(frame)
  if(path==='/index.html'||!path.split('/').pop().includes('.'))return page(home)
  if(env.ASSETS)return env.ASSETS.fetch(req)
  return new Response(null,{status:404})
}}
