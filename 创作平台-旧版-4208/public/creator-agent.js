/* Shared creator assistant. Model requests go only through the authenticated same-origin API. */
(()=>{
  if(window.top!==window.self||document.getElementById('creator-agent'))return;
  const host=document.createElement('div');host.id='creator-agent';document.body.append(host);
  const root=host.attachShadow({mode:'open'});
  const layoutCSS=document.createElement('link');layoutCSS.rel='stylesheet';layoutCSS.href='/creator-agent-layout.css?v=58';document.head.append(layoutCSS);
  const icon=(name)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/><path d="M20 2v4m-2-2h4"/>',float:'<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="10" y="10" width="9" height="8" rx="1" fill="white"/>',embed:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16m-8-8h5m-2-2 2 2-2 2"/>',minus:'<path d="M5 12h14"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',send:'<path d="m5 12 7-7 7 7M12 5v15"/>',add:'<path d="M12 5v14M5 12h14"/>',upload:'<path d="m8 8 4-4 4 4M12 4v11M4 15v5h16v-5"/>',content:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 14h5"/>',data:'<path d="M4 4v16h16M8 15v-4m5 4V7m5 8v-6"/>',income:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M16 11h5v5h-5zM6 5V3h11"/>',wide:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M9 9l-3 3 3 3m6-6 3 3-3 3"/>',narrow:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M6 9l3 3-3 3m12-6-3 3 3 3"/>'})[name]}</svg>`;
  const sideIcon=(name)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({new:'<path d="M12 5v14M5 12h14"/>',skills:'<path d="m12 3 2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z"/>',saved:'<path d="M6 4h12v16l-6-4-6 4Z"/>',auto:'<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5l3 2M17 3l3 3-3 3"/>',memory:'<rect x="4" y="6" width="16" height="13" rx="2"/><path d="M8 6V4h8v2M8 11h8M8 15h5"/>',history:'<path d="M3 11a9 9 0 1 1 2.5 7M3 4v7h7"/><path d="M12 7v5l3 2"/>',guide:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.7.4-1 1-1 1.8M12 17h.01"/>',panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>'})[name]||''}</svg>`;
  const mascot=()=>`<img class="mascot" src="/assets/creator-mascot.png?v=58" alt="" aria-hidden="true" width="42" height="35" decoding="async">`;
  root.innerHTML=`<link rel="stylesheet" href="/creator-agent.css?v=58"><div class="scrim" aria-hidden="true"></div><div class="launcher"><button class="open" aria-label="打开创作AI" aria-expanded="false" aria-controls="agent-panel">${mascot()}<span>创作AI</span></button></div><section id="agent-panel" role="dialog" aria-modal="false" aria-labelledby="agent-title" hidden><header><div class="identity"><span class="mark">${mascot()}</span><div><h2 id="agent-title">创作AI</h2><p>陪你完成每一步创作</p></div></div><div class="tools"><button class="sidebar-toggle" type="button" title="展开会话侧栏" aria-label="展开会话侧栏">${sideIcon('panel')}</button><button class="size-toggle" aria-pressed="false" title="切换宽屏" aria-label="切换宽屏">${icon('wide')}</button><button class="layout-toggle" aria-pressed="false" title="嵌入页面" aria-label="嵌入页面">${icon('embed')}</button><button data-state="compact" title="收起助手" aria-label="收起助手">${icon('close')}</button></div></header><div class="agent-body"><aside class="agent-sidebar" aria-label="助手会话导航"><div class="agent-sidebar__head"><span class="agent-sidebar__brand">会话空间</span><button class="agent-sidebar__fold" type="button" title="收起侧栏" aria-label="收起侧栏">${sideIcon('panel')}</button></div><nav class="agent-sidebar__nav" aria-label="助手功能"><button type="button" data-side="new">${sideIcon('new')}<span>开启新对话</span></button><button type="button" data-side="skills">${sideIcon('skills')}<span>能力库</span></button><button type="button" data-side="saved">${sideIcon('saved')}<span>我的收藏</span></button><button type="button" data-side="auto">${sideIcon('auto')}<span>自动化任务</span></button><button type="button" data-side="memory">${sideIcon('memory')}<span>我的记忆</span></button></nav><div class="agent-sidebar__history"><h3 id="agent-history-title">历史对话</h3><ul class="agent-sidebar__list"></ul><p class="agent-sidebar__note" hidden></p></div><button class="agent-sidebar__foot" type="button" data-side="guide">${sideIcon('guide')}<span>助手秘籍</span></button></aside><div class="agent-content"><div class="context"><i></i><span>创作平台</span></div><div class="scroll"><div class="welcome"><h3>今天想从哪里开始？</h3><p>告诉我你的需求，或选择下方入口。</p></div><div class="suggestions">${[['upload','发布作品','开始新的创作'],['content','管理内容','查看作品与项目'],['data','查看数据','了解内容表现'],['income','收益与结算','查看收益和账单']].map(([key,title,sub])=>`<button data-nav="${key}"><span>${icon(key)}</span><b>${title}<small>${sub}</small></b>${icon('right')}</button>`).join('')}</div><div class="messages" role="log" aria-live="polite" aria-relevant="additions"></div></div><footer><div class="modelbar"><label class="model-label">模型 <select aria-label="选择模型"><option value="hy3">HY3</option><option value="hy4">HY4</option></select></label><button class="new-chat" type="button">新对话</button></div><form><label for="agent-input" class="sr-only">输入你的需求</label><textarea id="agent-input" rows="2" maxlength="2000" placeholder="例如：我想发布一部新作品"></textarea><div class="composer-bottom"><span>Enter 发送 · Shift + Enter 换行</span><button class="send" aria-label="发送需求" disabled>${icon('send')}</button></div></form><label class="context-option"><input type="checkbox" checked> 携带当前页面栏目（不含表单内容）</label><p class="notice" role="status">正在连接 AI 服务…</p></footer><div class="agent-view" hidden><div class="agent-view__head"><div><h3 id="agent-view-title">能力库</h3><p id="agent-view-sub"></p></div><button class="agent-view__close" type="button" aria-label="关闭">${icon('close')}</button></div><div class="agent-view__body" id="agent-view-body"></div></div></div></div></section>`;
  const q=s=>root.querySelector(s),panel=q('section'),input=q('textarea');
  // A persistent mount outside #workspace survives SPA renders, as does the
  // optional rules service. Isolate the task styles from the SDK and shell.
  const dock=document.createElement('div');
  dock.className='task-dock';
  panel.append(dock);
  const taskRoot=dock.attachShadow({mode:'open'});
  taskRoot.innerHTML='<link rel="stylesheet" href="/center-assistant.css"><div style="height:100%;min-height:0"></div>';
  const taskMount=taskRoot.querySelector('div');
  const expandButton=document.createElement('button');
  expandButton.type='button';expandButton.className='expand-task';
  expandButton.title='展开为独立页面';expandButton.setAttribute('aria-label',expandButton.title);
  expandButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7"/></svg>';
  q('.tools').prepend(expandButton);
  const backButton=document.createElement('button');
  backButton.type='button';backButton.className='back-to-task';
  backButton.title='返回创作AI对话';backButton.setAttribute('aria-label',backButton.title);
  backButton.innerHTML=icon('right');
  q('.identity').prepend(backButton);
  let support=false,tasks;
  const admin=()=>document.body.classList.contains('admin');
  const standalone=()=>admin()&&isHome()&&new URLSearchParams(location.search).get('tool')==='assistant';
  function mountTasks(){
    if(!tasks){
      taskMount.textContent='正在打开创作AI…';
      tasks=import('/center-assistant.js').then(module=>{
        taskMount.replaceChildren();module.mountDock(taskMount);return module;
      }).catch(()=>{
        tasks=null;taskMount.textContent='暂时无法打开创作AI，请刷新页面重试。';
      });
    }
    return tasks;
  }
  expandButton.addEventListener('click',async()=>{
    const module=await mountTasks();
    if(module){module.expandDock();sync();}
  });
  backButton.addEventListener('click',()=>{
    support=false;
    setState(standalone()?'compact':'open');
  });
  window.addEventListener('creator-ai-open',()=>{
    support=false;setState('open');
  });
  let history=[],controller=null,busy=false,latestRetry=null,requestSerial=0;
  // Dify keeps the conversation on its own side, so the browser only carries a session id.
  function newSession(){try{return crypto.randomUUID();}catch{return 'local-'+Math.random().toString(36).slice(2)+Date.now().toString(36);}}
  let serviceMode='hy',sessionId=newSession();
  try{q('select').value=sessionStorage.getItem('creator-agent-model')==='hy4'?'hy4':'hy3';}catch{}
  q('select').addEventListener('change',()=>{try{sessionStorage.setItem('creator-agent-model',q('select').value);}catch{}});
  let floatingPosition=null,drag=null;
  try{const saved=JSON.parse(sessionStorage.getItem('creator-agent-position'));if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y))floatingPosition=saved;}catch{}
  // The assistant starts collapsed to a bottom-right launcher; opening it or
  // docking it into the page is the user's choice, remembered for the session.
  // Keys are versioned because the default changed after they first shipped.
  const STATE_KEY='creator-agent-state-v2',LAYOUT_KEY='creator-agent-layout-v2';
  // The old size key included automatic narrowing on dock. Only remember
  // sizes explicitly chosen for the floating window.
  const FLOAT_SIZE_KEY='creator-agent-float-size-v1';
  const isHome=()=>/^\/homepage\/?$/.test(location.pathname);
  let floatSize='wide',size;
  try{if(sessionStorage.getItem(FLOAT_SIZE_KEY)==='narrow')floatSize='narrow';}catch{}
  let state='compact',layout='floating';try{state=sessionStorage.getItem(STATE_KEY)||state;layout=sessionStorage.getItem(LAYOUT_KEY)||layout;}catch{};
  if(layout!=='embedded')layout='floating';
  if(!['open','compact'].includes(state))state='compact';
  function chooseLayout(next,preferredSize=floatSize){
    layout=next;
    floatSize=preferredSize;
    try{
      sessionStorage.setItem(LAYOUT_KEY,layout);
      sessionStorage.setItem(FLOAT_SIZE_KEY,floatSize);
    }catch{}
  }
  window.addEventListener('creator-ai-close',()=>setState('compact',false));
  // Switching tabs should reveal the destination, even after expanding a floating chat.
  document.addEventListener('click',e=>{
    if(standalone()&&state==='open'&&layout!=='embedded'&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey
      &&e.target.closest('.cc-tabs a:not([aria-current]),.cc-brand'))setState('compact',false);
  },true);
  function setState(next,focus=true){
    if(next==='compact')support=false;
    state=next;
    host.dataset.state=state;
    panel.hidden=state!=='open';
    q('.open').setAttribute('aria-expanded',String(state==='open'));
    sync();
    try{sessionStorage.setItem(STATE_KEY,state);}catch{}
    if(focus&&!host.hidden)(state==='open'?q('[data-state="compact"]'):q('.open')).focus();
  }
  function syncLayout(){
    const canEmbed=!standalone()&&window.innerWidth>=1100;
    const docked=canEmbed&&layout==='embedded';
    size=docked?'narrow':floatSize;
    if(admin()){
      const changed=taskMount.dataset.size!==size;
      taskMount.dataset.size=size;
      if(changed&&tasks)tasks.then(module=>module?.refreshAI());
    }
    host.dataset.size=size;
    const sizeButton=q('.size-toggle');
    if(sizeButton){
      const wide=size==='wide';
      sizeButton.setAttribute('aria-pressed',String(wide));
      const sizeLabel=wide?'切换窄屏':'切换宽屏';
      sizeButton.setAttribute('aria-label',sizeLabel);sizeButton.title=sizeLabel;
      sizeButton.innerHTML=icon(wide?'narrow':'wide');
    }
    const embedded=docked&&state==='open'&&!host.hidden;
    host.dataset.layout=embedded?'embedded':'floating';
    if(embedded)document.documentElement.dataset.agentLayout='embedded';else delete document.documentElement.dataset.agentLayout;
    const top=document.querySelector('body>header')?.getBoundingClientRect().bottom||60;
    host.style.setProperty('--agent-top',(Math.max(0,top)+(document.body.classList.contains('admin')?14:16))+'px');
    const button=q('.layout-toggle');button.setAttribute('aria-pressed',String(embedded));
    button.disabled=!canEmbed;
    const label=embedded?'切换为悬浮窗口':'嵌入页面';button.setAttribute('aria-label',label);button.title=label;
    button.innerHTML=icon(embedded?'float':'embed');
    q('header').title=size==='wide'?'宽屏悬浮':'拖拽移动窗口';
    panel.setAttribute('role',embedded?'complementary':'dialog');
    // Wide is edge-docked: a saved drag position would override right/bottom:0
    // and push the panel off-screen, so drop any inline placement there too.
    if(embedded||size==='wide'){for(const key of ['left','right','top','bottom','height'])panel.style.removeProperty(key);}else if(floatingPosition&&state==='open')placeFloating();
  }
  function sync(){
    const integrated=location.pathname.startsWith('/integrated/');
    if(!admin()||standalone()!==host.hasAttribute('data-standalone'))support=false;
    host.dataset.mode=admin()?(support?'support':'task'):'legacy';
    host.toggleAttribute('data-standalone',standalone());
    host.hidden=!(integrated||admin())||(standalone()&&!support);

    const space=document.querySelector('#space-select');
    q('.context span').textContent=integrated?'整合工作台':space?.selectedOptions[0]?.textContent||'创作平台';
    syncLayout();
    // The task module stays loaded across tabs, even when its panel is closed.
    const showTasks=!host.hidden&&!panel.hidden&&host.dataset.mode==='task';
    const reopening=showTasks&&taskMount.hidden;
    taskMount.hidden=!showTasks;
    if(!host.hidden&&state==='open'){
      if(!showTasks)ensureService();
      else if(reopening&&tasks)tasks.then(module=>module?.refreshAI());
      else mountTasks();
    }
  }
  function navigate(key){
    if(location.pathname.startsWith('/integrated/')){location.hash={upload:'create',content:'manage/video',data:'data',income:'finance'}[key];if(layout!=='embedded')setState('compact');return;}
    const side=document.querySelector('.sidebar');const links=Array.from(side?.querySelectorAll('a')||[]);
    const re={content:/内容管理|项目管理|视频管理/,data:/数据管理|数据分析|账号数据/,income:/收益管理|收益数据/};
    const link=key==='upload'?side?.querySelector('.publish-nav'):links.find(a=>re[key].test(a.textContent));
    if(link){if(layout!=='embedded')setState('compact');link.click();}else reply('当前品类暂未提供这个入口，可通过左侧菜单查看已开放的功能。');
  }
  function reply(text,action){const row=document.createElement('div');row.className='message assistant';row.textContent=text;if(action){const btn=document.createElement('button');btn.dataset.nav=action;btn.textContent={upload:'前往发布作品',content:'前往内容管理',data:'前往数据管理',income:'前往收益管理'}[action]+' →';row.append(btn);}q('.messages').append(row);q('.scroll').scrollTop=q('.scroll').scrollHeight;}
  root.addEventListener('click',e=>{
    if(e.target.classList?.contains('scrim')){setState('compact');return;}
    const b=e.target.closest('button');
    if(!b)return;
    if(b.classList.contains('size-toggle')){
      chooseLayout(standalone()?layout:'floating',size==='wide'?'narrow':'wide');
      syncLayout();
    }
    if(b.classList.contains('layout-toggle')){
      chooseLayout(layout==='embedded'?'floating':'embedded');
      syncLayout();
    }
    if(b.classList.contains('open'))setState('open');
    if(b.dataset.state)setState(b.dataset.state);
    if(b.dataset.nav)navigate(b.dataset.nav);
  });
  function placeFloating(){
    const top=Math.max(8,(document.querySelector('body>header')?.getBoundingClientRect().bottom||60)+8);
    const width=Math.min(panel.getBoundingClientRect().width||400,window.innerWidth-24),height=Math.min(680,Math.max(180,window.innerHeight-top-12));
    floatingPosition.x=Math.max(12,Math.min(floatingPosition.x,window.innerWidth-width-12));
    floatingPosition.y=Math.max(top,Math.min(floatingPosition.y,window.innerHeight-height-12));
    Object.assign(panel.style,{left:floatingPosition.x+'px',right:'auto',top:floatingPosition.y+'px',bottom:'auto',height:height+'px'});
  }
  const dragHandle=q('header');
  dragHandle.addEventListener('pointerdown',e=>{
    // The mascot must stay clickable: pointer capture would retarget its click.
    // Wide is edge-docked, so dragging it would have no visible effect.
    if(e.button!==0||size==='wide'||e.target.closest('button,.mascot'))return;
    const rect=panel.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top,offset:Math.min(e.clientX-rect.left,360),moved:false};
    dragHandle.setPointerCapture(e.pointerId);
  });
  dragHandle.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    if(!drag.moved){
      drag.moved=true;
      if(host.dataset.layout==='embedded'){
        chooseLayout('floating','narrow');
        drag.left=drag.x-drag.offset;
      }
    }
    floatingPosition={x:drag.left+dx,y:drag.top+dy};host.dataset.dragging='true';syncLayout();e.preventDefault();
  });
  function endDrag(){if(!drag)return;if(drag.moved){try{sessionStorage.setItem('creator-agent-position',JSON.stringify(floatingPosition));}catch{}}drag=null;delete host.dataset.dragging;}
  dragHandle.addEventListener('pointerup',endDrag);dragHandle.addEventListener('pointercancel',endDrag);dragHandle.addEventListener('lostpointercapture',endDrag);
  function updateSend(){q('.send').disabled=!busy&&!input.value.trim();q('.send').setAttribute('aria-label',busy?'停止生成':'发送需求');q('.send').title=busy?'停止生成':'发送需求';q('.send').innerHTML=busy?'<span class="stop-square"></span>':icon('send');}
  function notice(text,login=false){q('.notice').textContent=text;if(login){const a=document.createElement('a');a.textContent='登录 ChatGPT';a.href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search+location.hash);a.target='_top';q('.notice').append(' ',a);}}
  // The Dify app pins its own model inside the workflow, so the HY model picker is removed.
  function applyDify(){serviceMode='dify';q('.model-label').style.display='none';q('.modelbar').style.justifyContent='flex-end';q('#agent-title').textContent='创作AI';}
  async function checkService(){try{const r=await fetch('/api/agent',{credentials:'same-origin'}),d=await r.json();if(d.provider==='dify')applyDify();notice(!d.configured?'AI 服务暂未就绪':d.authenticated?'AI 回复仅供参考，关键操作由你确认':serviceMode==='dify'?'登录后可使用创作AI对话':'登录后可使用 HY3 / HY4 对话',d.configured&&!d.authenticated);}catch{notice('暂时无法连接 AI 服务');}}
  function pageContext(){if(!q('.context-option input').checked)return '';const area=document.querySelector('#workspace')||document.querySelector('main#app');return ['当前空间：'+q('.context span').textContent,'页面路径：'+location.pathname+location.hash,'页面栏目：'+[...area?.querySelectorAll('h1,h2,h3')||[]].slice(0,8).map(e=>e.textContent.trim().slice(0,60)).join('、')].join('\n');}
  async function generate(messages,model,context){
    const serial=++requestSerial;busy=true;controller=new AbortController();updateSend();root.querySelectorAll('[data-retry]').forEach(e=>e.remove());
    const dify=serviceMode==='dify',label=dify?'创作AI':model.toUpperCase();
    const payload=dify?{sessionId,query:messages.at(-1).content,context}:{model,messages,context};
    const pending=document.createElement('div');pending.className='message assistant pending';pending.textContent=label+' 正在思考…';q('.messages').append(pending);q('.scroll').scrollTop=q('.scroll').scrollHeight;
    try{const r=await fetch('/api/agent',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});const data=await r.json();if(!r.ok){if(r.status===401)notice('请先登录后继续',true);throw new Error(data.error||'请求未成功，请重试。');}if(serial!==requestSerial)return;
      pending.classList.remove('pending');pending.textContent=data.reply;const meta=document.createElement('small');meta.className='reply-meta';meta.textContent=label+(data.truncated?' · 回复达到长度上限，可继续追问':'');pending.append(meta);history=[...messages,{role:'assistant',content:data.reply}].slice(-12);latestRetry=null;notice('AI 回复仅供参考，关键操作由你确认');
    }catch(error){if(serial!==requestSerial)return;pending.classList.remove('pending');pending.textContent=error.name==='AbortError'?'已停止生成。':error.message||'网络异常，请重试。';const b=document.createElement('button');b.type='button';b.dataset.retry='true';b.textContent='重试';pending.append(b);latestRetry=()=>{pending.remove();generate(messages,model,context);};}
    finally{if(serial===requestSerial){busy=false;controller=null;updateSend();q('.scroll').scrollTop=q('.scroll').scrollHeight;}}
  }
  root.addEventListener('click',e=>{if(e.target.closest('[data-retry]')&&!busy)latestRetry?.();if(e.target.closest('.new-chat')){requestSerial++;controller?.abort();controller=null;busy=false;history=[];sessionId=newSession();latestRetry=null;q('.messages').replaceChildren();input.value='';updateSend();input.focus();}});
  input.addEventListener('input',updateSend);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy)q('form').requestSubmit();}});
  q('form').addEventListener('submit',e=>{e.preventDefault();if(busy){controller?.abort();return;}const value=input.value.trim();if(!value)return;const row=document.createElement('div');row.className='message user';row.textContent=value;q('.messages').append(row);input.value='';
    // Same behaviour as the Knot frame: open the page, let the model answer anyway.
    import('/creator-page-navigation.js?v=58').then(({detectNavigation})=>{const key=detectNavigation(value);if(key)navigate(key);}).catch(()=>{});
    generate([...history.slice(-6).map(m=>({...m,content:m.content.slice(0,4000)})),{role:'user',content:value}],q('select').value,pageContext());});
  // Knot config comes from /api/knot on both the local server and static hosting,
  // so the provider is decided by the enabled flag rather than the hostname.
  async function initializeService(){
    try{
      const response=await fetch('/api/knot',{credentials:'same-origin'});
      if(response.ok){const config=await response.json();if(config.enabled){const {mountKnot}=await import('/knot-agent.js?v=58');return mountKnot({root,panel,config,navigate,open:()=>setState('open')});}}
    }catch{}
    await checkService();
    return {ask(text){
      if(!text)return;
      input.value=text;q('select').value='hy4';updateSend();
      if(!busy)q('form').requestSubmit();
    }};
  }
  let service;
  const ensureService=()=>service||(service=initializeService());
  // Open the existing rules conversation only when requested. Do not forward
  // task history, book contents or form values to the customer service frame.
  window.creatorAskSupport=async text=>{
    if(!admin())return;
    support=true;
    setState('open',false);
    const rules=await ensureService();
    if(typeof text==='string'&&text.trim())rules?.ask(text.trim().slice(0,3000));
  };
  // The mascot is a character, not just an icon: it reacts when touched.
  const TIPS=['想不到选题？说一句「查热点」，我把最近的缺口捞给你。','开篇 3 秒决定完播，钩子先行、交代随后。','封面竖版 770×1080，主标题放中间蓝色区更安全。','卡住的时候告诉我卡在哪一步，我陪你往下拆。','发布前记得过一遍原创声明，别让审核卡住你。'];
  let tipTimer=null,tipIndex=Math.floor(Math.random()*TIPS.length);
  const bounce=(el)=>{if(!el)return;el.classList.remove('is-bouncing');void el.offsetWidth;el.classList.add('is-bouncing');setTimeout(()=>el.classList.remove('is-bouncing'),640);};
  root.addEventListener('click',e=>{
    const mascot=e.target.closest('.mascot');
    if(!mascot)return;
    bounce(mascot);
    // Only the header mascot talks; the launcher one just opens the panel.
    if(!mascot.closest('.mark'))return;
    e.stopPropagation();
    clearTimeout(tipTimer);
    root.querySelector('.mascot-tip')?.remove();
    const tip=document.createElement('div');tip.className='mascot-tip';tip.setAttribute('role','status');
    tip.textContent=TIPS[tipIndex++%TIPS.length];
    panel.append(tip);
    tipTimer=setTimeout(()=>tip.remove(),4600);
  });
  // ---- Conversation sidebar (wide panel only) ---------------------------
  // The shell owns this UI; it never reaches into the chat iframe. Commands go
  // through an event, and knot-agent.js forwards them to whichever frame is
  // active (real SDK or the login-free demo).
  const command=(action,text)=>root.dispatchEvent(new CustomEvent('creator-agent-command',{detail:{action,text}}));
  const SKILLS=[
    ['全网热点追踪','从当期热点里挑出与你赛道匹配的缺口','查一下最近的全网热点'],
    ['选题推荐','把一条热点展开成 3 个差异化角度','帮我做选题推荐'],
    ['作品诊断','定位封面、标题、开篇哪一环掉人','帮我诊断一下作品数据'],
    ['一周数据复盘','汇总过去一周的作品表现与变化','帮我做一周数据复盘'],
    ['爆款对比','对比同类高表现作品的结构差异','帮我做爆款对比'],
    ['生成配图','按封面规范产出可用的竖版配图','封面有什么规范'],
    ['变现状态诊断','查看已开通与可开通的权益','变现状态怎么诊断'],
    ['规范答疑','审核、原创声明、结算口径速查','发布作品有什么规范']
  ];
  // History is not invented here any more: the chat frame reports its real
  // conversations, and the sidebar renders only what it receives.
  const PLACEHOLDERS={
    saved:['我的收藏','把值得复用的回答和热点线索收进来，随时接着聊。','演示原型暂未接入收藏存储；正式版本需由平台后端按创作号持久化，并支持取消收藏与批量管理。'],
    auto:['自动化任务','让助手定时跑选题推荐、数据诊断，到点主动汇报。','演示原型暂未接入定时任务；正式版本需要平台侧调度、消息触达与任务开关，且要给用户明确的关闭入口。'],
    memory:['我的记忆','记住你的赛道、常用口径和创作偏好，减少重复交代。','演示原型暂未接入长期记忆；正式版本需先定清楚记什么、谁能看、怎么删除，再谈个性化。'],
    guide:['助手秘籍','从会用到善用，几个高频用法。','试试输入「查热点」调出榜单，点任一条让它展开选题；也可以问封面规范、收益口径，或说「怎么传作品」，左侧页面会直接跳到对应功能。']
  };
  let sessions=[],activeId='',sessionSource='';
  const historyList=q('.agent-sidebar__list');
  const view=q('.agent-view'),viewTitle=q('#agent-view-title'),viewSub=q('#agent-view-sub'),viewBody=q('#agent-view-body');
  const navButtons=()=>root.querySelectorAll('[data-side]');
  const historyTitle=q('#agent-history-title'),historyNote=q('.agent-sidebar__note');
  const renderHistory=()=>{
    historyList.replaceChildren();
    historyTitle.textContent=sessionSource==='demo'?'历史对话 · 演示':'历史对话';
    if(!sessions.length){
      const li=document.createElement('li');li.className='agent-sidebar__empty';
      li.textContent='暂无历史会话';historyList.append(li);return;
    }
    for(const item of sessions){
      const li=document.createElement('li');
      const b=document.createElement('button');b.type='button';b.dataset.session=item.id;
      b.setAttribute('aria-current',String(item.id===activeId));
      b.innerHTML=sideIcon('history')+'<span></span>';
      b.querySelector('span').textContent=item.title;
      li.append(b);historyList.append(li);
    }
  };
  const flashNote=text=>{historyNote.textContent=text;historyNote.hidden=false;setTimeout(()=>{historyNote.hidden=true;},3200);};
  const hideView=()=>{view.hidden=true;navButtons().forEach(b=>b.removeAttribute('aria-current'));};
  const showView=(title,subtitle,build)=>{
    viewTitle.textContent=title;viewSub.textContent=subtitle;viewBody.replaceChildren();
    build(viewBody);navButtons().forEach(b=>b.removeAttribute('aria-current'));view.hidden=false;
  };
  const openSkills=()=>{
    showView('能力库','把高频动作沉淀成能力，点一张卡直接开始一轮对话。',body=>{
      const grid=document.createElement('div');grid.className='agent-skills__grid';
      for(const [name,desc,prompt] of SKILLS){
        const card=document.createElement('button');card.type='button';card.className='agent-skill';
        card.dataset.title=name;card.dataset.prompt=prompt;
        card.innerHTML='<i>'+sideIcon('skills')+'</i><span><b></b><small></small></span>';
        card.querySelector('b').textContent=name;card.querySelector('small').textContent=desc;
        grid.append(card);
      }
      body.append(grid);
    });
    q('[data-side=skills]')?.setAttribute('aria-current','true');
  };
  const openPlaceholder=(key)=>{
    const [title,subtitle,text]=PLACEHOLDERS[key];
    showView(title,subtitle,body=>{
      const box=document.createElement('div');box.className='agent-placeholder';
      const strong=document.createElement('strong');strong.textContent='原型说明';
      box.append(strong,document.createTextNode(text));body.append(box);
    });
    q('[data-side='+key+']')?.setAttribute('aria-current','true');
  };
  const refreshHistory=()=>setTimeout(()=>command('refresh-history'),900);
  const startSession=prompt=>{
    hideView();
    command('new');
    // The real SDK creates a conversation asynchronously; sending into it
    // immediately can drop the prompt. The demo frame clears synchronously.
    if(prompt)setTimeout(()=>command('ask',prompt),300);
    refreshHistory();
  };
  const selectSession=id=>{
    const item=sessions.find(s=>s.id===id);if(!item)return;
    activeId=id;renderHistory();hideView();
    // Switch the real conversation instead of replaying a look-alike prompt.
    command('open-session',item.title);
  };
  root.addEventListener('click',e=>{
    if(e.target.closest('.size-toggle,.layout-toggle')){hideView();delete host.dataset.sidebar;}
    if(e.target.closest('.agent-sidebar__fold')){host.dataset.sidebar='closed';return;}
    if(e.target.closest('.sidebar-toggle')){delete host.dataset.sidebar;return;}
    if(e.target.closest('.agent-view__close')){hideView();return;}
    const skill=e.target.closest('.agent-skill');
    if(skill){startSession(skill.dataset.prompt);return;}
    const history=e.target.closest('[data-session]');
    if(history){selectSession(history.dataset.session);return;}
    const side=e.target.closest('[data-side]');
    if(!side)return;
    const key=side.dataset.side;
    if(key==='new'){startSession();return;}
    if(key==='skills'){openSkills();return;}
    if(PLACEHOLDERS[key])openPlaceholder(key);
  });
  // The chat frame is the single source of truth. Matching by title keeps the
  // highlight stable when the list is refreshed after a new message.
  root.addEventListener('creator-agent-sessions',e=>{
    const items=Array.isArray(e.detail?.items)?e.detail.items:[];
    sessionSource=String(e.detail?.source||'');
    const previous=String(e.detail?.active||'')||sessions.find(s=>s.id===activeId)?.title||'';
    sessions=items.filter(t=>typeof t==='string'&&t.trim()).slice(0,30).map((title,i)=>({id:'conv-'+i,title:title.trim()}));
    activeId=(previous&&sessions.find(s=>s.title===previous)?.id)||sessions[0]?.id||'';
    renderHistory();
  });
  root.addEventListener('creator-agent-session-missing',()=>flashNote('该会话已不在列表中，可以开启新对话。'));
  root.addEventListener('creator-agent-title',e=>{
    const text=String(e.detail?.text||'').trim();if(!text||sessionSource!=='demo')return;
    const item=sessions.find(s=>s.id===activeId);
    if(item){item.title=text;renderHistory();}
  });
  renderHistory();

  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state==='open'&&!host.hidden){setState('compact');}});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class','data-space','data-page']});
  window.addEventListener('resize',syncLayout);window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);setState(state,false);sync();
})();
