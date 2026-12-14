import React, { useEffect, useState } from 'react'
import './CollectionPage.css'
import { DEMO_ALLOW_INCOMPLETE_NEXT } from '../../config/demoFlags'

const steps = [
  { id: 1, label: '填写专辑信息' },
  { id: 2, label: '上传视频' },
]

const initialForm = {
  title: '',
  subTitle: '',
  isComic: 'yes',
  intro: '',
  coverLandscape: null,
  coverPortrait: null,
  payType: 'free', // 'single' | 'member' | 'free'
}

const DRAFT_KEY = 'collection_draft'

function formatTime(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function CollectionPage() {
  const [currentStep, setCurrentStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState([])
  const [form, setForm] = useState(initialForm)
  const [resumeVisible, setResumeVisible] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (title, msg) => {
    setToast({ title, msg })
    setTimeout(() => setToast(null), 3500)
  }

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  // 读取草稿
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const { meta, form: savedForm } = JSON.parse(raw)
        if (savedForm) {
          setForm(savedForm)
          setResumeVisible(true)
        }
      }
    } catch (e) {}
  }, [])

  // 校验第一步
  const validateStep1 = () => {
    if (!form.title.trim()) {
      showToast('专辑信息未填写完整', '请填写专辑名称。')
      return false
    }
    if (!form.subTitle.trim()) {
      showToast('专辑信息未填写完整', '请填写副标题。')
      return false
    }
    if (form.subTitle.length < 6) {
      showToast('副标题字数不足', '副标题需 6-20 字。')
      return false
    }
    if (!form.coverLandscape) {
      showToast('专辑信息未填写完整', '请上传横版封面图。')
      return false
    }
    if (!form.coverPortrait) {
      showToast('专辑信息未填写完整', '请上传竖版封面图。')
      return false
    }
    return true
  }

  const handleNext = () => {
    if (currentStep === 1) {
      // 演示模式：不校验必填项，未填完也能从专辑信息直接进入上传视频
      if (!DEMO_ALLOW_INCOMPLETE_NEXT && !validateStep1()) return
      setCompletedSteps((prev) => Array.from(new Set([...prev, 1])).sort())
      setCurrentStep(2)
      return
    }
    // 提交
    showToast('提交成功', '合集已提交审核。')
  }

  const handleSaveDraft = () => {
    const meta = {
      savedAt: formatTime(new Date()),
      currentStep,
      stepLabel: steps.find((s) => s.id === currentStep)?.label || `第 ${currentStep} 步`,
    }
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ meta, form }))
    } catch (e) {}
    setResumeVisible(true)
  }

  const handleStepClick = (stepId) => {
    if (stepId === 1) {
      setCurrentStep(1)
      return
    }
    if (stepId === 2) {
      // 演示模式：不校验必填项，允许直接跳到上传视频
      if (!DEMO_ALLOW_INCOMPLETE_NEXT && !validateStep1()) return
      setCompletedSteps((prev) => Array.from(new Set([...prev, 1])).sort())
      setCurrentStep(2)
    }
  }

  const savedDraftMeta = (() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY)
      if (raw) return JSON.parse(raw).meta
    } catch (e) {}
    return null
  })()

  return (
    <div className="collection-page">
      {/* Toast */}
      {toast && (
        <div className="up-toast show">
          <span className="up-toast-icon">!</span>
          <div className="up-toast-body">
            <div className="up-toast-title">{toast.title}</div>
            <div className="up-toast-msg">{toast.msg}</div>
          </div>
        </div>
      )}

      {/* 面包屑 */}
      <div className="upload-breadcrumb">
        <span className="breadcrumb-back">
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-1px' }}>
            <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          返回
        </span>
        <span className="breadcrumb-sep">/</span>
        <span className="breadcrumb-current">发布合集</span>
      </div>

      {/* 续填提醒 */}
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

      {/* 步骤条 */}
      <div className="steps-bar">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <div
              className={`step-item ${currentStep === step.id ? 'active' : ''} ${completedSteps.includes(step.id) ? 'done' : ''}`}
              onClick={() => handleStepClick(step.id)}
              style={{ cursor: 'pointer' }}
            >
              <div className="step-number">
                {completedSteps.includes(step.id) && currentStep !== step.id ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M3 7L6 10L11 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  step.id
                )}
              </div>
              <span className="step-label">{step.label}</span>
            </div>
            {index < steps.length - 1 && (
              <div className={`step-line ${completedSteps.includes(step.id) ? 'done' : ''}`}></div>
            )}
          </React.Fragment>
        ))}
      </div>

      {currentStep === 1 ? (
        <div className="collection-layout">
          {/* 左侧表单 */}
          <div className="collection-form">
            <div className="collection-section">
              <div className="collection-section-header">
                <span className="collection-section-dot"></span>
                <span className="collection-section-title">专辑资料</span>
                <a href="#" className="collection-tip-link">创建优质专辑的一些建议</a>
              </div>

              {/* 专辑名称 */}
              <div className="collection-form-item">
                <label className="collection-label">
                  专辑名称<span className="required">*</span>
                </label>
                <div className="collection-input-wrap">
                  <input
                    type="text"
                    className="collection-input"
                    placeholder="请简短概括您的专辑主题，精彩的标题能让更多人看到"
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value.slice(0, 15))}
                  />
                  <span className="collection-char-count">{form.title.length}/15</span>
                </div>
              </div>

              {/* 副标题 */}
              <div className="collection-form-item">
                <label className="collection-label">
                  副标题<span className="required">*</span>
                </label>
                <div className="collection-input-wrap">
                  <input
                    type="text"
                    className="collection-input"
                    placeholder="请输入副标题，字数6-20字"
                    value={form.subTitle}
                    onChange={(e) => updateField('subTitle', e.target.value.slice(0, 20))}
                  />
                  <span className="collection-char-count">{form.subTitle.length}/20</span>
                </div>
                <a href="#" className="collection-sub-tip">副标题展示效果查看示例</a>
              </div>

              {/* 内容是否为漫剧 */}
              <div className="collection-form-item">
                <label className="collection-label">
                  内容是否为漫剧<span className="required">*</span>
                </label>
                <div className="collection-radio-group">
                  <label className="collection-radio">
                    <input
                      type="radio"
                      name="isComic"
                      checked={form.isComic === 'yes'}
                      onChange={() => updateField('isComic', 'yes')}
                    />
                    <span>是</span>
                  </label>
                  <label className="collection-radio">
                    <input
                      type="radio"
                      name="isComic"
                      checked={form.isComic === 'no'}
                      onChange={() => updateField('isComic', 'no')}
                    />
                    <span>否</span>
                  </label>
                </div>
              </div>

              {/* 内容简介 */}
              <div className="collection-form-item">
                <label className="collection-label">内容简介</label>
                <div className="collection-input-wrap">
                  <textarea
                    className="collection-textarea"
                    placeholder="请填写内容简介"
                    value={form.intro}
                    onChange={(e) => updateField('intro', e.target.value.slice(0, 120))}
                  />
                  <span className="collection-char-count">{form.intro.length}/120</span>
                </div>
              </div>

              {/* 封面图 */}
              <div className="collection-form-item">
                <label className="collection-label">
                  封面图<span className="required">*</span>
                </label>
                <div className="collection-cover-group">
                  <div
                    className={`collection-cover-box ${form.coverLandscape ? 'has-image' : ''}`}
                    onClick={() => updateField('coverLandscape', form.coverLandscape ? null : 'landscape-demo')}
                  >
                    {form.coverLandscape ? (
                      <div className="collection-cover-preview">横版封面已上传</div>
                    ) : (
                      <>
                        <div className="collection-cover-plus">+</div>
                        <div className="collection-cover-text">上传横版图片</div>
                        <div className="collection-cover-size">尺寸：1920*1080px</div>
                      </>
                    )}
                  </div>
                  <div
                    className={`collection-cover-box ${form.coverPortrait ? 'has-image' : ''}`}
                    onClick={() => updateField('coverPortrait', form.coverPortrait ? null : 'portrait-demo')}
                  >
                    {form.coverPortrait ? (
                      <div className="collection-cover-preview">竖版封面已上传</div>
                    ) : (
                      <>
                        <div className="collection-cover-plus">+</div>
                        <div className="collection-cover-text">上传竖版图片</div>
                        <div className="collection-cover-size">尺寸：770*1080px</div>
                      </>
                    )}
                  </div>
                </div>
                <div className="collection-cover-tip">文件支持JPG/JPEG/PNG，文件小于10M</div>
              </div>

              {/* 付费类型 */}
              <div className="collection-form-item">
                <label className="collection-label">
                  付费类型<span className="required">*</span>
                </label>
                <div className="collection-pay-group">
                  <div
                    className={`collection-pay-card ${form.payType === 'single' ? 'active' : ''}`}
                    onClick={() => updateField('payType', 'single')}
                  >
                    <div className="collection-pay-title">单点付费</div>
                    <div className="collection-pay-desc">用户需要付费观看</div>
                  </div>
                  <div
                    className={`collection-pay-card ${form.payType === 'member' ? 'active' : ''}`}
                    onClick={() => updateField('payType', 'member')}
                  >
                    <div className="collection-pay-title">会员分账</div>
                    <div className="collection-pay-desc">仅会员可免费观看</div>
                  </div>
                  <div
                    className={`collection-pay-card ${form.payType === 'free' ? 'active' : ''}`}
                    onClick={() => updateField('payType', 'free')}
                  >
                    <div className="collection-pay-title">免费</div>
                    <div className="collection-pay-desc">用户可免费观看</div>
                  </div>
                </div>
                <div className="collection-pay-tip">
                  与个人收益关联较大，请谨慎填写。<a href="#" className="collection-tip-link">查看三种付费类型说明</a>
                </div>
                <div className="collection-pay-desc-text">
                  选择会员分账/免费付费类型后，您可以在后续上传视频时控制该视频是免费或仅会员可见；单点付费类型暂不支持单点付费专辑。
                </div>
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="collection-footer">
              <button className="collection-btn collection-btn-cancel">取消</button>
              <button className="collection-btn collection-btn-draft" onClick={handleSaveDraft}>保存草稿</button>
              <button className="collection-btn collection-btn-submit" onClick={handleNext}>
                提交并添加视频
              </button>
            </div>
          </div>

          {/* 右侧预览 */}
          <div className="collection-preview">
            <div className="collection-preview-tabs">
              <span className="collection-preview-tab active">精选页</span>
              <span className="collection-preview-tab">详情页</span>
              <span className="collection-preview-tab">推荐页</span>
            </div>
            <div className="collection-phone">
              <div className="collection-phone-screen">
                <div className="collection-phone-cover">横版封面图</div>
                <div className="collection-phone-info">
                  <div className="collection-phone-title">{form.title || '专辑名称'}</div>
                  <div className="collection-phone-sub">{form.subTitle || '专辑副标题'}</div>
                </div>
                <div className="collection-phone-body">
                  <div className="collection-phone-tab">今天更新</div>
                  <div className="collection-phone-card"></div>
                  <div className="collection-phone-card"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="collection-upload-step">
          <div className="collection-upload-empty">
            <div className="collection-upload-title">上传视频</div>
            <div className="collection-upload-desc">合集视频上传功能开发中，敬请期待</div>
            <button className="collection-btn collection-btn-cancel" onClick={() => setCurrentStep(1)}>
              返回上一步
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CollectionPage
