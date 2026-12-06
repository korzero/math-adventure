import type { Level, Op, Scenario, World } from './data'
import { countWord, eunNeun, iGa, nativeNum, waGwa } from './korean'

export interface Fact {
  op: Op
  a: number
  b: number
  /** 세 수 더하기의 세 번째 수, 뛰어 세기의 간격 */
  c?: number
}

export interface Question extends Fact {
  answer: number
  scenario: Scenario
  choices: number[]
  review?: boolean
}

export { countWord, nativeNum }

export const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/*
 * 문제 종류별 a, b의 뜻
 *   add, carry: a + b          sub: a − b
 *   ten: a + ? = 10 (b=10)     split: a = b + ?
 *   compare: a와 b 중 큰 수     sequence: a부터 5개, b번째(0~4)가 빈칸
 *   match: 숫자 a만큼 있는 그림 고르기 (b는 쓰지 않음)
 *   fewer: a와 b 중 작은 수   countdown: a+4부터 거꾸로 5개, b번째가 빈칸
 *   part: a + ? = b (b는 10까지)
 *   borrow: a − b, a는 11~18이고 답은 10보다 작음 (13 − 5)
 *   three: a + b + c          add2, sub2: 두 자리 수 a ± b (받아올림·받아내림 없이)
 *   add2c: 두 자리 수 a + b (낱개끼리 더하면 10이 넘어요)
 *   skip: a부터 c씩 5개, b번째가 빈칸
 */
export function answerOf({ op, a, b, c }: Fact): number {
  switch (op) {
    case 'add':
    case 'carry':
    case 'add2':
    case 'add2c':
      return a + b
    case 'three':
      return a + b + (c ?? 0)
    case 'skip':
      return a + b * (c ?? 1)
    case 'ten':
      return 10 - a
    case 'sub':
    case 'borrow':
    case 'split':
    case 'sub2':
      return a - b
    case 'compare':
      return Math.max(a, b)
    case 'fewer':
      return Math.min(a, b)
    case 'sequence':
      return a + b
    case 'countdown':
      return a + 4 - b
    case 'part':
      return b - a
    case 'match':
      return a
  }
}

const fixTen = (f: Fact): Fact => (f.op === 'ten' ? { op: 'ten', a: f.a, b: 10 } : f)

export const factKey = (f: Fact) => `${f.op}:${f.a},${f.b}${f.c !== undefined ? `,${f.c}` : ''}`

/** 정답 근처의 보기 3개. 크기 비교는 왼쪽·오른쪽 두 수 그대로. */
export function makeChoices(answer: number, lo = 1, hi = 10): number[] {
  const near = [-2, -1, 1, 2].map((d) => answer + d).filter((x) => x >= lo && x <= hi)
  return [answer, ...shuffle(near).slice(0, 2)].sort((x, y) => x - y)
}

/** 정답과 흔한 실수 중 2개: 겹치지 않고 1~99 안에서 */
function pickNear(answer: number, cands: number[]): number[] {
  const ok = [...new Set(cands)].filter((x) => x >= 1 && x <= 99 && x !== answer)
  return [answer, ...shuffle(ok).slice(0, 2)].sort((x, y) => x - y)
}

function choicesFor(f: Fact, answer: number): number[] {
  if (f.op === 'compare' || f.op === 'fewer') return [f.a, f.b]
  if (f.op === 'carry') return makeChoices(answer, 1, 20)
  if (f.op === 'three') return makeChoices(answer, 1, 20)
  // 두 자리 수: 십의 자리 하나 차이, 일의 자리 하나 차이
  if (f.op === 'add2' || f.op === 'sub2') return pickNear(answer, [answer + 10, answer - 10, answer + 1, answer - 1])
  // 받아올림: 올린 10을 빠뜨린 것(27 + 5 → 22)이 가장 흔한 실수
  if (f.op === 'add2c') {
    const other = shuffle([answer + 10, answer + 1, answer - 1].filter((x) => x <= 99))[0]
    return [answer, answer - 10, other].sort((x, y) => x - y)
  }
  // 뛰어 세기: 하나씩 센 것, 한 칸 더·덜 뛴 것
  if (f.op === 'skip') {
    const step = f.c ?? 1
    return pickNear(answer, [answer + 1, answer - 1, answer + step, answer - step])
  }
  return makeChoices(answer)
}

function randomFact(level: Level): Fact {
  const op = pick(level.ops)
  switch (op) {
    case 'ten':
      return { op, a: rand(1, 9), b: 10 }
    case 'compare':
    case 'fewer': {
      const a = rand(level.min, level.max)
      let b = rand(level.min, level.max)
      while (b === a) b = rand(level.min, level.max)
      return { op, a, b }
    }
    case 'sequence':
    case 'countdown':
      return { op, a: rand(level.min, level.max), b: rand(0, 4) }
    case 'part': {
      const total = rand(level.min, level.max)
      return { op, a: rand(1, total - 1), b: total }
    }
    case 'match':
      return { op, a: rand(level.min, level.max), b: 0 }
    case 'carry': {
      // 8 + 5 처럼 10을 넘는 덧셈 (a는 6~9, 합은 11~18)
      const a = rand(6, 9)
      const b = rand(11 - a, 9)
      return { op, a, b }
    }
    case 'borrow': {
      // 13 − 5 처럼 10을 깨서 빼야 하는 뺄셈: 낱개(a−10)보다 많이 빼고, 답은 1~9
      const a = rand(level.min, level.max)
      const b = rand(a - 9, 9)
      return { op, a, b }
    }
    case 'three': {
      // 대부분은 합이 10까지, 가끔은 두 수로 10을 먼저 만드는 문제(7 + 3 + 4)
      if (Math.random() < 0.3) {
        const x = rand(6, 9)
        const z = rand(1, 5)
        return Math.random() < 0.5 ? { op, a: x, b: 10 - x, c: z } : { op, a: x, b: z, c: 10 - x }
      }
      const a = rand(1, 5)
      const b = rand(1, Math.min(5, 8 - a))
      const c = rand(1, Math.min(5, 9 - a - b))
      return { op, a, b, c }
    }
    case 'add2': {
      const r = Math.random()
      if (r < 0.4) {
        // 23 + 4: 낱개끼리 더해도 10을 넘지 않게
        const a = rand(11, 89)
        if (a % 10 === 9) return { op, a: a - 1, b: 1 }
        return { op, a, b: rand(1, 9 - (a % 10)) }
      }
      if (r < 0.65) {
        // 30 + 20: 몇십끼리
        const t = rand(1, 8)
        return { op, a: t * 10, b: rand(1, 9 - t) * 10 }
      }
      // 34 + 25: 십의 자리끼리, 일의 자리끼리
      const ta = rand(1, 7)
      const tb = rand(1, 8 - ta)
      const oa = rand(0, 8)
      const ob = rand(1, 9 - oa)
      return { op, a: ta * 10 + oa, b: tb * 10 + ob }
    }
    case 'sub2': {
      const r = Math.random()
      if (r < 0.4) {
        // 28 − 5: 낱개에서만 빼요
        const t = rand(1, 9)
        const o = rand(1, 9)
        return { op, a: t * 10 + o, b: rand(1, o) }
      }
      if (r < 0.65) {
        // 50 − 20
        const t = rand(2, 9)
        return { op, a: t * 10, b: rand(1, t - 1) * 10 }
      }
      // 47 − 23
      const ta = rand(2, 9)
      const oa = rand(1, 9)
      const tb = rand(1, ta - 1)
      const ob = rand(0, oa)
      return { op, a: ta * 10 + oa, b: tb * 10 + ob }
    }
    case 'add2c': {
      // 낱개끼리 더하면 10이 넘어요 (합은 99까지)
      if (Math.random() < 0.5) {
        // 27 + 5
        const t = rand(1, 8)
        const o = rand(2, 9)
        return { op, a: t * 10 + o, b: rand(10 - o, 9) }
      }
      // 38 + 24
      const ta = rand(1, 6)
      const tb = rand(1, 8 - ta)
      const oa = rand(2, 9)
      const ob = rand(10 - oa, 9)
      return { op, a: ta * 10 + oa, b: tb * 10 + ob }
    }
    case 'skip': {
      const c = pick([2, 2, 5, 10])
      const a = c === 2 ? rand(1, 5) * 2 : c === 5 ? rand(1, 5) * 5 : rand(1, 5) * 10
      return { op, a, b: rand(1, 4), c }
    }
    case 'add': {
      const total = rand(level.min, level.max)
      const a = rand(1, total - 1)
      return { op, a, b: total - a }
    }
    case 'sub':
    case 'split': {
      const total = rand(level.min, level.max)
      return { op, a: total, b: rand(1, total - 1) }
    }
  }
}

export function fromFact(world: World, fact: Fact, prev?: Scenario): Question {
  const f = fixTen(fact)
  // 10 넘기는 더하기 이야기, 빈칸 채우기는 '몇 개 더 있어야 할까?' 이야기를 씁니다
  const storyOp: Op =
    f.op === 'carry' || f.op === 'add2' || f.op === 'add2c' ? 'add' : f.op === 'borrow' || f.op === 'sub2' ? 'sub' : f.op === 'part' ? 'ten' : f.op
  const candidates = world.scenarios.filter((s) => s.op === storyOp)
  const fresh = candidates.filter((s) => s !== prev)
  const scenario = pick(fresh.length ? fresh : candidates)
  const answer = answerOf(f)
  return { ...f, answer, scenario, choices: choicesFor(f, answer) }
}

/** review: 최근에 틀린 문제. 한 판에 최대 2개를 섞어 다시 냅니다. */
export function makeRound(world: World, level: Level, review: Fact[] = [], count = 5): Question[] {
  const facts: (Fact & { review?: boolean })[] = []
  const seen = new Set<string>()
  for (const f of review.slice(0, 2)) {
    if (!level.ops.includes(f.op) || seen.has(factKey(f))) continue
    seen.add(factKey(f))
    facts.push({ ...f, review: true })
  }
  let guard = 0
  while (facts.length < count && guard++ < 300) {
    const f = randomFact(level)
    if (seen.has(factKey(f)) && guard < 200) continue
    seen.add(factKey(f))
    facts.push(f)
  }
  const out: Question[] = []
  for (const f of shuffle(facts)) {
    const q = fromFact(world, f, out[out.length - 1]?.scenario)
    out.push(f.review ? { ...q, review: true } : q)
  }
  return out
}

/** 덧셈·뺄셈 미니게임용 문제(10까지) */
export function randomArithmetic(): Fact {
  if (Math.random() < 0.5) {
    const total = rand(2, 10)
    const a = rand(1, total - 1)
    return { op: 'add', a, b: total - a }
  }
  const a = rand(2, 10)
  return { op: 'sub', a, b: rand(1, a - 1) }
}

export function storyText(q: Question, forSpeech: boolean): string {
  const { unit } = q.scenario
  const n = forSpeech ? (x: number) => `${nativeNum(x)} ${unit}` : (x: number) => `${x}${unit}`
  return q.scenario.text(q.a, q.b, n, q.c ?? 0)
}

/** 숫자만 모드에서 읽어 주는 질문 */
export function equationQuestion(f: Fact): string {
  const { a, b } = f
  switch (f.op) {
    case 'add':
    case 'carry':
    case 'add2':
    case 'add2c':
      return `${a} 더하기 ${b}${eunNeun(b)}?`
    case 'three':
      return `${a} 더하기 ${b} 더하기 ${f.c}${eunNeun(f.c ?? 0)}?`
    case 'sub':
    case 'borrow':
    case 'sub2':
      return `${a} 빼기 ${b}${eunNeun(b)}?`
    case 'ten':
      return `${a} 더하기 몇이 10일까?`
    case 'part':
      return `${a} 더하기 몇이 ${b}일까?`
    case 'split':
      return `${a}${eunNeun(a)} ${b}${waGwa(b)} 몇으로 가를 수 있을까?`
    default:
      return ''
  }
}

export function sequenceNumbers(f: Fact): number[] {
  if (f.op === 'countdown') return Array.from({ length: 5 }, (_, i) => f.a + 4 - i)
  if (f.op === 'skip') return Array.from({ length: 5 }, (_, i) => f.a + i * (f.c ?? 1))
  return Array.from({ length: 5 }, (_, i) => f.a + i)
}

export function equationSpeech(q: Fact): string {
  const { a, b } = q
  const c = answerOf(q)
  switch (q.op) {
    case 'add':
    case 'carry':
    case 'add2':
    case 'add2c':
      return `${a} 더하기 ${b}${eunNeun(b)} ${c}`
    case 'three':
      return `${a} 더하기 ${b} 더하기 ${q.c}${eunNeun(q.c ?? 0)} ${c}`
    case 'sub':
    case 'borrow':
    case 'sub2':
      return `${a} 빼기 ${b}${eunNeun(b)} ${c}`
    case 'ten':
      return `${a} 더하기 ${c}${eunNeun(c)} 10`
    case 'part':
      return `${a} 더하기 ${c}${eunNeun(c)} ${b}`
    case 'split':
      return `${a}${eunNeun(a)} ${b}${waGwa(b)} ${c}`
    case 'compare': {
      const small = Math.min(a, b)
      return `${c}${iGa(c)} ${small}보다 커요`
    }
    case 'fewer': {
      const big = Math.max(a, b)
      return `${c}${iGa(c)} ${big}보다 작아요`
    }
    case 'sequence':
    case 'countdown':
    case 'skip':
      return sequenceNumbers(q).join(', ')
    case 'match':
      return `${countWord(a)}, 숫자 ${a}`
  }
}

export type EqPart = number | '+' | '−' | '=' | '?'

/** 화면에 보여 줄 식. 식이 없는 문제는 null */
export function equationParts(f: Fact): EqPart[] | null {
  switch (f.op) {
    case 'add':
    case 'carry':
    case 'add2':
    case 'add2c':
      return [f.a, '+', f.b, '=', '?']
    case 'three':
      return [f.a, '+', f.b, '+', f.c ?? 0, '=', '?']
    case 'sub':
    case 'borrow':
    case 'sub2':
      return [f.a, '−', f.b, '=', '?']
    case 'ten':
      return [f.a, '+', '?', '=', 10]
    case 'part':
      return [f.a, '+', '?', '=', f.b]
    case 'split':
      return [f.a, '=', f.b, '+', '?']
    case 'compare':
    case 'fewer':
      return [f.a, '?', f.b]
    default:
      return null
  }
}

/** 식의 ? 자리에 정답 대신 보여 줄 것 (크기 비교는 부등호) */
export const solvedMark = (f: Fact): string =>
  f.op === 'compare' || f.op === 'fewer' ? (f.a > f.b ? '>' : '<') : String(answerOf(f))

/** 보호자 화면용 "8 − 5 = 3" */
export function factText(f: Fact): string {
  if (f.op === 'sequence' || f.op === 'countdown' || f.op === 'skip') {
    const c = answerOf(f)
    return sequenceNumbers(f)
      .map((n) => (n === c ? `[${n}]` : String(n)))
      .join(' ')
  }
  if (f.op === 'match') return `숫자 ${f.a} 그림`
  const mark = solvedMark(f)
  return (equationParts(fixTen(f)) ?? [])
    .map((p) => (p === '?' ? mark : String(p)))
    .join(' ')
}
