import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import type { Level, World } from '../game/data'
import {
  countWord,
  equationParts,
  equationQuestion,
  equationSpeech,
  fromFact,
  makeRound,
  pick,
  solvedMark,
  storyText,
  type Fact,
  type Question,
} from '../game/questions'
import { eunNeun, iGa, waGwa } from '../game/korean'

/** 숫자 뒤 '을/를': 3을, 2를 */
const eulReulN = (n: number) => ([2, 4, 5, 9].includes(n % 10) ? '를' : '을')
import type { ReviewFact } from '../game/stats'
import { cheer, ENCOURAGE } from '../game/phrases'
import { Scene } from '../components/Scene'
import { Pic } from '../components/Pic'
import { TopBar } from '../components/TopBar'
import { speak, stopSpeaking } from '../lib/speech'
import { sfx } from '../lib/sound'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import { dateKey, type Attempt } from '../lib/storage'


interface Props {
  world: World
  level: Level
  review: Fact[]
  /** 틀린 문제 다시 하기: 이 문제들만 그대로 냅니다 */
  fixed?: ReviewFact[]
  numbersOnly: boolean
  voicePraise: boolean
  roundSize: number
  onBack: () => void
  onFinish: (attempts: Attempt[]) => void
}

interface Solved {
  ok: boolean
  tries: number
  ms: number
}

export function Game({ world, level, review, fixed, numbersOnly, voicePraise, roundSize, onBack, onFinish }: Props) {
  const [questions] = useState(() => {
    if (!fixed) return makeRound(world, level, review, roundSize)
    const out: Question[] = []
    for (const f of fixed) out.push({ ...fromFact(world, f, out[out.length - 1]?.scenario), review: true })
    return out
  })
  const [idx, setIdx] = useState(0)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const np = numbersOnly && level.numbersOk

  const handleSolved = ({ ok, tries, ms }: Solved) => {
    const q = questions[idx]
    const attempt: Attempt = {
      t: Date.now(), d: dateKey(), w: world.id, l: fixed?.[idx]?.l ?? level.id, op: q.op, a: q.a, b: q.b, ok, tries, ms,
      ...(q.c !== undefined ? { c: q.c } : {}),
      ...(np ? { np: true } : {}),
    }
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
          stopClip()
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
      <QuestionView
        key={idx}
        q={questions[idx]}
        isLast={idx + 1 === questions.length}
        numbersOnly={np}
        voicePraise={voicePraise}
        onSolved={handleSolved}
      />
    </div>
  )
}

interface QProps {
  q: Question
  isLast: boolean
  numbersOnly: boolean
  voicePraise: boolean
  onSolved: (s: Solved) => void
}

function QuestionView({ q, isLast, numbersOnly, voicePraise, onSolved }: QProps) {
  const [leaving, setLeaving] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [showPicture, setShowPicture] = useState(!numbersOnly)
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
  const parts = equationParts(q)

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const play = (picture = showPicture) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    const intro = q.review ? '아까 어려웠던 문제야. 다시 해 볼까? ' : ''
    const text = picture ? storyText(q, true) : equationQuestion(q)
    later(() => speak(intro + text), 350)
    if ((q.op === 'sub' || q.op === 'borrow' || q.op === 'sub2') && picture) {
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
    const scope = q.op === 'ten' || q.op === 'part' ? key[0] : ''
    const n = Object.keys(cur).filter((k) => k.startsWith(scope)).length + 1
    setCounted({ ...cur, [key]: n })
    speak(countWord(n), 1.05)
  }

  const reveal = () => {
    sfx.correct()
    setRevealed(true)
    speak('짠! 하나씩 세어 볼까?')
  }

  const hint = () => {
    sfx.tap()
    setShowPicture(true)
    setLeaving(false)
    setCounted({})
    play(true)
  }

  const wrongHint = (): string => {
    if (q.op === 'carry') {
      const fill = 10 - q.a
      return `먼저 10을 만들어 봐! ${q.a} 더하기 ${fill}${eunNeun(fill)} 10, 남은 ${q.b - fill}${eunNeun(q.b - fill)}?`
    }
    if (q.op === 'borrow') {
      const left = 10 - q.b
      const ones = q.a - 10
      return `10에서 먼저 빼 봐! 10 빼기 ${q.b}${eunNeun(q.b)} ${left}, ${left} 더하기 ${ones}${eunNeun(ones)}?`
    }
    if (q.op === 'three') {
      const c = q.c ?? 0
      if (q.a + q.b === 10) return `${q.a} 더하기 ${q.b}${eunNeun(q.b)} 10! 10 더하기 ${c}${eunNeun(c)}?`
      if (q.a + c === 10) return `${q.a}${waGwa(q.a)} ${c}${iGa(c)} 만나면 10! 10 더하기 ${q.b}${eunNeun(q.b)}?`
      return `앞의 두 수를 먼저 더해 봐! ${q.a} 더하기 ${q.b}${eunNeun(q.b)} ${q.a + q.b}, 그다음 ${c}${eulReulN(c)} 더하면?`
    }
    if (q.op === 'add2c') {
      const ones = (q.a % 10) + (q.b % 10)
      return `낱개끼리 더하면 ${ones}! 낱개 열 개는 막대 하나로 바꿔요. 막대가 하나 늘어나요.`
    }
    if (q.op === 'add2' || q.op === 'sub2') return '긴 막대는 십, 작은 네모는 하나예요. 막대끼리, 네모끼리 세어 볼까?'
    if (q.op === 'skip') return `${q.c}씩 커져요. 앞의 수에 ${q.c}${eulReulN(q.c ?? 0)} 더해 볼까?`
    if (q.op === 'compare' || q.op === 'fewer') return '하나씩 세어서 비교해 볼까?'
    if (q.op === 'sequence') return '하나, 둘, 셋 하고 순서대로 세어 볼까?'
    if (q.op === 'countdown') return '큰 수부터 하나씩 작아져요. 거꾸로 세어 볼까?'
    if (q.op === 'part' && showPicture) return '빈칸을 하나씩 눌러서 세어 볼까?'
    if (!showPicture) return '어려우면 전구를 눌러서 그림을 봐!'
    return pick(ENCOURAGE)
  }

  const choose = (c: number) => {
    if (solved || wrong.includes(c)) return
    if (c === q.answer) {
      solvedMs.current = Date.now() - startedAt.current
      setSolved(true)
      setRevealed(true)
      sfx.correct()
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 } })
      const clip = voicePraise ? maybePraiseClip() : null
      if (clip) void playClip(clip).then(() => speak(`${equationSpeech(q)}!`))
      else speak(`${cheer()} ${equationSpeech(q)}!`)
    } else {
      setWrong([...wrong, c])
      setShake(c)
      sfx.wrong()
      speak(wrongHint())
      later(() => setShake(null), 500)
    }
  }

  return (
    <>
      <div className="story">
        <span className="story-hero"><Pic s={q.scenario.hero} /></span>
        <p className="story-text">
          {q.review && <span className="review-tag">다시 도전</span>}
          {showPicture ? storyText(q, false) : '식을 보고 답을 골라 봐요! 어려우면 💡를 눌러요.'}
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

      {showPicture ? (
        <Scene
          q={q}
          leaving={leaving}
          revealed={revealed}
          solved={solved}
          counted={counted}
          onTapItem={tapItem}
          onReveal={reveal}
        />
      ) : (
        <div className="scene">
          <button className="hint-btn" onClick={hint}>
            💡 그림 보기
          </button>
        </div>
      )}

      {parts && (
        <div className={`equation${showPicture ? '' : ' big'}`}>
          {parts.map((p, i) =>
            p === '?' ? (
              <span key={i} className={`eq-answer${solved ? ' solved' : ''}`}>
                {solved ? solvedMark(q) : '?'}
              </span>
            ) : (
              <span key={i} className={typeof p === 'number' ? '' : 'eq-op'}>
                {p}
              </span>
            ),
          )}
        </div>
      )}

      <div className={`choices${q.op === 'compare' || q.op === 'fewer' ? ' wide' : ''}`}>
        {solved ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              stopClip()
              onSolved({ ok: wrong.length === 0, tries: wrong.length + 1, ms: solvedMs.current })
            }}
          >
            {isLast ? '끝! 🎁' : '다음 ▶'}
          </button>
        ) : (
          q.choices.map((c) => (
            <button
              key={c}
              className={`choice${q.op === 'match' ? ' picture' : ''}${wrong.includes(c) ? ' wrong' : ''}${shake === c ? ' shake' : ''}`}
              disabled={wrong.includes(c)}
              aria-label={String(c)}
              onClick={() => choose(c)}
            >
              {q.op === 'match' ? (
                <span className="mini-grid" style={{ gridTemplateColumns: `repeat(${Math.min(c, 5)}, 1fr)` }}>
                  {Array.from({ length: c }, (_, i) => (
                    <span key={i}>
                      <Pic s={q.scenario.item} />
                    </span>
                  ))}
                </span>
              ) : (
                c
              )}
            </button>
          ))
        )}
      </div>
    </>
  )
}
