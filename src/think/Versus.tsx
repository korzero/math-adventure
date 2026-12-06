import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { callName, getChildName } from '../game/phrases'
import { rand, shuffle } from '../game/questions'
import { eunNeun } from '../game/korean'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 보호자와 대결: 화면 위쪽(거꾸로)은 보호자, 아래쪽은 아이. 같은 문제를 먼저 맞히면 1점 */

const ROUNDS = 8
const THINGS = ['🍎', '⭐', '🐟', '🚗', '🎈', '🍓']

interface Q {
  text: string // 화면에 보일 문제
  say: string
  answer: number
  opts: number[]
  pics?: string // 세어 볼 그림
}

function makeQ(): Q {
  const type = rand(0, 3)
  let text = ''
  let say = ''
  let answer = 0
  let pics: string | undefined
  if (type === 0) {
    const a = rand(1, 9)
    const b = rand(1, 10 - a)
    answer = a + b
    text = `${a} + ${b} = ?`
    say = `${a} 더하기 ${b}${eunNeun(b)}?`
  } else if (type === 1) {
    const a = rand(3, 10)
    const b = rand(1, a - 1)
    answer = a - b
    text = `${a} − ${b} = ?`
    say = `${a} 빼기 ${b}${eunNeun(b)}?`
  } else if (type === 2) {
    const n = rand(3, 9)
    const e = THINGS[rand(0, THINGS.length - 1)]
    pics = e.repeat(n)
    answer = n
    text = '모두 몇 개?'
    say = '모두 몇 개일까?'
  } else {
    const a = rand(1, 20)
    let b = rand(1, 20)
    while (b === a) b = rand(1, 20)
    answer = Math.max(a, b)
    text = `${a}  ${b} 중 더 큰 수는?`
    say = `${a}하고 ${b} 중에 더 큰 수는?`
    return { text, say, answer, opts: shuffle([a, b]) }
  }
  const others = shuffle([answer - 1, answer + 1, answer + 2, answer - 2].filter((v) => v >= 0 && v !== answer)).slice(0, 2)
  return { text, say, answer, opts: shuffle([answer, ...others]), pics }
}

type Side = 'top' | 'bottom'

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Versus({ onBack, onFinish }: Props) {
  const [round, setRound] = useState(0)
  const [q, setQ] = useState(makeQ)
  const [order, setOrder] = useState(() => ({ top: shuffle(q.opts), bottom: q.opts }))
  const [score, setScore] = useState({ top: 0, bottom: 0 })
  const [locked, setLocked] = useState<Side[]>([]) // 틀려서 이번 문제는 쉬는 쪽
  const [winner, setWinner] = useState<Side | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const [over, setOver] = useState(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const kid = getChildName() || '나'
  const call = getChildName() ? `${callName()}, ` : ''

  useEffect(() => {
    const id = window.setTimeout(() => speak(round === 0 ? `보호자와 대결! 먼저 맞히는 사람이 1점! ${q.say}` : q.say), 300)
    return () => clearTimeout(id)
  }, [q, round])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const next = (kidWon: boolean, s: { top: number; bottom: number }) => {
    const all = [...results, kidWon]
    setResults(all)
    later(() => {
      if (round + 1 >= ROUNDS) {
        setOver(true)
        const kidWins = s.bottom > s.top
        if (kidWins) confetti({ particleCount: 160, spread: 110, origin: { y: 0.8 } })
        speak(s.bottom === s.top ? `${s.bottom} 대 ${s.top}, 비겼어요! 둘 다 최고!` : kidWins ? `${s.bottom} 대 ${s.top}! ${call}이겼어요!` : `${s.top} 대 ${s.bottom}, 보호자 승! 다음엔 이길 수 있어요!`)
        later(() => onFinish(all), 3500)
        return
      }
      const nq = makeQ()
      setQ(nq)
      setOrder({ top: shuffle(nq.opts), bottom: nq.opts })
      setRound(round + 1)
      setLocked([])
      setWinner(null)
    }, 1600)
  }

  const tap = (side: Side, v: number) => {
    if (winner || over || locked.includes(side)) return
    if (v !== q.answer) {
      sfx.wrong()
      const l = [...locked, side]
      setLocked(l)
      if (l.length === 2) {
        speak(`정답은 ${q.answer}!`)
        setWinner(null)
        next(false, score)
      }
      return
    }
    sfx.correct()
    setWinner(side)
    const s = { ...score, [side]: score[side] + 1 }
    setScore(s)
    speak(side === 'bottom' ? `${call}먼저 맞혔어요! ${q.answer}!` : `보호자가 먼저! ${q.answer}!`)
    next(side === 'bottom', s)
  }

  const half = (side: Side) => (
    <div className={`vs-half vs-${side}${winner === side ? ' win' : ''}${locked.includes(side) ? ' locked' : ''}`}>
      <div className="vs-head">
        <span className="vs-who">{side === 'top' ? '👩 보호자' : `🧒 ${kid}`}</span>
        <b className="vs-score">{score[side]}</b>
      </div>
      <div className="vs-q">
        {q.pics && <span className="vs-pics">{q.pics}</span>}
        <span>{q.text}</span>
      </div>
      <div className="vs-opts">
        {order[side].map((v) => (
          <button key={v} className={`vs-opt${winner === side && v === q.answer ? ' right' : ''}`} onPointerDown={() => tap(side, v)}>
            {v}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="screen game think-game versus-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="vs-round">
          {over ? '끝!' : `${round + 1} / ${ROUNDS}`}
        </div>
      </TopBar>
      <div className="vs-board">
        {half('top')}
        <div className="vs-mid">⚡</div>
        {half('bottom')}
      </div>
    </div>
  )
}
