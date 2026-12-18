import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AskAssistant, useAgent, useAgentScene, PUBLISH_INTAKE_SKILL, PUBLISH_INTAKE_GREETING, intakeCard, stepAdvice, preAuditPromptCard } from '../../features/creator-agent'
import { DEMO_ALLOW_INCOMPLETE_NEXT } from '../../config/demoFlags'
import AssociateAlbumModal from '../../components/AssociateAlbumModal'
import {
  FileUploadControl,
  SingleImageUpload,
  MultiImageUpload,
  UploadFileSummary,
  createUploadItem,
  formatFileSize,
  getFileBaseName,
} from '../../components/UploadControls'
import './UploadPage.css'

// 动态步骤：集数为 1 时隐藏「资质文件信息」；剧壳补材料场景强制显示
const getSteps = (episodesCount, includeQualification = false) => {
  const base = [
    { id: 1, label: '填写专辑信息' },
  ]
  if (episodesCount !== '1' || includeQualification) {
    base.push({ id: 2, label: '资质文件信息' })
  }
  base.push({ id: 3, label: '发布配置' })
  base.push({ id: 4, label: '上传视频' })
  return base
}

const initialAlbumForm = {
  title: '',
  subTitle: '',
  intro: '',
  subjectType: '',
  isAI: 'no',
  isCompleted: 'no',
  isScheduled: 'yes',
  scheduleDay: [],
  scheduleTime: '',
  scheduleEps: '1',
  episodesCount: '6',
  episodeDuration: '60',
  coverLandscape: null,
  coverPortrait: null,
  coverBanner: null,
  multiStaticCovers: [],
  multiStaticTextImages: [],
  dynamicCover: null,
  recommendCovers: [],
  aiDeclarationFile: null,
  aiConfirmed: false,
  minorConfirmed: false,
  roles: [{ id: 1, name: '', photo: null }],
}

const initialQualificationForm = {
  cost: '',
  hasKeyRecord: 'yes',
  recordNumber: '',
  recordFile: null,
  costFile: null,
  coopNature: 'exclusive',         // 'exclusive' | 'non-exclusive' | 'non-exclusive-premiere'
  ownCopyright: 'yes',
  // —— 版权材料（按 合作性质 + 是否自有版权/原始权利人 的组合决定必填项）——
  copyrightGenFile: null,          // 生成文件 + 工程文件截图
  nonInfringeLetter: null,         // 不侵权承诺函
  copyrightSupplementFile: null,   // 补充材料
  openingCredit: '',               // 片头片尾有无署名：'yes'=有 | 'no'=无（独家时出现）
  openingCreditFile: null,         // 署名材料文件（独家时出现，选择有/无署名后显示）
  tencentCopyright: '',            // 是否腾讯版权：'yes' | 'no'（独家+原始权利人为否时出现）
}

// 第三步：发布配置（独家/分发/付费/授权）。提升到父组件，
// 是为了让 agent 抽取出来的"独家播放"、"VIP 分账"等也能像 Step1/2 一样
// 通过 draft 卡片批量回填。
const initialPublishForm = {
  coopNature: 'non-exclusive',     // 'exclusive' | 'non-exclusive' | 'non-exclusive-premiere'
  distPlatform: 'both',            // 'hl' | 'both'
  isFirstPremiere: 'yes',          // 'yes' | 'no'
  txVideoPayType: 'pay',           // 'pay' | 'vip' | 'free'
  allowSinglePurchase: true,       // bool
  freeEpisodes: '',                // 数字字符串
  vipDiscount: false,              // bool
  enableTrial: true,               // bool
  authPeriod: '3',                 // '1' | '2' | '3' | '5'
  authRegion: 'world',             // 'mainland' | 'china' | 'world'
  broadcastAuth: false,            // bool
}

// 4 个步骤 × 各步骤子模块。子模块的"完成判定"由 UploadPage 内基于真实状态实时算出。
const stepBlueprint = [
  {
    id: 1,
    label: '填写专辑信息',
    modules: [
      { key: 'basic', name: '基础信息', desc: '标题、副标题、简介、题材、AI/封面' },
      { key: 'content', name: '内容信息', desc: '是否完结、排播节奏、集数与时长' },
      { key: 'roles', name: '角色信息', desc: '主要角色名与角色剧照' },
    ],
  },
  {
    id: 2,
    label: '资质文件信息',
    modules: [
      { key: 'record', name: '备案信息', desc: '投资成本、上线备案号、备案文件' },
      { key: 'copyright', name: '版权信息', desc: '是否自有版权、版权材料' },
    ],
  },
  {
    id: 3,
    label: '发布配置',
    modules: [
      { key: 'coop', name: '合作模式', desc: '独家/非独家、分发平台、首播' },
      { key: 'pay', name: '付费配置', desc: '付费类型、档位、试看' },
      { key: 'auth', name: '授权信息', desc: '期限、地区、权利' },
    ],
  },
  {
    id: 4,
    label: '上传视频',
    modules: [
      { key: 'file', name: '视频文件', desc: '正片上传与文件状态' },
      { key: 'cover', name: '封面与标题', desc: '集封面、标题、原创' },
      { key: 'declare', name: '创作声明', desc: '剧情、AI、未成年提示' },
    ],
  },
]

const SUBJECT_LABEL = {
  urban: '都市', fantasy: '奇幻', ancient: '古装',
  romance: '言情', suspense: '悬疑', comedy: '喜剧', action: '动作',
}
const subjectLabel = (key) => SUBJECT_LABEL[key] || key

const formatTime = (date) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const DRAFT_KEY = 'creator-agent-draft'

// 判断用户输入是否疑似"想让 agent 帮忙填表"——
// 注：意图判定与抽取触发已迁移到 AgentProvider（全场景统一），UploadPage 只负责
// 1) 注册"真实回填动作"applyFormDraft；2) 进入页面时消费 pendingDraftFields 自动填入。

const readSavedDraftMeta = () => {
  if (typeof window === 'undefined') return null
  try {
    // 清理旧版本演示残留的 key
    window.localStorage.removeItem('creator-agent-draft-stage')
    const raw = window.localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.meta || null
  } catch {
    return null
  }
}

const STATE_LABEL = { done: '完成', doing: '进行中', wait: '等待中' }


/**
 * 进度看板：紧凑/展开两态
 * - 紧凑（默认）：1 条进度条 + 4 个步骤胶囊（done/doing/wait + 模块完成数）
 * - 展开：4 个步骤树 + 各自的子模块（基础信息/内容信息/角色信息 等）
 * - 步骤胶囊可点击直接跳到对应步骤
 */
function ProgressBoard({ currentStep, stepStatus, moduleStatus, progressPercent, totalDone, totalModules, onJumpStep }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="pb-board">
      <div className="pb-rail">
        <i style={{ width: `${progressPercent}%` }}></i>
      </div>
      <div className="pb-summary">
        <span className="pb-summary-num">{totalDone}<em>/{totalModules}</em></span>
        <span className="pb-summary-text">个模块就绪</span>
        <button type="button" className="pb-toggle" onClick={() => setOpen((v) => !v)}>
          {open ? '收起明细' : '查看明细'}
          <i className={`pb-arrow ${open ? 'up' : ''}`}>›</i>
        </button>
      </div>
      <div className="pb-pills">
        {stepStatus.filter((step) => step.id !== 4).map((step) => (
          <button
            type="button"
            key={step.id}
            className={`pb-pill state-${step.state} ${currentStep === step.id ? 'is-current' : ''}`}
            onClick={() => onJumpStep?.(step.id)}
            title={`跳到第 ${step.id} 步：${step.label}`}
          >
            <span className="pb-pill-no">{step.id}</span>
            <span className="pb-pill-label">{step.label}</span>
            <span className="pb-pill-count">{step.doneCount}/{step.total}</span>
          </button>
        ))}
      </div>
      {open && (
        <div className="pb-detail">
          {stepStatus.map((step) => (
            <div className={`pb-step state-${step.state}`} key={step.id}>
              <div className="pb-step-head">
                <span className="pb-step-no">{step.id}</span>
                <strong>{step.label}</strong>
                <em>{step.doneCount}/{step.total}</em>
              </div>
              <ul className="pb-mod-list">
                {step.modules.map((mod) => {
                  const st = moduleStatus[mod.key] || 'wait'
                  return (
                    <li className={`pb-mod state-${st}`} key={mod.key}>
                      <span className="pb-mod-dot"></span>
                      <div className="pb-mod-text">
                        <strong>{mod.name}</strong>
                        <p>{mod.desc}</p>
                      </div>
                      <em>{STATE_LABEL[st]}</em>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function UploadPage({ publishType = 'album', upgradeAlbum = null, editAlbum = null, onCreateAlbum = null, onPublishSelfMedia, onBack, onUpgradeSubmit }) {
  // 续填提示：从 localStorage 读取上次保存的草稿元信息
  const savedDraftMeta = readSavedDraftMeta()
  const [currentStep, setCurrentStep] = useState(1)
  const [svUploaded, setSvUploaded] = useState(false)
  const [svTitle, setSvTitle] = useState('第1集 雨夜接妻女回家')
  const [svDistPlatform, setSvDistPlatform] = useState('hl') // 'hl' | 'both' | 'tencent'
  const [svAlbum, setSvAlbum] = useState('')
  const [svShowAssociate, setSvShowAssociate] = useState(false)
  const [completedSteps, setCompletedSteps] = useState([])
  const [albumForm, setAlbumForm] = useState(initialAlbumForm)

  // 动态步骤：集数为 1 时隐藏资质文件信息；剧壳补材料场景强制显示
  const steps = getSteps(albumForm.episodesCount, Boolean(upgradeAlbum?.shellOnly))
  const [qualificationForm, setQualificationForm] = useState(initialQualificationForm)
  const [publishForm, setPublishForm] = useState(initialPublishForm)
  const [resumeVisible, setResumeVisible] = useState(Boolean(savedDraftMeta))
  const [toast, setToast] = useState(null) // { title, msg }
  const [upgradeSuccess, setUpgradeSuccess] = useState(null) // 升级提交成功后的专辑数据

  // 升级模式：自动带入原专辑完整数据（1 集专辑在升级前信息已填好）
  useEffect(() => {
    if (upgradeAlbum) {
      setAlbumForm((prev) => ({
        ...prev,
        title: upgradeAlbum.title || prev.title,
        subTitle: upgradeAlbum.subTitle || '每周一三五 12:00 更新，追更不迷路',
        intro: upgradeAlbum.intro || '原创竖屏短剧，单集约 3 分钟，围绕主角的逆境翻盘与情感抉择展开，适合通勤与碎片时间追更。',
        subjectType: upgradeAlbum.subjectType || '都市',
        isCompleted: upgradeAlbum.isCompleted || 'no',
        isScheduled: upgradeAlbum.isScheduled || 'yes',
        scheduleDay: upgradeAlbum.scheduleDay || ['周一', '周三', '周五'],
        scheduleTime: upgradeAlbum.scheduleTime || '12:00',
        scheduleEps: upgradeAlbum.scheduleEps || '1',
        episodesCount: String(upgradeAlbum.episodes || prev.episodesCount),
        episodeDuration: upgradeAlbum.episodeDuration || '3',
        coverLandscape: upgradeAlbum.coverLandscape || 'landscape-demo',
        coverPortrait: upgradeAlbum.coverPortrait || 'portrait-demo',
        coverBanner: upgradeAlbum.coverBanner || 'banner-demo',
        roles: upgradeAlbum.roles || [{ id: 1, name: '主角', photo: 'role-demo' }],
      }))
      setCompletedSteps([1])
      // 1 集专辑（含剧壳/升级）：停留在第 1 步，定位到专辑集数，引导先改集数
      if (String(upgradeAlbum.episodes) === '1') {
        setTimeout(() => {
          document.getElementById('episodes-count-field')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 100)
      }
    }
  }, [upgradeAlbum])

  // 专辑补传图片/修改资料：带入专辑既有资料，停留第 1 步「专辑资料」
  useEffect(() => {
    if (!editAlbum) return
    setAlbumForm((prev) => ({
      ...prev,
      title: editAlbum.title || prev.title,
      subTitle: editAlbum.subTitle || prev.subTitle,
      intro: editAlbum.intro || prev.intro,
      subjectType: editAlbum.subjectType || prev.subjectType,
      isCompleted: editAlbum.isCompleted || prev.isCompleted,
      isScheduled: editAlbum.isScheduled || prev.isScheduled,
      scheduleDay: editAlbum.scheduleDay || prev.scheduleDay,
      scheduleTime: editAlbum.scheduleTime || prev.scheduleTime,
      scheduleEps: editAlbum.scheduleEps || prev.scheduleEps,
      episodesCount: String(editAlbum.episodes ?? prev.episodesCount),
      episodeDuration: editAlbum.episodeDuration || prev.episodeDuration,
      coverLandscape: editAlbum.coverLandscape || editAlbum.cover || prev.coverLandscape,
      coverPortrait: editAlbum.coverPortrait || editAlbum.cover || prev.coverPortrait,
      coverBanner: editAlbum.coverBanner || editAlbum.cover || prev.coverBanner,
      roles: editAlbum.roles || prev.roles,
    }))
    setCompletedSteps([1])
  }, [editAlbum])

  // 集数改为 1 时，如果当前在资质文件信息步，自动跳到发布配置（剧壳补材料场景除外）
  useEffect(() => {
    if (albumForm.episodesCount === '1' && currentStep === 2 && !upgradeAlbum?.shellOnly) {
      setCurrentStep(3)
    }
  }, [albumForm.episodesCount, currentStep, upgradeAlbum])

  const showToast = (title, msg) => {
    setToast({ title, msg })
    setTimeout(() => setToast(null), 3500)
  }

  // 校验前三步专辑资料是否全部填写完成
  const validateFirstThreeSteps = () => {
    if (!basicReady) {
      showToast('专辑信息未填写完整', '请先完成「基础信息」中的标题、副标题、简介、题材及封面图。')
      return false
    }
    if (!contentReady) {
      showToast('专辑信息未填写完整', '请先完成「内容信息」中的集数、时长及排播节奏。')
      return false
    }
    // 集数为 1 时跳过角色信息和资质文件校验
    if (albumForm.episodesCount !== '1') {
      if (!rolesReady) {
        showToast('专辑信息未填写完整', '请先完成「角色信息」，至少添加一个含名称与剧照的角色。')
        return false
      }
      if (!recordReady) {
        showToast('资质文件未填写完整', '请先完成「备案信息」中的投资成本、备案号及备案文件。')
        return false
      }
      if (!copyrightReady) {
        showToast('资质文件未填写完整', '请先完成「版权信息」。')
        return false
      }
    }
    if (!completedSteps.includes(3)) {
      showToast('发布配置未完成', '请先完成第 3 步「发布配置」后再进入上传视频。')
      return false
    }
    return true
  }

  // 步骤 1 → 2：校验「填写专辑信息」
  const validateStepOne = () => {
    if (!basicReady) {
      showToast('专辑信息未填写完整', '请先完成「基础信息」中的标题、副标题、简介、题材及封面图。')
      return false
    }
    if (!contentReady) {
      showToast('专辑信息未填写完整', '请先完成「内容信息」中的集数、时长及排播节奏。')
      return false
    }
    // 集数为 1 时跳过角色信息校验
    if (albumForm.episodesCount !== '1' && !rolesReady) {
      showToast('专辑信息未填写完整', '请先完成「角色信息」，至少添加一个含名称与剧照的角色。')
      return false
    }
    return true
  }

  // 步骤 2 → 3：校验「资质文件信息」
  const validateStepTwo = () => {
    if (!recordReady) {
      showToast('资质文件未填写完整', '请先完成「备案信息」中的投资成本、备案号及备案文件。')
      return false
    }
    if (!copyrightReady) {
      showToast('资质文件未填写完整', '请先完成「版权信息」。')
      return false
    }
    return true
  }

  const { send, setOpen, appendCard, publishIntake, clearPublishIntake, runPreAuditLocal, registerApplyDraft, consumePendingDraft, pendingDraftSeq } = useAgent()
  const videoContextRef = useRef({})
  const preAuditAsked = useRef(false)
  const reportVideoContext = useCallback((context) => {
    videoContextRef.current = context
    // 视频资料填完后，助手自动询问是否要做一次 AI 预审（只问一次）
    if (!preAuditAsked.current && context?.videos?.length) {
      preAuditAsked.current = true
      appendCard(preAuditPromptCard('video', { videoSpec: context }))
      setOpen(true)
    }
  }, [appendCard, setOpen])

  // ===== 计算 4 步骤 × 子模块进度看板（基于真实已填字段）=====
  const basicReady = !!(albumForm.title && albumForm.subTitle && albumForm.intro && albumForm.subjectType && albumForm.coverLandscape && albumForm.coverPortrait && albumForm.coverBanner)
  // 兼容数组型 scheduleDay：是否已选过更新日
  const hasScheduleDay = Array.isArray(albumForm.scheduleDay)
    ? albumForm.scheduleDay.length > 0
    : !!albumForm.scheduleDay
  const contentReady = !!(
    albumForm.episodesCount &&
    albumForm.episodeDuration &&
    (albumForm.isScheduled === 'no' ||
      (hasScheduleDay && albumForm.scheduleTime && albumForm.scheduleEps))
  )
  const rolesReady = Array.isArray(albumForm.roles) && albumForm.roles.some((r) => r.name && r.name.trim() && r.photo)
  const recordReady = !!(qualificationForm.cost && qualificationForm.recordNumber && qualificationForm.recordFile && qualificationForm.costFile)
  // 版权材料完成度：
  // 情况一（非独家 + 自有版权为是）：需「生成文件+工程文件截图」+「不侵权承诺函」（补充材料选填）
  // 情况二（非独家 + 自有版权为否）：需「生成文件+工程文件截图」+「不侵权承诺函」+「补充材料」（三项均必填）
  // 情况三（独家 + 原始权利人为是）：三项必填 + 需选择「片头片尾有无署名」
  // 情况四（独家 + 原始权利人为否 + 腾讯版权=是）：三项必填 + 需选择「是否腾讯版权」（无需「片头片尾有无署名」）
  // 情况五（独家 + 原始权利人为否 + 腾讯版权=否）：三项必填 + 需选择「片头片尾有无署名」+「是否腾讯版权」
  const copyrightReady = (() => {
    const q = qualificationForm
    if (!q.ownCopyright) return false
    const base = !!(q.copyrightGenFile && q.nonInfringeLetter)
    if (q.coopNature === 'non-exclusive' || q.coopNature === 'non-exclusive-premiere') {
      if (q.ownCopyright === 'no') return base && !!q.copyrightSupplementFile
      return base
    }
    // 独家：补充材料必填
    if (!base || !q.copyrightSupplementFile) return false
    // 独家 + 原始权利人为否：额外需选择「是否腾讯版权」
    if (q.ownCopyright === 'no' && !q.tencentCopyright) return false
    // 独家 + 原始权利人为否 + 腾讯版权=是：跳过「片头片尾有无署名」判断
    if (q.ownCopyright === 'no' && q.tencentCopyright === 'yes') return true
    // 其余独家情况（原始权利人为是 / 或 腾讯版权=否）：需选择「片头片尾有无署名」及对应材料
    if (!q.openingCredit) return false
    if (q.openingCredit === 'yes') return !!(q.openingCreditScreenshotFile && q.openingCreditCompanyStatementFile)
    return !!q.openingCreditFile
  })()

  // 第 3、4 步内部 state 在子组件里，这里仅基于"是否进入/完成"给出粗状态
  const step3Entered = currentStep === 3
  const step3Done = completedSteps.includes(3)
  const step4Entered = currentStep === 4
  const step4Done = completedSteps.includes(4)

  // module status: 'done' | 'doing' | 'wait'
  const moduleStatus = {
    // step1
    'basic': basicReady ? 'done' : (albumForm.title || albumForm.intro || albumForm.subTitle ? 'doing' : 'wait'),
    'content': contentReady ? 'done' : (albumForm.episodesCount || hasScheduleDay ? 'doing' : 'wait'),
    'roles': rolesReady ? 'done' : 'wait',
    // step2
    'record': recordReady ? 'done' : (qualificationForm.cost || qualificationForm.recordNumber ? 'doing' : 'wait'),
    'copyright': copyrightReady ? 'done' : 'wait',
    // step3
    'coop': step3Done ? 'done' : (step3Entered ? 'doing' : 'wait'),
    'pay': step3Done ? 'done' : (step3Entered ? 'doing' : 'wait'),
    'auth': step3Done ? 'done' : (step3Entered ? 'doing' : 'wait'),
    // step4
    'file': step4Done ? 'done' : (step4Entered ? 'doing' : 'wait'),
    'cover': step4Done ? 'done' : (step4Entered ? 'doing' : 'wait'),
    'declare': step4Done ? 'done' : (step4Entered ? 'doing' : 'wait'),
  }

  const stepStatus = stepBlueprint.map((step) => {
    const total = step.modules.length
    const doneCount = step.modules.filter((m) => moduleStatus[m.key] === 'done').length
    const doingCount = step.modules.filter((m) => moduleStatus[m.key] === 'doing').length
    let state = 'wait'
    if (doneCount === total) state = 'done'
    else if (doneCount + doingCount > 0) state = 'doing'
    if (currentStep === step.id && state === 'wait') state = 'doing'
    return { ...step, doneCount, total, state }
  })

  const totalModules = stepStatus.reduce((s, x) => s + x.total, 0)
  const totalDone = stepStatus.reduce((s, x) => s + x.doneCount, 0)
  const progressPercent = totalModules > 0 ? Math.round((totalDone / totalModules) * 100) : 0

  const progressExtra = (
    <ProgressBoard
      currentStep={currentStep}
      stepStatus={stepStatus}
      moduleStatus={moduleStatus}
      progressPercent={progressPercent}
      totalDone={totalDone}
      totalModules={totalModules}
      onJumpStep={(id) => {
        if (id === currentStep) return
        // 演示模式：不校验必填项，允许从任意步骤直接跳到后续步骤
        if (!DEMO_ALLOW_INCOMPLETE_NEXT) {
          if (id === 2 && !validateStepOne()) return
          if (id === 3 && !(validateStepOne() && validateStepTwo())) return
          if (id === 4 && !validateFirstThreeSteps()) return
        }
        setCompletedSteps((prev) =>
          id < currentStep ? prev.filter((x) => x < id) : Array.from(new Set([...prev, currentStep])).sort((a, b) => a - b)
        )
        setCurrentStep(id)
      }}
    />
  )

  // 注册"发布作品"场景，让全局助手在该页面具备引导能力
  useAgentScene({
    key: 'publish',
    profile: 'publish',
    displayName: '发布作品',
    skill: PUBLISH_INTAKE_SKILL,
    greeting:
      '已切到发布作品，已为你带入「专辑上传」技能。' + PUBLISH_INTAKE_GREETING + '。\n' +
      '我会列出识别到的字段（已识别 / 缺失或待确认 / 来源），你点【应用】就批量回填到左侧表单；' +
      '也可以把作品信息一次性说出来，例如"标题《重生九零：小辣妻办厂记》，言情题材，24 集每集 3 分钟，周三周五 20:00 更新"。',
    placeholder: '发作品文件，或粘贴标题/题材/集数/角色/成本…',
    quickQuestions: [
      '帮我填表：标题《重生九零：小辣妻办厂记》，言情题材，24 集每集 3 分钟，周三周五 20:00 更新',
      '我应该选独家还是非独家？',
      '腾讯视频的付费类型怎么选？',
    ],
    pageActions: [
      {
        label: '本步要填什么',
        prompt: `当前我在第 ${currentStep} 步。请告诉我这一步还要填哪些字段、有哪些注意事项？`,
      },
      {
        label: '版权材料指引',
        prompt: '请结合我当前的版权选择（自有 / 非自有），告诉我应该上传哪些材料、有什么质量要求？',
      },
      {
        label: '提交前自查',
        prompt: '请基于我已经填写的所有信息，做一次提交前的合规自查：从真实性、价值导向、视觉风格、制作质量、推荐价值、内容厚度、商业推广 7 个维度看，哪些项可能影响过审？',
      },
      {
        label: 'AI预审',
        onClick: () => runPreAuditLocal(publishType === 'short-video' || currentStep >= 4 ? 'video' : 'album'),
      },
    ],
    handoff: {
      label: '联系人工客服',
      prompt: '我在发布作品过程中遇到助手解决不了的问题，需要联系人工。请告诉我怎么联系，需要准备哪些资料？',
    },
    extras: progressExtra,
    getContext: () => ({
      currentStep,
      albumForm: albumFormRef.current,
      qualificationForm: qualificationFormRef.current,
      publishForm: publishFormRef.current,
      videoSpec: videoContextRef.current,
    }),
  })

  // ref 让 scene 的 getContext 始终能拿到最新数据
  const albumFormRef = useRef(albumForm)
  const qualificationFormRef = useRef(qualificationForm)
  const publishFormRef = useRef(publishForm)
  useEffect(() => { albumFormRef.current = albumForm }, [albumForm])
  useEffect(() => { qualificationFormRef.current = qualificationForm }, [qualificationForm])
  useEffect(() => { publishFormRef.current = publishForm }, [publishForm])

  // ===== 跨场景回填注册见 applyFormDraft 定义之后（避免 const 引用未初始化）=====
  const applyFormDraftRef = useRef(null)

  const updateAlbumField = (key, value) => {
    setAlbumForm((prev) => ({ ...prev, [key]: value }))
  }

  const updateQualificationField = (key, value) => {
    setQualificationForm((prev) => ({ ...prev, [key]: value }))
  }

  const updatePublishField = (key, value) => {
    setPublishForm((prev) => ({ ...prev, [key]: value }))
  }

  // 最后一步提交：升级模式回写专辑数据并给出成功反馈
  const handleSubmitFinal = () => {
    if (!upgradeAlbum) {
      showToast('提交成功', '专辑资料已提交，请等待平台审核。')
      return
    }
    // 升级目标是多集专辑：保证集数至少为 2，演示模式下未改动集数也能完成闭环
    const nextEpisodes = Math.max(Number(albumForm.episodesCount) || Number(upgradeAlbum.episodes) || 1, 2)
    setUpgradeSuccess({
      ...upgradeAlbum,
      title: albumForm.title || upgradeAlbum.title,
      subTitle: albumForm.subTitle || upgradeAlbum.subTitle,
      intro: albumForm.intro || upgradeAlbum.intro,
      subjectType: albumForm.subjectType || upgradeAlbum.subjectType,
      episodes: nextEpisodes,
      episodeDuration: albumForm.episodeDuration || upgradeAlbum.episodeDuration,
      shellOnly: false,
      albumStatus: '审核中',
    })
  }

  const handleNext = () => {
    if (currentStep >= 4) {
      handleSubmitFinal()
      return
    }
    // 演示模式：不校验必填项，未填完也能直接进入下一步
    if (!DEMO_ALLOW_INCOMPLETE_NEXT) {
      // 每一步进入下一步前，校验当前步骤是否已填写完整
      if (currentStep === 1 && !validateStepOne()) {
        return
      }
      if (currentStep === 2 && !validateStepTwo()) {
        return
      }
      // 从第 3 步进入第 4 步前，校验前三步专辑资料是否全部填写完成
      if (currentStep === 3 && !validateFirstThreeSteps()) {
        return
      }
    }
    setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]))
    setCurrentStep(currentStep + 1)
    // 每填完一步给一次确定性建议：还缺哪些必填项、简介/标签/封面/合作信息怎么改
    appendCard({ kind: 'notice', title: `第 ${currentStep} 步已填完`, body: stepAdvice(currentStep, { albumForm, qualificationForm, publishForm }) })
    // 前三步专辑资料填完，自动询问是否做一次 AI 预审
    if (currentStep === 3) appendCard(preAuditPromptCard('album'))
    setOpen(true)
  }

  const handlePrev = () => {
    if (currentStep > 1) {
      setCompletedSteps(completedSteps.filter((id) => id < currentStep))
      setCurrentStep(currentStep - 1)
    }
  }

  const isStepCompleted = (stepId) => completedSteps.includes(stepId)

  // 把 extract 抽出的字段批量回填到表单（覆盖 albumForm + qualificationForm + publishForm）
  const applyFormDraft = (fields) => {
    // 调试：可以在浏览器 Console 看到实际收到的字段，便于定位 LLM 返回里 key/value 的真实形态
    if (typeof console !== 'undefined') {
      console.log('[applyFormDraft] received fields:', fields)
    }
    const dayValueMap = { 周一: '1', 周二: '2', 周三: '3', 周四: '4', 周五: '5', 周六: '6', 周日: '7' }
    const albumPatch = {}
    const qualPatch = {}
    const publishPatch = {}

    const ynNorm = (v) => {
      const s = String(v).trim()
      if (/^(yes|true|是|有)$/i.test(s)) return 'yes'
      if (/^(no|false|否|没有|无|非)$/i.test(s)) return 'no'
      return null
    }
    const ynBool = (v) => {
      const yn = ynNorm(v)
      if (yn === 'yes') return true
      if (yn === 'no') return false
      return null
    }

    // LLM 偶尔会用别名（中文/驼峰/下划线）作为 key —— 用 label 兜底映射回标准 key
    const LABEL_TO_KEY = {
      '专辑标题': 'title', '标题': 'title',
      '副标题': 'subTitle',
      '内容简介': 'intro', '简介': 'intro',
      '题材类型': 'subjectType', '题材': 'subjectType',
      '是否AI真人': 'isAI', '是否ai真人': 'isAI',
      '是否完结': 'isCompleted',
      '是否排播': 'isScheduled',
      '每周几更新': 'scheduleDay',
      '更新时间': 'scheduleTime',
      '每次更新集数': 'scheduleEps',
      '专辑集数': 'episodesCount', '集数': 'episodesCount',
      '单集时长': 'episodeDuration',
      '主要角色': 'roles', '角色': 'roles',
      '投资成本': 'cost', '成本': 'cost', '预算': 'cost',
      '是否重点备案': 'hasKeyRecord',
      '上线备案号': 'recordNumber', '备案号': 'recordNumber',
      '是否自有版权': 'ownCopyright',
      '合作性质': 'coopNature',
      '分发平台': 'distPlatform',
      '是否首播': 'isFirstPremiere',
      '腾讯视频付费类型': 'txVideoPayType', '付费类型': 'txVideoPayType',
      '是否允许单集购买': 'allowSinglePurchase', '允许单集购买': 'allowSinglePurchase',
      '前几集免费': 'freeEpisodes',
      '会员8折': 'vipDiscount', '会员优惠': 'vipDiscount',
      '开启试看': 'enableTrial', '试看': 'enableTrial',
      '授权期限': 'authPeriod',
      '授权地区': 'authRegion',
      '广播权': 'broadcastAuth',
    }
    const KEY_ALIAS = {
      // 容错：snake_case / 大小写差异 / 常见别名
      coop_nature: 'coopNature',
      cooperationnature: 'coopNature',
      coopnature: 'coopNature',
      dist_platform: 'distPlatform',
      distplatform: 'distPlatform',
      is_first_premiere: 'isFirstPremiere',
      isfirstpremiere: 'isFirstPremiere',
      tx_video_pay_type: 'txVideoPayType',
      txvideopaytype: 'txVideoPayType',
      paytype: 'txVideoPayType',
      allow_single_purchase: 'allowSinglePurchase',
      allowsinglepurchase: 'allowSinglePurchase',
      free_episodes: 'freeEpisodes',
      freeepisodes: 'freeEpisodes',
      vip_discount: 'vipDiscount',
      vipdiscount: 'vipDiscount',
      enable_trial: 'enableTrial',
      enabletrial: 'enableTrial',
      auth_period: 'authPeriod',
      authperiod: 'authPeriod',
      auth_region: 'authRegion',
      authregion: 'authRegion',
      broadcast_auth: 'broadcastAuth',
      broadcastauth: 'broadcastAuth',
    }
    const normalizeKey = (rawKey, label) => {
      if (rawKey) {
        const k = String(rawKey).trim()
        if (KEY_ALIAS[k.toLowerCase()]) return KEY_ALIAS[k.toLowerCase()]
        return k
      }
      if (label && LABEL_TO_KEY[String(label).trim()]) {
        return LABEL_TO_KEY[String(label).trim()]
      }
      return rawKey
    }

    for (const field of fields || []) {
      if (!field || field.value == null || field.value === '') continue
      const key = normalizeKey(field.key, field.label)
      const raw = field.value
      const v = Array.isArray(raw) ? raw : String(raw)

      switch (key) {
        case 'title':
          albumPatch.title = String(v).slice(0, 15)
          break
        case 'subTitle':
          albumPatch.subTitle = String(v).slice(0, 15)
          break
        case 'intro':
          albumPatch.intro = String(v).slice(0, 120)
          break
        case 'subjectType': {
          const allowed = ['urban', 'fantasy', 'ancient', 'romance', 'suspense', 'comedy', 'action']
          if (allowed.includes(String(v))) albumPatch.subjectType = String(v)
          break
        }
        case 'isAI':
        case 'isCompleted':
        case 'isScheduled': {
          const yn = ynNorm(v)
          if (yn) albumPatch[key] = yn
          break
        }
        case 'episodesCount':
        case 'episodeDuration':
        case 'scheduleEps': {
          const num = String(v).replace(/[^\d]/g, '')
          if (num) albumPatch[key] = num
          break
        }
        case 'scheduleDay': {
          // 接受字符串或数组；统一拆解为日名 token，再映射成 '1'..'7'
          const tokens = (Array.isArray(v) ? v : String(v).split(/[、,，\s]+/))
            .map((s) => String(s).trim())
            // 兼容 LLM 返回数字串 ('1','2'...) / 日名 ('周一','周二'...)
            .map((s) => {
              if (/^[1-7]$/.test(s)) return s
              return dayValueMap[s] || null
            })
            .filter(Boolean)
          const unique = Array.from(new Set(tokens)).sort()
          if (unique.length > 0) {
            albumPatch.scheduleDay = unique
          }
          break
        }
        case 'scheduleTime': {
          // 直接写入合法 HH:MM 24h，不再做就近吸附
          const m = String(v).match(/^(\d{1,2}):(\d{1,2})$/)
          if (!m) break
          const hh = parseInt(m[1], 10)
          const mm = parseInt(m[2], 10)
          if (hh < 0 || hh > 23 || mm < 0 || mm > 59) break
          albumPatch.scheduleTime = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
          break
        }
        case 'roles': {
          const list = Array.isArray(v) ? v : String(v).split(/[、,，和与/]+/)
          const cleaned = list.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
          if (cleaned.length > 0) {
            albumPatch.roles = cleaned.map((name, i) => ({ id: i + 1, name }))
          }
          break
        }
        case 'cost': {
          const num = String(v).replace(/[^\d.]/g, '')
          if (num) qualPatch.cost = num
          break
        }
        case 'recordNumber':
          qualPatch.recordNumber = String(v).trim()
          break
        case 'hasKeyRecord':
        case 'ownCopyright': {
          const yn = ynNorm(v)
          if (yn) qualPatch[key] = yn
          break
        }

        // ========= 第三步发布配置 =========
        case 'coopNature': {
          const s = String(v).toLowerCase().trim()
          // 直接命中标准值
          if (s === 'exclusive') {
            publishPatch.coopNature = 'exclusive'
          } else if (s === 'non-exclusive' || s === 'nonexclusive') {
            publishPatch.coopNature = 'non-exclusive'
          } else if (/非\s*独家|全网/.test(String(v))) {
            publishPatch.coopNature = 'non-exclusive'
          } else if (/独家/.test(String(v))) {
            // 注意先判 \"非独家\"，再判 \"独家\"
            publishPatch.coopNature = 'exclusive'
          } else if (s.includes('non')) {
            // 兜底：英文里只看到 non
            publishPatch.coopNature = 'non-exclusive'
          } else if (s.includes('exclusive')) {
            publishPatch.coopNature = 'exclusive'
          }
          break
        }
        case 'distPlatform': {
          const s = String(v).toLowerCase().trim()
          if (s === 'hl' || /仅\s*火龙|只.{0,3}火龙/.test(String(v))) {
            publishPatch.distPlatform = 'hl'
          } else if (s === 'both' || /腾讯|火龙\s*[+加]/.test(String(v))) {
            publishPatch.distPlatform = 'both'
          }
          break
        }
        case 'isFirstPremiere': {
          const yn = ynNorm(v)
          if (yn) publishPatch.isFirstPremiere = yn
          break
        }
        case 'txVideoPayType': {
          const s = String(v).toLowerCase()
          if (s === 'pay' || /单点|付费观看/.test(String(v))) publishPatch.txVideoPayType = 'pay'
          else if (s === 'vip' || /VIP|分账|会员可看/i.test(String(v))) publishPatch.txVideoPayType = 'vip'
          else if (s === 'free' || /免费/.test(String(v))) publishPatch.txVideoPayType = 'free'
          break
        }
        case 'allowSinglePurchase': {
          const b = ynBool(v)
          if (b !== null) publishPatch.allowSinglePurchase = b
          break
        }
        case 'freeEpisodes': {
          const num = String(v).replace(/[^\d]/g, '')
          if (num) publishPatch.freeEpisodes = num
          break
        }
        case 'vipDiscount':
        case 'enableTrial':
        case 'broadcastAuth': {
          const b = ynBool(v)
          if (b !== null) publishPatch[key] = b
          break
        }
        case 'authPeriod': {
          const num = String(v).replace(/[^\d]/g, '')
          if (['1', '2', '3', '5'].includes(num)) publishPatch.authPeriod = num
          break
        }
        case 'authRegion': {
          const s = String(v).toLowerCase()
          if (s === 'mainland' || /仅大陆|只.{0,2}大陆/.test(String(v))) {
            publishPatch.authRegion = 'mainland'
          } else if (s === 'china' || /含港澳台|中国可播/.test(String(v))) {
            publishPatch.authRegion = 'china'
          } else if (s === 'world' || /全世界|全球|海外/.test(String(v))) {
            publishPatch.authRegion = 'world'
          }
          break
        }

        default:
          break
      }
    }

    if (typeof console !== 'undefined') {
      console.log('[applyFormDraft] computed patches:', { albumPatch, qualPatch, publishPatch })
    }

    if (Object.keys(albumPatch).length > 0) {
      setAlbumForm((prev) => ({ ...prev, ...albumPatch }))
    }
    if (Object.keys(qualPatch).length > 0) {
      setQualificationForm((prev) => ({ ...prev, ...qualPatch }))
    }
    if (Object.keys(publishPatch).length > 0) {
      setPublishForm((prev) => ({ ...prev, ...publishPatch }))
      // 只要识别到了发布配置，并且当前不在第 3 步，就跳到第 3 步让用户看到选择效果。
      // （即便同时识别到了 step1/2 字段也跳转——因为 step1/2 是输入类，回填后用户随时可以回去看；
      //  但 step3 是选项类，不跳转就完全看不到效果。）
      if (currentStep !== 3) {
        setCompletedSteps((prev) =>
          Array.from(new Set([...prev, 1, 2])).sort((a, b) => a - b)
        )
        setCurrentStep(3)
      }
    }
  }

  // ===== 跨场景回填挂载：定义在 applyFormDraft 之后，避免引用未初始化的 const =====
  // 1) 把 applyFormDraft 透传到 ref，让 register 函数稳定且能拿到最新版本
  applyFormDraftRef.current = applyFormDraft

  // 2) 注册到 AgentProvider：用户点"确认回填"时，无论在哪页都能落地到本页表单
  useEffect(() => {
    return registerApplyDraft((fields) => applyFormDraftRef.current?.(fields))
  }, [registerApplyDraft])

  // 3) 进入本页或收到 pendingDraftSeq 触发：消费 AgentProvider 暂存的字段并自动写入
  useEffect(() => {
    const pending = consumePendingDraft()
    if (pending && pending.length > 0) {
      applyFormDraftRef.current?.(pending)
      setOpen(true)
    }
  }, [pendingDraftSeq, consumePendingDraft, setOpen])

  // 首轮：自动带入「专辑上传」技能后，给出文件解析引导（确定性，不依赖后端）
  const intakeGreeted = useRef(false)
  useEffect(() => {
    if (intakeGreeted.current) return
    intakeGreeted.current = true
    setOpen(true)
    appendCard({ kind: 'notice', title: '专辑上传 · 文件解析', desc: PUBLISH_INTAKE_GREETING })
  }, [appendCard, setOpen])

  // 从 Agent 对话「去专辑管理页面」继承解析结果：就地给出字段卡与【应用】按钮
  const consumedIntake = useRef(null)
  useEffect(() => {
    if (!publishIntake || consumedIntake.current === publishIntake.id) return
    consumedIntake.current = publishIntake.id
    setOpen(true)
    appendCard(intakeCard(publishIntake, { inherited: true }))
    clearPublishIntake()
  }, [publishIntake, appendCard, clearPublishIntake, setOpen])

  /**
   * 助手发起点：用自然语言提问，让助手基于业务知识 + 当前上下文给出具体答案。
   * 助手会从内置的业务知识里取出真实规则（尺寸、字符上限、付费规则等），结合用户上下文回答。
   */
  const askForCoverChecklist = () => {
    setOpen(true)
    send('我准备上传封面，平台有哪几种封面图、各自的尺寸和文件要求是什么？')
  }

  const askForMaterialReview = () => {
    setOpen(true)
    send('帮我对照一下，当前资质信息里我还缺什么没填？需要补充哪些材料？')
  }

  // 保存草稿：把当前真实状态序列化到 localStorage
  const handleSaveDraft = () => {
    if (typeof window !== 'undefined') {
      const meta = {
        savedAt: formatTime(new Date()),
        currentStep,
        stepLabel: steps.find((s) => s.id === currentStep)?.label || `第 ${currentStep} 步`,
      }
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ meta, albumForm, qualificationForm }))
      } catch (e) {
        // ignore quota
      }
    }
    setResumeVisible(true)
  }

  // 发布短视频：独立页面，不走专辑多步流程
  if (publishType === 'short-video') {
    // 上传完成后进入编辑页
    if (svUploaded) {
      return (
        <div className="upload-page short-video-page">
          {toast && (
            <div className={`up-toast show`}>
              <span className="up-toast-icon">!</span>
              <div className="up-toast-body">
                <div className="up-toast-title">{toast.title}</div>
                <div className="up-toast-msg">{toast.msg}</div>
              </div>
            </div>
          )}
          <div className="short-video-title">发布作品</div>

          <div className="sv-tabs">
            <div className="sv-tab active">短视频</div>
            <div className="sv-tab">专辑</div>
          </div>

          <div className="sv-edit-layout">
            {/* 左侧表单 */}
            <div className="sv-edit-main">
              <div className="sv-edit-header">
                <div className="sv-edit-title">上传视频</div>
                <div className="sv-edit-sub">开篇黄金5s-30s，有吸引力很重要</div>
              </div>

              {/* 视频1 */}
              <div className="sv-video-item">
                <div className="sv-video-header">
                  <span className="sv-video-label">视频1</span>
                  <span className="sv-video-delete" onClick={() => setSvUploaded(false)}>删除</span>
                </div>

                {/* 封面设置 */}
                <div className="sv-form-row">
                  <label className="sv-form-label">
                    封面设置<span className="required">*</span>
                  </label>
                  <div className="sv-cover-row">
                    <div className="sv-cover-preview">
                      <div className="sv-cover-img">
                        <span className="sv-cover-actions">替换 编辑</span>
                      </div>
                      <div className="sv-cover-tip">美观度高的头图更容易获得流量哦～ <a href="#" className="sv-tip-link">制作封面小技巧</a></div>
                    </div>
                    <div className="sv-cover-upload">
                      <div className="sv-cover-plus">+</div>
                      <div className="sv-cover-upload-text">上传竖版封面（选填）</div>
                    </div>
                  </div>
                </div>

                {/* 标题 */}
                <div className="sv-form-row">
                  <label className="sv-form-label">
                    标题<span className="required">*</span>
                  </label>
                  <div className="sv-input-wrap">
                    <input
                      type="text"
                      className="sv-input"
                      value={svTitle}
                      onChange={(e) => setSvTitle(e.target.value.slice(0, 80))}
                    />
                    <span className="sv-char-count">{svTitle.length}/80</span>
                  </div>
                </div>

                {/* 关联专辑 */}
                <div className="sv-form-row">
                  <label className="sv-form-label">关联专辑</label>
                  <div className="sv-select sv-associate-select" onClick={() => setSvShowAssociate(true)}>
                    <span className={svAlbum ? 'sv-associate-value' : ''}>{svAlbum || '选择专辑'}</span>
                    <span className="sv-associate-action">{svAlbum ? '更换' : '去关联'}</span>
                  </div>
                </div>

                {/* 关联话题 */}
                <div className="sv-form-row">
                  <label className="sv-form-label">关联话题</label>
                  <div className="sv-topics">
                    <span className="sv-topic">#盛夏体育季</span>
                    <span className="sv-topic">#户外挑战团 <i>奖</i></span>
                    <span className="sv-topic">#秋日竞技场 <i>奖</i></span>
                    <span className="sv-topic">#暑假特刊2.0·短节目 <i>奖</i></span>
                    <span className="sv-topic">#暑期游戏故事创作营</span>
                    <a href="#" className="sv-more-topic">更多话题</a>
                  </div>
                  <div className="sv-topics">
                    <span className="sv-topic">#镖人2江湖征集令</span>
                    <span className="sv-topic">#笑点生长季2</span>
                    <span className="sv-topic">#斩神2创作激励计划 <i>奖</i></span>
                  </div>
                </div>

                {/* 分发平台 */}
                <div className="sv-form-row">
                  <label className="sv-form-label">
                    分发平台<span className="required">*</span>
                  </label>
                  <div className="sv-dist-group">
                    <div
                      className={`sv-dist-card ${svDistPlatform === 'hl' ? 'active' : ''}`}
                      onClick={() => setSvDistPlatform('hl')}
                    >
                      <div className="sv-dist-title">仅火龙漫剧</div>
                      <div className="sv-dist-desc">仅授权火龙漫剧发布</div>
                    </div>
                    <div
                      className={`sv-dist-card ${svDistPlatform === 'both' ? 'active' : ''}`}
                      onClick={() => setSvDistPlatform('both')}
                    >
                      <div className="sv-dist-title">火龙漫剧+腾讯视频</div>
                      <div className="sv-dist-desc">授权腾讯旗下平台发布</div>
                    </div>
                    <div
                      className={`sv-dist-card ${svDistPlatform === 'tencent' ? 'active' : ''}`}
                      onClick={() => setSvDistPlatform('tencent')}
                    >
                      <div className="sv-dist-title">仅腾讯视频</div>
                      <div className="sv-dist-desc">仅授权腾讯视频发布</div>
                    </div>
                  </div>
                </div>

                {/* 定时发布 */}
                <div className="sv-form-row">
                  <label className="sv-form-label">定时发布</label>
                  <label className="sv-toggle">
                    <input type="checkbox" />
                    <span className="sv-toggle-slider"></span>
                  </label>
                </div>

                {/* 创作声明 */}
                <div className="sv-form-row">
                  <label className="sv-form-label">创作声明</label>
                  <div className="sv-declares">
                    <label className="sv-declare"><input type="checkbox" /> 剧情演绎，仅供娱乐</label>
                    <label className="sv-declare"><input type="checkbox" /> 取材网络，谨慎甄别</label>
                    <label className="sv-declare"><input type="checkbox" /> 个人观点，仅供参考</label>
                    <label className="sv-declare"><input type="checkbox" /> 未成年人请勿学习模仿</label>
                    <label className="sv-declare"><input type="checkbox" /> 内容由AI生成</label>
                  </div>
                </div>

                {/* 底部按钮 */}
                <div className="sv-edit-footer">
                  <button className="sv-btn sv-btn-draft">保存草稿</button>
                  <button className="sv-btn sv-btn-publish">发布</button>
                </div>
              </div>
            </div>

            {/* 右侧预览 */}
            <div className="sv-preview">
              <div className="sv-preview-tabs">
                <span className="sv-preview-tab active">个人页</span>
                <span className="sv-preview-tab">推荐页</span>
              </div>
              <div className="sv-phone">
                <div className="sv-phone-screen">
                  <div className="sv-phone-cover"></div>
                  <div className="sv-phone-info">
                    <div className="sv-phone-title">{svTitle}</div>
                  </div>
                  <div className="sv-phone-side">
                    <div className="sv-phone-action">♡<span>3927</span></div>
                    <div className="sv-phone-action">💬<span>291</span></div>
                    <div className="sv-phone-action">↗<span>分享</span></div>
                  </div>
                </div>
                <div className="sv-phone-size">6MB　上传成功</div>
              </div>

              {/* 诊断助手 */}
              <div className="sv-diagnose">
                <div className="sv-diagnose-title">诊断助手</div>
                <div className="sv-diagnose-desc">发布前可以诊断一下作品中可能存在的质量问题，帮助您提升作品质量哦~</div>
                <button className="sv-diagnose-btn">一键诊断</button>
                <button className="sv-diagnose-btn" onClick={() => runPreAuditLocal('video', {
                  context: { videoSpec: { title: svTitle, videoFile: svUploaded } },
                })}>AI预审</button>
              </div>
            </div>
          </div>

          {/* 关联专辑弹窗 */}
          {svShowAssociate && (
            <AssociateAlbumModal
              video={{ title: svTitle }}
              onClose={() => setSvShowAssociate(false)}
              onCreateNew={() => {
                setSvShowAssociate(false)
                if (onCreateAlbum) onCreateAlbum()
              }}
              onAssociated={(albumTitle) => {
                setSvAlbum(`《${albumTitle}》`)
                setSvShowAssociate(false)
                showToast('关联成功', `视频已关联到《${albumTitle}》。`)
              }}
            />
          )}
        </div>
      )
    }

    return (
      <div className="upload-page short-video-page">
        {/* 校验失败 Toast */}
        {toast && (
          <div className={`up-toast show`}>
            <span className="up-toast-icon">!</span>
            <div className="up-toast-body">
              <div className="up-toast-title">{toast.title}</div>
              <div className="up-toast-msg">{toast.msg}</div>
            </div>
          </div>
        )}
        {/* 页面标题 */}
        <div className="short-video-title">发布作品</div>

        {/* 内容类型 tabs */}
        <div className="sv-tabs">
          <div className="sv-tab active">短视频</div>
          <div className="sv-tab">专辑</div>
        </div>

        {/* 上传区域 */}
        <div className="sv-upload-area">
          <div className="sv-upload-header">
            <div className="sv-upload-title">上传视频</div>
            <div className="sv-upload-sub">
              <span>开篇黄金5s-30s，有吸引力很重要</span>
              <span>每日最多可上传9999个视频，今日还能上传9999个</span>
            </div>
          </div>

          <div className="sv-drop-zone">
            <div className="sv-cloud-icon">
              <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
                <defs>
                  <linearGradient id="cloudGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E0F9F9"/>
                    <stop offset="100%" stopColor="#B5F0F0"/>
                  </linearGradient>
                </defs>
                <path d="M48 16C58.5 16 67 24.5 67 35C74.5 35.5 80 41.5 80 49C80 57.2 73.2 64 65 64H31C22.7 64 16 57.3 16 49C16 41.5 21.5 35.5 28.5 35C29.5 24.5 38 16 48 16Z" fill="url(#cloudGrad)"/>
                <path d="M48 38V58M48 38L40 46M48 38L56 46" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="sv-drop-title">拖拽视频到此也可上传</div>
            <div className="sv-drop-desc">请选择清晰度480p以上，时长5秒至90分钟的视频</div>
            <button className="sv-upload-btn" onClick={() => setSvUploaded(true)}>上传视频</button>
            <div className="sv-audit-badge">
              <span className="sv-audit-tag">畅通</span>
              预计30分钟内审核完成
            </div>
          </div>

          {/* 底部说明链接 */}
          <div className="sv-rules">
            <span className="sv-rule-item">禁止发布的视频内容</span>
            <span className="sv-rule-item">视频大小</span>
            <span className="sv-rule-item">视频规格</span>
            <span className="sv-rule-item">视频时长</span>
            <span className="sv-rule-item">高清视频</span>
          </div>

          <div className="sv-agreement">
            <label className="sv-checkbox">
              <input type="checkbox" />
              <span className="sv-checkbox-mark"></span>
            </label>
            <span className="sv-agreement-text">
              我已阅读并同意遵守<a href="#" className="sv-agreement-link">《腾讯视频上传服务规则》</a>
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="upload-page">
      {/* 校验失败 Toast */}
      {toast && (
        <div className={`up-toast show`}>
          <span className="up-toast-icon">!</span>
          <div className="up-toast-body">
            <div className="up-toast-title">{toast.title}</div>
            <div className="up-toast-msg">{toast.msg}</div>
          </div>
        </div>
      )}
      {/* 升级提交成功反馈 */}
      {upgradeSuccess && (
        <div className="up-success-modal" onClick={(event) => {
          if (event.target === event.currentTarget) setUpgradeSuccess(null)
        }}>
          <div className="up-success-card">
            <div className="up-success-icon">
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                <circle cx="13" cy="13" r="12" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7.5 13.2L11.2 16.8L18.5 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="up-success-title">升级材料已提交</div>
            <div className="up-success-desc">
              《{upgradeSuccess.title}》已升级为 {upgradeSuccess.episodes} 集专辑，补充材料正在审核中，审核期间可继续上传视频。
            </div>
            <div className="up-success-actions">
              <button type="button" className="up-success-btn" onClick={() => setUpgradeSuccess(null)}>
                关闭
              </button>
              <button
                type="button"
                className="up-success-btn primary"
                onClick={() => {
                  const target = upgradeSuccess
                  setUpgradeSuccess(null)
                  if (onUpgradeSubmit) onUpgradeSubmit(target)
                  else if (onBack) onBack()
                }}
              >
                查看升级后的专辑
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 面包屑导航 */}
      <div className="upload-breadcrumb">
        <span
          className="breadcrumb-back"
          role={onBack ? 'button' : undefined}
          tabIndex={onBack ? 0 : undefined}
          onClick={() => onBack && onBack()}
          onKeyDown={(event) => {
            if (onBack && (event.key === 'Enter' || event.key === ' ')) onBack()
          }}
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{marginRight: 4, verticalAlign: '-1px'}}>
            <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          返回
        </span>
        <span className="breadcrumb-sep">/</span>
        <span className="breadcrumb-current">
          {upgradeAlbum ? '升级为多集专辑' : editAlbum ? '修改专辑资料' : '发布专辑'}
        </span>
      </div>

      {/* 发布类型页签：短剧集 / 自媒体专辑 / 短剧 */}
      {!upgradeAlbum && (
        <div className="publish-type-tabs">
          <span className="publish-type-tab active">短剧集</span>
          <button
            type="button"
            className="publish-type-tab"
            onClick={() => onPublishSelfMedia && onPublishSelfMedia()}
          >
            自媒体专辑
          </button>
          <span className="publish-type-tab">短剧</span>
        </div>
      )}

      {upgradeAlbum && (
        <div className="agent-resume-banner shell-warning-banner">
          <strong>需补充完专辑资料后方可上传视频</strong>
        </div>
      )}

      {resumeVisible && savedDraftMeta && (
        <div className="agent-resume-banner">
          <strong>续填提醒</strong>
          <span>
            上次保存于 {savedDraftMeta.savedAt}，停留在「{savedDraftMeta.stepLabel}」。
          </span>
          <button
            className="resume-banner-action"
            onClick={() => {
              try { window.localStorage.removeItem(DRAFT_KEY) } catch (e) {}
              setResumeVisible(false)
            }}
          >
            忽略
          </button>
        </div>
      )}

      <div className="upload-agent-layout">
        {/* 整体白色卡片 */}
        <div className="upload-card upload-card-main">
          {/* 步骤条 */}
          <div className="steps-bar">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div 
                  className={`step-item ${currentStep === step.id ? 'active' : ''} ${isStepCompleted(step.id) ? 'done' : ''}`}
                  onClick={() => {
                    if (step.id === currentStep) return
                    // 演示模式：不校验必填项，可直接从专辑信息跳到上传视频等任意后续步骤
                    if (!DEMO_ALLOW_INCOMPLETE_NEXT) {
                      // 跳到后续步骤前需校验其之前的所有步骤已填写完整
                      if (step.id === 2 && !validateStepOne()) return
                      if (step.id === 3 && !(validateStepOne() && validateStepTwo())) return
                      if (step.id === 4 && !validateFirstThreeSteps()) return
                    }
                    if (step.id === 4) {
                      setCompletedSteps(prev => Array.from(new Set([...prev, 1, 2, 3])).sort((a, b) => a - b))
                    } else if (step.id < currentStep) {
                      // 回退到之前的步骤，清除该步骤之后的所有完成状态
                      setCompletedSteps(prev => prev.filter(id => id < step.id))
                    } else {
                      setCompletedSteps(prev => Array.from(new Set([...prev, currentStep])).sort((a, b) => a - b))
                    }
                    setCurrentStep(step.id)
                  }}
                  style={{ cursor: (DEMO_ALLOW_INCOMPLETE_NEXT || step.id <= 3 || isStepCompleted(step.id) || step.id <= Math.max(...completedSteps, 0) + 1) ? 'pointer' : 'default' }}
                >
                  <div className="step-number">
                    {isStepCompleted(step.id) && currentStep !== step.id ? (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M3 7L6 10L11 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    ) : step.id}
                  </div>
                  <span className="step-label">{step.label}</span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`step-line ${isStepCompleted(step.id) ? 'done' : ''}`}></div>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* 表单内容区域 */}
          <div className="upload-form-area">
            {currentStep === 1 && (
              <StepOneContent
                form={albumForm}
                updateField={updateAlbumField}
                onCoverAudit={askForCoverChecklist}
                highlightEpisodes={Boolean(upgradeAlbum) && albumForm.episodesCount === '1'}
              />
            )}
            {currentStep === 2 && (
              <StepTwoContent
                form={qualificationForm}
                updateField={updateQualificationField}
                onMaterialAudit={askForMaterialReview}
              />
            )}
            {currentStep === 3 && (
              <StepThreeContent
                form={publishForm}
                updateField={updatePublishField}
                episodesCount={albumForm.episodesCount}
              />
            )}
            {currentStep === 4 && <StepFourContent onContext={reportVideoContext} />}
          </div>
        </div>
      </div>

      {/* 底部操作栏 */}
      <div className="upload-footer">
        {currentStep > 1 && (
          <button className="footer-btn btn-prev" onClick={handlePrev}>上一步</button>
        )}
        <button className="footer-btn btn-cancel" onClick={() => onBack && onBack()}>取消</button>
        <button className="footer-btn btn-draft" onClick={handleSaveDraft}>保存草稿</button>
        {currentStep === 4 && (
          <button className="footer-btn btn-precheck" onClick={() => runPreAuditLocal('video')}>AI预审</button>
        )}
        <button 
          className="footer-btn btn-submit"
          onClick={handleNext}
        >
          {currentStep < 4 ? '下一步' : (upgradeAlbum ? '提交升级' : '提交')}
        </button>
      </div>
    </div>
  )
}

/* 第一步内容 - 填写专辑信息 */
function StepOneContent({ form, updateField, onCoverAudit, highlightEpisodes = false }) {
  const handleAddRole = () => {
    const newId = form.roles.length > 0 ? Math.max(...form.roles.map(r => r.id)) + 1 : 1
    updateField('roles', [...form.roles, { id: newId, name: '', photo: null }])
  }
  
  const handleClearRole = (id) => {
    updateField('roles', form.roles.map(r => r.id === id ? { ...r, name: '', photo: null } : r))
  }

  const handleUpdateRole = (id, name) => {
    updateField('roles', form.roles.map(r => r.id === id ? { ...r, name } : r))
  }

  const handleUpdateRolePhoto = (id, photo) => {
    updateField('roles', form.roles.map(r => r.id === id ? { ...r, photo } : r))
  }

  return (
    <div className="form-section">
      {/* 基础信息 */}
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">基础信息</span>
          <AskAssistant
            as="a"
            className="section-tip-link"
            prompt="我要创建一部新作品，专辑标题、副标题、内容简介有什么写法建议？怎么提高过审率和点击率？"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{marginRight: 4, verticalAlign: '-2px'}}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
            </svg>
            创建优质专辑的一些建议
          </AskAssistant>
        </div>

        {/* 专辑标题 */}
        <div className="form-item">
          <label className="form-label">
            专辑标题<span className="required">*</span>
          </label>
          <div className="form-input-wrapper">
            <input 
              type="text" 
              className="form-input" 
              placeholder="请输入专辑标题"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value.slice(0, 15))}
            />
            <span className="form-char-count">{form.title.length}/15</span>
          </div>
        </div>

        {/* 副标题 */}
        <div className="form-item">
          <label className="form-label">
            副标题<span className="required">*</span>
          </label>
          <div className="form-input-wrapper">
            <input 
              type="text" 
              className="form-input" 
              placeholder="请输入副标题"
              value={form.subTitle}
              onChange={(e) => updateField('subTitle', e.target.value.slice(0, 15))}
            />
            <span className="form-char-count">{form.subTitle.length}/15</span>
          </div>
        </div>

        {/* 内容简介 */}
        <div className="form-item">
          <label className="form-label">
            内容简介<span className="required">*</span>
          </label>
          <div className="form-input-wrapper">
            <textarea 
              className="form-textarea" 
              placeholder="请输入内容简介"
              value={form.intro}
              onChange={(e) => updateField('intro', e.target.value.slice(0, 120))}
              rows={3}
            ></textarea>
            <span className="form-char-count textarea-count">{form.intro.length}/120</span>
          </div>
        </div>

        {/* 封面图 */}
        <div className="form-item form-item-top">
          <label className="form-label form-label-top">
            封面图<span className="required">*</span>
          </label>
          <div className="form-content-full">
            {/* 第一行：横版(大) + 竖版(小) */}
            <div className="cover-row-1">
              <SingleImageUpload
                className="cover-landscape-box"
                value={form.coverLandscape}
                onChange={(file) => updateField('coverLandscape', file)}
                title="上传横版图片"
                sizeText="尺寸：1920*1080px"
                accept="image/png,image/jpeg,image/jpg"
              />
              <SingleImageUpload
                className="cover-portrait-box"
                value={form.coverPortrait}
                onChange={(file) => updateField('coverPortrait', file)}
                title="上传竖版图片"
                sizeText="尺寸：770*1080px"
                accept="image/png,image/jpeg,image/jpg"
              >
                <div className="compound-tag theme-cyan">
                  <div className="tag-part-solid">请带</div>
                  <div className="tag-part-light">
                    标题 
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor">
                      <circle cx="7" cy="7" r="5.5" strokeWidth="1.2"/>
                      <path d="M7 4.5C7 4.5 5.5 4.5 5.5 6C5.5 7 7 7.5 7 7.5V8.5" strokeWidth="1.2" strokeLinecap="round"/>
                      <circle cx="7" cy="10.5" r="0.8" fill="currentColor" stroke="none"/>
                    </svg>
                  </div>
                </div>
              </SingleImageUpload>
            </div>
            {/* 第二行：榜单封面图(全宽) */}
            <div className="cover-row-2">
              <SingleImageUpload
                className="cover-banner-box"
                value={form.coverBanner}
                onChange={(file) => updateField('coverBanner', file)}
                title="上传榜单封面图"
                sizeText="尺寸：2450*800px"
                accept="image/png,image/jpeg,image/jpg"
              >
                <div className="compound-tag theme-orange">
                  <div className="tag-part-solid">勿带</div>
                  <div className="tag-part-light">
                    标题
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor">
                      <circle cx="7" cy="7" r="5.5" strokeWidth="1.2"/>
                      <path d="M7 4.5C7 4.5 5.5 4.5 5.5 6C5.5 7 7 7.5 7 7.5V8.5" strokeWidth="1.2" strokeLinecap="round"/>
                      <circle cx="7" cy="10.5" r="0.8" fill="currentColor" stroke="none"/>
                    </svg>
                  </div>
                </div>
              </SingleImageUpload>
            </div>
            {/* 提示文字 */}
            <div className="cover-tips">
              <p>文件支持JPG/JPEG/PNG，文件小于10M</p>
              <p>竖版封面图请加标题信息，榜单封面图不添加标题信息</p>
              <p>更多内容<AskAssistant as="a" className="tip-link" prompt="封面设计上有什么规范和注意事项？怎么做出更容易过审、更吸引点击的封面？">点击查看设计规范</AskAssistant></p>
            </div>
          </div>
        </div>

        {/* 多图文封面图 */}
        <div className="form-item form-item-top">
          <label className="form-label form-label-multi">
            <span className="label-with-tag">
              多图文封面图<span className="label-tag-recommend">推荐</span>
            </span>
            <span className="label-sub-text">有机会获得更多曝光</span>
          </label>
          <div className="form-content-full">
            {/* 静态封面图 */}
            <div className="multi-upload-item">
              <MultiImageUpload
                values={form.multiStaticCovers}
                onChange={(files) => updateField('multiStaticCovers', files)}
                title="上传静态封面图"
                sizeText="尺寸：770*1080px"
                warning="不得与原封面图重复"
                accept="image/png,image/jpeg,image/jpg"
                max={3}
              />
              <p className="multi-upload-desc">静态封面图（1-3张图），支持JPG/JPEG/PNG，文件小于10M。<AskAssistant as="a" className="tip-link" prompt="什么是静态封面图？我什么时候需要上传它？和主封面有什么区别？">什么是静态封面图？</AskAssistant></p>
            </div>

            {/* 静态文字图 */}
            <div className="multi-upload-item">
              <MultiImageUpload
                values={form.multiStaticTextImages}
                onChange={(files) => updateField('multiStaticTextImages', files)}
                title="上传静态文字图"
                sizeText="尺寸：770*1080px"
                warning="文字不得与标题重复"
                accept="image/png,image/jpeg,image/jpg"
                max={3}
              />
              <p className="multi-upload-desc">静态文字图（1-3张图），支持JPG/JPEG/PNG，文件小于10M。<AskAssistant as="a" className="tip-link" prompt="什么是静态文字图？和静态封面图有什么区别？文字内容应该怎么写？">什么是静态文字图？</AskAssistant></p>
            </div>

            {/* 动态封面图 */}
            <div className="multi-upload-item">
              <SingleImageUpload
                className="multi-box"
                value={form.dynamicCover}
                onChange={(file) => updateField('dynamicCover', file)}
                title="上传动态封面图"
                sizeText="尺寸：353*496px"
                accept="image/gif"
              />
              <p className="multi-upload-desc">动态封面图（1张），支持GIF，文件小于5M，3-6秒。<AskAssistant as="a" className="tip-link" prompt="什么是动态封面图？规格和时长有什么要求？做动态封面有什么内容建议？">什么是动态封面图？</AskAssistant></p>
              <p className="multi-upload-desc">上传后有机会获得更多曝光。<AskAssistant as="a" className="tip-link" prompt="动态封面图有什么参考示例和创作建议？我做什么样的动态画面比较合适？">查看图片示例</AskAssistant></p>
            </div>

            {/* 推荐素材图 */}
            <div className="multi-upload-item multi-upload-item-recommend">
              <MultiImageUpload
                values={form.recommendCovers}
                onChange={(files) => updateField('recommendCovers', files)}
                title="上传推荐素材图"
                sizeText="尺寸：1920*1176px"
                warning="不得带文字"
                accept="image/png,image/jpeg,image/jpg"
                max={3}
              />
              <p className="multi-upload-desc">
                推荐素材图（1-3张图），支持JPG/JPEG/PNG，文件小于10M。
                <AskAssistant as="a" className="tip-link" prompt="推荐素材图的设计规范是什么？尺寸、格式和内容上有哪些要求？">查看素材规范</AskAssistant>
              </p>
            </div>
          </div>
        </div>

        {/* 题材类型 */}
        <div className="form-item">
          <label className="form-label">
            题材类型<span className="required">*</span>
          </label>
          <div className="form-input-wrapper">
            <select className="form-select" value={form.subjectType} onChange={e => updateField('subjectType', e.target.value)}>
              <option value="">请选择</option>
              <option value="urban">都市</option>
              <option value="fantasy">奇幻</option>
              <option value="ancient">古装</option>
              <option value="romance">言情</option>
              <option value="suspense">悬疑</option>
              <option value="comedy">喜剧</option>
              <option value="action">动作</option>
            </select>
          </div>
        </div>

        {/* 是否为AI真人短剧 */}
        <div className="form-item">
          <label className="form-label">
            是否为AI真人短剧<span className="required">*</span>
          </label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input type="radio" name="isAI" value="yes" checked={form.isAI === 'yes'} onChange={(e) => updateField('isAI', e.target.value)} />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="isAI" value="no" checked={form.isAI === 'no'} onChange={(e) => updateField('isAI', e.target.value)} />
              <span>否</span>
            </label>
          </div>
        </div>
      </div>

      {/* 内容信息 */}
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">内容信息</span>
        </div>

        {/* 专辑集数 */}
        <div className="form-item" id="episodes-count-field">
          <label className="form-label">
            专辑集数<span className="required">*</span>
          </label>
          <div className="form-input-wrapper suffix-input-wrapper">
            <input type="text" className="form-input" value={form.episodesCount} onChange={(e) => updateField('episodesCount', e.target.value)} />
            <span className="input-suffix">集</span>
          </div>
          {highlightEpisodes && (
            <div className="episodes-count-warning">请先修改总集数，再继续补充材料</div>
          )}
        </div>

        {/* 是否完结 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            是否完结<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <div className="form-radio-group">
              <label className="form-radio-item">
                <input type="radio" name="isCompleted" value="yes" checked={form.isCompleted === 'yes'} onChange={(e) => updateField('isCompleted', e.target.value)} />
                <span>是</span>
              </label>
              <label className="form-radio-item">
                <input type="radio" name="isCompleted" value="no" checked={form.isCompleted === 'no'} onChange={(e) => updateField('isCompleted', e.target.value)} />
                <span>否</span>
              </label>
            </div>
            <div className="form-hint-text form-hint-orange mt-8">
              <span className="hint-icon">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                </svg>
              </span>
              完结文案说明占位完结文案说明占位完结文案说明占位
            </div>
          </div>
        </div>

        {form.episodesCount !== '1' && (
        <>
        {/* 是否排播 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            是否排播<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <div className="form-radio-group mb-12">
              <label className="form-radio-item">
                <input type="radio" name="isScheduled" value="yes" checked={form.isScheduled === 'yes'} onChange={(e) => updateField('isScheduled', e.target.value)} />
                <span>是</span>
              </label>
              <label className="form-radio-item">
                <input type="radio" name="isScheduled" value="no" checked={form.isScheduled === 'no'} onChange={(e) => updateField('isScheduled', e.target.value)} />
                <span>否</span>
              </label>
            </div>
            
            {/* 排播设置框 */}
            {form.isScheduled === 'yes' && (
              <div className="schedule-box">
                <div className="schedule-row">
                  <span className="schedule-label">每周几<span className="required">*</span></span>
                  <div className="schedule-day-picker" role="group" aria-label="每周几更新">
                    {[
                      { value: '1', label: '周一' },
                      { value: '2', label: '周二' },
                      { value: '3', label: '周三' },
                      { value: '4', label: '周四' },
                      { value: '5', label: '周五' },
                      { value: '6', label: '周六' },
                      { value: '7', label: '周日' },
                    ].map((day) => {
                      const selected = Array.isArray(form.scheduleDay) && form.scheduleDay.includes(day.value)
                      return (
                        <button
                          key={day.value}
                          type="button"
                          className={`schedule-day-chip ${selected ? 'is-selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() => {
                            const current = Array.isArray(form.scheduleDay) ? form.scheduleDay : []
                            const next = selected
                              ? current.filter((d) => d !== day.value)
                              : [...current, day.value].sort()
                            updateField('scheduleDay', next)
                          }}
                        >
                          {day.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="schedule-row">
                  <span className="schedule-label">更新时间<span className="required">*</span></span>
                  <div className="schedule-input-wrapper icon-clock">
                    <input
                      type="time"
                      className="form-input schedule-time-input"
                      value={form.scheduleTime}
                      onChange={(e) => updateField('scheduleTime', e.target.value)}
                      step="60"
                    />
                  </div>
                </div>
                <div className="schedule-row">
                  <span className="schedule-label">每次更新<span className="required">*</span></span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div className="schedule-input-wrapper suffix-input-wrapper">
                      <input type="text" className="form-input schedule-input" value={form.scheduleEps} onChange={(e) => updateField('scheduleEps', e.target.value)} />
                    </div>
                    <span style={{ fontSize: '13px', color: '#333' }}>集</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        </>
        )}

        {form.episodesCount !== '1' && (
          <>
            {/* 单集时长 */}
            <div className="form-item">
              <label className="form-label">
                单集时长<span className="required">*</span>
              </label>
              <div className="form-input-wrapper suffix-input-wrapper">
                <input type="text" className="form-input" value={form.episodeDuration} onChange={(e) => updateField('episodeDuration', e.target.value)} />
                <span className="input-suffix">分钟</span>
              </div>
            </div>

            {/* AI创作声明 */}
            <div className="form-item form-item-top">
              <label className="form-label">
                AI创作声明
              </label>
              <div className="form-content-full">
                <label className="form-checkbox-label">
                  <input type="checkbox" className="form-checkbox" checked={form.aiConfirmed} onChange={(e) => updateField('aiConfirmed', e.target.checked)} />
                  <span>我确认本作品为全AI创作内容</span>
                </label>
                <div className="mt-12 mb-12">
                  <FileUploadControl
                    value={form.aiDeclarationFile}
                    onChange={(file) => updateField('aiDeclarationFile', file)}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                  />
                </div>
                <div className="form-hint-text form-hint-orange">
                  <span className="hint-icon">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                      <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                      <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                    </svg>
                  </span>
                  请在<a href="#" className="tip-link">下载模板</a>后填写并上传声明文件
                </div>
              </div>
            </div>

            {/* 未成年人声明 */}
            <div className="form-item form-item-top">
              <label className="form-label form-label-top" style={{ width: '220px', minWidth: '220px' }}>
                可能影响未成年人人身心健康创作声明
              </label>
              <div className="form-content-full">
                <label className="form-checkbox-label" style={{ marginTop: '8px' }}>
                  <input type="checkbox" className="form-checkbox" checked={form.minorConfirmed} onChange={(e) => updateField('minorConfirmed', e.target.checked)} />
                  <span>未成年人请勿模仿学习</span>
                </label>
              </div>
            </div>
          </>
        )}
      </div>

      {form.episodesCount !== '1' && (
      <>
      {/* 角色信息 */}
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">角色信息</span>
        </div>

        <div className="form-item form-item-top">
          <label className="form-label">
            角色<span className="required">*</span>
          </label>
          <div className="form-content-full">
            {form.roles.map((role, index) => (
              <div className="role-box" key={role.id} style={{ marginBottom: 16 }}>
                <div className="role-box-header">
                  <span className="role-box-title">主要角色 {index + 1}</span>
                  <span className="role-box-clear" onClick={() => handleClearRole(role.id)} style={{ cursor: 'pointer' }}>一键清空</span>
                </div>
                
                <div className="role-form-item">
                  <label className="role-label">角色名<span className="required">*</span></label>
                  <div className="role-input-wrapper">
                    <input type="text" className="form-input" placeholder="请输入" value={role.name} onChange={(e) => handleUpdateRole(role.id, e.target.value)} />
                  </div>
                </div>

                <div className="role-form-item role-item-top">
                  <label className="role-label">角色剧照<span className="required">*</span></label>
                  <div className="role-upload-wrapper">
                    <SingleImageUpload
                      className="role-upload-box"
                      value={role.photo}
                      onChange={(file) => handleUpdateRolePhoto(role.id, file)}
                      title="上传"
                      accept="image/png,image/jpeg,image/jpg"
                    />
                    <div className="role-upload-tips">
                      <p>图片比例大于200*200px，建议尺寸240*240px</p>
                      <p>图片大小小于1M的JPG/JPEG/PNG半身像</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <button className="btn-add-role" onClick={handleAddRole}>
              新建角色 
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{marginLeft: 4}}>
                <path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  )
}

/* 第二步内容 - 资质文件信息 */

/* —— 版权材料说明文案：可复用片段 —— */
// “说明手册”提示行；sub 为 true 时缩进对齐到上一级有序项正文
const CopyrightManual = ({ prompt, sub = false }) => (
  <div className={`cr-hint__note${sub ? ' cr-hint__note--sub' : ''}`}>
    具体标准请查看 <AskAssistant as="a" className="tip-link" prompt={prompt}>说明手册</AskAssistant>
  </div>
)
function StepTwoContent({ form, updateField, onMaterialAudit }) {
  const isNonExclusiveCoop = form.coopNature === 'non-exclusive' || form.coopNature === 'non-exclusive-premiere'

  return (
    <div className="form-section">
      {/* 备案信息 */}
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">备案信息</span>
          <AskAssistant
            as="a"
            className="section-tip-link"
            prompt="资质文件这一步我要准备什么？投资成本、备案号、备案文件、版权材料分别有什么要求？"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{marginRight: 4, verticalAlign: '-2px'}}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
            </svg>
            资质文件准备指南
          </AskAssistant>
        </div>

        {/* 投资成本 */}
        <div className="form-item">
          <label className="form-label">
            投资成本<span className="required">*</span>
          </label>
          <div className="form-input-wrapper suffix-input-wrapper" style={{ width: '100%' }}>
            <input type="text" className="form-input" placeholder="请输入，不得少于1" value={form.cost} onChange={(e) => updateField('cost', e.target.value)} />
            <span className="input-suffix">万元</span>
          </div>
        </div>

        {/* 是否有重点备案 */}
        <div className="form-item">
          <label className="form-label">
            是否有重点备案<span className="required">*</span>
            <AskAssistant
              as="a"
              className="label-help-link"
              prompt="什么是重点备案？我怎么判断我的作品要不要选'是'？"
            >?</AskAssistant>
          </label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input type="radio" name="hasKeyRecord" value="yes" checked={form.hasKeyRecord === 'yes'} onChange={(e) => updateField('hasKeyRecord', e.target.value)} />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="hasKeyRecord" value="no" checked={form.hasKeyRecord === 'no'} onChange={(e) => updateField('hasKeyRecord', e.target.value)} />
              <span>否</span>
            </label>
          </div>
        </div>

        {/* 上线备案号 */}
        <div className="form-item">
          <label className="form-label">
            上线备案号<span className="required">*</span>
          </label>
          <div className="form-input-wrapper">
            <input type="text" className="form-input" placeholder="请填写" value={form.recordNumber} onChange={(e) => updateField('recordNumber', e.target.value)} />
          </div>
        </div>

        {/* 上线备案文件 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            上线备案文件<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <FileUploadControl
              value={form.recordFile}
              onChange={(file) => updateField('recordFile', file)}
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            />
            <div className="form-hint-text form-hint-orange mt-8">
              <span className="hint-icon">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                </svg>
              </span>
              请上传以下二选一内容：发行许可截图、广电系统截图
            </div>
          </div>
        </div>

        {/* 成本配置分析 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            成本配置分析<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <FileUploadControl
              value={form.costFile}
              onChange={(file) => updateField('costFile', file)}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
            />
          </div>
        </div>

        {/* 片头片尾有无署名（仅独家时显示） */}
        {form.coopNature === 'exclusive' && (
          <div className="form-item form-item-top">
            <label className="form-label" style={{ minWidth: '160px' }}>
              片头片尾是否有署名<span className="required">*</span>
            </label>
            <div className="form-content-full">
              <div className="form-radio-group">
                <label className="form-radio-item">
                  <input type="radio" name="openingCredit" value="yes" checked={form.openingCredit === 'yes'} onChange={(e) => { updateField('openingCredit', e.target.value); updateField('openingCreditFile', null); updateField('openingCreditScreenshotFile', null); updateField('openingCreditCompanyStatementFile', null) }} />
                  <span>有</span>
                </label>
                <label className="form-radio-item">
                  <input type="radio" name="openingCredit" value="no" checked={form.openingCredit === 'no'} onChange={(e) => { updateField('openingCredit', e.target.value); updateField('openingCreditFile', null); updateField('openingCreditScreenshotFile', null); updateField('openingCreditCompanyStatementFile', null) }} />
                  <span>无</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* 署名材料（独家 + 已选有/无署名后显示；与片头片尾是否有署名等宽对齐） */}
        {form.coopNature === 'exclusive' && form.openingCredit === 'no' && (
          <div className="form-item form-item-top">
            <label className="form-label" style={{ minWidth: '160px' }}>
              署名材料<span className="required">*</span>
            </label>
            <div className="form-content-full">
              <FileUploadControl
                value={form.openingCreditFile}
                onChange={(file) => updateField('openingCreditFile', file)}
                accept=".pdf"
              />
              <div className="copyright-upload-desc mt-8">
                请下载
                <span className="tip-link">无署名版权人确认函模版</span>
                填写后签名或盖章上传。支持PDF格式，文件小于10MB。
              </div>
            </div>
          </div>
        )}

        {form.coopNature === 'exclusive' && form.openingCredit === 'yes' && (
          <>
            <div className="form-item form-item-top">
              <label className="form-label" style={{ minWidth: '160px' }}>
                署名截图文件<span className="required">*</span>
              </label>
              <div className="form-content-full">
                <FileUploadControl
                  value={form.openingCreditScreenshotFile}
                  onChange={(file) => updateField('openingCreditScreenshotFile', file)}
                  accept=".pdf"
                />
                <div className="copyright-upload-desc mt-8">
                  包括片头、片尾所展示的出品、联合出品、制作、联合制作、摄制、联合摄制、承制、版权/著作权归属xxx所有的声明、©署名；多个截图请制作为一个PDF上传，文件小于10MB。
                  <span className="tip-link">参考示意图</span>
                </div>
              </div>
            </div>
            <div className="form-item form-item-top">
              <label className="form-label" style={{ minWidth: '160px' }}>
                署名公司版权声明文件<span className="required">*</span>
              </label>
              <div className="form-content-full">
                <FileUploadControl
                  value={form.openingCreditCompanyStatementFile}
                  onChange={(file) => updateField('openingCreditCompanyStatementFile', file)}
                  accept=".pdf"
                />
                <div className="copyright-upload-desc mt-8">
                  版权声明文件：署名截图中出现的公司需对应出示版权声明文件。文件小于10MB。请
                  <span className="tip-link">下载模版</span>
                  。
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 版权信息 */}
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">版权信息</span>
        </div>

        {/* 合作性质 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            合作性质<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <div className="coop-card-group">
              <div className={`coop-card tooltip-wrapper ${form.coopNature === 'exclusive' ? 'active' : ''}`} onClick={() => updateField('coopNature', 'exclusive')}>
                <div className="coop-card-title">独家播放</div>
                <div className="coop-card-desc">仅在腾讯旗下平台播放，创作者收益更高</div>
                <div className="tooltip-content tooltip-top">
                  选择“独家播放”合作性质需前往权益中心（链接）开通“独家发布”权益，具备独家发布权益并满足优质内容要求，通过审核后可享受独家播放的更高创作收益分成。
                </div>
              </div>
              <div className={`coop-card ${form.coopNature === 'non-exclusive' ? 'active' : ''}`} onClick={() => updateField('coopNature', 'non-exclusive')}>
                <div className="coop-card-title">非独家播放</div>
                <div className="coop-card-desc">可在全网平台播放</div>
              </div>
              <div className={`coop-card ${form.coopNature === 'non-exclusive-premiere' ? 'active' : ''}`} onClick={() => updateField('coopNature', 'non-exclusive-premiere')}>
                <div className="coop-card-title">非独家首播</div>
                <div className="coop-card-desc">可在全网平台非独家首播</div>
              </div>
            </div>
            <div className="form-hint-text form-hint-orange mt-8">
              <span className="hint-icon">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                </svg>
              </span>
              此选项影响后续审核链路，请谨慎选择。<AskAssistant as="a" className="tip-link" prompt="独家播放和非独家播放的区别是什么？分成比例差多少？我应该怎么选？">了解两种合作性质</AskAssistant>
            </div>
          </div>
        </div>

        {/* 是否自有版权 / 是否原始权利人（独家时切换文案） */}
        <div className="form-item form-item-top">
          <label className="form-label">
            是否原始权利人<span className="required">*</span>
            <AskAssistant
              as="a"
              className="label-help-link"
              prompt="什么是原始权利人？如何判断自己是否属于原始权利人？"
            >?</AskAssistant>
          </label>
          <div className="form-content-full">
            <div className="form-radio-group">
              <label className="form-radio-item">
                <input type="radio" name="ownCopyright" value="yes" checked={form.ownCopyright === 'yes'} onChange={(e) => updateField('ownCopyright', e.target.value)} />
                <span>是</span>
              </label>
              <label className="form-radio-item">
                <input type="radio" name="ownCopyright" value="no" checked={form.ownCopyright === 'no'} onChange={(e) => updateField('ownCopyright', e.target.value)} />
                <span>否</span>
              </label>
            </div>

            {form.ownCopyright && (
              <div className="copyright-upload-box mt-12" style={{ display: 'flex', flexDirection: 'column' }}>
                {/* 必填项1：生成文件 + 工程文件截图 */}
                <div className="form-item form-item-top" style={{ order: -1 }}>
                  <label className="form-label" style={{ width: '140px', minWidth: '140px', color: '#333' }}>
                    生成过程和工程文件截图<span className="required">*</span>
                  </label>
                  <div className="form-content-full">
                    <FileUploadControl
                      value={form.copyrightGenFile}
                      onChange={(file) => updateField('copyrightGenFile', file)}
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.rar"
                    />
                    <div className="cr-hint mt-8">
                      <div className="cr-hint__lead">根据内容制作过程是否有AI参与制作提供对应材料：</div>
                      <div className="cr-hint__row">【AI参与制作必填】4张提示词记录或ai生成剧本截图+4张对应片段剪辑调整工程文件+所使用ai软件的权属协议</div>
                      <div className="cr-hint__row">【无AI参与制作必填】4张素材展示截图/设计图/矢量图/剧本（四类任选一类）+4张对应片段剪辑调整工程文件</div>
                      <CopyrightManual prompt="「生成过程和工程文件截图」的具体上传标准是什么？AI参与制作和无AI参与制作分别要准备哪些材料？" />
                    </div>
                  </div>
                </div>

                {/* 必填项2：不侵权承诺函 */}
                <div className="form-item form-item-top" style={{ order: -2 }}>
                  <label className="form-label" style={{ width: '140px', minWidth: '140px', color: '#333' }}>
                    不侵权承诺函<span className="required">*</span>
                    <AskAssistant
                      as="a"
                      className="label-help-link"
                      prompt="不侵权承诺函应该包含哪些内容？有没有模板可以下载？"
                    >?</AskAssistant>
                  </label>
                  <div className="form-content-full">
                    <FileUploadControl
                      value={form.nonInfringeLetter}
                      onChange={(file) => updateField('nonInfringeLetter', file)}
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    />
                    <div className="copyright-upload-desc mt-8">
                      承诺作品不侵犯任何第三方合法权益，支持PDF/图片格式，文件小于10MB
                    </div>
                  </div>
                </div>

                {/* 独家 + 非原始权利人：是否腾讯版权（放在版权证明文件上方） */}
                {form.coopNature === 'exclusive' && form.ownCopyright === 'no' && (
                  <div className="form-item form-item-top" style={{ order: -4 }}>
                    <label className="form-label" style={{ width: '140px', minWidth: '140px', color: '#333' }}>
                      是否腾讯版权<span className="required">*</span>
                    </label>
                    <div className="form-content-full">
                      <div className="form-radio-group">
                        <label className="form-radio-item">
                          <input type="radio" name="tencentCopyright" value="yes" checked={form.tencentCopyright === 'yes'} onChange={(e) => { updateField('tencentCopyright', e.target.value); updateField('openingCredit', ''); updateField('openingCreditFile', null); updateField('openingCreditScreenshotFile', null); updateField('openingCreditCompanyStatementFile', null) }} />
                          <span>是</span>
                        </label>
                        <label className="form-radio-item">
                          <input type="radio" name="tencentCopyright" value="no" checked={form.tencentCopyright === 'no'} onChange={(e) => updateField('tencentCopyright', e.target.value)} />
                          <span>否</span>
                        </label>
                      </div>
                      <div className="copyright-upload-desc mt-8">
                        请确认该作品的版权是否归属腾讯。
                      </div>
                    </div>
                  </div>
                )}

                {/* 补充材料：非独家+否 或 独家 时必填；非独家+是 时选填 */}
                <div className="form-item form-item-top" style={{ marginBottom: 0, order: -3 }}>
                  <label className="form-label" style={{ width: '140px', minWidth: '140px', color: '#333' }}>
                    {(isNonExclusiveCoop || (form.coopNature === 'exclusive' && form.ownCopyright === 'yes') || (form.coopNature === 'exclusive' && form.ownCopyright === 'no' && (form.tencentCopyright === 'yes' || form.tencentCopyright === 'no'))) ? '版权证明文件' : '补充材料'}{(isNonExclusiveCoop && form.ownCopyright === 'no') || (!isNonExclusiveCoop && (form.ownCopyright === 'no' || form.coopNature === 'exclusive')) ? <span className="required">*</span> : null}
                  </label>
                  <div className="form-content-full">
                    <FileUploadControl
                      value={form.copyrightSupplementFile}
                      onChange={(file) => updateField('copyrightSupplementFile', file)}
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.rar"
                    />
                    <div className="cr-hint mt-8">
                      {isNonExclusiveCoop && form.ownCopyright === 'yes' ? (
                        <>
                          <div className="cr-hint__lead">可上传以下任一类证明材料:</div>
                          <div className="cr-hint__num">1. 作品登记证书：作品类别需为“视听作品”，明确您为著作权人</div>
                          <div className="cr-hint__num">2. 可信时间戳认证证书：扫码必须能扫出对应作品，若扫码内容受限，将无法佐证您有版权</div>
                          <div className="cr-hint__num">3. 协议：清晰明确漫剧作品的权利归属，能够证明漫剧作品著作权 / 信息网络传播权归属于您方的《漫剧制作协议》/《合作协议》/承制方（相对方）盖章的《权利声明》；材料载明的著作权人或权利人，需要与对应漫剧的合同签约主体完全一致；合同中出现的片名，需要和实际合作内容片名完全一致</div>
                          <CopyrightManual prompt="非独家、原始权利人情况下，「版权证明文件」可上传哪几类证明材料？具体标准是什么？" />
                        </>
                      ) : isNonExclusiveCoop && form.ownCopyright === 'no' ? (
                        <>
                          <div className="cr-hint__num">1. 原始权利人需提供以下任意一类证明材料：作品登记证书/可信时间戳认证证书（扫码必须能扫出对应作品）/能够证明漫剧作品著作权和信息网络传播权归属的协议合同或权利声明</div>
                          <div className="cr-hint__num">2. 提供原始权利人至您公司/机构的授权链文件，甲乙双方名称需衔接一致（如版权人为A，则需要提供A→上传者的版权链路）</div>
                          <CopyrightManual prompt="非独家、非原始权利人情况下，「版权证明文件」需要提供哪些证明与授权链文件？具体标准是什么？" />
                        </>
                      ) : form.coopNature === 'exclusive' && form.ownCopyright === 'yes' ? (
                        <>
                          <div className="cr-hint__lead">需上传以下任一类证明材料:</div>
                          <div className="cr-hint__num">1. 作品登记证书：作品类别需为“视听作品”，明确您为著作权人</div>
                          <div className="cr-hint__num">2. 可信时间戳认证证书：扫码必须能扫出对应作品，若扫码内容受限，将无法佐证您有版权</div>
                          <div className="cr-hint__num">3. 协议：清晰明确漫剧作品的权利归属，能够证明漫剧作品著作权 / 信息网络传播权归属于您方的《漫剧制作协议》/《合作协议》/承制方（相对方）盖章的《权利声明》；材料载明的著作权人或权利人，需要与对应漫剧的合同签约主体完全一致；合同中出现的片名，需要和实际合作内容片名完全一致</div>
                          <CopyrightManual prompt="独家、原始权利人情况下，「版权证明文件」可上传哪几类证明材料？具体标准是什么？" />
                        </>
                      ) : form.coopNature === 'exclusive' && form.ownCopyright === 'no' && form.tencentCopyright === 'yes' ? (
                        <>
                          <div className="cr-hint__row">请<span className="tip-link">下载模版</span>后签署上传，模版为《合同附件声明书》</div>
                        </>
                      ) : form.coopNature === 'exclusive' && form.ownCopyright === 'no' && form.tencentCopyright === 'no' ? (
                        <>
                          <div className="cr-hint__num">1. 原始权利人需提供以下任意一类证明材料：作品登记证书/可信时间戳认证证书（扫码必须能扫出对应作品）/能够证明漫剧作品著作权和信息网络传播权归属的协议合同或权利声明</div>
                          <div className="cr-hint__num">2. 提供原始权利人至您公司/机构的授权链文件，甲乙双方名称需衔接一致（如版权人为A，则需要提供A→上传者的版权链路）</div>
                          <CopyrightManual prompt="独家、非原始权利人、非腾讯版权情况下，「版权证明文件」需要提供哪些证明与授权链文件？具体标准是什么？" />
                        </>
                      ) : form.ownCopyright === 'no' ? (
                        <div className="cr-hint__row">非自有版权需上传授权链等佐证版权来源的完整材料。支持 PDF/图片/压缩包格式，文件小于 10MB</div>
                      ) : (
                        <div className="cr-hint__row">如有其他佐证版权归属的材料可在此补充上传。支持 PDF/图片/压缩包格式，文件小于 10MB</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* 第三步内容 - 发布配置（受控：state 由 UploadPage 统一管理） */
function StepThreeContent({ form, updateField, episodesCount }) {
  const {
    coopNature,
    distPlatform,
    isFirstPremiere,
    txVideoPayType,
    allowSinglePurchase,
    freeEpisodes,
    vipDiscount,
    enableTrial,
    authPeriod,
    authRegion,
    broadcastAuth,
  } = form
  const setCoopNature = (v) => updateField('coopNature', v)
  const setDistPlatform = (v) => updateField('distPlatform', v)
  const setIsFirstPremiere = (v) => updateField('isFirstPremiere', v)
  const setTxVideoPayType = (v) => updateField('txVideoPayType', v)
  const setAllowSinglePurchase = (v) => updateField('allowSinglePurchase', v)
  const setFreeEpisodes = (v) => updateField('freeEpisodes', v)
  const setVipDiscount = (v) => updateField('vipDiscount', v)
  const setEnableTrial = (v) => updateField('enableTrial', v)
  const setAuthPeriod = (v) => updateField('authPeriod', v)
  const setAuthRegion = (v) => updateField('authRegion', v)
  const setBroadcastAuth = (v) => updateField('broadcastAuth', v)

  return (
    <div className="form-section">
      {/* 合作模式信息 */}
      <div className="form-block-section">
        <div className="section-header section-header-blue">
          <span className="section-line"></span>
          <span className="form-section-title" style={{ fontSize: '16px' }}>合作模式信息</span>
        </div>

        {/* 合作模式配置 */}
        <div className="sub-section-header">
          <span className="sub-section-dot"></span>
          <span className="sub-section-title">合作模式配置</span>
        </div>

        {/* 合作性质 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            合作性质<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <div className="coop-card-group">
              <div className={`coop-card tooltip-wrapper ${coopNature === 'exclusive' ? 'active' : ''}`} onClick={() => setCoopNature('exclusive')}>
                <div className="coop-card-title">独家播放</div>
                <div className="coop-card-desc">仅在腾讯旗下平台播放，创作者收益更高</div>
                <div className="tooltip-content tooltip-top">
                  选择“独家播放”合作性质需前往权益中心（链接）开通“独家发布”权益，具备独家发布权益并满足优质内容要求，通过审核后可享受独家播放的更高创作收益分成。
                </div>
              </div>
              <div className={`coop-card ${coopNature === 'non-exclusive' ? 'active' : ''}`} onClick={() => setCoopNature('non-exclusive')}>
                <div className="coop-card-title">非独家播放</div>
                <div className="coop-card-desc">可在全网平台播放</div>
              </div>
              <div className={`coop-card ${coopNature === 'non-exclusive-premiere' ? 'active' : ''}`} onClick={() => setCoopNature('non-exclusive-premiere')}>
                <div className="coop-card-title">非独家首播</div>
                <div className="coop-card-desc">可在全网平台非独家首播</div>
              </div>
            </div>
            <div className="form-hint-text form-hint-orange mt-8">
              <span className="hint-icon">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                </svg>
              </span>
              此选项影响后续审核链路，请谨慎选择。<AskAssistant as="a" className="tip-link" prompt="独家播放和非独家播放的区别是什么？分成比例差多少？我应该怎么选？">了解两种合作性质</AskAssistant>
            </div>
          </div>
        </div>

        {/* 分发平台 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            分发平台<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <div className="coop-card-group">
              <div className={`coop-card ${distPlatform === 'hl' ? 'active' : ''}`} onClick={() => setDistPlatform('hl')}>
                <div className="coop-card-title">仅火龙漫剧</div>
                <div className="coop-card-desc">仅授权火龙漫剧发布</div>
              </div>
              <div className={`coop-card tooltip-wrapper ${distPlatform === 'both' ? 'active' : ''}`} onClick={() => setDistPlatform('both')}>
                <div className="coop-card-title">火龙漫剧+腾讯视频</div>
                <div className="coop-card-desc">
                  授权腾讯旗下平台发布
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{marginLeft: 4, verticalAlign: '-1px'}}>
                    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M5.5 5.5C5.5 4.5 6.5 4 7 4C8 4 8.5 4.5 8.5 6.5 7 7 7 7V8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    <circle cx="7" cy="10" r="0.8" fill="currentColor"/>
                  </svg>
                </div>
                <div className="tooltip-content tooltip-bottom tooltip-large">
                  腾讯旗下平台：包含腾讯集团使用的各类网络平台，包括但不限于：腾讯视频（含极速版等衍生版本）、火龙漫剧、WeTV（海外视频平台）、片多多、小企鹅乐园、腾讯体育、腾讯新闻、微视、QQ浏览器、搜狗浏览器、QQ音乐、应用宝、微信（含小程序、视频号）、QQ（含小世界）等
                </div>
              </div>
            </div>
            <div className="form-hint-text mt-8" style={{color: '#999'}}>
              检测到您的自媒体空间账号为<span style={{color: '#10C0D2'}}>xxxx</span>，专辑将自动同步分发。
            </div>
            <div className="form-hint-text form-hint-orange mt-4">
              <span className="hint-icon">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                </svg>
              </span>
              绑定账号不可修改，如有疑问请<AskAssistant as="a" className="tip-link" prompt="我的自媒体绑定账号是不是错的、能改吗？如果要联系人工客服需要哪些资料？">联系客服</AskAssistant>
            </div>
          </div>
        </div>

        {/* 是否首播 */}
        <div className="form-item">
          <label className="form-label">
            是否首播<span className="required">*</span>
          </label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input type="radio" name="isFirstPremiere" value="yes" checked={isFirstPremiere === 'yes'} onChange={(e) => setIsFirstPremiere(e.target.value)} />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="isFirstPremiere" value="no" checked={isFirstPremiere === 'no'} onChange={(e) => setIsFirstPremiere(e.target.value)} />
              <span>否</span>
            </label>
          </div>
        </div>

        {/* 火龙付费类型 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            火龙付费类型<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <div className="coop-card-group">
              <div className="coop-card active" style={{ maxWidth: '280px' }}>
                <div className="coop-card-title">免费</div>
                <div className="coop-card-desc">用户可免费观看，创作者享受流量分成收益</div>
              </div>
            </div>
          </div>
        </div>

        {/* 腾讯视频付费类型 */}
        <div className="form-item form-item-top">
          <label className="form-label">
            腾讯视频付费类型
          </label>
          <div className="form-content-full">
            <div className="coop-card-group">
              <div className={`coop-card ${txVideoPayType === 'pay' ? 'active' : ''}`} onClick={() => setTxVideoPayType('pay')}>
                <div className="coop-card-title">单点付费</div>
                <div className="coop-card-desc">用户需要付费可看</div>
              </div>
              <div className={`coop-card ${txVideoPayType === 'vip' ? 'active' : ''}`} onClick={() => setTxVideoPayType('vip')}>
                <div className="coop-card-title">VIP分账</div>
                <div className="coop-card-desc">仅会员可免费观看</div>
              </div>
              <div className={`coop-card ${txVideoPayType === 'free' ? 'active' : ''}`} onClick={() => setTxVideoPayType('free')}>
                <div className="coop-card-title">免费</div>
                <div className="coop-card-desc">用户可免费观看</div>
              </div>
            </div>
            <div className="form-hint-text form-hint-orange mt-8">
              <span className="hint-icon">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                </svg>
              </span>
              此选项为创作者选择意向付费模式，最终结果以平台选择为准，如果有疑问可<AskAssistant as="a" className="tip-link" prompt="腾讯视频付费类型由谁最终决定？如果我选了一种但平台改成另一种，我需要做什么？">联系平台客服</AskAssistant>。<AskAssistant as="a" className="tip-link" prompt="腾讯视频的单点付费、VIP 分账、免费各自适合什么类型的内容？哪种收益更高、风险更小？">了解三种付费模式</AskAssistant>
            </div>
          </div>
        </div>

        {/* 付费信息 (条件渲染：1 集专辑不展示) */}
        {episodesCount !== '1' && txVideoPayType !== 'free' && (
          <>
            <div className="sub-section-header" style={{ marginTop: '32px' }}>
              <span className="sub-section-dot"></span>
              <span className="sub-section-title">付费信息</span>
            </div>
            
            {/* 前几集免费 */}
            <div className="form-item">
              <label className="form-label">
                前几集免费<span className="required">*</span>
              </label>
              <div className="form-input-wrapper suffix-input-wrapper" style={{ width: '100%' }}>
                <input type="text" className="form-input" placeholder="请填写 (填写的集数不超过总集数)" value={freeEpisodes} onChange={(e) => setFreeEpisodes(e.target.value)} />
                <span className="input-suffix">集</span>
              </div>
            </div>
            
            {/* 会员优惠 */}
            <div className="form-item">
              <label className="form-label">
                会员优惠<span className="required">*</span>
              </label>
              <div className="form-content-full" style={{ display: 'flex', alignItems: 'center' }}>
                <label className="form-switch-label">
                  <input type="checkbox" className="form-switch" checked={vipDiscount} onChange={(e) => setVipDiscount(e.target.checked)} />
                  <span className="switch-text">会员用户8折购买</span>
                </label>
              </div>
            </div>
            
            {/* 开启试看时长 */}
            <div className="form-item form-item-top">
              <label className="form-label">
                开启试看时长<span className="required">*</span>
              </label>
              <div className="form-content-full">
                <label className="form-switch-label">
                  <input type="checkbox" className="form-switch" checked={enableTrial} onChange={(e) => setEnableTrial(e.target.checked)} />
                </label>
                <div className="form-hint-text mt-8" style={{ color: '#999' }}>
                  开启后，观众可免费试看每一集前几秒的内容，具体试看时长将根据视频总时长计算。<AskAssistant as="a" className="tip-link" prompt="试看时长是怎么自动计算的？开启试看会影响付费转化吗？有什么设置建议？">查看试看时长示例</AskAssistant>
                </div>
              </div>
            </div>
            
            {/* 购买集数限制 */}
            <div className="form-item form-item-top">
              <label className="form-label">
                购买集数限制<span className="required">*</span>
              </label>
              <div className="form-content-full">
                <div className="coop-card-group" style={{ marginBottom: '8px' }}>
                  <div 
                    className={`coop-card ${allowSinglePurchase ? 'active' : ''}`} 
                    onClick={() => setAllowSinglePurchase(true)}
                    style={{ maxWidth: 'none' }}
                  >
                    <div className="coop-card-title">允许单集购买</div>
                    <div className="coop-card-desc">用户可按单集购买</div>
                  </div>
                  <div 
                    className={`coop-card ${!allowSinglePurchase ? 'active' : ''}`} 
                    onClick={() => setAllowSinglePurchase(false)}
                    style={{ maxWidth: 'none' }}
                  >
                    <div className="coop-card-title">不允许购买单集</div>
                    <div className="coop-card-desc">只可连续购买多集或全集</div>
                  </div>
                </div>
                <div className="form-hint-text" style={{ color: '#999' }}>
                  选择不允许购买单集后，用户购买时单集的购买选项将会隐藏
                </div>
              </div>
            </div>
            
            {/* 购买集数档位 */}
            <div className="form-item form-item-top">
              <label className="form-label">
                购买集数档位<span className="required">*</span>
              </label>
              <div className="form-content-full">
                {allowSinglePurchase && (
                  <>
                    <div className="pay-tier-box">
                      <div className="pay-tier-row">
                        <span className="pay-tier-label" style={{ fontWeight: 500 }}>购买单集</span>
                        <span className="pay-tier-value">1 <span style={{marginLeft: 8, fontWeight: 'normal'}}>集</span></span>
                      </div>
                      <div className="pay-tier-row">
                        <span className="pay-tier-label">单集价格<span className="required">*</span></span>
                        <div className="pay-tier-input-group">
                          <div className="form-input-wrapper suffix-input-wrapper" style={{ width: 120 }}>
                            <input type="text" className="form-input text-center" placeholder="-" />
                            <span className="input-suffix">元</span>
                          </div>
                          <span className="pay-tier-hint">价格不低于0.3元</span>
                        </div>
                      </div>
                      <div className="pay-tier-row">
                        <span className="pay-tier-label">单集折扣</span>
                        <div className="pay-tier-input-group">
                          <div className="form-input-wrapper suffix-input-wrapper" style={{ width: 120 }}>
                            <input type="text" className="form-input text-center" placeholder="-" />
                            <span className="input-suffix">折</span>
                          </div>
                          <span className="pay-tier-hint">支持设置0.1~9.9折</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="pay-tier-add-btn">
                      新建档位 <span style={{fontSize: 16, marginLeft: 4}}>+</span>
                    </div>
                  </>
                )}
                
                <div className="pay-tier-box">
                  <div className="pay-tier-row">
                    <span className="pay-tier-label" style={{ fontWeight: 500 }}>购买全集</span>
                    <span className="pay-tier-value">一次性购买全集</span>
                  </div>
                  <div className="pay-tier-row">
                    <span className="pay-tier-label">全集折扣<span className="required">*</span></span>
                    <div className="pay-tier-input-group">
                      <div className="form-input-wrapper suffix-input-wrapper" style={{ width: 120 }}>
                        <input type="text" className="form-input text-center" placeholder="-" />
                        <span className="input-suffix">折</span>
                      </div>
                      <span className="pay-tier-hint">支持设置0.1~9.9折</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* 授权信息 (条件渲染：1 集专辑不展示) */}
        {episodesCount !== '1' && (
        <>
        <div className="sub-section-header" style={{ marginTop: '32px' }}>
          <span className="sub-section-dot"></span>
          <span className="sub-section-title">授权信息</span>
        </div>

        {/* 授权期限 */}
        <div className="form-item">
          <label className="form-label">
            授权期限<span className="required">*</span>
          </label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input type="radio" name="authPeriod" value="1" checked={authPeriod === '1'} onChange={(e) => setAuthPeriod(e.target.value)} />
              <span>1年</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="authPeriod" value="2" checked={authPeriod === '2'} onChange={(e) => setAuthPeriod(e.target.value)} />
              <span>2年</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="authPeriod" value="3" checked={authPeriod === '3'} onChange={(e) => setAuthPeriod(e.target.value)} />
              <span>3年</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="authPeriod" value="5" checked={authPeriod === '5'} onChange={(e) => setAuthPeriod(e.target.value)} />
              <span>5年</span>
            </label>
          </div>
        </div>

        {/* 授权地区 */}
        <div className="form-item">
          <label className="form-label">
            授权地区<span className="required">*</span>
          </label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input type="radio" name="authRegion" value="mainland" checked={authRegion === 'mainland'} onChange={(e) => setAuthRegion(e.target.value)} />
              <span>仅大陆可播</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="authRegion" value="china" checked={authRegion === 'china'} onChange={(e) => setAuthRegion(e.target.value)} />
              <span>仅中国（含港澳台）可播</span>
            </label>
            <label className="form-radio-item">
              <input type="radio" name="authRegion" value="world" checked={authRegion === 'world'} onChange={(e) => setAuthRegion(e.target.value)} />
              <span>全世界可播</span>
            </label>
          </div>
        </div>

        {/* 授权权利 */}
        <div className="form-item">
          <label className="form-label">
            授权权利<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <div style={{ display: 'flex', gap: '24px' }}>
              <label className="form-checkbox-label" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                <input type="checkbox" className="form-checkbox" defaultChecked disabled />
                <span>信息网络传播权</span>
              </label>
              <label className="form-checkbox-label">
                <input type="checkbox" className="form-checkbox" checked={broadcastAuth} onChange={(e) => setBroadcastAuth(e.target.checked)} />
                <span>广播权</span>
              </label>
            </div>
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  )
}

/* 第四步内容 - 上传视频 */
function StepFourContent({ onContext }) {
  const createVideoItem = (file, id) => ({
    id,
    title: getFileBaseName(file.name),
    file: createUploadItem(file),
    coverFile: null,
    activeCoverIndex: 0,
    isOriginal: true,
    isScheduled: false,
    statement1: false,
    statement2: false,
    statement3: false,
    statement4: false,
    isHighlight: false,
  })
  const [videos, setVideos] = useState([])

  // 上报精简的视频资料上下文（不含 File 对象），供侧栏 AI 预审就地注入
  useEffect(() => {
    onContext?.({ videos: videos.map((item) => ({
      title: item.title,
      file: Boolean(item.file),
      cover: Boolean(item.cover || item.coverFile),
      declares: Boolean(item.declares?.length || item.isOriginal),
    })) })
  }, [videos, onContext])

  const handleAddVideo = (files) => {
    const selected = Array.from(files || [])
    if (!selected.length) return
    const startId = videos.length > 0 ? Math.max(...videos.map(v => v.id)) + 1 : 1
    setVideos([...videos, ...selected.map((file, offset) => createVideoItem(file, startId + offset))])
  }

  const updateVideo = (index, field, value) => {
    const newVideos = [...videos];
    newVideos[index][field] = value;
    setVideos(newVideos);
  }

  return (
    <div className="video-upload-section">
      <div className="video-upload-header">
        <div className="video-header-left">
          <div className="video-header-title">请上传正式上线版视频以供审核备案</div>
        </div>
        <div className="video-header-right">
          <AskAssistant as="a" className="video-header-link" prompt="上传视频有哪些规范？格式、码率、分辨率、单集时长、文件大小有什么要求？">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{marginRight: 4, verticalAlign: '-2px'}}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
            </svg>
            上传规范
          </AskAssistant>
          <AskAssistant as="a" className="video-header-link" prompt="什么是高光集？设置高光集对作品有什么影响？怎么挑选高光集？">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{marginRight: 4, verticalAlign: '-2px'}}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
            </svg>
            什么是高光集
          </AskAssistant>
          <label className="btn-add-video upload-trigger">
            添加视频
            <input
              className="upload-hidden-input"
              type="file"
              accept="video/mp4,video/quicktime,video/*"
              multiple
              onChange={(e) => {
                handleAddVideo(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </div>

      {videos.length === 0 && (
        <label className="video-empty-upload">
          <span className="cover-plus">+</span>
          <strong>上传正片视频</strong>
          <p>支持 MP4/MOV 等常见视频格式，可一次选择多个文件</p>
          <input
            className="upload-hidden-input"
            type="file"
            accept="video/mp4,video/quicktime,video/*"
            multiple
            onChange={(e) => {
              handleAddVideo(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
      )}

      {videos.map((video, index) => (
        <div key={video.id} className="video-card">
          <div className="video-card-header">
            <div className="video-card-title-area">
              <span className="video-index-title">视频{index + 1}</span>
              {index === 0 && <span className="video-index-hint">请将专辑首集内容放置于“视频1”位置</span>}
            </div>
            <div className="video-card-status">
              <span className="video-size">{formatFileSize(video.file?.size)}</span>
              <span className="video-success">
                上传成功
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{marginLeft: 4, verticalAlign: '-2px'}}>
                  <path d="M3 7.5L5.5 10L11 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              <button className="btn-delete-video" onClick={() => setVideos(videos.filter(v => v.id !== video.id))}>删除</button>
            </div>
          </div>

          <div className="video-card-content">
            {/* 左侧封面区域 */}
            <div className="video-cover-area">
              <div className="video-cover-label">
                封面设置<span className="required">*</span>
              </div>
              <div className="video-cover-main">
                <label className={`video-cover-img upload-image-box ${video.coverFile ? 'has-file' : ''}`} style={{ backgroundImage: video.coverFile ? undefined : 'linear-gradient(to bottom, #748BAA, #1C243B)' }}>
                  <input
                    className="upload-hidden-input"
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) updateVideo(index, 'coverFile', createUploadItem(file))
                      e.target.value = ''
                    }}
                  />
                  {video.coverFile && <img className="upload-preview-img" src={video.coverFile.url} alt={video.coverFile.name} />}
                  <div className="video-cover-overlay">
                    <span className="btn-cover-action">{video.coverFile ? '替换' : '上传封面'}</span>
                    {video.coverFile && <span className="btn-cover-action">{formatFileSize(video.coverFile.size)}</span>}
                  </div>
                </label>
                <div className="video-cover-list">
                  <div className={`cover-thumb-item ${video.activeCoverIndex === 0 ? 'active' : ''}`} onClick={() => updateVideo(index, 'activeCoverIndex', 0)}>
                    <div className="cover-thumb-img" style={{ background: '#748BAA' }}></div>
                    <div className="cover-thumb-text">默认封面</div>
                  </div>
                  <div className={`cover-thumb-item ${video.activeCoverIndex === 1 ? 'active' : ''}`} onClick={() => updateVideo(index, 'activeCoverIndex', 1)}>
                    <div className="cover-thumb-img" style={{ background: '#1C243B' }}></div>
                    <div className="cover-thumb-text">AI推荐封面</div>
                  </div>
                  <div className={`cover-thumb-item ${video.activeCoverIndex === 2 ? 'active' : ''}`} onClick={() => updateVideo(index, 'activeCoverIndex', 2)}>
                    <div className="cover-thumb-img" style={{ background: '#A1B5C1' }}></div>
                  </div>
                  <div className={`cover-thumb-item ${video.activeCoverIndex === 3 ? 'active' : ''}`} onClick={() => updateVideo(index, 'activeCoverIndex', 3)}>
                    <div className="cover-thumb-img" style={{ background: '#E2AB9C' }}></div>
                  </div>
                  <div className="cover-list-nav">
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{cursor: 'pointer'}}>
                      <path d="M9 11L5 7L9 3" stroke="#999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{cursor: 'pointer'}}>
                      <path d="M5 11L9 7L5 3" stroke="#999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* 右侧表单区域 */}
            <div className="video-form-area">
              <div className="v-form-row">
                <div className="v-form-label">标题<span className="required">*</span></div>
                <div className="v-form-content">
                  <div className="form-input-wrapper">
                    <input 
                      type="text" 
                      className="form-input" 
                      value={video.title} 
                      onChange={(e) => updateVideo(index, 'title', e.target.value.slice(0, 80))}
                    />
                    <span className="form-char-count">{video.title.length}/80</span>
                  </div>
                </div>
              </div>

              <div className="v-form-row">
                <div className="v-form-label">文件名</div>
                <div className="v-form-content">
                  <span className="v-form-text" title={video.file?.name}>{video.file?.name || `${video.title}.mp4`}</span>
                </div>
              </div>

              <div className="v-form-row">
                <div className="v-form-label">所属专辑</div>
                <div className="v-form-content">
                  <div className="v-album-tag">《闪婚后，傅总他失忆了》</div>
                </div>
              </div>

              <div className="v-form-row">
                <div className="v-form-label">
                  原创声明
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{marginLeft: 4, color: '#999'}}>
                    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2"/>
                    <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    <circle cx="7" cy="4" r="0.8" fill="currentColor"/>
                  </svg>
                </div>
                <div className="v-form-content" style={{ display: 'flex', alignItems: 'center' }}>
                  <label className="form-switch-label">
                    <input type="checkbox" className="form-switch" checked={video.isOriginal} onChange={(e) => updateVideo(index, 'isOriginal', e.target.checked)} />
                    <span className="switch-text" style={{ fontSize: 13, color: '#666' }}>勾选原创声明将会获得额外流量扶持</span>
                  </label>
                </div>
              </div>

              <div className="v-form-row">
                <div className="v-form-label">定时发布</div>
                <div className="v-form-content" style={{ display: 'flex', alignItems: 'center' }}>
                  <label className="form-switch-label">
                    <input type="checkbox" className="form-switch" checked={video.isScheduled} onChange={(e) => updateVideo(index, 'isScheduled', e.target.checked)} />
                  </label>
                </div>
              </div>

              <div className="v-form-row">
                <div className="v-form-label">
                  创作声明
                  <AskAssistant as="a" className="label-help-link" prompt="创作声明里这几项（剧情演绎/取材网络/个人观点/未成年提示/AI 生成）分别在什么情况下需要勾？勾了对内容有什么影响？">?</AskAssistant>
                </div>
                <div className="v-form-content">
                  <div className="v-checkbox-group">
                    <label className="v-checkbox-label">
                      <input type="checkbox" className="v-checkbox" checked={video.statement1} onChange={(e) => updateVideo(index, 'statement1', e.target.checked)} />
                      <span>剧情演绎，仅供娱乐</span>
                    </label>
                    <label className="v-checkbox-label">
                      <input type="checkbox" className="v-checkbox" checked={video.statement2} onChange={(e) => updateVideo(index, 'statement2', e.target.checked)} />
                      <span>取材网络，谨慎甄别</span>
                    </label>
                    <label className="v-checkbox-label">
                      <input type="checkbox" className="v-checkbox" checked={video.statement3} onChange={(e) => updateVideo(index, 'statement3', e.target.checked)} />
                      <span>个人观点，仅供参考</span>
                    </label>
                    <label className="v-checkbox-label">
                      <input type="checkbox" className="v-checkbox" checked={video.statement4} onChange={(e) => updateVideo(index, 'statement4', e.target.checked)} />
                      <span>未成年人请勿学习模仿</span>
                    </label>
                    <label className="v-checkbox-label" style={{ opacity: 0.5 }}>
                      <input type="checkbox" className="v-checkbox" defaultChecked disabled />
                      <span>内容由AI生成</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="v-form-row">
                <div className="v-form-label">是否为高光集</div>
                <div className="v-form-content">
                  <label className="form-switch-label">
                    <input type="checkbox" className="form-switch" checked={video.isHighlight} onChange={(e) => updateVideo(index, 'isHighlight', e.target.checked)} disabled={videos.length < 10} />
                  </label>
                  <div className="v-form-hint">{videos.length < 10 ? '10集以下暂时无法设置高光集' : ''}</div>
                </div>
              </div>

            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default UploadPage