import React from 'react'
import ChallengeZone from '../../components/ChallengeZone'
import NoticeCard from '../../components/NoticeCard'
import RevenueOverviewCard from '../../components/RevenueOverviewCard'
import UrgePlanBanner from '../../components/UrgePlanBanner'
import UrgeRankCard from '../../components/UrgeRankCard'
import WeeklyTaskCard from '../../components/WeeklyTaskCard'
import WorksSection from '../../components/WorksSection'
import { useAgentScene } from '../../features/creator-agent'

/** 旧版首页：新版首页为 AI 创作工作台，这里只保留旧版数据看板。 */
function HomePage({ onPublish, onOpenRevenue, onOpenTaskCenter, onOpenAgent }) {
  useAgentScene({
    key: 'home',
    profile: 'home',
    displayName: '旧版首页',
    greeting:
      '你好，我是火龙漫剧创作平台的智能助手。你可以问我如何发布作品、查看审核状态、收益规则；也可以告诉我你正在做的事，我会引导你到对应页面。',
    placeholder: '问问入门指引、流程介绍或下一步该做什么…',
    quickQuestions: [
      '我是新创作者，从哪里开始？',
      '发布作品有哪些步骤？',
      '怎么查看审核状态和收益？',
    ],
    pageActions: [
      {
        label: '我要发布新作品',
        intent: 'navigate',
        onClick: () => onPublish?.(),
      },
    ],
    handoff: {
      label: '联系人工客服',
      prompt: '我有一些助手解决不了的问题，需要联系人工客服。请告诉我怎么联系，需要准备哪些资料？',
    },
    getContext: () => ({ page: 'home', hint: '用户当前在旧版首页，尚未进入具体业务流程。' }),
  })

  return (
    <div className="home-page">
      <div className="home-shell">
        <div className="home-version-bar">
          <span>当前为旧版首页</span>
          <button type="button" onClick={() => onOpenAgent?.()}>回到新版首页 <span aria-hidden="true">↗</span></button>
        </div>
        <div className="home-main">
          <div className="home-left">
            <RevenueOverviewCard onOpenRevenue={onOpenRevenue} onOpenUrgeDetail={onOpenRevenue} />
            <UrgePlanBanner />
            <ChallengeZone onSubmit={onPublish} />
            <WeeklyTaskCard onOpenTaskCenter={onOpenTaskCenter} />
            <WorksSection />
          </div>
          <div className="home-right">
            <NoticeCard />
            <UrgeRankCard />
          </div>
        </div>
      </div>
      <footer className="home-footer">
        <a href="#">关于腾讯</a>
        <span></span>
        <a href="#">用户协议</a>
        <span></span>
        <a href="#">隐私政策</a>
        <span></span>
        <a href="#">入驻指引</a>
        <p>Copyright © 1998 - 2026 Tencent. All Rights Reserved. 腾讯公司版权所有</p>
      </footer>
    </div>
  )
}

export default HomePage
