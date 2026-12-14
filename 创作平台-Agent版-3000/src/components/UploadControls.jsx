import React from 'react'

// 上传相关通用展示/控件，供各发布页面复用（UploadPage、CreateShellPage 等）

export const formatFileSize = (size = 0) => {
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(2)}MB`
  if (size >= 1024) return `${(size / 1024).toFixed(1)}KB`
  return `${size}B`
}

export const createUploadItem = (file) => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  name: file.name,
  size: file.size,
  type: file.type,
  url: URL.createObjectURL(file),
})

export const getFileBaseName = (name = '') => name.replace(/\.[^/.]+$/, '') || name

export function UploadFileSummary({ file, onRemove }) {
  if (!file) return null
  return (
    <div className="uploaded-file-card">
      <span className="uploaded-file-name" title={file.name}>{file.name}</span>
      <span className="uploaded-file-size">{formatFileSize(file.size)}</span>
      <button type="button" onClick={onRemove}>移除</button>
    </div>
  )
}

export function FileUploadControl({ value, onChange, accept, buttonText = '上传文件' }) {
  return (
    <div className="file-upload-control">
      <label className="btn-upload-file upload-trigger">
        {value ? '重新上传' : buttonText}
        <input
          className="upload-hidden-input"
          type="file"
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onChange(createUploadItem(file))
            e.target.value = ''
          }}
        />
      </label>
      <UploadFileSummary file={value} onRemove={() => onChange(null)} />
    </div>
  )
}

export function SingleImageUpload({ value, onChange, className, title, sizeText, accept = 'image/*', children }) {
  return (
    <label className={`${className} upload-image-box ${value ? 'has-file' : ''}`}>
      <input
        className="upload-hidden-input"
        type="file"
        accept={accept}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onChange(createUploadItem(file))
          e.target.value = ''
        }}
      />
      {children}
      {value ? (
        <>
          <img className="upload-preview-img" src={value.url} alt={value.name} />
          <div className="upload-image-mask">
            <strong>{value.name}</strong>
            <span>{value.size > 0 ? `${formatFileSize(value.size)} · ` : ''}点击替换</span>
          </div>
        </>
      ) : (
        <div className="cover-placeholder">
          <span className="cover-plus">+</span>
          <p className="cover-text">{title}</p>
          {sizeText && <p className="cover-size">{sizeText}</p>}
        </div>
      )}
    </label>
  )
}

export function MultiImageUpload({ values = [], onChange, title, sizeText, warning, accept = 'image/*', max = 3 }) {
  const list = Array.isArray(values) ? values : []
  const handleFiles = (files) => {
    const next = Array.from(files || []).slice(0, Math.max(0, max - list.length)).map(createUploadItem)
    if (next.length) onChange([...list, ...next])
  }
  const removeAt = (index, e) => {
    e.preventDefault()
    e.stopPropagation()
    onChange(list.filter((_, i) => i !== index))
  }
  return (
    <label className={`multi-box upload-image-box ${list.length ? 'has-file' : ''}`}>
      <input
        className="upload-hidden-input"
        type="file"
        accept={accept}
        multiple={max > 1}
        onChange={(e) => {
          handleFiles(e.target.files)
          e.target.value = ''
        }}
      />
      {list.length ? (
        <div className="multi-preview-grid">
          {list.map((item, index) => (
            <div className="multi-preview-item" key={item.id}>
              <img src={item.url} alt={item.name} />
              <button type="button" onClick={(e) => removeAt(index, e)}>×</button>
            </div>
          ))}
          {list.length < max && <div className="multi-preview-add">+</div>}
        </div>
      ) : (
        <div className="cover-placeholder">
          <span className="cover-plus">+</span>
          <p className="cover-text">{title}</p>
          {sizeText && <p className="cover-size">{sizeText}</p>}
          {warning && <p className="multi-warn">{warning}</p>}
        </div>
      )}
    </label>
  )
}

export default {
  FileUploadControl,
  SingleImageUpload,
  MultiImageUpload,
  UploadFileSummary,
  createUploadItem,
  formatFileSize,
  getFileBaseName,
}
