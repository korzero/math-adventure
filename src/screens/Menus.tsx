import { useState } from 'react'
import { LEVELS, WORLDS, type Level, type World } from '../game/data'
import { rand } from '../game/questions'
import { TopBar } from '../components/TopBar'
import { bestKey, goalStreak, roundsToday, type Progress } from '../lib/storage'
import { speak } from '../lib/speech'
import { sfx, unlockAudio } from '../lib/sound'

export function Home({
  progress,
  onStart,
  onStickers,
  onParent,
}: {
  progress: Progress
  onStart: () => void
  onStickers: () => void
  onParent: () => void
}) {
  const [gate, setGate] = useState(false)
  const goal = progress.settings.dailyGoal
  const done = roundsToday(progress)
  const streak = goalStreak(progress)

  return (
    <div className="screen home">
      <TopBar stars={progress.stars} />
      <div className="home-heroes">
        <span>🐶</span>
        <span>🦖</span>
        <span>🚗</span>
      </div>
      <h1 className="title">숫자 모험</h1>
      <p className="subtitle">더하기 · 빼기 놀이</p>
      <DailyGoal done={done} goal={goal} streak={streak} />
      <button
        className="big-btn primary"
        onClick={() => {
          unlockAudio()
          sfx.fanfare()
          speak('숫자 모험을 떠나 볼까?')
          onStart()
        }}
      >
        시작하기 ▶
      </button>
      <button
        className="big-btn secondary"
        onClick={() => {
          unlockAudio()
          sfx.tap()
          speak('스티커북')
          onStickers()
        }}
      >
        📒 스티커북
      </button>
      <button className="parent-link" onClick={() => setGate(true)}>
        보호자
      </button>
      {gate && (
        <ParentGate
          onCancel={() => setGate(false)}
          onPass={() => {
            setGate(false)
            onParent()
          }}
        />
      )}
    </div>
  )
}

export function DailyGoal({ done, goal, streak }: { done: number; goal: number; streak: number }) {
  const reached = done >= goal
  return (
    <div className={`daily${reached ? ' reached' : ''}`}>
      <span className="daily-label">{reached ? '🏆 오늘 목표 달성!' : '오늘의 목표'}</span>
      <span className="daily-chips">
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className={`chip${i < done ? ' on' : ''}`}>
            {i < done ? '🏅' : ''}
          </span>
        ))}
      </span>
      {streak >= 2 && <span className="daily-streak">🔥 {streak}일 연속</span>}
    </div>
  )
}

/** 아이가 우연히 들어가지 않도록 곱셈 문제로 잠급니다 */
function ParentGate({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [[x, y], setPair] = useState(() => [rand(6, 9), rand(6, 9)])
  const [input, setInput] = useState('')
  const [bad, setBad] = useState(false)

  const press = (k: string) => {
    if (k === '⌫') return setInput((v) => v.slice(0, -1))
    if (k === '확인') {
      if (Number(input) === x * y) return onPass()
      setBad(true)
      setInput('')
      setPair([rand(6, 9), rand(6, 9)])
      setTimeout(() => setBad(false), 500)
      return
    }
    setInput((v) => (v.length < 3 ? v + k : v))
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className={`modal${bad ? ' shake' : ''}`} onClick={(e) => e.stopPropagation()}>
        <h2>보호자 확인</h2>
        <p className="gate-q">
          {x} × {y} = <span className="gate-input">{input || '\u00a0'}</span>
        </p>
        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '확인'].map((k) => (
            <button key={k} className={k === '확인' ? 'ok' : ''} onClick={() => press(k)}>
              {k}
            </button>
          ))}
        </div>
        <button className="modal-close" onClick={onCancel}>
          닫기
        </button>
      </div>
    </div>
  )
}

export function Worlds({ stars, onBack, onPick }: { stars: number; onBack: () => void; onPick: (w: World) => void }) {
  return (
    <div className="screen worlds">
      <TopBar onBack={onBack} backIcon="🏠" stars={stars}>
        <h2 className="screen-title">어디로 갈까?</h2>
      </TopBar>
      <div className="world-cards">
        {WORLDS.map((w) => (
          <button
            key={w.id}
            className={`world-card world-${w.id}`}
            onClick={() => {
              sfx.tap()
              speak(`${w.name}! ${w.intro}`)
              onPick(w)
            }}
          >
            <span className="world-emoji">{w.emoji}</span>
            <span className="world-name">{w.name}</span>
            <span className="world-deco">{w.deco.slice(0, 3).join(' ')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Levels({
  world,
  progress,
  onBack,
  onPick,
}: {
  world: World
  progress: Progress
  onBack: () => void
  onPick: (l: Level) => void
}) {
  return (
    <div className={`screen levels world-bg-${world.id}`}>
      <Deco world={world} />
      <TopBar onBack={onBack} stars={progress.stars}>
        <h2 className="screen-title">
          {world.emoji} {world.name}
        </h2>
      </TopBar>
      <div className="level-grid">
        {LEVELS.map((l) => {
          const best = progress.best[bestKey(world.id, l.id)]
          return (
            <button
              key={l.id}
              className="level-card"
              onClick={() => {
                sfx.tap()
                speak(`${l.label}, ${l.sub}`)
                onPick(l)
              }}
            >
              <span className="level-num">{l.id}</span>
              <span className="level-icon">{l.icon}</span>
              <span className="level-label">{l.label}</span>
              <span className="level-sub">{l.sub}</span>
              <span className="level-best">{best !== undefined ? '⭐'.repeat(best) || '👍' : '　'}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Deco({ world }: { world: World }) {
  return (
    <div className="deco" aria-hidden>
      {world.deco.map((d, i) => (
        <span key={i} className={`deco-${i}`}>
          {d}
        </span>
      ))}
    </div>
  )
}
