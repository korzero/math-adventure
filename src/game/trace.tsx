// 따라 쓰기에 쓸 글자 고르기 (숫자 쓰기, 한글 따라 쓰기)
import type { ReactNode } from 'react'
import { countWord, shuffle } from './questions'

const DIGIT_ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const PER_ROUND = 5

/** 따라 쓸 글자 하나 */
export interface TraceItem {
  glyph: string
  say: string // 처음에 읽어 줄 말
  doneSay: string // 잘 썼을 때 읽어 줄 말
  side?: ReactNode // 옆에 보여 줄 그림
}

/** 순서대로, 아직 덜 쓴 것(2번 미만)부터 5개 */
export function pickGlyphs(order: string[], traced: Record<string, number>): string[] {
  const fresh = order.filter((g) => (traced[g] ?? 0) < 2).slice(0, PER_ROUND)
  const rest = shuffle(order.filter((g) => !fresh.includes(g)))
  return [...fresh, ...rest].slice(0, PER_ROUND)
}

/** 숫자 쓰기 한 판 */
export function digitItems(traced: Record<string, number>): TraceItem[] {
  return pickGlyphs(DIGIT_ORDER, traced).map((g) => {
    const d = Number(g)
    return {
      glyph: g,
      say: d === 0 ? '숫자 0, 영! 따라 써 볼까?' : `숫자 ${d}, ${countWord(d)}! 따라 써 볼까?`,
      doneSay: `잘 썼어요! 숫자 ${d}!`,
      side: (
        <div className="trace-count" aria-label={`${d}개`}>
          {d === 0 ? <span className="trace-zero">텅 비었어요</span> : Array.from({ length: d }, (_, i) => <span key={i}>🍎</span>)}
        </div>
      ),
    }
  })
}

