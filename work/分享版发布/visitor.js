(() => {
  'use strict'
  const submitPaths=new Set(['/api/agent/converse','/api/agent','/api/creator-plan','/api/world-coauthor'])
  const original=window.fetch.bind(window)
  const isFrame=window.parent!==window && location.pathname.startsWith('/agent-workspace/')
  const getBridge=()=>{try{return isFrame && parent.location.origin===location.origin && parent.huolongSend}catch{return null}}
  window.fetch=(url,init)=>{
    if(typeof url==='string'){
      const path=new URL(url,location.href)
      if(path.origin===location.origin){
        if(submitPaths.has(path.pathname)&&init?.method==='POST'){
          const handler=getBridge() || send
          return handler(path.pathname,{body:init.body,signal:init.signal})
        }
        if(path.pathname==='/api/agent/profiles')return Promise.resolve(Response.json({ok:!!(getBridge()?.connected()||key),mode:'visitor-key',provider:'deepseek',model:'deepseek-flash'}))
      }
    }
    return original(url,init)
  }
  let key='', generation=0, lastStart=0, queue=Promise.resolve(), pending
  const history=new Map(), inflight=new Set()
  if(getBridge())return
  send.connected=()=>!!key
  Object.defineProperty(window,'huolongSend',{value:send})
  const event=(type,data)=>'event: '+type+'\ndata: '+JSON.stringify(data)+'\n\n'
  function fail(path,message){
    if(path.endsWith('/converse'))return new Response(event('error',{message})+event('done',{error:true}),{headers:{'content-type':'text/event-stream'}})
    return Response.json({error:message,unavailable:true},{status:401})
  }
  const request=(path,token,body,signal)=>original(path,{method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:'deepseek',deepseekKey:token,payload:JSON.parse(body)})})
  async function send(path,{body,signal}={}){
    if(!submitPaths.has(path)||typeof body!=='string')return fail(String(path),'请重试。')
    if(!key&&!await connect())return fail(path,'需要在线生成时，点击右上角「连接 AI」即可。')
    const epoch=generation
    const run=async()=>{
      const wait=lastStart+3200-Date.now()
      if(wait>0)await new Promise(r=>setTimeout(r,wait))
      if(epoch!==generation||!key)return fail(path,'已断开，请重新连接 AI。')
      signal?.throwIfAborted()
      const input=JSON.parse(body), chat=path==='/api/agent/converse'
      const recent=history.get(input.session_id)||[]
      if(chat)input.recent=recent
      const abort=new AbortController()
      inflight.add(abort)
      lastStart=Date.now()
      try {
        const result=await request(path,key,JSON.stringify(input),signal?AbortSignal.any([signal,abort.signal]):abort.signal)
        if(epoch!==generation)return fail(path,'已断开，请重新连接 AI。')
        if(chat){
          const packet=await result.clone().text()
          if(!result.ok||!packet.includes('event: '))return fail(path,'暂时无法联系 AI 服务，请稍后重试。')
          const fields=packet.split('\n\n').filter(Boolean).map(line=>JSON.parse(line.split('\ndata: ')[1]))
          const id=fields[0]?.session_id, answer=fields[1]?.content
          if(id && answer && epoch===generation){
            history.delete(id)
            history.set(id,[...recent,{role:'user',content:input.user_input.slice(0,1200)},{role:'assistant',content:answer.slice(0,2400)}].slice(-6))
            if(history.size>50)history.delete(history.keys().next().value)
          }
        }
        return result
      }catch(err){
        if(signal?.aborted)throw err
        return fail(path,epoch===generation?'连接暂时中断，请稍后重试。':'已断开 AI。')
      }finally{inflight.delete(abort)}
    }
    const task=queue.then(run,run)
    queue=task.catch(()=>{})
    return task
  }
  const entry=document.createElement('span'), pop=document.createElement('div')
  entry.style.cssText='display:inline-flex;flex:none;align-items:center'
  const button=entry.attachShadow({mode:'open'})
  button.innerHTML='<style>button{display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap;font:500 14px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;color:#007976;border:1px solid #c7e7e3;border-radius:18px;padding:5px 12px;background:#f5fcfb}button:before{content:"";width:7px;height:7px;border-radius:50%;background:#97a7b0}button[data-on]:before{background:#009388}button:hover{background:#e6f7f5}@media(max-width:880px){button{font-size:12px;padding:5px 8px}}</style><button type="button" aria-haspopup="dialog">连接 AI</button>'
  const launch=button.querySelector('button')
  const shadow=pop.attachShadow({mode:'closed'})
  shadow.innerHTML=`
    <style>
      dialog{color:#1d2932;background:white;border:0;width:min(404px,calc(100vw - 76px));max-height:82dvh;overflow:auto;padding:26px;border-radius:18px;box-shadow:0 18px 75px #14242630;text-align:left;font:16px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
      dialog::backdrop{background:#14252d55}
      h2{margin:0 0 9px;font-size:21px;line-height:1.35}
      p{margin:0 0 20px;color:#52616c}
      .label{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;font-weight:600;font-size:15px;gap:4px 14px}
      a{color:#007974;text-underline-offset:3px;font-size:14px}
      input{margin:8px 0 10px;box-sizing:border-box;width:100%;border:1px solid #bbccd2;border-radius:9px;padding:11px 12px;outline-color:#008783;font:16px/1.4 monospace}
      small,output{display:block;font-size:14px;color:#52616c}
      output:not(:empty){color:#b03c25;margin-top:10px}
      footer{display:flex;justify-content:flex-end;align-items:center;flex-wrap:wrap;gap:10px;margin-top:22px}
      button{padding:10px 15px;border:0;border-radius:9px;font:inherit;font-size:15px;line-height:1.3;cursor:pointer;background:#edf1f3;color:#23333a}
      button[type=submit]{background:#00837e;color:white}button:hover{filter:brightness(.96)}
      button:disabled{opacity:.65}button[hidden]{display:none}#off{margin-right:auto;color:#a33a1f;background:#fff1ec}
    </style>
    <dialog aria-labelledby="title"><form autocomplete="off">
      <h2 id="title">连接 DeepSeek</h2>
      <p>浏览演示无需密钥。使用创作 AI 时，请填写自己的 DeepSeek API Key，费用从你的 DeepSeek 账户扣除。</p>
      <div class="label"><label for="ds-key">DeepSeek API Key</label><a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener noreferrer">获取 API Key</a></div>
      <input id="ds-key" type="password" placeholder="粘贴以 sk- 开头的 API Key" autocomplete="off" spellcheck="false" autocapitalize="none" aria-describedby="notes" required>
      <small id="notes">验证会发起一次简短请求。本站将密钥、提问及必要的作品信息转发给 DeepSeek。密钥仅保留在当前页面，刷新或断开后清除。请使用演示素材。</small>
      <output role="status" aria-live="polite"></output>
      <footer><button id="off" type="button" hidden>断开</button><button id="cancel" type="button">取消</button><button type="submit">验证并连接</button></footer>
    </form></dialog>`
  const q=s=>shadow.querySelector(s), dialog=q('dialog'), input=q('input'), status=q('output'), submit=q('[type=submit]')
  let checking
  function connect(){
    if(pending)return pending
    q('#off').hidden=!key
    q('h2').textContent=key?'管理 DeepSeek 连接':'连接 DeepSeek'
    input.placeholder=key?'粘贴新的 DeepSeek API Key':'粘贴以 sk- 开头的 API Key'
    status.textContent=''
    pending=new Promise(resolve=>{
      dialog.onclose=()=>{
        checking?.abort();checking=null;input.value='';submit.disabled=false;input.readOnly=false;submit.textContent='验证并连接'
        pending=null
        resolve(!!key)
      }
    })
    dialog.showModal()
    input.focus()
    return pending
  }
  function change(token){
    generation++;history.clear()
    for(const abort of inflight)abort.abort()
    key=token
    launch.toggleAttribute('data-on',!!token)
    launch.textContent=token?'DeepSeek 已连接':'连接 AI'
  }
  function readKey(value){
    const unquote=s=>{
      const pairs={'"':'"',"'":"'","“":"”","‘":"’","\u0060":"\u0060"}
      return s.length>1&&pairs[s[0]]===s.at(-1)?s.slice(1,-1).trim():s
    }
    let s=unquote(value.replace(/[\u200b-\u200f\u2060\ufeff]/g,'').trim())
    s=unquote(s.replace(/^Authorization\s*[:：]\s*/i,''))
    s=unquote(s.replace(/^Bearer\s+/i,''))
    if(/\*{3,}|[•●…]|\.{3,}/.test(s))throw Error('密钥已被隐藏或截断，请从 DeepSeek 开放平台复制完整的 API Key。')
    if(!/^sk-[a-zA-Z0-9_-]{8,512}$/.test(s))throw Error('请填写以 sk- 开头的 DeepSeek API Key，可点击「获取 API Key」创建。')
    return s
  }
  input.oninput=()=>{status.textContent=''}
  q('form').onsubmit=async e=>{
    e.preventDefault()
    if(submit.disabled)return
    let secret
    try{secret=readKey(input.value)}catch(err){status.textContent=err.message;return}
    const current=checking=new AbortController()
    submit.disabled=true;input.readOnly=true;submit.textContent='验证中…';status.textContent=''
    try{
      const r=await request('/api/agent/setup',secret,'{}',AbortSignal.any([current.signal,AbortSignal.timeout(24500)]))
      const result=await r.json()
      if(current.signal.aborted)return
      if(!r.ok||result.ok!==true||result.provider!=='deepseek'){
        status.textContent=result.error||'验证失败，请稍后重试。'
        if(result.code==='key_rejected')input.select()
        return
      }
      change(secret);lastStart=Date.now();dialog.close()
    }catch{if(!current.signal.aborted)status.textContent='连接超时或服务不可用，请稍后再试。'}
    finally{if(checking===current){submit.disabled=false;input.readOnly=false;submit.textContent='验证并连接'}}
  }
  launch.onclick=()=>connect()
  q('#off').onclick=()=>{change('');dialog.close()}
  q('#cancel').onclick=()=>dialog.close()
  window.addEventListener('pagehide',()=>{change('');checking?.abort();input.value='';dialog.close()})
  function mount(){
    document.body.append(pop)
    function attach(){
      const container=document.querySelector('.cc-controls, .header-right, header .header-actions')
      if(container&&entry.parentNode!==container)container.prepend(entry)
    }
    attach()
    new MutationObserver(attach).observe(document.body,{subtree:true,childList:true})
    if(location.hash==='#connect-deepseek'){window.history.replaceState(null,'',location.pathname+location.search);connect()}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true})
  else mount()
})()
