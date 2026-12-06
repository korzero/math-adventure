import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { countWord, eulReul, iGa } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 숨은 그림 찾기: 여러 그림 사이에서 말한 그림을 모두 찾아요 */

const SCENES: { bg: string; things: { emoji: string; name: string }[] }[] = [
  {
    bg: 'garden',
    things: [
      { emoji: '🐞', name: '무당벌레' }, { emoji: '🦋', name: '나비' }, { emoji: '🐌', name: '달팽이' },
      { emoji: '🌷', name: '튤립' }, { emoji: '🍄', name: '버섯' }, { emoji: '🐝', name: '꿀벌' },
    ],
  },
  {
    bg: 'sea',
    things: [
      { emoji: '🐟', name: '물고기' }, { emoji: '🐙', name: '문어' }, { emoji: '🦀', name: '게' },
      { emoji: '🐚', name: '조개' }, { emoji: '⭐', name: '불가사리' }, { emoji: '🐢', name: '거북이' },
    ],
  },
  {
    bg: 'town',
    things: [
      { emoji: '🚗', name: '자동차' }, { emoji: '🚌', name: '버스' }, { emoji: '🚲', name: '자전거' },
      { emoji: '🌳', name: '나무' }, { emoji: '🏠', name: '집' }, { emoji: '🐕', name: '강아지' },
    ],
  },
]
const CELLS = 15 // 5칸 × 3줄
const ROUNDS = 3

interface Board {
  bg: string
  target: { emoji: string; name: string }
  cells: string[]
  need: number
}

function makeBoard(prev?: string): Board {
  const scene = pick(SCENES)
  const target = pick(scene.things.filter((t) => t.emoji !== prev))
  const need = rand(2, 4)
  const others = scene.things.filter((t) => t !== target)
  const cells = shuffle([
    ...Array(need).fill(target.emoji),
    ...Array.from({ length: CELLS - need }, () => pick(others).emoji),
  ])
  return { bg: scene.bg, target, cells, need }
}

export function Hidden({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [round, setRound] = useState(0)
  const [board, setBoard] = useState(() => makeBoard())
  const [found, setFound] = useState<number[]>([])
  const [shake, setShake] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const { target, need } = board

  const ask = (b: Board) => `${b.target.name}${eulReul(b.target.name)} ${countWord(b.need)} 찾아요!`

  useEffect(() => {
    const id = window.setTimeout(() => speak(ask(board)), 300)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
  }, [board])

  const tap = (i: number) => {
    if (found.includes(i) || found.length === need) return
    if (board.cells[i] !== target.emoji) {
      sfx.wrong()
      setShake(i)
      speak(`그건 ${target.name}${iGa(target.name)} 아니에요. ${target.name}${eulReul(target.name)} 찾아볼까?`)
      timer.current = window.setTimeout(() => setShake(null), 500)
      return
    }
    sfx.pop()
    const all = [...found, i]
    setFound(all)
    if (all.length < need) {
      speak(countWord(all.length), 1.05)
      return
    }
    sfx.correct()
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } })
    if (round + 1 < ROUNDS) {
      speak(`${countWord(need)}! 다 찾았어요!`)
      timer.current = window.setTimeout(() => {
        setRound(round + 1)
        setFound([])
        setBoard(makeBoard(target.emoji))
      }, 1800)
    } else {
      speak('다 찾았어요! 눈이 정말 좋아요!')
      timer.current = window.setTimeout(onDone, 1800)
    }
  }

  return (
    <div className={`screen little-play hidden-play hidden-${board.bg}`}>
      <TopBar onBack={onBack}>
        <h2 className="screen-title">🔎 숨은 그림 찾기</h2>
      </TopBar>
      <button className="hidden-ask" onClick={() => speak(ask(board))} aria-label="다시 듣기">
        <span className="hidden-target">{target.emoji}</span>
        <span className="hidden-dots">
          {Array.from({ length: need }, (_, k) => (
            <span key={k} className={k < found.length ? 'on' : ''}>
              {k < found.length ? '⭐' : ''}
            </span>
          ))}
        </span>
        🔊
      </button>
      <div className="hidden-grid">
        {board.cells.map((e, i) => (
          <button
            key={`${round}-${i}`}
            className={`hidden-cell${found.includes(i) ? ' found' : ''}${shake === i ? ' shake' : ''}`}
            style={{ transform: `rotate(${((i * 37) % 30) - 15}deg)` }}
            aria-label={e}
            onClick={() => tap(i)}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
