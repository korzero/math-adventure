import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { eulReul } from '../game/korean'
import { PRAISE } from '../game/phrases'
import { pick } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import type { Dictation as Item } from './more'

interface Props {
  make: () => Item[]
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 받아쓰기: 낱말을 듣고 글자 카드를 차례로 눌러 칸을 채워요 */
export function Dictation({ make, voicePraise, onBack, onFinish }: Props) {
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
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🎧' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <Word key={idx} item={items[idx]} isLast={idx + 1 === items.length} voicePraise={voicePraise} onDone={next} />
    </div>
  )
}

function Word({ item, isLast, voicePraise, onDone }: { item: Item; isLast: boolean; voicePraise: boolean; onDone: (ok: boolean) => void }) {
  const chars = [...item.word.word]
  const [filled, setFilled] = useState(0)
  const [used, setUsed] = useState<number[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [shake, setShake] = useState<number | null>(null)
  const [hint, setHint] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const done = filled === chars.length
  const w = item.word.word

  const ask = () => speak(`${w}! ${w}${eulReul(w)} 써 봐요.`)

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
    const t = item.tiles[i]
    if (t === chars[filled]) {
      sfx.pop()
      const n = filled + 1
      setFilled(n)
      setUsed([...used, i])
      if (n === chars.length) {
        sfx.correct()
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.7 } })
        const clip = voicePraise && mistakes === 0 ? maybePraiseClip() : null
        if (clip) void playClip(clip).then(() => speak(`${w}!`))
        else speak(`${pick(PRAISE)} ${w}!`)
      } else speak(t, 1.05)
    } else {
      sfx.wrong()
      setMistakes(mistakes + 1)
      setShake(i)
      timer.current = window.setTimeout(() => setShake(null), 500)
      // 두 번 틀리면 다음 글자를 살짝 보여 줘요
      if (mistakes >= 1) setHint(true)
      const which = ['첫', '둘째', '셋째', '넷째'][filled]
      speak(chars.length === 1 ? `이건 ${t}. ${w}${eulReul(w)} 찾아요.` : `이건 ${t}. ${w}의 ${which} 글자를 찾아요.`)
    }
  }

  return (
    <>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">잘 듣고 글자를 차례로 눌러요.</p>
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
        {done ? (
          <span className="h-emoji">{item.word.emoji}</span>
        ) : (
          <button className="h-listen" onClick={ask} aria-label="다시 듣기">
            🔊
          </button>
        )}
        <div className="h-parts dict-slots">
          {chars.map((ch, i) => (
            <span key={i} className={i < filled ? `h-char${done ? ' dict-done' : ''}` : `h-box${i === filled ? ' now' : ''}`}>
              {i < filled ? ch : hint && i === filled ? <span className="dict-hint">{ch}</span> : ''}
            </span>
          ))}
        </div>
      </div>

      <div className="choices h-choices dict-tiles">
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
          item.tiles.map((t, i) => (
            <button
              key={i}
              className={`choice h-choice${used.includes(i) ? ' used' : ''}${shake === i ? ' shake' : ''}`}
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
