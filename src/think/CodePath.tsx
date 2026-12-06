import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { nativeNum } from '../game/korean'
import { pick } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 코딩 길 찾기: 화살표 카드를 차례로 놓고 ▶를 누르면 로봇이 그대로 움직여요 */

const N = 5
type Dir = 'up' | 'right' | 'down' | 'left'
const MOVE: Record<Dir, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }
const ARROW: Record<Dir, string> = { up: '⬆️', right: '➡️', down: '⬇️', left: '⬅️' }
const WORD: Record<Dir, string> = { up: '위로', right: '오른쪽으로', down: '아래로', left: '왼쪽으로' }

/** 5×5 지도: R 로봇, * 별, # 바위. 단계마다 두 지도 중 하나 */
const MAPS: string[][] = [
  ['.....|.....|R.*..|.....|.....', '.....|.....|..*..|.....|..R..'],
  ['.....|..*..|.....|R....|.....', '.....|.....|.....|.*...|..#.R'],
  ['R.#..|..#..|.....|..#*.|.....', '.*...|.###.|.....|.....|....R'],
  ['.....|.#.#*|.#.#.|.#...|R#...', '*.#..|..#..|.....|.##..|....R'],
]

interface Level {
  rocks: Set<string>
  start: [number, number]
  star: [number, number]
  best: number // 가장 짧은 길
}

function parse(map: string): Level {
  const rows = map.split('|')
  const rocks = new Set<string>()
  let start: [number, number] = [0, 0]
  let star: [number, number] = [0, 0]
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '#') rocks.add(`${x},${y}`)
      if (ch === 'R') start = [x, y]
      if (ch === '*') star = [x, y]
    }),
  )
  // 가장 짧은 길 (넓게 찾기)
  const dist = new Map<string, number>([[start.join(','), 0]])
  const queue = [start]
  while (queue.length) {
    const [x, y] = queue.shift()!
    for (const [dx, dy] of Object.values(MOVE)) {
      const nx = x + dx
      const ny = y + dy
      const k = `${nx},${ny}`
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || rocks.has(k) || dist.has(k)) continue
      dist.set(k, dist.get(`${x},${y}`)! + 1)
      queue.push([nx, ny])
    }
  }
  return { rocks, start, star, best: dist.get(star.join(',')) ?? 0 }
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function CodePath({ onBack, onFinish }: Props) {
  const [levels] = useState(() => MAPS.map((pair) => parse(pick(pair))))
  const [idx, setIdx] = useState(0)
  const [prog, setProg] = useState<Dir[]>([])
  const [bot, setBot] = useState<[number, number]>(levels[0].start)
  const [running, setRunning] = useState(false)
  const [step, setStep] = useState(-1) // 지금 실행 중인 카드
  const [bump, setBump] = useState(false)
  const [won, setWon] = useState(false)
  const [fails, setFails] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const lv = levels[idx]
  const max = lv.best + 3

  useEffect(() => {
    const id = window.setTimeout(
      () => speak(idx === 0 ? '로봇을 별까지 데려가요! 화살표 카드를 차례로 놓고, 출발 단추를 눌러요.' : `${nativeNum(idx + 1)} 번째 길! 이번에는 ${nativeNum(lv.best)} 걸음이면 갈 수 있어요.`),
      300,
    )
    return () => clearTimeout(id)
  }, [idx, lv.best])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const add = (d: Dir) => {
    if (running || won || prog.length >= max) return
    sfx.tap()
    speak(WORD[d], 1.1)
    setProg([...prog, d])
  }

  const run = () => {
    if (running || won || !prog.length) return
    setRunning(true)
    sfx.tap()
    setBot(lv.start)
    // 한 걸음씩 미리 따져서, 막히는 곳이 있으면 거기서 멈춰요
    let cx = lv.start[0]
    let cy = lv.start[1]
    let crash = -1
    for (let i = 0; i < prog.length; i++) {
      const nx = cx + MOVE[prog[i]][0]
      const ny = cy + MOVE[prog[i]][1]
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || lv.rocks.has(`${nx},${ny}`)) {
        crash = i
        break
      }
      cx = nx
      cy = ny
    }
    const steps = crash >= 0 ? crash : prog.length
    let px = lv.start[0]
    let py = lv.start[1]
    for (let i = 0; i < steps; i++) {
      px += MOVE[prog[i]][0]
      py += MOVE[prog[i]][1]
      const at: [number, number] = [px, py]
      later(() => {
        setStep(i)
        setBot(at)
        sfx.note(520 + i * 30)
      }, 450 + i * 550)
    }
    const end = 450 + steps * 550
    if (crash >= 0) {
      later(() => {
        setStep(crash)
        setBump(true)
        sfx.wrong()
        speak('쿵! 막혔어요. 카드를 고쳐 볼까?')
      }, end)
      later(() => {
        setBump(false)
        setBot(lv.start)
        setStep(-1)
        setRunning(false)
        setFails((f) => f + 1)
      }, end + 1300)
      return
    }
    later(() => {
      if (cx === lv.star[0] && cy === lv.star[1]) {
        setWon(true)
        sfx.correct()
        confetti({ particleCount: 110, spread: 90, origin: { y: 0.6 } })
        speak(`${cheer()} 로봇이 별에 도착했어요!`)
        const all = [...results, fails === 0]
        setResults(all)
        later(() => {
          if (idx + 1 >= levels.length) {
            onFinish(all)
            return
          }
          setIdx(idx + 1)
          setProg([])
          setBot(levels[idx + 1].start)
          setStep(-1)
          setRunning(false)
          setWon(false)
          setFails(0)
        }, 2400)
      } else {
        sfx.wrong()
        speak('어? 별까지 못 갔어요. 카드를 더 놓거나 고쳐 볼까?')
        later(() => {
          setBot(lv.start)
          setStep(-1)
          setRunning(false)
          setFails((f) => f + 1)
        }, 1300)
      }
    }, end + 100)
  }

  return (
    <div className="screen game think-game code-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {levels.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🤖' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="cp-main">
        <div className="cp-grid" key={idx}>
          {Array.from({ length: N * N }, (_, i) => {
            const x = i % N
            const y = Math.floor(i / N)
            const isBot = bot[0] === x && bot[1] === y
            const isStar = lv.star[0] === x && lv.star[1] === y
            return (
              <span key={i} className={`cp-cell${lv.rocks.has(`${x},${y}`) ? ' rock' : ''}`}>
                {lv.rocks.has(`${x},${y}`) ? '🪨' : isStar && !(isBot && won) ? '⭐' : ''}
                {isBot && <b className={`cp-bot${bump ? ' bump' : ''}${won ? ' won' : ''}`}>🤖</b>}
              </span>
            )
          })}
        </div>
        <div className="cp-side">
          <div className="cp-prog" aria-label="내 카드">
            {Array.from({ length: max }, (_, i) => (
              <span key={i} className={`cp-slot${prog[i] ? ' full' : ''}${i === step ? ' now' : ''}${bump && i === step ? ' bad' : ''}`}>
                {prog[i] ? ARROW[prog[i]] : ''}
              </span>
            ))}
          </div>
          <div className="cp-cards">
            {(['up', 'left', 'down', 'right'] as Dir[]).map((d) => (
              <button key={d} className={`cp-card cp-${d}`} onClick={() => add(d)} disabled={running || won} aria-label={WORD[d]}>
                {ARROW[d]}
              </button>
            ))}
          </div>
          <div className="cp-tools">
            <button
              className="cp-tool"
              disabled={running || won || !prog.length}
              onClick={() => {
                sfx.tap()
                setProg(prog.slice(0, -1))
              }}
              aria-label="하나 지우기"
            >
              ⌫
            </button>
            <button
              className="cp-tool"
              disabled={running || won || !prog.length}
              onClick={() => {
                sfx.tap()
                setProg([])
              }}
              aria-label="모두 지우기"
            >
              🗑️
            </button>
            <button className="cp-go" disabled={running || won || !prog.length} onClick={run}>
              ▶ 출발
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
