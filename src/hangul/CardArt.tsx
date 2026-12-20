import { dinoImg } from './dinos'
import type { TowerCard } from './floors'

const GERM: Record<string, [string, string]> = {
  green: ['#9be07a', '#4f9a35'],
  purple: ['#c9a2f2', '#7b4bb5'],
  blue: ['#8fd0f5', '#3a86b8'],
  orange: ['#ffb56b', '#c9701f'],
  king: ['#ff8f8f', '#b53a3a'],
  yellow: ['#ffe27a', '#b8912a'],
  red: ['#ff9d8a', '#c2442e'],
}
const crown = <path d="M28 24l8 12 14-18 14 18 8-12 2 24H26z" fill="#ffd23f" stroke="#c8901a" strokeWidth="3" strokeLinejoin="round" />

/** 세균은 털이 숭숭, 바이러스는 끝이 동그란 뿔이 나 있어요 */
export function Bug({ kind, art }: { kind: 'germ' | 'virus'; art: string }) {
  const [fill, line] = GERM[art] ?? GERM.green
  const virus = kind === 'virus'
  const n = virus ? 9 : 12
  return (
    <svg className="tc-img" viewBox="0 0 120 120" aria-hidden>
      <g stroke={line} strokeWidth={virus ? 5 : 6} strokeLinecap="round" fill={fill}>
        {Array.from({ length: n }, (_, i) => {
          const a = ((i + 0.5) * 2 * Math.PI) / n - Math.PI / 2
          const [x, y] = [60 + 47 * Math.cos(a), 68 + 45 * Math.sin(a)]
          return (
            <g key={i}>
              <path d={`M${60 + 32 * Math.cos(a)} ${68 + 32 * Math.sin(a)}L${x} ${y}`} />
              {virus && <circle cx={x} cy={y} r="5.5" strokeWidth="3" />}
            </g>
          )
        })}
      </g>
      {virus ? (
        <circle cx="60" cy="68" r="33" fill={fill} stroke={line} strokeWidth="5" />
      ) : (
        <ellipse cx="60" cy="68" rx="39" ry="33" fill={fill} stroke={line} strokeWidth="5" />
      )}
      <path d="M39 53l13 6M81 53l-13 6" stroke="#3d3560" strokeWidth="5" strokeLinecap="round" />
      <circle cx="47" cy="67" r="6" fill="#3d3560" />
      <circle cx="73" cy="67" r="6" fill="#3d3560" />
      <path d="M47 84q13-9 26 0" stroke="#3d3560" strokeWidth="5" strokeLinecap="round" fill="none" />
      {art === 'king' && <g transform="translate(10 -8)">{crown}</g>}
    </svg>
  )
}

/** 탑에서 받는 카드의 그림: 공룡은 복원 그림, 백혈구와 세균·바이러스는 그려요 */
export function CardArt({ card }: { card: TowerCard }) {
  if (card.kind === 'dino') return <img className="tc-img" src={dinoImg(card.id)} alt="" />
  if (card.kind !== 'cell') return <Bug kind={card.kind} art={card.art} />
  const { art } = card
  const gold = art === 'gold'
  return (
    <svg className="tc-img" viewBox="0 0 120 120" aria-hidden>
      {(art === 'general' || art === 'cape' || gold) && <path d="M32 74Q14 100 22 116H98Q106 100 88 74Z" fill="#e2495b" />}
      <path
        d="M60 26Q70 22 77 31Q89 29 92 41Q104 46 101 58Q110 68 102 78Q105 91 94 96Q91 109 78 108Q70 118 60 112Q50 118 42 108Q29 109 26 96Q15 91 18 78Q10 68 19 58Q16 46 28 41Q31 29 43 31Q50 22 60 26Z"
        fill={gold ? '#ffe27a' : '#fff'}
        stroke={gold ? '#d69a12' : '#8fb2ea'}
        strokeWidth="5"
      />
      <ellipse cx="60" cy="50" rx="20" ry="8" fill="#cdbdf2" />
      <circle cx="46" cy="72" r="6" fill="#3d3560" />
      <circle cx="74" cy="72" r="6" fill="#3d3560" />
      <circle cx="35" cy="83" r="5" fill="#ffc0cf" />
      <circle cx="85" cy="83" r="5" fill="#ffc0cf" />
      <path d="M50 84q10 12 20 0" stroke="#3d3560" strokeWidth="5" strokeLinecap="round" fill="none" />
      {art === 'shield' && <path d="M82 70q14 0 22-8 8 8 14 8 0 28-18 38-18-10-18-38z" fill="#5c9df5" stroke="#2f63b0" strokeWidth="4" strokeLinejoin="round" />}
      {(art === 'sword' || art === 'general') && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M98 88V34l6-10 6 10v54z" fill="#dfe7f2" stroke="#8391a8" strokeWidth="3" />
          <path d="M92 90h24M104 90v16" stroke="#b9772a" strokeWidth="7" />
        </g>
      )}
      {art === 'medal' && (
        <>
          <path d="M52 96l8 10 8-10" stroke="#e2495b" strokeWidth="6" fill="none" />
          <circle cx="60" cy="108" r="9" fill="#ffd23f" stroke="#c8901a" strokeWidth="3" />
        </>
      )}
      {art === 'doctor' && (
        <g>
          <path d="M36 34q24-16 48 0v10H36z" fill="#fff" stroke="#8fb2ea" strokeWidth="4" strokeLinejoin="round" />
          <path d="M60 27v13M53.5 33.5h13" stroke="#e2495b" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {art === 'magic' && (
        <g strokeLinejoin="round">
          <path d="M34 40L64 2 84 40z" fill="#7b5bd6" stroke="#4d3698" strokeWidth="4" />
          <path d="M104 100L96 56" stroke="#b9772a" strokeWidth="6" strokeLinecap="round" />
          <path d="M95 38l4 10 11 1-8 7 3 11-10-6-9 6 2-11-8-7 11-1z" fill="#ffd23f" stroke="#c8901a" strokeWidth="2" />
        </g>
      )}
      {(art === 'general' || gold) && <g transform="translate(10 -12)">{crown}</g>}
    </svg>
  )
}
