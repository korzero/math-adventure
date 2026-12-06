import { answerOf, factKey, factText, type Fact } from './questions'
import { dateKey, shiftDate, type Attempt } from '../lib/storage'

export const SKILLS: { id: string; label: string; test: (a: Attempt) => boolean }[] = [
  { id: 'add5', label: '더하기 (5까지)', test: (x) => x.op === 'add' && x.a + x.b <= 5 },
  { id: 'add10', label: '더하기 (10까지)', test: (x) => x.op === 'add' && x.a + x.b > 5 },
  { id: 'sub5', label: '빼기 (5까지)', test: (x) => x.op === 'sub' && x.a <= 5 },
  { id: 'sub10', label: '빼기 (10까지)', test: (x) => x.op === 'sub' && x.a > 5 },
  { id: 'ten', label: '10 만들기', test: (x) => x.op === 'ten' },
  { id: 'split', label: '가르기', test: (x) => x.op === 'split' },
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

  return {
    todayCount: todays.length,
    todayRate: todays.length ? todays.filter((x) => x.ok).length / todays.length : 0,
    total: log.length,
    playedDays: new Set(log.map((x) => x.d)).size,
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
    .map(({ op, a, b }) => ({ op, a, b }))
}
