import React from 'react'
import './WorksSection.css'

const worksData = [
  { id: 1, title: '开心锤锤', cover: '/assets/home/covers/cover_1.jpg' },
  { id: 2, title: '死灵法师！我即是天灾', cover: '/assets/home/covers/cover_2.jpg' },
  { id: 3, title: '全民诡异：开局掌握零元购', cover: '/assets/home/covers/cover_3.jpg' },
  { id: 4, title: '最强仙尊陈北玄 第4季·动态漫', cover: '/assets/home/covers/cover_4.jpg' },
  { id: 5, title: '吃鸡爆笑兄弟', cover: '/assets/home/covers/cover_5.jpg' },
  { id: 6, title: '原来我早就无敌了', cover: '/assets/home/covers/cover_6.jpg' },
  { id: 7, title: '表哥白泽', cover: '/assets/home/covers/cover_7.jpg' },
  { id: 8, title: '难哄 动态漫', cover: '/assets/home/covers/cover_8.jpg' },
  { id: 9, title: '暴富系统：我有999个新马甲', cover: '/assets/home/covers/cover_9.jpg' },
  { id: 10, title: '超神宠兽店 第二季', cover: '/assets/home/covers/cover_10.jpg' },
]

function WorksSection() {
  return (
    <section className="works-section">
      <h2 className="section-title">优秀案例</h2>
      
      <div className="works-grid">
        {worksData.map((work) => (
          <div className="work-card" key={work.id}>
            <img className="work-cover" src={work.cover} alt={work.title} />
            <p className="work-title">{work.title}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default WorksSection
