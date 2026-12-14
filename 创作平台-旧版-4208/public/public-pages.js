/* Public cooperation pages. Source: visible mp.v.qq.com/subPage pages, 2026-11-03. */
let publicPageStyles = [], publicStyleIndex = 0;
function prStyle(desktop = {}, mobile = {}) {
  const cls = 'pr-style-' + publicStyleIndex++;
  if (Object.keys(mobile).length) publicPageStyles.push(`.detail-page .${cls}{${styles(mobile).split(';').map(s=>s+'!important').join(';')}}`);
  return `class="${cls}" style="${styles(desktop)}"`;
}
function publicApplyLabel(id) { return id === '1' ? '点击开通' : id === 'kids' ? '成片/承制合作' : id === 'ai_drama' ? '了解合作流程' : '申请开通'; }
function publicApplyButton(id, label, branch = '') {
  if (id === 'ai_drama') return `<div class="pr-hero-actions"><button class="pill" data-public-enter="net_film">AI电影合作</button><button class="pill" data-public-enter="micro_short_drama">AI短剧合作</button></div>`;
  return `<button class="pill" data-public-apply="${esc(id)}" data-branch="${esc(branch)}">${esc(label || publicApplyLabel(id))}</button>`;
}
function renderPublicNode(n, ctx = {}, page = {}) {
  if (n.hidden) return '';
  const val = n.props ? ctx[n.props] : n.text;
  const attr = prStyle(n.style, n.h5Style);
  switch(n.type) {
    case 'flexBox': return `<div class="detail-flex"><div ${attr}>${(n.data||[]).map(row=>`<div ${prStyle(n.childStyle,n.childH5Style)}>${(n.child||[]).map(c=>renderPublicNode(c,row,page)).join('')}</div>`).join('')}</div>`;
    case 'img': return `<img ${attr} loading="lazy" src="${esc(asset(val||n.url))}" alt="${esc(ctx.title||ctx.text||'')}">`;
    case 'video': {
      const v = val || n.data || ctx;
      const url = v.link || (v.vid ? `https://v.qq.com/x/page/${v.vid}.html` : '');
      return `<div ${attr}>${url?`<a class="pr-video" href="${esc(url)}" target="_blank" rel="noopener">`:'<div class="pr-video">'}<div class="pr-video-cover">${pic(v.cover||v.url||v.image,v.title)}<span class="pr-video-play" aria-hidden="true">▷</span><div class="pr-video-title">${esc(v.title||'')}${v.creator?'@'+esc(v.creator):''}</div></div>${url?'</a>':'</div>'}</div>`;
    }
    case 'table': return `<div class="pr-table-scroll"><div ${attr}><table class="pr-table"><thead><tr>${(n.column||[]).map(c=>`<th ${prStyle(c.style,c.h5Style)}>${safeHTML(c.label)}</th>`).join('')}</tr></thead><tbody>${(n.data||[]).map(row=>`<tr>${(Array.isArray(row)?row:Object.values(row)).map((c,i)=>`<td ${prStyle(n.column?.[i]?.style,n.column?.[i]?.h5Style)}>${safeHTML(typeof c==='object'?c.text||c.label||'':c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    case 'contact': return `<div ${attr}>${n.wechat?`<div ${prStyle(n.wechat.style,n.wechat.h5Style)}><span class="pr-contact-icon" aria-hidden="true">${prIcon('chat')}</span>${safeHTML(n.wechat.text)}</div>`:''}${n.email?`<div ${prStyle(n.email.style,n.email.h5Style)}><span class="pr-contact-icon" aria-hidden="true">${prIcon('mail')}</span>${safeHTML(n.email.text)}</div>`:''}${n.qrcode&&page.qrCode?`<div ${prStyle(n.qrcode.outStyle,n.qrcode.h5OutStyle)}><img src="${esc(asset(page.qrCode))}" alt="联系二维码" ${prStyle(n.qrcode.style,n.qrcode.h5Style)}></div>`:''}${n.button?`<div ${prStyle(n.button.outStyle,n.button.h5OutStyle)}>${publicApplyButton(page.cooperationType)}</div>`:''}</div>`;
    case 'benefit': return `<div class="pr-benefit"><span class="pr-benefit-icon" aria-hidden="true">¥</span><div ${attr}>${safeHTML(val)}</div></div>`;
    case 'inCode.CoopVerticalGroup': return renderVerticalCooperation();
    default: {
      const tag=n.type==='p'?'p':'div';
      const mobile=n.h5Props?ctx[n.h5Props]:n.h5Text;
      return `<${tag} ${attr}>${mobile?`<span class="pr-desktop-text">${safeHTML(val)}</span><span class="pr-mobile-text">${safeHTML(mobile)}</span>`:safeHTML(val||'')}</${tag}>`;
    }
  }
}
function prIcon(name) {
  return name==='mail'?'<svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM3 6l9 7 9-7"/></svg>':'<svg viewBox="0 0 24 24"><path d="M20 11c0 4-4 7-8 7H8l-5 3 1-5c-2-2-2-4-2-5 0-5 4-8 9-8s9 3 9 8z"/><path d="M7 10h1m4 0h1m3 0h1"/></svg>';
}
function renderPublicDetail(id) {
  const p=DATA.details[id],cat=DATA.categories.find(c=>c.cooperationType===id);
  if(!p) { publicHome(); return; }
  publicPageStyles=[];publicStyleIndex=0;
  document.body.className='public detail-page';
  document.body.dataset.publicCategory=id;
  $('#menu-toggle').hidden=true;
  const actions=id==='vertical_short_series'?`${publicApplyButton(id,'成片合作','finished')}${publicApplyButton(id,'剧本合作','script')}<button class="pill" disabled title="当前合作暂未开放">承制合作</button>`:publicApplyButton(id);
  const sections=p.content.filter(s=>!s.hidden).map(s=>`<section class="detail-section" ${s.name?`aria-label="${esc(s.name)}"`:''}><div ${prStyle(s.outStyle,s.h5OutStyle)}>${s.name?`<h2>${safeHTML(s.name)}</h2>`:''}<div ${prStyle(s.style,s.h5Style)}>${(s.data||[]).map(n=>renderPublicNode(n,{},p)).join('')}</div></div></section>`).join('');
  $('#app').innerHTML=`<section class="detail-hero ${id==='ai_drama'?'ai-hero':''}" style="background-image:url('${asset(p.bgImage)}')"><div class="pr-hero-inner"><div class="detail-intro">${id==='ai_drama'?'<span class="pr-new-label">AI 创作 · 新增方案</span>':''}<h1>${esc(p.cooperationTypeCname||cat?.name||'创作合作')}</h1><p>${esc(p.intro)}</p><div class="pr-hero-actions">${actions}</div></div>${p.personImage?pic(p.personImage,'','detail-person'):''}</div></section><div class="detail-content">${sections}</div><div class="detail-end"><a href="/online/#categories" data-pr-back>‹ 返回合作品类</a><a href="mailto:vip_open@tencent.com">vip_open@tencent.com</a></div>${footer()}<style>@media(max-width:800px){${publicPageStyles.join('\n')}}</style>`;
  if(id==='vertical_short_series') setVerticalCooperation('finished');
  window.scrollTo(0,0);
}
const verticalPolicies={
  finished:{labels:[['用户类型','面向专业制作机构开放'],['收益模式','时长分账'],['分账周期说明','分账周期=授权周期，授权时间到期后可选择续期或下架专辑，续期后仍可按照该政策计算收益'],['首发形式定义','授权作品在腾讯视频上架时间不得晚于全网主流长短视频平台']],formula:['总时长分账收益 = 基础分账 + 激励分账'],notes:['基础分账 = 有效观看时长（< 100万分钟） * 基础单价/小时','激励分账 = 有效观看时长（≥ 100万分钟） * 激励单价/小时'],columns:['合作性质','基础单价','激励单价'],rows:[['独家','1.5元/小时','3.0元/小时'],['非独家首发','1.0元/小时','2.0元/小时'],['非独家非首发','0.3元/小时','0.6元/小时']]},
  script:{labels:[['用户类型','面向个人编剧、编剧工作室、专业制作机构开放'],['收益模式','保底稿费+后验奖励'],['合作要求','原创首发未签约的独家作品，完稿不低于 50 集，全剧不少于 70 分钟']],formula:['剧本合作收益 = 保底稿费+后验奖励'],columns:['剧本评级','保底稿费','播后评级','后验奖励'],rows:[['S+','12 万','S+','10 万'],['S','7 万','S','5 万'],['A','5 万','S','5 万']],after:['播后评级 S+ 需有效播放时长 ≥ 5000万分钟','播后评级 S 需有效播放时长 ≥ 3000万分钟']},
  production:{labels:[['用户类型','面向导演、导演个人工作室、专业制作机构开放'],['合作要求','独家定制内容，单集 1-3 分钟，50 集以上，或总时长不低于 70 分钟']],formula:['导演收益 = 导演费用 + 爆款后验激励','承制公司收益 = 承制费用 + 爆款后验激励'],columns:['播后评级','导演奖金激励','制作公司奖金激励'],rows:[['S+','10 万','20 万'],['S','5 万','10 万']],after:['播后评级 S+ 需有效播放时长 ≥ 5000万分钟','播后评级 S 需有效播放时长 ≥ 3000万分钟']}
};
function renderVerticalCooperation(){return `<div class="pr-cooperation"><p class="pr-coop-lead">我们提供多种合作模式，以满足不同创作需求。无论您是制作机构、编剧还是导演，都能找到适合的合作方式<br>查看 <button data-pr-rule="requirements">内容合作要求</button> 及 <button data-pr-rule="values">价值观说明</button></p><div class="pr-coop-tabs" role="tablist" aria-label="合作方式">${[['finished','成片合作'],['script','剧本合作'],['production','承制合作']].map(([key,name])=>`<button id="coop-${key}" role="tab" data-coop-tab="${key}" aria-controls="pr-coop-panel" aria-selected="${key==='finished'}"><img src="/assets/coop-${key}.svg" alt="">${name}</button>`).join('')}</div><div id="pr-coop-panel" role="tabpanel"></div></div>`;}
function setVerticalCooperation(key){const d=verticalPolicies[key],panel=$('#pr-coop-panel');if(!d||!panel)return;$$('[data-coop-tab]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.coopTab===key));b.tabIndex=b.dataset.coopTab===key?0:-1;});panel.setAttribute('aria-labelledby','coop-'+key);panel.innerHTML=`<div class="pr-coop-layout"><dl>${d.labels.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="pr-coop-revenue">${d.formula.map(t=>`<h3>${t}</h3>`).join('')}${d.notes?`<ul>${d.notes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}<div class="pr-table-scroll"><table class="pr-table"><thead><tr>${d.columns.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${d.rows.map(r=>`<tr>${r.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${d.after?`<ul>${d.after.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}${key==='production'?'<p class="pr-unavailable">当前合作暂未开放，敬请期待</p>':''}</div></div>`;}
function showPublicApplication(id,branch='') {
  if(id==='ai_drama') {modal('AI剧 · 合作流程',`<p>提交创作意向 → 提供作品资料与样片 → 合作评估 → 确认合作方案</p><p class="muted">AI剧为本次新增方案。准入资质、收益规则和正式申请流程待确定；当前不提交真实申请。</p><button class="pill" data-action="close-modal">我知道了</button>`);return;}
  const name=DATA.categories.find(c=>c.cooperationType===id)?.name||'创作平台';
  const hasSpace=['1','micro_short_drama','vertical_short_series','net_series','net_film','kairos','knowledge','interaction_video'].includes(id);
  modal('账号登录',`<p>登录后申请开通${esc(name)}${branch==='script'?' · 剧本合作':''}</p><div class="tabs" data-local-tabs><button class="active">微信登录</button><button>QQ登录</button><button>手机号登录</button></div><div class="login-demo"><img src="/assets/logo.svg" alt="腾讯视频"><h3>交互演示账号</h3><p>不收集真实账号、密码或验证码</p>${hasSpace?`<button class="pill" data-public-enter="${esc(id)}" data-branch="${esc(branch)}">进入${esc(name)}空间</button>`:`<p>该品类展示合作介绍与申请登录流程，入驻审核尚未接入。</p><button class="pill" data-action="close-modal">返回合作介绍</button>`}</div>`);
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-pr-back]');if(a){e.preventDefault();go('/online/#categories');return;}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.coopTab){setVerticalCooperation(b.dataset.coopTab);return;}
  if(b.dataset.publicApply){showPublicApplication(b.dataset.publicApply,b.dataset.branch);return;}
  if(b.dataset.publicEnter){const id=b.dataset.publicEnter;const mode=id==='1'?'self':id==='net_series'?'net':id==='vertical_short_series'?(b.dataset.branch==='script'?'vertical_short_series':'self'):id;currentMode=mode;sessionStorage.setItem('creator-mode',mode);go(`/homepage${mode==='self'?'':'?space='+encodeURIComponent(mode)}`);return;}
  if(b.dataset.prRule){const requirements=['符合国家法律法规以及相关政策规定','版权归属清晰，不存在侵犯任何第三方合法权益的情形','同一作品不得出现多个发行版本，如经删改应保持全平台一致','仅限竖屏项目合作','其他要求以双方另行签署的书面合作内容为准'];const values=DATA.details.micro_short_drama.content.find(s=>s.name==='价值观说明');modal(b.dataset.prRule==='requirements'?'内容合作要求':'价值观说明',`${b.dataset.prRule==='requirements'?'<ul>'+requirements.map(x=>`<li>${x}</li>`).join('')+'</ul>':values.data.map(n=>renderPublicNode(n)).join('')}<button class="pill" data-action="close-modal">我知道了</button>`,true);}
});
document.addEventListener('keydown',e=>{if(!e.target.matches('[data-coop-tab]')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=$$('[data-coop-tab]');let i=tabs.indexOf(e.target);i=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;setVerticalCooperation(tabs[i].dataset.coopTab);tabs[i].focus();});
