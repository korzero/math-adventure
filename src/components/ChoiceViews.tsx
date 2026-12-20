// 보기 고르기 놀이의 그림들: 100판, 짝짓기, 평면 모양, 식, 묶음, 길이 재기, 이야기, 문장 부호, 나누기, 들이, 지도
import type { CSSProperties } from 'react'
import type { ChoiceQuestion, CupItem, FracPic, ScaleView, ShapeId } from '../game/choice'
import { SHAPE_ART } from '../think/shapeArt'

type Show = ChoiceQuestion['show']

/** 100판의 몇 줄: 옆으로 1씩, 아래로 10씩 */
export function HundredChart({ from, rows, hole, mark, solved }: NonNullable<Show['chart']> & { solved: boolean }) {
  return (
    <div className="hundred" role="img" aria-label="수 배열판">
      {Array.from({ length: rows * 10 }, (_, i) => {
        const n = from + i
        if (n > 100) return <span key={i} className="hc-cell off" />
        const isHole = n === hole
        return (
          <span key={i} className={`hc-cell${isHole ? (solved ? ' hole solved' : ' hole') : ''}${n === mark ? ' mark' : ''}`}>
            {isHole && !solved ? '?' : n}
          </span>
        )
      })}
    </div>
  )
}

/** 둘씩 짝짓기: 맞히면 짝은 묶이고, 남는 하나가 빛나요 */
export function Pairs({ emoji, n, solved }: { emoji: string; n: number; solved: boolean }) {
  const cols = Math.ceil(n / 2)
  return (
    <div className="pairs" role="img" aria-label={`${n}개`}>
      {Array.from({ length: cols }, (_, c) => {
        const two = c * 2 + 1 < n
        return (
          <span key={c} className={`pair-col${solved ? (two ? ' paired' : ' alone') : ''}`}>
            <span>{emoji}</span>
            {two && <span>{emoji}</span>}
          </span>
        )
      })}
    </div>
  )
}

const SHAPE_STROKE = { stroke: '#3b2a52', strokeWidth: 4, strokeLinejoin: 'round' as const }
const CORNERS: Record<ShapeId, [number, number][]> = {
  sq: [[14, 14], [86, 14], [86, 86], [14, 86]],
  tri: [[50, 10], [92, 86], [8, 86]],
  cir: [],
}

/** 네모·세모·동그라미 하나 (dots: 뾰족한 곳 표시) */
export function ShapeIcon({ s, dots = false, big = false }: { s: ShapeId; dots?: boolean; big?: boolean }) {
  const fill = s === 'sq' ? '#4d9de0' : s === 'tri' ? '#ff7a59' : '#ffd36b'
  return (
    <svg viewBox="0 0 100 100" className={`shape-icon${big ? ' big' : ''}`} aria-hidden>
      {s === 'sq' && <rect x="14" y="14" width="72" height="72" fill={fill} {...SHAPE_STROKE} />}
      {s === 'tri' && <polygon points="50,10 92,86 8,86" fill={fill} {...SHAPE_STROKE} />}
      {s === 'cir' && <circle cx="50" cy="50" r="38" fill={fill} {...SHAPE_STROKE} />}
      {dots && CORNERS[s].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" className="corner-dot" style={{ animationDelay: `${i * 0.3}s` }} />)}
    </svg>
  )
}

/** 모양으로 꾸민 그림: 맞히면 물어본 모양만 또렷하게 */
export function ShapePicture({ id, ask, solved }: { id: string; ask: ShapeId; solved: boolean }) {
  const art = SHAPE_ART[id]
  return (
    <svg viewBox="0 0 200 170" className="shape-pic" role="img" aria-label={`${art.name} 그림`}>
      {art.parts.map((p, i) => {
        const cls = solved ? (p.t === ask ? 'sp-on' : 'sp-off') : ''
        const common = { className: cls, fill: p.fill, stroke: '#3b2a52', strokeWidth: 3, strokeLinejoin: 'round' as const }
        if (p.t === 'sq') return <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} {...common} />
        if (p.t === 'tri') return <polygon key={i} points={p.pts} {...common} />
        return <circle key={i} cx={p.cx} cy={p.cy} r={p.r} {...common} />
      })}
    </svg>
  )
}

/** 식 여러 줄 */
export function Equations({ rows, answer, solved }: { rows: string[][]; answer: string; solved: boolean }) {
  return (
    <div className="eqs">
      {rows.map((r, i) => (
        <div key={i} className="eq-row">
          {r.map((p, k) =>
            p === '?' ? (
              <span key={k} className={`h-box eq-num${solved ? ' solved' : ''}`}>
                {solved ? answer : '?'}
              </span>
            ) : (
              <span key={k} className={['+', '−', '=', '×'].includes(p) ? 'eq-op' : 'eq-num'}>
                {p}
              </span>
            ),
          )}
        </div>
      ))}
    </div>
  )
}

/** 몇 개씩 몇 묶음: 맞히면 묶음마다 뛰어 센 수가 붙어요 */
export function Groups({ emoji, size, count, solved }: { emoji: string; size: number; count: number; solved: boolean }) {
  return (
    <div className="groups-row">
      {Array.from({ length: count }, (_, g) => (
        <div key={g} className="group-box">
          <span className="group-items" style={{ gridTemplateColumns: `repeat(${size > 3 ? Math.ceil(size / 2) : size}, auto)` }}>
            {Array.from({ length: size }, (_, k) => (
              <span key={k}>{emoji}</span>
            ))}
          </span>
          <b className={solved ? 'on' : ''}>{solved ? size * (g + 1) : ''}</b>
        </div>
      ))}
    </div>
  )
}

/** 길이 재기: 물건 막대 아래에 단위를 이어 놓아요 */
export function Ruler({ bars, unit, more, solved }: NonNullable<Show['ruler']> & { solved: boolean }) {
  const row = (len: number, u: typeof unit, extra = '') => (
    <span className={`ruler-units${extra}`}>
      {Array.from({ length: Math.ceil(len / u.size) }, (_, i) => (
        <span key={i} className="ruler-unit" style={{ width: `calc(var(--u) * ${u.size})` }}>
          {u.icon}
        </span>
      ))}
    </span>
  )
  return (
    <div className="ruler">
      {bars.map((b) => (
        <div key={b.name} className="ruler-row">
          <span className="ruler-emoji" aria-label={b.name}>
            {b.emoji}
          </span>
          <span className="ruler-track">
            <span className="ruler-bar" style={{ width: `calc(var(--u) * ${b.len})` }}>
              {b.name}
            </span>
            {row(b.len, unit)}
            {more && solved && row(b.len, more, ' more')}
          </span>
        </div>
      ))}
    </div>
  )
}

/** 들려줄 이야기 */
export function Passage({ text }: { text: string }) {
  return <p className="passage">{text}</p>
}

/** 문장 끝의 빈칸 (문장 부호) */
export function SentenceMark({ text, mark, solved }: { text: string; mark: string; solved: boolean }) {
  return (
    <div className="sent-mark">
      <span>{text}</span>
      <span className={`h-box sm-box${solved ? ' solved' : ''}`}>{solved ? mark : '?'}</span>
    </div>
  )
}

/** 손가락 수: 펴진 손가락은 길게, 접힌 손가락은 짧게. 검지·중지·약지·새끼·엄지 차례로 펴요 */
function Hand({ up, flip, dashed }: { up: number; flip: boolean; dashed: boolean }) {
  const fingers = [
    { x: 27, top: 14 },
    { x: 41, top: 6 },
    { x: 55, top: 12 },
    { x: 69, top: 24 },
  ]
  return (
    <svg viewBox="0 0 100 120" className="hand-svg" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden>
      {fingers.map((f, i) => {
        const open = i < up
        return (
          <rect
            key={i}
            x={f.x}
            y={open ? f.top : 50}
            width="13"
            height={open ? 66 - f.top : 18}
            rx="6.5"
            className={open ? 'hand-on' : dashed ? 'hand-off dashed' : 'hand-off'}
          />
        )
      })}
      {/* 엄지 */}
      <rect
        x={up >= 5 ? 2 : 14}
        y={up >= 5 ? 58 : 62}
        width={up >= 5 ? 30 : 20}
        height="13"
        rx="6.5"
        transform={up >= 5 ? 'rotate(-35 22 64)' : 'rotate(-10 22 64)'}
        className={up >= 5 ? 'hand-on' : dashed ? 'hand-off dashed' : 'hand-off'}
      />
      <rect x="22" y="54" width="62" height="58" rx="20" className="hand-palm" />
    </svg>
  )
}

export function Hands({ hands, dashed, solved }: { hands: number[]; dashed: boolean; solved: boolean }) {
  return (
    <div className={`hands-row${solved ? ' solved' : ''}`}>
      {hands.map((n, i) => (
        <Hand key={i} up={n} flip={i === 0} dashed={dashed} />
      ))}
    </div>
  )
}

/** 쌓기나무: 비스듬히 내려다본 모양. stack[줄][칸] = 높이, 첫 줄이 뒤쪽 */
export function BlockStack({ stack, solved }: { stack: number[][]; solved: boolean }) {
  const s = 40
  const cx = s * 0.866
  const cy = s * 0.5
  const cubes: { x: number; y: number; key: string }[] = []
  // 뒤쪽 줄부터, 왼쪽부터, 아래층부터 그려야 앞의 것이 위에 덮여요
  stack.forEach((row, r) =>
    row.forEach((h, c) => {
      for (let z = 0; z < h; z++) {
        const rr = stack.length - 1 - r // 앞줄일수록 아래로
        cubes.push({ x: (c - rr) * cx, y: (c + rr) * cy - z * s, key: `${r}-${c}-${z}` })
      }
    }),
  )
  const xs = cubes.map((q) => q.x)
  const ys = cubes.map((q) => q.y)
  const minX = Math.min(...xs) - cx
  const maxX = Math.max(...xs) + cx
  const minY = Math.min(...ys) - cy
  const maxY = Math.max(...ys) + s + cy
  return (
    <svg className={`blocks-svg${solved ? ' solved' : ''}`} viewBox={`${minX - 4} ${minY - 4} ${maxX - minX + 8} ${maxY - minY + 8}`} aria-hidden>
      {cubes.map(({ x, y, key }) => (
        <g key={key}>
          <polygon className="bk-top" points={`${x},${y - cy} ${x + cx},${y} ${x},${y + cy} ${x - cx},${y}`} />
          <polygon className="bk-left" points={`${x - cx},${y} ${x},${y + cy} ${x},${y + cy + s} ${x - cx},${y + s}`} />
          <polygon className="bk-right" points={`${x + cx},${y} ${x},${y + cy} ${x},${y + cy + s} ${x + cx},${y + s}`} />
        </g>
      ))}
    </svg>
  )
}

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }

export function DiceFaces({ dice }: { dice: number[] }) {
  return (
    <div className="dice-row">
      {dice.map((n, i) => (
        <span key={i} className="die-face">
          {Array.from({ length: 9 }, (_, k) => (
            <i key={k} className={PIPS[n].includes(k) ? 'on' : ''} />
          ))}
        </span>
      ))}
    </div>
  )
}

/** 시소: 무거운 쪽이 내려가요. 맞히면 ?가 채워지고 똑바로 */
export function Seesaw({ left, right, emoji, answer, solved }: { left: number[]; right: number[]; emoji: string; answer: number; solved: boolean }) {
  const fill = (xs: number[]) => xs.map((n) => (n < 0 ? (solved ? answer : 0) : n))
  const l = fill(left).reduce((a, b) => a + b, 0)
  const r = fill(right).reduce((a, b) => a + b, 0)
  const tilt = solved ? 0 : Math.max(-12, Math.min(12, (r - l) * 3 || (left.includes(-1) ? 8 : -8)))
  const pile = (xs: number[]) =>
    xs.map((n, i) =>
      n < 0 && !solved ? (
        <span key={i} className="ss-q">?</span>
      ) : (
        <span key={i} className={`ss-pile${n < 0 ? ' added' : ''}`}>
          {Array.from({ length: n < 0 ? answer : n }, (_, k) => (
            <i key={k}>{emoji}</i>
          ))}
        </span>
      ),
    )
  return (
    <div className="seesaw">
      <div className="ss-beam" style={{ transform: `rotate(${tilt}deg)` }}>
        <div className="ss-side">{pile(left)}</div>
        <div className="ss-side">{pile(right)}</div>
      </div>
      <div className="ss-base" />
    </div>
  )
}

/** 나눈 피자(동그라미)·초콜릿(막대): 조각 크기 비율대로 나누고, 색칠한 조각은 진하게 */
const FRAC_FILL = { pie: ['#ffe08a', '#ff7a59'], bar: ['#ecc8a2', '#8d5a3b'] }
const FRAC_STROKE = { stroke: '#3b2a52', strokeWidth: 3, strokeLinejoin: 'round' as const }

export function FracPicture({ shape, parts, shade = [], big = false }: FracPic & { big?: boolean }) {
  const total = parts.reduce((a, b) => a + b, 0)
  const [base, on] = FRAC_FILL[shape]
  // 조각마다 시작 위치 (앞 조각들의 합)
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((a, b) => a + b, 0) / total)
  const fill = (i: number) => (shade.includes(i) ? on : base)
  if (shape === 'bar') {
    const W = 188
    return (
      <svg viewBox="0 0 200 110" className={`frac-pic bar${big ? ' big' : ''}`} aria-hidden>
        {parts.map((p, i) => (
          <rect key={i} x={6 + W * starts[i]} y={8} width={(W * p) / total} height={94} rx={4} fill={fill(i)} {...FRAC_STROKE} />
        ))}
      </svg>
    )
  }
  const c = 60
  const R = 50
  const pt = (t: number) => `${c + R * Math.cos(2 * Math.PI * t - Math.PI / 2)},${c + R * Math.sin(2 * Math.PI * t - Math.PI / 2)}`
  return (
    <svg viewBox="0 0 120 120" className={`frac-pic pie${big ? ' big' : ''}`} aria-hidden>
      {parts.length === 1 ? (
        <circle cx={c} cy={c} r={R} fill={fill(0)} {...FRAC_STROKE} />
      ) : (
        parts.map((p, i) => (
          <path key={i} d={`M${c},${c} L${pt(starts[i])} A${R},${R} 0 ${p / total > 0.5 ? 1 : 0} 1 ${pt(starts[i] + p / total)} Z`} fill={fill(i)} {...FRAC_STROKE} />
        ))
      )}
      {/* 피자 테두리 */}
      <circle cx={c} cy={c} r={R} fill="none" stroke="#d98b3a" strokeWidth={6} />
    </svg>
  )
}

/** 그릇과 물: 물을 컵만큼 칸으로 나누고, 맞히면 칸마다 수가 붙어요 */
export function Cups({ items, unit, legend, answer, solved }: { items: CupItem[]; unit: string; legend?: boolean; answer: string; solved: boolean }) {
  return (
    <div className="cups">
      {items.map((it) => (
        <div key={it.label} className={`cup-col${solved && it.label === answer ? ' mark' : ''}`}>
          <div className="cup" style={{ width: `calc(var(--cu) * ${it.w})`, height: `calc(var(--cu) * ${it.h})` }}>
            <div className="cup-water" style={{ height: `${it.level * 100}%` }}>
              {Array.from({ length: it.bands ?? 0 }, (_, i) => (
                <span key={i} className="cup-band">
                  {solved ? i + 1 : ''}
                </span>
              ))}
            </div>
          </div>
          {it.cups !== undefined && (
            <span className="cup-count" aria-label={`컵 ${it.cups}번`}>
              {Array.from({ length: it.cups }, (_, k) => (
                <i key={k}>{unit}</i>
              ))}
            </span>
          )}
          {it.label && <b className="cup-label">{it.label}</b>}
        </div>
      ))}
      {legend && <span className="cup-legend">{unit} 한 컵 = 한 칸</span>}
    </div>
  )
}

/** 동네 지도: 🧒에서 출발. 맞히면 지나간 칸에 발자국이 차례로 찍혀요 */
export function Town({ cols, cells, me, goal, path, solved }: NonNullable<Show['town']> & { solved: boolean }) {
  return (
    <div className="town" style={{ '--cols': cols } as CSSProperties} role="img" aria-label="우리 동네 지도">
      {cells.map((p, i) => {
        const step = solved ? path.indexOf(i) : -1
        return (
          <span
            key={i}
            className={`town-cell${p ? ' place' : ''}${i === me ? ' me' : ''}${step >= 0 && i !== goal ? ' step' : ''}${solved && i === goal ? ' goal' : ''}`}
            style={step >= 0 ? ({ '--d': `${step * 0.3}s` } as CSSProperties) : undefined}
          >
            {i === me ? (
              <>
                <span className="tc-e">🧒</span>
                <small>나</small>
              </>
            ) : (
              p && (
                <>
                  <span className="tc-e">{p.emoji}</span>
                  <small>{p.name}</small>
                </>
              )
            )}
          </span>
        )
      })}
    </div>
  )
}

/** 양팔 저울: 내려간 쪽이 더 무거워요 (저울 여러 개를 나란히) */
export function Scales({ scales }: { scales: ScaleView[] }) {
  return (
    <div className="scales">
      {scales.map((sc, i) => (
        <ScaleOne key={i} {...sc} />
      ))}
    </div>
  )
}

function ScaleOne({ left, right, tilt }: ScaleView) {
  const a = (tilt * 11 * Math.PI) / 180
  const half = 76
  const [cx, cy] = [100, 40]
  const ends: [number, number][] = [
    [cx - half * Math.cos(a), cy - half * Math.sin(a)],
    [cx + half * Math.cos(a), cy + half * Math.sin(a)],
  ]
  const pan = ([ex, ey]: [number, number], items: string[], k: number) => {
    const py = ey + 44
    const f = items.length <= 2 ? 26 : items.length <= 3 ? 20 : 14
    const w = f * 1.05
    return (
      <g key={k}>
        <line x1={ex} y1={ey} x2={ex - 26} y2={py} stroke="#8d6e63" strokeWidth={1.5} />
        <line x1={ex} y1={ey} x2={ex + 26} y2={py} stroke="#8d6e63" strokeWidth={1.5} />
        {items.map((e, i) => (
          <text key={i} x={ex + (i - (items.length - 1) / 2) * w} y={py - 3} fontSize={f} textAnchor="middle">
            {e}
          </text>
        ))}
        <path d={`M ${ex - 32} ${py} Q ${ex} ${py + 18} ${ex + 32} ${py} Z`} fill="#ffcc80" stroke="#e65100" strokeWidth={2} strokeLinejoin="round" />
      </g>
    )
  }
  const desc = tilt === 0 ? '저울이 똑바로 섰어요' : `${tilt < 0 ? '왼쪽' : '오른쪽'}이 내려갔어요`
  return (
    <svg className="scale-pic" viewBox="0 0 200 150" role="img" aria-label={`양팔 저울: ${desc}`}>
      <polygon points="100,40 82,138 118,138" fill="#90a4ae" stroke="#546e7a" strokeWidth={2} strokeLinejoin="round" />
      <rect x={70} y={136} width={60} height={8} rx={4} fill="#78909c" />
      <line x1={ends[0][0]} y1={ends[0][1]} x2={ends[1][0]} y2={ends[1][1]} stroke="#6d4c41" strokeWidth={6} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill="#ffca28" stroke="#6d4c41" strokeWidth={2} />
      {pan(ends[0], left, 0)}
      {pan(ends[1], right, 1)}
    </svg>
  )
}

/** 어림하기: 상자 안에 흩어 놓은 것 */
export function Scatter({ emoji, spots }: NonNullable<Show['scatter']>) {
  return (
    <div className="scatter" role="img" aria-label={`${emoji} 여러 개`}>
      {spots.map(([x, y], i) => (
        <span key={i} style={{ left: `${x}%`, top: `${y}%` }}>
          {emoji}
        </span>
      ))}
    </div>
  )
}

/** 그림그래프: 줄마다 그림을 하나씩 늘어놓아요. 맞히면 수가 붙고, 물어본 줄이 빛나요 */
export function Graph({ title, rows, ask, solved }: NonNullable<Show['graph']> & { solved: boolean }) {
  return (
    <div className="tally graph" role="img" aria-label={`${title} 그림그래프`}>
      <b className="graph-title">{title}</b>
      {rows.map((r) => (
        <div key={r.emoji} className={`tally-row${ask?.includes(r.emoji) ? ' ask' : ''}`}>
          <span className="graph-label">{r.name}</span>
          <span className="tally-items graph-items">
            {Array.from({ length: 6 }, (_, k) => (
              <span key={k} className={k < r.count ? 'on' : 'off'}>
                {k < r.count ? r.emoji : ''}
              </span>
            ))}
          </span>
          {solved && <b>{r.count}</b>}
        </div>
      ))}
    </div>
  )
}
