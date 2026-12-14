import { VIDEO_SPEC, videoTime } from './storyboard'

export const PRECHECK_PROMPT = '成片已生成。发布前要不要先做一次预审？'
export const PRECHECK_SCOPE = '本地预审基于剧本和视频规格提供建议；画面请播放核对，平台审核以实际提交结果为准。'

export function buildPublishPrecheck({ storyboard, result }) {
  const format = result?.mimeType?.includes('mp4') ? 'MP4' : 'WebM'
  const duration = result?.duration || VIDEO_SPEC.duration
  const shelter = storyboard?.workTitle === '三千庇护' || /三千庇护/.test(storyboard?.title || '')
  const shots = storyboard?.shots || []
  const hasReflection = shelter && shots.some((shot) => Number(shot.number) === 2)
  const width = result?.width || VIDEO_SPEC.width
  const height = result?.height || VIDEO_SPEC.height
  const suggestions = [
    `清晰度：当前样片为 ${width}×${height}（${VIDEO_SPEC.ratio}）。发布前在手机全屏检查人物轮廓、铁片反光及字幕是否模糊${result?.refined ? '，角色素材本身的细节无法靠重导出修复。' : '；若细节发虚，可用高清规格重新导出。'}`,
    shelter
      ? `画风统一：${result?.refined ? '已统一角色叠层的光色；仍要' : '陈凡与瘸猴的角色立绘、奶龙实图及永夜场景的质感可能不同；建议'}检查角色边缘、光影方向和饱和度，尤其是奶龙在诡火旁的融合效果。`
      : '画风统一：逐镜核对人物造型、场景光色和描边质感是否一致，避免镜头切换时产生明显跳变。',
    hasReflection
      ? `叙事节奏：检查“瘸猴划线 → 铁片反光照亮台阶 → 运料车通过”是否看得懂；${result?.refined && shots.length > 1 ? '已延长反光转折镜头，仍需确认动作是否顺畅。' : '如转折过快，可延长反光照到台阶的镜头。'}`
      : `叙事节奏：本次选了 ${shots.length || 1} 个镜头、约 ${videoTime(duration)}；请核对转场是否过快、动作是否连贯。`,
    '字幕与音效：手机端检查字幕不要遮挡关键动作，并核对对白与画面同步；如样片无声音，发布前补齐配音或环境音。',
  ]
  if (format === 'WebM') suggestions.push('格式：当前为 WebM 样片，实际发布平台如要求 MP4，应先转换并检查转码后的画质。')
  return {
    title: storyboard?.title || '成片',
    summary: `${videoTime(duration)} · ${VIDEO_SPEC.ratio} · ${format}`,
    suggestions,
    automaticChanges: result?.refined ? [] : [
      '将本地样片重新导出为 720×1280 高清竖屏',
      ...(shelter ? ['统一陈凡、瘸猴与奶龙角色叠层的夜景暖光与对比度'] : []),
      ...(shots.length > 1 ? [hasReflection ? '延长反光照亮台阶的镜头' : '延长中段转折镜头'] : []),
      '上移字幕，留出底部安全区',
    ],
    refined: Boolean(result?.refined),
    scope: PRECHECK_SCOPE,
  }
}
