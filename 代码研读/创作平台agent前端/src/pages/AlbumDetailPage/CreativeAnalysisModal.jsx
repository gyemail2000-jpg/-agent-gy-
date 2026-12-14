import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './CreativeAnalysisModal.css'

export const SAMPLE_SCRIPT = `第1集：断粮夜的交易
【第1场 夜·破屋·内】人物：林知夏、周怀瑾、婆婆
林知夏攥着最后半碗糙米，门外婆婆拍门逼她交出嫁妆换粮。周怀瑾带伤推门而入，把一枚染血玉佩塞进她手里："三日内别出门，有人要买你的命。"
【第2场 夜·村口祠堂·外】人物：林知夏、里正、堂兄
里正当众宣布把林家水田抵给堂兄，林知夏亮出亡父留下的地契抄本，要求三日后开祠堂对质，堂兄脸色骤变。

第2集：祠堂翻案
【第1场 日·祠堂·内】人物：林知夏、里正、堂兄、周怀瑾
堂兄拿出伪造印信逼她画押，林知夏当众用温水验出朱砂新印，反将堂兄侵吞族田坐实。
【第2场 昏·后山竹林·外】人物：林知夏、周怀瑾
周怀瑾替她拦下堂兄雇来的打手，却被认出是京城逃犯，两人被迫立下假婚契共同求生。

第3集：契约成婚
【第1场 日·县衙门口·外】人物：林知夏、周怀瑾、县丞
官差搜捕逃犯，林知夏当街击鼓报喜，拿着连夜办好的婚书把周怀瑾认作入赘夫婿，当众堵死堂兄举报的路。
【第2场 夜·新房·内】人物：林知夏、周怀瑾
红烛下周怀瑾摊牌玉佩来历：京城侯府被灭门，真凶正是本县新任知县。窗外忽然落下带血飞镖。`

export const BASE_VERSIONS = [
  {
    id: 'v1',
    label: 'v1 · 初始推演（仅基于专辑信息）',
    time: '今天 14:10',
    source: '基于专辑标题、集数、单集时长与发布数据推演',
    score: 76,
    premise: '底层孤女以一纸假婚契绑定落难权臣，在封闭宗族村落里借阳谋翻案、联手复仇。',
    audience: '24-45 岁女性 · 偏爱强女主、年代/古风逆袭、先婚后爱',
    tone: '强反差 · 快节奏翻盘 · 高密度钩子',
    diffPoint: '同类作品多靠金手指，本剧靠账本/地契等可验证的阳谋证据链推进，真实感更强。',
    signals: [
      {
        id: 's1',
        level: 'high',
        tag: '留存风险',
        title: '第 4-5 集单集时长较前 3 集缩短约 38%，爽点兑现被压缩',
        evidence: '正片数据：第 1-3 集均值 2分15秒，第 4-5 集降至 1分22秒；完播率预计在第 4 集出现断档。',
        advice: '把第 4 集的「公堂对质」拆成两场：先压抑受挫、集尾亮底牌，时长拉回 2 分钟以上。',
      },
      {
        id: 's2',
        level: 'mid',
        tag: '包装信号',
        title: '现有分集标题偏陈述句，缺少「身份反差 + 利益冲突」钩子',
        evidence: '当前前 5 集标题均无数字或悬念词，信息流点击率通常低于带数字/反差词的标题 18%-25%。',
        advice: '在标题里直接亮出筹码或代价，例如把「祠堂翻案」改为「她端出一碗温水，当场洗掉堂兄三百亩族田」。',
      },
      {
        id: 's3',
        level: 'low',
        tag: '排播节奏',
        title: '已设置定时发布，外显为「专辑预计上线时间」，前 3 集建议同日连发',
        evidence: '平台前 3 集为免费试看黄金窗口，单集孤立上线容易损失追更转化。',
        advice: '保持第 1-3 集同一时段齐发，第 4 集起间隔 12-24 小时卡付费/追更点。',
      },
    ],
    episodes: [
      {
        ep: 1,
        title: '断粮夜的交易',
        duration: '02:18',
        tension: 78,
        goal: '立住女主绝境与护田底线，引入带伤男主',
        conflict: '婆婆逼交嫁妆 × 堂兄夺田 × 神秘追杀',
        hook: '开场 5 秒拍门逼粮 + 染血玉佩入画',
        payoff: '当众亮出亡父地契抄本，反逼三日后开祠堂',
        cliffhanger: '玉佩背面刻着京城禁军暗记，门外出现黑影',
        characters: ['林知夏', '周怀瑾', '里正', '堂兄'],
        scenes: [
          { no: '1-1', loc: '夜·破屋·内', chars: '林知夏 / 周怀瑾 / 婆婆', beat: '起：绝境逼粮，周怀瑾闯入托付染血玉佩', duration: '70s' },
          { no: '1-2', loc: '夜·村口祠堂·外', chars: '林知夏 / 里正 / 堂兄', beat: '转+钩：亮地契抄本定下三日之约，堂兄动杀心', duration: '68s' },
        ],
      },
      {
        ep: 2,
        title: '祠堂翻案',
        duration: '02:12',
        durationWarn: false,
        tension: 86,
        goal: '兑现第一波翻盘爽点，把男女主利益绑死',
        conflict: '伪造印信逼画押 × 男主逃犯身份暴露风险',
        hook: '族规家法摆上桌，逼女主按手印',
        payoff: '温水验出新朱砂，当众坐实堂兄侵吞族田',
        cliffhanger: '打手认出男主是京城钦犯，刀架女主脖颈',
        characters: ['林知夏', '周怀瑾', '堂兄', '里正'],
        scenes: [
          { no: '2-1', loc: '日·祠堂·内', chars: '全员', beat: '承+转：温水验印当堂打脸，夺回水田', duration: '82s' },
          { no: '2-2', loc: '昏·后山竹林·外', chars: '林知夏 / 周怀瑾', beat: '钩：男主掉马，两人立假婚契共谋生路', duration: '50s' },
        ],
      },
      {
        ep: 3,
        title: '契约成婚',
        duration: '02:08',
        tension: 92,
        goal: '用假婚书堵死举报路，把局部宅斗升级为主线灭门案',
        conflict: '官差搜捕钦犯 × 堂兄带人抓现行',
        hook: '县衙铁尺拍案，搜捕令贴到村口',
        payoff: '女主当街击鼓报喜，一纸入赘婚书反将堂兄诬告罪名坐实',
        cliffhanger: '新房红烛下揭开灭门真凶正是新任知县，带血飞镖破窗',
        characters: ['林知夏', '周怀瑾', '县丞'],
        scenes: [
          { no: '3-1', loc: '日·县衙门口·外', chars: '林知夏 / 周怀瑾 / 县丞', beat: '转：击鼓报喜亮婚书，官面上护住男主', duration: '78s' },
          { no: '3-2', loc: '夜·新房·内', chars: '林知夏 / 周怀瑾', beat: '钩：玉佩身世摊牌 + 飞镖破窗，拉出知县大反派', duration: '50s' },
        ],
      },
      {
        ep: 4,
        title: '知县夜审（待扩写）',
        duration: '01:18',
        durationWarn: true,
        tension: 64,
        goal: '新任知县试探男主底细，女主借账册周旋',
        conflict: '知县设鸿门宴 × 假夫妻口供随时穿帮',
        hook: '飞镖附信：子时独赴县衙，否则屠村',
        payoff: '夫妻暗语对上口供，反套出知县私盐账目线索（当前偏仓促）',
        cliffhanger: '知县突然让人抬出亡父当年的旧案卷宗',
        characters: ['林知夏', '周怀瑾', '知县'],
        scenes: [
          { no: '4-1', loc: '夜·县衙花厅·内', chars: '林知夏 / 周怀瑾 / 知县', beat: '全集仅一场对话，缺少铺垫与反转层次，建议拆为两场', duration: '78s' },
        ],
      },
      {
        ep: 5,
        title: '盐引暗账',
        duration: '01:26',
        durationWarn: true,
        tension: 71,
        goal: '拿到知县私盐铁证，引出幕后京城买家',
        conflict: '账房被灭口 × 婆婆被堂兄挑唆偷婚书',
        hook: '账房临死前在女主掌心写下半个「裴」字',
        payoff: '用假婚书掉包计抓出内鬼，保住真盐引',
        cliffhanger: '京城巡盐御史车驾提前抵县，车中人竟与男主同姓',
        characters: ['林知夏', '周怀瑾', '婆婆', '堂兄'],
        scenes: [
          { no: '5-1', loc: '夜·盐仓·内', chars: '林知夏 / 周怀瑾', beat: '起+承：查仓遇伏，掌心留字', duration: '46s' },
          { no: '5-2', loc: '晓·林家院·内', chars: '林知夏 / 婆婆 / 堂兄', beat: '转+钩：假婚书捉内鬼，御史车驾入城', duration: '40s' },
        ],
      },
    ],
    optimizations: [
      {
        id: 'opt-title',
        group: '标题与包装',
        priority: '高杠杆',
        problem: '专辑副标题与分集标题偏平淡，未突出「假婚契护钦犯 + 阳谋验印」的核心爽点',
        evidence: '关联：专辑副标题 / 第 1-3 集标题',
        examples: [
          '副标题建议：全族逼我交地契？我反手招个满门抄斩的权臣当赘婿',
          '第 2 集标题建议：一碗温水洗出假印，她当堂夺回三百亩族田',
          '第 3 集标题建议：官差堵门抓钦犯，她击鼓报喜亮出赘婿婚书',
        ],
        scope: '专辑副标题 + 第 1-3 集标题',
        writebackField: '专辑副标题 / 分集标题',
      },
      {
        id: 'opt-ep4',
        group: '叙事节奏',
        priority: '高杠杆',
        problem: '第 4 集张力从 92 跌到 64，单集仅 1 场室内对话，缺少视觉动作与二次反转',
        evidence: '关联：第 4 集《知县夜审》（时长 01:18，低于建议阈值 02:00）',
        examples: [
          '拆场方案：第 1 场「村口拦轿」先做外部危机（45s）→ 第 2 场「花厅分审」男女主隔屏风对口供（65s）→ 集尾亮亡父卷宗（25s）',
          '开场钩子台词："夫人若答错一句，门外那口薄棺就是给令尊备的。"',
        ],
        scope: '第 4 集剧本结构',
        writebackField: '第 4 集简介与分场提纲',
      },
      {
        id: 'opt-char',
        group: '人设与关系',
        priority: '中杠杆',
        problem: '婆婆与堂兄在第 1、5 集重复充当「偷东西/闹事」工具人，压迫感递减',
        evidence: '关联：第 1 集第 1 场 / 第 5 集第 2 场',
        examples: [
          '升级方案：让堂兄在第 4 集投靠知县当捕快，从宗族无赖升级为有官身爪牙，压迫感与主线合流',
        ],
        scope: '第 4-6 集人物关系线',
        writebackField: '专辑简介 / 人物小传',
      },
    ],
    nextBrief: {
      ep: 6,
      workingTitle: '第 6 集：御史车中人',
      inheritHook: '承接第 5 集集尾：巡盐御史提前抵县，车中人与周怀瑾同姓，敌友不明',
      mustActions: [
        '前 15 秒：御史当街拦下知县仪仗，点名要见「林家赘婿」',
        '中段反转：林知夏抢先一步献上缺页盐引，试探御史究竟是周家族叔还是灭门帮凶',
        '集尾钩子：御史掀帘露面，竟佩戴与染血玉佩成对的半枚虎符，却开口下令抓捕林知夏',
      ],
      conflict: '真假族亲试探 × 知县借刀杀人 × 盐引孤本归属',
      endingHook: '御史亮出成对虎符却下令拿人，周怀瑾当街拔刀护妻（卡在刀出鞘一寸）',
      targetDuration: '02:15（约 680-750 字对白与动作）',
      characters: '林知夏、周怀瑾、巡盐御史（新出场）、知县',
    },
  },
]

const MAIN_ALBUM_TITLE = '一纸婚书掀翻侯府'

// 各题材的故事种子：让不同专辑的分析内容贴合自身题材，而不是共用同一部剧
const STORY_SEEDS = [
  {
    match: /末世|丧尸|囤/, lead: '江晚', partner: '陆则', villain: '安全区管委会',
    prop: '一张写满死亡日期的购物小票', conflict: '物资稀缺 × 邻居哄抢 × 安全区入场名额',
    payoff: '她提前三天买空超市，反手用物资换到安全区最后一个名额', cliff: '安全区名单上没有她的名字，盖章的人却是陆则',
    planTitles: ['末日求生第一天', '妈呀，我被丧尸包围了', '安全区里的交易'], nextTitle: '名单之外的人',
    titleIdea: '末世倒计时 72 小时，她先买空了三家超市', epTitleIdea: '她被丧尸堵在天台，转身掏出一整箱压缩饼干',
    hookLine: '这栋楼里只有我知道，明天早上九点，钱会变成废纸。',
    audience: '18-35 岁 · 偏爱囤货流、末世生存与基建爽点', diffPoint: '同类作品靠异能翻盘，本剧靠囤货清单与交易规则推进，爽点可计算、可复盘。',
    scene: '夜·超市仓库·内', scene2: '日·安全区门口·外',
  },
  {
    match: /神医|医馆|国医/, lead: '沈知遥', partner: '霍家老太太', villain: '赵氏药业',
    prop: '半页被撕掉的古方', conflict: '无证行医质疑 × 医馆被封 × 豪门求救',
    payoff: '她当众一针救人，把赵氏假药检测报告拍在桌上', cliff: '古方的另一半，攥在当年害死她师父的人手里',
    planTitles: ['一针救活豪门老太太', '医馆被人堵门', '假药风波反手打脸'], nextTitle: '古方的另一半',
    titleIdea: '全网骂她江湖骗子，霍家却抬着聘礼上门求医', epTitleIdea: '一剂假药吃出人命，她当场报出药材批号',
    hookLine: '这针下去，要么她活，要么我进去。',
    audience: '25-45 岁 · 偏爱医术逆袭、打脸与都市高手流', diffPoint: '爽点落在可验证的医理细节与药方证据，而不是玄学神医光环。',
    scene: '日·回春堂医馆·内', scene2: '夜·霍家老宅·内',
  },
  {
    match: /不熟|上瘾|闪婚|傅总|月嫂|甜宠/, lead: '苏暖', partner: '陆景珩', villain: '回国的白月光',
    prop: '一份写着违约金的婚契', conflict: '契约婚姻 × 身份差距 × 白月光回国',
    payoff: '她收拾行李准备体面退出，他当着全家撕掉婚契求婚', cliff: '婚契最后一页，多了一条她从未签过字的补充条款',
    planTitles: ['人前不熟，人后上瘾', '他替我挡下那杯酒', '白月光回国那天'], nextTitle: '婚契最后一页',
    titleIdea: '人前叫她陆太太，人后他把婚契锁进保险柜', epTitleIdea: '她递上离婚协议，他反手把违约金改成一辈子',
    hookLine: '合同里没写的一条是，你不准先动心。',
    audience: '20-40 岁女性 · 偏爱先婚后爱、契约婚姻与强拉扯甜宠', diffPoint: '糖点全部绑定婚契条款推进，甜与虐都有合同依据，不靠误会注水。',
    scene: '夜·陆家主卧·内', scene2: '日·花店·内',
  },
  {
    match: /元婴|修仙|学霸|御剑|灵气|仙尊/, lead: '谢无咎', partner: '同桌林小满', villain: '隐世宗门使者',
    prop: '一枚藏在校徽里的储物戒', conflict: '法力不能暴露 × 校园日常 × 宗门召回令',
    payoff: '他在月考卷上画出聚灵阵，全校灵气一夜复苏', cliff: '宗门使者跪在操场，喊他一声老祖',
    planTitles: ['开学第一天吊打校霸', '食堂里的灵气复苏', '期末考试的御剑答案'], nextTitle: '操场上的一声老祖',
    titleIdea: '元婴老祖重返高三，最怕的是班主任叫家长', epTitleIdea: '校霸约架小树林，他顺手布了个护山大阵',
    hookLine: '我渡劫那年，你们的校训还没写完。',
    audience: '15-30 岁 · 偏爱修仙日常、校园反差与轻喜短番', diffPoint: '把修仙体系嵌进校园日常规则，笑点与爽点共用一套设定。',
    scene: '日·高三教室·内', scene2: '夜·操场·外',
  },
  {
    match: /心声|萌娃|团宠|全家听见/, lead: '小糖宝', partner: '妈妈沈念', villain: '偏心祖母',
    prop: '只有家人听得见的吐槽心声', conflict: '婴儿身份 × 全家误解 × 被掉包的遗产',
    payoff: '她心里一句吐槽，让全家当场识破假遗嘱', cliff: '她的心声第一次被人接话：你也重生了？',
    planTitles: ['出生当天全家听见我心声', '一句吐槽救下我妈', '假遗嘱当场露馅'], nextTitle: '你也重生了？',
    titleIdea: '全家听见我心声后，偏心奶奶第一个跪了', epTitleIdea: '她只会咿呀两句，却把二叔送进派出所',
    hookLine: '别抱我，先把我妈那份遗嘱抢回来。',
    audience: '22-45 岁女性 · 偏爱萌娃、心声外放与全家火葬场', diffPoint: '心声既是笑点也是证据链，每个吐槽都会改变一次家庭权力结构。',
    scene: '日·沈家客厅·内', scene2: '夜·婴儿房·内',
  },
  {
    match: /九零|回村|山货|年代|乡村/, lead: '陈麦', partner: '村霸赵向东', villain: '压价的收购商',
    prop: '一本记着前世行情的旧挂历', conflict: '销路被垄断 × 亲戚拆台 × 货款被拖欠',
    payoff: '她带着全村绕过收购商，第一天就把山货卖进县城供销社', cliff: '挂历最后一页写着：明年，村里会有人因这批货坐牢',
    planTitles: ['重回九零第一天', '全村的山货我包了', '收购商连夜压价'], nextTitle: '挂历最后一页',
    titleIdea: '重回九零，她靠一页挂历带全村卖空山货', epTitleIdea: '收购商压价三成，她转身把货拉进了县城',
    hookLine: '这一车山货，谁也别想再按三毛五一斤收。',
    audience: '30-50 岁 · 偏爱年代逆袭、乡村创业与熟人社会翻盘', diffPoint: '爽点来自真实供销与价格差，亲情线与创业线互为筹码。',
    scene: '日·村口晒谷场·外', scene2: '夜·陈家灶屋·内',
  },
  {
    match: /战神|归来/, lead: '萧战', partner: '妻子林晚', villain: '上门逼婚的赵家',
    prop: '一枚被没收的军功章', conflict: '隐姓埋名 × 妻女受辱 × 旧部未到',
    payoff: '他一个电话，封锁赵家全部订单', cliff: '军功章背后的编号，指向一桩尚未结案的旧任务',
    planTitles: ['雨夜接妻女回家', '赵家上门逼婚', '一个电话封全场'], nextTitle: '军功章的编号',
    titleIdea: '他退役接女儿放学，校门口跪着当年债主', epTitleIdea: '丈母娘逼他签离婚书，下一秒全城封单',
    hookLine: '我可以不计较，但我女儿刚才哭了。',
    audience: '25-45 岁男性 · 偏爱战神归来、护妻护女与身份揭晓', diffPoint: '身份揭晓服从家庭线，每次出手都先付代价，避免无脑碾压。',
    scene: '夜·老城区巷口·外', scene2: '日·赵家酒楼·内',
  },
  {
    match: /侯门|庶女|公主|千金|装疯|摆烂|疯批|美人|侯府|婚书/, lead: '沈昭宁', partner: '大理寺少卿裴衍', villain: '嫡母与嫡姐',
    prop: '半枚刻着生母名讳的玉佩', conflict: '装疯自保 × 婚约被夺 × 生母旧案',
    payoff: '她在及笄宴上当众开口，第一句话就掀了嫡母的假账', cliff: '裴衍递来一纸婚书：你装疯十三年，我等的就是今天',
    planTitles: ['及笄宴上我不装了', '嫡姐替我出嫁', '生母的假账'], nextTitle: '婚书上的名字',
    titleIdea: '装疯十三年的庶女，及笄宴上第一句话要了嫡母的命', epTitleIdea: '嫡姐抢她婚约，她反手把聘礼变成证物',
    hookLine: '疯子说的话不作数，那我今天不疯了。',
    audience: '20-40 岁女性 · 偏爱宅斗复仇、扮猪吃虎与双强拉扯', diffPoint: '复仇靠账本与婚书等实证推进，女主的疯与清醒都是可考的布局。',
    scene: '日·沈府正厅·内', scene2: '夜·大理寺值房·内',
  },
]

const DEFAULT_SEED = {
  lead: '许知微', partner: '顾淮', villain: '空降的新主管',
  prop: '一段被删掉的监控录像', conflict: '职场背锅 × 身份落差 × 项目被抢',
  payoff: '她在复盘会上放出完整录像，当场翻盘', cliff: '录像的最后一帧，出现了顾淮的身影',
  planTitles: ['背锅那天我醒了', '复盘会上的翻盘', '被抢走的项目'], nextTitle: '录像最后一帧',
  titleIdea: '被全公司当成背锅侠，她在复盘会上放出了原片', epTitleIdea: '主管让她当众道歉，她先放了三分钟监控',
  hookLine: '这份检讨我可以念，但监控得先放完。',
  audience: '22-38 岁 · 偏爱职场逆袭与身份反差', diffPoint: '翻盘全部依赖可验证的证据链，情绪释放与逻辑自洽同时成立。',
  scene: '日·公司会议室·内', scene2: '夜·天台·外',
}

function getStorySeed(title) {
  return STORY_SEEDS.find((s) => s.match.test(title || '')) || DEFAULT_SEED
}

// 非主剧专辑：基于真实专辑资料 + 题材种子生成贴合自身的分析版本
function buildGenericVersion(album, videos) {
  const title = album?.title || MAIN_ALBUM_TITLE
  const seed = getStorySeed(title)
  const sourceVideos = Array.isArray(videos) && videos.length ? videos : (album?.videos || [])
  const epCount = Math.min(Math.max(sourceVideos.length, album?.updated || 0, 3), 6)
  const episodes = Array.from({ length: epCount }, (_, i) => {
    const v = sourceVideos[i]
    const ep = Number(v?.episode ?? v?.order ?? i + 1)
    const warn = i >= 3
    const epTitle = v?.title || seed.planTitles[i] || `第${ep}集`
    return {
      ep,
      title: warn ? `${epTitle}（待扩写）` : epTitle,
      duration: warn ? '01:22' : ['02:16', '02:10', '02:04'][i] || '01:56',
      durationWarn: warn,
      tension: warn ? 64 + (i - 3) * 7 : Math.min(94, 78 + i * 6),
      goal: i === 0
        ? `立住${seed.lead}的绝境与底线，把${seed.prop}抛给观众`
        : i < 3
          ? `兑现第 ${i} 波翻盘，把${seed.lead}与${seed.partner}的利益绑在一起`
          : '把单集恩怨升级到主线矛盾，逼主角亮出真正的底牌',
      conflict: i === 0 ? seed.conflict : `${seed.villain}反扑 × ${seed.partner}立场摇摆`,
      hook: i === 0 ? `开场 5 秒亮出${seed.prop}` : '开场承接上一集集尾，对手先把代价摆上桌',
      payoff: warn ? `${seed.payoff}（当前偏仓促，缺少铺垫）` : seed.payoff,
      cliffhanger: seed.cliff,
      characters: [seed.lead, seed.partner, seed.villain],
      scenes: [
        { no: `${ep}-1`, loc: seed.scene, chars: `${seed.lead} / ${seed.villain}`, beat: `起：${seed.conflict}，主角被迫先让一步`, duration: warn ? '82s' : '72s' },
        ...(!warn ? [{ no: `${ep}-2`, loc: seed.scene2, chars: `${seed.lead} / ${seed.partner}`, beat: `转+钩：${seed.payoff}，集尾抛出${seed.prop}的新线索`, duration: '64s' }] : []),
      ],
    }
  })
  const weak = episodes.find((e) => e.durationWarn)
  const weakEp = weak?.ep || episodes.length
  return {
    id: 'v1',
    label: 'v1 · 初始推演（仅基于专辑信息）',
    time: '今天 14:10',
    source: '基于专辑标题、集数、单集时长与发布数据推演',
    score: sourceVideos.length ? 78 : 72,
    premise: album?.intro || `${seed.lead}在「${seed.conflict}」的夹缝里，借${seed.prop}完成第一次翻盘，并与${seed.partner}结成利益同盟。`,
    audience: seed.audience,
    tone: '强反差 · 快节奏翻盘 · 高密度钩子',
    diffPoint: seed.diffPoint,
    signals: [
      {
        id: 's1', level: weak ? 'high' : 'low', tag: '留存风险',
        title: weak ? `第 ${weakEp} 集起单集时长降至 ${weak.duration}，爽点兑现被压缩` : '各集时长均衡，重点守住集尾钩子密度',
        evidence: weak ? `正片数据：前 ${Math.max(weakEp - 1, 1)} 集均值 02:00 以上，第 ${weakEp} 集 ${weak.duration}；完播率预计在该集出现断档。` : '近 30 天各集时长均在 02:00 上下，结构稳定。',
        advice: weak ? `把第 ${weakEp} 集的对手戏拆成两场：先压抑受挫、集尾亮底牌，时长拉回 2 分钟以上。` : '保持当前节奏，把下一集钩子提前到前 15 秒。',
      },
      {
        id: 's2', level: 'mid', tag: '包装信号',
        title: '分集标题偏陈述句，缺少「身份反差 + 利益冲突」钩子',
        evidence: '信息流中带数字或反差词的标题，点击率通常高出 18%-25%。',
        advice: `把筹码直接写进标题，例如「${seed.titleIdea}」。`,
      },
      {
        id: 's3', level: 'low', tag: '排播节奏',
        title: '前 3 集建议同日连发，第 4 集起卡追更点',
        evidence: '平台前 3 集为免费试看黄金窗口，单集孤立上线容易损失追更转化。',
        advice: '保持前 3 集同一时段齐发，之后间隔 12-24 小时更新。',
      },
    ],
    episodes,
    optimizations: [
      {
        id: 'opt-title', group: '标题与包装', priority: '高杠杆',
        problem: '专辑副标题与分集标题偏平淡，核心筹码没有直接亮出来',
        evidence: '关联：专辑副标题 / 前 3 集标题',
        examples: [
          `副标题建议：${seed.titleIdea}`,
          `分集标题建议：${seed.epTitleIdea}`,
          `开场钩子台词：「${seed.hookLine}」`,
        ],
        scope: '专辑副标题 + 前 3 集标题', writebackField: '专辑副标题 / 分集标题',
      },
      {
        id: 'opt-ep4', group: '叙事节奏', priority: '高杠杆',
        problem: weak ? `第 ${weakEp} 集张力跌至 ${weak.tension}，单场对话戏缺少视觉动作与二次反转` : '中后段对话戏占比偏高，需要外部动作支撑',
        evidence: weak ? `关联：第 ${weakEp} 集《${weak.title}》（时长 ${weak.duration}，低于建议阈值 02:00）` : '关联：中后段分场时长分布',
        examples: [
          `拆场方案：第 1 场外部危机先行（45s）→ 第 2 场正面对峙（65s）→ 集尾亮出${seed.prop}（25s）`,
          `开场钩子台词：「${seed.hookLine}」`,
        ],
        scope: `第 ${weakEp} 集剧本结构`, writebackField: '分集简介与分场提纲',
      },
      {
        id: 'opt-char', group: '人设与关系', priority: '中杠杆',
        problem: `${seed.villain}连续多集用同一种方式施压，压迫感递减`,
        evidence: '关联：前 3 集对手戏功能重复',
        examples: [`升级方案：让${seed.villain}与${seed.partner}达成利益交换，从单点使坏升级为关系网压迫`],
        scope: '后续 3 集人物关系线', writebackField: '专辑简介 / 人物小传',
      },
    ],
    nextBrief: {
      ep: episodes.length + 1,
      workingTitle: `第 ${episodes.length + 1} 集：${seed.nextTitle}`,
      inheritHook: `承接第 ${episodes.length} 集集尾：${seed.cliff}`,
      mustActions: [
        `前 15 秒：${seed.villain}先把代价摆上桌，${seed.lead}被迫当场表态`,
        `中段反转：${seed.lead}借${seed.prop}反将一军，${seed.partner}首次公开站队`,
        `集尾钩子：${seed.cliff}，卡在真相说出口前一秒`,
      ],
      conflict: `${seed.conflict}，且三方第一次同桌谈判`,
      endingHook: `${seed.lead}亮出${seed.prop}，${seed.villain}当场变脸（卡在对方开口前）`,
      targetDuration: '02:15（约 680-750 字对白与动作）',
      characters: `${seed.lead}、${seed.partner}、${seed.villain}`,
    },
  }
}

// 与题材一致的示例分场剧本，供「剧本精拆」浮层演示
function buildGenericScript(album, videos) {
  const version = buildGenericVersion(album, videos)
  return version.episodes.slice(0, 3).map((ep) => [
    `第${ep.ep}集：${ep.title.replace(/（.*?）/g, '')}`,
    ...ep.scenes.map((s, i) => (
      `【第${i + 1}场 ${s.loc}】人物：${s.chars.replace(/ \/ /g, '、')}\n${s.beat}。`
    )),
  ].join('\n')).join('\n\n')
}

const GENERIC_REPLIES = {
  定位: '前 3 集先立住主角的绝境与底线，再用可验证的证据或实力完成第一次翻盘；受众越宽，越要减少对特定圈层梗的依赖。',
  第4集: '最省成本的改法：保留主场戏，只在开头加 30-40 秒外部危机（追兵、倒计时或当众施压），再切回室内对话，张力立刻起来。',
  标题: '信息流跑量优先测「数字 + 动作反差」：把主角的筹码或代价直接写进标题，比四字文雅标题点击率更稳。',
  下一集: '下一集不要急着揭晓身份，先让主角为上一集的底牌付出代价，再在集尾抛出一个更大的靠山或敌人。',
}

// 根据上传/粘贴的剧本构建新版版本（演示用：真实解析其中的集/场标题）
function buildVersionFromScript(scriptText, versionIndex, focusNote, baseVersion = BASE_VERSIONS[0]) {
  const lines = (scriptText || '').split('\n').map((l) => l.trim()).filter(Boolean)
  const epHeaders = lines.filter((l) => /^第\s*\d+\s*集/.test(l))
  const sceneHeaders = lines.filter((l) => /^【第\s*\d+\s*场/.test(l))
  const base = baseVersion
  const isMain = base === BASE_VERSIONS[0]
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const timeStr = `今天 ${pad(now.getHours())}:${pad(now.getMinutes())}`

  const boost = Math.min(12, epHeaders.length * 2 + sceneHeaders.length)
  const nextScore = Math.min(94, base.score + (boost || 6))

  return {
    ...base,
    id: `v${versionIndex}`,
    label: `v${versionIndex} · 剧本精拆版（${epHeaders.length || 3}集 / ${sceneHeaders.length || 6}场）`,
    time: timeStr,
    source: focusNote
      ? `已载入剧本正文 + 重算方向「${focusNote}」`
      : `已载入剧本正文（识别到 ${epHeaders.length || 3} 集、${sceneHeaders.length || 6} 场分场标记）`,
    score: nextScore,
    premise: focusNote
      ? `${base.premise}（已按「${focusNote}」强化钩子密度与分场对白）`
      : base.premise,
    episodes: base.episodes.map((ep, idx) => {
      if (idx !== 3) return ep
      if (!isMain) {
        const first = ep.scenes?.[0]
        return {
          ...ep,
          title: `${ep.title.replace(/（.*?）/g, '')}（已拆2场）`,
          duration: '02:10',
          durationWarn: false,
          tension: Math.min(92, (ep.tension || 64) + 21),
          payoff: (ep.payoff || '').replace('（当前偏仓促，缺少铺垫）', ''),
          scenes: [
            ...(first ? [{ ...first, beat: '起：外部危机先行施压，主角在倒计时里被迫入局', duration: '52s' }] : []),
            { no: `${ep.ep}-2`, loc: first?.loc || '夜·室内·内', chars: first?.chars || '主角 / 对手', beat: '转+钩：正面对峙零破绽，集尾亮出新的底牌', duration: '78s' },
          ],
        }
      }
      return {
        ...ep,
        title: '知县夜审（已拆2场）',
        duration: '02:10',
        durationWarn: false,
        tension: 85,
        payoff: '花厅隔屏风暗语对口供，当堂反套出知县私盐账册藏匿点',
        scenes: [
          { no: '4-1', loc: '夜·村口官道·外', chars: '林知夏 / 周怀瑾 / 衙役', beat: '起：衙役抬薄棺拦路施压，夫妻5秒定下暗语', duration: '52s' },
          { no: '4-2', loc: '夜·县衙花厅·内', chars: '林知夏 / 周怀瑾 / 知县', beat: '转+钩：隔屏风分审零破绽，知县搬出亡父旧卷宗', duration: '78s' },
        ],
      }
    }),
  }
}

const PRESET_REPLIES = {
  定位: '如果把受众再往 30+ 拓宽，建议把第 1 集的「婆婆逼嫁妆」改成「族老逼签绝户契」，宗族压迫感更强，男频/女频都能吃。',
  第4集: '第 4 集最省成本的改法：保留原花厅戏，只在开头加 35 秒「衙役抬薄棺堵村口」，立刻就有外部动作和倒计时压迫。',
  标题: '信息流跑量优先测「数字 + 动作反差」：比如《一碗温水洗出假印，她当堂夺回三百亩族田》，比四字文雅标题点击率更稳。',
  下一集: '第 6 集御史出场切忌直接认亲，一定要先「恩将仇报下令抓女主」，把悬念留到第 7 集才揭晓是为了把女主摘出知县视线。',
}

function getReplyForQuestion(q, contextTitle, isMain = true) {
  const replies = isMain ? PRESET_REPLIES : GENERIC_REPLIES
  if (q.includes('4') || q.includes('节奏') || q.includes('拆')) return replies.第4集
  if (q.includes('标题') || q.includes('副标题') || q.includes('包装')) return replies.标题
  if (q.includes('6') || q.includes('下一集') || q.includes('御史')) return replies.下一集
  return `针对「${contextTitle}」：${replies.定位}`
}

const INITIAL_CARD_BY_TAB = { script: 'structure', optimize: 'optimize', brief: 'brief' }

const QUICK_ALBUM = [
  { label: '分集拆解', card: 'structure' },
  { label: '优化建议', card: 'optimize' },
  { label: '下一集简报', card: 'brief' },
  { label: '第4集节奏', prompt: '第 4 集怎么在不重拍大场面的前提下把张力拉到 85？' },
  { label: '高点击标题', prompt: '基于阳谋验印爽点，帮我重拟 3 个信息流高点击标题' },
]

const QUICK_VIDEO = [
  { label: '改写开场钩子', prompt: '帮我改写本集开场前 5 秒钩子' },
  { label: '本集加个反转', prompt: '本集怎么加一个反转？' },
  { label: '时长偏短怎么办', prompt: '本集时长偏短，怎么补一场戏？' },
]

function deriveVideos(videos, album, episodes) {
  const coverOf = (i) => `/assets/album-detail/video-thumb-0${(i % 5) + 1}.png`
  const findEp = (ep) => episodes.find((e) => e.ep === ep)
  if (Array.isArray(videos) && videos.length) {
    return videos.map((v, i) => {
      const ep = Number(v.episode ?? v.order ?? i + 1)
      const epData = findEp(ep)
      return {
        id: `video-${ep}-${i}`,
        ep,
        title: v.title || epData?.title || `第${ep}集`,
        cover: v.cover || album?.cover || coverOf(i),
        duration: epData?.duration || '02:00',
        tension: epData?.tension ?? 70,
        durationWarn: Boolean(epData?.durationWarn),
        status: v.status || '审核通过',
      }
    })
  }
  return episodes.map((ep, i) => ({
    id: `video-${ep.ep}-${i}`,
    ep: ep.ep,
    title: ep.title,
    cover: album?.cover || coverOf(i),
    duration: ep.duration,
    tension: ep.tension,
    durationWarn: Boolean(ep.durationWarn),
    status: '审核通过',
  }))
}

const RAIL_ENTRIES = [
  { id: 'skill', label: 'Skill 市场', card: 'market', text: '这是可用的 Skill 市场，运行后结果会留在本次对话里。' },
  { id: 'assets', label: '资产与产物', card: 'assets', text: '这是当前版本归档的资产与产物，可直接打开或复制。' },
]

const SKILLS = [
  { id: 'structure', name: '分集拆解', desc: '按集拆到起-承-转-钩，输出分场与张力表', action: 'card', value: 'structure' },
  { id: 'optimize', name: '优化建议', desc: '按杠杆排序列出改写方向与站内回写入口', action: 'card', value: 'optimize' },
  { id: 'brief', name: '下一集简报', desc: '承接悬念、戏剧动作、集尾卡点与建议时长', action: 'card', value: 'brief' },
  { id: 'script', name: '剧本精拆', desc: '上传或粘贴分场剧本，重算并留新版本', action: 'script' },
  { id: 'writeback', name: '回写资料', desc: '把优化结论回写至站内专辑资料（入口）', action: 'writeback' },
  { id: 'handoff', name: '跨站生成', desc: '打包分析上下文交给 AI 创作平台（入口）', action: 'handoff' },
]

function formatWan(n) {
  return `${(n / 10000).toFixed(1)}万`
}

function buildDataRows(episodes) {
  return episodes.map((ep, i) => ({
    ep: ep.ep,
    title: ep.title,
    duration: ep.duration,
    plays: 128000 - i * 17400 - (ep.durationWarn ? 12000 : 0),
    completion: Math.max(38, Math.round(ep.tension * 0.72 + 12 - i * 3)),
    follow: Math.max(20, Math.round(ep.tension * 0.55 - i * 2)),
    tension: ep.tension,
    warn: Boolean(ep.durationWarn),
  }))
}

function buildAssets(version, scriptFileName, albumTitle) {
  const scenes = version.episodes.reduce((n, ep) => n + (ep.scenes?.length || 0), 0)
  const tag = version.id
  return [
    {
      id: 'script', kind: 'input', type: '剧本源', name: scriptFileName,
      meta: `${version.episodes.length}集 / ${scenes}场分场标记`, tag, copy: scriptFileName, action: 'script',
    },
    {
      id: 'brief', kind: 'output', type: '创作简报', name: version.nextBrief.workingTitle,
      meta: version.nextBrief.targetDuration, tag, copy: version.nextBrief.mustActions.join('\n'), action: 'card', card: 'brief',
    },
    {
      id: 'titles', kind: 'output', type: '改写标题', name: version.optimizations[0].examples[0],
      meta: '标题与包装优化', tag, copy: version.optimizations[0].examples.join('\n'), action: 'card', card: 'optimize',
    },
    {
      id: 'structure', kind: 'output', type: '分场剧本', name: `前${version.episodes.length}集分场拆解`,
      meta: `${scenes}场`, tag, copy: version.episodes.map((ep) => `第${ep.ep}集 ${ep.title}`).join('\n'), action: 'card', card: 'structure',
    },
    {
      id: 'writeback', kind: 'output', type: '回写记录', name: version.optimizations[0].writebackField,
      meta: '站内资料回写入口', tag, copy: version.optimizations[0].examples[0], action: 'writeback',
    },
    {
      id: 'handoff', kind: 'output', type: '上下文数据包', name: `《${albumTitle}》创作上下文`,
      meta: version.label, tag, copy: `${albumTitle} · ${version.premise} · ${version.nextBrief.workingTitle}`, action: 'handoff',
    },
  ]
}

function RailIcon({ type }) {
  if (type === 'data') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2" y="9" width="3" height="5" rx="1" fill="currentColor" opacity=".65" />
        <rect x="6.5" y="5" width="3" height="9" rx="1" fill="currentColor" opacity=".85" />
        <rect x="11" y="2" width="3" height="12" rx="1" fill="currentColor" />
      </svg>
    )
  }
  if (type === 'skill') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M8 1.5l1.4 4.1L13.5 7l-4.1 1.4L8 12.5 6.6 8.4 2.5 7l4.1-1.4L8 1.5Z" fill="currentColor" />
        <path d="M13 11.5l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z" fill="currentColor" opacity=".6" />
      </svg>
    )
  }
  if (type === 'assets') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2" y="3" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 6.5h12M6 6.5V13" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    )
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 14l1.5-2.5M6.5 7h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function MessageCard({
  type, version, video, rows = [], assets = [], skills = [],
  onVideoSelect, onCard, onWriteback, onHandoff, onAsk, onRunSkill,
  onOpenAsset, onCopyAsset, onAssetVersionChange, assetVersionId, assetVersions = [],
}) {
  if (type === 'data') {
    const total = rows.reduce((sum, r) => sum + r.plays, 0)
    const avgCompletion = Math.round(rows.reduce((sum, r) => sum + r.completion, 0) / (rows.length || 1))
    const avgFollow = Math.round(rows.reduce((sum, r) => sum + r.follow, 0) / (rows.length || 1))
    const focused = video ? rows.find((r) => r.ep === video.ep) : null
    const weakRow = rows.find((r) => r.warn)
    return (
      <div className="ca-card ca-wide-card">
        <div className="ca-card-head">
          <span className="ca-card-title">数据分析{video ? ` · 第${video.ep}集` : ' · 整部专辑'}</span>
          <span className="ca-card-badge">近 30 天</span>
        </div>
        <div className="ca-data-metrics">
          <div><span>累计播放</span><strong>{formatWan(total)}</strong></div>
          <div><span>平均完播率</span><strong>{avgCompletion}%</strong></div>
          <div><span>追更转化</span><strong>{avgFollow}%</strong></div>
          <div><span>已更集数</span><strong>{rows.length} 集</strong></div>
        </div>
        <div className="ca-panel">
          <div className="ca-panel-head">分集数据 <span>{focused ? `已定位第${focused.ep}集` : '按集查看'}</span></div>
          <div className="ca-data-table">
            <div className="ca-data-tr head">
              <span>集数</span><span>标题</span><span>时长</span><span>播放</span><span>完播率</span><span>追更</span>
            </div>
            {rows.map((r) => (
              <div key={r.ep} className={`ca-data-tr ${focused?.ep === r.ep ? 'focused' : ''}`}>
                <span>第{r.ep}集</span>
                <strong>{r.title}</strong>
                <span className={r.warn ? 'ca-warn-text' : ''}>{r.duration}{r.warn ? ' 偏短' : ''}</span>
                <span>{formatWan(r.plays)}</span>
                <span>{r.completion}%</span>
                <span>{r.follow}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="ca-data-insight">
          <span className="ca-level mid">数据结论</span>
          <p>{weakRow
            ? `第 ${weakRow.ep} 集时长缩短至 ${weakRow.duration} 后，完播率与追更转化同步走低；前 ${Math.max(weakRow.ep - 1, 1)} 集保持 02:00 以上时长时数据更稳。`
            : '各集时长均衡，完播率与追更转化随集数自然衰减，建议把下一集钩子提前到前 15 秒。'}</p>
        </div>
        <button type="button" className="ca-link" onClick={() => onAsk?.('结合这份播放与留存数据，这部剧的问题出在哪？')}>
          就这份数据去问 AI →
        </button>
      </div>
    )
  }

  if (type === 'market') {
    return (
      <div className="ca-card ca-wide-card">
        <div className="ca-card-head">
          <span className="ca-card-title">Skill 市场</span>
          <span className="ca-card-badge">{skills.length} 个能力</span>
        </div>
        <div className="ca-skill-grid ca-skill-grid-compact">
          {skills.map((s) => (
            <div key={s.id} className="ca-skill-card">
              <strong>{s.name}</strong>
              <p>{s.desc}</p>
              <button type="button" className="ca-mini-btn primary" onClick={() => onRunSkill?.(s)}>运行 →</button>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (type === 'assets') {
    const inputs = assets.filter((a) => a.kind === 'input')
    const outputs = assets.filter((a) => a.kind === 'output')
    const renderRow = (a) => (
      <div className="ca-asset-row" key={a.id}>
        <span className={`ca-asset-type ${a.kind}`}>{a.type}</span>
        <div className="ca-asset-meta">
          <strong>{a.name}</strong>
          <span>{a.meta} · {a.tag}</span>
        </div>
        <div className="ca-asset-actions">
          <button type="button" className="ca-mini-btn" onClick={() => onCopyAsset?.(a)}>复制</button>
          <button type="button" className="ca-mini-btn primary" onClick={() => onOpenAsset?.(a)}>打开 →</button>
        </div>
      </div>
    )
    return (
      <div className="ca-card ca-wide-card">
        <div className="ca-card-head">
          <span className="ca-card-title">资产与产物</span>
          <label className="ca-asset-version">
            <select value={assetVersionId} onChange={(e) => onAssetVersionChange?.(e.target.value)}>
              {assetVersions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </label>
        </div>
        <div className="ca-asset-section-title">输入素材 <span>{inputs.length}</span></div>
        <div className="ca-asset-list">{inputs.map(renderRow)}</div>
        <div className="ca-asset-section-title">输出产物 <span>{outputs.length}</span></div>
        <div className="ca-asset-list">{outputs.map(renderRow)}</div>
      </div>
    )
  }

  if (type === 'overview') {
    return (
      <div className="ca-card">
        <div className="ca-card-head">
          <span className="ca-card-title">创作总览</span>
          <span className="ca-card-badge">健康度 {version.score}/100</span>
        </div>
        <p className="ca-card-lead">{version.premise}</p>
        <div className="ca-metrics">
          <span><strong>{version.episodes.length}</strong> 集已拆解</span>
          <span><strong>{version.optimizations.length}</strong> 项优化</span>
          <span><strong>第 {version.nextBrief.ep} 集</strong> 下一集简报</span>
        </div>
        <div className="ca-signal-mini">
          {version.signals.map((s) => (
            <div key={s.id} className="ca-signal-row">
              <span className={`ca-level ${s.level}`}>{s.tag}</span>
              <span>{s.advice}</span>
            </div>
          ))}
        </div>
        <button type="button" className="ca-link" onClick={() => onCard('structure')}>查看分集拆解 →</button>
      </div>
    )
  }

  if (type === 'structure') {
    return (
      <div className="ca-card">
        <div className="ca-card-head">
          <span className="ca-card-title">分集拆解 · {version.episodes.length} 集</span>
          <span className="ca-card-badge">点任意集进入视频分析</span>
        </div>
        <div className="ca-table">
          {version.episodes.map((ep) => (
            <button key={ep.ep} type="button" className="ca-table-row" onClick={() => onVideoSelect(ep.ep)}>
              <span className="ca-table-ep">第{ep.ep}集</span>
              <strong>{ep.title}</strong>
              <span className={ep.durationWarn ? 'ca-warn-text' : ''}>{ep.duration}{ep.durationWarn ? ' 偏短' : ''}</span>
              <span className="ca-tension-mini"><i style={{ width: `${ep.tension}%` }} /></span>
              <span className="ca-table-score">{ep.tension}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (type === 'optimize') {
    return (
      <div className="ca-card">
        <div className="ca-card-head">
          <span className="ca-card-title">可执行优化方向</span>
          <span className="ca-card-badge">按杠杆排序</span>
        </div>
        {version.optimizations.map((opt) => (
          <div key={opt.id} className="ca-opt-row">
            <div className="ca-opt-top">
              <span className="ca-opt-group">{opt.group}</span>
              <span className="ca-opt-prio">{opt.priority}</span>
            </div>
            <p>{opt.problem}</p>
            <p className="ca-opt-example">{opt.examples[0]}</p>
            <button type="button" className="ca-mini-btn primary" onClick={() => onWriteback(opt)}>
              回写至专辑资料
            </button>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'brief') {
    return (
      <div className="ca-card">
        <div className="ca-card-head">
          <span className="ca-card-title">{version.nextBrief.workingTitle}</span>
          <span className="ca-card-badge">{version.nextBrief.targetDuration}</span>
        </div>
        <p className="ca-card-lead">{version.nextBrief.inheritHook}</p>
        <ol className="ca-brief-list">
          {version.nextBrief.mustActions.map((act, i) => <li key={i}>{act}</li>)}
        </ol>
        <p className="ca-opt-example">集尾卡点：{version.nextBrief.endingHook}</p>
        <button
          type="button"
          className="ca-btn ca-btn-primary"
          onClick={() => onHandoff('下一集创作简报', `带《${version.nextBrief.workingTitle}》简报去生成分场剧本与分镜`)}
        >
          带这份简报去生成下一集 →
        </button>
      </div>
    )
  }

  if (type === 'video' && video) {
    const epData = version.episodes.find((e) => e.ep === video.ep)
    const scenes = epData?.scenes || []
    return (
      <div className="ca-card">
        <div className="ca-card-head">
          <span className="ca-card-title">第{video.ep}集 · {video.title}</span>
          <span className="ca-card-badge">{video.duration} · 张力 {video.tension}</span>
        </div>
        <div className="ca-kv">
          <div><span>本集目标</span><p>{epData?.goal || '—'}</p></div>
          <div><span>开场钩子</span><p>{epData?.hook || '—'}</p></div>
          <div><span>爽点兑现</span><p>{epData?.payoff || '—'}</p></div>
          <div><span>集尾悬念</span><p>{epData?.cliffhanger || '—'}</p></div>
        </div>
        <div className="ca-scene-title">分场（{scenes.length}）</div>
        {scenes.map((sc) => (
          <div key={sc.no} className="ca-scene-row">
            <span>{sc.no}</span>
            <span>{sc.loc}</span>
            <span className="ca-scene-beat">{sc.beat}</span>
            <span>{sc.duration}</span>
          </div>
        ))}
        <button
          type="button"
          className="ca-mini-btn primary"
          onClick={() => onWriteback({
            group: `第${video.ep}集结构`,
            examples: [epData?.goal || video.title, ...scenes.map((s) => `${s.no} ${s.loc}：${s.beat}`)],
            writebackField: `第 ${video.ep} 集简介与分场提纲`,
          })}
        >
          回写本集资料
        </button>
      </div>
    )
  }

  return null
}

export default function CreativeAnalysisModal({
  album,
  videos = [],
  onClose,
  initialTab,
  initialScriptOpen = false,
}) {
  const albumTitle = album?.title || MAIN_ALBUM_TITLE
  const isMainStory = albumTitle === MAIN_ALBUM_TITLE
  const sampleScript = useMemo(
    () => (isMainStory ? SAMPLE_SCRIPT : buildGenericScript(album, videos)),
    [isMainStory, album, videos]
  )
  const sampleScriptName = isMainStory ? '断粮夜的交易_前3集分场剧本.txt' : `${albumTitle}_前3集分场剧本.txt`
  const [versions, setVersions] = useState(() => (isMainStory ? BASE_VERSIONS : [buildGenericVersion(album, videos)]))
  const [activeVersionId, setActiveVersionId] = useState('v1')
  const [scriptOpen, setScriptOpen] = useState(Boolean(initialScriptOpen))
  const [scriptText, setScriptText] = useState(sampleScript)
  const [scriptFileName, setScriptFileName] = useState(sampleScriptName)
  const [focusNote, setFocusNote] = useState('')
  const [recomputing, setRecomputing] = useState(false)
  const [scope, setScope] = useState('album')
  const [assetVersionId, setAssetVersionId] = useState('')
  const [input, setInput] = useState('')
  const [writebackPreview, setWritebackPreview] = useState(null)
  const [handoffPayload, setHandoffPayload] = useState(null)
  const [toast, setToast] = useState('')
  const fileInputRef = useRef(null)
  const messageListRef = useRef(null)

  const currentVersion = useMemo(
    () => versions.find((v) => v.id === activeVersionId) || versions[0],
    [versions, activeVersionId]
  )
  const videoList = useMemo(
    () => deriveVideos(videos, album, currentVersion.episodes),
    [videos, album, currentVersion]
  )
  const dataRows = useMemo(() => buildDataRows(currentVersion.episodes), [currentVersion])
  const assetVersion = versions.find((v) => v.id === assetVersionId) || currentVersion
  const assetItems = useMemo(
    () => buildAssets(assetVersion, scriptFileName, albumTitle),
    [assetVersion, scriptFileName, albumTitle]
  )

  const quickAlbumChips = useMemo(() => QUICK_ALBUM.map((item) => (
    !isMainStory && item.label === '高点击标题'
      ? { ...item, prompt: `基于《${albumTitle}》的核心爽点，帮我重拟 3 个信息流高点击标题` }
      : item
  )), [isMainStory, albumTitle])

  const activeVideo = videoList.find((v) => v.id === scope) || null
  const scopeLabel = activeVideo ? `第${activeVideo.ep}集《${activeVideo.title}》` : `整部专辑《${albumTitle}》`

  const makeAlbumThread = () => {
    const weak = currentVersion.episodes.find((e) => e.durationWarn)
    const base = [{
      role: 'ai',
      text: `我已完成《${albumTitle}》的初始推演：健康度 ${currentVersion.score}/100，${weak ? `第 ${weak.ep} 集《${weak.title.replace(/（.*?）/g, '')}》张力 ${weak.tension}、时长 ${weak.duration}，是最需要先补的一集` : '各集节奏均衡，重点在标题包装与集尾钩子'}。可以直接问我，或切换左侧视频做单集分析。`,
      card: 'overview',
    }]
    const extra = INITIAL_CARD_BY_TAB[initialTab]
    if (extra) {
      base.push({ role: 'ai', text: '这是按你的入口直接带出的分析结果。', card: extra })
    }
    return base
  }
  const makeVideoThread = (v) => [{
    role: 'ai',
    text: `已切到第 ${v.ep} 集《${v.title}》（${v.duration}${v.durationWarn ? '，时长偏短' : ''}）。下面是这一集的结构拆解，有问题直接问我。`,
    card: 'video',
  }]

  const [threads, setThreads] = useState(() => ({ album: makeAlbumThread() }))
  const messages = threads[scope] || []
  const taskList = useMemo(() => {
    const summaryOf = (msgs) => {
      const last = [...(msgs || [])].reverse().find((m) => m.text)
      return last ? last.text.replace(/\s+/g, ' ').slice(0, 32) : '尚未开始'
    }
    return [
      { id: 'album', title: `《${albumTitle}》`, tag: '整部专辑', summary: summaryOf(threads.album), count: (threads.album || []).length },
      ...videoList.filter((v) => threads[v.id]).map((v) => ({
        id: v.id,
        title: `第${v.ep}集 · ${v.title}`,
        tag: '单个视频',
        summary: summaryOf(threads[v.id]),
        count: (threads[v.id] || []).length,
      })),
    ]
  }, [threads, videoList, albumTitle])

  const selectTask = (task) => {
    setScope(task.id)
    setInput('')
  }

  const startNewTask = () => {
    const fresh = scope === 'album' ? makeAlbumThread() : makeVideoThread(activeVideo || videoList[0])
    setThreads((prev) => ({ ...prev, [scope]: fresh }))
    showToast('已新建分析任务')
  }

  const appendCard = (card, text) => {
    appendMessages(scope, [{ role: 'ai', text, card }])
  }

  useEffect(() => {
    const el = messageListRef.current
    if (!el) return
    const last = el.querySelector('.ca-msg:last-of-type')
    if (last?.querySelector('.ca-card')) {
      const offset = last.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop
      el.scrollTop = Math.max(0, Math.min(offset - 12, el.scrollHeight - el.clientHeight))
    } else {
      el.scrollTop = el.scrollHeight
    }
  }, [scope, messages.length])

  const appendMessages = (key, list) => {
    setThreads((prev) => ({ ...prev, [key]: [...(prev[key] || []), ...list] }))
  }

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2600)
  }

  const selectVideo = (video) => {
    setScope(video.id)
    setInput('')
    setThreads((prev) => (prev[video.id] ? prev : { ...prev, [video.id]: makeVideoThread(video) }))
  }

  const selectVideoByEp = (ep) => {
    const target = videoList.find((v) => v.ep === ep)
    if (target) selectVideo(target)
  }

  const handleSend = (preset) => {
    const q = (preset ?? input).trim()
    if (!q) return
    appendMessages(scope, [
      { role: 'user', text: q },
      { role: 'ai', text: getReplyForQuestion(q, scopeLabel, isMainStory), actionNote: `采纳对话方案：${q.slice(0, 18)}` },
    ])
    if (!preset) setInput('')
  }

  const handleQuickAction = (item) => {
    if (item.prompt) return handleSend(item.prompt)
    appendMessages(scope, [{ role: 'ai', text: '这是你要的结构化分析结果。', card: item.card }])
  }

  const askAboutData = (prompt) => handleSend(prompt)

  const handleRunSkill = (skill) => {
    if (skill.action === 'card') {
      appendCard(skill.value, `已运行 Skill「${skill.name}」。`)
      return
    }
    if (skill.action === 'script') { setScriptOpen(true); return }
    if (skill.action === 'writeback') { setWritebackPreview(currentVersion.optimizations[0]); return }
    if (skill.action === 'handoff') openHandoff('Skill · 跨站生成', '携带当前分析版本与下一集简报前往创作平台')
  }

  const openAsset = (asset) => {
    if (asset.action === 'card') {
      appendCard(asset.card, `已打开资产「${asset.name}」。`)
      return
    }
    if (asset.action === 'script') { setScriptOpen(true); return }
    if (asset.action === 'writeback') { setWritebackPreview(assetVersion.optimizations[0]); return }
    if (asset.action === 'handoff') openHandoff('资产与产物 · 上下文数据包', `携带${assetVersion.label}的定位与下一集简报`)
  }

  const copyAsset = (asset) => {
    try { navigator.clipboard?.writeText(asset.copy || asset.name) } catch (e) { /* 浏览器不支持时仅提示 */ }
    showToast(`已复制「${asset.type}」内容`)
  }

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setScriptFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      setScriptText(typeof reader.result === 'string' && reader.result.trim() ? reader.result : sampleScript)
      showToast(`已载入剧本文件：${file.name}`)
    }
    reader.onerror = () => showToast(`已载入剧本文件：${file.name}`)
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleRecompute = (customNote) => {
    const note = typeof customNote === 'string' ? customNote : focusNote.trim()
    setRecomputing(true)
    setTimeout(() => {
      const nextVer = buildVersionFromScript(scriptText, versions.length + 1, note, versions[versions.length - 1])
      setVersions((prev) => [nextVer, ...prev])
      setActiveVersionId(nextVer.id)
      setRecomputing(false)
      setScriptOpen(false)
      appendMessages(scope, [{
        role: 'ai',
        text: `已按剧本重算并保存为 ${nextVer.label}，创作健康度更新为 ${nextVer.score}/100，左侧视频与各卡片已同步。`,
      }])
      showToast(`已生成 ${nextVer.label}`)
    }, 320)
  }

  const openHandoff = (sourceLabel, extraSummary) => {
    setHandoffPayload({
      sourceLabel,
      albumTitle,
      episodes: `${album?.updated ?? videos.length ?? 5}/${album?.episodes ?? 5} 集`,
      versionLabel: currentVersion.label,
      premise: currentVersion.premise,
      brief: currentVersion.nextBrief,
      extraSummary,
    })
  }

  const cardProps = {
    version: currentVersion,
    video: activeVideo,
    rows: dataRows,
    assets: assetItems,
    skills: SKILLS,
    assetVersionId: assetVersion.id,
    assetVersions: versions,
    onVideoSelect: selectVideoByEp,
    onCard: (card) => appendCard(card, '这是你要的结构化分析结果。'),
    onWriteback: setWritebackPreview,
    onHandoff: openHandoff,
    onAsk: askAboutData,
    onRunSkill: handleRunSkill,
    onOpenAsset: openAsset,
    onCopyAsset: copyAsset,
    onAssetVersionChange: setAssetVersionId,
  }

  return createPortal(
    <div
      className="ca-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-label="AI 创作分析"
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.() }}
    >
      <div className="ca-modal-card">
        {toast && <div className="ca-toast">{toast}</div>}

        <header className="ca-head">
          <div className="ca-head-left">
            <span className="ca-badge">AI 创作分析</span>
            <h3>{activeVideo ? `第${activeVideo.ep}集 · ${activeVideo.title}` : `《${albumTitle}》`}</h3>
            <span className="ca-head-sub">
              {activeVideo ? '视频分析' : '专辑分析'} · {activeVideo ? '张力' : '健康度'} <strong>{activeVideo ? activeVideo.tension : currentVersion.score}</strong>/100
            </span>
          </div>
          <div className="ca-head-actions">
            <button type="button" className="ca-btn ca-btn-ghost" disabled={recomputing} onClick={() => handleRecompute()}>
              {recomputing ? '重算中…' : '重新分析'}
            </button>
            <button
              type="button"
              className="ca-btn ca-btn-primary"
              onClick={() => openHandoff('顶部全局入口', `携带${activeVideo ? `第${activeVideo.ep}集` : '整部专辑'}定位、拆解与下一集简报`)}
            >
              去 AI 创作平台
            </button>
            <button type="button" className="ca-close" aria-label="关闭创作分析" onClick={onClose}>×</button>
          </div>
        </header>

        <div className="ca-workspace">
          <nav className="ca-rail" aria-label="任务与能力入口">
            <button type="button" className="ca-new-task" onClick={startNewTask}>
              <span aria-hidden="true">＋</span> 新建任务
            </button>
            <div className="ca-rail-label">最近任务 <span>{taskList.length}</span></div>
            <div className="ca-task-list">
              {taskList.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  className={`ca-task-item ${scope === task.id ? 'active' : ''}`}
                  onClick={() => selectTask(task)}
                >
                  <span className="ca-task-icon">{task.id === 'album' ? '专' : '集'}</span>
                  <span className="ca-task-body">
                    <strong>{task.title}</strong>
                    <span>{task.summary}</span>
                  </span>
                  <span className="ca-task-count">{task.count}</span>
                </button>
              ))}
            </div>
            <div className="ca-rail-foot">
              {RAIL_ENTRIES.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="ca-rail-entry"
                  onClick={() => appendCard(e.card, e.text)}
                >
                  <RailIcon type={e.id} />
                  {e.label}
                </button>
              ))}
            </div>
          </nav>

          <aside className="ca-sidebar" aria-label="分析对象与上下文">
            <div className="ca-side-title">分析对象</div>
            <div className="ca-scope-switch">
              <button type="button" className={scope === 'album' ? 'active' : ''} onClick={() => { setScope('album'); setInput('') }}>
                整部专辑
              </button>
              <button
                type="button"
                className={scope !== 'album' ? 'active' : ''}
                onClick={() => { if (videoList.length) selectVideo(activeVideo || videoList[0]) }}
              >
                单个视频
              </button>
            </div>

            {scope === 'album' ? (
              <div className="ca-album-context">
                <img className="ca-album-cover" src={album?.cover || '/assets/album-detail/hero-cover.png'} alt="" />
                <div className="ca-album-title-row">
                  <strong className="ca-album-title">《{albumTitle}》</strong>
                  <button
                    type="button"
                    className="ca-object-btn"
                    onClick={() => appendCard('data', '这是对当前专辑的数据分析。')}
                  >
                    分析数据
                  </button>
                </div>
                <span className="ca-album-status">
                  {album?.shellOnly ? '剧壳状态' : (album?.albumStatus || '已上架')} · 已更 {videos.length || album?.updated || 0}/{album?.episodes || currentVersion.episodes.length} 集
                </span>
                <p className="ca-album-intro">{album?.intro || currentVersion.premise}</p>
                <div className="ca-album-kv">
                  <div><span>目标受众</span><p>{currentVersion.audience}</p></div>
                  <div><span>情绪与爽点</span><p>{currentVersion.tone}</p></div>
                  <div><span>赛道差异点</span><p>{currentVersion.diffPoint}</p></div>
                </div>
                <div className="ca-album-score">创作健康度 <strong>{currentVersion.score}</strong>/100</div>
              </div>
            ) : (
              <>
                <div className="ca-side-section-title">
                  视频 <span>{videoList.length}</span>
                  <button
                    type="button"
                    className="ca-object-btn"
                    onClick={() => appendCard('data', '这是对当前选中视频的数据分析。')}
                  >
                    分析数据
                  </button>
                </div>
                <div className="ca-video-list">
                  {videoList.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`ca-video-item ${scope === v.id ? 'active' : ''}`}
                      onClick={() => selectVideo(v)}
                    >
                      <img src={v.cover} alt="" />
                      <div className="ca-video-meta">
                        <strong>第{v.ep}集 · {v.title}</strong>
                        <span>{v.duration} · 张力 {v.tension}{v.durationWarn ? ' · 偏短' : ''}</span>
                      </div>
                      {v.durationWarn && <span className="ca-warn-dot" title="时长偏短" />}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="ca-side-foot">
              <button type="button" className="ca-side-foot-btn" onClick={() => setScriptOpen(true)}>
                剧本源 · {scriptFileName}
              </button>
              <span className="ca-side-version">当前版本：{currentVersion.label}</span>
            </div>
          </aside>

          <div className="ca-main">
            <div className="ca-messages" ref={messageListRef}>
              <div className="ca-context-note">
                当前分析：{scopeLabel} · 依据：{currentVersion.source}
              </div>
              {messages.map((msg, i) => (
                <div key={i} className={`ca-msg ${msg.role}`}>
                  <span className="ca-msg-avatar">{msg.role === 'ai' ? 'AI' : '我'}</span>
                  <div className="ca-msg-body">
                    {msg.text && <p>{msg.text}</p>}
                    {msg.card && <MessageCard type={msg.card} {...cardProps} />}
                    {msg.role === 'ai' && msg.actionNote && (
                      <button type="button" className="ca-inline-action" onClick={() => handleRecompute(msg.actionNote)}>
                        按此建议重算并存为新版本
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="ca-composer">
              <div className="ca-quick-chips">
                {(activeVideo ? QUICK_VIDEO : quickAlbumChips).map((item) => (
                  <button key={item.label} type="button" className="ca-quick-chip" onClick={() => handleQuickAction(item)}>
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="ca-input-box">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`就${activeVideo ? '这一集' : '这部专辑'}提问或下达改写指令（Enter 发送）…`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
                  }}
                />
                <div className="ca-input-foot">
                  <span>切换对象栏的视频即可开启该集的分析对话</span>
                  <button type="button" className="ca-send" onClick={() => handleSend()}>发送</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 剧本源与重算方向 */}
        {scriptOpen && (
          <div className="ca-submodal-mask" onClick={() => setScriptOpen(false)}>
            <div className="ca-submodal-card ca-script-card" onClick={(e) => e.stopPropagation()}>
              <h4>剧本源与重算方向</h4>
              <p className="ca-submodal-desc">支持「第X集 → 第X场」分场剧本，重算后保存为新版本。</p>
              <div className="ca-script-btns">
                <input ref={fileInputRef} type="file" accept=".txt,.md,.doc,.docx" style={{ display: 'none' }} onChange={handleFileUpload} />
                <button type="button" className="ca-btn ca-btn-ghost" onClick={() => fileInputRef.current?.click()}>选择本地剧本文件</button>
                <button
                  type="button"
                  className="ca-btn ca-btn-ghost"
                  onClick={() => { setScriptText(sampleScript); setScriptFileName(sampleScriptName); showToast('已恢复示例分场剧本') }}
                >
                  载入示例分场剧本
                </button>
              </div>
              <textarea className="ca-script-textarea" rows={6} value={scriptText} onChange={(e) => setScriptText(e.target.value)} />
              <input
                type="text"
                className="ca-focus-input"
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                placeholder="可选：本次重算侧重点，例如「把第4集改成两场戏」"
              />
              <div className="ca-submodal-actions">
                <button type="button" className="ca-btn ca-btn-ghost" onClick={() => setScriptOpen(false)}>关闭</button>
                <button type="button" className="ca-btn ca-btn-primary" onClick={() => handleRecompute()}>
                  用该剧本重算并存为 v{versions.length + 1}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 站内回写入口确认 */}
        {writebackPreview && (
          <div className="ca-submodal-mask" onClick={() => setWritebackPreview(null)}>
            <div className="ca-submodal-card" onClick={(e) => e.stopPropagation()}>
              <h4>回写至站内资料（入口预览）</h4>
              <p className="ca-submodal-desc">
                即将把「{writebackPreview.group}」写入 <strong>{writebackPreview.writebackField}</strong>：
              </p>
              <div className="ca-submodal-payload">
                {writebackPreview.examples.map((ex, i) => <div key={i} className="ca-payload-line">{ex}</div>)}
              </div>
              <p className="ca-submodal-hint">当前为交互入口演示，真实接入后将直接填充对应字段。</p>
              <div className="ca-submodal-actions">
                <button type="button" className="ca-btn ca-btn-ghost" onClick={() => setWritebackPreview(null)}>取消</button>
                <button
                  type="button"
                  className="ca-btn ca-btn-primary"
                  onClick={() => { setWritebackPreview(null); showToast(`已记录回写任务：${writebackPreview.writebackField}`) }}
                >
                  确认回写（演示）
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 跨站交接卡 */}
        {handoffPayload && (
          <div className="ca-submodal-mask" onClick={() => setHandoffPayload(null)}>
            <div className="ca-submodal-card" onClick={(e) => e.stopPropagation()}>
              <div className="ca-handoff-head">
                <span className="ca-badge">跨站创作交接卡</span>
                <h4>准备携带分析上下文前往 AI 创作工具</h4>
              </div>
              <p className="ca-submodal-desc">触发入口：{handoffPayload.sourceLabel} · {handoffPayload.extraSummary}</p>
              <div className="ca-submodal-payload">
                <div><strong>专辑：</strong>《{handoffPayload.albumTitle}》（{handoffPayload.episodes}）</div>
                <div><strong>分析版本：</strong>{handoffPayload.versionLabel}</div>
                <div><strong>核心设定：</strong>{handoffPayload.premise}</div>
                <div><strong>下一集目标：</strong>{handoffPayload.brief.workingTitle}</div>
              </div>
              <p className="ca-submodal-hint">本期仅提供跨站交互入口与上下文打包预览，暂不绑定具体外部跳转地址。</p>
              <div className="ca-submodal-actions">
                <button type="button" className="ca-btn ca-btn-ghost" onClick={() => setHandoffPayload(null)}>关闭</button>
                <button
                  type="button"
                  className="ca-btn ca-btn-primary"
                  onClick={() => { setHandoffPayload(null); showToast('已打包创作上下文（演示入口，未外跳）') }}
                >
                  复制上下文数据包
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
