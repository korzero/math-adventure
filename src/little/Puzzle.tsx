import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 조각 퍼즐: 반짝이는 자리에 맞는 조각을 골라 그림을 완성해요 */

const PICTURES = [
  { emoji: '🐶', name: '강아지' }, { emoji: '🦁', name: '사자' }, { emoji: '🐼', name: '판다' },
  { emoji: '🦖', name: '공룡' }, { emoji: '🚒', name: '소방차' }, { emoji: '🐸', name: '개구리' },
  { emoji: '🦄', name: '유니콘' }, { emoji: '🐙', name: '문어' }, { emoji: '🍉', name: '수박' },
  { emoji: '🚀', name: '로켓' }, { emoji: '🐯', name: '호랑이' }, { emoji: '🐧', name: '펭귄' },
]
/** 판마다 한 줄에 몇 조각 (2 → 4조각, 3 → 9조각) */
const SIZES = [2, 2, 3]

/** 큰 그림의 (r, c) 조각만 보이게 잘라 보여 줘요 */
function Piece({ emoji, n, idx }: { emoji: string; n: number; idx: number }) {
  const r = Math.floor(idx / n)
  const c = idx % n
  const style = { '--n': n, '--r': r, '--c': c } as CSSProperties
  return (
    <span className="pz-piece" style={style}>
      <span className="pz-whole">{emoji}</span>
    </span>
  )
}

export function Puzzle({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [round, setRound] = useState(0)
  const [pic, setPic] = useState(() => pick(PICTURES))
  const n = SIZES[round]
  const [tray, setTray] = useState(() => shuffle(Array.from({ length: SIZES[0] ** 2 }, (_, i) => i)))
  const [placed, setPlaced] = useState(0) // 왼쪽 위부터 차례로 채워요
  const [shake, setShake] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const done = placed === n * n

  useEffect(() => {
    const id = window.setTimeout(() => speak(`${pic.name} 퍼즐! 반짝이는 자리에 맞는 조각을 찾아요.`), 300)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
  }, [pic])

  const tap = (p: number) => {
    if (done) return
    if (p !== placed) {
      sfx.wrong()
      setShake(p)
      timer.current = window.setTimeout(() => setShake(null), 500)
      speak('여기가 아닌가 봐. 다른 조각을 찾아볼까?')
      return
    }
    const next = placed + 1
    setPlaced(next)
    setTray((t) => t.filter((x) => x !== p))
    if (next < n * n) {
      sfx.pop()
      return
    }
    sfx.correct()
    confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
    speak(`짠! ${pic.name} 완성!`)
    timer.current = window.setTimeout(() => {
      if (round + 1 >= SIZES.length) return onDone()
      const r = round + 1
      setRound(r)
      setPic((old) => pick(PICTURES.filter((x) => x !== old)))
      setTray(shuffle(Array.from({ length: SIZES[r] ** 2 }, (_, i) => i)))
      setPlaced(0)
    }, 2000)
  }

  return (
    <div className="screen little-play puzzle-play">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">🧩 조각 퍼즐</h2>
      </TopBar>
      <div className="maze-dots">
        {SIZES.map((_, i) => (
          <span key={i} className={i < round || (i === round && done) ? 'on' : ''}>
            {i < round || (i === round && done) ? '⭐' : ''}
          </span>
        ))}
      </div>
      <div className={`pz-board${done ? ' done' : ''}`} style={{ '--n': n } as CSSProperties}>
        <span className="pz-ghost">{pic.emoji}</span>
        {Array.from({ length: n * n }, (_, i) => (
          <span key={i} className={`pz-slot${i === placed ? ' now' : ''}${i < placed ? ' filled' : ''}`}>
            {i < placed && <Piece emoji={pic.emoji} n={n} idx={i} />}
          </span>
        ))}
      </div>
      <div className="pz-tray">
        {tray.map((p) => (
          <button key={`${round}-${p}`} className={`pz-btn${shake === p ? ' shake' : ''}`} aria-label="퍼즐 조각" onClick={() => tap(p)}>
            <Piece emoji={pic.emoji} n={n} idx={p} />
          </button>
        ))}
      </div>
    </div>
  )
}
