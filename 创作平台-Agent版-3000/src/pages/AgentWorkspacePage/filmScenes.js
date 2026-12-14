const SHELTER = '三千庇护'
const FLOWER = '人前不熟，人后上瘾'
const MANOR = '一纸婚书掀翻侯府'

const clamp = (n) => Math.max(0, Math.min(1, n))
const ease = (n) => { const t = clamp(n); return t * t * (3 - 2 * t) }

function shape(ctx, color, points) {
  ctx.fillStyle = color
  ctx.beginPath()
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.fill()
}

function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
}

function line(ctx, color, width, points) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'
  ctx.beginPath()
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.stroke()
}

function glow(ctx, x, y, r, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color); light.addColorStop(1, `${color.slice(0, 7)}00`)
  ctx.fillStyle = light; ctx.fillRect(x-r, y-r, r*2, r*2)
}

function figure(ctx, x, y, scale, coat, motion, dragon = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale)
  oval(ctx, 0, 0, 44, 10, '#11151d63')
  if (dragon) {
    for (let i = 0; i < 3; i++) oval(ctx, 31+i*4, -101+i*16, 12, 13, '#d98a36')
    oval(ctx, 3, -26, 35, 34, '#e9a944'); oval(ctx, -3, -24, 24, 26, '#ffdc7d')
    oval(ctx, 0, -80, 44, 39, '#f6bf55'); oval(ctx, -9, -66, 33, 22, '#ffdc7d')
    oval(ctx, -20, -87, 5, 8, '#15282b'); oval(ctx, 12, -87, 5, 8, '#15282b')
    oval(ctx, -37, -55-motion*18, 12, 9, '#f6bf55'); oval(ctx, 32, -50, 11, 8, '#d98a36')
  } else {
    line(ctx, '#16212b', 12, [[-15, -39], [-17-motion*8, -4]])
    line(ctx, '#16212b', 12, [[16, -39], [17+motion*8, -4]])
    shape(ctx, coat, [[-29, -94], [22, -94], [37, -33], [-34, -33]])
    line(ctx, coat, 14, [[23, -81], [38, -59-motion*24], [53, -55-motion*19]])
    oval(ctx, 4, -111, 27, 30, '#be8870')
    shape(ctx, '#1b222b', [[-24, -106], [-27, -128], [-5, -144], [23, -139], [32, -120], [16, -126], [-11, -122]])
    oval(ctx, 15, -111, 2.5, 3, '#202633')
    line(ctx, '#edd0a6', 4, [[-23, -90], [8, -73], [24, -92]])
  }
  ctx.restore()
}

function portrait(ctx, x, y, height, image, motion) {
  const width = height * image.width / image.height
  ctx.save()
  ctx.translate(x, y + Math.sin(motion * Math.PI) * 2)
  ctx.shadowColor = '#080e18aa'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6
  ctx.drawImage(image, -width / 2, -height, width, height)
  ctx.restore()
}

function cameoPortrait(ctx, x, y, height, image, motion) {
  const width = height * image.width / image.height
  const cx = x, cy = y - height / 2 - Math.sin(motion * Math.PI) * 8
  ctx.save()
  ctx.beginPath(); ctx.ellipse(cx, cy, width / 2, height / 2, 0, 0, Math.PI * 2); ctx.clip()
  ctx.drawImage(image, cx - width / 2, cy - height / 2, width, height)
  ctx.restore()
  ctx.save()
  ctx.strokeStyle = '#ffdf9a'; ctx.lineWidth = 3; ctx.shadowColor = '#ffb357'; ctx.shadowBlur = 20
  ctx.beginPath(); ctx.ellipse(cx, cy, width / 2, height / 2, 0, 0, Math.PI * 2); ctx.stroke()
  ctx.restore()
}

function cast(ctx, x, y, scale, coat, motion, image, dragon = false, refined = false) {
  if (!image) { figure(ctx, x, y, scale, coat, motion, dragon); return }
  ctx.save()
  if (refined) ctx.filter = 'sepia(0.16) saturate(0.82) contrast(1.08)'
  if (dragon) cameoPortrait(ctx, x, y, 290 * scale, image, motion)
  else portrait(ctx, x, y, 230 * scale, image, motion)
  ctx.restore()
}

function lantern(ctx, x, y, t) {
  glow(ctx, x, y, 178, '#ffc16b80'); glow(ctx, x, y, 57, '#ffb357a2')
  shape(ctx, '#422e38', [[x-26,y+12],[x+26,y+12],[x+17,y+23],[x-17,y+23]])
  const flicker = Math.sin(t*13)*4
  shape(ctx, '#ffc77b', [[x-13,y+9],[x-9,y-3],[x+1+flicker,y-29],[x+12,y-2],[x+11,y+9]])
  oval(ctx,x,y+5,5,10,'#fff2bc')
}

function cart(ctx, x, y, t) {
  ctx.save(); ctx.translate(x,y)
  shape(ctx,'#77483e',[[-63,-70],[63,-70],[48,-27],[-51,-27]])
  for(let i=0;i<3;i++) line(ctx,'#ab795c',9,[[-57,-66-i*11],[58,-67-i*11]])
  for (const wheel of [-43, 43]) {
    oval(ctx,wheel,-17,17,17,'#1b252b'); oval(ctx,wheel,-17,12,12,'#96654a')
    line(ctx,'#e6af79',2,[[wheel-10*Math.cos(t),-17-10*Math.sin(t)],[wheel+10*Math.cos(t),-17+10*Math.sin(t)]])
  }
  ctx.restore()
}

function shelter(ctx, shot, p, time, cameo, characters, refined) {
  const wall = ctx.createLinearGradient(0,0,540,760)
  wall.addColorStop(0,'#142331'); wall.addColorStop(1,'#3d3a43')
  ctx.fillStyle = wall; ctx.fillRect(0,0,540,960)
  oval(ctx,106,126,29,29,'#d8dfec')
  shape(ctx,'#222d3c',[[0,285],[128,166],[273,320],[396,195],[540,318],[540,720],[0,720]])
  shape(ctx,'#273748',[[0,333],[540,460],[540,693],[0,628]])
  shape(ctx,'#303b47',[[352,231],[540,181],[540,634],[352,560]])
  for(let i=0;i<7;i++) line(ctx,'#434f5d',2,[[352,276+i*39],[540,228+i*48]])
  shape(ctx,'#4c4c54',[[0,620],[342,528],[540,655],[540,960],[0,960]])
  shape(ctx,'#67717a',[[360,553],[510,608],[540,691],[402,642],[346,602]])
  line(ctx,'#242e35',8,[[368,590],[540,668]])
  line(ctx,'#242e35',8,[[400,629],[540,702]])
  lantern(ctx,94,620,time)
  const beam = ease((p-.17)*2)
  if(shot > 0) {
    const x = 312+80*beam
    shape(ctx,'#ffc36943',[[94,619],[260,676],[x+95,593+56*beam],[x+22,546+36*beam],[260,658]])
    glow(ctx,x+54,566+76*beam,126,'#ffd6a783')
  }
  if (shot === 0) {
    ctx.strokeStyle='#d9dbd0'; ctx.lineWidth=3; ctx.beginPath(); ctx.ellipse(208,743,101,29,-.08,0,Math.PI*2*ease(p*1.5)); ctx.stroke()
    cast(ctx,210,738,1.12,'#445d7c',Math.sin(p*6),characters?.quehou,false,refined)
    cast(ctx,394,657,.88,'#784d43',.24,characters?.chenfan,false,refined)
  } else if (shot === 1) {
    cast(ctx,258,745,1.26,cameo ? '#e4b458' : '#445d7c',beam,cameo ? characters?.nailong : characters?.quehou,cameo,refined)
    const lift = 54*beam
    shape(ctx,'#c4d9dc',[[227,675-lift],[261,658-lift],[271,684-lift],[234,700-lift]])
    line(ctx,'#fff4cc',3,[[235,679-lift],[251,666-lift]])
    cast(ctx,406,658,.92,'#784d43',beam*.7,characters?.chenfan,false,refined)
  } else {
    shape(ctx,'#b9ccd3',[[253,650],[277,639],[278,667],[255,679]])
    line(ctx,'#d7d5bd',4,[[53,821],[235,785],[393,704+35*(1-p)]])
    cast(ctx,165,758,.99,'#445d7c',.5,characters?.quehou,false,refined)
    if(cameo) cast(ctx,430,610,.55,'#ffc46d',.2,characters?.nailong,true,refined)
    cart(ctx,105+p*333,800-44*p,time*9)
  }
  for(let i=0;i<24;i++) oval(ctx,(43*i+time*(6+i%4))%540,190+(67*i-time*12+1400)%520,1+i%3*.48,1,'#e8b98b64')
}

function bouquet(ctx,x,y,spread) {
  for(let i=0;i<5;i++) {
    const d=(i-2)*13
    line(ctx,'#477163',3,[[x,y+40],[x+d*spread,y+i%2*12]])
    oval(ctx,x+d*spread,y+i%2*12,10,9,i%2 ? '#f0bfaa' : '#d98e92')
  }
  shape(ctx,'#ebe1cd',[[x-24,y+12],[x+24,y+13],[x+7,y+47],[x-9,y+45]])
}

function interior(ctx, shot, p, time, cameo, flower) {
  const grad=ctx.createLinearGradient(0,0,540,960)
  grad.addColorStop(0,flower?'#f0cfb4':'#352b3f'); grad.addColorStop(1,flower?'#b87f70':'#8d584e')
  ctx.fillStyle=grad; ctx.fillRect(0,0,540,960)
  shape(ctx,flower?'#f3dfc4':'#64516b',[[0,111],[540,173],[540,586],[0,552]])
  for(let i=0;i<4;i++) {
    ctx.fillStyle=flower?'#b17c73':'#3e3348';ctx.fillRect(53+i*127,176,74,265)
    ctx.fillStyle=flower?'#ffeacc':'#bd8874';ctx.fillRect(60+i*127,182,60,245)
    line(ctx,flower?'#ad796b':'#524157',5,[[90+i*127,181],[90+i*127,427]])
  }
  shape(ctx,flower?'#d3a990':'#614553',[[0,586],[540,560],[540,960],[0,960]])
  if(!flower) lantern(ctx,470,512,time)
  shape(ctx,flower?'#9c685e':'#704b4b',[[25,661],[483,639],[529,717],[26,745]])
  line(ctx,'#e6cbb1',3,[[240,665],[280,727]])
  const move=ease(p)
  figure(ctx,128+shot*12,719,1.05,flower?'#706c8a':'#9a695c',.4+move*.3)
  figure(ctx,417-shot*24,696,1.02,flower?'#4a6768':'#645370',move)
  const propX=shot===0 ? 219 : shot===1 ? 223+98*move : 315-58*move
  if(cameo && shot===1) figure(ctx,propX,770,.73,'#e4b458',move,true)
  if(flower) bouquet(ctx,propX,620-Math.sin(move*Math.PI)*30,1)
  else {
    for (const x of [propX-36,propX+38-shot*19]) {
      oval(ctx,x,683,28,11,'#b58b74'); oval(ctx,x,680,23,7,'#efc38d')
      shape(ctx,'#bd927d',[[x-25,685],[x+24,685],[x+15,702],[x-15,702]])
    }
  }
}

function abstractScene(ctx, shot, p, time) {
  const grad=ctx.createLinearGradient(0,0,540,960)
  grad.addColorStop(0,'#1c2338'); grad.addColorStop(1,'#6c4a58')
  ctx.fillStyle=grad;ctx.fillRect(0,0,540,960)
  glow(ctx,284+shot*23,313,310,'#eab18176')
  for(let i=0;i<9;i++) shape(ctx,i%2?'#202536a0':'#3f3549',[[i*69-49,340-i%3*56],[i*69+4,319-i%3*56],[i*69+5,660],[i*69-54,644]])
  shape(ctx,'#383441',[[0,619],[540,631],[540,960],[0,960]])
  figure(ctx,154+84*p,754,1.26,'#92726e',Math.sin(time*4)*.35)
  figure(ctx,406-40*p,713,.93,'#596479',p)
}

function lines(ctx, text, width) {
  const rows = []
  let row = ''
  for (const char of text) {
    if(row && ctx.measureText(row+char).width>width) { rows.push(row); row='' }
    row+=char
  }
  if(row) rows.push(row)
  return rows
}

export function drawFilmFrame(ctx, storyboard, shot, seconds, time, characters, refined = false) {
  const p=clamp(seconds/shot.duration), number=Number(shot.number)-1
  const cameo = Boolean(storyboard.cameo ?? /×\s*奶龙/.test(storyboard.title))
  ctx.save(); ctx.translate(270,480); const zoom=1.035+p*.025; ctx.scale(zoom,zoom); ctx.translate(-270-(p-.5)*14,-480)
  if(storyboard.workTitle===SHELTER) shelter(ctx,number,p,time,cameo,characters,refined)
  else if(storyboard.workTitle===FLOWER || storyboard.workTitle===MANOR) interior(ctx,number,p,time,cameo,storyboard.workTitle===FLOWER)
  else abstractScene(ctx,number,p,time)
  ctx.restore()
  const vignette=ctx.createRadialGradient(270,455,217,270,455,560)
  vignette.addColorStop(0,'#0b0d1400');vignette.addColorStop(1,'#0b0d1499')
  ctx.fillStyle=vignette; ctx.fillRect(0,0,540,960)
  if(number===0 && time<1.9) {
    ctx.save(); ctx.globalAlpha=ease(time*4)*ease((1.9-time)*2)
    ctx.font='600 25px sans-serif';ctx.fillStyle='#fff1de';ctx.textAlign='center'; ctx.shadowColor='#141925';ctx.shadowBlur=10
    const title=storyboard.title.split(/[：:]/).at(-1).trim()
    lines(ctx,title,440).slice(0,2).forEach((row,i)=>ctx.fillText(row,270,163+i*31));ctx.restore()
  }
  if(shot.dialogue && p>.22) {
    ctx.save();ctx.font='600 24px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.strokeStyle='#171620';ctx.lineWidth=5;ctx.lineJoin='round'
    const rows=lines(ctx,shot.dialogue,448).slice(0,3)
    rows.forEach((row,i)=>{ const y=(refined?846:889)-(rows.length-1-i)*31;ctx.strokeText(row,270,y);ctx.fillText(row,270,y) });ctx.restore()
  }
  const fade=1-Math.min(ease(p*8),ease((1-p)*9))
  ctx.fillStyle=`rgba(11,14,20,${fade*.68})`;ctx.fillRect(0,0,540,960)
}
