import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { rand } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 길 잇기: 관 조각을 눌러 돌려서, 물이 꽃까지 흐르게 해요 */

// 뚫린 쪽: 위 1, 오른쪽 2, 아래 4, 왼쪽 8
const UP = 1
const RIGHT = 2
const DOWN = 4
const LEFT = 8
const rot = (m: number) => ((m << 1) | (m >> 3)) & 15
const rotN = (m: number, n: number) => Array.from({ length: n }).reduce<number>((a) => rot(a), m)
const OPP: Record<number, number> = { [UP]: DOWN, [DOWN]: UP, [LEFT]: RIGHT, [RIGHT]: LEFT }
const STEP: Record<number, [number, number]> = { [UP]: [0, -1], [DOWN]: [0, 1], [LEFT]: [-1, 0], [RIGHT]: [1, 0] }

interface Cell {
  base: number // 돌리기 전 모양
  turns: number // 돌린 횟수
  path: boolean // 정답 길에 있는 칸
}
interface Level {
  size: number
  start: number // 물이 들어오는 줄 (왼쪽 끝)
  end: number // 꽃이 있는 줄 (오른쪽 끝)
  cells: Cell[]
}

/** 왼쪽에서 오른쪽으로 가는 길을 만들고, 길이 아닌 칸은 아무 조각으로 채워요 */
function makeLevel(size: number): Level {
  const start = rand(0, size - 1)
  const route: [number, number][] = []
  let y = start
  for (let x = 0; x < size; x++) {
    route.push([x, y])
    // 오른쪽으로 가기 전에 위아래로 조금 움직여요 (마지막 칸 제외)
    if (x < size - 1 && Math.random() < 0.65) {
      const target = rand(0, size - 1)
      while (y !== target) {
        y += target > y ? 1 : -1
        route.push([x, y])
      }
    }
  }
  const end = y
  const cells: Cell[] = Array.from({ length: size * size }, () => {
    const straight = Math.random() < 0.5
    return { base: straight ? UP | DOWN : UP | RIGHT, turns: 0, path: false }
  })
  route.forEach(([x, cy], i) => {
    const prev = i === 0 ? [x - 1, cy] : route[i - 1]
    const next = i === route.length - 1 ? [x + 1, cy] : route[i + 1]
    const dirTo = (a: number[]) => (a[0] < x ? LEFT : a[0] > x ? RIGHT : a[1] < cy ? UP : DOWN)
    const mask = dirTo(prev) | dirTo(next)
    cells[cy * size + x] = { base: mask, turns: 0, path: true }
  })
  // 모두 돌려서 섞어요. 길 칸은 적어도 하나는 틀어지게
  for (const c of cells) c.turns = rand(0, 3)
  const pathCells = cells.filter((c) => c.path && c.base !== (UP | DOWN) && c.base !== (LEFT | RIGHT))
  const target = pathCells[0] ?? cells.find((c) => c.path)!
  if (rotN(target.base, target.turns) === target.base) target.turns = (target.turns + 1) % 4
  return { size, start, end, cells }
}

/** 물이 닿는 칸들과, 꽃까지 닿았는지 */
function flow(lv: Level): { wet: Set<number>; done: boolean } {
  const wet = new Set<number>()
  let x = 0
  let y = lv.start
  let from = LEFT
  for (let guard = 0; guard < lv.size * lv.size + 1; guard++) {
    if (x < 0 || y < 0 || y >= lv.size) return { wet, done: false }
    if (x >= lv.size) return { wet, done: y === lv.end && from === LEFT }
    const i = y * lv.size + x
    const c = lv.cells[i]
    const m = rotN(c.base, c.turns)
    if (!(m & from) || wet.has(i)) return { wet, done: false }
    wet.add(i)
    const out = m & ~from
    const [dx, dy] = STEP[out]
    x += dx
    y += dy
    from = OPP[out]
  }
  return { wet, done: false }
}

const SIZES = [3, 4, 5]

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Pipes({ onBack, onFinish }: Props) {
  const [idx, setIdx] = useState(0)
  const [lv, setLv] = useState(() => makeLevel(SIZES[0]))
  const [taps, setTaps] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const [won, setWon] = useState(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const { wet, done } = flow(lv)

  useEffect(() => {
    const id = window.setTimeout(
      () => speak(idx === 0 ? '길 잇기! 관을 눌러 빙글 돌려요. 물이 꽃까지 흘러가게 이어 봐요.' : '다음 꽃밭! 물길을 이어 봐요.'),
      300,
    )
    return () => clearTimeout(id)
  }, [idx])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const turn = (i: number) => {
    if (won) return
    sfx.tap()
    const next = { ...lv, cells: lv.cells.map((c, k) => (k === i ? { ...c, turns: (c.turns + 1) % 4 } : c)) }
    setLv(next)
    setTaps(taps + 1)
    if (flow(next).done) {
      setWon(true)
      sfx.fanfare()
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
      speak(`${cheer()} 물이 꽃까지 갔어요! 꽃이 활짝 피었어요.`)
      const pathLen = next.cells.filter((c) => c.path).length
      const all = [...results, taps + 1 <= pathLen * 3]
      setResults(all)
      later(() => {
        if (idx + 1 >= SIZES.length) return onFinish(all)
        setLv(makeLevel(SIZES[idx + 1]))
        setTaps(0)
        setWon(false)
        setIdx(idx + 1)
      }, 2600)
    }
  }

  return (
    <div className="screen game think-game pipe-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {SIZES.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🚰' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="pipe-main" key={idx}>
        <div className="pipe-row">
          {/* 옆 칸도 판과 같은 줄 나눔이라 수도꼭지·꽃이 그 줄 높이에 맞아요 */}
          <div className="pipe-col" style={{ gridTemplateRows: `repeat(${lv.size}, 1fr)` }}>
            <div className="pipe-side" style={{ gridRow: lv.start + 1 }}>
              🚰
            </div>
          </div>
          <div className="pipe-grid" style={{ gridTemplateColumns: `repeat(${lv.size}, 1fr)` }}>
            {lv.cells.map((c, i) => {
              const m = rotN(c.base, 0)
              const straight = m === (UP | DOWN) || m === (LEFT | RIGHT)
              return (
                <button key={i} className={`pipe-cell${wet.has(i) ? ' wet' : ''}`} onClick={() => turn(i)} aria-label="관 돌리기">
                  <svg viewBox="0 0 100 100" style={{ transform: `rotate(${c.turns * 90 + (m === (LEFT | RIGHT) ? 90 : 0)}deg)` }}>
                    {straight ? <path d="M50 0 V100" className="pipe-path" /> : <path d={pathFor(c.base)} className="pipe-path" />}
                  </svg>
                </button>
              )
            })}
          </div>
          <div className="pipe-col" style={{ gridTemplateRows: `repeat(${lv.size}, 1fr)` }}>
            <div className={`pipe-side flower${done ? ' bloom' : ''}`} style={{ gridRow: lv.end + 1 }}>
              {done ? '🌻' : '🌱'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** 꺾인 관: 뚫린 두 쪽을 잇는 곡선 (돌리기 전 모양 기준) */
function pathFor(m: number): string {
  const pt: Record<number, string> = { [UP]: '50 0', [RIGHT]: '100 50', [DOWN]: '50 100', [LEFT]: '0 50' }
  const ends = [UP, RIGHT, DOWN, LEFT].filter((d) => m & d)
  return `M${pt[ends[0]]} Q50 50 ${pt[ends[1]]}`
}
