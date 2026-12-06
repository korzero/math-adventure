import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { nativeNum } from '../game/korean'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 점판 모양 만들기: 점을 차례로 이어 모양을 만들고, 처음 점으로 돌아오면 완성 */

const N = 5
type P = [number, number]

/** 한 줄에 있는 꼭짓점은 빼요 (변 위의 점) */
function corners(pts: P[]): P[] {
  const out = pts.filter((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length]
    const b = pts[(i + 1) % pts.length]
    return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0
  })
  return out.length === pts.length ? out : corners(out)
}

const area = (pts: P[]) => Math.abs(pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0)) / 2

/** 변끼리 엇갈리는지 */
function crosses(pts: P[]): boolean {
  const seg = (i: number): [P, P] => [pts[i], pts[(i + 1) % pts.length]]
  const ccw = (a: P, b: P, c: P) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      if (j === i + 1 || (i === 0 && j === pts.length - 1)) continue
      const [a, b] = seg(i)
      const [c, d] = seg(j)
      if (ccw(a, b, c) * ccw(a, b, d) < 0 && ccw(c, d, a) * ccw(c, d, b) < 0) return true
    }
  return false
}

const len2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
const isRect = (c: P[]) =>
  c.length === 4 && c.every((p, i) => {
    const a = c[(i + 3) % 4]
    const b = c[(i + 1) % 4]
    return (a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1]) === 0
  })

interface Task {
  say: string
  short: string
  ok: (c: P[], pts: P[]) => boolean
  hint: (c: P[]) => string
}
const TASKS: Task[] = [
  { short: '세모', say: '세모를 만들어요. 꼭짓점이 세 개예요.', ok: (c) => c.length === 3, hint: (c) => `꼭짓점이 ${nativeNum(c.length)} 개예요. 세모는 세 개!` },
  { short: '네모', say: '네모를 만들어요. 꼭짓점이 네 개예요.', ok: (c) => c.length === 4, hint: (c) => `꼭짓점이 ${nativeNum(c.length)} 개예요. 네모는 네 개!` },
  { short: '반듯한 네모', say: '네 변의 길이가 모두 같은 반듯한 네모를 만들어요.', ok: (c) => isRect(c) && len2(c[0], c[1]) === len2(c[1], c[2]), hint: () => '네 변의 길이가 모두 같아야 해요. 점을 세어 봐요.' },
  { short: '긴 네모', say: '옆으로 길쭉한 긴 네모를 만들어요. 모서리가 반듯해요.', ok: (c) => isRect(c) && len2(c[0], c[1]) !== len2(c[1], c[2]), hint: () => '모서리가 반듯하고, 한쪽이 더 긴 네모예요.' },
  { short: '큰 세모', say: '아주 큰 세모를 만들어요. 점판을 넓게 써 봐요.', ok: (c, pts) => c.length === 3 && area(pts) >= 6, hint: (c) => (c.length === 3 ? '조금 더 크게 만들어 볼까?' : '세모는 꼭짓점이 세 개예요.') },
  { short: '꼭짓점 다섯 개', say: '꼭짓점이 다섯 개인 모양을 만들어요. 집 모양처럼!', ok: (c) => c.length === 5, hint: (c) => `꼭짓점이 ${nativeNum(c.length)} 개예요. 다섯 개를 만들어요.` },
]

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Geoboard({ onBack, onFinish }: Props) {
  const [tasks] = useState(() => [...TASKS.slice(0, 2), ...shuffle(TASKS.slice(2)).slice(0, 3)])
  const [idx, setIdx] = useState(0)
  const [pts, setPts] = useState<P[]>([])
  const [closed, setClosed] = useState(false)
  const [bad, setBad] = useState(false)
  const [fails, setFails] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const task = tasks[idx]

  useEffect(() => {
    const id = window.setTimeout(() => speak(idx === 0 ? `점판 모양 만들기! 점을 차례로 눌러 선을 이어요. 처음 점을 다시 누르면 완성! ${task.say}` : task.say), 300)
    return () => clearTimeout(id)
  }, [idx, task.say])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const reset = () => {
    setPts([])
    setClosed(false)
    setBad(false)
  }

  const check = (shape: P[]) => {
    setClosed(true)
    if (crosses(shape)) {
      sfx.wrong()
      setBad(true)
      setFails((f) => f + 1)
      speak('선이 엇갈렸어요. 다시 만들어 볼까?')
      later(reset, 1800)
      return
    }
    const c = corners(shape)
    if (!task.ok(c, shape)) {
      sfx.wrong()
      setBad(true)
      setFails((f) => f + 1)
      speak(task.hint(c))
      later(reset, 2200)
      return
    }
    sfx.correct()
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } })
    speak(`${cheer()} ${task.short} 완성! 꼭짓점이 ${nativeNum(c.length)} 개, 변도 ${nativeNum(c.length)} 개예요.`)
    const all = [...results, fails === 0]
    setResults(all)
    later(() => {
      if (idx + 1 >= tasks.length) return onFinish(all)
      reset()
      setFails(0)
      setIdx(idx + 1)
    }, 3000)
  }

  const tapDot = (p: P) => {
    if (closed) return
    if (pts.length >= 3 && p[0] === pts[0][0] && p[1] === pts[0][1]) {
      sfx.pop()
      check(pts)
      return
    }
    if (pts.some((q) => q[0] === p[0] && q[1] === p[1])) {
      sfx.wrong()
      speak(pts.length >= 3 ? '처음 점을 누르면 모양이 닫혀요.' : '다른 점을 골라요.')
      return
    }
    sfx.tap()
    setPts([...pts, p])
  }

  const S = 100
  const at = (p: P) => `${p[0] * S + 50},${p[1] * S + 50}`
  return (
    <div className="screen game think-game geo-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {tasks.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '📍' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">{task.short}를 만들어요</p>
        <button className="round-btn speaker" aria-label="다시 듣기" onClick={() => speak(task.say)}>
          🔈
        </button>
      </div>
      <div className="geo-main">
        <svg className={`geo-board${bad ? ' bad' : ''}${closed && !bad ? ' done' : ''}`} viewBox={`0 0 ${N * S} ${N * S}`}>
          {closed && <polygon points={pts.map(at).join(' ')} className="geo-fill" />}
          {pts.length > 1 && <polyline points={(closed ? [...pts, pts[0]] : pts).map(at).join(' ')} className="geo-line" />}
          {Array.from({ length: N * N }, (_, i) => {
            const p: P = [i % N, Math.floor(i / N)]
            const k = pts.findIndex((q) => q[0] === p[0] && q[1] === p[1])
            return (
              <g key={i} className="geo-dot-g" onPointerDown={() => tapDot(p)}>
                <circle cx={p[0] * S + 50} cy={p[1] * S + 50} r={46} className="geo-hit" />
                <circle cx={p[0] * S + 50} cy={p[1] * S + 50} r={k === 0 && pts.length >= 3 && !closed ? 17 : 12} className={`geo-dot${k >= 0 ? ' on' : ''}${k === 0 && pts.length >= 3 && !closed ? ' first' : ''}`} />
              </g>
            )
          })}
        </svg>
        <div className="geo-tools">
          <button className="cp-tool" disabled={closed || !pts.length} aria-label="하나 지우기" onClick={() => setPts(pts.slice(0, -1))}>
            ⌫
          </button>
          <button className="cp-tool" disabled={closed || !pts.length} aria-label="모두 지우기" onClick={reset}>
            🗑️
          </button>
        </div>
      </div>
    </div>
  )
}
