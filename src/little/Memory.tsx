import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

const SETS = [
  ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸'],
  ['🦖', '🦕', '🐊', '🐢', '🥚', '🌋'],
  ['🚗', '🚌', '🚒', '🚓', '🚜', '🚂'],
]
const PAIRS = 4

interface Card {
  key: number
  face: string
}

export function Memory({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [cards] = useState<Card[]>(() => {
    const faces = shuffle(pick(SETS)).slice(0, PAIRS)
    return shuffle([...faces, ...faces]).map((face, key) => ({ key, face }))
  })
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<string[]>([])
  const busy = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const id = window.setTimeout(() => speak('같은 그림 두 개를 찾아요! 카드를 눌러 봐요.'), 300)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
  }, [])

  const flip = (c: Card) => {
    if (busy.current || open.includes(c.key) || found.includes(c.face)) return
    sfx.pop()
    const now = [...open, c.key]
    setOpen(now)
    if (now.length < 2) return
    busy.current = true
    const [a, b] = now.map((k) => cards[k])
    if (a.face === b.face) {
      const all = [...found, a.face]
      timer.current = window.setTimeout(() => {
        sfx.correct()
        setFound(all)
        setOpen([])
        busy.current = false
        if (all.length === PAIRS) {
          speak('다 찾았어요! 정말 잘했어요!')
          confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
          timer.current = window.setTimeout(onDone, 1800)
        } else speak('똑같아요! 짝꿍 찾았다!')
      }, 400)
    } else {
      timer.current = window.setTimeout(() => {
        speak('달라요. 다시 찾아볼까?')
        setOpen([])
        busy.current = false
      }, 1100)
    }
  }

  return (
    <div className="screen little-play memory">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">🃏 짝 맞추기</h2>
      </TopBar>
      <div className="mem-grid">
        {cards.map((c) => {
          const up = open.includes(c.key) || found.includes(c.face)
          return (
            <button
              key={c.key}
              className={`mem-card${up ? ' up' : ''}${found.includes(c.face) ? ' found' : ''}`}
              onClick={() => flip(c)}
              aria-label={up ? c.face : '카드'}
            >
              <span className="mem-inner">
                <span className="mem-back">⭐</span>
                <span className="mem-face">{c.face}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
