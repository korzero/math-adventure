import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { iGa } from '../game/korean'
import { PRAISE } from '../game/phrases'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

const SETS = [
  [['🐶', '강아지'], ['🐱', '고양이'], ['🐰', '토끼'], ['🐻', '곰']],
  [['🍎', '사과'], ['🍌', '바나나'], ['🍇', '포도'], ['🍓', '딸기']],
  [['🚗', '자동차'], ['🚌', '버스'], ['🚂', '기차'], ['✈️', '비행기']],
  [['🦖', '공룡'], ['🐢', '거북이'], ['🐙', '문어'], ['🐧', '펭귄']],
]
/** 한 판의 퍼즐: 갈수록 빈칸이 많아져요 */
const BLANKS = [4, 6, 8]

/** 칸 번호 0~15 → 줄, 칸, 네모(2×2) */
const rowOf = (i: number) => Math.floor(i / 4)
const colOf = (i: number) => i % 4
const boxOf = (i: number) => Math.floor(rowOf(i) / 2) * 2 + Math.floor(colOf(i) / 2)

function makeSolution(): number[] {
  const base = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0]
  const sym = shuffle([0, 1, 2, 3])
  // 줄 바꾸기: 같은 띠 안에서, 띠끼리
  const band = (): number[] => {
    const a = Math.random() < 0.5 ? [0, 1] : [1, 0]
    const b = Math.random() < 0.5 ? [2, 3] : [3, 2]
    return Math.random() < 0.5 ? [...a, ...b] : [...b, ...a]
  }
  const rows = band()
  const cols = band()
  const flip = Math.random() < 0.5
  return Array.from({ length: 16 }, (_, i) => {
    let r = rows[rowOf(i)]
    let c = cols[colOf(i)]
    if (flip) [r, c] = [c, r]
    return sym[base[r * 4 + c]]
  })
}

const fits = (grid: (number | null)[], i: number, v: number) =>
  grid.every((x, k) => k === i || x !== v || (rowOf(k) !== rowOf(i) && colOf(k) !== colOf(i) && boxOf(k) !== boxOf(i)))

/** 답이 하나뿐인지 (둘 이상이면 2) */
function countSolutions(grid: (number | null)[], limit = 2): number {
  const i = grid.indexOf(null)
  if (i < 0) return 1
  let n = 0
  for (let v = 0; v < 4 && n < limit; v++) {
    if (!fits(grid, i, v)) continue
    grid[i] = v
    n += countSolutions(grid, limit - n)
    grid[i] = null
  }
  return n
}

interface Puzzle {
  solution: number[]
  holes: number[]
}

function makePuzzle(blanks: number): Puzzle {
  for (let g = 0; g < 200; g++) {
    const solution = makeSolution()
    const holes = shuffle(Array.from({ length: 16 }, (_, i) => i)).slice(0, blanks)
    const grid: (number | null)[] = solution.map((v, i) => (holes.includes(i) ? null : v))
    if (countSolutions(grid) === 1) return { solution, holes: holes.sort((a, b) => a - b) }
  }
  const solution = makeSolution()
  return { solution, holes: [0, 5, 10, 15] }
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 그림 스도쿠 (4×4): 가로줄·세로줄·네모 칸마다 하나씩 */
export function Sudoku({ onBack, onFinish }: Props) {
  const [set] = useState(() => pick(SETS))
  const [puzzles] = useState(() => BLANKS.map(makePuzzle))
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])

  const next = (ok: boolean) => {
    const all = [...results, ok]
    setResults(all)
    if (idx + 1 < puzzles.length) setIdx(idx + 1)
    else onFinish(all)
  }

  return (
    <div className="screen game think-game sudoku-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {puzzles.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🐾' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <Board key={idx} set={set} puzzle={puzzles[idx]} first={idx === 0} isLast={idx + 1 === puzzles.length} onDone={next} />
    </div>
  )
}

function Board({ set, puzzle, first, isLast, onDone }: { set: string[][]; puzzle: Puzzle; first: boolean; isLast: boolean; onDone: (ok: boolean) => void }) {
  const [filled, setFilled] = useState<number[]>([])
  const [sel, setSel] = useState(puzzle.holes[0])
  const [mistakes, setMistakes] = useState(0)
  const [shake, setShake] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const done = filled.length === puzzle.holes.length
  const name = (v: number) => set[v][1]

  const intro = first
    ? '가로줄, 세로줄, 굵은 네모 칸에 친구들이 하나씩만 들어가요. 빈칸을 누르고 아래에서 알맞은 친구를 골라요.'
    : '빈칸에 들어갈 친구를 찾아요.'
  useEffect(() => {
    const id = window.setTimeout(() => speak(intro), 350)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = (i: number) => !puzzle.holes.includes(i) || filled.includes(i)

  const place = (v: number) => {
    if (done || sel < 0) return
    if (puzzle.solution[sel] === v) {
      const all = [...filled, sel]
      setFilled(all)
      const rest = puzzle.holes.filter((h) => !all.includes(h))
      setSel(rest[0] ?? -1)
      if (!rest.length) {
        sfx.correct()
        confetti({ particleCount: 110, spread: 80, origin: { y: 0.7 } })
        speak(`${pick(PRAISE)} 모든 줄에 친구들이 하나씩 들어갔어요.`)
      } else {
        sfx.pop()
        speak(name(v), 1.05)
      }
      return
    }
    sfx.wrong()
    setMistakes(mistakes + 1)
    setShake(v)
    timer.current = window.setTimeout(() => setShake(null), 500)
    const n = name(v)
    const where = (same: (k: number) => boolean) => puzzle.solution.some((x, k) => x === v && shown(k) && same(k))
    if (where((k) => rowOf(k) === rowOf(sel))) speak(`가로줄에 벌써 ${n}${iGa(n)} 있어요.`)
    else if (where((k) => colOf(k) === colOf(sel))) speak(`세로줄에 벌써 ${n}${iGa(n)} 있어요.`)
    else if (where((k) => boxOf(k) === boxOf(sel))) speak(`굵은 네모 칸에 벌써 ${n}${iGa(n)} 있어요.`)
    else speak('여기는 다른 친구가 들어가요. 다른 칸을 먼저 채워 볼까?')
  }

  return (
    <>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">줄마다, 네모 칸마다 친구가 하나씩!</p>
        <button
          className="round-btn speaker"
          aria-label="다시 듣기"
          onClick={() => {
            sfx.tap()
            speak(intro)
          }}
        >
          🔊
        </button>
      </div>
      <div className="scene">
        <div className={`sudoku${done ? ' done' : ''}`}>
          {puzzle.solution.map((v, i) => {
            const hole = puzzle.holes.includes(i)
            const cls = ['sdk-cell', hole && 'hole', hole && filled.includes(i) && 'filled', i === sel && !done && 'sel', colOf(i) === 1 && 'bx-r', rowOf(i) === 1 && 'bx-b']
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={i}
                className={cls}
                disabled={!hole || filled.includes(i) || done}
                aria-label={shown(i) ? name(v) : '빈칸'}
                onClick={() => {
                  sfx.tap()
                  setSel(i)
                }}
              >
                {shown(i) ? set[v][0] : ''}
              </button>
            )
          })}
        </div>
      </div>
      <div className="choices">
        {done ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              onDone(mistakes === 0)
            }}
          >
            {isLast ? '끝! 🎁' : '다음 ▶'}
          </button>
        ) : (
          set.map(([e, n], v) => (
            <button key={v} className={`choice${shake === v ? ' shake' : ''}`} aria-label={n} onClick={() => place(v)}>
              {e}
            </button>
          ))
        )}
      </div>
    </>
  )
}
