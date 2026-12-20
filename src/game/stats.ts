import { LEARNING_PATH, levelById, levelSay } from './data'
import { answerOf, factKey, factText, type Fact } from './questions'
import { dateKey, shiftDate, type Attempt } from '../lib/storage'

const SKILLS: { id: string; label: string; test: (a: Attempt) => boolean }[] = [
  { id: 'match', label: '같은 수 고르기', test: (x) => x.op === 'match' },
  { id: 'compare', label: '크기 비교', test: (x) => x.op === 'compare' || x.op === 'fewer' },
  { id: 'sequence', label: '수 순서', test: (x) => x.op === 'sequence' || x.op === 'countdown' },
  { id: 'add5', label: '더하기 (5까지)', test: (x) => x.op === 'add' && x.a + x.b <= 5 },
  { id: 'add10', label: '더하기 (10까지)', test: (x) => x.op === 'add' && x.a + x.b > 5 },
  { id: 'sub5', label: '빼기 (5까지)', test: (x) => x.op === 'sub' && x.a <= 5 },
  { id: 'sub10', label: '빼기 (10까지)', test: (x) => x.op === 'sub' && x.a > 5 },
  { id: 'part', label: '빈칸 채우기', test: (x) => x.op === 'part' },
  { id: 'ten', label: '10 만들기', test: (x) => x.op === 'ten' },
  { id: 'split', label: '가르기', test: (x) => x.op === 'split' },
  { id: 'carry', label: '10 넘기 (20까지)', test: (x) => x.op === 'carry' },
  { id: 'borrow', label: '10에서 빼기 (20까지)', test: (x) => x.op === 'borrow' },
  { id: 'three', label: '세 수 더하기', test: (x) => x.op === 'three' },
  { id: 'skip', label: '뛰어 세기', test: (x) => x.op === 'skip' },
  { id: 'add2', label: '두 자리 더하기', test: (x) => x.op === 'add2' },
  { id: 'sub2', label: '두 자리 빼기', test: (x) => x.op === 'sub2' },
  { id: 'add2c', label: '받아올림 더하기', test: (x) => x.op === 'add2c' },
]

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']

export interface SkillStat {
  label: string
  count: number
  rate: number // 처음에 바로 맞힌 비율 0~1
  avgSec: number
}

export interface HardFact {
  text: string
  wrong: number
  total: number
}

export function summarize(log: Attempt[]) {
  const today = dateKey()
  const todays = log.filter((x) => x.d === today)

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = shiftDate(today, i - 6)
    const items = log.filter((x) => x.d === d)
    const [y, m, dd] = d.split('-').map(Number)
    return {
      date: d,
      label: i === 6 ? '오늘' : WEEKDAY[new Date(y, m - 1, dd).getDay()],
      count: items.length,
      ok: items.filter((x) => x.ok).length,
    }
  })

  const skills: SkillStat[] = SKILLS.map((s) => {
    const items = log.filter(s.test)
    const count = items.length
    return {
      label: s.label,
      count,
      rate: count ? items.filter((x) => x.ok).length / count : 0,
      avgSec: count ? items.reduce((sum, x) => sum + x.ms, 0) / count / 1000 : 0,
    }
  })

  const byFact = new Map<string, HardFact>()
  for (const x of log) {
    const key = factKey(x)
    const h = byFact.get(key) ?? { text: factText(x), wrong: 0, total: 0 }
    h.total++
    if (!x.ok) h.wrong++
    byFact.set(key, h)
  }
  const hard = [...byFact.values()]
    .filter((h) => h.wrong > 0)
    .sort((p, q) => q.wrong - p.wrong || q.wrong / q.total - p.wrong / p.total)
    .slice(0, 6)

  const numbersOnly = log.filter((x) => x.np)

  return {
    todayCount: todays.length,
    todayRate: todays.length ? todays.filter((x) => x.ok).length / todays.length : 0,
    total: log.length,
    playedDays: new Set(log.map((x) => x.d)).size,
    numbersOnlyCount: numbersOnly.length,
    numbersOnlyRate: numbersOnly.length ? numbersOnly.filter((x) => x.ok).length / numbersOnly.length : 0,
    days,
    skills,
    hard,
  }
}

/** 이 단계에서 최근 2주 안에, 마지막으로 풀었을 때 틀렸던 문제들(최근 것부터) */
export function reviewFacts(log: Attempt[], levelId: number): Fact[] {
  const since = Date.now() - 14 * 24 * 3600 * 1000
  const latest = new Map<string, Attempt>()
  for (const x of log) if (x.l === levelId && x.t >= since) latest.set(factKey(x), x)
  return [...latest.values()]
    .filter((x) => !x.ok && answerOf(x) >= 1)
    .sort((p, q) => q.t - p.t)
    .map(({ op, a, b, c }) => ({ op, a, b, ...(c !== undefined ? { c } : {}) }))
}

export type ReviewFact = Fact & { l: number }

/** 모든 단계·놀이터에서 최근 2주 안에, 마지막으로 풀었을 때 틀린 문제들(최근 것부터) */
export function allReviewFacts(log: Attempt[]): ReviewFact[] {
  const since = Date.now() - 14 * 24 * 3600 * 1000
  const latest = new Map<string, Attempt>()
  for (const x of log) if (x.t >= since) latest.set(factKey(x), x)
  return [...latest.values()]
    .filter((x) => !x.ok && answerOf(x) >= 1)
    .sort((p, q) => q.t - p.t)
    .map(({ op, a, b, c, l }) => ({ op, a, b, l, ...(c !== undefined ? { c } : {}) }))
}

// ---------- 난이도 추천 ----------

const MASTERY_COUNT = 10
const MASTERY_RATE = 0.8

/** 최근 10문제 중 8문제 이상을 한 번에 맞히면 '완성' */
export function isMastered(log: Attempt[], levelId: number): boolean {
  const recent = log.filter((x) => x.l === levelId).slice(-MASTERY_COUNT)
  return recent.length >= MASTERY_COUNT && recent.filter((x) => x.ok).length / recent.length >= MASTERY_RATE
}

export function masteredLevels(log: Attempt[]): Set<number> {
  return new Set(LEARNING_PATH.filter((id) => isMastered(log, id)))
}

/** 아직 완성하지 않은 첫 단계 */
export function recommendedLevel(log: Attempt[]): number | null {
  const done = masteredLevels(log)
  return LEARNING_PATH.find((id) => !done.has(id)) ?? null
}

/** speech: 소리 내어 읽을 이름 */
export function levelName(id: number, speech = false): string {
  const l = levelById(id)
  if (!l) return ''
  return speech ? levelSay(l.label, l.sub) : `${l.label} ${l.sub}`
}
