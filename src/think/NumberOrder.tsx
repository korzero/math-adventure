import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { PRAISE } from '../game/phrases'
import { pick, rand, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 숫자 차례로 누르기: 흩어진 숫자를 1부터 차례로 눌러요 */

const SIZES = [10, 15, 20]
const COLS = 6
const ROWS = 4
const COLORS = ['#ff8a80', '#ffd54f', '#81c784', '#64b5f6', '#ba68c8', '#ffb74d', '#4dd0e1', '#f06292']

interface Spot {
  n: number
  col: number
  row: number
  dx: number
  dy: number
  color: string
}

function makeBoard(size: number): Spot[] {
  const cells = shuffle(Array.from({ length: COLS * ROWS }, (_, i) => i)).slice(0, size)
  return cells.map((c, i) => ({ n: i + 1, col: c % COLS, row: Math.floor(c / COLS), dx: rand(-14, 14), dy: rand(-12, 12), color: pick(COLORS) }))
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function NumberOrder({ onBack, onFinish }: Props) {
  const [level, setLevel] = useState(0)
  const [spots, setSpots] = useState(() => makeBoard(SIZES[0]))
  const [next, setNext] = useState(1)
  const [shake, setShake] = useState<number | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const [start, setStart] = useState(() => Date.now())
  const [secs, setSecs] = useState(0)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const size = SIZES[level]
  const done = next > size

  useEffect(() => {
    const id = window.setTimeout(() => speak(`1부터 ${size}까지 차례로 눌러요. 준비, 시작!`), 300)
    return () => clearTimeout(id)
  }, [size])
  useEffect(() => {
    if (done) return
    const iv = window.setInterval(() => setSecs(Math.floor((Date.now() - start) / 1000)), 500)
    return () => clearInterval(iv)
  }, [start, done])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const tap = (s: Spot) => {
    if (done || s.n < next) return
    if (s.n !== next) {
      sfx.wrong()
      setMistakes((m) => m + 1)
      setShake(s.n)
      later(() => setShake(null), 450)
      speak(`${next}번을 찾아요.`)
      return
    }
    sfx.note(440 + s.n * 25)
    const k = next + 1
    setNext(k)
    if (k <= size) return
    const took = Math.max(1, Math.round((Date.now() - start) / 1000))
    setSecs(took)
    const all = [...results, mistakes <= 2]
    setResults(all)
    confetti({ particleCount: 110, spread: 90, origin: { y: 0.6 } })
    speak(`${pick(PRAISE)} ${size}까지 ${took}초 만에 다 눌렀어요!`)
    later(() => {
      if (level + 1 >= SIZES.length) {
        onFinish(all)
        return
      }
      setLevel(level + 1)
      setSpots(makeBoard(SIZES[level + 1]))
      setNext(1)
      setMistakes(0)
      setStart(Date.now())
      setSecs(0)
    }, 2600)
  }

  return (
    <div className="screen game think-game order-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {SIZES.map((n, i) => (
            <span key={i} className={`dot${i === level ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === level ? n : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">{done ? '🎉 다 눌렀어요!' : <>다음 숫자는 <b className="no-next">{next}</b></>}</p>
        <span className="no-time">⏱️ {secs}초</span>
      </div>
      <div className="no-board" key={level}>
        {spots.map((s) => (
          <button
            key={s.n}
            className={`no-spot${s.n < next ? ' hit' : ''}${shake === s.n ? ' shake' : ''}`}
            style={{ gridColumn: s.col + 1, gridRow: s.row + 1, '--dx': `${s.dx}%`, '--dy': `${s.dy}%`, '--c': s.color } as CSSProperties}
            onPointerDown={() => tap(s)}
            aria-label={String(s.n)}
          >
            {s.n}
          </button>
        ))}
      </div>
    </div>
  )
}
