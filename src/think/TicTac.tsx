import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { callName, getChildName } from '../game/phrases'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 삼목 놀이: 3×3 칸에 부엉이와 번갈아 놓아요. 가로·세로·대각선으로 셋을 먼저 잇는 쪽이 이겨요 */

const GAMES = 3
const KID = '🐶'
const OWL = '🦉'
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]
type Cell = '' | 'k' | 'o'

function winLine(b: Cell[]): number[] | null {
  for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return l
  return null
}

/** 이 줄에 who 둘과 빈칸 하나면 그 빈칸 */
function finishing(b: Cell[], who: Cell): number[] {
  const out: number[] = []
  for (const l of LINES) {
    const mine = l.filter((i) => b[i] === who).length
    const empty = l.filter((i) => b[i] === '')
    if (mine === 2 && empty.length === 1) out.push(empty[0])
  }
  return out
}

/** 부엉이 차례: 이길 수 있으면 잇고, 막을 때는 가끔 놓쳐서 아이도 이길 수 있게 */
function owlMove(b: Cell[]): number {
  const empty = b.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0)
  const win = finishing(b, 'o')
  if (win.length) return win[0]
  const block = finishing(b, 'k')
  if (block.length && Math.random() < 0.75) return block[0]
  if (b[4] === '' && Math.random() < 0.5) return 4
  return empty[Math.floor(Math.random() * empty.length)]
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function TicTac({ onBack, onFinish }: Props) {
  const [game, setGame] = useState(0)
  const [board, setBoard] = useState<Cell[]>(() => Array(9).fill(''))
  const [turn, setTurn] = useState<'k' | 'o'>('k')
  const [line, setLine] = useState<number[] | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const [score, setScore] = useState({ kid: 0, owl: 0 })
  const [msg, setMsg] = useState('내 차례! 빈칸을 눌러요')
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const call = getChildName() ? `${callName()}, ` : ''

  useEffect(() => {
    const list = timers.current
    const who = getChildName() ? `${callName()}, ` : ''
    const id = window.setTimeout(() => speak(`삼목 놀이! 강아지하고 부엉이가 번갈아 놓아요. 가로, 세로, 대각선으로 세 개를 먼저 이으면 이겨요. ${who}먼저 놓아 볼까?`), 300)
    return () => {
      clearTimeout(id)
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const endGame = (b: Cell[], l: number[] | null) => {
    const winner = l ? b[l[0]] : ''
    const ok = winner !== 'o'
    const all = [...results, ok]
    setResults(all)
    setLine(l)
    const s = { kid: score.kid + (winner === 'k' ? 1 : 0), owl: score.owl + (winner === 'o' ? 1 : 0) }
    setScore(s)
    if (winner === 'k') {
      sfx.correct()
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.7 } })
      setMsg('세 개를 이었어요! 🎉')
      speak(`${call}세 개를 이었어요! 이겼어요!`)
    } else if (winner === 'o') {
      sfx.wrong()
      setMsg('부엉이가 이었어요')
      speak('부엉이가 세 개를 이었어요. 다음엔 부엉이 길을 막아 볼까?')
    } else {
      setMsg('비겼어요! 🤝')
      speak('칸이 다 찼어요. 비겼어요! 둘 다 잘했어요.')
    }
    later(() => {
      if (game + 1 >= GAMES) {
        speak(s.kid > s.owl ? `${s.kid} 대 ${s.owl}! ${call}부엉이를 이겼어요!` : s.kid === s.owl ? `${s.kid} 대 ${s.owl}, 비겼어요!` : `${s.owl} 대 ${s.kid}, 부엉이가 이겼어요. 또 해요!`)
        later(() => onFinish(all), 2600)
        return
      }
      const nextFirst = game % 2 === 0 ? 'o' : 'k' // 판마다 먼저 놓는 쪽을 바꿔요
      const empty: Cell[] = Array(9).fill('')
      setGame(game + 1)
      setBoard(empty)
      setLine(null)
      setTurn(nextFirst)
      if (nextFirst === 'o') {
        setMsg('이번엔 부엉이 먼저!')
        speak('이번엔 부엉이가 먼저 놓아요.')
        later(() => owlPlays(empty), 1200)
      } else {
        setMsg('내 차례! 빈칸을 눌러요')
        speak('이번엔 내가 먼저!')
      }
    }, 2400)
  }

  const owlPlays = (b: Cell[]) => {
    const i = owlMove(b)
    const nb = [...b]
    nb[i] = 'o'
    setBoard(nb)
    sfx.tap()
    const l = winLine(nb)
    if (l || nb.every(Boolean)) return endGame(nb, l)
    setTurn('k')
    setMsg('내 차례! 빈칸을 눌러요')
  }

  const tap = (i: number) => {
    if (turn !== 'k' || board[i] || line || results.length > game) return
    sfx.tap()
    const nb = [...board]
    nb[i] = 'k'
    setBoard(nb)
    const l = winLine(nb)
    if (l || nb.every(Boolean)) return endGame(nb, l)
    setTurn('o')
    setMsg('부엉이가 생각 중… 🤔')
    later(() => owlPlays(nb), 800)
  }

  return (
    <div className="screen game think-game tictac-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="tt-score">
          <span>{KID} {score.kid}</span>
          <small>{Math.min(game + 1, GAMES)} / {GAMES}판</small>
          <span>{score.owl} {OWL}</span>
        </div>
      </TopBar>
      <p className="tt-msg">{msg}</p>
      <div className="tt-board" role="grid" aria-label="삼목 놀이 판">
        {board.map((c, i) => (
          <button
            key={i}
            className={`tt-cell${c ? ' on' : ''}${line?.includes(i) ? ' line' : ''}`}
            aria-label={c === 'k' ? '내 칸' : c === 'o' ? '부엉이 칸' : '빈칸'}
            onPointerDown={() => tap(i)}
          >
            {c === 'k' ? KID : c === 'o' ? OWL : ''}
          </button>
        ))}
      </div>
    </div>
  )
}
