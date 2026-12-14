import React from 'react'
import './WelcomeCard.css'

function WelcomeCard({ onPublish }) {
  return (
    <div className="welcome-card">
      <div className="welcome-banner">
        <div className="welcome-left">
          <img src="/assets/home/avatars/avatar-logo.jpg" alt="卷卷宝" className="welcome-avatar" />
          <div className="welcome-info">
            <h3>卷卷宝</h3>
            <p>欢迎来到漫剧创作空间</p>
          </div>
        </div>

        <button className="welcome-btn" onClick={onPublish}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M2.5 5.2C2.5 4.3 3.2 3.6 4.1 3.6H9C9.9 3.6 10.6 4.3 10.6 5.2V10.8C10.6 11.7 9.9 12.4 9 12.4H4.1C3.2 12.4 2.5 11.7 2.5 10.8V5.2Z" fill="currentColor"/>
            <path d="M10.6 6.2L13.4 4.6V11.4L10.6 9.8V6.2Z" fill="currentColor"/>
          </svg>
          去发布
        </button>
      </div>
    </div>
  )
}

export default WelcomeCard
