import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from './TopBar'
import { ieyo } from '../game/korean'
import { cheer } from '../game/phrases'
import type { Choice, ChoiceQuestion } from '../game/choice'
import { sfx } from '../lib/sound'
import { speak, speakEn, speakThenEn, stopSpeaking } from '../lib/speech'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import { BlockStack, Cups, DiceFaces, Equations, FracPicture, Graph, Groups, Hands, HundredChart, Seesaw, Pairs, Passage, Ruler, Scales, Scatter, SentenceMark, ShapeIcon, ShapePicture, Town } from './ChoiceViews'

/** 그림 옆에 문장을 보여 주는 놀이 (그림은 작게, 글은 문장 크기로) */
const SMALL_EMOJI = new Set(['feel', 'safety', 'riddle', 'science', 'jobs', 'korea', 'logic', 'honor', 'weather', 'recycle', 'food', 'sky'])
const SENTENCE = new Set(['feel', 'manners', 'safety', 'riddle', 'science', 'jobs', 'korea', 'logic', 'honor', 'weather', 'recycle', 'food', 'sky'])

interface Props {
  /** 한 판의 문제를 만드는 함수 (처음 한 번만 부릅니다) */
  make: () => ChoiceQuestion[]
  icon: string // 진행 점에 보일 그림
  className: string // 화면 배경
  voicePraise: boolean
  onBack: () => void
  /** questions: 이번 판에 낸 문제 (results와 같은 차례) */
  onFinish: (results: boolean[], questions: ChoiceQuestion[]) => void
}

/** 보기를 골라 푸는 놀이 화면 (한글 놀이, 생각 놀이) */
/** 문제 읽기: 영어 낱말이 있으면 영어로 먼저 */
const ask = (q: ChoiceQuestion) => (q.sayEn ? speakEn(q.sayEn, q.say) : speak(q.say))

export function ChoiceGame({ make, icon, className, voicePraise, onBack, onFinish }: Props) {
  const [questions] = useState(make)
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])

  const next = (ok: boolean) => {
    const all = [...results, ok]
    setResults(all)
    if (idx + 1 < questions.length) setIdx(idx + 1)
    else onFinish(all, questions)
  }

  return (
    <div className={`screen game ${className}`}>
      <TopBar
        onBack={() => {
          stopSpeaking()
          stopClip()
          onBack()
        }}
      >
        <div className="progress">
          {questions.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? icon : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <QuestionView
        key={idx}
        q={questions[idx]}
        isLast={idx + 1 === questions.length}
        voicePraise={voicePraise}
        onSolved={next}
      />
    </div>
  )
}

function QuestionView({ q, isLast, voicePraise, onSolved }: { q: ChoiceQuestion; isLast: boolean; voicePraise: boolean; onSolved: (ok: boolean) => void }) {
  const [wrong, setWrong] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [shake, setShake] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const id = window.setTimeout(() => ask(q), 350)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
  }, [q])

  const choose = (c: Choice) => {
    if (solved || wrong.includes(c.id)) return
    if (c.id === q.answer) {
      setSolved(true)
      sfx.correct()
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.7 } })
      const clip = voicePraise ? maybePraiseClip() : null
      if (q.revealEn) speakEn(q.revealEn, `${cheer()} ${q.reveal.say}`)
      else if (clip) void playClip(clip).then(() => speak(q.reveal.say))
      else speak(`${cheer()} ${q.reveal.say}`)
    } else {
      setWrong([...wrong, c.id])
      setShake(c.id)
      sfx.wrong()
      // 무엇을 눌렀는지 알려 주고 다시 하게
      const name = c.text && c.text.length === 1 ? `'${c.name}'` : c.name
      const again = `이건 ${name}${ieyo(c.name.replace(/'/g, ''))}. 다시 해 볼까? ${q.say}`
      if (q.sayEn) speakThenEn(again, q.sayEn)
      else speak(again)
      timer.current = window.setTimeout(() => setShake(null), 500)
    }
  }

  const s = q.show
  return (
    <>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">{q.prompt}</p>
        <button
          className="round-btn speaker"
          aria-label="다시 듣기"
          onClick={() => {
            sfx.tap()
            ask(q)
          }}
        >
          🔊
        </button>
      </div>

      <div className="scene h-scene">
        {s.listen && !solved && (
          <button className="h-listen" onClick={() => ask(q)} aria-label="다시 듣기">
            🔊
          </button>
        )}
        {s.passage && <Passage text={s.passage} />}
        {s.img && <img className="h-photo" src={s.img} alt="" />}
        {s.emoji && <span className={`h-emoji${s.coins || (SMALL_EMOJI.has(q.kind) && s.text) || q.kind === 'counter' ? ' small' : ''}`}>{s.emoji}</span>}
        {s.chart && <HundredChart {...s.chart} solved={solved} />}
        {s.pairs && <Pairs {...s.pairs} solved={solved} />}
        {s.shape && <ShapeIcon s={s.shape} big dots={solved && q.kind === 'plane' && /^\d$/.test(q.answer)} />}
        {s.shapePic && <ShapePicture {...s.shapePic} solved={solved} />}
        {s.eqs && <Equations rows={s.eqs} answer={q.answer} solved={solved} />}
        {s.groups && <Groups {...s.groups} solved={solved} />}
        {s.ruler && <Ruler {...s.ruler} solved={solved} />}
        {s.sentence && <SentenceMark {...s.sentence} solved={solved} />}
        {s.graph && <Graph {...s.graph} solved={solved} />}
        {s.stack && <BlockStack stack={s.stack} solved={solved} />}
        {s.dice && <DiceFaces dice={s.dice} />}
        {s.seesaw && <Seesaw {...s.seesaw} answer={Number(q.answer)} solved={solved} />}
        {s.hands && <Hands hands={s.hands} dashed={!!s.handsMax} solved={solved} />}
        {s.frac && <FracPicture {...s.frac} big />}
        {s.cups && <Cups {...s.cups} answer={q.answer} solved={solved} />}
        {s.town && <Town {...s.town} solved={solved} />}
        {s.scales && <Scales scales={s.scales} />}
        {s.scatter && <Scatter {...s.scatter} />}
        {s.clock && <Clock h={s.clock.h} m={s.clock.m} />}
        {s.coins && (
          <div className="coins">
            {s.coins.map((v, i) => (
              <span key={i} className={`coin c${v}`}>
                {v}
              </span>
            ))}
          </div>
        )}
        {s.blocks && <Blocks {...s.blocks} />}
        {s.share && <Share {...s.share} solved={solved} />}
        {s.line && <Line {...s.line} solved={solved} />}
        {s.grid && (
          <div className="pos-grid" role="img" aria-label="그림 칸">
            {s.grid.map((g, i) => (
              <span key={i} className={`pos-cell${g ? ' on' : ''}${i === 4 ? ' center' : ''}${solved && i === s.gridMark ? ' mark' : ''}`}>
                {g}
              </span>
            ))}
          </div>
        )}
        {s.pile &&
          (solved && s.tally ? (
            <div className="tally" role="img" aria-label="그림그래프">
              {s.tally.map((t) => (
                <div key={t.emoji} className={`tally-row${s.ask === t.emoji ? ' ask' : ''}`}>
                  <span className="tally-items">
                    {Array.from({ length: t.count }, (_, k) => (
                      <span key={k}>{t.emoji}</span>
                    ))}
                  </span>
                  <b>{t.count}</b>
                </div>
              ))}
            </div>
          ) : (
            <div className="pile">
              {s.pile.map((p, i) => (
                <span key={i} className={`${s.ask === p ? 'ask' : ''}${s.fade && i >= s.pile!.length - s.fade ? ' faded' : ''}`}>
                  {p}
                </span>
              ))}
            </div>
          ))}
        {s.pattern && (
          <div className="pattern">
            {s.pattern.map((p, i) =>
              p === '?' ? (
                <span key={i} className={`h-box pat${solved ? ' solved' : ''}`}>
                  {solved ? q.answer : '?'}
                </span>
              ) : (
                <span key={i} className="pat-item">
                  {p}
                </span>
              ),
            )}
          </div>
        )}
        {s.parts && (
          <div className={`h-parts${q.kind === 'dinoblank' ? ' dino-parts' : ''}`} style={{ '--n': s.parts.length } as CSSProperties}>
            {s.parts.map((p, i) =>
              p === '?' ? (
                <span key={i} className={`h-box${solved ? ' solved' : ''}`}>
                  {solved ? q.answer : '?'}
                </span>
              ) : (
                <span key={i} className={p === '+' || p === '=' || p === '→' ? 'eq-op' : 'h-char'}>
                  {p}
                </span>
              ),
            )}
          </div>
        )}
        {s.text && !s.parts && (
          <span className={`h-word${s.text.length === 1 ? ' jamo' : ''}${s.text.length > 5 ? ' long' : ''}${q.kind === 'dinoread' ? ' dino-word' : ''}${SENTENCE.has(q.kind) ? ' sentence' : ''}`}>{s.text}</span>
        )}
        {solved && (
          <div className="h-reveal">
            {q.reveal.emoji && q.reveal.emoji !== s.emoji && <span className="h-reveal-emoji">{q.reveal.emoji}</span>}
            {q.reveal.text && q.reveal.text !== s.text && <span className="h-reveal-text">{q.reveal.text}</span>}
          </div>
        )}
      </div>

      <div className={`choices h-choices${q.layout === 'stack' && !solved ? ' stacked' : ''}`}>
        {solved ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              stopClip()
              onSolved(wrong.length === 0)
            }}
          >
            {isLast ? '끝! 🎁' : '다음 ▶'}
          </button>
        ) : (
          q.choices.map((c) => (
            <button
              key={c.id}
              className={`choice h-choice${c.emoji ? ' pic' : ''}${c.wide ? ' wide' : ''}${c.text && (c.text.length > 1 || c.emoji) && !c.shape ? ' word' : ''}${c.text && (c.text.length > 5 || ((q.kind === 'feel' || q.kind === 'safety') && c.text.length > 3)) && !c.emoji && !c.shape ? ' long' : ''}${c.shape ? ' shape' : ''}${c.frac ? ' frac' : ''}${c.img ? ' photo' : ''}${wrong.includes(c.id) ? ' wrong' : ''}${shake === c.id ? ' shake' : ''}`}
              disabled={wrong.includes(c.id)}
              aria-label={c.name}
              onClick={() => choose(c)}
            >
              {c.img ? (
                <img src={c.img} alt="" />
              ) : c.frac ? (
                <FracPicture {...c.frac} />
              ) : c.shape ? (
                <span className="h-both">
                  <ShapeIcon s={c.shape} />
                  <small>{c.text}</small>
                </span>
              ) : c.emoji && c.text ? (
                <span className="h-both">
                  <span>{c.emoji}</span>
                  <small>{c.text}</small>
                </span>
              ) : (
                (c.emoji ?? c.text)
              )}
            </button>
          ))
        )}
      </div>
    </>
  )
}

/** 똑같이 나누기: 처음엔 가운데에 모여 있고, 맞히면 친구마다 똑같이 나눠 가져요 */
function Share({ item, total, friends, solved }: { item: string; total: number; friends: string[]; solved: boolean }) {
  const each = total / friends.length
  return (
    <div className="share">
      {!solved && (
        <div className="share-pile">
          {Array.from({ length: total }, (_, i) => (
            <span key={i}>{item}</span>
          ))}
        </div>
      )}
      <div className="share-friends">
        {friends.map((f, i) => (
          <div key={i} className="share-friend">
            <span className="share-face">{f}</span>
            <span className={`share-plate${solved ? ' full' : ''}`}>
              {solved && Array.from({ length: each }, (_, k) => <span key={k}>{item}</span>)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const ORDINALS = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째']

/** 줄 선 친구들: 세기 시작하는 쪽에 화살표, 맞히면 차례 이름이 붙어요 */
function Line({ items, fromLeft, mark, ask, solved }: { items: string[]; fromLeft: boolean; mark: number; ask?: number; solved: boolean }) {
  const order = (i: number) => (fromLeft ? i : items.length - 1 - i)
  return (
    <div className={`line-row${fromLeft ? '' : ' from-right'}`}>
      {fromLeft && <span className="line-start">시작 ➡️</span>}
      {items.map((x, i) => {
        const counted = solved && order(i) <= order(mark)
        return (
          <span key={i} className={`line-item${i === ask ? ' ask' : ''}${solved && i === mark ? ' mark' : ''}`}>
            <span className="line-emoji">{x}</span>
            <small className={counted ? 'on' : ''}>{counted ? ORDINALS[order(i)] : ''}</small>
          </span>
        )
      })}
      {!fromLeft && <span className="line-start">⬅️ 시작</span>}
    </div>
  )
}

/** 십 묶음: 열 칸짜리 막대와 낱개 */
function Blocks({ tens, ones }: { tens: number; ones: number }) {
  return (
    <div className="blocks" role="img" aria-label={`열 개 묶음 ${tens}개, 낱개 ${ones}개`}>
      {Array.from({ length: tens }, (_, i) => (
        <span key={i} className="ten-bar">
          {Array.from({ length: 10 }, (_, k) => (
            <i key={k} />
          ))}
        </span>
      ))}
      {ones > 0 && (
        <span className="ones">
          {Array.from({ length: ones }, (_, k) => (
            <i key={k} />
          ))}
        </span>
      )}
    </div>
  )
}

/** 바늘 시계 (m은 0 또는 30) */
function Clock({ h, m }: { h: number; m: number }) {
  const hourDeg = ((h % 12) + m / 60) * 30
  const minDeg = m * 6
  return (
    <svg className="clock" viewBox="0 0 200 200" role="img" aria-label="시계">
      <circle cx="100" cy="100" r="94" fill="#fff" stroke="#4a3b6b" strokeWidth="8" />
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1
        const a = (n * 30 * Math.PI) / 180
        return (
          <text key={n} x={100 + 72 * Math.sin(a)} y={100 - 72 * Math.cos(a)} textAnchor="middle" dominantBaseline="central" className="clock-num">
            {n}
          </text>
        )
      })}
      <line x1="100" y1="100" x2="100" y2="50" stroke="#ff7a59" strokeWidth="10" strokeLinecap="round" transform={`rotate(${hourDeg} 100 100)`} />
      <line x1="100" y1="100" x2="100" y2="28" stroke="#4a8df0" strokeWidth="6" strokeLinecap="round" transform={`rotate(${minDeg} 100 100)`} />
      <circle cx="100" cy="100" r="8" fill="#4a3b6b" />
    </svg>
  )
}
