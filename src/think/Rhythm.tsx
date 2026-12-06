import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { pick } from '../game/questions'
import { iGa, nativeNum } from '../game/korean'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 리듬 따라 하기: 동물이 북을 치면, 똑같은 박자로 따라 쳐요 */

const BEAT = 520 // 한 박(ms)
/** 북을 치는 사이의 길이(박). 1은 "쿵", 0.5는 "쿵쿵"처럼 빠르게 */
const PATTERNS: number[][][] = [
  [[1, 1], [1, 1, 1]],
  [[0.5, 0.5, 1], [1, 0.5, 0.5]],
  [[1, 0.5, 0.5, 1], [0.5, 0.5, 1, 1]],
  [[0.5, 0.5, 0.5, 0.5, 1], [1, 1, 0.5, 0.5]],
  [[0.5, 0.5, 1, 0.5, 0.5], [1, 0.5, 0.5, 0.5, 0.5]],
]
const PLAYERS = [
  { emoji: '🐻', name: '곰' },
  { emoji: '🐰', name: '토끼' },
  { emoji: '🐸', name: '개구리' },
  { emoji: '🐵', name: '원숭이' },
  { emoji: '🦁', name: '사자' },
]

/** 친 시각들 → 사이 길이. 박자가 맞는지: 빠르기는 아이마다 달라서, 사이의 비율만 봐요 */
function matches(want: number[], taps: number[]): boolean {
  if (taps.length !== want.length + 1) return false
  const gaps = taps.slice(1).map((t, i) => t - taps[i])
  const unit = gaps.reduce((a, b) => a + b, 0) / want.reduce((a, b) => a + b, 0)
  return gaps.every((g, i) => Math.abs(g / unit - want[i]) <= Math.max(0.28, want[i] * 0.4))
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Rhythm({ onBack, onFinish }: Props) {
  const [levels] = useState(() => PATTERNS.map((pair) => pick(pair)))
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState<'listen' | 'play' | 'right' | 'wrong'>('listen')
  const [lit, setLit] = useState(-1) // 들려줄 때 반짝이는 박
  const [taps, setTaps] = useState<number[]>([])
  const [fails, setFails] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const [hit, setHit] = useState(0)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  const want = levels[idx]
  const count = want.length + 1
  const player = PLAYERS[idx % PLAYERS.length]

  /** 동물이 북을 쳐 보여요 */
  const demo = (intro: string) => {
    clear()
    setPhase('listen')
    setTaps([])
    setLit(-1)
    speak(intro)
    let at = 2300
    for (let i = 0; i < count; i++) {
      const k = i
      later(() => {
        setLit(k)
        sfx.drum()
      }, at)
      if (i < want.length) at += want[i] * BEAT * 1.4
    }
    later(() => {
      setLit(-1)
      setPhase('play')
      speak('이제 따라 쳐 봐요!', 1)
    }, at + 700)
  }

  useEffect(() => {
    const id = window.setTimeout(() => demo(idx === 0 ? `${player.name}${iGa(player.name)} 북을 쳐요! 잘 듣고 똑같이 따라 쳐요.` : `${nativeNum(idx + 1)} 번째 노래! ${player.name}${iGa(player.name)} 쳐요. 잘 들어 봐요.`), 300)
    return () => {
      clearTimeout(id)
      clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx])
  useEffect(() => () => stopSpeaking(), [])

  const tap = () => {
    if (phase !== 'play') return
    sfx.drum()
    setHit((h) => h + 1)
    const next = [...taps, performance.now()]
    setTaps(next)
    if (next.length < count) return
    if (matches(want, next)) {
      setPhase('right')
      sfx.correct()
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.7 } })
      speak(`${cheer()} 박자가 딱 맞아요!`)
      const all = [...results, fails === 0]
      setResults(all)
      later(() => (idx + 1 >= levels.length ? onFinish(all) : setIdx(idx + 1)), 2200)
    } else {
      setPhase('wrong')
      setFails((f) => f + 1)
      sfx.wrong()
      later(() => demo('음, 조금 달라요. 다시 들어 볼까?'), 900)
    }
  }

  return (
    <div className="screen game think-game rhythm-play">
      <TopBar
        onBack={() => {
          clear()
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {levels.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🥁' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="story">
        <span className="story-hero">{player.emoji}</span>
        <p className="story-text">
          {phase === 'listen' ? '잘 들어요…' : phase === 'play' ? '똑같이 따라 쳐요!' : phase === 'right' ? '딱 맞아요!' : '다시 들어 볼까?'}
        </p>
        <button className="round-btn speaker" aria-label="다시 듣기" disabled={phase === 'listen'} onClick={() => demo('다시 들려줄게요.')}>
          🔈
        </button>
      </div>
      <div className="rh-beats" aria-label="박자">
        {Array.from({ length: count }, (_, i) => {
          // 다음 박까지 짧으면 작은 동그라미
          const short = i < want.length && want[i] < 1
          const on = phase === 'listen' ? i === lit : i < taps.length
          return <span key={i} className={`rh-beat${short ? ' short' : ''}${on ? ' on' : ''}${phase === 'right' ? ' right' : ''}`} />
        })}
      </div>
      <button
        className={`rh-drum${phase === 'play' ? ' ready' : ''}`}
        key={hit}
        onPointerDown={tap}
        aria-label="북 치기"
        disabled={phase !== 'play'}
      >
        🥁
      </button>
    </div>
  )
}
