import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { PRAISE } from '../game/phrases'
import { pick } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import { HANGUL_KINDS, ieyoW, makeHangulRound, type Choice, type HangulKind, type HQuestion } from './questions'

interface Props {
  kind: HangulKind
  count: number
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function HangulGame({ kind, count, voicePraise, onBack, onFinish }: Props) {
  const [questions] = useState(() => makeHangulRound(kind, count))
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const info = HANGUL_KINDS.find((k) => k.kind === kind)!

  const next = (ok: boolean) => {
    const all = [...results, ok]
    setResults(all)
    if (idx + 1 < questions.length) setIdx(idx + 1)
    else onFinish(all)
  }

  return (
    <div className="screen game hangul-game">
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
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? info.emoji : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <QuestionView
        key={idx}
        q={questions[idx]}
        isLast={idx + 1 === questions.length}
        voicePraise={voicePraise}
        onSolved={next}
      />
    </div>
  )
}

function QuestionView({ q, isLast, voicePraise, onSolved }: { q: HQuestion; isLast: boolean; voicePraise: boolean; onSolved: (ok: boolean) => void }) {
  const [wrong, setWrong] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [shake, setShake] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const id = window.setTimeout(() => speak(q.say), 350)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
  }, [q])

  const choose = (c: Choice) => {
    if (solved || wrong.includes(c.id)) return
    if (c.id === q.answer) {
      setSolved(true)
      sfx.correct()
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.7 } })
      const clip = voicePraise ? maybePraiseClip() : null
      if (clip) void playClip(clip).then(() => speak(q.reveal.say))
      else speak(`${pick(PRAISE)} ${q.reveal.say}`)
    } else {
      setWrong([...wrong, c.id])
      setShake(c.id)
      sfx.wrong()
      // 무엇을 눌렀는지 알려 주고 다시 하게
      const name = c.text && c.text.length === 1 ? `'${c.name}'` : c.name
      speak(`이건 ${name}${ieyoW(c.name)}. 다시 해 볼까? ${q.say}`)
      timer.current = window.setTimeout(() => setShake(null), 500)
    }
  }

  const s = q.show
  return (
    <>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">{q.prompt}</p>
        <button
          className="round-btn speaker"
          aria-label="다시 듣기"
          onClick={() => {
            sfx.tap()
            speak(q.say)
          }}
        >
          🔊
        </button>
      </div>

      <div className="scene h-scene">
        {s.listen && !solved && (
          <button className="h-listen" onClick={() => speak(q.say)} aria-label="다시 듣기">
            🔊
          </button>
        )}
        {s.emoji && <span className="h-emoji">{s.emoji}</span>}
        {s.parts && (
          <div className="h-parts">
            {s.parts.map((p, i) =>
              p === '?' ? (
                <span key={i} className={`h-box${solved ? ' solved' : ''}`}>
                  {solved ? q.answer : '?'}
                </span>
              ) : (
                <span key={i} className={p === '+' || p === '=' ? 'eq-op' : 'h-char'}>
                  {p}
                </span>
              ),
            )}
          </div>
        )}
        {s.text && !s.parts && <span className={`h-word${s.text.length === 1 ? ' jamo' : ''}`}>{s.text}</span>}
        {solved && (
          <div className="h-reveal">
            {q.reveal.emoji && q.reveal.emoji !== s.emoji && <span className="h-reveal-emoji">{q.reveal.emoji}</span>}
            {q.reveal.text && q.reveal.text !== s.text && <span className="h-reveal-text">{q.reveal.text}</span>}
          </div>
        )}
      </div>

      <div className="choices h-choices">
        {solved ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              stopClip()
              onSolved(wrong.length === 0)
            }}
          >
            {isLast ? '끝! 🎁' : '다음 ▶'}
          </button>
        ) : (
          q.choices.map((c) => (
            <button
              key={c.id}
              className={`choice h-choice${c.emoji ? ' pic' : ''}${c.text && c.text.length > 1 ? ' word' : ''}${wrong.includes(c.id) ? ' wrong' : ''}${shake === c.id ? ' shake' : ''}`}
              disabled={wrong.includes(c.id)}
              aria-label={c.name}
              onClick={() => choose(c)}
            >
              {c.emoji ?? c.text}
            </button>
          ))
        )}
      </div>
    </>
  )
}
