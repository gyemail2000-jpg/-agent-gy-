import React, { useState } from 'react'
import { PUBLISH_INTAKE_SKILL, AI_PREAUDIT_SKILL } from '../../features/creator-agent'
import './SkillMarket.css'

export const CATEGORIES = {
  planning: { label: '选题策划', color: 'violet', icon: 'M3 12l9-9 9 9-9 9z M12 8v8m-4-4h8' },
  creation: { label: '内容创作', color: 'blue', icon: 'M12 20H4V4h11l5 5v4m-6-9v6h6m-8 8 6-6 2 2-6 6h-2z' },
  insights: { label: '数据分析', color: 'cyan', icon: 'M4 4v16h16M8 16v-3m4 3V9m4 7V5' },
  diagnosis: { label: '审核诊断', color: 'teal', icon: 'M12 3 3 7v5c0 5 4 8 9 9 5-1 9-4 9-9V7z M9 12l2 2 4-4' },
  operations: { label: '运营建议', color: 'amber', icon: 'M4 6h16v13H4z M4 10h16M8 4v4m8-4v4m-7 6 2 2 4-4' },
}

export const SKILL_CATALOG = [
  // 选题策划
  { id: 'personal', category: 'planning', title: '个性化选题', desc: '对照火龙大盘和过往作品，比较不同预算下的创作回报。使用模拟数据。', action: 'personal' },
  { id: 'trend', category: 'planning', title: '题材热度扫描', desc: '对比近期赛道、目标受众与竞争密度，给出三个值得做的方向。', prompt: '扫描当下短剧题材方向，给我三个差异化选题，每个写清受众、核心设定、首集钩子和风险；不要编造平台真实热度数字。' },
  { id: 'premise', category: 'planning', title: '选题推演', desc: '对比目标受众、核心设定和首集钩子，再决定往哪个方向做。', prompt: '给我三个不同的短剧或短番选题。每个方案写清核心设定、受众、首集钩子和风险；先问我想保留的题材元素。' },
  { id: 'core-setting', category: 'planning', title: '核心设定提炼', desc: '把零散灵感压成一句话核心设定与可展开的戏剧动作。', prompt: '把我的一段灵感提炼成一句话核心设定，并列出它最容易被逼出选择的三种人物处境。资料不足时先问我。' },
  { id: 'character', category: 'planning', title: '角色关系图谱', desc: '找出每个角色想要什么、谁在阻碍，以及关系如何变化。', prompt: '梳理这部作品的角色关系，列出人物目标、筹码与关系转折。资料不够时先问我，不要补写未确认的人设。', scope: 'album' },
  // 内容创作
  { id: 'script-toolkit', category: 'creation', title: '剧本创作工具', desc: '从核心设定、人物关系到分集结构，梳理一部剧本的创作要点。', prompt: '帮我梳理一部短剧剧本的创作要点：先确认核心设定与人物关系，再给出分集结构建议；资料不足时先问我补充，不要直接编造剧情。' },
  { id: 'opening', category: 'creation', title: '开场钩子改写', desc: '缩短铺垫，让关键道具和人物冲突更早出场。', command: '改写开场', scope: 'video' },
  { id: 'ending', category: 'creation', title: '集尾悬念优化', desc: '补强本集悬念，同时明确下一集该兑现什么。', command: '优化集尾', scope: 'video' },
  { id: 'brief', category: 'creation', title: '下一集简报', desc: '承接上一集悬念，明确下一集的目标、反转和结尾。', command: '下一集简报', scope: 'album' },
  { id: 'breakdown', category: 'creation', title: '分集拆解', desc: '查看已有分集，并基于可用剧本梳理每集的目标和钩子。', command: '分集拆解', scope: 'album' },
  { id: 'storyboard', category: 'creation', title: '分镜清单', desc: '把一场戏整理成镜头、景别、对白与音效提示。', prompt: '帮我把一场戏拆成分镜清单，包含镜号、景别、画面、对白和音效。先请我提供场次原文，不要声称已读取视频。' },
  { id: 'dialogue', category: 'creation', title: '对白润色', desc: '去掉解释性台词，让人物用动作和潜台词说话。', prompt: '帮我润色一段对白：保留人物性格，删掉直白解释，改成有潜台词的短句。先请我贴上原文。' },
  { id: 'title', category: 'creation', title: '片名与卖点', desc: '为同一部作品准备不同风格的片名与一句话卖点。', prompt: '为当前专辑拟三套片名、副标题和一句话卖点，每套说明适合的受众，避免剧透。资料不足时先请我补充简介。', scope: 'album' },
  // 数据分析
  { id: 'metrics', category: 'insights', title: '作品数据看板', desc: '查看当前专辑或分集已录入的播放、点赞和评论。', action: 'metrics', scope: 'object' },
  { id: 'retention', category: 'insights', title: '分集留存诊断', desc: '用内置样例对比前后两集，了解如何定位流失点。', action: 'analysis' },
  { id: 'completion', category: 'insights', title: '完播对比', desc: '把相邻分集的完播变化拆成开场、节奏、集尾三类原因。', prompt: '对比相邻两集的完播变化，分别从开场承接、中段节奏、集尾悬念给出可核查的原因假设；未录入的数据不要推断。' },
  { id: 'audience', category: 'insights', title: '受众画像速览', desc: '根据已录入指标整理受众特征，标清哪些是推断。', prompt: '根据当前作品已录入的数据，整理一份受众画像速览；明确区分数据事实与推断，缺数据就先列需要补充的口径。' },
  // 审核诊断
  AI_PREAUDIT_SKILL,
  { id: 'status', category: 'diagnosis', title: '审核状态查询', desc: '读当前专辑状态与平台提示，说明下一步要补什么。', prompt: '帮我查询当前作品的审核进度和待补材料，按状态、原因、下一步三块说明；不要声称已提交任何修改。' },
  { id: 'reject', category: 'diagnosis', title: '驳回原因解读', desc: '把审核提示翻译成可执行的整改清单。', prompt: '解读这条审核驳回提示，告诉我具体是哪类问题、对应要改哪些字段或素材，并给出整改顺序。' },
  { id: 'intro-check', category: 'diagnosis', title: '简介合规检查', desc: '检查简介是否交代人物动机，标出夸张与缺失信息。', prompt: '检查当前专辑简介：是否交代人物关系与动机、有没有夸大或误导表述、还缺哪些关键信息。只提修改建议，不直接改写线上内容。', scope: 'album' },
  { id: 'review', category: 'diagnosis', title: '复审资料助手', desc: '体验改简介、补封面、预览和确认的模拟复审流程。', action: 'review' },
  // 运营建议
  PUBLISH_INTAKE_SKILL,
  { id: 'schedule', category: 'operations', title: '排播计划草案', desc: '列出接下来几集的更新节奏，输出待确认草案，不上线。', prompt: '为当前专辑起草一份排播计划。先确认待发布的集数、日期、时区和发布平台，再列候选时段；不要执行发布。', scope: 'album' },
  { id: 'poster', category: 'operations', title: '封面创意简报', desc: '给出横版和竖版的主视觉构图与文案方向，不生成图片。', prompt: '给这部作品写一份封面创意简报，分别描述横版、竖版的构图、视觉焦点和可选文案。不要生成图片。', scope: 'album' },
  { id: 'ab-title', category: 'operations', title: '标题 A/B 建议', desc: '准备两组不同卖点取向的标题，并说明验证口径。', prompt: '为当前专辑准备两组标题 A/B 候选，一组打人设、一组打悬念，并说明该看哪些指标判断效果；不要编造已有测试数据。', scope: 'album' },
  { id: 'clip', category: 'operations', title: '高光切片脚本', desc: '挑出适合做 30-60 秒竖版宣发切片的戏剧点。', prompt: '根据当前分集已录入的资料，挑出 3 个适合做竖版高光切片的戏剧点，写清起点、钩子和结尾字幕；没有剧本就先说明缺什么。' },
  { id: 'launch', category: 'operations', title: '宣发节奏建议', desc: '把上线前、首播日和更新期的动作排成一张清单。', prompt: '给这部作品列一份宣发节奏清单，分上线前、首播日、更新期三段，每段写清可做动作和需要的素材；不要执行发布。', scope: 'album' },
]

export default function SkillMarket({ busy, onBack, onUse, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState('all')
  const normalized = query.trim().toLowerCase()
  const skills = SKILL_CATALOG.filter((skill) => (
    (category === 'all' || skill.category === category) &&
    (!normalized || `${skill.title} ${skill.desc} ${CATEGORIES[skill.category].label}`.toLowerCase().includes(normalized))
  ))

  return (
    <section className="aw-skill-market" aria-labelledby="aw-market-title">
      <div className="aw-skill-top"><button type="button" className="aw-market-back" onClick={onBack}>← 返回对话</button></div>
      <header className="aw-skill-head">
        <div><h1 id="aw-market-title" tabIndex={-1}>Skill 市场</h1></div>
        <div className="aw-skill-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4 4" /></svg><input type="search" aria-label="搜索技能" placeholder="搜索技能，如：封面、分镜、审核" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      </header>
      <div className="aw-skill-toolbar">
        <div className="aw-skill-filters" role="group" aria-label="技能分类">
          {[['all', '全部'], ...Object.entries(CATEGORIES).map(([id, { label }]) => [id, label])].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>
          ))}
        </div>
        <span role="status">{skills.length} 项技能</span>
      </div>
      {skills.length ? <div className="aw-skill-grid">
        {skills.map((skill) => {
          const group = CATEGORIES[skill.category]
          return (
            <article className="aw-skill-tile" key={skill.id}>
              <span className={`aw-skill-icon is-${group.color}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={group.icon} /></svg></span>
              <h2 title={skill.title}>{skill.title}</h2>
              <button type="button" className="aw-skill-add" aria-label={`添加${skill.title}`} title={`使用${skill.title}`} disabled={busy} onClick={() => onUse(skill)}>＋</button>
              <p title={`${group.label} · ${skill.desc}`}>{skill.desc}</p>
            </article>
          )
        })}
      </div> : <div className="aw-skill-empty"><strong>没有找到相关技能</strong><p>试试用「剧本」「数据」或「审核」搜索。</p></div>}
    </section>
  )
}
