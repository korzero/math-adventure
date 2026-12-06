import { useEffect, useRef, useState, type PointerEvent } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 미로 찾기: 손가락으로 길을 따라가 친구를 먹이에게 데려다줘요 */

const PAIRS = [
  { hero: '🐰', goal: '🥕', say: '토끼가 당근을 먹으러 가요' },
  { hero: '🐶', goal: '🦴', say: '강아지가 뼈다귀를 찾으러 가요' },
  { hero: '🐵', goal: '🍌', say: '원숭이가 바나나를 먹으러 가요' },
  { hero: '🐻', goal: '🍯', say: '곰이 꿀을 먹으러 가요' },
  { hero: '🚗', goal: '🏠', say: '자동차가 집에 가요' },
  { hero: '🦖', goal: '🥚', say: '공룡이 알을 찾으러 가요' },
]
const SIZES = [3, 4, 5]

interface Maze {
  n: number
  /** 칸마다 오른쪽·아래로 길이 열려 있는지 */
  right: boolean[]
  down: boolean[]
}

/** 구멍 파기(깊이 우선)로 모든 칸이 이어진 미로 만들기 */
function makeMaze(n: number): Maze {
  const right = Array(n * n).fill(false)
  const down = Array(n * n).fill(false)
  const seen = new Set([0])
  const stack = [0]
  while (stack.length) {
    const c = stack[stack.length - 1]
    const x = c % n
    const y = Math.floor(c / n)
    const next = shuffle(
      [
        x < n - 1 && c + 1,
        x > 0 && c - 1,
        y < n - 1 && c + n,
        y > 0 && c - n,
      ].filter((v): v is number => v !== false && !seen.has(v)),
    )
    if (!next.length) {
      stack.pop()
      continue
    }
    const to = next[0]
    if (to === c + 1) right[c] = true
    else if (to === c - 1) right[to] = true
    else if (to === c + n) down[c] = true
    else down[to] = true
    seen.add(to)
    stack.push(to)
  }
  return { n, right, down }
}

const open = (m: Maze, a: number, b: number) => {
  const [lo, hi] = a < b ? [a, b] : [b, a]
  if (hi - lo === 1 && Math.floor(lo / m.n) === Math.floor(hi / m.n)) return m.right[lo]
  if (hi - lo === m.n) return m.down[lo]
  return false
}

export function Maze({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [round, setRound] = useState(0)
  const [maze, setMaze] = useState(() => makeMaze(SIZES[0]))
  const [pair, setPair] = useState(() => pick(PAIRS))
  const [pos, setPos] = useState(0)
  const [trail, setTrail] = useState<number[]>([0])
  const [won, setWon] = useState(false)
  const posRef = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const n = maze.n
  const goal = n * n - 1

  useEffect(() => {
    const id = window.setTimeout(() => speak(`${pair.say}. 손가락으로 길을 따라가 봐요!`), 300)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
  }, [pair])

  const moveTo = (c: number) => {
    const from = posRef.current
    if (won || c === from || !open(maze, from, c)) return
    posRef.current = c
    setPos(c)
    // 왔던 길로 돌아가면 발자국을 지워요
    setTrail((t) => (t[t.length - 2] === c ? t.slice(0, -1) : [...t, c]))
    sfx.pop()
    if (c === goal) {
      setWon(true)
      sfx.correct()
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
      speak(round + 1 < SIZES.length ? '도착! 잘했어요!' : '다 왔어요! 미로 박사!')
      timer.current = window.setTimeout(() => {
        if (round + 1 >= SIZES.length) return onDone()
        const r = round + 1
        setRound(r)
        setMaze(makeMaze(SIZES[r]))
        setPair((p) => pick(PAIRS.filter((x) => x !== p)))
        posRef.current = 0
        setPos(0)
        setTrail([0])
        setWon(false)
      }, 1800)
    }
  }

  const cellAt = (e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const v = el?.closest<HTMLElement>('[data-cell]')?.dataset.cell
    return v === undefined ? null : Number(v)
  }

  return (
    <div className="screen little-play maze-play">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">🌀 미로 찾기</h2>
      </TopBar>
      <div className="maze-dots">
        {SIZES.map((_, i) => (
          <span key={i} className={i < round || (i === round && won) ? 'on' : ''}>
            {i < round || (i === round && won) ? '⭐' : ''}
          </span>
        ))}
      </div>
      <div
        className="maze"
        style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, ['--n' as string]: n }}
        onPointerDown={(e) => {
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          const c = cellAt(e)
          if (c !== null) moveTo(c)
        }}
        onPointerMove={(e) => {
          if (!e.buttons && e.pointerType === 'mouse') return
          const c = cellAt(e)
          if (c !== null) moveTo(c)
        }}
      >
        {Array.from({ length: n * n }, (_, c) => {
          const x = c % n
          const y = Math.floor(c / n)
          const walls = [
            x === n - 1 || !maze.right[c] ? 'wr' : '',
            y === n - 1 || !maze.down[c] ? 'wb' : '',
            x === 0 ? 'wl' : '',
            y === 0 ? 'wt' : '',
            trail.includes(c) ? 'trail' : '',
          ].join(' ')
          return (
            <span key={c} data-cell={c} className={`maze-cell ${walls}`}>
              {c === pos ? <span className={`maze-hero${won ? ' won' : ''}`}>{pair.hero}</span> : c === goal ? <span className="maze-goal">{pair.goal}</span> : null}
            </span>
          )
        })}
      </div>
    </div>
  )
}
