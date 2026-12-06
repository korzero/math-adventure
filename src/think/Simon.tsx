import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { PRAISE } from '../game/phrases'
import { pick, rand } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

const PADS = [
  { emoji: '🐶', name: '강아지', color: '#ff8a80', freq: 523 },
  { emoji: '🐱', name: '고양이', color: '#ffd54f', freq: 659 },
  { emoji: '🐰', name: '토끼', color: '#81c784', freq: 784 },
  { emoji: '🐻', name: '곰', color: '#64b5f6', freq: 1047 },
]
/** 단계마다 기억할 개수 */
const LENGTHS = [2, 3, 4, 5, 6]
const ON_MS = 650
const GAP_MS = 300

type Phase = 'show' | 'input' | 'good'

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 순서 기억하기: 불이 켜진 순서대로 눌러요. 한 단계마다 하나씩 늘어요 */
export function Simon({ onBack, onFinish }: Props) {
  const [seq, setSeq] = useState<number[]>(() => Array.from({ length: LENGTHS[0] }, () => rand(0, 3)))
  const [level, setLevel] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const [phase, setPhase] = useState<Phase>('show')
  const [lit, setLit] = useState<number | null>(null)
  const [pos, setPos] = useState(0)
  const [missed, setMissed] = useState(false)
  const timers = useRef<number[]>([])

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  /** 순서를 보여 줘요 (부르기 전에 phase를 'show'로, pos를 0으로) */
  const show = (s: number[], intro: string) => {
    clear()
    speak(intro)
    const start = 1600
    s.forEach((p, i) => {
      later(() => {
        setLit(p)
        sfx.note(PADS[p].freq)
      }, start + i * (ON_MS + GAP_MS))
      later(() => setLit(null), start + i * (ON_MS + GAP_MS) + ON_MS)
    })
    later(() => {
      setPhase('input')
      speak('이제 똑같이 눌러 봐요!')
    }, start + s.length * (ON_MS + GAP_MS) + 200)
  }

  useEffect(() => {
    show(seq, '불이 켜지는 순서를 잘 봐요!')
    return () => {
      clear()
      stopSpeaking()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const press = (p: number) => {
    if (phase !== 'input') return
    setLit(p)
    later(() => setLit((x) => (x === p ? null : x)), 250)
    if (seq[pos] !== p) {
      sfx.wrong()
      setMissed(true)
      setPhase('show')
      setPos(0)
      show(seq, '앗, 순서가 달라요. 다시 한 번 볼까?')
      return
    }
    sfx.note(PADS[p].freq)
    if (pos + 1 < seq.length) {
      setPos(pos + 1)
      return
    }
    // 이 단계 성공
    const all = [...results, !missed]
    setResults(all)
    setPhase('good')
    later(() => sfx.correct(), 300)
    if (level + 1 >= LENGTHS.length) {
      confetti({ particleCount: 130, spread: 90, origin: { y: 0.6 } })
      speak(`${pick(PRAISE)} ${seq.length}개를 모두 기억했어요!`)
      later(() => onFinish(all), 2600)
      return
    }
    speak(`${pick(PRAISE)} 이번에는 하나 더!`)
    const nextSeq = [...seq, rand(0, 3)]
    later(() => {
      setSeq(nextSeq)
      setLevel(level + 1)
      setMissed(false)
      setPhase('show')
      setPos(0)
      show(nextSeq, '하나 더 늘었어요. 잘 봐요!')
    }, 2200)
  }

  return (
    <div className="screen game think-game simon-play">
      <TopBar
        onBack={() => {
          clear()
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {LENGTHS.map((n, i) => (
            <span key={i} className={`dot${i === level ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === level ? n : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">{phase === 'show' ? '👀 잘 봐요…' : phase === 'input' ? '👉 이제 똑같이 눌러요!' : '🎉 잘했어요!'}</p>
        <span className="simon-count">
          {Array.from({ length: seq.length }, (_, i) => (
            <i key={i} className={phase === 'good' || (phase === 'input' && i < pos) ? 'on' : ''} />
          ))}
        </span>
      </div>
      <div className="scene">
        <div className={`simon${phase === 'input' ? ' ready' : ''}`}>
          {PADS.map((p, i) => (
            <button
              key={i}
              className={`simon-pad${lit === i ? ' lit' : ''}`}
              style={{ ['--pad' as string]: p.color }}
              aria-label={p.name}
              disabled={phase !== 'input'}
              onClick={() => press(i)}
            >
              {p.emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
