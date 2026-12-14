import { installHumanSupport } from './creator-human-support.js?v=58';
import { installPageNavigation } from './creator-page-navigation.js?v=58';
import { installHotspot, installHotspotIntent, askAgent } from './creator-hotspot.js?v=58';

(async()=>{
  // Capture-phase order matters: a prompt consumed by an earlier handler must
  // not reach the later ones, so the page never moves on a cancelled send.
  const humanSupport=installHumanSupport();
  const hotspot=installHotspot(document);
  const hotspotIntent=installHotspotIntent(document,request=>hotspot.showBoard(request));
  const pageNavigation=installPageNavigation(document,key=>window.parent.postMessage({type:'creator-navigate',key},location.origin));
  const status=document.getElementById('status');
  const report=(type,extra={})=>window.parent.postMessage({type,...extra},location.origin);
  // Opt-in observability for the SDK DOM bridge. Only shown when the frame is
  // opened with ?debug=1, so a shared prototype never exposes this panel.
  const DEBUG=new URLSearchParams(location.search).has('debug');
  let debugPanel;
  const debugLog=text=>{
    if(!DEBUG)return;
    if(!debugPanel){
      debugPanel=document.createElement('pre');
      debugPanel.setAttribute('data-creator-debug','');
      debugPanel.style.cssText='position:fixed;right:8px;top:8px;z-index:2147483647;max-width:420px;max-height:340px;overflow:auto;margin:0;padding:10px;background:#10232b;color:#8ef0d4;font:11px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap;border:1px solid #2b6d63;border-radius:8px;pointer-events:none';
      document.body.append(debugPanel);
    }
    debugPanel.textContent=(debugPanel.textContent+'\n'+text).trim().split('\n').slice(-18).join('\n');
  };

  // ---- Session list bridge ------------------------------------------------
  // The SDK owns the real conversations but exposes no public list API. Its
  // history dropdown is the only reliable source, so open it briefly, read the
  // visible titles and close it again. Deliberately heuristic: class names in
  // the hosted SDK change between releases, while the search placeholder and
  // the button-per-conversation shape have stayed stable.
  const HISTORY_SEARCH='input[placeholder="搜索历史会话"]';
  const OWN_UI='.creator-hotspot,.creator-human-support,.creator-knot-fallback,.agent-skill';
  const clean=value=>String(value||'').replace(/\s+/g,' ').trim();
  const waitFor=(predicate,timeout=1600)=>new Promise(resolve=>{
    const started=Date.now();
    const tick=()=>{if(predicate()||Date.now()-started>timeout)resolve();else setTimeout(tick,120);};
    tick();
  });
  const historyPanel=()=>{
    const search=document.querySelector(HISTORY_SEARCH);
    if(!search)return null;
    let node=search.parentElement;
    for(let depth=0;depth<5&&node;depth++,node=node.parentElement){
      const buttons=[...node.querySelectorAll('button')].filter(b=>{
        const text=clean(b.textContent);
        return text.length>=2&&text.length<=64&&!b.hasAttribute('aria-label')
          &&b.getAttribute('role')!=='tab'&&!b.closest(OWN_UI)&&!/人想看|上一页|下一页/.test(text);
      });
      if(buttons.length>=3)return {root:node,buttons};
    }
    return null;
  };
  const historyVisible=()=>Boolean(document.querySelector(HISTORY_SEARCH));
  const toggleHistory=open=>{
    const button=document.querySelector('.ag-conversation-history__btn');
    const visible=historyVisible();
    debugLog('toggle('+open+') visible='+visible+' btn='+Boolean(button));
    if(open===visible)return;
    button?.click();
    if(!open)setTimeout(()=>{
      if(historyVisible())document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    },120);
  };
  let collecting=false;
  const collectHistory=async()=>{
    if(collecting)return;
    collecting=true;
    try{
      toggleHistory(true);
      await waitFor(()=>Boolean(historyPanel()));
      const found=historyPanel();
      const items=found?found.buttons.slice(0,30).map(b=>clean(b.textContent)).filter(Boolean):[];
      debugLog('collect buttons='+items.length+' visible='+historyVisible()+' first='+items.slice(0,2).join(' / '));
      report('creator-session-list',{items,source:'knot'});
      toggleHistory(false);
    }finally{collecting=false;}
  };
  const openSession=async title=>{
    const wanted=clean(title);
    debugLog('OPEN-SESSION: '+wanted);
    toggleHistory(true);
    await waitFor(()=>Boolean(historyPanel()));
    const found=historyPanel();
    const titles=found?found.buttons.map(b=>clean(b.textContent)):[];
    debugLog('  after open: buttons='+titles.length+' visible='+historyVisible());
    debugLog('  first: '+titles.slice(0,4).join(' / '));
    const target=found?.buttons.find(b=>clean(b.textContent)===wanted)
      ||found?.buttons.find(b=>clean(b.textContent).includes(wanted.slice(0,8)));
    debugLog('  matched='+(target?clean(target.textContent):'NONE')+' tag='+(target?.tagName||'-'));
    if(target){target.click();report('creator-session-opened',{title:wanted});}
    else report('creator-session-missing',{title:wanted});
    debugLog('  visible right after click='+historyVisible());
    setTimeout(()=>{
      debugLog('  visible at +150ms='+historyVisible());
      toggleHistory(false);
    },150);
  };

  // The SDK renders raw browser errors ("Failed to fetch" on Chrome,
  // "Load failed" on iOS WebKit) into the conversation when its request to
  // knot.woa.com has no iOA session. Never show that string to a viewer: tell
  // the host to fall back, and leave a self-contained notice in case the host
  // was explicitly asked to stay on the real assistant.
  const ERROR_TEXT=/failed to fetch|load failed|networkerror when attempting to fetch resource/i;
  let guard,errorReported=false;
  const installErrorGuard=()=>{
    const notice=document.createElement('div');
    notice.className='creator-knot-fallback';notice.setAttribute('role','alert');notice.hidden=true;
    const text=document.createElement('p');
    text.textContent='创作AI需要内网登录态，当前浏览器未能连上。';
    const actions=document.createElement('div');
    const again=document.createElement('button');again.type='button';again.textContent='重新连接';
    again.addEventListener('click',()=>location.reload());
    const demo=document.createElement('button');demo.type='button';demo.textContent='用演示模式继续';
    demo.addEventListener('click',()=>report('knot-error',{fallback:true}));
    actions.append(again,demo);notice.append(text,actions);document.body.append(notice);
    const scan=()=>{
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      let found=false;
      while(walker.nextNode()){
        const value=walker.currentNode.nodeValue||'';
        if(ERROR_TEXT.test(value)&&!walker.currentNode.parentElement?.closest('.creator-knot-fallback')){found=true;break;}
      }
      if(!found)return;
      notice.hidden=false;
      if(!errorReported){errorReported=true;report('knot-error');}
    };
    guard=new MutationObserver(scan);
    guard.observe(document.body,{subtree:true,childList:true,characterData:true});
    scan();
    return ()=>guard.disconnect();
  };
  const progress=document.createElement('div');
  progress.id='creator-progress';progress.setAttribute('role','status');progress.setAttribute('aria-live','polite');progress.hidden=true;
  // Pinned just above the composer instead of inserted into the SDK's own tree,
  // so a re-render cannot strip it and it never floats above the conversation.
  document.body.append(progress);
  const anchorProgress=()=>{
    const editor=document.querySelector('#chat textarea');
    const composer=editor?.closest('[class*="input"],[class*="composer"],[class*="footer"]')||editor;
    const top=composer?.getBoundingClientRect().top;
    progress.style.bottom=(Number.isFinite(top)&&top>0?Math.max(8,window.innerHeight-top+8):76)+'px';
  };
  const showProgress=(text)=>{progress.textContent=text;anchorProgress();progress.hidden=false;};
  window.addEventListener('resize',()=>{if(!progress.hidden)anchorProgress();});
  let streaming=false,sawTools=false;
  const updateProgress=()=>{
    if(!streaming)return;
    // The SDK also mounts an empty trailing message. Do not treat it as the active reply.
    const pending=Array.from(document.querySelectorAll('.ag-tool')).filter(tool=>tool.querySelector('.ag-tool-status--loading'));
    sawTools ||= pending.length>0;
    const searching=pending.some(tool=>/knowledge_search|knowledgebase_search/.test(tool.querySelector('.ag-tool-desc')?.textContent||''));
    const answering=Boolean(document.querySelector('.ag-markdown[data-cursor="true"]'));
    const text=searching?'正在查询知识库…':pending.length?'正在处理相关信息…':sawTools||answering?'正在整理回答…':'正在处理你的问题…';
    if(progress.textContent!==text)showProgress(text);
  };
  const observer=new MutationObserver(updateProgress);
  try{
    const agentId=new URLSearchParams(location.search).get('agentId');
    if(!agentId||agentId.length>512||/[\s<>]/.test(agentId))throw new Error('缺少智能体标识');
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='https://assets.knot.tencent.com/chat/latest/sdk.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
    });
    const chat=await window.ChatSDK.init({
      service:{agentId,baseURL:'https://knot.woa.com',model:'hy4',enableWorkspaceSelector:true},
      header:{title:'创作AI',showClose:false},
      showModels:false,
      empty:'',initialConversation:true,ui:{enableShare:false,thinking:{simple:true}},autoLogin:true
    });
    let sdkReady=false,bridgeReady=false;
    chat.on('ready',()=>{sdkReady=true;if(bridgeReady)report('ready');});
    chat.on('streaming-start',()=>{streaming=true;sawTools=false;showProgress('正在处理你的问题…');report('streaming-start');});
    chat.on('streaming-stop',()=>{streaming=false;progress.hidden=true;report('streaming-stop');setTimeout(()=>collectHistory(),900);});
    // CHANGE_CONVERSATION also fires when the first prompt receives its server ID;
    // it must not clear an in-flight progress indicator.
    // It also fires while the SDK restores history on load, which is not a user
    // action: clearing the board there would also drop its saved state.
    let settled=false;setTimeout(()=>{settled=true;},4000);
    chat.on('new-conversation',()=>{streaming=false;progress.hidden=true;humanSupport.clear();if(settled)hotspot.clear();});
    chat.on('change-conversation',()=>{humanSupport.clear();if(settled)hotspot.clear();});
    chat.config.service.on('auth:login-required',()=>{
      // Inside a cross-origin iframe the iOA login prompt is a dead end for
      // most viewers (third-party cookies / no phone confirmation). Let the
      // host fall back immediately; the demo banner offers a way back, and a
      // manual switch is protected from being auto-undone.
      status.replaceChildren(document.createTextNode('请完成登录后，点击重试。 '));status.hidden=false;
      const retry=document.createElement('button');retry.textContent='重试';status.append(retry);
      retry.onclick=async()=>{try{await chat.refresh();status.hidden=true;}catch{report('knot-error');}};
      const demo=document.createElement('button');demo.textContent='用演示模式继续';demo.style.marginLeft='8px';
      demo.onclick=()=>report('knot-error',{fallback:true});
      status.append(demo);
      report('knot-error');
    });
    status.hidden=true;
    await chat.show(document.getElementById('chat'));
    const disposeErrorGuard=installErrorGuard();
    observer.observe(document.getElementById('chat'),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
    // The SDK restores its own history asynchronously; re-add the board after it.
    setTimeout(()=>hotspot.restore(),900);
    // First sync of the real conversation list into the shell's sidebar.
    setTimeout(()=>collectHistory(),1600);
    // The SDK exposes these controls but no public imperative history/new API.
    // Keep the SDK's own session logic and forward only these two UI commands.
    const controls={new:'.ag-new-conversation-btn',history:'.ag-conversation-history__btn'};
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='creator-chat-command')return;
      // The page-level push bubble asks for the board once the frame is ready.
      if(event.data.action==='hotspot'){hotspot.showBoard('立即查看热点');return;}
      // A capability or history item in the sidebar starts a real prompt.
      if(event.data.action==='ask'&&typeof event.data.text==='string'){askAgent(document,event.data.text);return;}
      if(event.data.action==='open-session'&&typeof event.data.text==='string'){openSession(event.data.text);return;}
      if(event.data.action==='refresh-history'){collectHistory();return;}
      const selector=controls[event.data.action];
      if(event.data.action==='new'){humanSupport.clear();hotspot.clear();}
      if(selector)document.querySelector(selector)?.click();
    });
    bridgeReady=true;
    if(sdkReady) report('ready');
    window.addEventListener('pagehide',()=>{humanSupport.dispose();hotspotIntent.dispose();pageNavigation.dispose();observer.disconnect();disposeErrorGuard();chat.dispose();},{once:true});
  }catch{
    status.textContent='创作AI暂时无法连接，请检查网络和登录状态后重试。';
    report('knot-error');
  }
})();
