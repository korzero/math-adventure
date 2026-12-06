import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { iGa } from '../game/korean'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 모양 조각 맞추기: 그림자 그림에서 반짝이는 자리에 맞는 조각(모양과 방향)을 골라요 */

/** 조각 모양: 네모, 큰 네모, 긴 네모(가로·세로), 세모(직각이 있는 쪽: tl·tr·bl·br), 큰 세모 */
type Shape = 'sq' | 'SQ' | 'rh' | 'rv' | 'tl' | 'tr' | 'bl' | 'br' | 'TL' | 'TR' | 'BL' | 'BR'
const TRI: Record<string, [number, number][]> = {
  tl: [[0, 0], [1, 0], [0, 1]],
  tr: [[0, 0], [1, 0], [1, 1]],
  bl: [[0, 0], [1, 1], [0, 1]],
  br: [[1, 0], [1, 1], [0, 1]],
}
function points(shape: Shape): [number, number][] {
  if (shape === 'sq') return [[0, 0], [1, 0], [1, 1], [0, 1]]
  if (shape === 'SQ') return [[0, 0], [2, 0], [2, 2], [0, 2]]
  if (shape === 'rh') return [[0, 0], [2, 0], [2, 1], [0, 1]]
  if (shape === 'rv') return [[0, 0], [1, 0], [1, 2], [0, 2]]
  const small = TRI[shape.toLowerCase()]
  return shape === shape.toLowerCase() ? small : small.map(([x, y]) => [x * 2, y * 2])
}
const isTri = (s: Shape) => !['sq', 'SQ', 'rh', 'rv'].includes(s)
const NAME = (s: Shape) => (isTri(s) ? '세모' : s === 'rh' || s === 'rv' ? '긴 네모' : '네모')

interface Piece {
  shape: Shape
  x: number
  y: number
  color: string
}
const P = (shape: Shape, x: number, y: number, color: string): Piece => ({ shape, x, y, color })

const PICTURES: { name: string; emoji: string; pieces: Piece[] }[] = [
  { name: '집', emoji: '🏠', pieces: [P('BR', 0, 0, '#ff6b6b'), P('BL', 2, 0, '#ff8e72'), P('SQ', 0, 2, '#ffd166'), P('SQ', 2, 2, '#4dabf7')] },
  { name: '돛단배', emoji: '⛵', pieces: [P('BL', 1, 0, '#ffffff'), P('tr', 0, 2, '#8d6e63'), P('rh', 1, 2, '#a1887f'), P('tl', 3, 2, '#8d6e63')] },
  { name: '나무', emoji: '🌲', pieces: [P('br', 1, 0, '#51cf66'), P('bl', 2, 0, '#40c057'), P('BR', 0, 1, '#37b24d'), P('BL', 2, 1, '#2f9e44'), P('rv', 1.5, 3, '#a0522d')] },
  { name: '물고기', emoji: '🐟', pieces: [P('br', 0, 0, '#4dabf7'), P('bl', 1, 0, '#339af0'), P('tr', 0, 1, '#74c0fc'), P('tl', 1, 1, '#228be6'), P('br', 2, 0, '#ffa94d'), P('tr', 2, 1, '#ff922b')] },
  { name: '로켓', emoji: '🚀', pieces: [P('br', 1, 0, '#ff6b6b'), P('bl', 2, 0, '#fa5252'), P('rv', 1, 1, '#dee2e6'), P('rv', 2, 1, '#ced4da'), P('br', 0, 2, '#4dabf7'), P('bl', 3, 2, '#4dabf7')] },
]

/** 헷갈리는 다른 조각 둘: 세모는 다른 방향, 네모는 다른 모양 */
function decoys(s: Shape): Shape[] {
  const pool: Shape[] = isTri(s)
    ? s === s.toLowerCase()
      ? (['tl', 'tr', 'bl', 'br'] as Shape[]).filter((x) => x !== s)
      : (['TL', 'TR', 'BL', 'BR'] as Shape[]).filter((x) => x !== s)
    : (['sq', 'SQ', 'rh', 'rv', 'tl'] as Shape[]).filter((x) => x !== s)
  return shuffle(pool).slice(0, 2)
}

const poly = (pc: Piece) =>
  points(pc.shape)
    .map(([x, y]) => `${x + pc.x},${y + pc.y}`)
    .join(' ')

function ShapeSvg({ shape }: { shape: Shape }) {
  const pts = points(shape)
  const w = Math.max(...pts.map((p) => p[0]))
  const h = Math.max(...pts.map((p) => p[1]))
  return (
    <svg viewBox={`-0.15 -0.15 ${w + 0.3} ${h + 0.3}`} className="tg-piece-svg" style={{ width: `${w * 42 + 20}px` }} aria-hidden>
      <polygon points={pts.map((p) => p.join(',')).join(' ')} className="tg-piece" />
    </svg>
  )
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Tangram({ onBack, onFinish }: Props) {
  const [pics] = useState(() => shuffle(PICTURES).slice(0, 3).sort((a, b) => a.pieces.length - b.pieces.length))
  const [idx, setIdx] = useState(0)
  const [placed, setPlaced] = useState(0)
  const [opts, setOpts] = useState<Shape[]>(() => shuffle([pics[0].pieces[0].shape, ...decoys(pics[0].pieces[0].shape)]))
  const [shake, setShake] = useState<number | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const pic = pics[idx]
  const done = placed === pic.pieces.length

  useEffect(() => {
    const id = window.setTimeout(() => speak('그림자 그림이에요. 반짝이는 자리에 꼭 맞는 조각을 골라요. 방향도 잘 봐요!'), 300)
    return () => clearTimeout(id)
  }, [idx])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const choose = (s: Shape, i: number) => {
    if (done) return
    const want = pic.pieces[placed].shape
    if (s !== want) {
      sfx.wrong()
      setMistakes((m) => m + 1)
      setShake(i)
      later(() => setShake(null), 450)
      speak(NAME(s) === NAME(want) ? '모양은 맞는데 방향이 달라요. 다른 조각을 볼까?' : `반짝이는 자리는 ${NAME(want)} 모양이에요.`)
      return
    }
    sfx.pop()
    const n = placed + 1
    setPlaced(n)
    if (n < pic.pieces.length) {
      const next = pic.pieces[n].shape
      setOpts(shuffle([next, ...decoys(next)]))
      return
    }
    sfx.correct()
    confetti({ particleCount: 110, spread: 90, origin: { y: 0.6 } })
    speak(`${cheer()} ${pic.name}${iGa(pic.name)} 완성됐어요!`)
    const all = [...results, mistakes <= 1]
    setResults(all)
    later(() => {
      if (idx + 1 >= pics.length) {
        onFinish(all)
        return
      }
      const np = pics[idx + 1]
      setIdx(idx + 1)
      setPlaced(0)
      setMistakes(0)
      setOpts(shuffle([np.pieces[0].shape, ...decoys(np.pieces[0].shape)]))
    }, 2400)
  }

  const all = pic.pieces.flatMap((pc) => points(pc.shape).map(([x, y]) => [x + pc.x, y + pc.y]))
  const W = Math.max(...all.map((p) => p[0]))
  const H = Math.max(...all.map((p) => p[1]))
  return (
    <div className="screen game think-game tangram-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {pics.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🔷' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">{done ? `${pic.emoji} ${pic.name} 완성!` : '반짝이는 자리에 맞는 조각은?'}</p>
      </div>
      <div className="tg-main" key={idx}>
        <svg className={`tg-board${done ? ' done' : ''}`} viewBox={`-0.3 -0.3 ${W + 0.6} ${H + 0.6}`} role="img" aria-label={`${pic.name} 그림자`}>
          {pic.pieces.map((pc, i) => (
            <polygon key={`s${i}`} points={poly(pc)} className="tg-shadow" />
          ))}
          {pic.pieces.slice(0, placed).map((pc, i) => (
            <polygon key={`p${i}`} points={poly(pc)} className="tg-placed" style={{ fill: pc.color }} />
          ))}
          {!done && <polygon points={poly(pic.pieces[placed])} className="tg-slot" />}
        </svg>
        <div className="tg-tray">
          {done ? (
            <span className="tg-done">{pic.emoji}</span>
          ) : (
            opts.map((s, i) => (
              <button key={`${placed}-${i}`} className={`tg-opt${shake === i ? ' shake' : ''}`} onClick={() => choose(s, i)} aria-label={`${NAME(s)} 조각`}>
                <ShapeSvg shape={s} />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
