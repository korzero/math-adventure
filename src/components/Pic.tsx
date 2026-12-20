import { Bug } from '../hangul/CardArt'

/** 이모지에 없는 그림: 백혈구(:wbc), 힘이 빠진 백혈구(:wbc-down), 바이러스(:virus). 나머지는 이모지를 그대로 보여 줘요 */
export function Pic({ s }: { s: string }) {
  if (!s.startsWith(':')) return <>{s}</>
  if (s === ':virus')
    return (
      <span className="pic-bug" role="img" aria-label="바이러스">
        <Bug kind="virus" art="purple" />
      </span>
    )
  const down = s === ':wbc-down'
  return (
    <svg className="pic" viewBox="0 0 100 100" role="img" aria-label={down ? '쓰러진 백혈구' : '백혈구'}>
      <path
        d="M50 6 Q60 2 67 11 Q79 9 82 21 Q94 26 91 38 Q100 48 92 58 Q95 71 84 76 Q81 89 68 88 Q60 98 50 92 Q40 98 32 88 Q19 89 16 76 Q5 71 8 58 Q0 48 9 38 Q6 26 18 21 Q21 9 33 11 Q40 2 50 6Z"
        fill={down ? '#e3e6ee' : '#ffffff'}
        stroke={down ? '#a9b0c2' : '#8fb2ea'}
        strokeWidth="5"
      />
      <ellipse cx="50" cy="31" rx="20" ry="9" fill={down ? '#c9cede' : '#cdbdf2'} />
      {down ? (
        <g stroke="#5b5470" strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M29 47l11 11M40 47l-11 11M60 47l11 11M71 47l-11 11" />
          <path d="M41 74q9-8 18 0" />
        </g>
      ) : (
        <>
          <circle cx="35" cy="53" r="6" fill="#3d3560" />
          <circle cx="65" cy="53" r="6" fill="#3d3560" />
          <circle cx="25" cy="64" r="5" fill="#ffc0cf" />
          <circle cx="75" cy="64" r="5" fill="#ffc0cf" />
          <path d="M39 65q11 13 22 0" stroke="#3d3560" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  )
}
