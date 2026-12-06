import type { Op, WorldId } from '../game/data'

/** 문제 하나를 푼 기록 */
export interface Attempt {
  t: number // 끝낸 시각(ms)
  d: string // 기기 시간 기준 날짜 YYYY-MM-DD
  w: WorldId
  l: number // 단계
  op: Op
  a: number
  b: number
  ok: boolean // 처음에 바로 맞혔는지
  tries: number
  ms: number // 걸린 시간
}

export interface Settings {
  dailyGoal: number // 하루 목표 판 수
  slowSpeech: boolean
}

export interface Progress {
  stars: number
  stickers: string[]
  /** "animal-1" 같은 키 → 처음에 바로 맞힌 문제 수의 최고 기록 */
  best: Record<string, number>
  log: Attempt[]
  daily: { date: string; rounds: number }
  goalDays: string[]
  settings: Settings
}

const KEY = 'math-adventure-v1'
const MAX_LOG = 3000
const MAX_GOAL_DAYS = 400

export const DEFAULT_SETTINGS: Settings = { dailyGoal: 3, slowSpeech: false }

export const emptyProgress = (settings: Settings = DEFAULT_SETTINGS): Progress => ({
  stars: 0,
  stickers: [],
  best: {},
  log: [],
  daily: { date: '', rounds: 0 },
  goalDays: [],
  settings,
})

export function loadProgress(): Progress {
  const base = emptyProgress()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return base
    const p = JSON.parse(raw) as Partial<Progress>
    return {
      ...base,
      ...p,
      daily: { ...base.daily, ...p.daily },
      settings: { ...base.settings, ...p.settings },
    }
  } catch {
    return base
  }
}

export function saveProgress(p: Progress) {
  try {
    const trimmed: Progress = { ...p, log: p.log.slice(-MAX_LOG), goalDays: p.goalDays.slice(-MAX_GOAL_DAYS) }
    localStorage.setItem(KEY, JSON.stringify(trimmed))
  } catch {
    /* 저장 공간이 막혀 있어도 게임은 계속 */
  }
}

export const bestKey = (worldId: string, levelId: number) => `${worldId}-${levelId}`

/** 기기 시간 기준 YYYY-MM-DD */
export function dateKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function shiftDate(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dateKey(new Date(y, m - 1, d + days))
}

export const roundsToday = (p: Progress) => (p.daily.date === dateKey() ? p.daily.rounds : 0)

/** 목표를 이어서 달성한 날 수(오늘을 아직 못 채웠으면 어제까지) */
export function goalStreak(p: Progress): number {
  const set = new Set(p.goalDays)
  let d = dateKey()
  if (!set.has(d)) d = shiftDate(d, -1)
  let n = 0
  while (set.has(d)) {
    n++
    d = shiftDate(d, -1)
  }
  return n
}
