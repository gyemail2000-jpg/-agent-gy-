// 演示模式开关
// 开启后：表单未填写完整也允许「下一步」/步骤条/进度看板直接跳转到后续步骤（例如从专辑信息直接跳到上传视频），
// 只保留轻提示，不再拦截流程，方便演示时快速走通全链路。
// 正式验收前把值改为 false，即可一键恢复严格校验。
export const DEMO_ALLOW_INCOMPLETE_NEXT = true

// 「发布作品」下拉菜单中的「发布专辑」入口
// 暂时隐藏，日后需要放开时改为 true 即可恢复显示（同时恢复主按钮点击进入专辑发布）。
export const SHOW_PUBLISH_ALBUM_ENTRY = false
