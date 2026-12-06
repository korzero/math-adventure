import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { PRAISE } from '../game/phrases'
import { pick } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import type { Arrange } from './extra'

interface Props {
  make: () => Arrange[]
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 낱말 카드로 문장 만들기: 문장을 듣고 낱말 카드를 차례로 놓아요 */
export function SentenceBuild({ make, voicePraise, onBack, onFinish }: Props) {
  const [items] = useState(make)
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])

  const next = (ok: boolean) => {
    const all = [...results, ok]
    setResults(all)
    if (idx + 1 < items.length) setIdx(idx + 1)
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
          {items.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🗂️' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <Sentence key={idx} item={items[idx]} isLast={idx + 1 === items.length} voicePraise={voicePraise} onDone={next} />
    </div>
  )
}

function Sentence({ item, isLast, voicePraise, onDone }: { item: Arrange; isLast: boolean; voicePraise: boolean; onDone: (ok: boolean) => void }) {
  const { words, tiles } = item
  const [filled, setFilled] = useState(0)
  const [used, setUsed] = useState<number[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [shake, setShake] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const done = filled === words.length
  const sentence = words.join(' ')

  const ask = () => speak(`${sentence}. 들은 대로 낱말 카드를 차례로 놓아요.`)

  useEffect(() => {
    const id = window.setTimeout(ask, 350)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tap = (i: number) => {
    if (done || used.includes(i)) return
    const t = tiles[i]
    if (t === words[filled]) {
      sfx.pop()
      const n = filled + 1
      setFilled(n)
      setUsed([...used, i])
      if (n === words.length) {
        sfx.correct()
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.7 } })
        const clip = voicePraise && mistakes === 0 ? maybePraiseClip() : null
        if (clip) void playClip(clip).then(() => speak(`${sentence}.`))
        else speak(`${pick(PRAISE)} ${sentence}.`)
      } else speak(t, 1.05)
    } else {
      sfx.wrong()
      setMistakes(mistakes + 1)
      setShake(i)
      timer.current = window.setTimeout(() => setShake(null), 500)
      const which = ['첫', '둘째', '셋째', '넷째'][filled]
      speak(`이건 ${t}. ${which} 낱말은 무엇일까? ${sentence}.`)
    }
  }

  return (
    <>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">잘 듣고 낱말 카드를 차례로 눌러요.</p>
        <button
          className="round-btn speaker"
          aria-label="다시 듣기"
          onClick={() => {
            sfx.tap()
            ask()
          }}
        >
          🔊
        </button>
      </div>

      <div className="scene h-scene">
        <span className="h-emoji small">{item.emoji}</span>
        <div className="sb-slots">
          {words.map((w, i) => (
            <span key={i} className={i < filled ? `sb-word${done ? ' done' : ''}` : `h-box sb-box${i === filled ? ' now' : ''}`}>
              {i < filled ? w : ''}
            </span>
          ))}
        </div>
      </div>

      <div className="choices h-choices sb-tiles">
        {done ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              stopClip()
              onDone(mistakes === 0)
            }}
          >
            {isLast ? '끝! 🎁' : '다음 ▶'}
          </button>
        ) : (
          tiles.map((t, i) => (
            <button
              key={i}
              className={`choice h-choice word${used.includes(i) ? ' used' : ''}${shake === i ? ' shake' : ''}`}
              disabled={used.includes(i)}
              aria-label={t}
              onClick={() => tap(i)}
            >
              {t}
            </button>
          ))
        )}
      </div>
    </>
  )
}
