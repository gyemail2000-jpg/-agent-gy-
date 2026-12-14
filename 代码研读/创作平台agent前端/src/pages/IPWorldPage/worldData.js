/** IP 世界（世界书）示例数据：题材分类、可发现的世界、我的世界与权益说明。 */

export const WORLD_CATEGORIES = [
  { id: 'joined', label: '已加入' },
  { id: 'all', label: '全部' },
  { id: 'fantasy', label: '奇幻' },
  { id: 'spirit', label: '灵异' },
  { id: 'scifi', label: '科幻' },
  { id: 'history', label: '历史' },
  { id: 'folk', label: '民俗故事' },
  { id: 'wuxia', label: '武侠' },
  { id: 'suspense', label: '悬疑' },
  { id: 'urban', label: '现代都市' },
  { id: 'healing', label: '萌系治愈' },
  { id: 'trend', label: '潮流文化' },
  { id: 'virtual', label: '虚拟偶像世界' },
]

export const CATEGORY_LABEL = Object.fromEntries(WORLD_CATEGORIES.map((item) => [item.id, item.label]))

export const COVER_CHOICES = [
  '/assets/drama-covers/shenyi.png',
  '/assets/drama-covers/niandai.png',
  '/assets/drama-covers/xiuxian.png',
  '/assets/drama-covers/zhanshen.png',
  '/assets/home/covers/cover_3.jpg',
  '/assets/home/covers/cover_7.jpg',
]

export const TERM_SECTIONS = [
  { label: '角色', items: ['主角与身份设定', '关键配角关系网', '势力阵营划分'] },
  { label: '场景', items: ['核心场景与地标', '时间与季节规则', '场景转换限制'] },
  { label: '规则', items: ['世界底层规则', '禁忌与代价', '常用道具与称谓'] },
]

export const NAILONG_WORLD = {
  id: 'nailong', title: '奶龙', category: 'healing', terms: 3,
  cover: '/assets/nailong-portrait.png', avatar: '/assets/nailong-portrait.png', tags: ['角色客串', '创作联动'],
  desc: '在创作对话中可将奶龙作为客串角色纳入联动草稿。条目不提供官方素材；对外使用须另行取得权利方许可。',
  author: '创作资产目录',
  sections: [
    { label: '角色', items: ['奶龙 · 客串角色'] },
    { label: '场景', items: ['短篇番外 · 道具互动'] },
    { label: '规则', items: ['对外使用须取得权利方许可'] },
  ],
}

export const WORLDS = [
  NAILONG_WORLD,
  {
    id: 'guixu', title: '归墟', category: 'fantasy', terms: 68,
    cover: '/assets/drama-covers/shenyi.png', tags: ['东方玄幻', '失落秘境', '宿命'],
    desc: '这是一个从失踪案开始的世界：所有船只驶入归墟便不再返航，唯一回来的人失去了名字。',
    author: '平台共建 · 42 位创作者',
    sections: [
      { label: '角色', items: ['无名归人', '守灯人 · 阿沅', '海商七家'] },
      { label: '场景', items: ['归墟海眼', '无灯渡口', '沉船书库'] },
      { label: '规则', items: ['上岸即失名', '灯不灭方可返航', '禁提旧姓名'] },
    ],
  },
  {
    id: 'baxian', title: '八仙传', category: 'folk', terms: 261,
    cover: '/assets/drama-covers/xiuxian.png', tags: ['民俗', '神怪', '单元剧'],
    desc: '八位凡人历经劫难得道成仙，各持法宝渡海，一路收妖、问案、了却人间未竟之事。',
    author: '平台共建 · 118 位创作者',
  },
  {
    id: 'baishe', title: '白蛇新传', category: 'fantasy', terms: 117,
    cover: '/assets/home/covers/cover_3.jpg', tags: ['经典新编', '人妖之恋', '江南'],
    desc: '搞笑版白蛇传：钱塘雨夜借伞之后，法海、小青与药铺伙计都被卷进一场啼笑皆非的追查。',
    author: '星河工作室',
  },
  {
    id: 'huangmengou', title: '黄门沟', category: 'history', terms: 76,
    cover: '/assets/drama-covers/niandai.png', tags: ['年代', '乡村', '群像'],
    desc: '故事背景为 70 年代的东北林区，三道沟林场青年拿猎狗、因为一场大雪改变了整个村子的命运。',
    author: '平台共建 · 31 位创作者',
  },
  {
    id: 'beicaide', title: '被裁掉的女孩', category: 'urban', terms: 50,
    cover: '/assets/home/covers/cover_1.jpg', tags: ['都市', '女性成长', '职场'],
    desc: '《被裁掉的女孩》讲述小镇女孩被子侄辈排挤、蝉联榜首却梦到上演场，一场关于体面与反击的都市故事。',
    author: '青柚内容组',
  },
  {
    id: 'zhanshen', title: '战神归来 · 北境', category: 'urban', terms: 94,
    cover: '/assets/drama-covers/zhanshen.png', tags: ['战神', '豪门', '逆袭'],
    desc: '北境十年，一纸家书召回。家族、军权与旧婚约层层相扣，归来者必须先学会隐藏身份。',
    author: '平台共建 · 66 位创作者',
  },
  {
    id: 'shenzai', title: '深宅听心声', category: 'suspense', terms: 132,
    cover: '/assets/drama-covers/hunshu.png', tags: ['宅斗', '心声', '悬疑'],
    desc: '全府上下都能听见庶女心里的吐槽，唯独她自己不知道。每句心声都在改写一场谋局。',
    author: '听雪工作室',
  },
  {
    id: 'xinggang', title: '星港纪元', category: 'scifi', terms: 208,
    cover: '/assets/drama-covers/moshi.png', tags: ['太空', '末世', '机械'],
    desc: '人类最后一座空港悬浮在轨道上，物资按贡献值分配，底层舱室里流传着一份假的出港名单。',
    author: '平台共建 · 89 位创作者',
  },
  {
    id: 'changan', title: '长安十二肆', category: 'history', terms: 156,
    cover: '/assets/home/covers/cover_5.jpg', tags: ['盛唐', '市井', '探案'],
    desc: '十二间铺子连成长安的暗线：胡商、仵作、乐伎与不良人，每间铺子都藏着一桩未结的案。',
    author: '平台共建 · 57 位创作者',
  },
  {
    id: 'lingshan', title: '灵山夜行', category: 'spirit', terms: 88,
    cover: '/assets/drama-covers/tianchong.png', tags: ['灵异', '公路', '志怪'],
    desc: '夜行巴士只载有执念的人，天亮前必须讲完自己的故事，否则永远留在山路上。',
    author: '夜航内容组',
  },
  {
    id: 'xiagu', title: '侠骨账本', category: 'wuxia', terms: 103,
    cover: '/assets/home/covers/cover_7.jpg', tags: ['武侠', '商战', '江湖'],
    desc: '江湖不讲恩仇讲账：镖局、钱庄与门派共用一本流水，谁改了账，谁就要还命。',
    author: '平台共建 · 44 位创作者',
  },
  {
    id: 'mengshou', title: '萌兽保育所', category: 'healing', terms: 64,
    cover: '/assets/drama-covers/mengwa.png', tags: ['治愈', '萌宠', '日常'],
    desc: '城市边缘的保育所收留会进化的幼兽，每只幼兽都对应着一个人没说出口的心愿。',
    author: '软糖工作室',
  },
  {
    id: 'chaowan', title: '潮玩街区', category: 'trend', terms: 47,
    cover: '/assets/home/covers/cover_9.jpg', tags: ['潮流', '街区', '竞技'],
    desc: '一整条街的潮玩店每晚十二点开赛，玩家用自己设计的角色争夺下一季橱窗位。',
    author: '平台共建 · 23 位创作者',
  },
  {
    id: 'xingyao', title: '星曜计划', category: 'virtual', terms: 91,
    cover: '/assets/home/covers/cover_10.jpg', tags: ['虚拟偶像', '舞台', '养成'],
    desc: '六位虚拟偶像共用一套记忆库，舞台表现越好，被写入的「人设」就越难被删除。',
    author: '曜石内容组',
  },
].map((world) => ({ ...world, sections: world.sections || TERM_SECTIONS }))

export const INITIAL_MY_WORLDS = [
  {
    id: 'shan-huo', title: '回村后我带全村卖山货', category: 'history', terms: 42,
    cover: '/assets/drama-covers/niandai.png',
    desc: '从第一批山货出村开始，把人物、亲戚关系与乡土规则都沉淀进同一本世界书。',
    author: '我创建的',
    sections: TERM_SECTIONS,
  },
]

export const INITIAL_JOINED = ['guixu', 'baxian', 'huangmengou']

export const BENEFITS = [
  { icon: 'book', title: '一次整理，反复使用', desc: '把角色、场景、规则沉淀成词条，选题、分集与改写时直接调用，不必每次重讲设定。' },
  { icon: 'link', title: '全链路创作对齐', desc: '同一世界下的作品共享世界观，避免出现人设前后矛盾、场景规则打架。' },
  { icon: 'users', title: '邀请同伴一起完善', desc: '支持共建与版本迭代，词条改动留有记录，协作时谁改了什么一目了然。' },
  { icon: 'spark', title: 'AI 直接读懂你的世界', desc: '创作助手按词条理解你的设定，生成简报、拆解与改写时自动对齐世界规则。' },
]
