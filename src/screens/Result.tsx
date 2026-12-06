import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import type { Sticker, World } from '../game/data'
import { speak } from '../lib/speech'
import { sfx } from '../lib/sound'
import { NATIVE } from '../game/questions'
import { DailyGoal } from './Menus'

export interface DailyInfo {
  done: number
  goal: number
  justReached: boolean
  bonus: number
  streak: number
}

interface Props {
  world: World
  results: boolean[]
  sticker: Sticker | null
  daily: DailyInfo
  onAgain: () => void
  onWorlds: () => void
  onStickers: () => void
}

export function Result({ world, results, sticker, daily, onAgain, onWorlds, onStickers }: Props) {
  const stars = results.filter(Boolean).length

  useEffect(() => {
    sfx.fanfare()
    const end = Date.now() + 1500
    const frame = () => {
      confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0 } })
      confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1 } })
      if (Date.now() < end) requestAnimationFrame(frame)
    }
    frame()
    const starMsg = stars > 0 ? `별을 ${stars}개 모았어요.` : '끝까지 다 풀었어요.'
    const msg = sticker
      ? `참 잘했어요! ${starMsg} 새 스티커는 ${sticker.name}!`
      : `참 잘했어요! ${starMsg} 스티커를 모두 모았어요!`
    const left = daily.goal - daily.done
    const goalMsg = daily.justReached
      ? ` 그리고 오늘의 목표를 다 했어요! 보너스 별 ${NATIVE[daily.bonus]} 개!`
      : left > 0
        ? ` 오늘 목표까지 ${NATIVE[left]} 판 남았어요.`
        : ''
    const t = setTimeout(() => speak(msg + goalMsg), 300)
    return () => clearTimeout(t)
  }, [sticker, stars, daily])

  return (
    <div className={`screen result world-bg-${world.id}`}>
      <h1 className="title small">참 잘했어요!</h1>
      <div className="result-stars">
        {results.map((r, i) => (
          <span key={i} className={r ? 'on' : 'off'} style={{ animationDelay: `${i * 150}ms` }}>
            ⭐
          </span>
        ))}
      </div>
      {sticker ? (
        <button className="sticker-reveal" onClick={() => speak(sticker.name)}>
          <span className="sticker-new">새 스티커!</span>
          <span className="sticker-big">{sticker.emoji}</span>
          <span className="sticker-name">{sticker.name}</span>
        </button>
      ) : (
        <div className="sticker-reveal">
          <span className="sticker-big">🏆</span>
          <span className="sticker-name">스티커를 다 모았어요!</span>
        </div>
      )}
      {daily.justReached ? (
        <div className="goal-banner">
          🏆 오늘의 목표 달성! <b>보너스 ⭐ +{daily.bonus}</b>
          {daily.streak >= 2 && <span> · 🔥 {daily.streak}일 연속</span>}
        </div>
      ) : (
        <DailyGoal done={daily.done} goal={daily.goal} streak={daily.streak} />
      )}
      <div className="result-actions">
        <button className="big-btn primary" onClick={() => { sfx.tap(); onAgain() }}>
          🔁 한 번 더
        </button>
        <button className="big-btn secondary" onClick={() => { sfx.tap(); onWorlds() }}>
          🗺️ 다른 곳
        </button>
        <button className="big-btn secondary" onClick={() => { sfx.tap(); onStickers() }}>
          📒 스티커북
        </button>
      </div>
    </div>
  )
}
