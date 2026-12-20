import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { eunNeun, nativeNum } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/**
 * 숫자 낚시: 물고기에 적힌 수를 더해서 목표 수를 꼭 맞게 만들어요 (10 가르기·모으기).
 * 넘치면 물고기를 놓아 주고 다시 해요.
 */

const ROUNDS = 5
const FISH = ['🐟', '🐠', '🐡']

interface Fish {
  id: number
  n: number
  emoji: string
  flip: boolean
  delay: number
  /** 0이면 연못, 1부터는 낚은 차례 */
  at: number
}

/** 목표 수: 점점 10으로 */
const targets = () => [rand(5, 6), rand(7, 8), 10, rand(8, 9), 10]

/** 물고기 여섯: 더해서 목표가 되는 짝 둘은 꼭 넣어요 */
function makeFish(t: number): Fish[] {
  const a = rand(1, t - 1)
  let b = rand(1, t - 1)
  for (let g = 0; g < 20 && (b === a || b === t - a); g++) b = rand(1, t - 1)
  const nums = shuffle([a, t - a, b, t - b, rand(1, t - 1), rand(1, t - 1)])
  return nums.map((n, i) => ({ id: i, n, emoji: pick(FISH), flip: Math.random() < 0.5, delay: Math.random() * 1.5, at: 0 }))
}

/** 남은 물고기 몇 마리로 꼭 need를 만들 수 있을까 */
function canMake(nums: number[], need: number): boolean {
  if (need === 0) return true
  return nums.some((n, i) => n <= need && canMake(nums.slice(i + 1), need - n))
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Fishing({ onBack, onFinish }: Props) {
  const [goals] = useState(targets)
  const [round, setRound] = useState(0)
  const [fish, setFish] = useState(() => makeFish(goals[0]))
  const [missed, setMissed] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const [state, setState] = useState<'play' | 'done' | 'over'>('play')
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const goal = goals[round]
  const caught = fish.filter((f) => f.at > 0).sort((x, y) => x.at - y.at)
  const pond = fish.filter((f) => f.at === 0)
  const sum = caught.reduce((s, f) => s + f.n, 0)

  useEffect(() => {
    const id = window.setTimeout(
      () => speak(round === 0 ? `숫자 낚시! 물고기를 눌러서 낚아요. 물고기 수를 더해서 꼭 ${goal}${eunNeun(goal)} 만들어요. 넘치면 안 돼요!` : `이번에는 ${goal} 만들기!`),
      300,
    )
    return () => clearTimeout(id)
  }, [round, goal])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const release = () => {
    setFish((all) => all.map((f) => ({ ...f, at: 0 })))
    setState('play')
  }

  const tap = (f: Fish) => {
    if (state !== 'play') return
    const now = [...caught, f]
    const total = sum + f.n
    const left = pond.filter((x) => x.id !== f.id)
    setFish(fish.map((x) => (x.id === f.id ? { ...x, at: now.length } : x)))
    const eq = now.map((x) => x.n).join(' 더하기 ')
    if (total === goal) {
      sfx.correct()
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 } })
      const all = [...results, !missed]
      setResults(all)
      setState('done')
      speak(`${eq}${eunNeun(f.n)} ${total}! ${cheer()}`)
      later(() => {
        if (round + 1 >= ROUNDS) {
          onFinish(all)
          return
        }
        setRound(round + 1)
        setFish(makeFish(goals[round + 1]))
        setMissed(false)
        setState('play')
      }, 2600)
      return
    }
    if (total > goal) {
      sfx.wrong()
      setMissed(true)
      setState('over')
      speak(`앗, ${total}! ${goal}보다 많아졌어요. 물고기를 놓아 주고 다시 해 봐요.`)
      later(release, 2200)
      return
    }
    sfx.pop()
    const need = goal - total
    if (!canMake(left.map((x) => x.n), need)) {
      // 남은 물고기로는 꼭 맞출 수 없어요: 틀린 것은 아니니 다시 하게 해요
      setState('over')
      speak(`지금 ${total}. ${need} 더 있어야 하는데, 남은 물고기로는 딱 맞출 수 없어요. 다시 해 봐요.`)
      later(release, 2600)
      return
    }
    speak(`${nativeNum(f.n)}! 지금 ${total}. ${goal}까지 ${need} 더!`)
  }

  return (
    <div className="screen game think-game fishing-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {goals.map((g, i) => (
            <span key={i} className={`dot${i === round ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === round ? g : ''}
            </span>
          ))}
        </div>
      </TopBar>

      <div className="fs-top">
        <div className={`fs-bucket${state === 'done' ? ' done' : state === 'over' ? ' over' : ''}`} aria-live="polite">
          <span className="fs-goal">
            <b>{goal}</b> 만들기
          </span>
          <span className="fs-eq">
            {caught.length ? caught.map((f) => f.n).join(' + ') : '🪣'}
            {caught.length > 0 && (
              <>
                {' = '}
                <b>{sum}</b>
              </>
            )}
          </span>
          <span className="fs-meter" aria-hidden>
            {Array.from({ length: goal }, (_, i) => (
              <i key={i} className={i < sum ? 'on' : ''} />
            ))}
          </span>
        </div>
        {caught.length > 0 && state === 'play' && (
          <button className="big-btn secondary fs-reset" onClick={release}>
            🔄 놓아 주기
          </button>
        )}
      </div>

      <div className="fs-pond" key={round}>
        {pond.map((f) => (
          <button
            key={f.id}
            className="fs-fish"
            style={{ '--delay': `${-f.delay}s`, gridColumn: (f.id % 3) + 1, gridRow: Math.floor(f.id / 3) + 1 } as CSSProperties}
            onPointerDown={() => tap(f)}
            aria-label={`물고기 ${f.n}`}
          >
            <span className={`fs-e${f.flip ? ' flip' : ''}`}>{f.emoji}</span>
            <b>{f.n}</b>
          </button>
        ))}
        <span className="fs-weed w1" aria-hidden>
          🌿
        </span>
        <span className="fs-weed w2" aria-hidden>
          🪸
        </span>
      </div>
    </div>
  )
}
