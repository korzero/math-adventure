import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { countWord, shuffle } from '../game/questions'
import { speak, stopSpeaking } from '../lib/speech'
import { sfx } from '../lib/sound'

const FONT = '"Arial Rounded MT Bold", "SF Pro Rounded", ui-rounded, system-ui, sans-serif'
const ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
const PER_ROUND = 5
const GRID = 160 // 채점용 해상도

type Pt = [number, number]

/** 아직 덜 쓴 숫자부터 5개 */
function pickDigits(traced: Record<string, number>): number[] {
  const fresh = ORDER.filter((d) => (traced[d] ?? 0) < 2)
  const rest = shuffle(ORDER.filter((d) => !fresh.slice(0, PER_ROUND).includes(d)))
  return [...fresh, ...rest].slice(0, PER_ROUND)
}

function drawGlyph(ctx: CanvasRenderingContext2D, d: number, size: number) {
  ctx.font = `800 ${size * 0.86}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(d), size / 2, size * 0.53)
}

function mask(draw: (ctx: CanvasRenderingContext2D) => void): Uint8Array {
  const c = document.createElement('canvas')
  c.width = c.height = GRID
  const ctx = c.getContext('2d')!
  ctx.fillStyle = ctx.strokeStyle = '#000'
  draw(ctx)
  const data = ctx.getImageData(0, 0, GRID, GRID).data
  const out = new Uint8Array(GRID * GRID)
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] > 100 ? 1 : 0
  return out
}

function strokePath(ctx: CanvasRenderingContext2D, strokes: Pt[][], scale: number, width: number) {
  ctx.lineWidth = width
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const s of strokes) {
    ctx.beginPath()
    s.forEach(([x, y], i) => (i ? ctx.lineTo(x * scale, y * scale) : ctx.moveTo(x * scale, y * scale)))
    if (s.length === 1) ctx.lineTo(s[0][0] * scale + 0.1, s[0][1] * scale)
    ctx.stroke()
  }
}

/** 글자를 얼마나 덮었는지(coverage)와 글자 밖으로 얼마나 나갔는지(precision) */
function score(d: number, strokes: Pt[][]) {
  const glyph = mask((ctx) => drawGlyph(ctx, d, GRID))
  const near = mask((ctx) => {
    drawGlyph(ctx, d, GRID)
    ctx.lineWidth = GRID * 0.07
    ctx.font = `800 ${GRID * 0.86}px ${FONT}`
    ctx.strokeText(String(d), GRID / 2, GRID * 0.53)
  })
  const thick = mask((ctx) => strokePath(ctx, strokes, GRID, GRID * 0.11))
  const thin = mask((ctx) => strokePath(ctx, strokes, GRID, GRID * 0.03))
  let g = 0, gc = 0, t = 0, tin = 0
  for (let i = 0; i < glyph.length; i++) {
    if (glyph[i]) {
      g++
      if (thick[i]) gc++
    }
    if (thin[i]) {
      t++
      if (near[i]) tin++
    }
  }
  return { coverage: g ? gc / g : 0, precision: t ? tin / t : 0 }
}

const sayDigit = (d: number) => (d === 0 ? '숫자 0, 영! 따라 써 볼까?' : `숫자 ${d}, ${countWord(d)}! 따라 써 볼까?`)

interface Props {
  traced: Record<string, number>
  onBack: () => void
  onDigit: (d: number) => void
  onFinish: (done: number[]) => void
}

export function Trace({ traced, onBack, onDigit, onFinish }: Props) {
  const [digits] = useState(() => pickDigits(traced))
  const [idx, setIdx] = useState(0)
  const [done, setDone] = useState<number[]>([])
  const [success, setSuccess] = useState(false)
  const [msg, setMsg] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const guide = useRef<HTMLCanvasElement>(null)
  const ink = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<Pt[][]>([])
  const drawing = useRef(false)
  const [size, setSize] = useState(0)
  const d = digits[idx]

  // 크기 맞추기
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize(Math.floor(Math.min(el.clientWidth, el.clientHeight))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const redraw = useCallback(() => {
    const dpr = window.devicePixelRatio || 1
    for (const c of [guide.current, ink.current]) {
      if (!c) continue
      c.width = c.height = size * dpr
      c.style.width = c.style.height = `${size}px`
    }
    const g = guide.current?.getContext('2d')
    if (g) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.fillStyle = '#efe6ff'
      drawGlyph(g, d, size)
      g.setLineDash([10, 10])
      g.lineWidth = 3
      g.strokeStyle = '#b9a2e6'
      g.strokeText(String(d), size / 2, size * 0.53)
    }
    const k = ink.current?.getContext('2d')
    if (k) {
      k.setTransform(dpr, 0, 0, dpr, 0, 0)
      k.strokeStyle = '#ff7a59'
      strokePath(k, strokes.current, size, size * 0.075)
    }
  }, [d, size])

  useEffect(() => {
    if (size) redraw()
  }, [redraw, size])

  useEffect(() => {
    strokes.current = []
    const t = window.setTimeout(() => speak(sayDigit(d)), 300)
    return () => clearTimeout(t)
  }, [d])

  const point = (e: PointerEvent): Pt => {
    const r = ink.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }

  const check = (manual: boolean) => {
    if (!strokes.current.length) return
    const { coverage, precision } = score(d, strokes.current)
    if (coverage >= 0.7 && precision >= 0.72) {
      setSuccess(true)
      setMsg('')
      sfx.correct()
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } })
      speak(`잘 썼어요! 숫자 ${d}!`)
      onDigit(d)
      setDone((x) => [...x, d])
    } else if (manual) {
      const m = precision < 0.72 ? '선 밖으로 조금 나갔어요. 다시 써 볼까?' : '조금 더 따라 써 볼까?'
      setMsg(m)
      speak(m)
      sfx.wrong()
    }
  }

  const clear = () => {
    strokes.current = []
    setMsg('')
    redraw()
  }

  const next = () => {
    sfx.tap()
    stopSpeaking()
    strokes.current = []
    setSuccess(false)
    setMsg('')
    if (idx + 1 < digits.length) setIdx(idx + 1)
    else onFinish(done)
  }

  return (
    <div className="screen trace-game">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
      >
        <div className="progress">
          {digits.map((x, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {done.includes(x) && i <= idx ? '⭐' : i === idx ? '✏️' : ''}
            </span>
          ))}
        </div>
      </TopBar>

      <div className="trace-main">
        <div className="trace-side">
          <button className="round-btn" aria-label="다시 듣기" onClick={() => speak(sayDigit(d))}>
            🔊
          </button>
          <div className="trace-count" aria-label={`${d}개`}>
            {d === 0 ? <span className="trace-zero">텅 비었어요</span> : Array.from({ length: d }, (_, i) => <span key={i}>🍎</span>)}
          </div>
        </div>

        <div className="trace-box" ref={box}>
          <div className="trace-canvas" style={{ width: size, height: size }}>
            <canvas ref={guide} />
            <canvas
              ref={ink}
              className="ink"
              onPointerDown={(e) => {
                if (success) return
                ;(e.target as HTMLCanvasElement).setPointerCapture(e.pointerId)
                drawing.current = true
                strokes.current.push([point(e)])
                redraw()
              }}
              onPointerMove={(e) => {
                if (!drawing.current) return
                strokes.current[strokes.current.length - 1].push(point(e))
                redraw()
              }}
              onPointerUp={() => {
                if (!drawing.current) return
                drawing.current = false
                check(false)
              }}
              onPointerCancel={() => (drawing.current = false)}
            />
          </div>
        </div>

        <div className="trace-side">
          {success ? (
            <button className="next-btn" onClick={next}>
              {idx + 1 === digits.length ? '끝! 🎁' : '다음 ▶'}
            </button>
          ) : (
            <>
              <button className="big-btn primary small" onClick={() => check(true)}>
                ✔ 다 썼어요
              </button>
              <button className="big-btn secondary small" onClick={clear}>
                🧽 지우기
              </button>
              <button className="skip-btn" onClick={next}>
                건너뛰기 ⏭
              </button>
            </>
          )}
          {msg && <p className="trace-msg">{msg}</p>}
        </div>
      </div>
    </div>
  )
}
