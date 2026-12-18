import React from 'react'
import { PRECHECK_SCOPE } from './publishReview'
import './PublishReviewCard.css'

export default function PublishReviewCard({ stage = 'prompt', precheck, materials, error, busy, onReview, onApply, onPublish, onPreAudit }) {
  const workLink = materials?.sourceVideoId ? `#/video-edit/${encodeURIComponent(materials.sourceVideoId)}` : ''
  return (
    <div className="aw-precheck" aria-label="发布引导">
      {stage === 'prompt' ? <>
        <p>成片已生成。发布前要不要先做一次预审？</p>
        <button type="button" className="aw-precheck-action" disabled={busy} onClick={onReview}>开始预审</button>
      </> : stage === 'reviewed' ? <>
        <strong>预审建议 <small>{precheck?.summary}</small></strong>
        <ol>{precheck?.suggestions.map((text) => <li key={text}>{text}</li>)}</ol>
        <small className="aw-precheck-note">{PRECHECK_SCOPE}</small>
        {precheck?.automaticChanges?.length > 0 ? <div className="aw-precheck-revision">
          <strong>可自动应用到视频</strong>
          <ul>{precheck.automaticChanges.map((change) => <li key={change}>{change}</li>)}</ul>
          <button type="button" className="aw-precheck-action" disabled={busy} onClick={onApply}>应用修改意见并重新生成视频</button>
          <small className="aw-precheck-note">会生成新的本地样片，原视频保留；音效与 MP4 转换仍需另行处理。</small>
        </div> : null}
      </> : stage === 'preparing' ? <p role="status">第二轮预审通过，正在从成片制作封面和发布文案…</p>
        : stage === 'material-error' ? <>
          <p role="alert">第二轮预审通过，但生成发布材料失败：{error || '请稍后重试。'}</p>
          <button type="button" className="aw-precheck-action" disabled={busy} onClick={onReview}>重试生成发布材料</button>
        </> : stage === 'passed' ? <>
          <strong className="aw-precheck-passed" role="status">第二轮预审通过 <small>{precheck?.summary}</small></strong>
          <p>已从修改版成片生成发布材料。请核对无误后确认发布。</p>
          <div className="aw-publish-package" aria-label="待确认发布材料">
            <div className="aw-publish-cover-pair">
              <figure><img src={materials?.coverPortrait} alt="自动生成的竖版封面" /><figcaption>竖版封面 · 9:16</figcaption></figure>
              <figure><img src={materials?.coverLandscape} alt="自动生成的横版封面" /><figcaption>横版封面 · 16:9</figcaption></figure>
            </div>
            <div className="aw-publish-copy"><span>作品片名</span><strong>{materials?.title}</strong><span>作品简介</span><p>{materials?.intro}</p></div>
          </div>
          <small className="aw-precheck-note">封面取自当前成片；音效和格式请按实际平台要求核对。当前流程保存在本机，未向平台提交。</small>
          <button type="button" className="aw-precheck-action" disabled={busy || !materials?.coverPortrait || !materials?.coverLandscape} onClick={onPublish}>确认材料并发布</button>
        </> : stage === 'revised' ? <p role="status">修改版视频已生成，请查看下方的新成片并开始第二轮预审。</p>
          : <div className="aw-precheck-receipt" role="status">
            <strong>发布成功 · {materials?.title || '成片'}</strong>
            <p>{materials?.intro}</p>
            {materials?.coverPortrait && <img src={materials.coverPortrait} alt="已确认的竖版封面" />}
            {workLink && <><span className="aw-precheck-note">作品链接</span><a className="aw-precheck-work-link" href={workLink}>查看作品并编辑视频 →</a></>}
            <small className="aw-precheck-note">已保存为本地作品，尚未提交到平台；链接仅在保存该作品的浏览器中可用。</small>
          </div>}
      {['prompt', 'reviewed', 'revised'].includes(stage) && (
        <button type="button" className="aw-preaudit-link" disabled={busy} onClick={onPreAudit}>AI预审 →</button>
      )}
    </div>
  )
}
