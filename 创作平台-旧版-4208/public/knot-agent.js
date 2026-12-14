import { installHotspotPush } from './creator-hotspot-push.js?v=58';

// Official Knot UI inside the existing draggable, dockable creator shell.
// Knot needs an iOA session on knot.woa.com. From a cross-origin iframe that
// session is often missing, and the SDK then puts a raw browser error
// ("Failed to fetch" / "Load failed") into the conversation. The prototype is
// shared with people who are not logged in, so the host detects that case and
// falls back to a clearly labelled, login-free demo conversation.
export function mountKnot({root,panel,config,navigate,open}) {
  root.querySelector('#agent-title').textContent='创作AI';
  root.querySelector('.identity p').hidden=true;
  root.querySelector('.open span').textContent='创作AI';
  root.querySelector('.open').setAttribute('aria-label','打开创作AI');
  for(const selector of ['.context','.scroll','footer'])root.querySelector(selector).hidden=true;
  const style=document.createElement('style');
  style.textContent=`.context[hidden],.scroll[hidden],footer[hidden]{display:none!important}.knot-body{flex:1;min-height:0;display:flex;flex-direction:column}.knot-frame{width:100%;flex:1;min-height:0;border:0;background:white}.knot-status{padding:8px 16px;font-size:12px;color:#71878a;border-bottom:1px solid #edf1f2;display:flex;align-items:center;gap:12px}.knot-status span{flex:1}.knot-status a{color:#009ea8;text-decoration:none}.knot-intro{margin:auto;padding:32px 24px;text-align:center}.knot-intro h3{font-size:20px}.knot-intro p{line-height:1.8;color:#7b8d91}.knot-connect{background:#00bdc5;color:white;border-radius:20px;padding:10px 24px}.knot-connect:hover{background:#00aab3}:host([data-dragging=true]) .knot-frame{pointer-events:none}`;
  root.append(style);
  const compactStyle=document.createElement('style');compactStyle.textContent='.knot-status[hidden],.identity p[hidden]{display:none!important}header,:host([data-layout=embedded]) header{min-height:64px;padding:12px 16px}';root.append(compactStyle);
  // The wide panel now has a conversation sidebar; the chat frame lives in the
  // remaining main column. Narrow panels have no .agent-content and stay flat.
  const content=panel.querySelector('.agent-content')||panel;
  const body=document.createElement('div');body.className='knot-body';content.append(body);
  const intro=document.createElement('div');intro.className='knot-intro';body.append(intro);
  const title=document.createElement('h3');title.textContent='正在准备创作AI…';intro.append(title);
  const note=document.createElement('p');intro.append(note);
  if(!config.webKey&&!config.agentId){title.textContent='创作AI暂不可用';note.textContent='服务尚未配置完成，请稍后再试。';return;}
  // The frame is mounted lazily on first open, so a board requested from the
  // collapsed launcher has to wait until the frame reports itself ready.
  const DEMO_URL='/creator-demo-frame.html?v=58';
  let activeFrame=null,frameReady=false,wantsHotspot=false,hotspotShown=false;
  // A manual switch back to the real assistant must not be immediately undone
  // by the automatic fallback, otherwise the button looks broken. ?demo=1 is
  // an acceptance switch: on a machine with an iOA session the demo layer
  // would otherwise be impossible to exercise.
  const forceDemo=new URLSearchParams(location.search).get('demo')==='1';
  let mode=forceDemo?'demo':'knot',forcedKnot=false;
  // Preserve a question while the lazy service connects. Only post it once
  // the same-origin conversation frame has installed its listeners.
  let pendingQuestion='',streaming=false;
  function sendQuestion(){
    if(!frameReady||streaming||!pendingQuestion||!activeFrame)return;
    if(originFor()!==location.origin)return;
    activeFrame.contentWindow?.postMessage({
      type:'creator-chat-command',action:'ask',text:pendingQuestion
    },location.origin);
    pendingQuestion='';
  }
  const sendHotspot=()=>{
    if(!activeFrame||!frameReady||config.webKey)return false;
    activeFrame.contentWindow?.postMessage({type:'creator-chat-command',action:'hotspot'},location.origin);
    wantsHotspot=false;hotspotShown=true;return true;
  };
  const requestHotspot=()=>{wantsHotspot=true;sendHotspot();};
  const knotSrc=()=>{
    if(config.webKey){
      const url=new URL('https://knot.woa.com/chat');url.search=new URLSearchParams({web_key:config.webKey,iframe:'1',hideheader:'1',initialConversation:'1'}).toString();
      return url.href;
    }
    const params=new URLSearchParams({agentId:config.agentId,v:'58'});
    // Debug tracing is opt-in from the page URL and never leaks into a shared link.
    if(new URLSearchParams(location.search).has('debug'))params.set('debug','1');
    return '/knot-agent-frame.html?'+params.toString();
  };
  const srcFor=()=>mode==='demo'?DEMO_URL:knotSrc();
  const originFor=()=>(mode==='demo'||!config.webKey)?location.origin:new URL(knotSrc()).origin;
  // The shell owns the sidebar but must not reach into the iframe itself.
  // Commands travel as an event inside the shadow root and are forwarded here.
  root.addEventListener('creator-agent-command',event=>{
    const {action,text}=event.detail||{};
    if(!action||!activeFrame)return;
    if(action==='new'){hotspotShown=false;wantsHotspot=false;}
    activeFrame.contentWindow?.postMessage({type:'creator-chat-command',action,text},originFor());
  });
  const connect=()=>{
    intro.remove();
    const status=document.createElement('div');status.className='knot-status';
    const label=document.createElement('span');label.textContent='正在连接创作AI…';status.append(label);body.append(status);
    const frame=document.createElement('iframe');frame.className='knot-frame';frame.title='创作AI对话';frame.referrerPolicy='origin';
    frame.src=srcFor();
    let standaloneLink;
    if(config.webKey){
      const standalone=new URL(knotSrc());standalone.searchParams.delete('iframe');standalone.searchParams.delete('hideheader');
      const link=document.createElement('a');link.href=standalone.href;link.target='_blank';link.rel='noopener';link.textContent='在新页面打开';status.append(link);
      standaloneLink=link;
    }else{
      // History is no longer a second entry point: the shell's left sidebar is
      // its single home, fed by the SDK's own conversation list.
      const controls=[
        ['new','新建会话','<path d="M12 5v14M5 12h14"/>']
      ];
      const buttons=controls.map(([action,label,path])=>{
        const button=document.createElement('button');button.type='button';button.className='service-command';button.title=label;button.setAttribute('aria-label',label);button.disabled=true;
        button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
        button.addEventListener('click',()=>{
          if(action==='new'){hotspotShown=false;wantsHotspot=false;}
          frame.contentWindow.postMessage({type:'creator-chat-command',action},location.origin);
        });
        return button;
      });
      root.querySelector('header .tools').prepend(...buttons);
      frame.addEventListener('load',()=>{if(!frameReady)buttons.forEach(button=>button.disabled=true);});
      window.addEventListener('message',event=>{
        if(event.origin===location.origin&&event.source===frame.contentWindow&&event.data?.type==='ready')buttons.forEach(button=>button.disabled=false);
      });
    }
    const retry=document.createElement('button');retry.textContent='重新加载';status.append(retry);
    let timer,readyTimer;
    const waiting=()=>{
      frameReady=false;streaming=false;
      clearTimeout(timer);clearTimeout(readyTimer);status.hidden=false;label.textContent='正在连接…';
      timer=setTimeout(()=>{label.textContent=mode==='demo'?'演示模式加载较慢，请稍候。':'尚未连接，请检查登录和网络后重试。';},20000);
      // If the SDK never reports ready (common when it is stuck on an iOA
      // login dialog), do not leave the viewer staring at an empty panel.
      if(mode==='knot'&&!forcedKnot)readyTimer=setTimeout(()=>fallback('连接超时'),12000);
    };
    retry.addEventListener('click',()=>{waiting();frame.src=srcFor();});
    const fallback=(reason)=>{
      if(mode==='demo'||forcedKnot)return;
      mode='demo';frameReady=false;
      if(hotspotShown||wantsHotspot)wantsHotspot=true;
      label.textContent=`创作AI需要内网登录态，已切换为演示模式（${reason}）`;
      status.hidden=false;
      clearTimeout(timer);clearTimeout(readyTimer);
      if(standaloneLink)standaloneLink.hidden=true;
      frame.src=DEMO_URL;
    };
    activeFrame=frame;
    window.addEventListener('message',event=>{
      if(event.origin!==originFor()||event.source!==frame.contentWindow||!event.data||typeof event.data!=='object')return;
      if(['ready','streaming-start','streaming-stop'].includes(event.data.type)){clearTimeout(timer);clearTimeout(readyTimer);status.hidden=true;}
      if(event.data.type==='ready'){
        frameReady=true;streaming=false;sendQuestion();
        if(wantsHotspot)sendHotspot();
      }
      if(event.data.type==='streaming-start')streaming=true;
      if(event.data.type==='streaming-stop'){streaming=false;sendQuestion();}
      if(event.data.type==='knot-error'){
        clearTimeout(timer);clearTimeout(readyTimer);
        if(event.data.fallback){forcedKnot=false;fallback('已按你的选择返回');}
        else fallback('未登录');
      }
      if(event.data.type==='creator-demo-switch'){
        forcedKnot=true;mode='knot';frameReady=false;clearTimeout(timer);clearTimeout(readyTimer);
        if(standaloneLink)standaloneLink.hidden=false;
        status.hidden=false;label.textContent='正在重新连接创作AI…';
        frame.src=knotSrc();
        waiting();
      }
      if(event.data.type==='creator-session-title'&&typeof event.data.text==='string')root.dispatchEvent(new CustomEvent('creator-agent-title',{detail:{text:event.data.text}}));
      if(event.data.type==='creator-session-list'&&Array.isArray(event.data.items))root.dispatchEvent(new CustomEvent('creator-agent-sessions',{detail:{items:event.data.items,source:event.data.source||'',active:event.data.active||''}}));
      if(event.data.type==='creator-session-missing')root.dispatchEvent(new CustomEvent('creator-agent-session-missing',{detail:{title:event.data.title||''}}));
      // The frame only reports an intent; the host owns the actual navigation.
      if(event.data.type==='creator-navigate'&&typeof event.data.key==='string')navigate?.(event.data.key);
    });
    waiting();body.append(frame);
  };
  // Connect once on first open, including a panel restored open on page reload.
  // Keeping the iframe mounted preserves the conversation across collapse/layout changes.
  let connected=false;
  const onOpen=()=>{
    if(connected||panel.hidden||root.host.hidden)return;
    connected=true;visibility.disconnect();connect();
  };
  const visibility=new MutationObserver(onOpen);
  visibility.observe(panel,{attributes:true,attributeFilter:['hidden']});
  visibility.observe(root.host,{attributes:true,attributeFilter:['hidden']});
  onOpen();
  // Push bubble on the page itself, above the collapsed launcher.
  const push=installHotspotPush({root,onOpen:()=>{open?.();requestHotspot();}});
  const pushTimer=setTimeout(()=>{if(!root.host.hidden)push.maybeShow();},1200);
  window.addEventListener('pagehide',()=>{clearTimeout(pushTimer);visibility.disconnect();},{once:true});
  return {ask(text){pendingQuestion=text;sendQuestion();}};
}
