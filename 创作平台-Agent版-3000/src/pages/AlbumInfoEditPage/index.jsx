import React, { useRef, useState } from 'react'
import './AlbumInfoEditPage.css'

const PAY_TYPES = [
  { key: 'single', label: '单点付费', desc: '用户需要付费可看' },
  { key: 'member', label: '会员分账', desc: '仅会员可免费观看' },
  { key: 'free', label: '免费', desc: '用户可免费观看' },
]

function AlbumInfoEditPage({ album, onBack, onSubmit }) {
  const [form, setForm] = useState({
    name: album?.title || '',
    subTitle: album?.subTitle || '',
    intro: album?.intro || '',
    payType: album?.payType || 'free',
  })
  const [landscape, setLandscape] = useState(
    album?.coverLandscape || album?.cover ? { url: album?.coverLandscape || album?.cover, name: '横版封面' } : null
  )
  const [portrait, setPortrait] = useState(
    album?.coverPortrait || album?.cover ? { url: album?.coverPortrait || album?.cover, name: '竖版封面' } : null
  )
  const [banner, setBanner] = useState(
    album?.coverBanner ? { url: album.coverBanner, name: '重磅推荐图' } : null
  )
  const [recommendImages, setRecommendImages] = useState([null, null])
  const [activeRecommendIndex, setActiveRecommendIndex] = useState(null)
  const [toast, setToast] = useState('')

  const landscapeRef = useRef(null)
  const portraitRef = useRef(null)
  const bannerRef = useRef(null)
  const recommendRef = useRef(null)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const pickCover = (event, setter, current) => {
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
    if (current?.url?.startsWith('blob:')) URL.revokeObjectURL(current.url)
    setter({ url: URL.createObjectURL(file), name: file.name })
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
    const item = { url: URL.createObjectURL(file), name: file.name }
    setRecommendImages((prev) => prev.map((value, index) => (index === activeRecommendIndex ? item : value)))
    setActiveRecommendIndex(null)
  }

  const handleSubmit = () => {
    if (!form.name.trim()) {
      showToast('请填写专辑名称')
      return
    }
    if (!landscape || !portrait) {
      showToast('请上传横版和竖版封面')
      return
    }
    if (onSubmit) {
      onSubmit({
        ...form,
        name: form.name.trim(),
        coverLandscape: landscape?.url,
        coverPortrait: portrait?.url,
        coverBanner: banner?.url,
        recommendImages: recommendImages.filter(Boolean).map((item) => item.url),
      })
    }
  }

  return (
    <div className="aie-page">
      {toast && <div className="aie-toast">{toast}</div>}

      <div className="aie-inner">
        <div className="aie-breadcrumb">
          <button type="button" onClick={onBack}>
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: '-1px' }}>
              <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            返回
          </button>
          <span>/</span>
          <strong>编辑专辑信息</strong>
        </div>

        <div className="aie-layout">
          <section className="aie-card">
            <div className="aie-section-head">
              <span className="aie-section-title">专辑资料</span>
              <button type="button" className="aie-section-link">创建优质专辑的一键建议</button>
            </div>

            <div className="aie-row">
              <div className="aie-label">
                专辑名称<em>*</em>
              </div>
              <div className="aie-content">
                <div className="aie-input-wrap">
                  <input
                    value={form.name}
                    maxLength={15}
                    onChange={(event) => update('name', event.target.value)}
                  />
                  <span>{form.name.length}/15</span>
                </div>
              </div>
            </div>

            <div className="aie-row">
              <div className="aie-label">
                副标题<em>*</em>
              </div>
              <div className="aie-content">
                <div className="aie-input-wrap">
                  <input
                    value={form.subTitle}
                    maxLength={20}
                    onChange={(event) => update('subTitle', event.target.value)}
                  />
                  <span>{form.subTitle.length}/20</span>
                </div>
                <p className="aie-hint aie-hint-link">
                  副标题信息展示效果<a href="#" onClick={(e) => e.preventDefault()}>查看示例</a>
                </p>
              </div>
            </div>

            <div className="aie-row">
              <div className="aie-label">内容简介</div>
              <div className="aie-content">
                <div className="aie-textarea-wrap">
                  <textarea
                    rows={3}
                    maxLength={120}
                    placeholder="请填写内容简介"
                    value={form.intro}
                    onChange={(event) => update('intro', event.target.value)}
                  />
                  <span>{form.intro.length}/120</span>
                </div>
              </div>
            </div>

            <div className="aie-row">
              <div className="aie-label">
                封面图<em>*</em>
              </div>
              <div className="aie-content">
                <div className="aie-cover-row">
                  <div className="aie-cover aie-cover-landscape">
                    {landscape ? (
                      <div className="aie-cover-preview">
                        <img src={landscape.url} alt={landscape.name} />
                        <button type="button" onClick={() => landscapeRef.current?.click()}>替换封面</button>
                      </div>
                    ) : (
                      <button type="button" className="aie-cover-trigger" onClick={() => landscapeRef.current?.click()}>
                        <PlusIcon />
                        <span>上传横版图片</span>
                        <em>尺寸：1920*1080px</em>
                      </button>
                    )}
                  </div>
                  <div className="aie-cover aie-cover-portrait">
                    {portrait ? (
                      <div className="aie-cover-preview">
                        <img src={portrait.url} alt={portrait.name} />
                        <button type="button" onClick={() => portraitRef.current?.click()}>替换封面</button>
                      </div>
                    ) : (
                      <button type="button" className="aie-cover-trigger" onClick={() => portraitRef.current?.click()}>
                        <span className="aie-cover-need">待补传</span>
                        <PlusIcon />
                        <span>上传竖版图片</span>
                        <em>尺寸：770*1080px</em>
                      </button>
                    )}
                  </div>
                </div>
                <p className="aie-hint">
                  文件支持JPG/JPEG/PNG，文件小于 10M，
                  <a href="#" className="aie-spec-link" onClick={(e) => e.preventDefault()}>点击查看素材规范</a>
                </p>
                <input ref={landscapeRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                  onChange={(event) => pickCover(event, setLandscape, landscape)} />
                <input ref={portraitRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                  onChange={(event) => pickCover(event, setPortrait, portrait)} />
                <input ref={bannerRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                  onChange={(event) => pickCover(event, setBanner, banner)} />
              </div>
            </div>

            {/* 推荐素材图（选填） */}
            <div className="aie-row">
              <div className="aie-label aie-label-recommend">
                <span className="aie-label-text">
                  推荐素材图
                  <span className="aie-recommend-badge">推荐</span>
                </span>
                <p className="aie-label-sub">有机会获得更多曝光</p>
              </div>
              <div className="aie-content">
                <div className="aie-cover-row">
                  <div className="aie-cover aie-cover-banner">
                    {banner ? (
                      <div className="aie-cover-preview">
                        <img src={banner.url} alt={banner.name} />
                        <button type="button" onClick={() => bannerRef.current?.click()}>替换封面</button>
                      </div>
                    ) : (
                      <button type="button" className="aie-cover-trigger" onClick={() => bannerRef.current?.click()}>
                        <PlusIcon />
                        <span>上传推荐素材图</span>
                        <em>尺寸：1920*1176px</em>
                      </button>
                    )}
                  </div>
                  {recommendImages.map((image, index) => (
                    <div className="aie-cover aie-cover-recommend" key={index}>
                      {image ? (
                        <div className="aie-cover-preview">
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
                          className="aie-cover-trigger aie-cover-trigger-recommend"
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
                <p className="aie-spec-line">
                  至少上传1张推荐素材图，文件支持JPG/JPEG/PNG，文件小于 10M，
                  <a href="#" className="aie-spec-link" onClick={(e) => e.preventDefault()}>点击查看素材规范</a>
                </p>
                <p className="aie-encourage">补传素材推荐图有机会获得更多曝光与推荐流量</p>
                <input ref={recommendRef} type="file" accept="image/png,image/jpeg,image/jpg" hidden
                  onChange={pickRecommendImage} />
              </div>
            </div>

            <div className="aie-row">
              <div className="aie-label">
                付费类型<em>*</em>
              </div>
              <div className="aie-content">
                <div className="aie-pay-row">
                  {PAY_TYPES.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`aie-pay-card ${form.payType === item.key ? 'active' : ''}`}
                      onClick={() => update('payType', item.key)}
                    >
                      <strong>{item.label}</strong>
                      <span>{item.desc}</span>
                    </button>
                  ))}
                </div>
                <div className="aie-pay-tip">
                  <p>
                    <i className="aie-tip-icon">i</i>
                    个人自媒体账号投稿，请谨慎填写，
                    <a href="#" onClick={(e) => e.preventDefault()}>查看三种付费类型示例</a>
                  </p>
                  <p>选择会员分账/免费付费类型后，则可以在后续上传视频时设置该视频是免费或仅会员可看</p>
                  <p>体载内容暂不支持单点付费类型</p>
                </div>
              </div>
            </div>
          </section>

          <aside className="aie-side">
            <div className="aie-side-tabs">
              <span className="active">精选官</span>
              <span>详情页</span>
              <span>推荐页</span>
            </div>
            <div className="aie-phone">
              <div className="aie-phone-cover">
                {portrait ? <img src={portrait.url} alt="" /> : <span>封面预览</span>}
                <div className="aie-phone-title">
                  <strong>{form.name || '专辑名称'}</strong>
                  <em>{form.subTitle || '副标题信息'}</em>
                </div>
              </div>
              <div className="aie-phone-lines">
                <i /><i /><i />
              </div>
            </div>
            <div className="aie-phone aie-phone-sub">
              <div className="aie-phone-lines">
                <i /><i /><i /><i />
              </div>
            </div>
          </aside>
        </div>

        <div className="aie-footer">
          <button type="button" className="aie-btn" onClick={onBack}>取消</button>
          <button type="button" className="aie-btn primary" onClick={handleSubmit}>提交并添加视频</button>
        </div>
      </div>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M9 3.6v10.8M3.6 9h10.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export default AlbumInfoEditPage
