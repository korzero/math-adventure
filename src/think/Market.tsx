import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { eulReul, hasBatchim } from '../game/korean'
import { rand, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 가게 놀이: 물건 값만큼 동전을 내거나, 거스름돈이 얼마인지 맞혀요 */

const ITEMS = [
  { emoji: '🍭', name: '사탕' },
  { emoji: '🍪', name: '과자' },
  { emoji: '🧃', name: '주스' },
  { emoji: '🍙', name: '주먹밥' },
  { emoji: '🍌', name: '바나나' },
  { emoji: '✏️', name: '연필' },
  { emoji: '🎈', name: '풍선' },
  { emoji: '🍦', name: '아이스크림' },
  { emoji: '🥛', name: '우유' },
  { emoji: '🍎', name: '사과' },
  { emoji: '📒', name: '공책' },
  { emoji: '🧸', name: '곰 인형' },
]
const COINS = [10, 50, 100, 500]
const won = (n: number) => `${n}원`
const topic = (w: string) => (hasBatchim(w) ? '은' : '는')
/** 원을 읽을 때: 십 원, 오십 원, 백 원 */
const sayWon = (n: number) => `${n} 원`

interface Q {
  type: 'pay' | 'change'
  item: { emoji: string; name: string }
  price: number
  given?: number // 거스름돈 문제에서 낸 돈
  opts?: number[]
}

function makeQs(): Q[] {
  const items = shuffle(ITEMS)
  const pay = [rand(2, 9) * 10, rand(5, 9) * 10, rand(11, 19) * 10, rand(12, 29) * 10].map((price, i) => ({ type: 'pay' as const, item: items[i], price }))
  const change = [0, 1].map((i) => {
    const given = i === 0 ? 100 : 500
    const price = i === 0 ? rand(3, 9) * 10 : rand(20, 45) * 10
    const ans = given - price
    const opts = shuffle([ans, ...shuffle([ans + 10, ans - 10, ans + 50, ans - 50].filter((v) => v > 0)).slice(0, 2)])
    return { type: 'change' as const, item: items[4 + i], price, given, opts }
  })
  return [...pay, ...change]
}

function Coin({ v, small }: { v: number; small?: boolean }) {
  return <span className={`coin coin-${v}${small ? ' small' : ''}`}>{v}</span>
}

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function Market({ onBack, onFinish }: Props) {
  const [qs] = useState(makeQs)
  const [idx, setIdx] = useState(0)
  const [paid, setPaid] = useState<number[]>([])
  const [ok, setOk] = useState(false)
  const [fails, setFails] = useState(0)
  const [shake, setShake] = useState<number | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const q = qs[idx]
  const sum = paid.reduce((a, b) => a + b, 0)

  const ask = (first = false) =>
    speak(
      q.type === 'pay'
        ? `${first && idx === 0 ? '가게 놀이! ' : ''}${q.item.name}${topic(q.item.name)} ${sayWon(q.price)}이에요. 동전을 눌러 ${sayWon(q.price)}을 내요.`
        : `${q.item.name}${topic(q.item.name)} ${sayWon(q.price)}이에요. ${sayWon(q.given!)}을 내면, 거스름돈은 얼마일까?`,
    )
  useEffect(() => {
    const id = window.setTimeout(() => ask(true), 300)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const success = (say: string) => {
    setOk(true)
    sfx.correct()
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } })
    speak(`${cheer()} ${say}`)
    const all = [...results, fails === 0]
    setResults(all)
    later(() => {
      if (idx + 1 >= qs.length) return onFinish(all)
      setPaid([])
      setOk(false)
      setFails(0)
      setIdx(idx + 1)
    }, 2600)
  }

  const pay = () => {
    if (ok || !paid.length) return
    if (sum === q.price) return success(`${sayWon(q.price)} 딱 맞게 냈어요. ${q.item.name}${eulReul(q.item.name)} 샀어요!`)
    sfx.wrong()
    setFails((f) => f + 1)
    speak(sum > q.price ? `${sayWon(sum)}을 냈어요. 너무 많아요! 동전을 눌러 빼 볼까?` : `${sayWon(sum)}을 냈어요. 조금 모자라요.`)
  }

  const choose = (v: number, i: number) => {
    if (ok) return
    if (v === q.given! - q.price) return success(`${sayWon(q.given!)}에서 ${sayWon(q.price)}을 빼면 ${sayWon(v)}! 거스름돈은 ${sayWon(v)}이에요.`)
    sfx.wrong()
    setFails((f) => f + 1)
    setShake(i)
    later(() => setShake(null), 450)
    speak(`${sayWon(q.given!)}에서 ${sayWon(q.price)}을 빼 봐요.`)
  }

  return (
    <div className="screen game think-game market-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {qs.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🏪' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="mk-shelf" key={idx}>
        <span className="mk-item">{q.item.emoji}</span>
        <div className="mk-tag">
          <b>{q.item.name}</b>
          <span>{won(q.price)}</span>
        </div>
        <button className="round-btn speaker" aria-label="다시 듣기" onClick={() => ask()}>
          🔈
        </button>
      </div>
      {q.type === 'pay' ? (
        <>
          <div className={`mk-tray${ok ? ' ok' : ''}`} aria-label="낸 돈">
            {paid.length ? (
              paid.map((v, i) => (
                <button
                  key={i}
                  className="mk-paid"
                  aria-label={`${v}원 빼기`}
                  onClick={() => {
                    if (ok) return
                    sfx.tap()
                    setPaid(paid.filter((_, k) => k !== i))
                  }}
                >
                  <Coin v={v} small />
                </button>
              ))
            ) : (
              <span className="mk-empty">여기에 동전을 내요</span>
            )}
            <b className="mk-sum">{won(sum)}</b>
          </div>
          <div className="mk-coins">
            {COINS.filter((c) => c < 500 || q.price > 200).map((c) => (
              <button
                key={c}
                className="mk-coin-btn"
                disabled={ok || paid.length >= 12}
                aria-label={`${c}원`}
                onClick={() => {
                  sfx.pop()
                  speak(sayWon(c), 1.1)
                  setPaid([...paid, c].sort((a, b) => b - a))
                }}
              >
                <Coin v={c} />
              </button>
            ))}
            <button className="cp-go mk-pay" disabled={ok || !paid.length} onClick={pay}>
              💳 내기
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mk-change">
            <span>낸 돈</span>
            <Coin v={q.given!} />
            <span>−</span>
            <b>{won(q.price)}</b>
            <span>=</span>
            <b className="mk-q">{ok ? won(q.given! - q.price) : '?'}</b>
          </div>
          <div className="choices mk-opts">
            {q.opts!.map((v, i) => (
              <button key={v} className={`choice${shake === i ? ' shake' : ''}`} onClick={() => choose(v, i)}>
                {won(v)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
