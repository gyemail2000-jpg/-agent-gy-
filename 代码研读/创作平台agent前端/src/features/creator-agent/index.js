export { AgentProvider, useAgent, useAgentScene } from './provider/AgentProvider'
export { default as GlobalAgentPanel } from './components/GlobalAgentPanel'
export { readAttachmentFile, buildAttachmentContext, formatFileSize } from './components/GlobalAgentPanel'
export { renderMarkdown, renderInline as renderRichText } from './components/markdown'
export { default as AskAssistant, AssistantHelpIcon } from './components/AskAssistant'

// v2 API（推荐）
export {
  converseStream,
  listSessions,
  getSession,
  deleteSession,
  createSession,
  fetchAgentHealth,
} from './api/agentClient'

// v1 API（保留向后兼容；新接入请用 converseStream）
export {
  chatStream,
  extractScheduleInfo,
  classifyIntent,
} from './api/agentClient'
