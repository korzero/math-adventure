import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { countWord, nativeNum } from '../game/korean'
import { rand } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 주사위 길 놀이: 부엉이와 번갈아 주사위를 굴려요. 내 차례에는 칸을 하나씩 눌러 세며 가요 */

const COLS = 6
const ROWS = 5
const LAST = COLS * ROWS - 1
/** 칸 번호 → 몇 칸 앞으로(+)·뒤로(−) */
const SPECIAL: Record<number, { d: number; icon: string; name: string }> = {
  5: { d: 3, icon: '🌈', name: '무지개' },
  11: { d: -2, icon: '🍌', name: '바나나 껍질' },
  14: { d: 4, icon: '🚀', name: '로켓' },
  19: { d: -3, icon: '🐌', name: '달팽이' },
  23: { d: 2, icon: '🌈', name: '무지개' },
  26: { d: -4, icon: '🍌', name: '바나나 껍질' },
}
const DOTS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }

type Who = 'me' | 'owl'
type Phase = 'roll' | 'rolling' | 'walk' | 'busy' | 'end'

/** 뱀처럼 꼬불꼬불: 아래 줄부터 왼쪽→오른쪽, 다음 줄은 오른쪽→왼쪽 */
function place(i: number) {
  const row = Math.floor(i / COLS)
  const col = row % 2 ? COLS - 1 - (i % COLS) : i % COLS
  return { gridRow: ROWS - row, gridColumn: col + 1 }
}

function Die({ n, rolling }: { n: number; rolling: boolean }) {
  return (
    <span className={`dr-die${rolling ? ' rolling' : ''}`}>
      {Array.from({ length: 9 }, (_, k) => (
        <i key={k} className={DOTS[n].includes(k) ? 'on' : ''} />
      ))}
    </span>
  )
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function DiceRoad({ onBack, onFinish }: Props) {
  const [pos, setPos] = useState<Record<Who, number>>({ me: 0, owl: 0 })
  const [turn, setTurn] = useState<Who>('me')
  const [phase, setPhase] = useState<Phase>('roll')
  const [die, setDie] = useState(1)
  const [left, setLeft] = useState(0) // 내가 더 가야 할 칸
  const [winner, setWinner] = useState<Who | null>(null)
  const timers = useRef<number[]>([])
  const posRef = useRef(pos)
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  const move = (who: Who, to: number) => {
    posRef.current = { ...posRef.current, [who]: to }
    setPos(posRef.current)
  }

  useEffect(() => {
    const id = window.setTimeout(() => speak('주사위 길 놀이! 부엉이보다 먼저 도착해 볼까? 주사위를 눌러요.'), 300)
    const list = timers.current
    return () => {
      clearTimeout(id)
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const roll = (then: (d: number) => void) => {
    setPhase('rolling')
    sfx.tap()
    for (let k = 0; k < 6; k++) later(() => setDie(rand(1, 6)), k * 110)
    later(() => {
      const d = rand(1, 6)
      setDie(d)
      sfx.pop()
      then(d)
    }, 720)
  }

  /** 다 걸은 뒤: 특별한 칸이면 앞뒤로, 도착이면 끝, 아니면 차례 넘기기 */
  const settle = (who: Who) => {
    const at = posRef.current[who]
    const name = who === 'me' ? '' : '부엉이가 '
    if (at >= LAST) return win(who)
    const sp = SPECIAL[at]
    if (sp) {
      later(() => {
        speak(`${name}${sp.name}! ${nativeNum(Math.abs(sp.d))} 칸 ${sp.d > 0 ? '앞으로' : '뒤로'}!`)
        if (sp.d > 0) sfx.correct()
        else sfx.wrong()
        move(who, Math.min(LAST, Math.max(0, at + sp.d)))
      }, 500)
      later(() => (posRef.current[who] >= LAST ? win(who) : pass(who)), 2000)
      return
    }
    later(() => pass(who), 700)
  }

  const pass = (who: Who) => {
    if (who === 'me') {
      setTurn('owl')
      setPhase('busy')
      later(owlTurn, 600)
    } else {
      setTurn('me')
      setPhase('roll')
      speak('내 차례! 주사위를 눌러요.')
    }
  }

  const owlTurn = () => {
    roll((d) => {
      setPhase('busy')
      speak(`부엉이는 ${countWord(d)}!`)
      for (let k = 1; k <= d; k++) {
        later(() => {
          const to = Math.min(LAST, posRef.current.owl + 1)
          move('owl', to)
          sfx.note(520 + k * 40)
        }, 900 + k * 520)
      }
      later(() => settle('owl'), 900 + d * 520 + 200)
    })
  }

  const win = (who: Who) => {
    setWinner(who)
    setPhase('end')
    if (who === 'me') {
      confetti({ particleCount: 160, spread: 110, origin: { y: 0.6 } })
      speak('도착! 내가 먼저 왔어요! 최고예요!')
    } else speak('부엉이가 먼저 도착했어요. 그래도 잘했어요! 또 해 볼까?')
    later(() => onFinish([true, who === 'me']), 3200)
  }

  const tapDie = () => {
    if (turn !== 'me' || phase !== 'roll') return
    roll((d) => {
      setLeft(d)
      setPhase('walk')
      speak(`${countWord(d)}! 반짝이는 칸을 하나씩 눌러서 ${nativeNum(d)} 칸 가요.`)
    })
  }

  const tapCell = (i: number) => {
    if (phase !== 'walk' || i !== posRef.current.me + 1) return
    const step = die - left + 1
    move('me', i)
    sfx.note(500 + step * 50)
    speak(countWord(step), 1.1)
    const l = left - 1
    setLeft(l)
    if (l === 0 || i >= LAST) {
      setPhase('busy')
      settle('me')
    }
  }

  const want = phase === 'walk' ? pos.me + 1 : -1
  return (
    <div className="screen game think-game dice-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="dr-turn">
          <span className={turn === 'me' ? 'on' : ''}>🐰 나</span>
          <span className={turn === 'owl' ? 'on' : ''}>🦉 부엉이</span>
        </div>
      </TopBar>
      <div className="dr-main">
        <div className="dr-board">
          {Array.from({ length: LAST + 1 }, (_, i) => {
            const sp = SPECIAL[i]
            return (
              <button
                key={i}
                className={`dr-cell${i === want ? ' want' : ''}${sp ? (sp.d > 0 ? ' up' : ' down') : ''}${i === 0 ? ' start' : ''}${i === LAST ? ' goal' : ''}`}
                style={place(i)}
                onPointerDown={() => tapCell(i)}
                aria-label={`${i}번 칸`}
              >
                <span className="dr-label">{i === 0 ? '출발' : i === LAST ? '🏁' : sp ? sp.icon : i}</span>
                <span className="dr-tokens">
                  {pos.me === i && <b className="dr-token me">🐰</b>}
                  {pos.owl === i && <b className="dr-token owl">🦉</b>}
                </span>
              </button>
            )
          })}
        </div>
        <div className="dr-side">
          <button className={`dr-roll${turn === 'me' && phase === 'roll' ? ' ready' : ''}`} onClick={tapDie} disabled={turn !== 'me' || phase !== 'roll'} aria-label="주사위 굴리기">
            <Die n={die} rolling={phase === 'rolling'} />
          </button>
          <p className="dr-msg">
            {winner
              ? winner === 'me'
                ? '🎉 내가 이겼어요!'
                : '🦉 부엉이가 먼저!'
              : turn === 'owl'
                ? '🦉 부엉이 차례'
                : phase === 'walk'
                  ? `👉 ${left}칸 더!`
                  : phase === 'roll'
                    ? '🎲 주사위를 눌러요'
                    : '…'}
          </p>
        </div>
      </div>
    </div>
  )
}
