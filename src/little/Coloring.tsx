import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import type { Artwork } from '../lib/storage'
import { PALETTE, PICTURES, pictureById, type Picture } from './pictures'
import { PictureSvg } from './PictureSvg'

type Mode = { name: 'pick' } | { name: 'color'; pic: Picture } | { name: 'draw' } | { name: 'gallery'; view: string | null }

interface Props {
  gallery: Artwork[]
  onBack: () => void
  onSave: (art: Artwork) => void
  onDelete: (id: string) => void
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const ERASER = 'eraser'

function Palette({ color, onPick, eraser = true }: { color: string; onPick: (c: string) => void; eraser?: boolean }) {
  return (
    <div className="l-palette">
      {PALETTE.map((p) => (
        <button
          key={p.color}
          className={`l-swatch${color === p.color ? ' on' : ''}`}
          style={{ background: p.color }}
          aria-label={p.name}
          onClick={() => {
            sfx.tap()
            speak(p.name, 1)
            onPick(p.color)
          }}
        />
      ))}
      {eraser && (
        <button
          className={`l-swatch eraser${color === ERASER ? ' on' : ''}`}
          aria-label="지우개"
          onClick={() => {
            sfx.tap()
            speak('지우개', 1)
            onPick(ERASER)
          }}
        >
          🧽
        </button>
      )}
    </div>
  )
}

/** 두 번 눌러야 하는 버튼 (실수로 다 지우지 않게) */
function TwoTap({ label, sure, onConfirm, className = '' }: { label: string; sure: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const id = window.setTimeout(() => setArmed(false), 2500)
    return () => clearTimeout(id)
  }, [armed])
  return (
    <button
      className={`l-tool ${className}${armed ? ' armed' : ''}`}
      onClick={() => {
        sfx.tap()
        if (armed) {
          setArmed(false)
          onConfirm()
        } else setArmed(true)
      }}
    >
      {armed ? sure : label}
    </button>
  )
}

function ColorPage({ pic, onBack, onSave }: { pic: Picture; onBack: () => void; onSave: (fills: Record<string, string>) => void }) {
  const [fills, setFills] = useState<Record<string, string>>({})
  const [color, setColor] = useState(PALETTE[0].color)
  const filled = Object.keys(fills).length

  return (
    <div className="screen little-play coloring">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">
          {pic.emoji} {pic.name}
        </h2>
      </TopBar>
      <div className="color-stage">
        <PictureSvg
          pic={pic}
          fills={fills}
          className="color-pic"
          onTap={(id) => {
            sfx.pop()
            setFills((f) => {
              const next = { ...f }
              if (color === ERASER) delete next[id]
              else next[id] = color
              return next
            })
          }}
        />
      </div>
      <Palette color={color} onPick={setColor} />
      <div className="l-tools">
        <TwoTap label="🔄 처음부터" sure="한 번 더 누르면 지워요" onConfirm={() => setFills({})} />
        <button
          className="l-tool done"
          disabled={filled === 0}
          onClick={() => {
            sfx.fanfare()
            confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
            speak('우와, 멋진 그림이에요!')
            onSave(fills)
          }}
        >
          ✅ 다 했어요
        </button>
      </div>
    </div>
  )
}

const DRAW_W = 800
const DRAW_H = 560

/** 마음대로 그리기 (그림일기에서도 써요) */
export function DrawPage({ onBack, onSave, title = '✍️ 마음대로 그리기', done = '✅ 다 했어요' }: { onBack: () => void; onSave: (img: string) => void; title?: string; done?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const [color, setColor] = useState(PALETTE[4].color)
  const [size, setSize] = useState(14)
  const [drawn, setDrawn] = useState(false)

  const clear = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, DRAW_W, DRAW_H)
    setDrawn(false)
  }
  useEffect(clear, [])

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * DRAW_W, y: ((e.clientY - r.top) / r.height) * DRAW_H }
  }
  const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.strokeStyle = color === ERASER ? '#ffffff' : color
    ctx.lineWidth = color === ERASER ? size * 2.5 : size
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  return (
    <div className="screen little-play drawing">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">{title}</h2>
      </TopBar>
      <canvas
        ref={canvas}
        className="draw-canvas"
        width={DRAW_W}
        height={DRAW_H}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          const p = point(e)
          last.current = p
          line(p, p)
          setDrawn(true)
        }}
        onPointerMove={(e) => {
          if (!last.current) return
          const p = point(e)
          line(last.current, p)
          last.current = p
        }}
        onPointerUp={() => (last.current = null)}
        onPointerCancel={() => (last.current = null)}
      />
      <Palette color={color} onPick={setColor} />
      <div className="l-tools">
        {[
          { s: 8, label: '가는 붓' },
          { s: 22, label: '굵은 붓' },
        ].map((b) => (
          <button
            key={b.s}
            className={`l-tool brush${size === b.s ? ' on' : ''}`}
            aria-label={b.label}
            onClick={() => {
              sfx.tap()
              setSize(b.s)
            }}
          >
            <i style={{ width: b.s * 1.2, height: b.s * 1.2 }} />
          </button>
        ))}
        <TwoTap label="🔄 처음부터" sure="한 번 더 누르면 지워요" onConfirm={clear} />
        <button
          className="l-tool done"
          disabled={!drawn}
          onClick={() => {
            // 저장 공간을 아끼려고 작게 줄여서 JPEG로 저장
            const small = document.createElement('canvas')
            small.width = 480
            small.height = Math.round((480 * DRAW_H) / DRAW_W)
            small.getContext('2d')!.drawImage(canvas.current!, 0, 0, small.width, small.height)
            sfx.fanfare()
            confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
            speak('우와, 멋진 그림이에요!')
            onSave(small.toDataURL('image/jpeg', 0.7))
          }}
        >
          {done}
        </button>
      </div>
    </div>
  )
}

function ArtView({ art, className }: { art: Artwork; className?: string }) {
  if (art.kind === 'draw') return <img src={art.img} alt="그림" className={className} draggable={false} />
  const pic = pictureById(art.pic)
  return pic ? <PictureSvg pic={pic} fills={art.fills} className={className} /> : null
}

function Gallery({ gallery, view, onView, onBack, onDelete }: {
  gallery: Artwork[]
  view: string | null
  onView: (id: string | null) => void
  onBack: () => void
  onDelete: (id: string) => void
}) {
  const shown = gallery.find((a) => a.id === view)
  if (shown)
    return (
      <div className="screen little-play gallery">
        <TopBar onBack={() => onView(null)}>
          <h2 className="screen-title">🖼️ 내 그림</h2>
        </TopBar>
        <div className="art-big">
          <ArtView art={shown} className="art-img" />
        </div>
        <div className="l-tools">
          <TwoTap
            label="🗑️ 지우기"
            sure="한 번 더 누르면 지워요"
            onConfirm={() => {
              onDelete(shown.id)
              onView(null)
            }}
          />
        </div>
      </div>
    )
  return (
    <div className="screen little-play gallery">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">🖼️ 내 그림</h2>
      </TopBar>
      {gallery.length === 0 ? (
        <p className="subtitle">아직 그림이 없어요. 색칠하고 ‘다 했어요’를 눌러 봐요!</p>
      ) : (
        <div className="art-grid">
          {[...gallery].reverse().map((a) => (
            <button
              key={a.id}
              className="art-thumb"
              onClick={() => {
                sfx.tap()
                onView(a.id)
              }}
            >
              <ArtView art={a} className="art-img" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** 색칠놀이: 그림 고르기 → 칠하기 / 마음대로 그리기 / 내 그림 */
export function Coloring({ gallery, onBack, onSave, onDelete }: Props) {
  const [mode, setMode] = useState<Mode>({ name: 'pick' })
  const toPick = () => setMode({ name: 'pick' })

  if (mode.name === 'color')
    return (
      <ColorPage
        key={mode.pic.id}
        pic={mode.pic}
        onBack={toPick}
        onSave={(fills) => {
          onSave({ id: newId(), t: Date.now(), kind: 'color', pic: mode.pic.id, fills })
          toPick()
        }}
      />
    )
  if (mode.name === 'draw')
    return (
      <DrawPage
        onBack={toPick}
        onSave={(img) => {
          onSave({ id: newId(), t: Date.now(), kind: 'draw', img })
          toPick()
        }}
      />
    )
  if (mode.name === 'gallery')
    return (
      <Gallery
        gallery={gallery}
        view={mode.view}
        onView={(view) => setMode({ name: 'gallery', view })}
        onBack={toPick}
        onDelete={onDelete}
      />
    )

  return (
    <div className="screen little-play coloring-pick">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">🎨 색칠놀이</h2>
      </TopBar>
      <div className="pic-grid">
        {PICTURES.map((p) => (
          <button
            key={p.id}
            className="pic-card"
            onClick={() => {
              sfx.tap()
              speak(`${p.name} 색칠하기`)
              setMode({ name: 'color', pic: p })
            }}
          >
            <PictureSvg pic={p} fills={{}} className="pic-thumb" />
            <span>{p.name}</span>
          </button>
        ))}
      </div>
      <div className="l-tools">
        <button
          className="l-tool big"
          onClick={() => {
            sfx.tap()
            speak('마음대로 그리기! 손가락으로 그려요.')
            setMode({ name: 'draw' })
          }}
        >
          ✍️ 마음대로 그리기
        </button>
        <button
          className="l-tool big"
          onClick={() => {
            sfx.tap()
            speak('내 그림')
            setMode({ name: 'gallery', view: null })
          }}
        >
          🖼️ 내 그림 {gallery.length > 0 && <small>{gallery.length}</small>}
        </button>
      </div>
    </div>
  )
}
