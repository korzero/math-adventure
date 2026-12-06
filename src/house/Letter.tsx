import { useEffect, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { getChildName } from '../game/phrases'
import { hasBatchim } from '../game/korean'
import type { Letter as LetterT } from '../lib/storage'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 편지 쓰기: 받는 사람, 마음을 담은 말, 꾸미기를 골라 편지를 만들어요. 보호자 화면의 '받은 편지'에서 볼 수 있어요 */

const TO = [
  { name: '엄마', emoji: '👩' },
  { name: '아빠', emoji: '👨' },
  { name: '할머니', emoji: '👵' },
  { name: '할아버지', emoji: '👴' },
  { name: '선생님', emoji: '🧑‍🏫' },
  { name: '친구', emoji: '🧒' },
  { name: '동생', emoji: '👶' },
]
const LINES = [
  '사랑해요',
  '고마워요',
  '미안해요',
  '보고 싶어요',
  '최고예요',
  '같이 놀아요',
  '맛있는 밥 고마워요',
  '말 잘 들을게요',
  '오래오래 건강하세요',
  '생일 축하해요',
]
const DECOS = ['💖', '🌈', '🌸', '⭐', '🎈', '🦄', '🍀', '🐻']
const MAX_LINES = 3

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
/** "엄마에게" — 받는 사람 */
const toWhom = (to: string) => `${to}에게`
const from = () => {
  const n = getChildName()
  return n ? `${n}${hasBatchim(n) ? '이' : ''}가` : '내가'
}

export function LetterCard({ letter }: { letter: LetterT }) {
  return (
    <div className="letter-card">
      <span className="lc-deco tl">{letter.deco}</span>
      <span className="lc-deco br">{letter.deco}</span>
      <p className="letter-to">{toWhom(letter.to)},</p>
      {letter.lines.map((l, i) => (
        <p key={i} className="letter-line">
          {l}
        </p>
      ))}
      <p className="letter-from">— {from()}</p>
    </div>
  )
}

export function LetterWriter({ letters, onBack, onSend }: { letters: LetterT[]; onBack: () => void; onSend: (l: LetterT) => void }) {
  const [to, setTo] = useState<string | null>(null)
  const [lines, setLines] = useState<string[]>([])
  const [deco, setDeco] = useState(DECOS[0])
  const [sent, setSent] = useState<LetterT | null>(null)

  useEffect(() => {
    const id = window.setTimeout(() => speak('편지 쓰기! 누구에게 편지를 쓸까요?'), 300)
    return () => {
      clearTimeout(id)
      stopSpeaking()
    }
  }, [])

  if (sent)
    return (
      <div className="screen house-sub letter-sent">
        <TopBar onBack={onBack}>
          <h2 className="screen-title">💌 편지를 보냈어요</h2>
        </TopBar>
        <LetterCard letter={sent} />
        <p className="house-hint">엄마·아빠가 보호자 화면의 ‘받은 편지’에서 볼 수 있어요. 직접 보여 줘도 좋아요!</p>
        <div className="letter-actions">
          <button
            className="big-btn secondary"
            onClick={() => {
              setSent(null)
              setTo(null)
              setLines([])
            }}
          >
            ✏️ 하나 더 쓰기
          </button>
          <button className="big-btn primary" onClick={onBack}>
            🏡 돌아가기
          </button>
        </div>
      </div>
    )

  const draft: LetterT = { id: 'draft', t: 0, to: to ?? '…', lines: lines.length ? lines : ['…'], deco }
  return (
    <div className="screen house-sub letter-write">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">💌 편지 쓰기</h2>
      </TopBar>
      <div className="lw-main">
        <LetterCard letter={draft} />
        <div className="lw-pick">
          <div className="dw-row">
            <span className="dw-label">누구에게</span>
            <div className="dw-opts">
              {TO.map((t) => (
                <button
                  key={t.name}
                  className={`dw-opt${to === t.name ? ' on' : ''}`}
                  onClick={() => {
                    sfx.tap()
                    speak(`${toWhom(t.name)}! 무슨 말을 할까요?`)
                    setTo(t.name)
                  }}
                >
                  {t.emoji} {t.name}
                </button>
              ))}
            </div>
          </div>
          <div className="dw-row">
            <span className="dw-label">하고 싶은 말 (세 개까지)</span>
            <div className="dw-opts">
              {LINES.map((l) => {
                const on = lines.includes(l)
                return (
                  <button
                    key={l}
                    className={`dw-opt${on ? ' on' : ''}`}
                    disabled={!on && lines.length >= MAX_LINES}
                    onClick={() => {
                      sfx.tap()
                      if (on) setLines(lines.filter((x) => x !== l))
                      else {
                        speak(l, 1)
                        setLines([...lines, l])
                      }
                    }}
                  >
                    {l}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="dw-row">
            <span className="dw-label">꾸미기</span>
            <div className="dw-opts">
              {DECOS.map((d) => (
                <button
                  key={d}
                  className={`dw-mood${deco === d ? ' on' : ''}`}
                  onClick={() => {
                    sfx.pop()
                    setDeco(d)
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <button
        className="big-btn primary lw-send"
        disabled={!to || !lines.length}
        onClick={() => {
          const l: LetterT = { id: newId(), t: Date.now(), to: to!, lines, deco }
          sfx.fanfare()
          confetti({ particleCount: 140, spread: 100, origin: { y: 0.6 } })
          speak(`${toWhom(l.to)}. ${l.lines.join('. ')}. 편지를 보냈어요!`)
          onSend(l)
          setSent(l)
        }}
      >
        💌 보내기 {letters.length ? `(보낸 편지 ${letters.length}통)` : ''}
      </button>
    </div>
  )
}
