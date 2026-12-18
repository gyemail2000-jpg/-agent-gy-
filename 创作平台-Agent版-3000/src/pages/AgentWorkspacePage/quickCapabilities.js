import { PUBLISH_INTAKE_SKILL, AI_PREAUDIT_SKILL } from '../../features/creator-agent'
import { SKILL_CATALOG } from './SkillMarket'

/** 首页与对话态共用的快捷能力标签行：点击后带入对应技能标签与预设提问。 */
const fromCatalog = (id, prompt) => {
  const skill = SKILL_CATALOG.find((item) => item.id === id)
  return { ...skill, id: `quick-${id}`, action: undefined, command: undefined, scope: undefined, prompt }
}

export const QUICK_CAPABILITIES = [
  {
    id: 'upload', label: '上传专辑 / 视频', icon: 'M12 16V4m0 0-4 4m4-4 4 4M4 16v3h16v-3',
    skill: { ...PUBLISH_INTAKE_SKILL, id: 'quick-upload', title: '专辑上传' },
  },
  {
    id: 'preaudit', label: 'AI预审', icon: 'M12 3 3 7v5c0 5 4 8 9 9 5-1 9-4 9-9V7z M9 12l2 2 4-4',
    skill: { ...AI_PREAUDIT_SKILL, id: 'quick-preaudit', action: 'ai-preaudit-start' },
  },
  {
    id: 'review', label: '查询审核进度', icon: 'M12 3 3 7v5c0 5 4 8 9 9 5-1 9-4 9-9V7z M9 12l2 2 4-4',
    skill: fromCatalog('status', '帮我查询当前作品的审核进度和待补材料'),
  },
  {
    id: 'data', label: '作品数据诊断', icon: 'M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6',
    skill: fromCatalog('metrics', '分析当前作品的数据，指出问题与下一步建议'),
  },
  {
    id: 'topic', label: '热点选题建议', icon: 'M12 3a6 6 0 0 1 3 11.2V17H9v-2.8A6 6 0 0 1 12 3z M10 20h4',
    skill: fromCatalog('trend', '结合当下热点，给我三个值得做的选题方向，写清受众与核心设定'),
  },
]
