import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { eulReul } from '../game/korean'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 동물 피아노: 마음대로 치거나, 반짝이는 건반을 따라 눌러 노래를 쳐요 */

const KEYS = [
  { name: '도', freq: 523.25, color: '#ff6b6b', animal: '🐶' },
  { name: '레', freq: 587.33, color: '#ffa94d', animal: '🐱' },
  { name: '미', freq: 659.25, color: '#ffd43b', animal: '🐥' },
  { name: '파', freq: 698.46, color: '#69db7c', animal: '🐸' },
  { name: '솔', freq: 783.99, color: '#4dabf7', animal: '🐳' },
  { name: '라', freq: 880.0, color: '#748ffc', animal: '🐰' },
  { name: '시', freq: 987.77, color: '#da77f2', animal: '🦄' },
  { name: '도', freq: 1046.5, color: '#f783ac', animal: '🐷' },
]

/** 오래된 민요·동요 가락(저작권이 끝난 곡)만, 건반 번호로 */
const SONGS = [
  { id: 'star', icon: '⭐', title: '작은 별', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { id: 'butterfly', icon: '🦋', title: '나비야', notes: [4, 2, 2, 3, 1, 1, 0, 1, 2, 3, 4, 4, 4] },
  { id: 'plane', icon: '✈️', title: '비행기', notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4] },
]

export function Piano({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [song, setSong] = useState<(typeof SONGS)[number] | null>(null)
  const [pos, setPos] = useState(0)
  const [lit, setLit] = useState<number | null>(null)
  const [played, setPlayed] = useState(0)
  const [finished, setFinished] = useState(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  useEffect(() => {
    const id = window.setTimeout(() => speak('동물 피아노! 마음대로 쳐 보거나, 노래를 골라 반짝이는 건반을 따라 눌러요.'), 300)
    const list = timers.current
    return () => {
      clearTimeout(id)
      list.forEach(clearTimeout)
    }
  }, [])

  const choose = (s: (typeof SONGS)[number] | null) => {
    sfx.tap()
    setSong(s)
    setPos(0)
    setFinished(false)
    speak(s ? `${s.title}! 반짝이는 건반을 차례로 눌러요.` : '마음대로 쳐 봐요!')
  }

  const press = (k: number) => {
    if (finished) return
    sfx.note(KEYS[k].freq)
    setLit(k)
    later(() => setLit((x) => (x === k ? null : x)), 220)
    setPlayed((n) => n + 1)
    if (!song || song.notes[pos] !== k) return
    const next = pos + 1
    setPos(next)
    if (next === song.notes.length) {
      setFinished(true)
      confetti({ particleCount: 140, spread: 100, origin: { y: 0.5 } })
      later(() => speak(`${song.title}${eulReul(song.title)} 다 쳤어요! 멋진 연주였어요!`), 400)
      later(onDone, 3000)
    }
  }

  const want = song && !finished ? song.notes[pos] : null
  return (
    <div className="screen little-play piano-play">
      <TopBar onBack={onBack}>
        <div className="pn-songs">
          <button className={`pn-song${!song ? ' on' : ''}`} onClick={() => choose(null)}>
            🎵 마음대로
          </button>
          {SONGS.map((s) => (
            <button key={s.id} className={`pn-song${song?.id === s.id ? ' on' : ''}`} onClick={() => choose(s)}>
              {s.icon} {s.title}
            </button>
          ))}
        </div>
      </TopBar>
      <div className="pn-track" aria-hidden>
        {song ? (
          song.notes.map((n, i) => (
            <i key={i} className={i < pos ? 'done' : i === pos ? 'now' : ''} style={{ '--k': KEYS[n].color } as CSSProperties}>
              {KEYS[n].name}
            </i>
          ))
        ) : (
          <span className="pn-hint">{played === 0 ? '👇 건반을 눌러 봐요' : '🎶 랄랄라!'}</span>
        )}
      </div>
      <div className="pn-keys">
        {KEYS.map((k, i) => (
          <button
            key={i}
            className={`pn-key${lit === i ? ' lit' : ''}${want === i ? ' want' : ''}`}
            style={{ '--k': k.color } as CSSProperties}
            aria-label={k.name}
            onPointerDown={() => press(i)}
          >
            <span className="pn-animal">{k.animal}</span>
            <b>{k.name}</b>
          </button>
        ))}
      </div>
    </div>
  )
}
