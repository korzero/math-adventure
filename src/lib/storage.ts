export interface Progress {
  stars: number
  stickers: string[]
  /** "동물-1" 같은 키 → 처음에 바로 맞힌 문제 수의 최고 기록 */
  best: Record<string, number>
}

const KEY = 'math-adventure-v1'
const EMPTY: Progress = { stars: 0, stickers: [], best: {} }

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Progress>) } : EMPTY
  } catch {
    return EMPTY
  }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    /* 저장 공간이 막혀 있어도 게임은 계속 */
  }
}

export const bestKey = (worldId: string, levelId: number) => `${worldId}-${levelId}`
