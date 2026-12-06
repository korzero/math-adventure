import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { countWord, eulReul, ieyo, iGa, nativeNum } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { QUIZ_INFO, type QuizKind } from './info'


const ROUNDS = 8
const GOOD = ['딩동댕!', '맞았어요!', '최고예요!', '잘했어요!', '우와!']

const COLORS = [
  { id: 'red', name: '빨간색', css: '#ff5a5a' },
  { id: 'orange', name: '주황색', css: '#ff9f43' },
  { id: 'yellow', name: '노란색', css: '#ffd93d' },
  { id: 'green', name: '초록색', css: '#4cd07d' },
  { id: 'blue', name: '파란색', css: '#4d9de0' },
  { id: 'purple', name: '보라색', css: '#a26be0' },
  { id: 'pink', name: '분홍색', css: '#ff8cc6' },
]

const SHAPES = [
  { id: 'circle', name: '동그라미' },
  { id: 'triangle', name: '세모' },
  { id: 'square', name: '네모' },
  { id: 'star', name: '별' },
  { id: 'heart', name: '하트' },
]

const ANIMALS = [
  { id: 'dog', name: '강아지', emoji: '🐶', sound: '멍멍' },
  { id: 'cat', name: '고양이', emoji: '🐱', sound: '야옹' },
  { id: 'cow', name: '소', emoji: '🐮', sound: '음매' },
  { id: 'pig', name: '돼지', emoji: '🐷', sound: '꿀꿀' },
  { id: 'duck', name: '오리', emoji: '🦆', sound: '꽥꽥' },
  { id: 'chick', name: '병아리', emoji: '🐥', sound: '삐약삐약' },
  { id: 'sheep', name: '양', emoji: '🐑', sound: '매에' },
  { id: 'frog', name: '개구리', emoji: '🐸', sound: '개굴개굴' },
  { id: 'lion', name: '사자', emoji: '🦁', sound: '어흥' },
]

const THINGS = [
  { name: '사과', emoji: '🍎' },
  { name: '딸기', emoji: '🍓' },
  { name: '병아리', emoji: '🐥' },
  { name: '별', emoji: '⭐' },
  { name: '자동차', emoji: '🚗' },
  { name: '공룡', emoji: '🦕' },
]

/** 그림자로 보아도 모양이 뚜렷한 것들 */
const SHADOWS = [
  { id: 'elephant', name: '코끼리', emoji: '🐘' },
  { id: 'giraffe', name: '기린', emoji: '🦒' },
  { id: 'turtle', name: '거북이', emoji: '🐢' },
  { id: 'rabbit', name: '토끼', emoji: '🐇' },
  { id: 'butterfly', name: '나비', emoji: '🦋' },
  { id: 'fish', name: '물고기', emoji: '🐟' },
  { id: 'rooster', name: '닭', emoji: '🐓' },
  { id: 'crab', name: '게', emoji: '🦀' },
  { id: 'octopus', name: '문어', emoji: '🐙' },
  { id: 'dino', name: '공룡', emoji: '🦕' },
  { id: 'plane', name: '비행기', emoji: '✈️' },
  { id: 'bike', name: '자전거', emoji: '🚲' },
  { id: 'snail', name: '달팽이', emoji: '🐌' },
  { id: 'tree', name: '나무', emoji: '🌲' },
]

interface Option {
  id: string
  name: string // 틀렸을 때 "이건 ○○예요"
  view: React.ReactNode
}

interface Round {
  answer: string
  options: Option[]
  prompt: string // 문제 말
  scene?: { emoji: string; n: number } // 하나 둘 셋에서 셀 그림
  shadow?: string // 그림자 찾기에서 보여 줄 그림자
  good: string // 맞혔을 때 덧붙이는 말
  wrong: (o: Option) => string
}

function ShapeSvg({ id, color }: { id: string; color: string }) {
  const p = { fill: color, stroke: '#3b2a52', strokeWidth: 5, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 100 100" className="shape-svg" aria-hidden>
      {id === 'circle' && <circle cx="50" cy="50" r="40" {...p} />}
      {id === 'triangle' && <polygon points="50,10 92,88 8,88" {...p} />}
      {id === 'square' && <rect x="12" y="12" width="76" height="76" rx="6" {...p} />}
      {id === 'star' && (
        <polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38" {...p} />
      )}
      {id === 'heart' && <path d="M50 88 C10 60 4 36 20 22 C34 10 48 20 50 30 C52 20 66 10 80 22 C96 36 90 60 50 88 Z" {...p} />}
    </svg>
  )
}

function Dots({ n }: { n: number }) {
  return (
    <span className="num-dots" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  )
}

function makeRound(kind: QuizKind, prev: string | null): Round {
  const fresh = <T extends { id: string }>(list: T[]) => pick(list.filter((x) => x.id !== prev))
  switch (kind) {
    case 'colors': {
      const ans = fresh(COLORS)
      const opts = shuffle([ans, ...shuffle(COLORS.filter((c) => c !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        prompt: `${ans.name} 풍선을 눌러요!`,
        good: `${ans.name}!`,
        options: opts.map((c) => ({ id: c.id, name: c.name, view: <span className="l-balloon" style={{ background: c.css }} /> })),
        wrong: (o) => `이건 ${o.name}${ieyo(o.name)}. ${ans.name} 풍선을 찾아볼까?`,
      }
    }
    case 'shapes': {
      const ans = fresh(SHAPES)
      const colors = shuffle(COLORS)
      const opts = shuffle([ans, ...shuffle(SHAPES.filter((s) => s !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        prompt: `${ans.name}${eulReul(ans.name)} 찾아요!`,
        good: `${ans.name}!`,
        options: opts.map((s, i) => ({ id: s.id, name: s.name, view: <ShapeSvg id={s.id} color={colors[i].css} /> })),
        wrong: (o) => `이건 ${o.name}${ieyo(o.name)}. ${ans.name}${eulReul(ans.name)} 찾아볼까?`,
      }
    }
    case 'animals': {
      const ans = fresh(ANIMALS)
      const opts = shuffle([ans, ...shuffle(ANIMALS.filter((a) => a !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        prompt: `${ans.sound}! ${ans.sound}! 누구 소리일까?`,
        good: `${ans.name}${ieyo(ans.name)}! ${ans.sound}!`,
        options: opts.map((a) => ({ id: a.id, name: a.name, view: <span className="l-emoji">{a.emoji}</span> })),
        wrong: (o) => {
          const a = ANIMALS.find((x) => x.id === o.id)!
          return `이건 ${a.name}${ieyo(a.name)}. ${a.sound}! 다시 들어 봐요. ${ans.sound}! ${ans.sound}!`
        },
      }
    }
    case 'shadow': {
      const ans = fresh(SHADOWS)
      const opts = shuffle([ans, ...shuffle(SHADOWS.filter((s) => s !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        prompt: '이건 누구 그림자일까?',
        shadow: ans.emoji,
        good: `${ans.name}${ieyo(ans.name)}!`,
        options: opts.map((s) => ({ id: s.id, name: s.name, view: <span className="l-emoji">{s.emoji}</span> })),
        wrong: (o) => `이건 ${o.name}${ieyo(o.name)}. 그림자 모양을 잘 봐요.`,
      }
    }
    case 'count': {
      let n = rand(1, 5)
      if (String(n) === prev) n = (n % 5) + 1
      const thing = pick(THINGS)
      const others = shuffle([1, 2, 3, 4, 5].filter((x) => x !== n)).slice(0, 2)
      const opts = shuffle([n, ...others])
      return {
        answer: String(n),
        prompt: `${thing.name}${iGa(thing.name)} 몇 개일까? 하나씩 눌러서 세어 봐요.`,
        scene: { emoji: thing.emoji, n },
        good: `${nativeNum(n)} 개!`,
        options: opts.map((x) => ({
          id: String(x),
          name: `${nativeNum(x)} 개`,
          view: (
            <span className="l-num">
              <b>{x}</b>
              <Dots n={x} />
            </span>
          ),
        })),
        wrong: () => '다시 세어 볼까? 하나씩 눌러 봐요.',
      }
    }
  }
}

interface Props {
  kind: QuizKind
  onBack: () => void
  onDone: () => void
}

export function Quiz({ kind, onBack, onDone }: Props) {
  const [step, setStep] = useState(0)
  const [round, setRound] = useState(() => makeRound(kind, null))
  const [picked, setPicked] = useState<string | null>(null) // 맞힌 답
  const [shake, setShake] = useState<string | null>(null)
  const [counted, setCounted] = useState<number[]>([])
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const id = window.setTimeout(() => speak(round.prompt), 350)
    return () => clearTimeout(id)
  }, [round])
  useEffect(() => () => clearTimeout(timer.current), [])

  const tapOption = (o: Option) => {
    if (picked) return
    if (o.id === round.answer) {
      sfx.correct()
      setPicked(o.id)
      speak(`${pick(GOOD)} ${round.good}`)
      timer.current = window.setTimeout(() => {
        if (step + 1 >= ROUNDS) {
          confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
          onDone()
          return
        }
        setStep(step + 1)
        setPicked(null)
        setCounted([])
        setRound(makeRound(kind, round.answer))
      }, 1600)
    } else {
      sfx.wrong()
      setShake(o.id)
      window.setTimeout(() => setShake(null), 500)
      if (kind === 'count') setCounted([]) // 처음부터 다시 세기
      speak(round.wrong(o))
    }
  }

  const tapThing = (i: number) => {
    if (counted.includes(i)) return
    const next = [...counted, i]
    setCounted(next)
    sfx.pop()
    speak(countWord(next.length), 1)
  }

  const info = QUIZ_INFO[kind]
  return (
    <div className={`screen little-play quiz-${kind}`}>
      <TopBar onBack={onBack}>
        <div className="l-progress" aria-label={`${step + 1}번째`}>
          {Array.from({ length: ROUNDS }, (_, i) => (
            <span key={i} className={i < step || (i === step && picked) ? 'done' : i === step ? 'now' : ''}>
              {info.emoji}
            </span>
          ))}
        </div>
      </TopBar>
      <button className="l-prompt" onClick={() => speak(round.prompt)}>
        🔊 {round.prompt.replace(' 하나씩 눌러서 세어 봐요.', '')}
      </button>
      {round.shadow && (
        <div className="l-scene">
          <span className={`l-shadow${picked ? ' lit' : ''}`} aria-label="그림자">
            {round.shadow}
          </span>
        </div>
      )}
      {round.scene && (
        <div className="l-scene">
          {Array.from({ length: round.scene.n }, (_, i) => {
            const order = counted.indexOf(i)
            return (
              <button key={i} className={`l-thing${order >= 0 ? ' counted' : ''}`} onClick={() => tapThing(i)}>
                {round.scene!.emoji}
                {order >= 0 && <span className="l-badge">{order + 1}</span>}
              </button>
            )
          })}
        </div>
      )}
      <div className="l-options">
        {round.options.map((o) => (
          <button
            key={`${step}-${o.id}`}
            className={`l-option${picked === o.id ? ' right' : ''}${picked && picked !== o.id ? ' fade' : ''}${shake === o.id ? ' shake' : ''}`}
            onClick={() => tapOption(o)}
            aria-label={o.name}
          >
            {o.view}
          </button>
        ))}
      </div>
    </div>
  )
}
