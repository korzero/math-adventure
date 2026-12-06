import type { SVGProps } from 'react'
import { VIEWBOX, type Detail, type Picture, type Region } from './pictures'

const LINE = '#3b2a52'

function shape(s: Region | Detail, props: SVGProps<SVGElement>) {
  switch (s.el) {
    case 'path':
      return <path d={s.d} {...(props as SVGProps<SVGPathElement>)} />
    case 'circle':
      return <circle cx={s.cx} cy={s.cy} r={s.r} {...(props as SVGProps<SVGCircleElement>)} />
    case 'ellipse':
      return (
        <ellipse
          cx={s.cx}
          cy={s.cy}
          rx={s.rx}
          ry={s.ry}
          transform={s.rotate ? `rotate(${s.rotate} ${s.cx} ${s.cy})` : undefined}
          {...(props as SVGProps<SVGEllipseElement>)}
        />
      )
    case 'rect':
      return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} {...(props as SVGProps<SVGRectElement>)} />
    case 'polygon':
      return <polygon points={s.points} {...(props as SVGProps<SVGPolygonElement>)} />
  }
}

interface Props {
  pic: Picture
  fills: Record<string, string>
  onTap?: (regionId: string) => void
  className?: string
}

/** 색칠 그림. onTap이 있으면 칸을 눌러 칠할 수 있습니다. */
export function PictureSvg({ pic, fills, onTap, className }: Props) {
  return (
    <svg viewBox={VIEWBOX} className={className} role="img" aria-label={pic.name}>
      {pic.regions.map((r) => (
        <g key={r.id} onPointerDown={onTap ? () => onTap(r.id) : undefined} className={onTap ? 'region' : undefined}>
          {shape(r, { fill: fills[r.id] ?? '#ffffff', stroke: LINE, strokeWidth: 5, strokeLinejoin: 'round' })}
        </g>
      ))}
      {pic.details.map((d, i) => (
        <g key={i} pointerEvents="none">
          {shape(d, { fill: d.fill ?? 'none', stroke: d.stroke ?? LINE, strokeWidth: 5, strokeLinecap: 'round' })}
        </g>
      ))}
    </svg>
  )
}
