import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { ChoiceGame } from '../components/ChoiceGame'
import { TopBar } from '../components/TopBar'
import type { ChoiceQuestion } from '../game/choice'
import { eulReul, ieyo } from '../game/korean'
import { cheer } from '../game/phrases'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, speakEn, speakThenEn, stopSpeaking } from '../lib/speech'
import { ABC_WORDS, LETTERS, koName, listenQuestion } from './abc'

/** 알파벳 놀이 가운데 따로 화면을 쓰는 것: 알파벳 판, 글자 찾기, 알파벳 기차 */

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 화면을 떠나면 예약한 일과 소리를 멈춰요 */
function useLater() {
  const timers = useRef<number[]>([])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])
  return (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
}

function Dots({ total, at, results }: { total: number; at: number; results: boolean[] }) {
  return (
    <div className="progress">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`dot${i === at ? ' now' : ''}`}>
          {i < results.length ? (results[i] ? '⭐' : '✅') : i === at ? '🔤' : ''}
        </span>
      ))}
    </div>
  )
}

// ---------- 알파벳 판: 눌러서 듣고, 배운 글자로 맞혀 보기 ----------

const LEARN = 5

export function AbcBoard({
  voicePraise,
  onBack,
  onFinish,
}: {
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[], questions: ChoiceQuestion[]) => void
}) {
  const [now, setNow] = useState('A')
  const [seen, setSeen] = useState<string[]>([])
  const [quiz, setQuiz] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => speak('알파벳 판! 글자를 눌러서 듣고, 따라 말해 봐요.'), 300)
    return () => {
      clearTimeout(id)
      stopSpeaking()
    }
  }, [])

  if (quiz)
    return (
      <ChoiceGame
        make={() => shuffle(seen).slice(0, LEARN).map(listenQuestion)}
        icon="🔤"
        className="hangul-game"
        voicePraise={voicePraise}
        onBack={onBack}
        onFinish={onFinish}
      />
    )

  const hear = (l: string) => {
    setNow(l)
    if (!seen.includes(l)) setSeen([...seen, l])
    speakEn(`${l}. ${ABC_WORDS[l][0]}.`, `${ABC_WORDS[l][2]}!`)
  }
  const [en, emoji, ko] = ABC_WORDS[now]
  const left = LEARN - seen.length
  return (
    <div className="screen game hangul-game abc-play">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">알파벳 판</h2>
      </TopBar>
      <div className="abc-board">
        <button className="abc-big" key={now} onClick={() => hear(now)} aria-label={`${now} ${en} 듣기`}>
          <b>
            {now}
            {now.toLowerCase()}
          </b>
          <span className="abc-pic">{emoji}</span>
          <span className="abc-en">{en}</span>
          <small>{ko} 🔊</small>
        </button>
        <div className="abc-side">
          <div className="abc-keys">
            {LETTERS.map((l) => (
              <button key={l} className={`abc-key${l === now ? ' now' : ''}${seen.includes(l) ? ' seen' : ''}`} onClick={() => hear(l)} aria-label={l}>
                {l}
              </button>
            ))}
          </div>
          <button
            className="next-btn"
            disabled={left > 0}
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              setQuiz(true)
            }}
          >
            {left > 0 ? `${left}글자 더 눌러 봐요` : '맞혀 보기 ⭐'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------- 글자 찾기: 섞인 글자에서 같은 글자(큰 글자·작은 글자) 모두 찾기 ----------

const FIND_ROUNDS = 4
const HIDDEN = 4

/** 큰 I와 작은 l은 모양이 같아서 i와 L로만 보여 줘요 */
const face = (l: string, lower: boolean) => (l === 'I' ? 'i' : l === 'L' ? 'L' : lower ? l.toLowerCase() : l)

function findBoard(target: string): string[] {
  const others = shuffle(LETTERS.filter((l) => l !== target)).slice(0, 8)
  return shuffle([...Array.from({ length: HIDDEN }, (_, i) => face(target, i % 2 === 1)), ...others.map((l) => face(l, Math.random() < 0.5))])
}

export function AbcFind({ onBack, onFinish }: Props) {
  const [targets] = useState(() => shuffle(LETTERS).slice(0, FIND_ROUNDS))
  const [boards] = useState(() => targets.map(findBoard))
  const [round, setRound] = useState(0)
  const [found, setFound] = useState<number[]>([])
  const [miss, setMiss] = useState(false)
  const [shake, setShake] = useState<number | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const later = useLater()
  const target = targets[round]
  const done = found.length === HIDDEN

  const ask = () => speakEn(`${target}. ${target}.`, `${koName(target)}! 큰 글자와 작은 글자를 모두 찾아요.`)
  useEffect(() => {
    const id = window.setTimeout(ask, 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  const tap = (i: number) => {
    if (done || found.includes(i)) return
    const l = boards[round][i].toUpperCase()
    if (l !== target) {
      sfx.wrong()
      setMiss(true)
      setShake(i)
      later(() => setShake(null), 450)
      speakThenEn(`이건 ${koName(l)}${ieyo(koName(l))}. ${koName(target)}${eulReul(koName(target))} 찾아요.`, target)
      return
    }
    const all = [...found, i]
    setFound(all)
    if (all.length < HIDDEN) {
      sfx.pop()
      speakEn(target)
      return
    }
    sfx.correct()
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } })
    speakEn(`${target}!`, cheer())
    const res = [...results, !miss]
    setResults(res)
    later(() => {
      if (round + 1 === FIND_ROUNDS) return onFinish(res)
      setRound(round + 1)
      setFound([])
      setMiss(false)
    }, 2600)
  }

  return (
    <div className="screen game hangul-game abc-play">
      <TopBar onBack={onBack}>
        <Dots total={FIND_ROUNDS} at={round} results={results} />
      </TopBar>
      <div className="story">
        <span className="story-hero">🔎</span>
        <p className="story-text">
          {face(target, false)} {target === 'I' || target === 'L' ? '' : `${target.toLowerCase()} `}모두 찾아요 ({found.length}/{HIDDEN})
        </p>
        <button className="round-btn speaker" aria-label="다시 듣기" onClick={ask}>
          🔊
        </button>
      </div>
      <div className="abc-tiles" key={round}>
        {boards[round].map((f, i) => (
          <button key={i} className={`abc-tile${found.includes(i) ? ' hit' : ''}${shake === i ? ' shake' : ''}`} onClick={() => tap(i)} aria-label={f}>
            {f}
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- 알파벳 기차: A부터 Z까지 차례대로 태우기 ----------

const TRAINS = ['ABCDEFG', 'HIJKLMN', 'OPQRSTU', 'VWXYZ'].map((s) => s.split(''))

export function AbcTrain({ onBack, onFinish }: Props) {
  const [boards] = useState(() => TRAINS.map((t) => shuffle(t)))
  const [round, setRound] = useState(0)
  const [n, setN] = useState(0)
  const [miss, setMiss] = useState(false)
  const [shake, setShake] = useState<string | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const later = useLater()
  const cars = TRAINS[round]
  const done = n === cars.length

  const ask = () => speak(round === 0 && n === 0 ? '알파벳 기차! 에이부터 차례대로 글자를 태워요.' : n === 0 ? `다음 기차! ${koName(cars[0])}부터 태워요.` : '다음 글자는 무엇일까?')
  useEffect(() => {
    const id = window.setTimeout(ask, 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  const tap = (l: string) => {
    if (done || cars.indexOf(l) < n) return
    if (l !== cars[n]) {
      sfx.wrong()
      setMiss(true)
      setShake(l)
      later(() => setShake(null), 450)
      // 앞 글자를 다시 들려줘서 이어지는 글자를 떠올리게
      const before = cars.slice(Math.max(0, n - 2), n)
      if (before.length) speakThenEn('다음 글자는 무엇일까?', before.join(', '))
      else speak(`${koName(cars[0])}부터 태워요.`)
      return
    }
    setN(n + 1)
    if (n + 1 < cars.length) {
      sfx.pop()
      speakEn(l)
      return
    }
    sfx.correct()
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 } })
    speakEn(`${cars.join(', ')}!`, cheer())
    const res = [...results, !miss]
    setResults(res)
    later(() => {
      if (round + 1 === TRAINS.length) return onFinish(res)
      setRound(round + 1)
      setN(0)
      setMiss(false)
    }, 6500)
  }

  return (
    <div className="screen game hangul-game abc-play">
      <TopBar onBack={onBack}>
        <Dots total={TRAINS.length} at={round} results={results} />
      </TopBar>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">차례대로 글자를 태워요</p>
        <button className="round-btn speaker" aria-label="다시 듣기" onClick={ask}>
          🔊
        </button>
      </div>
      <div className={`abc-train${done ? ' go' : ''}`} key={`t${round}`}>
        <span className="abc-loco">🚂</span>
        {cars.map((l, i) => (
          <span key={l} className={`abc-car${i < n ? ' on' : ''}${i === n ? ' next' : ''}`}>
            {i < n ? l : i === n ? '?' : ''}
          </span>
        ))}
      </div>
      <div className="abc-tiles" key={round}>
        {boards[round].map((l) => (
          <button key={l} className={`abc-tile${cars.indexOf(l) < n ? ' gone' : ''}${shake === l ? ' shake' : ''}`} onClick={() => tap(l)} aria-label={l}>
            {l}
          </button>
        ))}
      </div>
    </div>
  )
}
