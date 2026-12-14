/**
 * AskAssistant：让任意元素变成"问助手"触发器。
 *
 * 用法 1：包裹模式（推荐用于按钮、链接）
 *   <AskAssistant prompt="什么是高光集？">
 *     <button className="my-btn">什么是高光集</button>
 *   </AskAssistant>
 *
 * 用法 2：渲染模式（自定义 className，自动渲染 button 或 a）
 *   <AskAssistant prompt="..." as="a" className="tip-link">什么是静态封面图？</AskAssistant>
 *
 * 用法 3：图标模式（小问号）
 *   <AssistantHelpIcon prompt="待提现收益是怎么算的？" />
 */
import React from 'react'
import { useAgent } from '../../provider/AgentProvider'
import './AskAssistant.css'

export default function AskAssistant({
  prompt,
  children,
  as = 'wrapper',
  className,
  stopPropagation = true,
  ...rest
}) {
  const { send, setOpen } = useAgent()

  const trigger = (e) => {
    if (stopPropagation) e?.stopPropagation?.()
    e?.preventDefault?.()
    if (!prompt) return
    setOpen(true)
    send(prompt)
  }

  // wrapper：克隆唯一子元素，注入 onClick
  if (as === 'wrapper') {
    const child = React.Children.only(children)
    return React.cloneElement(child, {
      onClick: (e) => {
        child.props.onClick?.(e)
        trigger(e)
      },
    })
  }

  if (as === 'a') {
    return (
      <a
        href="#"
        className={className}
        onClick={trigger}
        {...rest}
      >
        {children}
      </a>
    )
  }

  // 默认 button
  return (
    <button
      type="button"
      className={className}
      onClick={trigger}
      {...rest}
    >
      {children}
    </button>
  )
}

/**
 * 小问号图标，常用于工具提示位置。点击后向助手发出 prompt。
 */
export function AssistantHelpIcon({ prompt, label = '问助手', className = '', size = 14 }) {
  const { send, setOpen } = useAgent()
  const handle = (e) => {
    e?.stopPropagation?.()
    e?.preventDefault?.()
    if (!prompt) return
    setOpen(true)
    send(prompt)
  }
  return (
    <button
      type="button"
      className={`assistant-help-icon ${className}`}
      onClick={handle}
      aria-label={label}
      title={label}
      style={{ width: size + 4, height: size + 4 }}
    >
      ?
    </button>
  )
}
