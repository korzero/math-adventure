import { useEffect, useRef, useState, type MouseEvent } from 'react'
import confetti from 'canvas-confetti'
import { MINI_LEVELS, type WorldId } from '../game/data'
import { answerOf, equationQuestion, equationSpeech, factKey, pick, randomArithmetic, shuffle, type Fact } from '../game/questions'
import { TopBar } from '../components/TopBar'
import { speak, stopSpeaking } from '../lib/speech'
import { sfx } from '../lib/sound'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import { dateKey, type Attempt } from '../lib/storage'
import { PRAISE } from '../game/phrases'

const COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac']

interface Props {
  world: WorldId
  voicePraise: boolean
  count: number
  onBack: () => void
  onFinish: (attempts: Attempt[]) => void
}

interface BalloonSpec {
  n: number
  color: string
  dur: number
  delay: number
}

/** 정답 + 근처 숫자 4개를 풍선에 (0~10) */
function makeBalloons(answer: number, round: number): BalloonSpec[] {
  const pool = shuffle([-3, -2, -1, 1, 2, 3].map((d) => answer + d).filter((x) => x >= 0 && x <= 10))
  return shuffle([answer, ...pool.slice(0, 4)]).map((n, i) => ({
    n,
    color: COLORS[(i + round * 2) % COLORS.length],
    dur: 9 + Math.random() * 3,
    delay: -Math.random() * 6,
  }))
}

function makeFacts(count: number): Fact[] {
  const out: Fact[] = []
  const seen = new Set<string>()
  while (out.length < count) {
    const f = randomArithmetic()
    if (seen.has(factKey(f))) continue
    seen.add(factKey(f))
    out.push(f)
  }
  return out
}

export function Balloon({ world, voicePraise, count, onBack, onFinish }: Props) {
  const [rounds] = useState(() => makeFacts(count).map((f, i) => ({ f, balloons: makeBalloons(answerOf(f), i) })))
  const facts = rounds.map((r) => r.f)
  const [idx, setIdx] = useState(0)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [wrong, setWrong] = useState<number[]>([])
  const [popped, setPopped] = useState<number | null>(null)
  const started = useRef(0)
  const timer = useRef(0)
  const { f, balloons } = rounds[idx]
  const answer = answerOf(f)

  useEffect(() => {
    started.current = Date.now()
    const t = window.setTimeout(() => speak(`정답 풍선을 터뜨려요! ${equationQuestion(f)}`), 300)
    return () => clearTimeout(t)
  }, [f])

  useEffect(() => () => clearTimeout(timer.current), [])

  const tap = (n: number, e: MouseEvent) => {
    if (popped !== null || wrong.includes(n)) return
    if (n === answer) {
      setPopped(n)
      sfx.pop()
      sfx.correct()
      confetti({ particleCount: 80, spread: 70, origin: { x: e.clientX / innerWidth, y: e.clientY / innerHeight } })
      const clip = voicePraise ? maybePraiseClip() : null
      if (clip) void playClip(clip).then(() => speak(`${equationSpeech(f)}!`))
      else speak(`${pick(PRAISE)} ${equationSpeech(f)}!`)
      const attempt: Attempt = {
        t: Date.now(), d: dateKey(), w: world, l: MINI_LEVELS.balloon, op: f.op, a: f.a, b: f.b,
        ok: wrong.length === 0, tries: wrong.length + 1, ms: Date.now() - started.current,
      }
      const next = [...attempts, attempt]
      timer.current = window.setTimeout(() => {
        stopClip()
        if (idx + 1 < facts.length) {
          setAttempts(next)
          setWrong([])
          setPopped(null)
          setIdx(idx + 1)
        } else onFinish(next)
      }, 2600)
    } else {
      setWrong([...wrong, n])
      sfx.wrong()
      speak('다른 풍선을 찾아 볼까?')
    }
  }

  return (
    <div className="screen balloon-game">
      <TopBar
        onBack={() => {
          stopSpeaking()
          stopClip()
          onBack()
        }}
      >
        <div className="progress">
          {facts.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < attempts.length ? (attempts[i].ok ? '⭐' : '✅') : i === idx ? '🎈' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="balloon-question">
        <span>{f.a}</span>
        <span className="eq-op">{f.op === 'add' ? '+' : '−'}</span>
        <span>{f.b}</span>
        <span className="eq-op">=</span>
        <span className={`eq-answer${popped !== null ? ' solved' : ''}`}>{popped !== null ? answer : '?'}</span>
        <button className="round-btn" aria-label="다시 듣기" onClick={() => speak(equationQuestion(f))}>
          🔊
        </button>
      </div>
      <div className="sky" key={idx}>
        {balloons.map((b, i) => (
          <div
            key={b.n}
            className="balloon-rise"
            style={{ left: `${6 + i * 18.5}%`, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }}
          >
            <button
              className={`balloon${popped === b.n ? ' popped' : ''}${wrong.includes(b.n) ? ' missed' : ''}`}
              style={{ ['--c' as string]: b.color }}
              onClick={(e) => tap(b.n, e)}
            >
              {b.n}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
