import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { PRAISE } from '../game/phrases'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

const COLORS: Record<string, string> = {
  r: '#ff5a5a', y: '#ffd36b', b: '#4d9de0', g: '#3cc977', p: '#ff8cc6', k: '#4a3b6b', o: '#ff9f43', w: '#dcd6ee', d: '#b07a52',
}

/** 가로 8칸, 왼쪽과 오른쪽이 거울처럼 똑같은 그림 (. 은 빈칸) */
const PICTURES: { name: string; rows: string[] }[] = [
  { name: '하트', rows: ['.rr..rr.', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'] },
  { name: '나비', rows: ['pp....pp', 'ppp..ppp', 'pppkkppp', '.ppkkpp.', 'pppkkppp', 'pp.kk.pp'] },
  { name: '나무', rows: ['...gg...', '..gggg..', '.gggggg.', 'gggggggg', '...dd...', '...dd...'] },
  { name: '집', rows: ['...rr...', '..rrrr..', '.rrrrrr.', '.yyyyyy.', '.ybyyby.', '.yyddyy.'] },
  { name: '로켓', rows: ['...rr...', '..wwww..', '..wbbw..', '..wwww..', '.owwwwo.', 'oo.yy.oo'] },
  { name: '꽃', rows: ['.pp..pp.', 'pppyyppp', '.ppyypp.', '...gg...', '.g.gg.g.', '..gggg..'] },
  { name: '웃는 얼굴', rows: ['.yyyyyy.', 'yykyykyy', 'yyyyyyyy', 'ykyyyyky', '.ykkkky.', '..yyyy..'] },
]
const PER_ROUND = 3
const W = 8

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 거울 그림: 왼쪽 반쪽을 보고 오른쪽 반쪽을 똑같이 칠해요 */
export function Mirror({ onBack, onFinish }: Props) {
  const [pics] = useState(() => shuffle(PICTURES).slice(0, PER_ROUND))
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])

  const next = (ok: boolean) => {
    const all = [...results, ok]
    setResults(all)
    if (idx + 1 < pics.length) setIdx(idx + 1)
    else onFinish(all)
  }

  return (
    <div className="screen game think-game mirror-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {pics.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🦋' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <Picture key={idx} pic={pics[idx]} first={idx === 0} isLast={idx + 1 === pics.length} onDone={next} />
    </div>
  )
}

function Picture({ pic, first, isLast, onDone }: { pic: (typeof PICTURES)[number]; first: boolean; isLast: boolean; onDone: (ok: boolean) => void }) {
  const cells = pic.rows.flatMap((r) => [...r])
  const todo = cells.map((c, i) => (c !== '.' && i % W >= W / 2 ? i : -1)).filter((i) => i >= 0)
  const [filled, setFilled] = useState<number[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [shake, setShake] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const done = filled.length === todo.length

  const intro = first
    ? '가운데 선이 거울이에요. 왼쪽 그림을 보고 오른쪽 칸을 눌러서 똑같이 칠해요.'
    : '오른쪽 반쪽을 똑같이 칠해요.'
  useEffect(() => {
    const id = window.setTimeout(() => speak(intro), 350)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tap = (i: number) => {
    if (done || filled.includes(i)) return
    if (todo.includes(i)) {
      const all = [...filled, i]
      setFilled(all)
      if (all.length === todo.length) {
        sfx.correct()
        confetti({ particleCount: 110, spread: 80, origin: { y: 0.7 } })
        speak(`${pick(PRAISE)} 거울처럼 똑같은 ${pic.name}!`)
      } else sfx.pop()
      return
    }
    sfx.wrong()
    setMistakes(mistakes + 1)
    setShake(i)
    timer.current = window.setTimeout(() => setShake(null), 500)
    speak('여기는 비어 있어야 해요. 거울 건너편 칸을 봐요.')
  }

  return (
    <>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">왼쪽을 보고 오른쪽을 똑같이 칠해요.</p>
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
        <div className={`mirror${done ? ' done' : ''}`} style={{ ['--rows' as string]: pic.rows.length }}>
          {cells.map((c, i) => {
            const right = i % W >= W / 2
            const on = c !== '.' && (!right || filled.includes(i))
            return (
              <button
                key={i}
                className={`mr-cell${right ? ' right' : ''}${i % W === W / 2 - 1 ? ' edge' : ''}${shake === i ? ' shake' : ''}${on && right ? ' new' : ''}`}
                style={on ? { background: COLORS[c] } : undefined}
                disabled={!right || done}
                aria-label={right ? '칸' : undefined}
                onClick={() => tap(i)}
              />
            )
          })}
        </div>
      </div>
      <div className="choices">
        {done && (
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
        )}
      </div>
    </>
  )
}
