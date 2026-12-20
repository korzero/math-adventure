import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import type { Sticker, WorldId } from '../game/data'
import { nativeNum } from '../game/korean'
import { Buddy } from '../components/Buddy'
import type { Progress } from '../lib/storage'
import { speak } from '../lib/speech'
import { sfx } from '../lib/sound'
import { DailyGoal } from './Menus'

export interface DailyInfo {
  done: number
  goal: number
  justReached: boolean
  bonus: number
  streak: number
}

export interface MasteryInfo {
  name: string // 방금 완성한 단계
  next: string | null // 다음 추천 단계
  say: string // 읽을 이름 (기호를 뺀 것)
  nextSay: string | null
  tryNumbers: boolean // 숫자만 모드를 권할지
}

interface Props {
  world: WorldId
  results: boolean[]
  earned: number
  sticker: Sticker | null
  daily: DailyInfo
  mastery: MasteryInfo | null
  timeUp: boolean
  equip: Progress['shop']['equip']
  onAgain: () => void
  onWorlds: () => void
  onStickers: () => void
  onRest: () => void
}

export function Result(p: Props) {
  const { results, earned, sticker, daily, mastery, timeUp } = p

  useEffect(() => {
    sfx.fanfare()
    const end = Date.now() + 1500
    const frame = () => {
      confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0 } })
      confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1 } })
      if (Date.now() < end) requestAnimationFrame(frame)
    }
    frame()
    const starMsg = earned > 0 ? `별을 ${earned}개 모았어요.` : '끝까지 다 풀었어요.'
    const stickerMsg = sticker ? ` 새 스티커는 ${sticker.name}!` : ''
    const left = daily.goal - daily.done
    const goalMsg = daily.justReached
      ? ` 오늘의 목표를 다 했어요! 보너스 별 ${nativeNum(daily.bonus)} 개!`
      : left > 0
        ? ` 오늘 목표까지 ${nativeNum(left)} 판 남았어요.`
        : ''
    const masteryMsg = mastery
      ? ` 와, ${mastery.say} 단계를 완성했어요!${mastery.nextSay ? ` 다음은 ${mastery.nextSay}에 도전해 볼까?` : ''}${mastery.tryNumbers ? ' 숫자만 보고 풀기도 해 봐!' : ''}`
      : ''
    const restMsg = timeUp ? ' 오늘은 여기까지! 내일 또 만나요.' : ''
    const t = setTimeout(() => speak(`참 잘했어요! ${starMsg}${stickerMsg}${goalMsg}${masteryMsg}${restMsg}`), 300)
    return () => clearTimeout(t)
  }, [earned, sticker, daily, mastery, timeUp])

  return (
    <div className={`screen result world-bg-${p.world}`}>
      <h1 className="title small">참 잘했어요!</h1>
      <div className="result-top">
        <Buddy equip={p.equip} size="small" talk={false} />
        <div className="result-stars">
          {results.length ? (
            results.map((r, i) => (
              <span key={i} className={r ? 'on' : 'off'} style={{ animationDelay: `${i * 150}ms` }}>
                ⭐
              </span>
            ))
          ) : (
            <span className="on">⭐ +{earned}</span>
          )}
        </div>
      </div>
      {sticker && (
        <button className="sticker-reveal" onClick={() => speak(sticker.name)}>
          <span className="sticker-new">새 스티커!</span>
          <span className="sticker-big">{sticker.emoji}</span>
          <span className="sticker-name">{sticker.name}</span>
        </button>
      )}
      {mastery && (
        <div className="goal-banner mastery">
          👑 <b>{mastery.name}</b> 완성!
          {mastery.next && <span> 다음 추천: {mastery.next}</span>}
          {mastery.tryNumbers && <span> · 🔢 숫자만 모드에도 도전!</span>}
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
        {timeUp ? (
          <button className="big-btn primary" onClick={p.onRest}>
            🌙 오늘은 여기까지
          </button>
        ) : (
          <>
            <button className="big-btn primary" onClick={() => { sfx.tap(); p.onAgain() }}>
              🔁 한 번 더
            </button>
            <button className="big-btn secondary" onClick={() => { sfx.tap(); p.onWorlds() }}>
              🗺️ 다른 곳
            </button>
          </>
        )}
        <button className="big-btn secondary" onClick={() => { sfx.tap(); p.onStickers() }}>
          📒 스티커북
        </button>
      </div>
    </div>
  )
}
