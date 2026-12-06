import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { MINI_LEVELS, type WorldId } from '../game/data'
import { answerOf, countWord, equationSpeech, factKey, pick, rand, type Fact } from '../game/questions'
import { TopBar } from '../components/TopBar'
import { speak, stopSpeaking } from '../lib/speech'
import { sfx } from '../lib/sound'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import { dateKey, type Attempt } from '../lib/storage'
import { PRAISE } from '../game/phrases'

const STONES = Array.from({ length: 11 }, (_, i) => i)

/** 수직선 위에서 앞으로(더하기) 또는 뒤로(빼기) 뛰기 */
function makeFacts(count: number): Fact[] {
  const out: Fact[] = []
  const seen = new Set<string>()
  while (out.length < count) {
    let f: Fact
    if (Math.random() < 0.55) {
      const a = rand(0, 8)
      f = { op: 'add', a, b: rand(1, Math.min(5, 10 - a)) }
    } else {
      const a = rand(2, 10)
      f = { op: 'sub', a, b: rand(1, Math.min(5, a)) }
    }
    if (seen.has(factKey(f))) continue
    seen.add(factKey(f))
    out.push(f)
  }
  return out
}

const storyOf = (f: Fact) =>
  `공룡이 ${f.a}번 돌에 있어요. ${f.op === 'add' ? '앞으로' : '뒤로'} ${f.b}칸 뛰면 몇 번 돌에 갈까요?`

interface Props {
  world: WorldId
  voicePraise: boolean
  count: number
  onBack: () => void
  onFinish: (attempts: Attempt[]) => void
}

export function Stones({ world, voicePraise, count, onBack, onFinish }: Props) {
  const [facts] = useState(() => makeFacts(count))
  const [idx, setIdx] = useState(0)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [pos, setPos] = useState(facts[0].a)
  const [hops, setHops] = useState(0)
  const [wrong, setWrong] = useState<number[]>([])
  const [splash, setSplash] = useState<number | null>(null)
  const [solved, setSolved] = useState(false)
  const [busy, setBusy] = useState(false)
  const timers = useRef<number[]>([])
  const started = useRef(0)
  const f = facts[idx]
  const answer = answerOf(f)

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  useEffect(() => {
    started.current = Date.now()
    const t = window.setTimeout(() => speak(storyOf(f)), 500)
    return () => clearTimeout(t)
  }, [f])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const tapStone = (n: number) => {
    if (solved || busy || wrong.includes(n)) return
    sfx.tap()
    if (n !== answer) {
      setWrong([...wrong, n])
      setSplash(n)
      sfx.wrong()
      speak('퐁당! 한 칸씩 세어 볼까?')
      later(() => setSplash(null), 700)
      return
    }
    // 한 칸씩 뛰면서 셉니다
    setBusy(true)
    const dir = f.op === 'add' ? 1 : -1
    for (let k = 1; k <= f.b; k++) {
      later(() => {
        setPos(f.a + dir * k)
        setHops((h) => h + 1)
        sfx.pop()
        speak(countWord(k), 1.1)
      }, k * 650)
    }
    later(() => {
      setSolved(true)
      setBusy(false)
      sfx.correct()
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } })
      const clip = voicePraise ? maybePraiseClip() : null
      if (clip) void playClip(clip).then(() => speak(`${equationSpeech(f)}!`))
      else speak(`${pick(PRAISE)} ${equationSpeech(f)}!`)
    }, f.b * 650 + 500)
  }

  const next = () => {
    stopSpeaking()
    stopClip()
    const attempt: Attempt = {
      t: Date.now(), d: dateKey(), w: world, l: MINI_LEVELS.stones, op: f.op, a: f.a, b: f.b,
      ok: wrong.length === 0, tries: wrong.length + 1, ms: Date.now() - started.current,
    }
    const list = [...attempts, attempt]
    if (idx + 1 < facts.length) {
      setAttempts(list)
      setIdx(idx + 1)
      setPos(facts[idx + 1].a)
      setWrong([])
      setSolved(false)
    } else onFinish(list)
  }

  return (
    <div className="screen stones-game">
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
              {i < attempts.length ? (attempts[i].ok ? '⭐' : '✅') : i === idx ? '🦖' : ''}
            </span>
          ))}
        </div>
      </TopBar>

      <div className="story">
        <span className="story-hero">{f.op === 'add' ? '➡️' : '⬅️'}</span>
        <p className="story-text">{storyOf(f).replace('공룡이', '🦖 공룡이')}</p>
        <button className="round-btn speaker" aria-label="다시 듣기" onClick={() => speak(storyOf(f))}>
          🔊
        </button>
      </div>

      <div className="river">
        <div className="stone-line">
          <div className={`dino${f.op === 'sub' ? ' back' : ''}`} style={{ left: `${((pos + 0.5) / STONES.length) * 100}%` }}>
            <span key={hops} className="dino-jump">
              🦖
            </span>
          </div>
          {STONES.map((n) => (
            <button
              key={n}
              className={`river-stone${n === f.a ? ' start' : ''}${wrong.includes(n) ? ' wrong' : ''}${solved && n === answer ? ' goal' : ''}`}
              onClick={() => tapStone(n)}
            >
              {n}
              {splash === n && <span className="splash">💦</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="equation">
        {solved ? (
          <>
            <span>{f.a}</span>
            <span className="eq-op">{f.op === 'add' ? '+' : '−'}</span>
            <span>{f.b}</span>
            <span className="eq-op">=</span>
            <span className="eq-answer solved">{answer}</span>
          </>
        ) : (
          <span className="stone-hint">
            {f.a}번 돌에서 {f.op === 'add' ? '앞으로 ➡️' : '⬅️ 뒤로'} {f.b}칸
          </span>
        )}
      </div>

      <div className="choices">
        {solved && (
          <button className="next-btn" onClick={next}>
            {idx + 1 === facts.length ? '끝! 🎁' : '다음 ▶'}
          </button>
        )}
      </div>
    </div>
  )
}
