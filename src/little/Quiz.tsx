import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { countWord, eulReul, hasBatchim, ieyo, iGa, nativeNum } from '../game/korean'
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

/** 크기를 견줄 것 (같은 그림을 크게·중간·작게) */
const SIZE_THINGS = [
  { name: '코끼리', emoji: '🐘' },
  { name: '사과', emoji: '🍎' },
  { name: '곰', emoji: '🐻' },
  { name: '자동차', emoji: '🚗' },
  { name: '나무', emoji: '🌳' },
  { name: '풍선', emoji: '🎈' },
  { name: '별', emoji: '⭐' },
  { name: '물고기', emoji: '🐟' },
  { name: '공', emoji: '⚽' },
  { name: '케이크', emoji: '🎂' },
]
const SIZE_SCALE = [0.42, 0.7, 1]

/** 처음 배우는 낱말: 과일·먹을 것·물건·옷 */
const WORDS = [
  { id: 'banana', name: '바나나', emoji: '🍌' },
  { id: 'grape', name: '포도', emoji: '🍇' },
  { id: 'watermelon', name: '수박', emoji: '🍉' },
  { id: 'strawberry', name: '딸기', emoji: '🍓' },
  { id: 'carrot', name: '당근', emoji: '🥕' },
  { id: 'corn', name: '옥수수', emoji: '🌽' },
  { id: 'bread', name: '빵', emoji: '🍞' },
  { id: 'milk', name: '우유', emoji: '🥛' },
  { id: 'egg', name: '달걀', emoji: '🥚' },
  { id: 'icecream', name: '아이스크림', emoji: '🍦' },
  { id: 'ball', name: '공', emoji: '⚽' },
  { id: 'umbrella', name: '우산', emoji: '☂️' },
  { id: 'book', name: '책', emoji: '📕' },
  { id: 'cup', name: '컵', emoji: '🥤' },
  { id: 'spoon', name: '숟가락', emoji: '🥄' },
  { id: 'shoe', name: '신발', emoji: '👟' },
  { id: 'hat', name: '모자', emoji: '👒' },
  { id: 'sock', name: '양말', emoji: '🧦' },
  { id: 'clock', name: '시계', emoji: '⏰' },
  { id: 'key', name: '열쇠', emoji: '🔑' },
  { id: 'flower', name: '꽃', emoji: '🌷' },
  { id: 'moon', name: '달', emoji: '🌙' },
  { id: 'sun', name: '해', emoji: '☀️' },
  { id: 'bear', name: '곰 인형', emoji: '🧸' },
]

const VEHICLES = [
  { id: 'ambulance', name: '구급차', emoji: '🚑', sound: '삐뽀삐뽀' },
  { id: 'fire', name: '소방차', emoji: '🚒', sound: '애앵 애앵' },
  { id: 'train', name: '기차', emoji: '🚂', sound: '칙칙폭폭' },
  { id: 'car', name: '자동차', emoji: '🚗', sound: '빵빵' },
  { id: 'heli', name: '헬리콥터', emoji: '🚁', sound: '두두두두' },
  { id: 'ship', name: '배', emoji: '🚢', sound: '뿌우우' },
  { id: 'plane', name: '비행기', emoji: '✈️', sound: '슈웅' },
  { id: 'moto', name: '오토바이', emoji: '🏍️', sound: '부릉부릉' },
  { id: 'bike', name: '자전거', emoji: '🚲', sound: '따르릉 따르릉' },
]

/** 다른 하나 찾기: [같은 그림, 다른 그림] — 같은 무리라 조금 헷갈리게 */
const ODD_PAIRS: [{ name: string; emoji: string }, { name: string; emoji: string }][] = [
  [{ name: '사과', emoji: '🍎' }, { name: '귤', emoji: '🍊' }],
  [{ name: '강아지', emoji: '🐶' }, { name: '고양이', emoji: '🐱' }],
  [{ name: '자동차', emoji: '🚗' }, { name: '버스', emoji: '🚌' }],
  [{ name: '별', emoji: '⭐' }, { name: '하트', emoji: '❤️' }],
  [{ name: '물고기', emoji: '🐟' }, { name: '복어', emoji: '🐡' }],
  [{ name: '해바라기', emoji: '🌻' }, { name: '튤립', emoji: '🌷' }],
  [{ name: '바나나', emoji: '🍌' }, { name: '레몬', emoji: '🍋' }],
  [{ name: '곰', emoji: '🐻' }, { name: '판다', emoji: '🐼' }],
  [{ name: '축구공', emoji: '⚽' }, { name: '농구공', emoji: '🏀' }],
  [{ name: '토끼', emoji: '🐰' }, { name: '햄스터', emoji: '🐹' }],
  [{ name: '딸기', emoji: '🍓' }, { name: '체리', emoji: '🍒' }],
  [{ name: '병아리', emoji: '🐥' }, { name: '오리', emoji: '🦆' }],
]

/** 누가 먹을까? 동물과 좋아하는 먹이 */
const FEEDS = [
  { id: 'rabbit', animal: '토끼', emoji: '🐰', food: '당근', foodEmoji: '🥕' },
  { id: 'monkey', animal: '원숭이', emoji: '🐵', food: '바나나', foodEmoji: '🍌' },
  { id: 'dog', animal: '강아지', emoji: '🐶', food: '뼈다귀', foodEmoji: '🦴' },
  { id: 'mouse', animal: '생쥐', emoji: '🐭', food: '치즈', foodEmoji: '🧀' },
  { id: 'panda', animal: '판다', emoji: '🐼', food: '대나무', foodEmoji: '🎋' },
  { id: 'squirrel', animal: '다람쥐', emoji: '🐿️', food: '밤', foodEmoji: '🌰' },
  { id: 'bee', animal: '꿀벌', emoji: '🐝', food: '꽃', foodEmoji: '🌻' },
  { id: 'cat', animal: '고양이', emoji: '🐱', food: '생선', foodEmoji: '🐟' },
  { id: 'bear', animal: '곰', emoji: '🐻', food: '꿀', foodEmoji: '🍯' },
  { id: 'caterpillar', animal: '애벌레', emoji: '🐛', food: '나뭇잎', foodEmoji: '🍃' },
]

/** 어느 쪽이 많을까? 셀 그림 */
const MORE_THINGS = ['🍪', '🍓', '🐟', '⭐', '🎈', '🐞', '🍬', '🌸']

/** 우리 몸: 무엇으로 ~할까? */
const BODY = [
  { id: 'eye', name: '눈', emoji: '👀', ask: '무엇으로 볼까?', good: '눈으로 봐요!' },
  { id: 'nose', name: '코', emoji: '👃', ask: '무엇으로 냄새를 맡을까?', good: '코로 냄새를 맡아요! 킁킁!' },
  { id: 'ear', name: '귀', emoji: '👂', ask: '무엇으로 소리를 들을까?', good: '귀로 소리를 들어요!' },
  { id: 'mouth', name: '입', emoji: '👄', ask: '무엇으로 노래를 부를까?', good: '입으로 노래해요! 랄랄라!' },
  { id: 'hand', name: '손', emoji: '✋', ask: '무엇으로 박수를 칠까?', good: '손으로 박수를 쳐요! 짝짝짝!' },
  { id: 'foot', name: '발', emoji: '🦶', ask: '무엇으로 공을 찰까?', good: '발로 공을 차요! 뻥!' },
  { id: 'tooth', name: '이', emoji: '🦷', ask: '무엇으로 꼭꼭 씹을까?', good: '이로 꼭꼭 씹어요!' },
]

const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')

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
  hero?: string // 문제 위에 크게 보여 줄 그림 (누가 먹을까의 동물)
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
    case 'size': {
      const thing = pick(SIZE_THINGS.filter((t) => t.emoji !== prev?.slice(1)))
      const big = Math.random() < 0.5
      const target = big ? 2 : 0
      const word = big ? '가장 큰' : '가장 작은'
      const order = shuffle([0, 1, 2])
      return {
        answer: `${target}${thing.emoji}`,
        prompt: `${word} ${thing.name}${eulReul(thing.name)} 눌러요!`,
        good: `${word} ${thing.name}${ieyo(thing.name)}!`,
        options: order.map((s) => ({
          id: `${s}${thing.emoji}`,
          name: ['작은 것', '중간 것', '큰 것'][s],
          view: (
            <span className="l-emoji" style={{ transform: `scale(${SIZE_SCALE[s]})` }}>
              {thing.emoji}
            </span>
          ),
        })),
        wrong: () => `음, 다시 봐요. ${word} ${thing.name}${eulReul(thing.name)} 찾아요.`,
      }
    }
    case 'words': {
      const ans = fresh(WORDS)
      const opts = shuffle([ans, ...shuffle(WORDS.filter((w) => w !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        prompt: `${ans.name}${eulReul(ans.name)} 찾아요!`,
        good: `${ans.name}!`,
        options: opts.map((w) => ({ id: w.id, name: w.name, view: <span className="l-emoji">{w.emoji}</span> })),
        wrong: (o) => `이건 ${o.name}${ieyo(o.name)}. ${ans.name}${eulReul(ans.name)} 찾아볼까?`,
      }
    }
    case 'vehicles': {
      const ans = fresh(VEHICLES)
      const opts = shuffle([ans, ...shuffle(VEHICLES.filter((v) => v !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        prompt: `${ans.sound}! 무슨 소리일까?`,
        good: `${ans.name}${ieyo(ans.name)}! ${ans.sound}!`,
        options: opts.map((v) => ({ id: v.id, name: v.name, view: <span className="l-emoji">{v.emoji}</span> })),
        wrong: (o) => {
          const v = VEHICLES.find((x) => x.id === o.id)!
          return `이건 ${v.name}${ieyo(v.name)}. ${v.sound}! 다시 들어 봐요. ${ans.sound}!`
        },
      }
    }
    case 'odd': {
      const pair = pick(ODD_PAIRS.filter((p) => !p.some((x) => x.emoji === prev)))
      const [same, odd] = Math.random() < 0.5 ? pair : [pair[1], pair[0]]
      const opts = shuffle([
        { id: 'a', ...same },
        { id: 'b', ...same },
        { id: odd.emoji, ...odd },
      ])
      return {
        answer: odd.emoji,
        prompt: '혼자만 다른 그림은 무엇일까?',
        good: `${odd.name}${iGa(odd.name)} 혼자 달라요!`,
        options: opts.map((o) => ({ id: o.id, name: o.name, view: <span className="l-emoji">{o.emoji}</span> })),
        wrong: () => `이건 ${same.name}${ieyo(same.name)}. ${same.name}${eunNeunW(same.name)} 두 번 나와요. 혼자만 다른 그림을 찾아요.`,
      }
    }
    case 'feed': {
      const ans = fresh(FEEDS)
      const opts = shuffle([ans, ...shuffle(FEEDS.filter((f) => f !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        hero: ans.emoji,
        prompt: `${ans.animal}${eunNeunW(ans.animal)} 무엇을 좋아할까?`,
        good: `${ans.food}! 냠냠, 맛있어요!`,
        options: opts.map((f) => ({ id: f.id, name: f.food, view: <span className="l-emoji">{f.foodEmoji}</span> })),
        wrong: (o) => `이건 ${o.name}${ieyo(o.name)}. ${ans.animal}${eunNeunW(ans.animal)} 무엇을 좋아할까?`,
      }
    }
    case 'more': {
      const emoji = pick(MORE_THINGS)
      const a = rand(1, 5)
      let b = rand(1, 7)
      while (Math.abs(a - b) < 2) b = rand(1, 7)
      const many = Math.random() < 0.6
      const target = (a > b) === many ? 'a' : 'b'
      const word = many ? '더 많은' : '더 적은'
      return {
        answer: target,
        prompt: `${word} 쪽을 눌러요!`,
        good: `${word} 쪽이에요!`,
        options: [
          { id: 'a', n: a },
          { id: 'b', n: b },
        ].map((o) => ({
          id: o.id,
          name: `${nativeNum(o.n)} 개`,
          view: (
            <span className="l-many" aria-hidden>
              {Array.from({ length: o.n }, (_, i) => (
                <i key={i}>{emoji}</i>
              ))}
            </span>
          ),
        })),
        wrong: () => `음, 잘 봐요. ${word} 쪽은 어디일까?`,
      }
    }
    case 'body': {
      const ans = fresh(BODY)
      const opts = shuffle([ans, ...shuffle(BODY.filter((b) => b !== ans)).slice(0, 2)])
      return {
        answer: ans.id,
        prompt: ans.ask,
        good: ans.good,
        options: opts.map((b) => ({ id: b.id, name: b.name, view: <span className="l-emoji">{b.emoji}</span> })),
        wrong: (o) => `이건 ${o.name}${ieyo(o.name)}. ${ans.ask}`,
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
      {round.hero && (
        <div className="l-scene">
          <span className="l-hero">{round.hero}</span>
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
