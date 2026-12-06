import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { nativeNum } from '../game/korean'
import { PRAISE } from '../game/phrases'
import { pick, rand, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 틀린 그림 찾기: 두 그림에서 다른 곳을 찾아 눌러요 */

const THEMES = [
  { name: '바닷속', bg: '#cdeeff', items: ['🐠', '🐙', '🦀', '🐚', '🐳', '🪸', '🐡', '🦑', '🐬', '🦈', '🐢', '⭐'] },
  { name: '숲속', bg: '#d8f3d0', items: ['🌳', '🐿️', '🍄', '🦊', '🐻', '🌼', '🐞', '🦉', '🐇', '🌲', '🦔', '🐌'] },
  { name: '하늘', bg: '#dfe6ff', items: ['🚀', '🌙', '⭐', '🪐', '☁️', '🛸', '☀️', '🌈', '✈️', '🎈', '🦅', '🚁'] },
  { name: '식탁', bg: '#fff0d6', items: ['🍎', '🍌', '🍰', '🥛', '🍪', '🍓', '🧁', '🍞', '🥕', '🍇', '🍉', '🍩'] },
  { name: '놀이방', bg: '#ffe3f0', items: ['🧸', '🪀', '⚽', '🎨', '🚗', '🧩', '🎲', '🪁', '🥁', '🎺', '📚', '🤖'] },
]
const COLS = 4
const ROWS = 3
/** 판마다 다른 곳 수 */
const DIFFS = [3, 3, 4]

type Kind = 'swap' | 'gone' | 'add' | 'big'
interface Cell {
  left: string // 왼쪽 그림 ('' = 빈칸)
  right: string
  big: boolean // 오른쪽에서만 커짐
  dx: number
  dy: number
  s: number
  diff: boolean
}

function makePuzzle(diffs: number) {
  const theme = pick(THEMES)
  const pool = shuffle(theme.items)
  const filled = shuffle(Array.from({ length: COLS * ROWS }, (_, i) => i)).slice(0, 9)
  const cells: Cell[] = Array.from({ length: COLS * ROWS }, (_, i) => {
    const e = filled.includes(i) ? pool[filled.indexOf(i)] : ''
    return { left: e, right: e, big: false, dx: rand(-18, 18), dy: rand(-14, 14), s: rand(85, 110) / 100, diff: false }
  })
  const spare = pool.slice(9)
  const empties = cells.map((c, i) => (c.left ? -1 : i)).filter((i) => i >= 0)
  const kinds = shuffle<Kind>(['swap', 'swap', 'gone', 'add', 'big']).slice(0, diffs)
  const used = new Set<number>()
  for (const k of kinds) {
    if (k === 'add') {
      const i = empties.find((x) => !used.has(x))
      if (i === undefined || !spare.length) continue
      cells[i].right = spare.pop()!
      used.add(i)
    } else {
      const i = shuffle(filled).find((x) => !used.has(x))!
      if (k === 'swap' && spare.length) cells[i].right = spare.pop()!
      else if (k === 'gone') cells[i].right = ''
      else cells[i].big = true
      used.add(i)
    }
    cells[[...used].at(-1)!].diff = true
  }
  return { theme, cells, count: used.size }
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function SpotDiff({ onBack, onFinish }: Props) {
  const [idx, setIdx] = useState(0)
  const [puzzle, setPuzzle] = useState(() => makePuzzle(DIFFS[0]))
  const [found, setFound] = useState<number[]>([])
  const [miss, setMiss] = useState<{ i: number; key: number } | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const timers = useRef<number[]>([])
  const missKey = useRef(0)
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const done = found.length === puzzle.count

  useEffect(() => {
    const id = window.setTimeout(() => speak(`${puzzle.theme.name} 그림이에요. 두 그림에서 다른 곳 ${nativeNum(puzzle.count)} 군데를 찾아요!`), 300)
    return () => clearTimeout(id)
  }, [puzzle])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const tap = (i: number) => {
    if (done || found.includes(i)) return
    if (!puzzle.cells[i].diff) {
      sfx.wrong()
      setMistakes((m) => m + 1)
      missKey.current += 1
      setMiss({ i, key: missKey.current })
      later(() => setMiss(null), 600)
      return
    }
    sfx.correct()
    const f = [...found, i]
    setFound(f)
    const left = puzzle.count - f.length
    if (left > 0) {
      speak(`찾았다! ${nativeNum(left)} 군데 남았어요.`)
      return
    }
    const ok = mistakes <= 2
    const all = [...results, ok]
    setResults(all)
    confetti({ particleCount: 110, spread: 90, origin: { y: 0.6 } })
    speak(`${pick(PRAISE)} 다른 곳을 모두 찾았어요!`)
    later(() => {
      if (idx + 1 >= DIFFS.length) {
        onFinish(all)
        return
      }
      setIdx(idx + 1)
      setPuzzle(makePuzzle(DIFFS[idx + 1]))
      setFound([])
      setMistakes(0)
    }, 2400)
  }

  const panel = (side: 'left' | 'right') => (
    <div className="sd-panel" style={{ background: puzzle.theme.bg }}>
      {puzzle.cells.map((c, i) => {
        const e = side === 'left' ? c.left : c.right
        const scale = c.s * (side === 'right' && c.big ? 1.6 : 1)
        return (
          <button key={i} className="sd-cell" onPointerDown={() => tap(i)} aria-label={found.includes(i) ? '찾은 곳' : '그림 칸'}>
            <span className="sd-emoji" style={{ '--dx': `${c.dx}%`, '--dy': `${c.dy}%`, '--sc': scale } as CSSProperties}>
              {e}
            </span>
            {found.includes(i) && <i className="sd-ring" />}
            {miss?.i === i && <i key={miss.key} className="sd-miss" />}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="screen game think-game spotdiff-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {DIFFS.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🔍' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">다른 곳을 찾아 눌러요!</p>
        <span className="sd-count">
          {Array.from({ length: puzzle.count }, (_, i) => (
            <i key={i} className={i < found.length ? 'on' : ''}>
              {i < found.length ? '✔' : ''}
            </i>
          ))}
        </span>
      </div>
      <div className="sd-board" key={idx}>
        {panel('left')}
        {panel('right')}
      </div>
    </div>
  )
}
