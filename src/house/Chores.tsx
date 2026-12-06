import { useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { ParentGate } from '../components/ParentGate'
import { callName, getChildName } from '../game/phrases'
import { dateKey } from '../lib/storage'
import { CHORES } from './data'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 생활 칭찬판: 집에서 한 일을 보호자가 눌러 별을 줘요 (아이가 스스로 누르지 못하게 보호자 확인) */

const DAYS = ['일', '월', '화', '수', '목', '금', '토']

/** 오늘부터 거꾸로 7일 */
function lastWeek(): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return dateKey(d)
  })
}

export function Chores({ chores, onBack, onGive }: { chores: Record<string, string[]>; onBack: () => void; onGive: (id: string) => void }) {
  const [asking, setAsking] = useState<string | null>(null)
  const today = dateKey()
  const done = chores[today] ?? []
  const week = lastWeek()
  const weekCount = week.reduce((n, d) => n + (chores[d]?.length ?? 0), 0)

  return (
    <div className="screen house-sub chores">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">⭐ 생활 칭찬판</h2>
      </TopBar>
      <p className="house-hint">집에서 잘한 일을 엄마·아빠가 눌러 주면 별을 하나씩 받아요.</p>
      <div className="chore-list">
        {CHORES.map((c) => {
          const on = done.includes(c.id)
          return (
            <button
              key={c.id}
              className={`chore${on ? ' on' : ''}`}
              disabled={on}
              onClick={() => {
                sfx.tap()
                speak(`${c.text}! 엄마 아빠가 눌러 줘요.`)
                setAsking(c.id)
              }}
            >
              <span className="ch-emoji">{c.emoji}</span>
              <span className="ch-text">{c.text}</span>
              <span className="ch-star">{on ? '⭐' : '☆'}</span>
            </button>
          )
        })}
      </div>
      <section className="chore-week" aria-label="이번 주">
        <h3>
          최근 7일 <b>⭐ {weekCount}</b>
        </h3>
        <div className="cw-grid">
          {week.map((d) => {
            const n = chores[d]?.length ?? 0
            return (
              <div key={d} className={`cw-day${d === today ? ' today' : ''}`}>
                <span className="cw-name">{d === today ? '오늘' : DAYS[new Date(`${d}T12:00:00`).getDay()]}</span>
                <span className="cw-stars">{n ? '⭐'.repeat(Math.min(n, 4)) + (n > 4 ? `+${n - 4}` : '') : '·'}</span>
              </div>
            )
          })}
        </div>
      </section>
      {asking && (
        <ParentGate
          onCancel={() => setAsking(null)}
          onPass={() => {
            const c = CHORES.find((x) => x.id === asking)!
            setAsking(null)
            sfx.fanfare()
            confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
            speak(`${getChildName() ? callName() + ', ' : ''}${c.text} 잘했어요! 별 하나!`)
            onGive(c.id)
          }}
        />
      )}
    </div>
  )
}
