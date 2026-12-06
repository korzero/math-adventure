import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import type { Level, World } from '../game/data'
import { COUNT_WORDS, equationSpeech, makeRound, pick, storyText, type Question } from '../game/questions'
import { Scene } from '../components/Scene'
import { TopBar } from '../components/TopBar'
import { speak, stopSpeaking } from '../lib/speech'
import { sfx } from '../lib/sound'

const PRAISE = ['딩동댕! 정답이에요!', '와, 최고예요!', '정말 잘했어요!', '맞았어요! 대단해요!', '우와, 천재다!']
const ENCOURAGE = ['괜찮아, 다시 세어 볼까?', '한 번 더 해 보자!', '그림을 하나씩 눌러서 세어 봐!']

interface Props {
  world: World
  level: Level
  onBack: () => void
  onFinish: (firstTry: boolean[]) => void
}

export function Game({ world, level, onBack, onFinish }: Props) {
  const [questions] = useState(() => makeRound(world, level))
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])

  const handleSolved = (firstTry: boolean) => {
    const next = [...results, firstTry]
    setResults(next)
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
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? world.emoji : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <QuestionView key={idx} q={questions[idx]} isLast={idx + 1 === questions.length} onSolved={handleSolved} />
    </div>
  )
}

function QuestionView({ q, isLast, onSolved }: { q: Question; isLast: boolean; onSolved: (firstTry: boolean) => void }) {
  const [leaving, setLeaving] = useState(false)
  const [counted, setCounted] = useState<Record<string, number>>({})
  const [wrong, setWrong] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [shake, setShake] = useState<number | null>(null)
  const timers = useRef<number[]>([])

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const play = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    later(() => speak(storyText(q, true)), 350)
    if (q.op === 'sub') {
      later(() => {
        setLeaving(true)
        setCounted({})
        sfx.whoosh()
      }, 2600)
    }
  }

  useEffect(() => {
    play()
    return () => timers.current.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tapItem = (key: string) => {
    sfx.pop()
    if (counted[key]) return
    const n = Object.keys(counted).length + 1
    setCounted({ ...counted, [key]: n })
    speak(COUNT_WORDS[n] ?? String(n), 1.05)
  }

  const choose = (c: number) => {
    if (solved || wrong.includes(c)) return
    if (c === q.answer) {
      setSolved(true)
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
        <p className="story-text">{storyText(q, false)}</p>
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

      <Scene q={q} leaving={leaving} counted={counted} onTapItem={tapItem} />

      <div className="equation">
        <span>{q.a}</span>
        <span className="eq-op">{q.op === 'add' ? '+' : '−'}</span>
        <span>{q.b}</span>
        <span className="eq-op">=</span>
        <span className={`eq-answer${solved ? ' solved' : ''}`}>{solved ? q.answer : '?'}</span>
      </div>

      <div className="choices">
        {solved ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              onSolved(wrong.length === 0)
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
