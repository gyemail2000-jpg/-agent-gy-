// Fire Dragon demo rankings. All metrics below are illustrative local fixtures.
const groups = [
  ['题材排行榜', ['综合榜', '供需榜', '飙升榜']],
  ['作品排行榜', ['火龙热播榜', '火龙好评榜', '火龙预约榜', '火龙追更榜']],
  ['IP 改编机会榜', ['火龙漫剧 IP 榜']]
];
const boards = groups.flatMap(([,items])=>items);
const rules = [
  '按火龙漫剧题材的综合热度排序',
  '对比火龙漫剧各题材的观众需求与作品供给',
  '按火龙漫剧各题材近期的热度增幅排序',
  '按火龙漫剧作品近七天的播放热度排序',
  '按火龙漫剧作品的观众评分排序，同分时播放热度较高的作品在前',
  '按火龙漫剧待播作品的预约人数排序',
  '按火龙漫剧连载作品近七天新增的追更人数排序',
  '按 IP 在火龙漫剧改编场景中的示例关注度排序'
];
const genres = ['全部题材','古风','都市','奇幻','日常'];
// Published examples use covers from the Fire Dragon case library where available.
// Reservation counts belong only to fictional upcoming projects.
const works = [
  {name:'开心锤锤', cover:0, genre:4, topics:[4,5], intro:'用漫画短篇演绎生活里的小误会。', heat:8210, rating:9.2, follows:16400},
  {name:'死灵法师！我即是天灾', cover:1, genre:3, topics:[7], intro:'以职业觉醒为起点的奇幻冒险。', heat:9320, rating:9.1, follows:21300},
  {name:'全民诡异：开局掌握零元购', cover:2, genre:3, topics:[5], intro:'都市异变中的生存与冒险。', heat:7840, rating:8.9, follows:18700},
  {name:'最强仙尊陈北玄 第4季·动态漫', cover:3, genre:3, topics:[6,7], intro:'修仙与重生交织的动态漫。', heat:8790, rating:9.2, follows:19800},
  {name:'吃鸡爆笑兄弟', cover:4, genre:4, topics:[5], intro:'从游戏搭档的相处中展开喜剧故事。', heat:5630, rating:8.8, follows:8700},
  {name:'原来我早就无敌了', cover:5, genre:3, topics:[6], intro:'从修仙世界的身份反差展开故事。', heat:6940, rating:9.0, follows:9500},
  {name:'表哥白泽', cover:6, genre:4, topics:[4], intro:'从亲友之间的相处切入日常喜剧。', heat:5120, rating:9.0, follows:7200},
  {name:'暴富系统：我有999个新马甲', cover:7, genre:2, topics:[5], intro:'围绕系统能力和多重身份展开的都市故事。', heat:6260, rating:8.7, follows:11200},
  {name:'超神宠兽店 第二季', cover:8, genre:3, topics:[6], intro:'在宠兽店铺与奇幻冒险之间展开故事。', heat:7380, rating:9.3, follows:15700},
  {name:'长街递帖人', genre:1, topics:[0,2], intro:'一名送帖的小吏发现，两封赴宴的请帖上写着同一个座位。', heat:3820, rating:8.9, follows:5300},
  {name:'花笺错', genre:1, topics:[1,3], intro:'成亲那日，一张写给别人的花笺被夹进嫁妆。', heat:4230, rating:9.1, follows:6100},
  {name:'檐下听雪', genre:1, topics:[0,1,2], intro:'同住一院的两家人，都在等一封迟到的京城来信。', reservations:12800},
  {name:'合租婚约', genre:2, topics:[3,5], intro:'两份租约和一份婚约，把两个陌生人留在同一间屋子。', reservations:9700},
  {name:'云海驯灵师', genre:3, topics:[6], intro:'学徒第一次独自驯灵，遇上了一只怕高的云兽。', reservations:17400},
  {name:'巷口早餐社', genre:4, topics:[4], intro:'三个街坊约定，轮流替巷口的早餐摊开门。', reservations:6100}
];
// Preserve the topic IDs used by saved assistant contexts and links.
export const themes = [
  ['历史古代',3280,3100,840,12,'朝堂疑案、小吏办案、江湖群像'],
  ['古风爱情',3060,3420,760,9,'书信传情、欢喜冤家、双向守护'],
  ['宫斗宅斗',2840,2910,670,8,'家族旧案、身份错位、姐妹博弈'],
  ['先婚后爱',3620,3840,1130,16,'契约婚姻、共同生活、身份反转'],
  ['家庭温情',4910,4650,1190,21,'街坊日常、亲子陪伴、代际和解'],
  ['都市世情',5730,5210,1820,28,'都市异能、日常误会、职场成长'],
  ['玄幻修仙',6850,6120,2540,34,'师徒反差、宗门历练、逆境突破'],
  ['穿越重生',6240,5560,2090,30,'重回起点、职业觉醒、命运选择']
].map((theme, id) => [...theme, works.flatMap((work, index) =>
  work.heat && work.topics.includes(id) ? [index] : []).slice(0,3)]);
const esc = value=>String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function path(extra={}) {
  return esc('/homepage?' + new URLSearchParams({space:document.body.dataset.space || 'self',tool:'hot',...extra}));
}
function cover(index) {
  const work = works[index];
  if (work.cover != null) {
    return `<img loading="lazy" src="/assets/refined/manga-${work.cover}.jpg" alt="${esc(work.name)}" title="${esc(work.name)}">`;
  }
  return `<span class="rk-demo-cover" aria-hidden="true">${esc(work.name)}</span>`;
}
const metric = ['综合热度','供需热度','飙升热度','播放热度','观众评分','预约人数','新增追更人数','IP 热度'];
function value(n, board) {
  if (board === 4) return Number(n).toFixed(1) + ' 分';
  if (board === 5 || board === 6) return n.toLocaleString('zh-CN') + ' 人';
  return n.toLocaleString('zh-CN');
}
const movementFor = seed => [0,2,-1,3,1,-2,0][seed%7];
const rank = (index,seed) => {
  const movement=movementFor(seed);
  return `<div class="rk-rank ${index<3?'rk-leading':''}">${String(index+1).padStart(2,'0')}
    <small class="${movement>0?'rk-up':movement<0?'rk-down':''}">${movement>0?'↑ '+movement:movement<0?'↓ '+(-movement):'—'}</small></div>`;
};
function curve(seed, big=false) {
  const points=Array.from({length:14},(_,i)=>[i*10,24-i*1.35+5*Math.sin((seed+3)*i*.43)+3*Math.cos(i+seed)]);
  let d='M'+points[0].join(' ');
  points.slice(1).forEach(([x,y],i)=>{ d+=` C${x-5} ${points[i][1]} ${x-5} ${y} ${x} ${y}`; });
  return `<svg aria-label="近14天趋势示意" viewBox="-1 -2 132 38" preserveAspectRatio="none" class="${big?'rk-plot':'rk-curve'}">
    <defs><linearGradient id="rk-fade-${seed}" x2="0%" y2="100%"><stop stop-color="#ff784a" stop-opacity=".24"/><stop offset="100%" stop-color="#ff784a" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L130 35 H0Z" fill="url(#rk-fade-${seed})"/>
    <path d="${d}" fill="none" stroke="#ff6b3a" stroke-width="${big?2.5:1.6}" vector-effect="non-scaling-stroke"/></svg>`;
}
function sidebar(board) {
  return `<div class="rk-side">${groups.map(([name,items])=>`<details open><summary>${name}</summary>
      ${items.map(label=>`<a href="${path({board:boards.indexOf(label)})}" ${label===boards[board]?'aria-current="page"':''}>${label}</a>`).join('')}
    </details>`).join('')}</div>`;
}
const legend = (cls,labels)=>`<div class="rk-row rk-labels ${cls}">${labels.map(t=>`<span>${t}</span>`).join('')}</div>`;
const figures = (n,board,seed)=>`<div class="rk-num"><strong>${value(n,board)}</strong>${curve(seed)}</div>`;
const orderedThemes = board => themes.slice().sort((a,b)=>b[board+1]-a[board+1]);
function thematic(board) {
  return legend('rk-theme',['排名','题材信息','代表作品',metric[board]])+
    orderedThemes(board).map((theme,i)=>{
      const id=themes.indexOf(theme);
      return `<a class="rk-row rk-theme" href="${path({board,topic:id})}">
        ${rank(i,id+board)}
        <div class="rk-info"><strong>${theme[0]}</strong><small>新上 ${theme[4]} 部</small><p>核心创意　${theme[5]}</p></div>
        <div class="rk-covers">${theme[6].map(cover).join('')}</div>
        ${figures(theme[board+1],board,id+board)}
      </a>`;
    }).join('');
}
function orderedWorks(board,genre) {
  const measure = ['heat','rating','reservations','follows'][board-3];
  return works.map((work,id)=>({work,id,score:work[measure]}))
    .filter(({work,score})=>score != null && (!genre || genre===work.genre))
    .sort((a,b)=>b.score-a.score || (b.work.heat || 0)-(a.work.heat || 0));
}
function productions(board,genre) {
  const filter = genres.map((g,i)=>`<a aria-current="${genre===i}" href="${path({board,genre:i})}">${g}</a>`).join('');
  return `<div class="rk-tabs">${filter}<details class="rk-rules"><summary>ⓘ 规则说明</summary>
    <p>${rules[board]}。榜单数值为演示样例。</p></details></div>`+
    legend('rk-work',['排名','作品信息',metric[board]])+
    orderedWorks(board,genre).map(({work,id,score},i)=>`<div class="rk-row rk-work">${rank(i,id)}<div class="rk-work-info">${cover(id)}
      <div class="rk-info"><strong>${esc(work.name)}</strong><p>${esc(work.intro)}</p>
      <small>${genres[work.genre]} · ${work.reservations ? '待播样例' : work.cover == null ? '创作样例' : '火龙漫剧案例'}</small></div></div>
      ${figures(score,board,id)}</div>`).join('');
}
function ipRows() {
  const books = typeof IP_BOOKS==='undefined' ? [['边军悍卒','木有金箍','穿越·权谋']] : IP_BOOKS;
  return books.map(([name,author,tags],i)=>({
    name,author,tags,rating:(9.6-i%7*.1).toFixed(1),uses:4-i%4,direction:tags.split('·')[0]+'漫剧',heat:3860-i*175
  }));
}
function adaptations() {
  return legend('rk-ip',['排名','原著信息','选题次数','改编方向','IP 热度'])+
    ipRows().map(({name,author,tags,rating,uses,direction,heat},i)=>`<div class="rk-row rk-ip">
      ${rank(i,i)}<div class="rk-work-info"><img loading="lazy" src="/assets/spaces/ip-${i}.jpg" alt="">
      <div class="rk-info"><strong>${esc(name)}</strong><p>作者　${esc(author)}</p><small>小说 · ${esc(tags)} · ${rating} 分</small></div></div>
      <span>${uses} 次</span><span>${esc(direction)}</span>${figures(heat,7,i)}</div>`).join('');
}

const tabs=['综合趋势','供需趋势','观众分析','核心创意分析'];
function detailBars(id,tab) {
  const theme=themes[id], chips=theme[5].split('、');
  const bars = tab===2 ? ['18–24 岁','25–34 岁','35–44 岁','45 岁及以上'] : chips;
  const proportions = tab===2 ? [19+id,39-id,27-id,15+id] : [47-id,32,21+id];
  return {bars,proportions};
}
function detail(board,id,tab) {
  const theme=themes[id], {bars,proportions}=detailBars(id,tab);
  const chart=tab<2 ? `<h3>近 14 天${metric[tab]}</h3>${curve(id+tab,true)}<div class="rk-time"><span>14 天前</span><span>最近一天</span></div>` :
    `<h3>${tab===2?'观众年龄分布':'主要创意占比'}</h3>${bars.map((text,i)=>`<div class="rk-bar">${text}<div><span style="width:${proportions[i]}%"></span></div>${proportions[i]}%</div>`).join('')}`;
  return `<div class="rk-detail"><a href="${path({board})}">‹ 返回题材${boards[board]}</a>
    <div class="rk-detail-top"><strong>${theme[0]}</strong><a class="fa-theme" href="${path({tool:'assistant',topic:id})}">用创作AI写首集</a><a class="rk-create" href="${path({tool:'assets',inspiration:theme[0],ideas:theme[5]})}">用题材创作</a></div>
    <div class="rk-stats">${[0,1,2].map(b=>`<div>${metric[b]}<strong>${value(theme[b+1],b)}</strong><small>${boards[b]}第 ${themes.filter(t=>t[b+1]>theme[b+1]).length+1} 名</small></div>`).join('')}</div>
    <h3>代表作品</h3><div class="rk-examples">${theme[6].map(i=>`<div>${cover(i)}<b>${esc(works[i].name)}</b></div>`).join('')}</div>
    <div class="rk-tabs">${tabs.map((t,i)=>`<a aria-current="${tab===i}" href="${path({board,topic:id,view:i})}">${t}</a>`).join('')}</div>${chart}</div>`;
}

function rankingState(q) {
  const index=(key,array,fallback=0)=>{
    const n=Number(q.get(key));
    return q.has(key)&&Number.isInteger(n)&&n>=0&&n<array.length?n:fallback;
  };
  const board=index('board',boards), topic=board<3?index('topic',themes,-1):-1;
  const title=topic>=0?'火龙题材详情':(board<3?'火龙题材':'')+boards[board];
  return {board, topic, title, view:index('view',tabs), genre:index('genre',genres)};
}

// The assistant and page share URL validation, filtering, sorting, metrics and fixtures.
// Only the chosen board is exposed. Trend curves have no measured daily values.
export function rankingContext(page=location) {
  const q=new URLSearchParams(page.search);
  if (!/^\/homepage\/?$/.test(page.pathname) || q.get('tool')!=='hot') return null;
  const {board,topic,title,view,genre}=rankingState(q);
  const examples=theme=>theme[6].map(id=>'《'+works[id].name+'》').join('、');
  const position=(i,seed)=>{
    const delta=movementFor(seed);
    return '第'+(i+1)+'名'+(delta ? (delta>0?'↑':'↓')+Math.abs(delta) : '持平');
  };
  let label=title;
  const rows=['火龙示例数据 · '+rules[board]];
  if (topic>=0) {
    const theme=themes[topic];
    label=title+' · '+theme[0]+' · '+tabs[view];
    rows.push('来自题材'+boards[board]+'，当前题材为'+theme[0]);
    for (const b of [0,1,2]) {
      rows.push(boards[b]+'第'+(orderedThemes(b).indexOf(theme)+1)+'名，'+metric[b]+value(theme[b+1],b));
    }
    rows.push('核心创意 '+theme[5], '代表作品 '+examples(theme));
    if (view<2) rows.push('近14天'+metric[view]+'为趋势示意，无逐日数值');
    else {
      const {bars,proportions}=detailBars(topic,view);
      rows.push((view===2?'观众年龄分布 ':'主要创意占比 ')+bars.map((bar,i)=>bar+' '+proportions[i]+'%').join('、'));
    }
  } else if (board<3) {
    orderedThemes(board).forEach((theme,i)=>{
      rows.push(`${position(i,themes.indexOf(theme)+board)} ${theme[0]}｜${metric[board]}${value(theme[board+1],board)}｜新上${theme[4]}部｜核心创意 ${theme[5]}｜代表作品 ${examples(theme)}`);
    });
  } else if (board===7) {
    ipRows().forEach(({name,author,tags,rating,uses,direction,heat},i)=>{
      rows.push(`${position(i,i)} 《${name}》作者${author}｜${tags} ${rating}分｜选题${uses}次｜${direction}｜IP 热度${value(heat,7)}`);
    });
  } else {
    label+=' · '+genres[genre];
    orderedWorks(board,genre).forEach(({work,id,score},i)=>{
      rows.push(`${position(i,id)} 《${work.name}》｜${genres[work.genre]}｜${metric[board]}${value(score,board)}｜${work.intro}`);
    });
  }
  return {label,text:[label,...rows].join('\n').slice(0,1400)};
}

export function rankingPage() {
  const {board,topic,title,view,genre}=rankingState(new URLSearchParams(location.search));
  const content=topic>=0 ? detail(board,topic,view) :
    board<3?thematic(board):board===7?adaptations():productions(board,genre);
  return `<section class="rk-page">
    <div class="rk-banner"><h1>${title}</h1><p>${topic>=0?'查看火龙漫剧的题材趋势、观众偏好与核心创意':rules[board]} · 示例数据</p></div>
    <div class="rk-wrap">${sidebar(board)}<div class="rk-body">${content}</div></div>
  </section>`;
}
