import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { eulReul, ieyo, nativeNum } from '../game/korean'
import { cheer } from '../game/phrases'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { DINOS, dinoImg, dinoSyllables } from './dinos'
import { decompose, JONG } from './hangul'

/** 공룡 이름 한글: 사진을 보며 이름의 글자를 하나씩 듣고, 이름을 차례대로 맞춰요 */

const ROUNDS = 3

interface Props {
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 몇 번째: 첫 번째, 두 번째 … */
const nth = (i: number) => (i === 0 ? '첫' : nativeNum(i + 1))

export function DinoHangul({ onBack, onFinish }: Props) {
  const [dinos] = useState(() => shuffle(DINOS).slice(0, ROUNDS))
  const [tiles] = useState(() =>
    dinos.map((d) => {
      const other = dinoSyllables.filter((c) => !d.name.includes(c))
      return shuffle([...d.name, ...shuffle(other).slice(0, 2)])
    }),
  )
  const [round, setRound] = useState(0)
  const [build, setBuild] = useState(false)
  const [heard, setHeard] = useState<number[]>([])
  const [now, setNow] = useState(-1)
  const [used, setUsed] = useState<number[]>([]) // 놓은 글자 카드 (차례대로)
  const [miss, setMiss] = useState(false)
  const [shake, setShake] = useState(-1)
  const [results, setResults] = useState<boolean[]>([])
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const d = dinos[round]
  const chars = [...d.name]
  const done = build && used.length === chars.length

  const ask = () =>
    speak(build ? `${d.name}! 글자를 차례대로 놓아 이름을 만들어요.` : `${d.name}! ${d.fact} 글자를 하나씩 눌러 봐요.`)
  useEffect(() => {
    const id = window.setTimeout(ask, 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, build])
  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach(clearTimeout)
      stopSpeaking()
    }
  }, [])

  const hear = (i: number) => {
    sfx.tap()
    setNow(i)
    if (!heard.includes(i)) setHeard([...heard, i])
    speak(chars[i])
  }

  const put = (t: number) => {
    if (done || used.includes(t)) return
    const c = tiles[round][t]
    const want = chars[used.length]
    if (c !== want) {
      sfx.wrong()
      setMiss(true)
      setShake(t)
      later(() => setShake(-1), 450)
      speak(`이건 ${c}${ieyo(c)}. ${nth(used.length)} 번째 글자, ${want}${eulReul(want)} 찾아요.`)
      return
    }
    const all = [...used, t]
    setUsed(all)
    if (all.length < chars.length) {
      sfx.pop()
      speak(c)
      return
    }
    sfx.correct()
    confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
    speak(`${d.name}! ${cheer()}`)
    const res = [...results, !miss]
    setResults(res)
    later(() => {
      if (round + 1 === ROUNDS) return onFinish(res)
      setRound(round + 1)
      setBuild(false)
      setHeard([])
      setNow(-1)
      setUsed([])
      setMiss(false)
    }, 3600)
  }

  const jamo = now >= 0 ? decompose(chars[now]) : null
  return (
    <div className="screen game hangul-game dino-play">
      <TopBar onBack={onBack}>
        <div className="progress">
          {dinos.map((x, i) => (
            <span key={x.id} className={`dot${i === round ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === round ? '🦖' : ''}
            </span>
          ))}
        </div>
      </TopBar>

      <div className="dn-photo" key={d.id}>
        <img src={dinoImg(d.id)} alt={d.name} />
        <button className="round-btn speaker" aria-label="이름 듣기" onClick={ask}>
          🔊
        </button>
      </div>

      <div className="dn-name">
        {chars.map((c, i) =>
          build ? (
            <span key={i} className={`dn-slot${i < used.length ? ' on' : ''}${i === used.length ? ' next' : ''}`}>
              {i < used.length ? c : ''}
            </span>
          ) : (
            <button key={i} className={`dn-char${heard.includes(i) ? ' heard' : ''}${now === i ? ' now' : ''}`} onClick={() => hear(i)}>
              {c}
            </button>
          ),
        )}
      </div>

      {build ? (
        <div className="dn-tiles">
          {tiles[round].map((c, i) => (
            <button key={i} className={`dn-tile${used.includes(i) ? ' gone' : ''}${shake === i ? ' shake' : ''}`} onClick={() => put(i)}>
              {c}
            </button>
          ))}
        </div>
      ) : (
        <div className="dn-foot">
          <p className="dn-jamo">
            {jamo ? (
              <>
                {jamo.cho} + {jamo.jung}
                {jamo.jong > 0 && ` + ${JONG[jamo.jong] ?? ''}`} = <b>{chars[now]}</b>
              </>
            ) : (
              '글자를 눌러 들어 봐요 👆'
            )}
          </p>
          <button
            className="next-btn"
            disabled={heard.length < chars.length}
            onClick={() => {
              sfx.tap()
              setBuild(true)
            }}
          >
            {heard.length < chars.length ? `${chars.length - heard.length}글자 남았어요` : '이름 맞추기 🧩'}
          </button>
        </div>
      )}
    </div>
  )
}
