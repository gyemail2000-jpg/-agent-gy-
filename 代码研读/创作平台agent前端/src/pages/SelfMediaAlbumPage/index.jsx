import React, { useRef, useState } from 'react'
import './SelfMediaAlbumPage.css'

const PAY_TYPES = [
  { key: 'single', label: '单点付费', desc: '用户单集付费观看' },
  { key: 'share', label: '按次分账', desc: '可参与分账收益' },
  { key: 'free', label: '免费', desc: '用户免费观看' },
]

function SelfMediaAlbumPage({ onBack, onPublish }) {
  const [form, setForm] = useState({
    name: '',
    subTitle: '',
    original: 'yes',
    intro: '',
    payType: 'free',
    contentType: 'drama',
  })
  const [coverLandscape, setCoverLandscape] = useState(null)
  const [coverPortrait, setCoverPortrait] = useState(null)
  const [coverBanner, setCoverBanner] = useState(null)
  const [recommendImages, setRecommendImages] = useState([null, null])
  const [toast, setToast] = useState('')

  const landscapeRef = useRef(null)
  const portraitRef = useRef(null)
  const bannerRef = useRef(null)
  const recommendRef = useRef(null)
  const [activeRecommendIndex, setActiveRecommendIndex] = useState(null)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const pickCover = (event, setter) => {
    const file = (event.target.files || [])[0]
    event.target.value = ''
    if (!file) return
    if (!/\.(png|jpe?g)$/i.test(file.name)) {
      showToast('仅支持 JPG / JPEG / PNG 格式的图片')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('图片大小需小于 10M')
      return
    }
    setter({ name: file.name, url: URL.createObjectURL(file) })
  }

  const pickRecommendImage = (event) => {
    const file = (event.target.files || [])[0]
    event.target.value = ''
    if (!file || activeRecommendIndex === null) return
    if (!/\.(png|jpe?g)$/i.test(file.name)) {
      showToast('仅支持 JPG / JPEG / PNG 格式的图片')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('图片大小需小于 10M')
      return
    }
    const item = { name: file.name, url: URL.createObjectURL(file) }
    setRecommendImages((prev) => prev.map((value, index) => (index === activeRecommendIndex ? item : value)))
    setActiveRecommendIndex(null)
  }

  const handleSaveDraft = () => showToast('草稿已保存')

  const handlePublish = () => {
    if (!form.name.trim()) {
      showToast('请填写专辑名称')
      return
    }
    if (!coverLandscape || !coverPortrait) {
      showToast('请上传横版和竖版封面')
      return
    }
    if (!recommendImages.some(Boolean)) {
      showToast('请至少上传1张推荐素材图')
      return
    }
    showToast('自媒体专辑已提交，正在跳转添加视频')
    setTimeout(() => {
      if (onPublish) onPublish(form)
    }, 800)
  }

  return (
    <div className="sma-page">
      {toast && <div className="sma-toast">{toast}</div>}

      <div className="sma-inner">
        <div className="sma-page-title">发布作品</div>

        <div className="sma-tabs">
          <button type="button" className="sma-tab" onClick={onBack}>短剧集</button>
          <button type="button" className="sma-tab active">自媒体专辑</button>
          <button type="button" className="sma-tab" onClick={() => showToast('短剧发布暂未开放')}>短剧</button>
        </div>

        <div className="sma-layout">
          <div className="sma-main">
            <div className="sma-notice">
              <InfoIcon />
              检测到您已有 3 部已上架的自媒体专辑，新建专辑可继续沉淀主题，建议持续维护与更新专辑，积累更稳定的用户池，从而获得更稳定的分账收益。
            </div>
            <div className="sma-notice">
              <InfoIcon />
              自建内容请前往创作台（火龙漫剧）上传
            </div>

            {/* 专辑资料 */}
            <section className="sma-section">
              <div className="sma-section-head">
                <span className="sma-section-title">专辑资料</span>
                <button type="button" className="sma-section-link">创建付费专辑的一键建议</button>
              </div>

              <div className="sma-row">
                <div className="sma-label">
                  专辑名称<em>*</em>
                </div>
                <div className="sma-content">
                  <div className="sma-input-wrap">
                    <input
                      value={form.name}
                      maxLength={15}
                      placeholder="请填写您选定的专辑主题，取有吸引力的标题让更多人看到"
                      onChange={(event) => update('name', event.target.value)}
                    />
                    <span>{form.name.length}/15</span>
                  </div>
                </div>
              </div>

              <div className="sma-row">
                <div className="sma-label">
                  新副标题
                </div>
                <div className="sma-content">
                  <div className="sma-input-wrap">
                    <input
                      value={form.subTitle}
                      maxLength={20}
                      placeholder="请输入副标题，字数在20字"
                      onChange={(event) => update('subTitle', event.target.value)}
                    />
                    <span>{form.subTitle.length}/20</span>
                  </div>
                  <p className="sma-hint">副标题信息更吸引观众</p>
                </div>
              </div>

              <div className="sma-row">
                <div className="sma-label">
                  内容是否为原创<em>*</em>
                </div>
                <div className="sma-content sma-radio-group">
                  {[
                    { key: 'yes', label: '是' },
                    { key: 'no', label: '否' },
                  ].map((item) => (
                    <label key={item.key} className="sma-radio">
                      <input
                        type="radio"
                        name="original"
                        checked={form.original === item.key}
                        onChange={() => update('original', item.key)}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="sma-row">
                <div className="sma-label">内容简介</div>
                <div className="sma-content">
                  <div className="sma-textarea-wrap">
                    <textarea
                      rows={4}
                      maxLength={120}
                      placeholder="请填写内容简介"
                      value={form.intro}
                      onChange={(event) => update('intro', event.target.value)}
                    />
                    <span>{form.intro.length}/120</span>
                  </div>
                </div>
              </div>

              <div className="sma-row">
                <div className="sma-label">
                  封面图<em>*</em>
                </div>
                <div className="sma-content">
                  <div className="sma-cover-row">
                    <div className="sma-cover-box sma-cover-landscape">
                      {coverLandscape ? (
                        <div className="sma-cover-preview">
                          <img src={coverLandscape.url} alt={coverLandscape.name} />
                          <button type="button" onClick={() => setCoverLandscape(null)}>删除</button>
                        </div>
                      ) : (
                        <button type="button" className="sma-cover-trigger" onClick={() => landscapeRef.current?.click()}>
                          <PlusIcon />
                          <span>上传横版图片</span>
                          <em>尺寸：1920*1080px</em>
                        </button>
                      )}
                    </div>
                    <div className="sma-cover-box sma-cover-portrait">
                      {coverPortrait ? (
                        <div className="sma-cover-preview">
                          <img src={coverPortrait.url} alt={coverPortrait.name} />
                          <button type="button" onClick={() => setCoverPortrait(null)}>删除</button>
                        </div>
                      ) : (
                        <button type="button" className="sma-cover-trigger" onClick={() => portraitRef.current?.click()}>
                          <PlusIcon />
                          <span>上传竖版图片</span>
                          <em>尺寸：770*1080px</em>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="sma-hint">
                    至少上传1张推荐素材图，文件支持JPG/JPEG/PNG，文件小于 10M，
                    <a href="#" className="sma-spec-link" onClick={(e) => e.preventDefault()}>点击查看素材规范</a>
                  </p>

                  <input ref={bannerRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                    onChange={(event) => pickCover(event, setCoverBanner)} />
                  <input ref={landscapeRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                    onChange={(event) => pickCover(event, setCoverLandscape)} />
                  <input ref={portraitRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                    onChange={(event) => pickCover(event, setCoverPortrait)} />
                </div>
              </div>

              {/* 推荐素材图（选填） */}
              <div className="sma-row">
                <div className="sma-label">
                  推荐素材图<em>*</em>
                  <span className="sma-recommend-badge">推荐</span>
                  <p className="sma-recommend-hint">有机会获得更多曝光</p>
                </div>
                <div className="sma-content">
                  <div className="sma-cover-row sma-cover-row-recommend">
                    <div className="sma-cover-box sma-cover-banner">
                      {coverBanner ? (
                        <div className="sma-cover-preview">
                          <img src={coverBanner.url} alt={coverBanner.name} />
                          <button type="button" onClick={() => setCoverBanner(null)}>删除</button>
                        </div>
                      ) : (
                        <button type="button" className="sma-cover-trigger" onClick={() => bannerRef.current?.click()}>
                          <PlusIcon />
                          <span>上传推荐素材图</span>
                          <em>尺寸：1920*1176px</em>
                        </button>
                      )}
                    </div>
                    {recommendImages.map((image, index) => (
                      <div className="sma-cover-box sma-cover-banner" key={index}>
                        {image ? (
                          <div className="sma-cover-preview">
                            <img src={image.url} alt={image.name} />
                            <button
                              type="button"
                              onClick={() =>
                                setRecommendImages((prev) => prev.map((value, itemIndex) => (itemIndex === index ? null : value)))
                              }
                            >
                              删除
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="sma-cover-trigger"
                            onClick={() => {
                              setActiveRecommendIndex(index)
                              recommendRef.current?.click()
                            }}
                          >
                            <PlusIcon />
                            <span>上传推荐素材图</span>
                            <em>尺寸：1920*1176px</em>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="sma-hint">
                    至少上传1张推荐素材图，文件支持JPG/JPEG/PNG，文件小于 10M，
                    <a href="#" className="sma-spec-link" onClick={(e) => e.preventDefault()}>点击查看素材规范</a>
                  </p>
                  <input ref={recommendRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                    onChange={pickRecommendImage} />
                </div>
              </div>

              <div className="sma-row">
                <div className="sma-label">
                  付费类型<em>*</em>
                </div>
                <div className="sma-content">
                  <div className="sma-pay-row">
                    {PAY_TYPES.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className={`sma-pay-card ${form.payType === item.key ? 'active' : ''}`}
                        onClick={() => update('payType', item.key)}
                      >
                        <strong>{item.label}</strong>
                        <span>{item.desc}</span>
                      </button>
                    ))}
                  </div>
                  <p className="sma-warn">
                    付费专辑需完成“媒体开放平台”的资质审核后才可发布，请在发布前完成相关资质与授权链路，否则将影响审核与结算。
                  </p>
                </div>
              </div>
            </section>

            {/* 内容信息 */}
            <section className="sma-section">
              <div className="sma-section-head">
                <span className="sma-section-title">内容信息</span>
              </div>
              <div className="sma-row">
                <div className="sma-label">
                  内容类型<em>*</em>
                </div>
                <div className="sma-content sma-radio-group">
                  {[
                    { key: 'drama', label: '短剧' },
                    { key: 'other', label: '其他' },
                  ].map((item) => (
                    <label key={item.key} className="sma-radio">
                      <input
                        type="radio"
                        name="contentType"
                        checked={form.contentType === item.key}
                        onChange={() => update('contentType', item.key)}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* 右侧预览 */}
          <aside className="sma-side">
            <div className="sma-side-nav">
              <button type="button" className="sma-side-tab active">专辑资料</button>
              <button type="button" className="sma-side-tab">内容信息</button>
            </div>
            <div className="sma-preview">
              <div className="sma-preview-tabs">
                <span className="active">精选官</span>
                <span>创作者</span>
                <span>榜单</span>
              </div>
              <div className="sma-phone">
                <div className="sma-phone-cover">
                  {coverPortrait ? (
                    <img src={coverPortrait.url} alt="" />
                  ) : (
                    <span>更美好的事，从这一刻开始</span>
                  )}
                </div>
                <div className="sma-phone-title">{form.name || '专辑名称'}</div>
                <div className="sma-phone-sub">{form.subTitle || '副标题信息更吸引观众'}</div>
                <div className="sma-phone-lines">
                  <i /><i /><i />
                </div>
              </div>
            </div>
          </aside>
        </div>

        <div className="sma-footer">
          <button type="button" className="sma-btn" onClick={onBack}>取消</button>
          <button type="button" className="sma-btn" onClick={handleSaveDraft}>保存草稿</button>
          <button type="button" className="sma-btn primary" onClick={handlePublish}>发布并添加视频</button>
        </div>
      </div>
    </div>
  )
}

function InfoIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.6" stroke="currentColor" strokeWidth="1.1" />
      <path d="M7 6.2v3.1" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="7" cy="4.4" r=".6" fill="currentColor" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 4.4v11.2M4.4 10h11.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export default SelfMediaAlbumPage
