import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { Pic } from '../components/Pic'
import { TopBar } from '../components/TopBar'
import { eulReul, ieyo, iGa } from '../game/korean'
import { cheer } from '../game/phrases'
import { sfx } from '../lib/sound'
import { speak, speakEn, speakThenEn, stopSpeaking } from '../lib/speech'
import { koName } from './abc'
import { Bug, CardArt } from './CardArt'
import { HITS, TOP, TOWERS, cardAt, enemyAt, hiddenAt, stageOf, targetOf, towerChoices, type TowerCard, type TowerSpec } from './floors'

/**
 * 한글 탑·영어 탑: 같은 글자를 세 번 찾으면 세균이나 바이러스를 물리치고 한 층 올라가요. 5층마다 카드를 받아요.
 * 글자는 처음 한 번만 보여 주고, 그다음과 올랐던 층에서는 소리만 듣고 찾아요. 틀리면 글자를 보여 줘요.
 * 하트 세 개를 다 쓰면 이번 오르기가 끝나지만, 올라간 층은 그대로 남아요.
 */

const HEARTS = 3

interface Props {
  lang: 'ko' | 'en'
  /** 지금까지 올라간 층 (0이면 처음) */
  best: number
  onBack: () => void
  /** 한 층을 오를 때마다 바로 저장해요 */
  onFloor: (floor: number) => void
  onFinish: (results: boolean[]) => void
}

/** 카드 소개: 영어 탑은 영어 이름도 들려줘요 */
const tell = (c: TowerCard, before = '') => (c.en ? speakThenEn(`${before}${c.name}! ${c.text}`, `${c.en}!`) : speak(`${before}${c.name}! ${c.text}`))

export function Tower({ lang, best, onBack, onFloor, onFinish }: Props) {
  const tower = TOWERS[lang]
  const [start, setStart] = useState<number | null>(null)
  if (start === null) return <TowerGate tower={tower} best={best} onBack={onBack} onStart={setStart} />
  return <Climb tower={tower} start={start} best={best} onBack={onBack} onFloor={onFloor} onFinish={onFinish} />
}

// ---------- 탑 입구: 어디서부터 오를지, 모은 카드 ----------

function TowerGate({ tower, best, onBack, onStart }: { tower: TowerSpec; best: number; onBack: () => void; onStart: (floor: number) => void }) {
  const [open, setOpen] = useState<TowerCard | null>(null)
  const next = Math.min(best + 1, TOP)
  const got = tower.cards.filter((c) => c.floor <= best).length
  useEffect(() => {
    const id = window.setTimeout(
      () => speak(best >= TOP ? `${tower.title} 꼭대기까지 다 올랐어요! 정말 대단해요!` : best > 0 ? `${tower.title}! 지금 ${best}층이에요. 더 올라가 볼까?` : `${tower.title}! 세균과 바이러스가 탑을 지키고 있어요. 같은 글자를 세 번 찾으면 물리칠 수 있어요. 백 층까지 올라가 볼까?`),
      300,
    )
    return () => {
      clearTimeout(id)
      stopSpeaking()
    }
  }, [best, tower.title])

  return (
    <div className="screen hangul-menu tower-gate">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">{tower.title} {best}/{TOP}층</h2>
      </TopBar>
      <div className="tw-gate">
        <button
          className="big-btn primary tw-go"
          onClick={() => {
            sfx.tap()
            onStart(best >= TOP ? 1 : next)
          }}
        >
          {best >= TOP ? '🏰 처음부터 다시' : `🏰 ${next}층 오르기`}
        </button>
        {best > 0 && <p className="tw-note">👂 올랐던 층은 소리만 듣고 찾아요</p>}
        {best >= 10 && (
          <div className="tw-stages">
            {tower.stages.map((s, i) => {
              const from = i * 10 + 1
              const locked = from > next
              return (
                <button
                  key={s.title}
                  disabled={locked}
                  onClick={() => {
                    sfx.tap()
                    onStart(from)
                  }}
                >
                  <b>{locked ? '🔒' : `${from}층`}</b>
                  <span>{s.title}</span>
                </button>
              )
            })}
          </div>
        )}
        <h3 className="hangul-sec-title">
          🃏 모은 카드 {got}/{tower.cards.length}
        </h3>
        <div className="tw-cards">
          {tower.cards.map((c) =>
            c.floor <= best ? (
              <button
                key={c.floor}
                className={`tc tc-${c.kind}${c.floor === TOP ? ' gold' : ''}`}
                onClick={() => {
                  sfx.pop()
                  tell(c)
                  setOpen(c)
                }}
              >
                <CardArt card={c} />
                <b>{c.name}</b>
              </button>
            ) : (
              <div key={c.floor} className="tc locked">
                <span>?</span>
                <b>{c.floor}층</b>
              </div>
            ),
          )}
        </div>
      </div>
      {open && (
        <button className="tw-over" onClick={() => setOpen(null)} aria-label="닫기">
          <BigCard card={open} />
        </button>
      )}
    </div>
  )
}

function BigCard({ card }: { card: TowerCard }) {
  return (
    <span className={`tc big tc-${card.kind}${card.floor === TOP ? ' gold' : ''}`}>
      <small>{card.floor}층 카드</small>
      <CardArt card={card} />
      <b>{card.name}</b>
      {card.en && <em>{card.en}</em>}
      <span>{card.text}</span>
    </span>
  )
}

// ---------- 오르기 ----------

function Climb({ tower, start, best, onBack, onFloor, onFinish }: { tower: TowerSpec; start: number } & Omit<Props, 'lang'>) {
  const [floor, setFloor] = useState(start)
  const [hit, setHit] = useState(0)
  const [choices, setChoices] = useState(() => towerChoices(tower, start, hiddenAt(start, 0, best)))
  const [hearts, setHearts] = useState(HEARTS)
  const [wrong, setWrong] = useState<string[]>([])
  const [right, setRight] = useState(false)
  const [miss, setMiss] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const [card, setCard] = useState<TowerCard | null>(null)
  const [over, setOver] = useState(false)
  const [firstBest] = useState(best)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const target = targetOf(tower, floor)
  const stage = stageOf(tower, floor)
  const hidden = hiddenAt(floor, hit, firstBest) && wrong.length === 0

  const english = tower.lang === 'en'
  const enemy = enemyAt(floor)

  /** 무엇을 찾을지 말해요. 영어 탑은 한국어 뒤에 영어를 들려줘요 */
  const find = (before: string) => (english ? speakThenEn(`${before}잘 듣고 찾아요.`, `${target}. ${target}.`) : speak(`${before}${target}${eulReul(target)} 찾아요.`))
  const ask = () => (english ? speakEn(`${target}. ${target}.`) : speak(`${target}! ${target}${eulReul(target)} 찾아요.`))
  useEffect(() => {
    const fresh = floor === start || (floor - 1) % 10 === 0
    const id = window.setTimeout(() => find(`${floor}층! ${fresh ? `${stage.title}! ` : ''}${enemy.name}${iGa(enemy.name)} 나타났어요! `), 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const goUp = () => {
    setCard(null)
    setFloor(floor + 1)
    setChoices(towerChoices(tower, floor + 1, hiddenAt(floor + 1, 0, firstBest)))
    setHit(0)
    setWrong([])
    setMiss(false)
    setRight(false)
  }

  const choose = (c: string) => {
    if (right || over || wrong.includes(c)) return
    if (c !== target) {
      sfx.wrong()
      setMiss(true)
      setWrong([...wrong, c])
      const left = hearts - 1
      setHearts(left)
      if (left === 0) {
        setOver(true)
        speak('하트를 다 썼어요. 괜찮아요! 올라온 층은 그대로 있어요.')
      } else if (!english) find(`이건 ${c}${ieyo(c)}. `)
      else if (c.length === 1) speakThenEn(`이건 ${koName(c)}${ieyo(koName(c))}. 다시 잘 들어 봐요.`, `${target}. ${target}.`)
      else speakThenEn('다시 잘 들어 봐요.', `${target}. ${target}.`)
      return
    }
    setRight(true)
    const n = hit + 1
    setHit(n)
    if (n < HITS) {
      // 같은 글자를 자리와 보기만 바꿔서 또 보여 줘요
      sfx.pop()
      if (english) speakEn(target)
      else speak(`${target}!`)
      later(() => {
        setChoices(towerChoices(tower, floor, true))
        setWrong([])
        setRight(false)
        // 이제 글자가 안 보이니 다시 들려줘요
        if (n === 1) find('')
        else ask()
      }, 900)
      return
    }
    sfx.correct()
    const all = [...results, !miss]
    setResults(all)
    onFloor(floor)
    const won = cardAt(tower, floor)
    if (won || floor === TOP) {
      const isNew = floor > firstBest
      confetti({ particleCount: 160, spread: 100, origin: { y: 0.6 } })
      later(() => {
        sfx.fanfare()
        setHearts(HEARTS)
        setCard(won ?? null)
        if (won) tell(won, isNew ? '새 카드를 받았어요! ' : '카드를 다시 만났어요! ')
      }, 900)
      return
    }
    const bye = `${enemy.name}${eulReul(enemy.name)} 물리쳤어요! ${cheer()}`
    if (english) speakEn(target, bye)
    else speak(`${target}! ${bye}`)
    later(goUp, 3000)
  }

  const stop = () => (results.length ? onFinish(results) : onBack())
  return (
    <div className={`screen game tower-play tw-s${Math.floor((floor - 1) / 10)}`}>
      <TopBar onBack={stop}>
        <div className="tw-hearts" aria-label={`하트 ${hearts}개`}>
          {Array.from({ length: HEARTS }, (_, i) => (
            <span key={i}>{i < hearts ? '❤️' : '🤍'}</span>
          ))}
        </div>
      </TopBar>
      <div className="tw-main">
        <div className="tw-tower" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => floor + 3 - i)
            .filter((f) => f <= TOP)
            .map((f) => (
              <div key={f} className={`tw-floor${f === floor ? ' now' : f < floor ? ' done' : ''}`}>
                {f < 1 ? '🌱' : f === floor ? <span className="tw-me"><Pic s={tower.hero} /></span> : cardAt(tower, f) ? '🎁' : ''}
                {f >= 1 && <b>{f}</b>}
              </div>
            ))}
        </div>
        <div className="tw-play">
          <p className="tw-title">
            {stage.title} · <b>{floor}층</b>
          </p>
          <div className="tw-battle">
            <div className={`tw-enemy${right ? (hit >= HITS ? ' beaten' : ' hurt') : ''}`} key={floor} aria-label={enemy.name}>
              <div className="tw-hits" aria-label={`힘 ${HITS - hit}`}>
                {Array.from({ length: HITS }, (_, i) => (
                  <i key={i} className={i < HITS - hit ? 'on' : ''} />
                ))}
              </div>
              <Bug kind={enemy.kind} art={enemy.art} />
              <small>{enemy.name}</small>
            </div>
            <div className="tw-target">
              <span className={target.length > 1 ? 'word' : ''} style={target.length > 3 ? { fontSize: 'min(7vw, 9vmin, 80px)' } : undefined}>
                {hidden && !right ? '👂' : target}
              </span>
              <button className="round-btn speaker" aria-label="다시 듣기" onClick={ask}>
                🔊
              </button>
            </div>
          </div>
          <div className={`tw-choices${target.length > 3 ? ' wide' : ''}`} key={`${floor}-${hit}-${right}`}>
            {choices.map((c) => (
              <button
                key={c}
                className={`tw-choice${target.length > 1 ? ' word' : ''}${right && c === target ? ' ok' : ''}${wrong.includes(c) ? ' bad' : ''}`}
                disabled={wrong.includes(c)}
                onClick={() => choose(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
      {card && (
        <div className="tw-over">
          <BigCard card={card} />
          <div className="tw-btns">
            <button className="big-btn secondary" onClick={stop}>
              {floor === TOP ? '최고예요! 🎉' : '그만하기'}
            </button>
            {floor < TOP && (
              <button
                className="next-btn"
                onClick={() => {
                  sfx.tap()
                  goUp()
                }}
              >
                계속 오르기 ▲
              </button>
            )}
          </div>
        </div>
      )}
      {over && (
        <div className="tw-over">
          <div className="notice-card">
            <span className="notice-emoji"><Pic s=":wbc" /></span>
            <h2>{floor}층까지 왔어요!</h2>
            <p>올라온 층은 그대로 있어요. 다음에 이 층부터 또 올라가요.</p>
            <button className="big-btn primary" onClick={stop}>
              좋아요!
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
