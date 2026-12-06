import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { iGa } from '../game/korean'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 밀기 퍼즐: 빈칸 옆 조각을 눌러 밀어서 그림을 맞춰요 */

const PICS = [
  { emoji: '🐶', name: '강아지' },
  { emoji: '🐱', name: '고양이' },
  { emoji: '🦁', name: '사자' },
  { emoji: '🐼', name: '판다' },
  { emoji: '🐸', name: '개구리' },
  { emoji: '🦄', name: '유니콘' },
  { emoji: '🍉', name: '수박' },
  { emoji: '🚗', name: '자동차' },
]
/** 판마다 크기와 섞는 횟수 */
const LEVELS = [
  { size: 2, moves: 5 },
  { size: 3, moves: 8 },
  { size: 3, moves: 16 },
]

/** 맞춘 판에서 빈칸을 아무렇게나 움직여 섞어요 (그래서 언제나 풀 수 있어요) */
function scramble(size: number, moves: number): number[] {
  const blank = size * size - 1
  let board = Array.from({ length: size * size }, (_, i) => i)
  let prev = -1
  for (let k = 0; k < moves || board.every((v, i) => v === i); k++) {
    const b = board.indexOf(blank)
    const near = neighbors(b, size).filter((x) => x !== prev)
    const t = pick(near)
    board = swap(board, b, t)
    prev = b
  }
  return board
}
function neighbors(i: number, size: number): number[] {
  const x = i % size
  const y = Math.floor(i / size)
  const out: number[] = []
  if (x > 0) out.push(i - 1)
  if (x < size - 1) out.push(i + 1)
  if (y > 0) out.push(i - size)
  if (y < size - 1) out.push(i + size)
  return out
}
const swap = (b: number[], i: number, j: number) => b.map((v, k) => (k === i ? b[j] : k === j ? b[i] : v))

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Sliding({ onBack, onFinish }: Props) {
  const [pics] = useState(() => shuffle(PICS).slice(0, LEVELS.length))
  const [idx, setIdx] = useState(0)
  const [board, setBoard] = useState(() => scramble(LEVELS[0].size, LEVELS[0].moves))
  const [moves, setMoves] = useState(0)
  const [won, setWon] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const { size } = LEVELS[idx]
  const blank = size * size - 1
  const pic = pics[idx]

  useEffect(() => {
    const id = window.setTimeout(
      () => speak(idx === 0 ? `밀기 퍼즐! ${pic.name} 그림이 섞였어요. 빈칸 옆 조각을 누르면 쓱 밀려요.` : `이번엔 ${pic.name}! 조각을 밀어서 맞춰요.`),
      300,
    )
    return () => clearTimeout(id)
  }, [idx, pic.name])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const tap = (pos: number) => {
    if (won) return
    const b = board.indexOf(blank)
    if (!neighbors(b, size).includes(pos)) {
      sfx.wrong()
      return
    }
    sfx.tap()
    const next = swap(board, b, pos)
    setBoard(next)
    setMoves(moves + 1)
    if (next.every((v, i) => v === i)) {
      setWon(true)
      sfx.fanfare()
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
      speak(`${cheer()} ${pic.name}${iGa(pic.name)} 다 맞춰졌어요!`)
      // 섞은 횟수의 세 배 안에 맞추면 별
      const all = [...results, moves + 1 <= LEVELS[idx].moves * 3]
      setResults(all)
      later(() => {
        if (idx + 1 >= LEVELS.length) return onFinish(all)
        const lv = LEVELS[idx + 1]
        setBoard(scramble(lv.size, lv.moves))
        setMoves(0)
        setWon(false)
        setIdx(idx + 1)
      }, 2600)
    }
  }

  return (
    <div className="screen game think-game slide-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {LEVELS.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🧩' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="slide-main">
        <div className="slide-goal" aria-label="완성 그림">
          <span>{pic.emoji}</span>
          <small>{moves}번 밀었어요</small>
        </div>
        <div className={`slide-board${won ? ' won' : ''}`} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }} key={idx}>
          {board.map((v, pos) => {
            if (v === blank && !won) return <span key={pos} className="slide-blank" />
            const x = v % size
            const y = Math.floor(v / size)
            return (
              <button key={pos} className="slide-tile" onClick={() => tap(pos)} aria-label={`${v + 1}번 조각`}>
                <span
                  className="slide-pic"
                  style={{
                    width: `${size * 100}%`,
                    height: `${size * 100}%`,
                    left: `${-x * 100}%`,
                    top: `${-y * 100}%`,
                    fontSize: `calc(var(--slide) * 0.82)`,
                  }}
                >
                  {pic.emoji}
                </span>
                {!won && <i className="slide-num">{v + 1}</i>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
