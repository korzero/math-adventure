import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { callName, getChildName } from '../game/phrases'
import { eulReul, iGa } from '../game/korean'
import { dateKey, GARDEN_LAST, MAX_BLOOMED, shiftDate, type Garden as GardenState } from '../lib/storage'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { SEEDS, STAGES } from './data'

/** 씨앗 키우기: 날마다 물과 햇빛을 주면 한 단계씩 자라요 (씨앗 → 싹 → 떡잎 → 잎과 줄기 → 꽃봉오리 → 꽃·열매) */

type Seed = (typeof SEEDS)[number]

const lastWord = (s: Seed) => (s.fruit ? '열매' : '꽃')

function stageTalk(stage: number, s: Seed): string {
  if (stage === 1) return '싹이 났어요! 씨앗에서 작은 싹이 쏙 나왔어요.'
  if (stage === 2) return '떡잎이 났어요! 동글동글 떡잎 두 장이 생겼어요.'
  if (stage === 3) return '줄기가 쑥쑥 자라고 잎이 많아졌어요!'
  if (stage === 4) return '꽃봉오리가 생겼어요! 곧 꽃이 필 거예요.'
  const who = getChildName() ? `${callName()}, ` : ''
  return `와! ${s.name}${s.fruit ? ' 열매가 열렸어요' : `${iGa(s.name)} 활짝 피었어요`}! ${who}날마다 돌봐 줘서 고마워요.`
}

export function Garden({ garden, onBack, onSave }: { garden: GardenState; onBack: () => void; onSave: (g: GardenState, grew: boolean) => void }) {
  const [fx, setFx] = useState<{ kind: 'water' | 'sun'; t: number } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const today = dateKey()
  const seed = SEEDS.find((s) => s.id === garden.seed)
  const watered = garden.water === today
  const sunny = garden.sun === today
  const done = garden.stage >= GARDEN_LAST
  // 이틀 넘게 물을 못 받으면 시들시들 (죽지는 않아요)
  const thirsty = !!seed && !done && !watered && garden.water !== '' && garden.water < shiftDate(today, -1)

  const plant = (s: Seed) => {
    sfx.pop()
    onSave({ ...garden, seed: s.id, stage: 0, days: [] }, false)
    speak(`${s.name} 씨앗을 흙에 쏙 심었어요! 날마다 물과 햇빛을 주면 자라요.${watered ? ' 오늘은 벌써 물을 줬으니까 내일부터 돌봐 줘요.' : ''}`)
  }

  const care = (kind: 'water' | 'sun') => {
    if (!seed || done) return
    if (kind === 'water' ? watered : sunny) {
      sfx.tap()
      speak(
        kind === 'water'
          ? '오늘은 물을 충분히 줬어요. 물을 너무 많이 주면 뿌리가 숨을 못 쉬어서 아파요. 내일 또 줘요!'
          : '오늘은 햇빛을 실컷 쬐었어요. 내일 또 쬐어 줘요!',
      )
      return
    }
    if (kind === 'water') sfx.pop()
    else sfx.whoosh()
    setFx({ kind, t: Date.now() })
    const g = { ...garden, [kind]: today }
    if (g.water === today && g.sun === today && !g.days.includes(today)) {
      const next = { ...g, stage: Math.min(GARDEN_LAST, g.stage + 1), days: [...g.days, today].slice(-20) }
      onSave(next, true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        if (next.stage >= GARDEN_LAST) {
          sfx.fanfare()
          confetti({ particleCount: 160, spread: 100, origin: { y: 0.55 } })
        } else sfx.correct()
        speak(`${stageTalk(next.stage, seed)} 별 하나!`)
      }, 900)
    } else {
      onSave(g, false)
      speak(kind === 'water' ? '쪼르륵! 물을 줬어요. 햇빛도 쬐어 줄까?' : '반짝반짝! 햇빛을 쬐었어요. 물도 줄까?')
    }
  }

  const harvest = () => {
    if (!seed) return
    sfx.fanfare()
    onSave({ ...garden, seed: '', stage: 0, days: [], bloomed: [...garden.bloomed, seed.id].slice(-MAX_BLOOMED) }, false)
    speak(`${seed.name} ${lastWord(seed)}${eulReul(lastWord(seed))} 꽃밭에 옮겨 심었어요. 이번에는 어떤 씨앗을 심을까?`)
  }

  const shelf = garden.bloomed.map((id) => SEEDS.find((s) => s.id === id)?.emoji ?? '🌼')

  return (
    <div className="screen house-sub garden">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">🌱 씨앗 키우기</h2>
      </TopBar>

      {!seed ? (
        <>
          <p className="house-hint">어떤 씨앗을 심을까요? 날마다 물과 햇빛을 주면 쑥쑥 자라요.</p>
          <div className="seed-list">
            {SEEDS.map((s) => (
              <button key={s.id} className="seed-card" onClick={() => plant(s)}>
                <span className="sc-emoji">{s.emoji}</span>
                <span className="sc-name">{s.name}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className={`house-hint${thirsty ? ' gd-alert' : ''}`}>
            {done
              ? `${seed.name} ${seed.fruit ? '열매가 열렸어요' : '꽃이 활짝 피었어요'}! 🎉`
              : thirsty
                ? '목이 말라서 시들시들해요. 물을 주세요! 💧'
                : '날마다 물 💧과 햇빛 ☀️을 주면 한 단계씩 자라요.'}
          </p>
          <div className="gd-main">
            <div className="gd-pot">
              <Plant stage={garden.stage} seed={seed} thirsty={thirsty} />
              {fx?.kind === 'water' && (
                <span key={fx.t} className="gd-drops" aria-hidden>
                  <i>💧</i>
                  <i>💧</i>
                  <i>💧</i>
                </span>
              )}
              {fx?.kind === 'sun' && (
                <span key={fx.t} className="gd-sun" aria-hidden>
                  ☀️
                </span>
              )}
            </div>
            <div className="gd-side">
              {done ? (
                <button className="big-btn primary" onClick={harvest}>
                  🌰 꽃밭에 옮기고 새로 심기
                </button>
              ) : (
                <div className="gd-actions">
                  <button className={`gd-btn water${watered ? ' on' : ''}`} onClick={() => care('water')}>
                    <span>💧</span>
                    <small>{watered ? '물 줬어요 ✅' : '물 주기'}</small>
                  </button>
                  <button className={`gd-btn sun${sunny ? ' on' : ''}`} onClick={() => care('sun')}>
                    <span>☀️</span>
                    <small>{sunny ? '햇빛 쬐었어요 ✅' : '햇빛 쬐기'}</small>
                  </button>
                </div>
              )}
              <p className="gd-days">
                {seed.emoji} {seed.name} · 돌본 날 <b>{garden.days.length}일</b>
              </p>
              <ol className="gd-track" aria-label="자라는 차례">
                {STAGES.map((name, i) => (
                  <li key={i} className={i < garden.stage ? 'past' : i === garden.stage ? 'now' : ''}>
                    <b>{i + 1}</b>
                    <span>{i === GARDEN_LAST ? lastWord(seed) : name}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </>
      )}

      {shelf.length > 0 && (
        <section className="gd-shelf" aria-label="내 꽃밭">
          <b>내 꽃밭 {shelf.length}개</b>
          <span>{shelf.join('')}</span>
        </section>
      )}
    </div>
  )
}

/** 화분과 식물: 단계마다 줄기가 길어지고 잎이 늘어요 */
function Plant({ stage, seed, thirsty }: { stage: number; seed: Seed; thirsty: boolean }) {
  const base = 162
  const stem = [0, 24, 46, 78, 104, 112][stage]
  const top = base - stem
  const green = thirsty ? '#a8b86a' : '#4caf50'
  const leaf = (y: number, side: 1 | -1, size: number, round = false) => (
    <ellipse
      key={`${y}${side}`}
      cx={100 + side * size * 0.9}
      cy={y}
      rx={size}
      ry={round ? size * 0.75 : size * 0.45}
      fill={thirsty ? '#b5c47a' : '#66bb6a'}
      stroke="#2e7d32"
      strokeWidth={2}
      transform={`rotate(${side * -25} ${100 + side * size * 0.9} ${y})`}
    />
  )
  const pairs = stage >= 3 ? [base - 30, base - 60, ...(stage >= 4 ? [base - 86] : [])] : []
  return (
    <svg viewBox="0 0 200 240" className="gd-plant" role="img" aria-label={`${seed.name} ${STAGES[stage]}`}>
      <g key={stage} className="gd-grow" style={{ transformOrigin: '100px 162px', transform: thirsty ? 'rotate(14deg)' : undefined }}>
        {stage === 0 && <ellipse cx={100} cy={base - 6} rx={9} ry={6} fill="#8b5a2b" stroke="#5d3a1a" strokeWidth={2} />}
        {stage > 0 && <line x1={100} y1={base} x2={100} y2={top} stroke={green} strokeWidth={6} strokeLinecap="round" />}
        {stage === 1 && [leaf(top, -1, 9), leaf(top, 1, 9)]}
        {stage === 2 && [leaf(top + 2, -1, 17, true), leaf(top + 2, 1, 17, true)]}
        {pairs.flatMap((y) => [leaf(y, -1, 20), leaf(y, 1, 20)])}
        {stage === 3 && [leaf(top + 2, -1, 11), leaf(top + 2, 1, 11)]}
        {stage === 4 && (
          <>
            <ellipse cx={100} cy={top - 6} rx={11} ry={16} fill="#7cc576" stroke="#2e7d32" strokeWidth={2} />
            <ellipse cx={100} cy={top - 16} rx={6} ry={8} fill="#ff9fb2" />
          </>
        )}
        {stage >= GARDEN_LAST && (
          <text x={100} y={top - 6} textAnchor="middle" dominantBaseline="central" fontSize={64}>
            {seed.emoji}
          </text>
        )}
      </g>
      {/* 흙과 화분 */}
      <ellipse cx={100} cy={166} rx={52} ry={9} fill="#6b4226" />
      <rect x={42} y={164} width={116} height={16} rx={6} fill="#e8875f" stroke="#a5492a" strokeWidth={2} />
      <polygon points="50,180 150,180 138,234 62,234" fill="#d9734e" stroke="#a5492a" strokeWidth={2} strokeLinejoin="round" />
    </svg>
  )
}
