/** 工作台产物演示数据：按内容形式归档，缩略图复用站内已有素材。 */

export const DEMO_ASSETS = [
  // 文件
  { id: 'f1', name: '第3集开场改写_v2.md', format: '文件', ext: 'MD', size: '18 KB', meta: '2,140 字 · 3 个场景', createdAt: '12-10 09:42', source: '重生之我在都市当神医 · 第 3 集', status: '草稿中', preview: '【夜·医馆】林知夏翻过玉佩，发现背面的刻痕与县丞腰牌上的图样一模一样。\n周怀瑾正要开口，门外有人敲了三声。' },
  { id: 'f2', name: '下一集创作简报.pdf', format: '文件', ext: 'PDF', size: '1.2 MB', meta: '8 页 · 目标 / 反转 / 悬念', createdAt: '12-10 09:18', source: '重生之我在都市当神医', status: '已生成', preview: '本集目标：兑现「假药风波」的伏笔；中段用医馆堵门加压；结尾把腰牌线索留给下一集。' },
  { id: 'f3', name: '分集拆解_1-12集.docx', format: '文件', ext: 'DOCX', size: '486 KB', meta: '12 集 · 36 个钩子', createdAt: '12-09 17:26', source: '重生之我在都市当神医', status: '已生成', preview: '每集列出目标、开场钩子、中段转折与集尾悬念，并标注已录入的时长。' },
  { id: 'f4', name: '片名与卖点候选.txt', format: '文件', ext: 'TXT', size: '4 KB', meta: '3 套片名方案', createdAt: '12-09 15:03', source: '重生之我在都市当神医', status: '已生成', preview: '方案一 打人设：《神医她从九十年代来》\n方案二 打悬念：《一针救活豪门老太太》\n方案三 打反差：《全城名医都等我点头》' },
  { id: 'f5', name: '分镜清单_第3场.md', format: '文件', ext: 'MD', size: '32 KB', meta: '42 个镜头', createdAt: '12-08 14:11', source: '重生之我在都市当神医 · 第 3 集', status: '已生成', preview: '镜号 01｜近景｜玉佩背面刻痕｜音效：衣料摩擦\n镜号 02｜特写｜腰牌图样｜对白留白' },
  { id: 'f6', name: '封面创意简报.pdf', format: '文件', ext: 'PDF', size: '2.4 MB', meta: '横版 / 竖版各 3 稿', createdAt: '12-08 11:35', source: '重生之我在都市当神医', status: '已生成', preview: '横版以医馆门匾为背景，人物居右；竖版放大银针与手部特写，标题压在下三分之一。' },
  { id: 'f7', name: '复审资料包.zip', format: '文件', ext: 'ZIP', size: '8.6 MB', meta: '简介 + 横版封面 + 回执', createdAt: '12-07 16:20', source: '侯门庶女装疯十三年', status: '待确认', preview: '打包内容：修改后的专辑简介、横版封面 v2、提交回执与审核提示摘录。' },

  // 图片
  { id: 'i1', name: '横版封面_主视觉_v3.png', format: '图片', ext: 'PNG', size: '3.2 MB', meta: '1920 × 1080', createdAt: '12-10 08:55', source: '重生之我在都市当神医', status: '已生成', cover: '/assets/drama-covers/shenyi.png' },
  { id: 'i2', name: '竖版封面_主视觉_v3.png', format: '图片', ext: 'PNG', size: '1.8 MB', meta: '720 × 1280', createdAt: '12-10 08:55', source: '重生之我在都市当神医', status: '已生成', cover: '/assets/drama-covers/shunv.png' },
  { id: 'i3', name: '分集缩略图_第1集.png', format: '图片', ext: 'PNG', size: '620 KB', meta: '640 × 360', createdAt: '12-09 18:02', source: '重生之我在都市当神医 · 第 1 集', status: '已生成', cover: '/assets/album-detail/video-thumb-01.png' },
  { id: 'i4', name: '分集缩略图_第3集.png', format: '图片', ext: 'PNG', size: '598 KB', meta: '640 × 360', createdAt: '12-09 18:04', source: '重生之我在都市当神医 · 第 3 集', status: '已生成', cover: '/assets/album-detail/video-thumb-03.png' },
  { id: 'i5', name: '宣发 banner_双十二.png', format: '图片', ext: 'PNG', size: '1.1 MB', meta: '1200 × 628', createdAt: '12-08 10:12', source: '重生之我在都市当神医', status: '已生成', cover: '/assets/content-management/album-thumb-07.png' },
  { id: 'i6', name: '封面 A-B 对照图.png', format: '图片', ext: 'PNG', size: '2.1 MB', meta: '1600 × 900', createdAt: '12-07 14:38', source: '侯门庶女装疯十三年', status: '待确认', cover: '/assets/content-management/album-thumb-05.png' },

  // 视频
  { id: 'v1', name: '第3集高光切片_竖版.mp4', format: '视频', ext: 'MP4', size: '24.6 MB', meta: '1080 × 1920', duration: '00:48', createdAt: '12-10 09:36', source: '重生之我在都市当神医 · 第 3 集', status: '已生成', cover: '/assets/album-detail/video-thumb-03.png', preview: '截取「假药风波反手打脸」段落，起点为医馆堵门，结尾字幕留悬念。' },
  { id: 'v2', name: '预告片花_前情提要.mp4', format: '视频', ext: 'MP4', size: '38.2 MB', meta: '1920 × 1080', duration: '01:12', createdAt: '12-09 16:48', source: '重生之我在都市当神医', status: '已生成', cover: '/assets/drama-covers/niandai.png', preview: '前情提要 + 本集三个戏剧点，结尾定格在玉佩特写。' },
  { id: 'v3', name: '复审送审样片_第3集.mp4', format: '视频', ext: 'MP4', size: '96.4 MB', meta: '1080 × 1920', duration: '02:35', createdAt: '12-07 16:10', source: '侯门庶女装疯十三年', status: '待确认', cover: '/assets/album-detail/video-thumb-04.png', preview: '送审片段，含修改后的片头字幕与横版封面定格帧。' },

  // 数据表
  { id: 't1', name: '作品数据看板.xlsx', format: '数据表', ext: 'XLSX', size: '46 KB', meta: '12 行 · 8 列', createdAt: '12-10 09:02', source: '重生之我在都市当神医', status: '已生成', preview: '播放量、点赞、评论、完播率等已录入指标，按平台与分集展开。' },
  { id: 't2', name: '第3集留存诊断.csv', format: '数据表', ext: 'CSV', size: '12 KB', meta: '24 行 · 6 列', createdAt: '12-10 09:05', source: '重生之我在都市当神医 · 第 3 集', status: '草稿中', preview: '按时间点记录完播变化，标注 00:14 与 01:02 两个疑似流失位置。' },
  { id: 't3', name: '排播草案_12月.xlsx', format: '数据表', ext: 'XLSX', size: '28 KB', meta: '12 行 · 5 列', createdAt: '12-08 15:20', source: '重生之我在都市当神医', status: '待确认', preview: '候选更新时段、平台与集数对应表，需确认后再执行。' },
  { id: 't4', name: '全网热点创作榜单.csv', format: '数据表', ext: 'CSV', size: '9 KB', meta: '24 行 · 7 列', createdAt: '12-10 09:50', source: '选题热搜', status: '已生成', preview: '选题方向、期待值、趋势、题材标签与受众，共 24 个方向。' },
]
