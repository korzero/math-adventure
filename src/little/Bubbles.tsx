import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { pick, rand } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 비눗방울 톡톡: 떠오르는 비눗방울을 눌러 터뜨려요. 다 모으면 끝 */

const GOAL = 20
const MAX_ON_SCREEN = 7
const FRIENDS = ['🐟', '⭐', '🐞', '🌸', '🐥', '🍓', '🦋', '🐠', '🍭', '❤️', '🐢', '🌈']
const TINTS = ['#9fd8ff', '#ffb3d9', '#c7b3ff', '#a6f0c6', '#ffe08a']

interface Bubble {
  id: number
  x: number // 왼쪽에서 몇 %
  size: number // vmin
  dur: number // 떠오르는 시간(초)
  friend: string
  tint: string
  popped: boolean
}

export function Bubbles({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const [count, setCount] = useState(0)
  const nextId = useRef(0)
  const finished = useRef(false)
  const timers = useRef<number[]>([])

  useEffect(() => {
    speak('비눗방울이 둥실둥실! 손가락으로 톡 터뜨려요.')
    const spawn = () => {
      setBubbles((bs) => {
        if (finished.current || bs.filter((b) => !b.popped).length >= MAX_ON_SCREEN) return bs
        const id = nextId.current++
        return [...bs, { id, x: rand(4, 80), size: rand(15, 24), dur: rand(70, 110) / 10, friend: pick(FRIENDS), tint: pick(TINTS), popped: false }]
      })
    }
    spawn()
    const iv = window.setInterval(spawn, 750)
    const list = timers.current
    return () => {
      clearInterval(iv)
      list.forEach(clearTimeout)
    }
  }, [])

  const pop = (b: Bubble) => {
    if (b.popped || finished.current) return
    sfx.pop()
    setBubbles((bs) => bs.map((x) => (x.id === b.id ? { ...x, popped: true } : x)))
    timers.current.push(window.setTimeout(() => setBubbles((bs) => bs.filter((x) => x.id !== b.id)), 450))
    const n = count + 1
    setCount(n)
    if (n === 10) speak('반이나 터뜨렸어요!')
    if (n >= GOAL) {
      finished.current = true
      sfx.correct()
      confetti({ particleCount: 140, spread: 100, origin: { y: 0.6 } })
      speak(`비눗방울 ${GOAL}개를 다 터뜨렸어요! 최고예요!`)
      timers.current.push(window.setTimeout(onDone, 2200))
    }
  }

  return (
    <div className="screen little-play bubbles-play">
      <TopBar onBack={onBack}>
        <div className="bb-meter" aria-label={`${count}개 터뜨렸어요`}>
          <span className="bb-fill" style={{ width: `${(Math.min(count, GOAL) / GOAL) * 100}%` }} />
          <b>🫧 {Math.min(count, GOAL)} / {GOAL}</b>
        </div>
      </TopBar>
      <div className="bb-field">
        {bubbles.map((b) => (
          <button
            key={b.id}
            className={`bb${b.popped ? ' popped' : ''}`}
            style={{ left: `${b.x}%`, '--s': `${b.size}vmin`, '--dur': `${b.dur}s`, '--tint': b.tint } as CSSProperties}
            aria-label="비눗방울"
            onPointerDown={() => pop(b)}
            onAnimationEnd={(e) => {
              if (e.animationName === 'bb-rise') setBubbles((bs) => bs.filter((x) => x.id !== b.id))
            }}
          >
            <span className="bb-friend">{b.friend}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
