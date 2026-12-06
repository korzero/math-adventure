import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { countWord, iGa } from '../game/korean'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 점 잇기: 1부터 차례로 점을 눌러 선을 이으면 그림이 나와요 */

interface DotPicture {
  name: string
  emoji: string
  color: string
  pts: [number, number][] // 0~100 칸, 1번부터 차례
}

const star = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5
  const r = i % 2 ? 19 : 44
  return [Math.round(50 + r * Math.cos(a)), Math.round(53 + r * Math.sin(a))] as [number, number]
})

const PICTURES: DotPicture[] = [
  {
    name: '연',
    emoji: '🪁',
    color: '#ff8fab',
    pts: [
      [50, 8],
      [82, 45],
      [50, 92],
      [18, 45],
    ],
  },
  {
    name: '집',
    emoji: '🏠',
    color: '#ffb36b',
    pts: [
      [22, 90],
      [22, 46],
      [50, 14],
      [78, 46],
      [78, 90],
    ],
  },
  {
    name: '깃발',
    emoji: '🚩',
    color: '#ff6b6b',
    pts: [
      [26, 94],
      [26, 8],
      [84, 30],
      [26, 52],
    ],
  },
  {
    name: '물고기',
    emoji: '🐟',
    color: '#5cc2ff',
    pts: [
      [10, 50],
      [36, 28],
      [66, 40],
      [90, 22],
      [90, 78],
      [66, 60],
      [36, 72],
    ],
  },
  {
    name: '돛단배',
    emoji: '⛵',
    color: '#7fb4ff',
    pts: [
      [10, 64],
      [44, 64],
      [44, 8],
      [90, 64],
      [74, 90],
      [26, 90],
    ],
  },
  {
    name: '하트',
    emoji: '❤️',
    color: '#ff5d7a',
    pts: [
      [50, 30],
      [62, 16],
      [80, 14],
      [92, 30],
      [86, 52],
      [50, 88],
      [14, 52],
      [8, 30],
      [20, 14],
      [38, 16],
    ],
  },
  { name: '별', emoji: '⭐', color: '#ffd23f', pts: star },
]

/** 한 판에 세 그림: 점이 적은 것부터 */
function pickRound(): DotPicture[] {
  return shuffle(PICTURES)
    .slice(0, 3)
    .sort((a, b) => a.pts.length - b.pts.length)
}

export function Dots({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [pics] = useState(pickRound)
  const [idx, setIdx] = useState(0)
  const [next, setNext] = useState(1) // 다음에 누를 번호 (1부터)
  const [shake, setShake] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const pic = pics[idx]
  const n = pic.pts.length
  const done = next > n

  useEffect(() => {
    const id = window.setTimeout(() => speak(`1부터 ${n}까지 차례로 점을 눌러요. 무슨 그림이 나올까?`), 300)
    return () => clearTimeout(id)
  }, [idx, n])
  useEffect(() => {
    const list = timers.current
    return () => list.forEach(clearTimeout)
  }, [])

  const tap = (i: number) => {
    if (done) return
    if (i + 1 !== next) {
      if (i + 1 < next) return // 이미 이은 점
      sfx.wrong()
      setShake(i)
      later(() => setShake(null), 450)
      speak(`${next}번 점을 찾아요.`)
      return
    }
    sfx.note(440 + next * 40)
    speak(countWord(next), 1.1)
    const k = next + 1
    setNext(k)
    if (k > n) {
      later(() => {
        sfx.correct()
        confetti({ particleCount: 110, spread: 90, origin: { y: 0.6 } })
        speak(`우와! ${pic.name}${iGa(pic.name)} 나왔어요!`)
      }, 350)
      later(() => {
        if (idx + 1 < pics.length) {
          setIdx(idx + 1)
          setNext(1)
        } else onDone()
      }, 2800)
    }
  }

  // 지금까지 이은 선 (다 이으면 처음 점으로 닫아요)
  const linked = pic.pts.slice(0, Math.min(next - 1, n))
  const path = linked.map((p) => p.join(',')).join(' ')
  const c = pic.pts.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0])

  return (
    <div className="screen little-play dots-play">
      <TopBar onBack={onBack}>
        <div className="maze-dots">
          {pics.map((p, i) => (
            <span key={i} className={i < idx || (i === idx && done) ? 'on' : ''}>
              {i < idx || (i === idx && done) ? p.emoji : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <svg key={idx} className={`dt-board${done ? ' done' : ''}`} viewBox="-6 -6 112 112" role="img" aria-label="점 잇기 그림판">
        {done ? (
          <polygon
            points={pic.pts.map((p) => p.join(',')).join(' ')}
            fill={pic.color}
            stroke="#3b2a52"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        ) : (
          linked.length > 1 && (
            <polyline points={path} fill="none" stroke="#3b2a52" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          )
        )}
        {done && (
          <text x="50" y="104" textAnchor="middle" className="dt-name">
            {pic.emoji} {pic.name}
          </text>
        )}
        {!done &&
          pic.pts
            .map((p, i) => [p, i] as const)
            .sort((a, b) => (a[1] + 1 === next ? 1 : 0) - (b[1] + 1 === next ? 1 : 0))
            .map(([[x, y], i]) => {
              // 번호는 그림 바깥쪽으로 조금 띄워요
              const dx = x - c[0]
              const dy = y - c[1]
              const len = Math.hypot(dx, dy) || 1
              const lx = x + (dx / len) * 8
              const ly = y + (dy / len) * 8
              const state = i + 1 < next ? 'linked' : i + 1 === next ? 'now' : ''
              return (
                <g key={i} className={`dt-dot ${state}${shake === i ? ' shake' : ''}`} onPointerDown={() => tap(i)}>
                  <circle cx={x} cy={y} r="9" className="dt-hit" />
                  <circle cx={x} cy={y} r={state === 'now' ? 4.2 : 3} className="dt-pt" />
                  <text x={lx} y={ly + 2.4} textAnchor="middle" className="dt-num">
                    {i + 1}
                  </text>
                </g>
              )
            })}
      </svg>
    </div>
  )
}
