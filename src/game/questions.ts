import type { Level, Op, Scenario, World } from './data'

export interface Fact {
  op: Op
  a: number
  b: number
}

export interface Question extends Fact {
  answer: number
  scenario: Scenario
  choices: number[]
  review?: boolean
}

export const NATIVE = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
export const COUNT_WORDS = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열']

export const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function answerOf({ op, a, b }: Fact): number {
  if (op === 'add') return a + b
  if (op === 'ten') return 10 - a
  return a - b // sub, split
}

const fixTen = (f: Fact): Fact => (f.op === 'ten' ? { op: 'ten', a: f.a, b: 10 } : f)

export const factKey = (f: Fact) => `${f.op}:${f.a},${f.b}`

/** 정답 근처의 보기 3개(오름차순) */
function makeChoices(answer: number): number[] {
  const near = [-2, -1, 1, 2].map((d) => answer + d).filter((x) => x >= 1 && x <= 10)
  return [answer, ...shuffle(near).slice(0, 2)].sort((x, y) => x - y)
}

function randomFact(level: Level): Fact {
  const op = pick(level.ops)
  if (op === 'ten') return { op, a: rand(1, 9), b: 10 }
  const total = rand(level.min, level.max)
  if (op === 'add') {
    const a = rand(1, total - 1)
    return { op, a, b: total - a }
  }
  // sub, split: a = 전체, b = 빠지는(보이는) 부분
  return { op, a: total, b: rand(1, total - 1) }
}

export function fromFact(world: World, fact: Fact, prev?: Scenario): Question {
  const f = fixTen(fact)
  const candidates = world.scenarios.filter((s) => s.op === f.op)
  const fresh = candidates.filter((s) => s !== prev)
  const scenario = pick(fresh.length ? fresh : candidates)
  const answer = answerOf(f)
  return { ...f, answer, scenario, choices: makeChoices(answer) }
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

export function storyText(q: Question, forSpeech: boolean): string {
  const { unit } = q.scenario
  const n = forSpeech ? (x: number) => `${NATIVE[x]} ${unit}` : (x: number) => `${x}${unit}`
  return q.scenario.text(q.a, q.b, n)
}

/** 한자어 숫자 읽기(이, 사, 오, 구 …)에 맞는 조사 */
const vowelEnd = (x: number) => [2, 4, 5, 9].includes(x)
const eunNeun = (x: number) => (vowelEnd(x) ? '는' : '은')
const waGwa = (x: number) => (vowelEnd(x) ? '와' : '과')

export function equationSpeech(q: Question): string {
  const { a, b, answer: c } = q
  switch (q.op) {
    case 'add':
      return `${a} 더하기 ${b}${eunNeun(b)} ${c}`
    case 'sub':
      return `${a} 빼기 ${b}${eunNeun(b)} ${c}`
    case 'ten':
      return `${a} 더하기 ${c}${eunNeun(c)} 10`
    case 'split':
      return `${a}${eunNeun(a)} ${b}${waGwa(b)} ${c}`
  }
}

export type EqPart = number | '+' | '−' | '=' | '?'

export function equationParts(f: Fact): EqPart[] {
  switch (f.op) {
    case 'add':
      return [f.a, '+', f.b, '=', '?']
    case 'sub':
      return [f.a, '−', f.b, '=', '?']
    case 'ten':
      return [f.a, '+', '?', '=', 10]
    case 'split':
      return [f.a, '=', f.b, '+', '?']
  }
}

/** 보호자 화면용 "8 − 5 = 3" */
export function factText(f: Fact): string {
  const ans = String(answerOf(f))
  return equationParts(fixTen(f))
    .map((p) => (p === '?' ? ans : String(p)))
    .join(' ')
}
