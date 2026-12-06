import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { TIMERS, type TimerKind } from './data'

/** 생활 타이머: 양치 2분, 손 씻기 30초, 장난감 정리 3분. 차례를 알려 주며 시간을 재요 */

/** 작은 별 가락 (도도솔솔라라솔 파파미미레레도) — 1초에 한 음 */
const TUNE = [523, 523, 784, 784, 880, 880, 784, 0, 698, 698, 659, 659, 587, 587, 523, 0]

export function Timer({ doneToday, onBack, onDone }: { doneToday: string[]; onBack: () => void; onDone: (id: string) => void }) {
  const [kind, setKind] = useState<TimerKind | null>(null)
  const [left, setLeft] = useState(0)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const tick = useRef<number | undefined>(undefined)
  const leftRef = useRef(0)

  useEffect(() => () => {
    clearInterval(tick.current)
    stopSpeaking()
  }, [])

  useEffect(() => {
    if (!running || !kind) return
    tick.current = window.setInterval(() => {
      const n = leftRef.current - 1
      leftRef.current = Math.max(0, n)
      setLeft(leftRef.current)
      const t = kind.seconds - n
      const note = TUNE[t % TUNE.length]
      if (note) sfx.note(note)
      const step = kind.steps.find((s) => s.at === t)
      if (step && t > 0) speak(step.text)
      if (n <= 0) {
        clearInterval(tick.current)
        setRunning(false)
        setFinished(true)
        sfx.fanfare()
        confetti({ particleCount: 160, spread: 110, origin: { y: 0.6 } })
        speak(`${cheer()} ${kind.done}`)
        onDone(kind.id)
      }
    }, 1000)
    return () => clearInterval(tick.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, kind])

  const start = (k: TimerKind) => {
    sfx.tap()
    setKind(k)
    setLeft(k.seconds)
    leftRef.current = k.seconds
    setFinished(false)
    setRunning(true)
    speak(`${k.title} 시작! ${k.steps[0].text}`)
  }

  if (!kind)
    return (
      <div className="screen house-sub timer-pick">
        <TopBar onBack={onBack}>
          <h2 className="screen-title">⏱️ 생활 타이머</h2>
        </TopBar>
        <p className="house-hint">노래가 끝날 때까지 하면 도장을 받아요.</p>
        <div className="timer-cards">
          {TIMERS.map((k) => (
            <button key={k.id} className={`timer-card t-${k.id}`} onClick={() => start(k)}>
              <span className="tc-emoji">{k.emoji}</span>
              <span className="tc-title">{k.title}</span>
              <span className="tc-time">{k.seconds >= 60 ? `${k.seconds / 60}분` : `${k.seconds}초`}</span>
              {doneToday.includes(k.id) && <span className="tc-stamp">오늘 했어요 ✅</span>}
            </button>
          ))}
        </div>
      </div>
    )

  const t = kind.seconds - left
  const step = [...kind.steps].reverse().find((s) => s.at <= t) ?? kind.steps[0]
  const frac = left / kind.seconds
  const R = 44
  const C = 2 * Math.PI * R
  return (
    <div className="screen house-sub timer-run">
      <TopBar
        onBack={() => {
          clearInterval(tick.current)
          stopSpeaking()
          setRunning(false)
          setKind(null)
        }}
      >
        <h2 className="screen-title">
          {kind.emoji} {kind.title}
        </h2>
      </TopBar>
      <div className="timer-main">
        <svg className="timer-ring" viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r={R} className="tr-bg" />
          <circle cx="50" cy="50" r={R} className="tr-fg" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - frac) }} />
        </svg>
        <div className="timer-center">
          <span className={`timer-emoji${running ? ' bob' : ''}`}>{finished ? '🏅' : step.emoji}</span>
          <b className="timer-left">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </b>
        </div>
      </div>
      <p className="timer-step">{finished ? kind.done : step.text}</p>
      <div className="timer-actions">
        {finished ? (
          <button className="big-btn primary" onClick={() => setKind(null)}>
            🏅 도장 받았어요!
          </button>
        ) : (
          <button
            className="big-btn secondary"
            onClick={() => {
              sfx.tap()
              setRunning(!running)
            }}
          >
            {running ? '⏸ 잠깐 멈춤' : '▶ 계속하기'}
          </button>
        )}
      </div>
    </div>
  )
}
