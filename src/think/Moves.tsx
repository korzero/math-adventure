import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { countWord } from '../game/korean'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 따라 해 봐요: 화면을 잠깐 두고 몸으로 따라 하는 놀이. 세어 주는 동안 움직이고 "했어요!"를 눌러요 */

interface Move {
  emoji: string
  text: string
  say: string
  count: number // 세어 줄 수
}
const m = (emoji: string, text: string, say: string, count: number): Move => ({ emoji, text, say, count })

const MOVES: Move[] = [
  m('🐰', '토끼처럼 깡충깡충', '토끼처럼 깡충깡충 뛰어요!', 5),
  m('🐘', '코끼리 코 흔들기', '코끼리처럼 팔로 긴 코를 만들어 흔들흔들!', 5),
  m('🦩', '홍학처럼 한 발로', '홍학처럼 한 발로 서 봐요. 넘어지지 않게!', 5),
  m('🐸', '개구리 폴짝', '개구리처럼 쪼그려 앉았다가 폴짝!', 3),
  m('🙌', '하늘까지 쭉', '두 손을 머리 위로 쭉 뻗어요. 하늘에 닿을 만큼!', 5),
  m('🌳', '바람 부는 나무', '나무처럼 팔을 벌리고 바람에 흔들흔들!', 5),
  m('🤸', '빙그르르 한 바퀴', '제자리에서 빙그르르 한 바퀴 돌아요. 천천히!', 3),
  m('👏', '박수 짝짝', '박수를 짝짝 쳐요!', 5),
  m('🦀', '꽃게 옆걸음', '꽃게처럼 옆으로 걸어요. 옆으로, 옆으로!', 4),
  m('🐧', '펭귄 걸음', '펭귄처럼 팔을 붙이고 뒤뚱뒤뚱 걸어요!', 5),
  m('🎈', '풍선 숨쉬기', '숨을 크게 들이마셔서 배를 풍선처럼! 그리고 후 내쉬어요.', 3),
  m('🐱', '고양이 기지개', '고양이처럼 엎드려서 기지개를 쭉 켜요!', 4),
  m('✈️', '비행기 날기', '비행기처럼 팔을 벌리고 슝 날아요!', 5),
  m('🏃', '제자리 달리기', '제자리에서 콩콩콩 달려요!', 8),
  m('🦒', '기린 목 쭉', '기린처럼 발끝으로 서서 목을 쭉 빼요!', 5),
  m('🐢', '거북이 엎드리기', '거북이처럼 몸을 웅크려요. 등딱지 속으로 쏙!', 4),
]
const ROUND = 6
const STEP = 1100 // 하나 세는 간격

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Moves({ onBack, onFinish }: Props) {
  const [list] = useState(() => shuffle(MOVES).slice(0, ROUND))
  const [idx, setIdx] = useState(0)
  const [n, setN] = useState(0) // 지금까지 센 수
  const [ready, setReady] = useState(false) // 다 세었으면 "했어요!"
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const mv = list[idx]

  useEffect(() => {
    const intro = idx === 0 ? `따라 해 봐요! 화면을 보고 몸으로 따라 해요. ${mv.say}` : mv.say
    speak(intro)
    // 다 읽고 나서 세기 시작
    const start = 900 + intro.length * 150
    for (let i = 1; i <= mv.count; i++) {
      later(() => {
        setN(i)
        sfx.tick()
        speak(countWord(i), 1)
      }, start + i * STEP)
    }
    later(() => setReady(true), start + mv.count * STEP + 500)
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      timers.current = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx])
  useEffect(() => () => stopSpeaking(), [])

  const done = () => {
    sfx.correct()
    if (idx + 1 >= list.length) {
      confetti({ particleCount: 140, spread: 100, origin: { y: 0.6 } })
      speak(`${cheer()} 몸 놀이 끝! 몸이 쑥쑥 자라겠어요.`)
      later(() => onFinish(list.map(() => true)), 2200)
      setReady(false)
      return
    }
    setN(0)
    setReady(false)
    setIdx(idx + 1)
  }

  return (
    <div className="screen game think-game moves-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {list.map((x, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < idx ? '⭐' : i === idx ? x.emoji : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="mv-card" key={idx}>
        <span className="mv-emoji">{mv.emoji}</span>
        <h2 className="mv-text">{mv.text}</h2>
        <p className="mv-say">{mv.say}</p>
        <div className="mv-count">
          {Array.from({ length: mv.count }, (_, i) => (
            <span key={i} className={i < n ? 'on' : ''}>
              {i + 1}
            </span>
          ))}
        </div>
      </div>
      <div className="mv-actions">
        <button className="round-btn speaker" aria-label="다시 듣기" onClick={() => speak(mv.say)}>
          🔈
        </button>
        <button className={`big-btn primary mv-done${ready ? ' ready' : ''}`} disabled={!ready} onClick={done}>
          🙋 했어요!
        </button>
      </div>
    </div>
  )
}
