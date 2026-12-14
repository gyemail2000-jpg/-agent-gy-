/**
 * 助手回复的 Markdown 轻量渲染：只生成 React 节点，不做 HTML 注入。
 * 支持标题、有序/无序列表、引用、分隔线、粗体、行内代码，
 * 以及 [label](app://target) 站内跳转 chip 与 [label](https://...) 外链。
 * 流式输出时未闭合的语法会按普通文本显示，不会出现半截标记。
 */
import React from 'react'
import { useAgent } from '../provider/AgentProvider'
import './markdown.css'

const INLINE_RE = /\[([^\]]+)\]\((app:\/\/[^\s)]+|https?:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*|`([^`\n]+)`/g
const HEADING_RE = /^\s{0,3}(#{1,4})\s+(.+?)\s*#*\s*$/
const ORDERED_RE = /^\s*(\d+)[.)]\s+(.*)$/
const UNORDERED_RE = /^\s*[-*+]\s+(.*)$/
const QUOTE_RE = /^\s*>\s?(.*)$/
const RULE_RE = /^\s*(?:-{3,}|\*{3,})\s*$/

function NavChip({ target, label }) {
  const { navigateApp } = useAgent()
  return (
    <button
      type="button"
      className="ga-nav-chip"
      onClick={() => navigateApp(target)}
      title={`跳转到 ${target}`}
    >
      {label}
      <span className="ga-nav-chip-arrow" aria-hidden="true">→</span>
    </button>
  )
}

export function renderInline(text) {
  if (!text) return null
  const out = []
  let lastIdx = 0
  let match
  let key = 0
  INLINE_RE.lastIndex = 0
  while ((match = INLINE_RE.exec(text)) !== null) {
    if (match.index > lastIdx) out.push(text.slice(lastIdx, match.index))
    const [, label, url, bold, code] = match
    if (url && url.startsWith('app://')) {
      out.push(<NavChip key={`nav-${key++}`} target={url.slice(6)} label={label} />)
    } else if (url) {
      out.push(<a key={`a-${key++}`} className="ga-inline-link" href={url} target="_blank" rel="noopener noreferrer">{label}</a>)
    } else if (bold) {
      out.push(<strong key={`b-${key++}`} className="agent-md-strong">{bold}</strong>)
    } else if (code) {
      out.push(<code key={`c-${key++}`} className="agent-md-code">{code}</code>)
    }
    lastIdx = match.index + match[0].length
  }
  if (lastIdx < text.length) out.push(text.slice(lastIdx))
  return out
}

export function renderMarkdown(text) {
  if (!text) return null
  const lines = String(text).split('\n')
  const blocks = []
  let paragraph = []
  let key = 0
  const flushParagraph = () => {
    if (!paragraph.length) return
    blocks.push(
      <p className="agent-md-p" key={`p-${key++}`}>
        {paragraph.map((line, index) => index === 0
          ? <React.Fragment key={`l-${index}`}>{renderInline(line)}</React.Fragment>
          : <React.Fragment key={`l-${index}`}><br />{renderInline(line)}</React.Fragment>)}
      </p>,
    )
    paragraph = []
  }

  let cursor = 0
  while (cursor < lines.length) {
    const line = lines[cursor]
    const heading = line.match(HEADING_RE)
    if (heading) {
      flushParagraph()
      blocks.push(<h4 className={`agent-md-h agent-md-h${heading[1].length}`} key={`h-${key++}`}>{renderInline(heading[2])}</h4>)
      cursor += 1
      continue
    }
    if (RULE_RE.test(line)) {
      flushParagraph()
      blocks.push(<hr className="agent-md-hr" key={`r-${key++}`} />)
      cursor += 1
      continue
    }
    const ordered = line.match(ORDERED_RE)
    const unordered = !ordered && line.match(UNORDERED_RE)
    if (ordered || unordered) {
      flushParagraph()
      const listRe = ordered ? ORDERED_RE : UNORDERED_RE
      const items = []
      while (cursor < lines.length) {
        const item = lines[cursor].match(listRe)
        if (!item) break
        items.push(<li key={`li-${items.length}`}>{renderInline(ordered ? item[2] : item[1])}</li>)
        cursor += 1
      }
      const ListTag = ordered ? 'ol' : 'ul'
      blocks.push(<ListTag className="agent-md-list" key={`list-${key++}`} start={ordered ? Number(ordered[1]) || 1 : undefined}>{items}</ListTag>)
      continue
    }
    const quote = line.match(QUOTE_RE)
    if (quote) {
      flushParagraph()
      blocks.push(<blockquote className="agent-md-quote" key={`q-${key++}`}>{renderInline(quote[1])}</blockquote>)
      cursor += 1
      continue
    }
    if (!line.trim()) {
      flushParagraph()
      cursor += 1
      continue
    }
    paragraph.push(line)
    cursor += 1
  }
  flushParagraph()
  return blocks.length ? blocks : null
}
