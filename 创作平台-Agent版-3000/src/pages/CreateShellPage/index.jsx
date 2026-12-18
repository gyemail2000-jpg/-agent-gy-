import React, { useEffect, useRef, useState } from 'react'
import { AskAssistant, useAgent, useAgentScene, preAuditPromptCard } from '../../features/creator-agent'
import {
  SingleImageUpload,
  MultiImageUpload,
  FileUploadControl,
} from '../../components/UploadControls'
import '../UploadPage/UploadPage.css'
import './CreateShellPage.css'
import { DEMO_ALLOW_INCOMPLETE_NEXT } from '../../config/demoFlags'

// 提示图标（与专辑发布页一致）
const HintIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
    <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="7" cy="4" r="0.8" fill="currentColor" />
  </svg>
)

// 封面角标（请带 / 勿带 标题）
const CompoundTag = ({ theme = 'cyan', solidText = '请带' }) => (
  <div className={`compound-tag theme-${theme}`}>
    <div className="tag-part-solid">{solidText}</div>
    <div className="tag-part-light">
      标题
      <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor">
        <circle cx="7" cy="7" r="5.5" strokeWidth="1.2" />
        <path d="M7 4.5C7 4.5 5.5 4.5 5.5 6C5.5 7 7 7.5 7 7.5V8.5" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="7" cy="10.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    </div>
  </div>
)

// 封面图四张：横版 / 竖版 / 榜单封面 / 横版卡片图
function CoverUploadGroup({ form, updateField }) {
  return (
    <>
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
          <CompoundTag theme="cyan" />
        </SingleImageUpload>
      </div>
      <div className="cover-row-2 shell-cover-row-2">
        <SingleImageUpload
          className="cover-banner-box shell-cover-banner-box"
          value={form.coverBanner}
          onChange={(file) => updateField('coverBanner', file)}
          title="上传榜单封面图"
          sizeText="尺寸：2450*800px"
          accept="image/png,image/jpeg,image/jpg"
        >
          <CompoundTag theme="orange" solidText="勿带" />
        </SingleImageUpload>
        <SingleImageUpload
          className="cover-portrait-box shell-cover-card-box"
          value={form.coverCard}
          onChange={(file) => updateField('coverCard', file)}
          title="上传横版卡片图"
          sizeText="尺寸：1500*1200px"
          accept="image/png,image/jpeg,image/jpg"
        >
          <CompoundTag theme="cyan" />
        </SingleImageUpload>
      </div>
      <div className="cover-tips">
        <p>文件支持JPG/JPEG/PNG，文件小于10M</p>
        <p>竖版封面图请加标题信息，榜单封面图不添加标题信息</p>
        <p>
          更多内容
          <AskAssistant as="a" className="tip-link" prompt="封面设计上有什么规范和注意事项？怎么做出更容易过审、更吸引点击的封面？">
            点击查看设计规范
          </AskAssistant>
        </p>
      </div>
    </>
  )
}

// 基础信息字段（合集单页 + 专辑 4 步骤共用）
const initialForm = {
  title: '',
  subTitle: '',
  intro: '',
  coverLandscape: null,
  coverPortrait: null,
  coverBanner: null,
  coverCard: null,
  multiStaticCovers: [],
  multiStaticTextImages: [],
  dynamicCover: null,
  recommendCovers: [],
  isContinuous: '',
  isAiHuman: '',
  isAigc: '',
  episodesCount: '',
  cooperationNature: 'non-exclusive-play',
  distributionPlatform: 'hl',
  huolongMode: 'free',
  tencentMode: 'member',
  authTime: '3',
  authRegion: 'world',
  authRights: ['infoNetwork'],
}

// 专辑（连续性剧集）专有扩展字段
const initialAlbumForm = {
  subjectType: '',
  isCompleted: 'no',
  isScheduled: 'yes',
  scheduleDay: [],
  scheduleTime: '',
  scheduleEps: '1',
  episodeDuration: '',
  aiDeclarationFile: null,
  aiConfirmed: false,
  minorConfirmed: false,
  isIpAdapted: 'no',
  topics: [],
  cost: '',
  recordNumber: '',
  hasKeyRecord: 'yes',
  recordFile: null,
  costFile: null,
  copyrightProofFile: null, // 版权证明文件
  nonInfringeLetter: null, // 不侵权承诺函
  copyrightGenFile: null, // 生成过程和工程文件截图
  ownCopyright: 'yes',
  videoFiles: [],
}

const COLLECTION_STEPS = [
  { id: 1, key: 'basic', label: '专辑资料' },
  { id: 2, key: 'coop', label: '合作信息' },
  { id: 3, key: 'publish', label: '发布配置' },
  { id: 4, key: 'video', label: '上传视频' },
]
const MULTI_STEPS = [
  { id: 1, key: 'basic', label: '专辑资料' },
  { id: 2, key: 'coop', label: '合作信息' },
  { id: 3, key: 'qualification', label: '资质文件信息' },
  { id: 4, key: 'publish', label: '发布配置' },
  { id: 5, key: 'video', label: '上传视频' },
]

const SUBJECT_OPTIONS = [
  { value: 'urban', label: '都市' },
  { value: 'fantasy', label: '奇幻' },
  { value: 'ancient', label: '古装' },
  { value: 'romance', label: '言情' },
  { value: 'suspense', label: '悬疑' },
  { value: 'comedy', label: '喜剧' },
  { value: 'action', label: '动作' },
]
const SCHEDULE_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const AUTH_TIMES = [
  { value: '1', label: '1年' },
  { value: '2', label: '2年' },
  { value: '3', label: '3年' },
  { value: '5', label: '5年' },
  { value: 'forever', label: '永久' },
]
const AUTH_REGIONS = [
  { value: 'mainland', label: '仅大陆可播' },
  { value: 'china', label: '仅中国（含港澳台）可播' },
  { value: 'world', label: '全世界可播' },
]
const AUTH_RIGHTS = [
  { value: 'infoNetwork', label: '信息网络传播权' },
  { value: 'broadcast', label: '广播权' },
]

function CreateShellPage({ publishType = 'collection', onShellOnly, onContinue, onUpload, onAddTrailer, onBack, supplementMode = false, editMode = false, supplementAlbum = null }) {
  const { appendCard, setOpen: setAgentOpen, runPreAuditLocal } = useAgent()
  const [form, setForm] = useState(initialForm)
  const [albumForm, setAlbumForm] = useState(initialAlbumForm)
  // 补充专辑资料：剧壳基础资料已填，直接从第 2 步「合作信息」开始
  const [step, setStep] = useState(supplementMode ? 2 : 1)
  const [completedSteps, setCompletedSteps] = useState(supplementMode ? [1] : [])
  const [toast, setToast] = useState(null)

  const isContinuous = form.isContinuous === 'yes'
  const useMultiStep = isContinuous
  // 合集选择「独家播放」时，需要按专辑标准补齐资料（资质文件信息 + 发布配置）
  const isExclusive = form.cooperationNature === 'exclusive-play'
  const useFullSteps = isContinuous || isExclusive
  const steps = useFullSteps ? MULTI_STEPS : COLLECTION_STEPS
  const maxStep = steps.length
  const stepKeyOf = (id) => steps.find((s) => s.id === id)?.key
  const currentKey = stepKeyOf(step)
  const isPublishStep = currentKey === 'publish'

  // AI 预审：注册发布场景，侧栏动作条可就地注入本页表单上下文并给出报告卡
  useAgentScene({
    key: 'createShell',
    profile: 'publish',
    displayName: '创建专辑 / 剧壳',
    pageActions: [
      { label: 'AI预审', onClick: () => runPreAuditLocal(currentKey === 'video' ? 'video' : 'album') },
    ],
    getContext: () => ({
      currentStep: step,
      albumForm: {
        title: form.title, subTitle: form.subTitle, intro: form.intro,
        coverLandscape: Boolean(form.coverLandscape), coverPortrait: Boolean(form.coverPortrait),
        episodesCount: form.episodesCount, subjectType: albumForm.subjectType, episodeDuration: albumForm.episodeDuration,
      },
      qualificationForm: { cost: albumForm.cost, recordNumber: albumForm.recordNumber },
      publishForm: { coopNature: form.cooperationNature },
    }),
  })

  // 资料填完进入最后阶段时，助手自动询问是否做一次 AI 预审（只问一次）
  const preAuditAsked = useRef(false)
  useEffect(() => {
    if (preAuditAsked.current || !isPublishStep) return
    preAuditAsked.current = true
    appendCard(preAuditPromptCard('album'))
    setAgentOpen(true)
  }, [isPublishStep, appendCard, setAgentOpen])

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
  }
  const updateAlbumField = (field, value) => {
    setAlbumForm((previous) => ({ ...previous, [field]: value }))
  }

  // 封面图四张：横版 / 竖版 / 榜单封面 / 横版卡片图，合集与专辑均必填
  const coverReady =
    !!form.coverLandscape && !!form.coverPortrait && !!form.coverBanner && !!form.coverCard

  // 多图文封面图：非必填（仅作曝光建议，不参与步骤校验）

  // 分发平台：合集与专辑均必填
  const distReady = !!form.distributionPlatform

  const isBaseValid =
    form.title.trim() &&
    form.isContinuous &&
    form.isAiHuman &&
    form.episodesCount &&
    coverReady &&
    distReady

  // 合集步骤 1：合集信息
  const collectionReady =
    form.title.trim() &&
    form.subTitle.trim() &&
    form.intro.trim() &&
    form.isContinuous &&
    form.isAiHuman &&
    form.episodesCount &&
    coverReady &&
    distReady

  // 专辑步骤 1：填写专辑信息
  const step1Ready =
    form.title.trim() &&
    form.subTitle.trim() &&
    form.intro.trim() &&
    form.isContinuous &&
    form.isAiHuman &&
    form.episodesCount &&
    coverReady &&
    distReady &&
    albumForm.subjectType
  // 步骤 2：合作及内容信息（合作协议信息；单集时长仅专辑要求）
  const step2Ready =
    !!form.authTime && !!form.authRegion && (form.authRights || []).length > 0 && (!isContinuous || !!albumForm.episodeDuration)
  // 专辑步骤 3：资质文件信息
  const step3Ready =
    albumForm.cost.trim() &&
    albumForm.recordNumber.trim() &&
    !!albumForm.recordFile &&
    !!albumForm.nonInfringeLetter &&
    !!albumForm.copyrightGenFile
  // 专辑步骤 4：发布配置（排播设置）
  const step4Ready =
    albumForm.isScheduled === 'no' ||
    (albumForm.scheduleDay.length > 0 && albumForm.scheduleTime && albumForm.scheduleEps)

  const showToast = (title, msg) => {
    setToast({ title, msg })
    setTimeout(() => setToast(null), 3500)
  }

  // 各步骤是否已填写完整（按步骤 key 判定，合集与专辑步骤数不同）
  const isStepValid = (id) => {
    const key = stepKeyOf(id)
    if (key === 'basic') return isContinuous ? step1Ready : collectionReady
    if (key === 'coop') return step2Ready
    if (key === 'qualification') return step3Ready
    if (key === 'publish') return isContinuous ? step4Ready : true
    return true
  }

  const STEP_TIPS = {
    basic: ['专辑信息未填写完整', '请先完成标题、副标题、简介、封面图（四张）及集数等必填项。'],
    coop: ['合作信息未填写完整', '请先完成合作模式（分发平台、合作性质等）与合作协议信息中的授权时间、授权地区、授权权利。'],
    qualification: ['资质文件未填写完整', '请先完成投资成本、上线备案号、备案文件、版权材料及是否由IP改编。'],
    publish: ['发布配置未填写完整', '请先完成发布配置中的必填项。'],
  }

  const handleStepClick = (target) => {
    if (target === step) return
    // 回退不做校验
    if (target < step) {
      setStep(target)
      return
    }
    // 前进：演示模式下不校验必填项，可直接跳到任意后续步骤
    if (!DEMO_ALLOW_INCOMPLETE_NEXT) {
      for (let id = step; id < target; id += 1) {
        if (!isStepValid(id)) {
          const tip = STEP_TIPS[stepKeyOf(id)]
          if (tip) showToast(tip[0], tip[1])
          return
        }
      }
    }
    setCompletedSteps((prev) => Array.from(new Set([...prev, step])).sort())
    setStep(target)
  }

  const handleNext = () => {
    // 演示模式下不校验必填项，未填完也能进入下一步
    if (!DEMO_ALLOW_INCOMPLETE_NEXT && !isStepValid(step)) {
      const tip = STEP_TIPS[currentKey]
      if (tip) showToast(tip[0], tip[1])
      return
    }
    if (step < maxStep) {
      setCompletedSteps((prev) => Array.from(new Set([...prev, step])).sort())
      setStep(step + 1)
      return
    }
    handleSubmit(useMultiStep ? 'continue' : 'upload')
  }

  // 编辑 / 补充模式：带回剧壳已有资料，表单不再是空白新建态
  useEffect(() => {
    if (!supplementAlbum) return
    const coverSource = supplementAlbum.cover || '/assets/album-detail/hero-cover.png'
    const asCover = (value, name) => {
      const src = value || coverSource
      if (!src) return null
      return typeof src === 'object' ? src : { name, size: 0, url: src }
    }
    setForm((prev) => ({
      ...prev,
      title: supplementAlbum.title || prev.title,
      subTitle: supplementAlbum.subTitle || (supplementAlbum.title ? `《${supplementAlbum.title}》每周一三五更新` : prev.subTitle),
      intro: supplementAlbum.intro || (supplementAlbum.title ? `一句话写出《${supplementAlbum.title}》的主线与看点，例如「她带着前世记忆重回九零，靠一间小作坊翻身」。` : prev.intro),
      episodesCount: String(supplementAlbum.episodes || prev.episodesCount),
      isContinuous: supplementAlbum.shellType === 'album' ? 'yes' : 'no',
      isAiHuman: supplementAlbum.isAiHuman || 'yes',
      isAigc: supplementAlbum.isAigc || 'no',
      coverLandscape: asCover(supplementAlbum.coverLandscape, '横版封面.png') || prev.coverLandscape,
      coverPortrait: asCover(supplementAlbum.coverPortrait, '竖版封面.png') || prev.coverPortrait,
      coverBanner: asCover(supplementAlbum.coverBanner, '榜单封面.png') || prev.coverBanner,
      coverCard: asCover(supplementAlbum.coverCard, '横版卡片图.png') || prev.coverCard,
    }))
    setAlbumForm((prev) => ({
      ...prev,
      subjectType: supplementAlbum.subjectType || 'urban',
    }))
  }, [supplementAlbum])

  // 切换到非连续内容（合集）时，清理不可用的选项值
  useEffect(() => {
    if (isContinuous) return
    if (form.distributionPlatform === 'tencent') updateField('distributionPlatform', 'hl')
  }, [isContinuous, form.distributionPlatform])

  // 合集从「独家播放」切回非独家时流程缩回 3 步：把当前步骤收回到上传视频
  useEffect(() => {
    if (useFullSteps) return
    if (step > 3) {
      setStep(3)
      setCompletedSteps((prev) => prev.filter((id) => id <= 2))
    }
  }, [useFullSteps, step])

  const handlePrev = () => {
    if (step > 1) setStep(step - 1)
  }

  const handleSubmit = (mode) => {
    if ((mode === 'shellOnly' || mode === 'trailer') && !isBaseValid && !DEMO_ALLOW_INCOMPLETE_NEXT) return
    const shellData = {
      shellOnly: true,
      shellType: isContinuous ? 'album' : 'collection',
      title: form.title.trim() || '未命名剧壳',
      subTitle: form.subTitle,
      intro: form.intro,
      episodes: Number(form.episodesCount) || 1,
      updated: 0,
      albumStatus: '剧壳审核中',
      createdAt: '2026-09-02 17:30',
      cover: '/assets/album-detail/hero-cover.png',
    }
    if (mode === 'shellOnly' && onShellOnly) onShellOnly(shellData)
    if (mode === 'continue' && onContinue) onContinue({ ...shellData, albumForm })
    if (mode === 'upload' && onUpload) onUpload(shellData)
    if (mode === 'trailer' && onAddTrailer) onAddTrailer(shellData)
  }

  // 编辑模式提交：保存修改并回到剧壳详情
  const handleEditSubmit = () => handleSubmit(useMultiStep ? 'continue' : 'upload')

  // 创建 / 编辑后直接去视频上传页添加预告片
  const handleAddTrailer = () => handleSubmit('trailer')

  // 仅创建剧壳：只校验基础资料，成功后直接进入剧壳详情
  const handleShellOnly = () => {
    if (!isBaseValid && !DEMO_ALLOW_INCOMPLETE_NEXT) {
      showToast(
        '剧壳资料未填写完整',
        '请先完成作品名称、内容类型、是否连续性剧集、集数、分发平台及四张封面图。',
      )
      return
    }
    handleSubmit('shellOnly')
  }

  return (
    <div className="upload-page">
      {/* 校验失败 Toast */}
      {toast && (
        <div className="up-toast show">
          <span className="up-toast-icon">!</span>
          <div className="up-toast-body">
            <div className="up-toast-title">{toast.title}</div>
            <div className="up-toast-msg">{toast.msg}</div>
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
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-1px' }}>
            <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          返回
        </span>
        <span className="breadcrumb-sep">/</span>
        <span className="breadcrumb-current">
          {supplementMode ? '补充专辑资料' : editMode ? '修改剧壳信息' : (useMultiStep ? '发布专辑' : '发布合集')}
        </span>
      </div>

      {supplementMode && (
        <div className="agent-resume-banner shell-warning-banner">
          <strong>需补充完专辑资料后方可上传视频</strong>
        </div>
      )}

      <div className="upload-agent-layout shell-layout">
        {/* 主卡片 */}
        <div className="upload-card upload-card-main">
          {/* 步骤条 */}
          <div className="steps-bar">
            {steps.map((s, index) => (
              <React.Fragment key={s.id}>
                <div
                  className={`step-item ${step === s.id ? 'active' : ''} ${completedSteps.includes(s.id) ? 'done' : ''}`}
                  onClick={() => handleStepClick(s.id)}
                  style={{ cursor: (DEMO_ALLOW_INCOMPLETE_NEXT || s.id <= step || completedSteps.includes(s.id)) ? 'pointer' : 'default' }}
                >
                  <div className="step-number">
                    {completedSteps.includes(s.id) && step !== s.id ? (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M3 7L6 10L11 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : s.id}
                  </div>
                  <span className="step-label">{s.label}</span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`step-line ${completedSteps.includes(s.id) ? 'done' : ''}`}></div>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* 表单内容区域（按步骤 key 渲染，合集 4 步 / 专辑 5 步） */}
          <div className="upload-form-area">
            {currentKey === 'basic' && (
              useFullSteps ? (
                <Step1BasicInfo
                  form={form}
                  albumForm={albumForm}
                  updateField={updateField}
                  updateAlbumField={updateAlbumField}
                />
              ) : (
                <StepCollectionInfo
                  form={form}
                  updateField={updateField}
                  albumForm={albumForm}
                  updateAlbumField={updateAlbumField}
                />
              )
            )}
            {currentKey === 'coop' && (
              <Step2Cooperation
                form={form}
                updateField={updateField}
                albumForm={albumForm}
                updateAlbumField={updateAlbumField}
              />
            )}
            {currentKey === 'qualification' && (
              <Step3Qualification albumForm={albumForm} updateAlbumField={updateAlbumField} />
            )}
            {currentKey === 'publish' && (
              <Step4Publish
                form={form}
                albumForm={albumForm}
                updateAlbumField={updateAlbumField}
              />
            )}
            {currentKey === 'video' && (
              <VideoUploadStep albumForm={albumForm} updateAlbumField={updateAlbumField} />
            )}
          </div>
        </div>

        {/* 右侧预览卡片 */}
        <PreviewCard
          form={form}
          albumForm={albumForm}
          useMultiStep={useMultiStep}
          publishType={publishType}
          supplementMode={supplementMode}
        />
      </div>

      {/* 底部操作栏 */}
      <div className="upload-footer">
        {step > 1 && (
          <button className="footer-btn btn-prev" onClick={handlePrev}>上一步</button>
        )}
        <button className="footer-btn btn-cancel" onClick={() => onBack && onBack()}>取消</button>
        {!editMode && <button className="footer-btn btn-draft">保存草稿</button>}
        {isPublishStep && (
          <button className="footer-btn btn-precheck" onClick={() => runPreAuditLocal('album')}>AI预审</button>
        )}
        {!supplementMode && !editMode && !isPublishStep && (
          <>
            <button className="footer-btn btn-secondary-action" onClick={handleShellOnly}>
              仅创建剧壳
            </button>
            <button className="footer-btn btn-secondary-action" onClick={handleAddTrailer}>
              创建剧壳并添加预告片
            </button>
          </>
        )}
        {editMode ? (
          <>
            <button className="footer-btn btn-submit" onClick={handleEditSubmit}>提交</button>
            <button className="footer-btn btn-submit" onClick={handleAddTrailer}>
              提交并添加预告片
            </button>
            {step < maxStep && (
              <button
                className="footer-btn btn-submit"
                onClick={handleNext}
                title="进入下一步继续补充专辑材料"
              >
                下一步
              </button>
            )}
          </>
        ) : step === maxStep - 1 ? (
          <>
            <button className="footer-btn btn-submit" onClick={handleNext}>
              提交并添加视频
            </button>
            <button className="footer-btn btn-submit" onClick={handleNext}>
              提交并添加预告片
            </button>
          </>
        ) : (
          <button className="footer-btn btn-submit" onClick={handleNext}>
            {step < maxStep ? '下一步' : '提交发布'}
          </button>
        )}
      </div>
    </div>
  )
}

// ===== 右侧预览卡片 =====
function PreviewCard({ form, albumForm, useMultiStep, publishType, supplementMode = false }) {
  return (
    <aside className="upload-card shell-preview-card">
      <div className="shell-preview-header">
        <span>{useMultiStep ? '专辑预览' : '合集预览'}</span>
        <b>{useMultiStep ? '专辑' : (publishType === 'collection' ? '合集' : '专辑')}</b>
      </div>
      <div className="shell-preview-phone">
        <div className="shell-preview-cover">{form.coverLandscape ? '横版封面' : '封面预览'}</div>
        <div className="shell-preview-info">
          <h2>{form.title || '作品名称'}</h2>
          <p>{form.subTitle || '副标题将在这里展示'}</p>
          <div className="shell-preview-meta">
            <span>
              {form.isContinuous === 'yes'
                ? '连续性剧集'
                : form.isContinuous === 'no'
                ? '非连续内容'
                : '未选择类型'}
            </span>
            <span>{form.episodesCount ? `${form.episodesCount}集` : '集数待定'}</span>
            {useMultiStep && albumForm.subjectType && (
              <span>
                {SUBJECT_OPTIONS.find((o) => o.value === albumForm.subjectType)?.label}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="shell-preview-summary">
        <div>
          <span>合作性质</span>
          <strong>
            {form.cooperationNature === 'exclusive-play'
              ? '独家播放'
              : form.cooperationNature === 'non-exclusive-premiere'
              ? '非独家首播'
              : '非独家播放'}
          </strong>
        </div>
        <div>
          <span>腾讯模式</span>
          <strong>{form.tencentMode === 'member' ? '会员分账' : '免费'}</strong>
        </div>
      </div>
      <div className="shell-preview-tip">
        {supplementMode ? '需补充完专辑资料后方可上传视频' : '剧壳审核期间可继续上传视频'}
      </div>
    </aside>
  )
}

// ===== 内容类型 + 内容是否由 AIGC 生成（含 AI 创作声明，专辑/合集共用）=====
function ContentTypeSection({ form, updateField, albumForm, updateAlbumField }) {
  const handleAiHumanChange = (value) => {
    updateField('isAiHuman', value)
    // 内容类型为「AI仿真人剧」：内容是否由AIGC生成默认「是」；「漫剧」：无默认选项
    updateField('isAigc', value === 'yes' ? 'yes' : '')
  }

  return (
    <>
      <div className="form-item">
        <label className="form-label">内容类型<span className="required">*</span></label>
        <div className="form-radio-group content-type-group">
          <label className="form-radio-item">
            <input
              type="radio"
              name="isAiHuman"
              value="yes"
              checked={form.isAiHuman === 'yes'}
              onChange={(e) => handleAiHumanChange(e.target.value)}
            />
            <span>AI仿真人剧</span>
          </label>
          <label className="form-radio-item">
            <input
              type="radio"
              name="isAiHuman"
              value="no"
              checked={form.isAiHuman === 'no'}
              onChange={(e) => handleAiHumanChange(e.target.value)}
            />
            <span>漫剧</span>
          </label>
        </div>
      </div>

      {/* 内容是否由 AIGC 生成 */}
      <div className="form-item form-item-top">
        <label className="form-label">内容是否由AIGC生成</label>
        <div className="form-content-full">
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input
                type="radio"
                name="isAigc"
                value="yes"
                checked={form.isAigc === 'yes'}
                onChange={(e) => updateField('isAigc', e.target.value)}
              />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input
                type="radio"
                name="isAigc"
                value="no"
                checked={form.isAigc === 'no'}
                onChange={(e) => updateField('isAigc', e.target.value)}
              />
              <span>否</span>
            </label>
          </div>
          <div className="form-hint-text form-hint-orange mt-8">
            <span className="hint-icon"><HintIcon /></span>
            若作品采用人工智能相关的工具进行合成/生成，请在上传时如实勾选，若未如实申报，可能导致您上传的剧目无法正常合作。
          </div>
        </div>
      </div>

      {/* AI 创作声明：选「是」时展开 */}
      {form.isAigc === 'yes' && (
        <div className="form-item form-item-top">
          <label className="form-label">AI创作声明<span className="required">*</span></label>
          <div className="form-content-full">
            <div className="cr-hint aigc-declaration">
              <FileUploadControl
                value={albumForm.aiDeclarationFile}
                onChange={(file) => updateAlbumField('aiDeclarationFile', file)}
                accept=".pdf"
              />
              <div className="aigc-declaration-tip">
                请下载《AI创作声明》，签署后上传文件，支持PDF格式，文件小于10MB
                <AskAssistant
                  as="a"
                  className="tip-link"
                  prompt="《AI创作声明》的填写示例和签署要求是什么？"
                >
                  填写示例
                </AskAssistant>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ===== 合集 3 步骤：步骤 1 合集信息 =====
function StepCollectionInfo({ form, updateField, albumForm, updateAlbumField }) {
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
            prompt="我要创建一个合集，作品名称、副标题、内容简介有什么写法建议？怎么提高过审率和点击率？"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-2px' }}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="7" cy="4" r="0.8" fill="currentColor" />
            </svg>
            创建优质合集的一些建议
          </AskAssistant>
        </div>

        {/* 作品名称 */}
        <div className="form-item">
          <label className="form-label">作品名称<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <input
              className="form-input"
              placeholder="请输入作品名称"
              value={form.title}
              maxLength={30}
              onChange={(e) => updateField('title', e.target.value.slice(0, 30))}
            />
            <span className="form-char-count">{form.title.length}/30</span>
          </div>
        </div>

        {/* 副标题 */}
        <div className="form-item">
          <label className="form-label">副标题<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <input
              className="form-input"
              placeholder="请输入副标题"
              value={form.subTitle}
              maxLength={40}
              onChange={(e) => updateField('subTitle', e.target.value.slice(0, 40))}
            />
            <span className="form-char-count">{form.subTitle.length}/40</span>
          </div>
        </div>

        {/* 内容简介 */}
        <div className="form-item">
          <label className="form-label">内容简介<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <textarea
              className="form-textarea"
              placeholder="请输入内容简介"
              value={form.intro}
              maxLength={120}
              rows={3}
              onChange={(e) => updateField('intro', e.target.value.slice(0, 120))}
            />
            <span className="form-char-count textarea-count">{form.intro.length}/120</span>
          </div>
        </div>

        {/* 封面图 */}
        <div className="form-item form-item-top">
          <label className="form-label form-label-top">封面图<span className="required">*</span></label>
          <div className="form-content-full">
            <CoverUploadGroup form={form} updateField={updateField} />
          </div>
        </div>

        {/* 多图文封面图 */}
        <div className="form-item form-item-top">
          <label className="form-label form-label-multi">
            <span className="label-with-tag">
              多图文封面图
            </span>
            <span className="label-sub-text">有机会获得更多曝光</span>
          </label>
          <div className="form-content-full">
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
              <p className="multi-upload-desc">静态封面图（1-3张图），支持JPG/JPEG/PNG，文件小于10M。</p>
            </div>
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
              <p className="multi-upload-desc">静态文字图（1-3张图），支持JPG/JPEG/PNG，文件小于10M。</p>
            </div>
            <div className="multi-upload-item">
              <SingleImageUpload
                className="multi-box"
                value={form.dynamicCover}
                onChange={(file) => updateField('dynamicCover', file)}
                title="上传动态封面图"
                sizeText="尺寸：353*496px"
                accept="image/gif"
              />
              <p className="multi-upload-desc">动态封面图（1张），支持GIF，文件小于5M，3-6秒。</p>
            </div>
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
              <p className="multi-upload-desc">推荐素材图（1-3张图），支持JPG/JPEG/PNG，文件小于10M，查看素材规范</p>
            </div>
          </div>
        </div>

        {/* 内容类型 + 是否由 AIGC 生成 + AI创作声明 */}
        <ContentTypeSection
          form={form}
          updateField={updateField}
          albumForm={albumForm}
          updateAlbumField={updateAlbumField}
        />

        {/* 是否连续性剧集 */}
        <div className="form-item form-item-top">
          <label className="form-label">是否连续性剧集<span className="required">*</span></label>
          <div className="form-content-full">
            <div className="form-radio-group">
              <label className="form-radio-item">
                <input
                  type="radio"
                  name="isContinuous"
                  value="yes"
                  checked={form.isContinuous === 'yes'}
                  onChange={(e) => updateField('isContinuous', e.target.value)}
                />
                <span>是，连续性剧集</span>
              </label>
              <label className="form-radio-item">
                <input
                  type="radio"
                  name="isContinuous"
                  value="no"
                  checked={form.isContinuous === 'no'}
                  onChange={(e) => updateField('isContinuous', e.target.value)}
                />
                <span>否，非连续内容</span>
              </label>
            </div>
            <div className="form-hint-text mt-8">
              连续性剧集对应专辑，非连续内容对应合集。
            </div>
          </div>
        </div>

        {/* 合集集数 */}
        <div className="form-item">
          <label className="form-label">合集集数<span className="required">*</span></label>
          <div className="form-input-wrapper suffix-input-wrapper">
            <input
              className="form-input"
              value={form.episodesCount}
              onChange={(e) => updateField('episodesCount', e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="请输入"
            />
            <span className="input-suffix">集</span>
          </div>
        </div>
      </div>

    </div>
  )
}

// ===== 专辑 5 步骤：步骤 1 填写专辑信息 =====
function Step1BasicInfo({ form, albumForm, updateField, updateAlbumField }) {
  return (
    <div className="form-section">
      {/* 第一部分：基础信息 */}
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">基础信息</span>
          <AskAssistant
            as="a"
            className="section-tip-link"
            prompt="我要创建一部新作品，专辑标题、副标题、内容简介有什么写法建议？怎么提高过审率和点击率？"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-2px' }}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="7" cy="4" r="0.8" fill="currentColor" />
            </svg>
            创建优质专辑的一些建议
          </AskAssistant>
        </div>

        <div className="form-item">
          <label className="form-label">专辑标题<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <input
              className="form-input"
              placeholder="请输入专辑标题"
              value={form.title}
              maxLength={30}
              onChange={(e) => updateField('title', e.target.value.slice(0, 30))}
            />
            <span className="form-char-count">{form.title.length}/30</span>
          </div>
        </div>

        <div className="form-item">
          <label className="form-label">副标题<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <input
              className="form-input"
              placeholder="请输入副标题"
              value={form.subTitle}
              maxLength={40}
              onChange={(e) => updateField('subTitle', e.target.value.slice(0, 40))}
            />
            <span className="form-char-count">{form.subTitle.length}/40</span>
          </div>
        </div>

        <div className="form-item">
          <label className="form-label">内容简介<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <textarea
              className="form-textarea"
              placeholder="请输入内容简介"
              value={form.intro}
              maxLength={120}
              rows={3}
              onChange={(e) => updateField('intro', e.target.value.slice(0, 120))}
            />
            <span className="form-char-count textarea-count">{form.intro.length}/120</span>
          </div>
        </div>

        {/* 封面图 */}
        <div className="form-item form-item-top">
          <label className="form-label form-label-top">封面图<span className="required">*</span></label>
          <div className="form-content-full">
            <CoverUploadGroup form={form} updateField={updateField} />
          </div>
        </div>

        {/* 多图文封面图 */}
        <div className="form-item form-item-top">
          <label className="form-label form-label-multi">
            <span className="label-with-tag">
              多图文封面图
            </span>
            <span className="label-sub-text">有机会获得更多曝光</span>
          </label>
          <div className="form-content-full">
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
              <p className="multi-upload-desc">静态封面图（1-3张图），支持JPG/JPEG/PNG，文件小于10M。</p>
            </div>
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
              <p className="multi-upload-desc">静态文字图（1-3张图），支持JPG/JPEG/PNG，文件小于10M。</p>
            </div>
            <div className="multi-upload-item">
              <SingleImageUpload
                className="multi-box"
                value={form.dynamicCover}
                onChange={(file) => updateField('dynamicCover', file)}
                title="上传动态封面图"
                sizeText="尺寸：353*496px"
                accept="image/gif"
              />
              <p className="multi-upload-desc">动态封面图（1张），支持GIF，文件小于5M，3-6秒。</p>
            </div>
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
              <p className="multi-upload-desc">推荐素材图（1-3张图），支持JPG/JPEG/PNG，文件小于10M，查看素材规范</p>
            </div>
          </div>
        </div>

        {/* 内容类型 + 是否由 AIGC 生成 + AI创作声明 */}
        <ContentTypeSection
          form={form}
          updateField={updateField}
          albumForm={albumForm}
          updateAlbumField={updateAlbumField}
        />

        {/* 是否连续性剧集 */}
        <div className="form-item form-item-top">
          <label className="form-label">是否连续性剧集<span className="required">*</span></label>
          <div className="form-content-full">
            <div className="form-radio-group">
              <label className="form-radio-item">
                <input
                  type="radio"
                  name="isContinuous"
                  value="yes"
                  checked={form.isContinuous === 'yes'}
                  onChange={(e) => updateField('isContinuous', e.target.value)}
                />
                <span>是，连续性剧集</span>
              </label>
              <label className="form-radio-item">
                <input
                  type="radio"
                  name="isContinuous"
                  value="no"
                  checked={form.isContinuous === 'no'}
                  onChange={(e) => updateField('isContinuous', e.target.value)}
                />
                <span>否，非连续内容</span>
              </label>
            </div>
            <div className="form-hint-text mt-8">连续性剧集对应专辑，非连续内容对应合集。</div>
          </div>
        </div>

        {/* 专辑集数 */}
        <div className="form-item">
          <label className="form-label">专辑集数<span className="required">*</span></label>
          <div className="form-input-wrapper suffix-input-wrapper">
            <input
              className="form-input"
              value={form.episodesCount}
              onChange={(e) => updateField('episodesCount', e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="请输入"
            />
            <span className="input-suffix">集</span>
          </div>
        </div>

        {/* 题材类型 */}
        <div className="form-item">
          <label className="form-label">题材类型<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <select
              className="form-select"
              value={albumForm.subjectType}
              onChange={(e) => updateAlbumField('subjectType', e.target.value)}
            >
              <option value="">请选择</option>
              {SUBJECT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

    </div>
  )
}

// ===== 内容信息（第 2 步「合作及内容信息」的第二部分，专辑与合集共用）=====
// 关联话题：可参与的挑战赛活动（一个作品最多参与 MAX_TOPICS 个）
const TOPIC_OPTIONS = [
  '长征胜利90周年展播·第1期',
  '西游记重启西行·第1期',
  '三国演义乱世新棋局·第1期',
  'WorkRally灵感开拍·第1期',
  '红楼梦还能这样打开·第1期',
  '水浒传梁山新故事·第1期',
  '都市风云再起·第1期',
  '古装奇缘新编·第1期',
]
const MAX_TOPICS = 2

function ContentInfoSection({ albumForm, updateAlbumField, isContinuous = true }) {
  const topics = albumForm.topics || []
  const topicOptions = TOPIC_OPTIONS.filter((t) => !topics.includes(t))
  const remainTopics = Math.max(MAX_TOPICS - topics.length, 0)
  const toggleTopic = (topic) => {
    if (topics.includes(topic)) {
      updateAlbumField('topics', topics.filter((t) => t !== topic))
      return
    }
    if (topics.length >= MAX_TOPICS) return
    updateAlbumField('topics', [...topics, topic])
  }

  return (
    <div className="form-block-section">
      {/* 是否一次性上全集 */}
      <div className="form-item form-item-top">
        <label className="form-label">是否一次性上全集<span className="required">*</span></label>
        <div className="form-content-full">
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input
                type="radio"
                name="isCompleted"
                value="yes"
                checked={albumForm.isCompleted === 'yes'}
                onChange={(e) => updateAlbumField('isCompleted', e.target.value)}
              />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input
                type="radio"
                name="isCompleted"
                value="no"
                checked={albumForm.isCompleted === 'no'}
                onChange={(e) => updateAlbumField('isCompleted', e.target.value)}
              />
              <span>否</span>
            </label>
          </div>
          <div className="form-hint-text mt-8">
            如选“是”，需要一次性提交全集才能进审；如内容尚在连载中，请选“否”
          </div>
        </div>
      </div>

      {/* 单集时长（仅专辑，连续性剧集） */}
      {isContinuous && (
      <div className="form-item">
        <label className="form-label">单集时长<span className="required">*</span></label>
        <div className="form-input-wrapper suffix-input-wrapper">
          <input
            className="form-input"
            value={albumForm.episodeDuration}
            onChange={(e) => updateAlbumField('episodeDuration', e.target.value.replace(/\D/g, ''))}
            placeholder="请填写"
          />
          <span className="input-suffix">分钟</span>
        </div>
      </div>
      )}

      {/* 未成年人声明 */}
      <div className="form-item form-item-top">
        <label className="form-label form-label-top">可能影响未成年人身心健康创作声明</label>
        <div className="form-content-full">
          <label className="form-checkbox-label" style={{ marginTop: '9px' }}>
            <input
              type="checkbox"
              className="form-checkbox"
              checked={albumForm.minorConfirmed}
              onChange={(e) => updateAlbumField('minorConfirmed', e.target.checked)}
            />
            <span>未成年人请勿学习模仿</span>
          </label>
        </div>
      </div>

      {/* 关联话题 */}
      <div className="form-item form-item-top">
        <label className="form-label">关联话题</label>
        <div className="form-content-full">
          <div className="topic-picker__selected">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                className="topic-chip is-selected"
                onClick={() => toggleTopic(topic)}
              >
                # {topic}
              </button>
            ))}
            <span className="topic-picker__count">还可以添加{remainTopics}个话题</span>
          </div>
          <div className="topic-picker__options">
            {topicOptions.map((topic) => (
              <button
                key={topic}
                type="button"
                className={`topic-chip ${topics.length >= MAX_TOPICS ? 'is-disabled' : ''}`}
                onClick={() => toggleTopic(topic)}
              >
                # {topic}
              </button>
            ))}
            <a className="topic-picker__more">更多话题</a>
          </div>
          <div className="form-hint-text">一个作品仅可参与一个挑战赛活动，且参与后不可变更，请谨慎选择</div>
        </div>
      </div>
    </div>
  )
}

// ===== 专辑 / 合集：步骤 2 合作及内容信息 =====
function Step2Cooperation({ form, updateField, albumForm, updateAlbumField }) {
  const isContinuous = form.isContinuous === 'yes'
  // 非连续内容（合集）：合作性质不含「非独家首播」
  const coopNatureOptions = [
    { value: 'non-exclusive-play', title: '非独家播放', desc: '可在多平台观看' },
    ...(isContinuous
      ? [{ value: 'non-exclusive-premiere', title: '非独家首播', desc: '多平台间享有首次播放权' }]
      : []),
    { value: 'exclusive-play', title: '独家播放', desc: '仅在腾讯旗下平台播放' },
  ]

  // 切换到非连续内容时，若已选「非独家首播」则回退到「非独家播放」
  useEffect(() => {
    if (!isContinuous && form.cooperationNature === 'non-exclusive-premiere') {
      updateField('cooperationNature', 'non-exclusive-play')
    }
  }, [isContinuous, form.cooperationNature])

  return (
    <div className="form-section">
      <div className="form-block-section">
        <div className="section-header section-header-blue">
          <span className="section-line"></span>
          <span className="form-section-title" style={{ fontSize: '16px' }}>合作信息</span>
        </div>

        {/* 合作模式 */}
        <div className="sub-section-header">
          <span className="sub-section-dot"></span>
          <span className="sub-section-title">合作模式</span>
        </div>
        <CoopCardGroup
          label="分发平台"
          value={form.distributionPlatform}
          onChange={(v) => updateField('distributionPlatform', v)}
          options={[
            { value: 'hl', title: '仅火龙漫剧', desc: '仅授权火龙漫剧发布' },
            { value: 'both', title: '火龙漫剧+腾讯视频', desc: '授权腾讯旗下平台发布' },
            ...(isContinuous
              ? [{ value: 'tencent', title: '仅腾讯视频', desc: '仅授权腾讯视频发布' }]
              : []),
          ]}
        />
        <CoopCardGroup
          label="合作性质"
          value={form.cooperationNature}
          onChange={(v) => updateField('cooperationNature', v)}
          options={coopNatureOptions}
          hint={
            !isContinuous && form.cooperationNature === 'exclusive-play'
              ? '合集选择独家播放需按专辑标准补充「资质文件信息」与「发布配置」，已为你展开后续步骤。'
              : '最终结果以平台审核为准，提交并审核通过后视频不允许随意下架。'
          }
        />
        <CoopCardGroup
          label="火龙漫剧合作模式"
          value={form.huolongMode}
          onChange={(v) => updateField('huolongMode', v)}
          options={[{ value: 'free', title: '免费', desc: '用户可免费观看' }]}
        />
        <CoopCardGroup
          label="腾讯视频合作模式"
          value={form.tencentMode}
          onChange={(v) => updateField('tencentMode', v)}
          options={[
            { value: 'member', title: '会员分账', desc: '仅会员可免费观看' },
            { value: 'free', title: '免费', desc: '用户可免费观看' },
          ]}
          hint="与个人收益关联较大，请谨慎填写。"
        />

        {/* 合作协议信息 */}
        <div className="sub-section-header">
          <span className="sub-section-dot"></span>
          <span className="sub-section-title">合作协议信息</span>
        </div>
        <AuthAgreementFields form={form} updateField={updateField} />
      </div>
    </div>
  )
}

// “说明手册”提示行（与专辑发布页保持一致）
const CopyrightManual = ({ prompt }) => (
  <div className="cr-hint__note">
    具体标准请查看 <AskAssistant as="a" className="tip-link" prompt={prompt}>说明手册</AskAssistant>
  </div>
)

// ===== 专辑 5 步骤：步骤 3 资质文件信息 =====
function Step3Qualification({ albumForm, updateAlbumField }) {
  return (
    <div className="form-section">
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">资质文件信息</span>
          <AskAssistant
            as="a"
            className="section-tip-link"
            prompt="资质文件这一步我要准备什么？投资成本、备案号、备案文件分别有什么要求？"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-2px' }}>
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M7 6V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="7" cy="4" r="0.8" fill="currentColor" />
            </svg>
            资质文件准备指南
          </AskAssistant>
        </div>

        <div className="form-item">
          <label className="form-label">投资成本<span className="required">*</span></label>
          <div className="form-input-wrapper suffix-input-wrapper" style={{ width: '100%' }}>
            <input
              className="form-input"
              placeholder="请输入，不得少于1"
              value={albumForm.cost}
              onChange={(e) => updateAlbumField('cost', e.target.value.replace(/\D/g, ''))}
            />
            <span className="input-suffix">万元</span>
          </div>
        </div>

        <div className="form-item">
          <label className="form-label">
            是否有重点备案<span className="required">*</span>
            <AskAssistant as="a" className="label-help-link" prompt="什么是重点备案？我怎么判断我的作品要不要选'是'？">?</AskAssistant>
          </label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input
                type="radio"
                name="hasKeyRecord"
                value="yes"
                checked={albumForm.hasKeyRecord === 'yes'}
                onChange={(e) => updateAlbumField('hasKeyRecord', e.target.value)}
              />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input
                type="radio"
                name="hasKeyRecord"
                value="no"
                checked={albumForm.hasKeyRecord === 'no'}
                onChange={(e) => updateAlbumField('hasKeyRecord', e.target.value)}
              />
              <span>否</span>
            </label>
          </div>
        </div>

        <div className="form-item">
          <label className="form-label">上线备案号<span className="required">*</span></label>
          <div className="form-input-wrapper">
            <input
              className="form-input"
              placeholder="请填写"
              value={albumForm.recordNumber}
              onChange={(e) => updateAlbumField('recordNumber', e.target.value)}
            />
          </div>
        </div>

        <div className="form-item form-item-top">
          <label className="form-label">上线备案文件<span className="required">*</span></label>
          <div className="form-content-full">
            <FileUploadControl
              value={albumForm.recordFile}
              onChange={(file) => updateAlbumField('recordFile', file)}
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            />
            <div className="form-hint-text form-hint-orange mt-8">
              <span className="hint-icon"><HintIcon /></span>
              请上传以下二选一内容：发行许可截图、广电系统截图
            </div>
          </div>
        </div>

        <div className="form-item form-item-top">
          <label className="form-label">成本配置分析</label>
          <div className="form-content-full">
            <FileUploadControl
              value={albumForm.costFile}
              onChange={(file) => updateAlbumField('costFile', file)}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
            />
          </div>
        </div>

        {/* 是否为原始权利人 */}
        <div className="form-item">
          <label className="form-label">
            是否为原始权利人<span className="required">*</span>
            <AskAssistant
              as="a"
              className="label-help-link"
              prompt="什么是原始权利人？如何判断自己是否属于原始权利人？"
            >?</AskAssistant>
          </label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input
                type="radio"
                name="ownCopyright"
                value="yes"
                checked={albumForm.ownCopyright === 'yes'}
                onChange={(e) => updateAlbumField('ownCopyright', e.target.value)}
              />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input
                type="radio"
                name="ownCopyright"
                value="no"
                checked={albumForm.ownCopyright === 'no'}
                onChange={(e) => updateAlbumField('ownCopyright', e.target.value)}
              />
              <span>否</span>
            </label>
          </div>
        </div>

        {/* 版权证明文件（选填） */}
        <div className="form-item form-item-top">
          <label className="form-label" style={{ width: '140px', minWidth: '140px' }}>版权证明文件</label>
          <div className="form-content-full">
            <FileUploadControl
              value={albumForm.copyrightProofFile}
              onChange={(file) => updateAlbumField('copyrightProofFile', file)}
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.rar"
            />
            <div className="cr-hint mt-8">
              <div className="cr-hint__lead">
                可上传以下任一类证明材料（非必填，建议填写，发生纠纷时可作为强有力材料佐证版权归属）：
              </div>
              <div className="cr-hint__num">1. 作品登记证书：作品类别需为“视听作品”，明确您为著作权人</div>
              <div className="cr-hint__num">2. 可信任时间戳认证证书：扫码必须能扫出对应作品，若扫码内容受限，将无法佐证您有版权</div>
              <div className="cr-hint__num">
                3. 协议：清晰明确漫剧作品的权利归属，能够证明漫剧作品著作权 / 信息网络传播权归属于您方的《漫剧制作协议》/《合作协议》/承制方（相对方）盖章的《权利声明》；材料载明的著作权人或权利人，需要与对应漫剧的合同签约主体完全一致；合同中出现的片名，需要和实际合作内容片名完全一致
              </div>
              <CopyrightManual prompt="「版权证明文件」可上传哪几类证明材料？具体标准是什么？" />
            </div>
          </div>
        </div>

        {/* 不侵权承诺函 */}
        <div className="form-item form-item-top">
          <label className="form-label" style={{ width: '140px', minWidth: '140px' }}>
            不侵权承诺函<span className="required">*</span>
            <AskAssistant
              as="a"
              className="label-help-link"
              prompt="不侵权承诺函应该包含哪些内容？有没有模板可以下载？"
            >?</AskAssistant>
          </label>
          <div className="form-content-full">
            <FileUploadControl
              value={albumForm.nonInfringeLetter}
              onChange={(file) => updateAlbumField('nonInfringeLetter', file)}
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            />
            <div className="copyright-upload-desc mt-8">
              承诺作品不侵犯任何第三方合法权益，支持PDF/图片格式，文件小于10MB，请
              <AskAssistant
                as="a"
                className="tip-link"
                prompt="不侵权承诺函模板在哪里下载？填写时有哪些要求？"
              >下载模板</AskAssistant>
            </div>
          </div>
        </div>

        {/* 生成过程和工程文件截图 */}
        <div className="form-item form-item-top">
          <label className="form-label" style={{ width: '140px', minWidth: '140px' }}>
            生成过程和工程文件截图<span className="required">*</span>
          </label>
          <div className="form-content-full">
            <FileUploadControl
              value={albumForm.copyrightGenFile}
              onChange={(file) => updateAlbumField('copyrightGenFile', file)}
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.rar"
            />
            <div className="cr-hint mt-8">
              <div className="cr-hint__lead">根据内容制作过程是否有AI参与制作提供对应材料：</div>
              <div className="cr-hint__row">
                【AI参与制作必填】4张提示词记录或ai生成剧本截图+4张对应片段剪辑调整工程文件+所使用ai软件的权属协议
              </div>
              <div className="cr-hint__row">
                【无AI参与制作必填】4张素材展示截图/设计图/矢量图/剧本（四类任选一类）+4张对应片段剪辑调整工程文件
              </div>
              <div className="cr-hint__row">
                请提交jpg、jpeg、png格式图片，具体标准请查看
                <AskAssistant
                  as="a"
                  className="tip-link"
                  prompt="「生成过程和工程文件截图」的具体上传标准是什么？AI参与制作和无AI参与制作分别要准备哪些材料？"
                >说明手册</AskAssistant>
              </div>
            </div>
          </div>
        </div>

        {/* 是否由 IP 改编（与版权材料同属资质文件信息） */}
        <div className="form-item">
          <label className="form-label">是否由IP改编<span className="required">*</span></label>
          <div className="form-radio-group">
            <label className="form-radio-item">
              <input
                type="radio"
                name="isIpAdapted"
                value="yes"
                checked={albumForm.isIpAdapted === 'yes'}
                onChange={(e) => updateAlbumField('isIpAdapted', e.target.value)}
              />
              <span>是</span>
            </label>
            <label className="form-radio-item">
              <input
                type="radio"
                name="isIpAdapted"
                value="no"
                checked={albumForm.isIpAdapted === 'no'}
                onChange={(e) => updateAlbumField('isIpAdapted', e.target.value)}
              />
              <span>否</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}

// ===== 步骤 4 发布配置（专辑：排播设置 + 内容信息；合集：仅内容信息）=====
function Step4Publish({ form, albumForm, updateAlbumField }) {
  const isContinuous = form.isContinuous === 'yes'
  return (
    <div className="form-section">
      <div className="form-block-section">
        <div className="section-header section-header-blue">
          <span className="section-line"></span>
          <span className="form-section-title" style={{ fontSize: '16px' }}>发布配置</span>
        </div>

        {/* 排播设置（仅专辑，合集无排播） */}
        {isContinuous && (
        <>
        <div className="form-item">
          <label className="form-label">
            是否排播
            <span className="shell-help" title="开启后可设置每周固定时间更新">?</span>
          </label>
          <div className="form-radio-group">
            <button
              type="button"
              role="switch"
              aria-checked={albumForm.isScheduled === 'yes'}
              className={`shell-switch ${albumForm.isScheduled === 'yes' ? 'on' : ''}`}
              onClick={() => updateAlbumField('isScheduled', albumForm.isScheduled === 'yes' ? 'no' : 'yes')}
            >
              <span className="shell-switch-knob" />
            </button>
          </div>
        </div>
        {albumForm.isScheduled === 'yes' && (
          <div className="schedule-box">
            <div className="schedule-row">
              <span className="schedule-label"><span className="required">*</span>每周几</span>
              <div className="shell-multi-select-wrap">
                <MultiSelectDropdown
                  placeholder="请选择"
                  options={SCHEDULE_DAYS}
                  value={albumForm.scheduleDay}
                  onChange={(next) => updateAlbumField('scheduleDay', next)}
                />
              </div>
              <button
                type="button"
                className="shell-clear-link"
                onClick={() => updateAlbumField('scheduleDay', [])}
              >
                一键清空
              </button>
            </div>
            <div className="schedule-row">
              <span className="schedule-label"><span className="required">*</span>更新时间</span>
              <div className="shell-time-input-wrap">
                <input
                  type="time"
                  className="shell-time-input"
                  value={albumForm.scheduleTime}
                  onChange={(e) => updateAlbumField('scheduleTime', e.target.value)}
                  step="60"
                />
                <svg className="shell-time-icon" width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M7 4V7L9 8.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            <div className="schedule-row">
              <span className="schedule-label"><span className="required">*</span>每次更新</span>
              <div className="form-input-wrapper suffix-input-wrapper" style={{ width: 160 }}>
                <input
                  className="form-input"
                  value={albumForm.scheduleEps}
                  onChange={(e) => updateAlbumField('scheduleEps', e.target.value.replace(/\D/g, '').slice(0, 3))}
                  placeholder="1"
                />
                <span className="input-suffix">集</span>
              </div>
            </div>
          </div>
        )}
        </>
        )}
      </div>

      {/* 内容信息 */}
      <ContentInfoSection
        albumForm={albumForm}
        updateAlbumField={updateAlbumField}
        isContinuous={form.isContinuous === 'yes'}
      />
    </div>
  )
}

// ===== 上传视频（合集步骤 3 / 专辑步骤 5 共用）=====
function VideoUploadStep({ albumForm, updateAlbumField }) {
  return (
    <div className="form-section">
      <div className="form-block-section">
        <div className="section-header">
          <span className="section-dot"></span>
          <span className="form-section-title">上传视频</span>
        </div>
        <div className="form-item form-item-top">
          <label className="form-label">视频文件</label>
          <div className="form-content-full">
            <div className="file-upload-control">
              <label className="btn-upload-file upload-trigger">
                上传视频
                <input
                  className="upload-hidden-input"
                  type="file"
                  accept="video/mp4,video/quicktime"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || [])
                    if (files.length) {
                      updateAlbumField('videoFiles', [
                        ...albumForm.videoFiles,
                        ...files.map((f) => ({
                          id: `${Date.now()}-${f.name}`,
                          name: f.name,
                          size: f.size,
                        })),
                      ])
                    }
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
            <div className="form-hint-text mt-8" style={{ color: '#999' }}>
              支持 MP4 / MOV，单个文件不超过 2G；可分多次上传
            </div>
            {albumForm.videoFiles.length > 0 && (
              <ul className="uploaded-video-list">
                {albumForm.videoFiles.map((v) => (
                  <li key={v.id}>
                    <span className="uploaded-file-name">{v.name}</span>
                    <button
                      type="button"
                      onClick={() => updateAlbumField('videoFiles', albumForm.videoFiles.filter((x) => x.id !== v.id))}
                    >
                      移除
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ===== 共用组件 =====
// 多选下拉（每周几）
function MultiSelectDropdown({ placeholder, options, value, onChange }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const selected = Array.isArray(value) ? value : []

  useEffect(() => {
    if (!open) return undefined
    const handleClickOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const toggle = (option) => {
    onChange(
      selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option],
    )
  }

  return (
    <div className="shell-multi-select" ref={wrapRef}>
      <button type="button" className="shell-multi-select-trigger" onClick={() => setOpen((v) => !v)}>
        <span className={selected.length ? '' : 'placeholder'}>
          {selected.length ? selected.join('、') : placeholder}
        </span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M2 4L5 7L8 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="shell-multi-select-panel">
          {options.map((option) => (
            <label key={option} className="shell-multi-option">
              <input type="checkbox" checked={selected.includes(option)} onChange={() => toggle(option)} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

// 合作协议信息（授权时间 / 授权地区 / 授权权利）
function AuthAgreementFields({ form, updateField }) {
  const toggleRight = (value) => {
    const current = Array.isArray(form.authRights) ? form.authRights : []
    updateField('authRights', current.includes(value) ? current.filter((v) => v !== value) : [...current, value])
  }

  return (
    <>
      <div className="form-item form-item-top">
        <label className="form-label">授权时间<span className="required">*</span></label>
        <div className="form-content-full">
          <div className="form-radio-group">
            {AUTH_TIMES.map((t) => (
              <label className="form-radio-item" key={t.value}>
                <input
                  type="radio"
                  name="authTime"
                  value={t.value}
                  checked={form.authTime === t.value}
                  onChange={(e) => updateField('authTime', e.target.value)}
                />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="form-item form-item-top">
        <label className="form-label">授权地区<span className="required">*</span></label>
        <div className="form-content-full">
          <div className="form-radio-group">
            {AUTH_REGIONS.map((r) => (
              <label className="form-radio-item" key={r.value}>
                <input
                  type="radio"
                  name="authRegion"
                  value={r.value}
                  checked={form.authRegion === r.value}
                  onChange={(e) => updateField('authRegion', e.target.value)}
                />
                <span>{r.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="form-item form-item-top">
        <label className="form-label">授权权利<span className="required">*</span></label>
        <div className="form-content-full">
          <div className="auth-right-group">
            {AUTH_RIGHTS.map((r) => (
              <label className="auth-right-item" key={r.value}>
                <input
                  type="checkbox"
                  checked={(form.authRights || []).includes(r.value)}
                  onChange={() => toggleRight(r.value)}
                />
                <span>{r.label}</span>
                {r.value === 'infoNetwork' && (
                  <AskAssistant
                    as="a"
                    className="auth-right-info"
                    prompt="什么是信息网络传播权？它包含哪些权利范围？"
                  >
                    i
                  </AskAssistant>
                )}
              </label>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

// 合作模式卡片组（对齐专辑发布页 coop-card 样式）
function CoopCardGroup({ label, value, onChange, options, hint }) {
  return (
    <div className="form-item form-item-top">
      <label className="form-label">{label}<span className="required">*</span></label>
      <div className="form-content-full">
        <div className="coop-card-group">
          {options.map((option) => (
            <div
              key={option.value}
              className={`coop-card ${value === option.value ? 'active' : ''}`}
              onClick={() => onChange(option.value)}
            >
              <div className="coop-card-title">{option.title}</div>
              <div className="coop-card-desc">{option.desc}</div>
            </div>
          ))}
        </div>
        {hint && (
          <div className="form-hint-text form-hint-orange mt-8">
            <span className="hint-icon"><HintIcon /></span>
            {hint}
          </div>
        )}
      </div>
    </div>
  )
}

export default CreateShellPage
