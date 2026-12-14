import {draftErrors} from './assistant-review.js';

const kairos = () => typeof currentMode !== 'undefined' && currentMode === 'kairos';
const records = () => kairos() ? kmRecords() : [];
const link = (label, href) => ({label, href});
const result = (text, ...links) => ({text, links});
const edit = a => '/kairos/list/edit?cid=' + encodeURIComponent(a.id);
const list = () => link('打开专辑管理', '/kairos/list');
const create = () => link('新建专辑', '/kairos/album/create');
const summary = ({id,title,status}) => ({id,title,status});

export function albums() {
  return records().map(summary);
}

export function currentAlbum() {
  if (!kairos()) return null;
  const path = location.pathname.replace(/\/$/,'');
  if (!path.startsWith('/kairos/')) return null;
  let id = new URLSearchParams(location.search).get('cid');
  const routeId = path.match(/^\/kairos\/(?:list|analysis\/cid)\/([^/]+)$/)?.[1];
  if (routeId && routeId !== 'edit') {
    try { id = decodeURIComponent(routeId); } catch { return null; }
  }
  if (!id && path === '/kairos/analysis/cid' && typeof KM !== 'undefined') id = KM.albumId;
  if (!id && path === '/kairos/album/create' && typeof uploadSession !== 'undefined') {
    id = uploadSession.active?.record?.id;
  }
  const album = records().find(a=>a.id===id);
  return album ? summary(album) : null;
}

// Drafts can remain in the editor's cache while the user expands the panel.
function editors(album) {
  if (typeof uploadSession === 'undefined') return [];
  return [...new Set([uploadSession.active, uploadSession.drafts['kairos:'+album.id],
    ...Object.values(uploadSession.drafts)])]
    .filter(s=>s?.key==='kairos' && s.record?.id===album.id);
}

function record(id) {
  const a = records().find(a=>a.id===id);
  if (!a) throw Error('当前空间找不到这部专辑。请重新选择。');
  return a;
}

export function introOf(id) {
  const a = record(id);
  return editors(a)[0]?.values.intro ?? a.fields?.intro ?? a.intro ?? '';
}

// Called only from the approval button. Do not persist the entire form:
// other fields may contain changes the author has not confirmed.
export function applyIntro(id, expectedIntro, newText) {
  const a = record(id);
  if (a.status !== '草稿') throw Error('只支持给草稿填写简介。请在专辑管理里核对当前状态。');
  const sessions = editors(a);
  if (introOf(id) !== expectedIntro || sessions.some(s =>
    s.dirty && s.values.intro !== undefined && s.values.intro !== expectedIntro)) {
    throw Error('简介有新的修改，请核对后重新生成。');
  }
  const max = uploadFieldList(UploadCatalog.kairos).find(f=>f.key==='intro').maxLength;
  const text = typeof newText==='string' ? newText.trim() : '';
  if (!text || text.length > max) throw Error('简介需填写 1 至 '+max+' 字。');
  a.intro = text;
  a.fields = {...a.fields, intro:text};
  for (const state of sessions) state.values.intro = text;
  if (sessions.length && sessions.includes(uploadSession.active) && currentAlbum()?.id===id) {
    const input = document.querySelector('#upload-form [name="intro"]');
    if (input) {
      input.value = text;
      input.dispatchEvent(new Event('input', {bubbles:true}));
    }
  }
  return result('已将简介填入《'+a.title+'》草稿，未提交审核。仅本次演示有效，刷新页面后会重置。',
    link('查看草稿',edit(a)));
}

function todo(a, expanded) {
  const title = '《'+a.title+'》';
  if (a.review==='未通过') return {order:0,
    ...result(title+'资料审核未通过。记录未列出原因，请核对资料。', link('核对'+title,edit(a)))};
  if (a.review==='待签署合同') return {order:1,
    ...result(title+'待签约。请在专辑管理中查看合同，签署后再上传正片。',list())};
  if (a.status!=='草稿') return;
  const state = editors(a)[0];
  const errors = draftErrors(state ? {...a,fields:state.values,files:state.files} : a);
  if (!errors.length) return {order:2,...result(title+'草稿通过本机表单检查，可以复核。',link('复核'+title, edit(a)))};
  const first = errors.slice(0,expanded?5:1).map(e=>e.message).join('\n');
  return {order:3,...result(title+'草稿有 '+errors.length+' 项待完善。'+(expanded?'优先检查以下资料。\n':'先检查')+first,
    link('完善'+title, edit(a)))};
}

function review(all, a) {
  if (a) {
    const check = todo(a,true);
    if (check) return result('本机表单检查\n'+check.text,...check.links);
    return result('《'+a.title+'》'+(a.review||a.status)+'。本机记录暂无待办。',
      link('查看专辑','/kairos/list/'+encodeURIComponent(a.id)));
  }
  const checks = all.map(a=>todo(a,false)).filter(Boolean).sort((x,y)=>x.order-y.order);
  if (!checks.length) return result('本机 '+all.length+' 部专辑暂无待办。',list());
  const shown = checks.slice(0,8);
  const actions = shown.flatMap(c=>c.links).filter(l=>l.href!=='/kairos/list');
  return result('本机 '+all.length+' 部专辑中，'+checks.length+' 部需要处理。\n'+
    shown.map(c=>c.text).join('\n')+(checks.length>shown.length?'\n其余 '+(checks.length-shown.length)+' 部请查看专辑管理。':''),
    ...actions,list());
}

function activities(a) {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
  const available = KAIROS_HOME_DATA.activities.filter(v=>Date.parse(v.start)<=today && today<=Date.parse(v.end));
  if (!available.length) return result('本机活动列表中暂无进行中的挑战赛。',link('查看火龙首页','/homepage?space=kairos'));
  const match = a ? available.filter(v=>{
    const subject = v.title.match(/水浒|红楼梦|西游|三国|WorkRally/i)?.[0];
    return a.fields?.stageId===v.id || (subject && (a.title+' '+introOf(a.id)).toLowerCase().includes(subject.toLowerCase()));
  }) : [];
  const items = match.length ? match : available;
  const lead = !a ? '' : match.length ? '《'+a.title+'》可优先查看以下活动。' :
    '《'+a.title+'》暂未匹配到具体活动，可以看看其他主题。';
  return result(lead+'本机收录的进行中挑战赛如下，参赛要求以活动详情为准。',
    ...items.map(v=>link(v.title+' · '+v.end.slice(5)+' 截止','/kairos/challenge?stageId='+encodeURIComponent(v.id))));
}

function insights(all,a) {
  const data = item=>link('查看《'+item.title+'》数据','/kairos/analysis/cid/'+encodeURIComponent(item.id));
  const hasPlays = item=>item.plays!=null && Number.isFinite(Number(item.plays));
  if (a) {
    if (a.status!=='已上架'||!hasPlays(a)) return result('《'+a.title+'》'+a.status+'。本机暂无可分析的播放数据。',list());
    return result('本机演示数据\n《'+a.title+'》累计播放 '+a.plays+' 次。',data(a));
  }
  const published = all.filter(item=>item.status==='已上架');
  const ranked = published.filter(hasPlays).sort((x,y)=>y.plays-x.plays);
  const overview = link('查看账号数据','/kairos/analysis/vcuid');
  if (!ranked.length) return result('本机暂无可分析的上架专辑播放数据。',overview);
  const total = ranked.reduce((sum,item)=>sum+Number(item.plays),0);
  const top = ranked[0];
  return result('本机演示数据\n已上架 '+published.length+' 部，有记录的 '+ranked.length+' 部累计播放 '+total+' 次。'+
    (total?'\n《'+top.title+'》播放最多，共 '+top.plays+' 次，占 '+Math.round(top.plays/total*100)+'%。':''),
    ...(total?[data(top)]:[]),overview);
}

export function operate(action,albumId) {
  if (action==='human') return result('请用自己的创作者账号打开腾讯视频创作平台，点「客服」，再输入「人工」。这里的对话不会自动转发。',
    link('前往创作平台联系人工客服 ↗','https://mp.v.qq.com/homepage'+(kairos()?'?space=kairos':'')));
  if (!kairos()) return result('这项检查目前仅支持本机火龙漫剧空间。',link('前往火龙漫剧','/homepage?space=kairos'));
  const all = records();
  const a = albumId ? all.find(v=>v.id===albumId) : null;
  if (albumId && !a) return result('本机找不到这部专辑，请重新选择。',list());
  if (action==='activities') return activities(a);
  if (action!=='review' && action!=='insights') throw Error('暂不支持这项检查。');
  if (!all.length) return result('还没有可检查的本机专辑，先创建一部漫剧吧。',create());
  return action==='review' ? review(all,a) : insights(all,a);
}
