import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import type { Level, World } from '../game/data'
import {
  COUNT_WORDS,
  equationParts,
  equationSpeech,
  makeRound,
  pick,
  storyText,
  type Fact,
  type Question,
} from '../game/questions'
import { Scene } from '../components/Scene'
import { TopBar } from '../components/TopBar'
import { speak, stopSpeaking } from '../lib/speech'
import { sfx } from '../lib/sound'
import { dateKey, type Attempt } from '../lib/storage'

const PRAISE = ['딩동댕! 정답이에요!', '와, 최고예요!', '정말 잘했어요!', '맞았어요! 대단해요!', '우와, 천재다!']
const ENCOURAGE = ['괜찮아, 다시 세어 볼까?', '한 번 더 해 보자!', '그림을 하나씩 눌러서 세어 봐!']

interface Props {
  world: World
  level: Level
  review: Fact[]
  onBack: () => void
  onFinish: (attempts: Attempt[]) => void
}

interface Solved {
  ok: boolean
  tries: number
  ms: number
}

export function Game({ world, level, review, onBack, onFinish }: Props) {
  const [questions] = useState(() => makeRound(world, level, review))
  const [idx, setIdx] = useState(0)
  const [attempts, setAttempts] = useState<Attempt[]>([])

  const handleSolved = ({ ok, tries, ms }: Solved) => {
    const q = questions[idx]
    const attempt: Attempt = { t: Date.now(), d: dateKey(), w: world.id, l: level.id, op: q.op, a: q.a, b: q.b, ok, tries, ms }
    const next = [...attempts, attempt]
    setAttempts(next)
    if (idx + 1 < questions.length) setIdx(idx + 1)
    else onFinish(next)
  }

  return (
    <div className="screen game">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {questions.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < attempts.length ? (attempts[i].ok ? '⭐' : '✅') : i === idx ? world.emoji : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <QuestionView key={idx} q={questions[idx]} isLast={idx + 1 === questions.length} onSolved={handleSolved} />
    </div>
  )
}

function QuestionView({ q, isLast, onSolved }: { q: Question; isLast: boolean; onSolved: (s: Solved) => void }) {
  const [leaving, setLeaving] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [counted, setCountedState] = useState<Record<string, number>>({})
  // 빠르게 연달아 눌러도 숫자가 빠지지 않도록 최신 값을 ref에도 둡니다
  const countedRef = useRef<Record<string, number>>({})
  const setCounted = (next: Record<string, number>) => {
    countedRef.current = next
    setCountedState(next)
  }
  const [wrong, setWrong] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [shake, setShake] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  const startedAt = useRef(0)
  const solvedMs = useRef(0)

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const play = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    const intro = q.review ? '아까 어려웠던 문제야. 다시 해 볼까? ' : ''
    later(() => speak(intro + storyText(q, true)), 350)
    if (q.op === 'sub') {
      later(() => {
        setLeaving(true)
        setCounted({})
        sfx.whoosh()
      }, 2600)
    }
  }

  useEffect(() => {
    startedAt.current = Date.now()
    play()
    return () => timers.current.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tapItem = (key: string) => {
    sfx.pop()
    const cur = countedRef.current
    if (cur[key]) return
    // 10 만들기는 채운 칸과 빈칸을 따로 셉니다
    const scope = q.op === 'ten' ? key[0] : ''
    const n = Object.keys(cur).filter((k) => k.startsWith(scope)).length + 1
    setCounted({ ...cur, [key]: n })
    speak(COUNT_WORDS[n] ?? String(n), 1.05)
  }

  const reveal = () => {
    sfx.correct()
    setRevealed(true)
    speak('짠! 하나씩 세어 볼까?')
  }

  const choose = (c: number) => {
    if (solved || wrong.includes(c)) return
    if (c === q.answer) {
      solvedMs.current = Date.now() - startedAt.current
      setSolved(true)
      setRevealed(true)
      sfx.correct()
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 } })
      speak(`${pick(PRAISE)} ${equationSpeech(q)}!`)
    } else {
      setWrong([...wrong, c])
      setShake(c)
      sfx.wrong()
      speak(pick(ENCOURAGE))
      later(() => setShake(null), 500)
    }
  }

  return (
    <>
      <div className="story">
        <span className="story-hero">{q.scenario.hero}</span>
        <p className="story-text">
          {q.review && <span className="review-tag">다시 도전</span>}
          {storyText(q, false)}
        </p>
        <button
          className="round-btn speaker"
          aria-label="다시 듣기"
          onClick={() => {
            sfx.tap()
            setLeaving(false)
            setCounted({})
            play()
          }}
        >
          🔊
        </button>
      </div>

      <Scene q={q} leaving={leaving} revealed={revealed} counted={counted} onTapItem={tapItem} onReveal={reveal} />

      <div className="equation">
        {equationParts(q).map((p, i) =>
          p === '?' ? (
            <span key={i} className={`eq-answer${solved ? ' solved' : ''}`}>
              {solved ? q.answer : '?'}
            </span>
          ) : (
            <span key={i} className={typeof p === 'number' ? '' : 'eq-op'}>
              {p}
            </span>
          ),
        )}
      </div>

      <div className="choices">
        {solved ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              onSolved({ ok: wrong.length === 0, tries: wrong.length + 1, ms: solvedMs.current })
            }}
          >
            {isLast ? '끝! 🎁' : '다음 ▶'}
          </button>
        ) : (
          q.choices.map((c) => (
            <button
              key={c}
              className={`choice${wrong.includes(c) ? ' wrong' : ''}${shake === c ? ' shake' : ''}`}
              disabled={wrong.includes(c)}
              onClick={() => choose(c)}
            >
              {c}
            </button>
          ))
        )}
      </div>
    </>
  )
}
