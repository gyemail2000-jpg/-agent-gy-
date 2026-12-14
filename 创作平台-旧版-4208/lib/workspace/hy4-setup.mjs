import { randomUUID } from 'node:crypto'
import { ServiceError } from './hy4-client.mjs'

export function setupPage(res, ready) {
  const nonce = randomUUID()
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'nonce-" + nonce + "'; script-src 'nonce-" + nonce + "'",
  })
  res.end(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>连接 HY4 · 火龙创作 Agent</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;background:#f5f6f7;color:#1d2327;display:grid;place-items:center;min-height:100vh;font:15px/1.7 -apple-system,BlinkMacSystemFont,sans-serif}
main{padding:36px;background:white;border:1px solid #e4e6e7;border-radius:16px;width:min(460px,94vw)}
h1{font-size:26px;margin:14px 0 8px}b,a{color:#007b7a}p{color:#586169;margin:0 0 24px}
input,button{width:100%;padding:11px 14px;font:inherit;border-radius:8px}
input{border:1px solid #bfc8c9;margin:6px 0 14px}button{border:0;background:#007b7a;color:white;font-weight:600;cursor:pointer}
button:disabled{opacity:.6}#status{margin:10px 0;color:#006b67}#status.error{color:#ab392d}a{display:block;text-align:center;margin-top:12px}
</style>
<main><b>火龙创作 Agent · 本机 4208</b>
<h1>${ready ? 'HY4 已配置' : '为 4208 连接 HY4'}</h1>
<p>使用有 HY4 权限的 TokenLink Token。验证时仅发送一句连接检查。Token 只保留在当前服务内存中，重启后需重新输入。此设置不会更改 3000。</p>
<form autocomplete="off">
<label for="key">TokenLink Token</label>
<input id="key" type="password" autocomplete="off" required maxlength="2048" placeholder="仅在此页输入，勿发到聊天">
<button>${ready ? '验证并更换' : '验证并连接'}</button>
</form>
<div id="status" role="status" aria-live="polite"></div>
<a href="/homepage?space=kairos&amp;tool=assistant">返回创作工作台</a></main>
<script nonce="${nonce}">
const form=document.querySelector('form'),field=document.querySelector('input'),button=document.querySelector('button'),statusEl=document.querySelector('#status')
form.onsubmit=async event=>{
  event.preventDefault()
  button.disabled=true
  statusEl.className=''
  statusEl.textContent='正在验证 HY4…'
  try{
    const response=fetch('/api/agent/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:field.value}),redirect:'error'})
    field.value=''
    const answer=await (await response).json()
    if(!answer.ok){statusEl.className='error';statusEl.textContent=answer.error;return}
    form.hidden=true
    document.querySelector('h1').textContent='HY4 已连接'
    statusEl.textContent='验证成功。现在可以回到 4208 使用创作 Agent。'
  }catch{statusEl.className='error';statusEl.textContent='暂时无法连接本机服务，请稍后重试。'}
  finally{button.disabled=false}
}
</script></html>`)
}

export async function readJSON(req, maxBytes) {
  let size = 0
  const chunks = []
  for await (const part of req) {
    size += part.length
    if (size > maxBytes) throw new ServiceError('材料过长，请分段发送。')
    chunks.push(part)
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString())
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch { /* Do not echo invalid input. */ }
  throw new ServiceError('请求内容格式有误。')
}
