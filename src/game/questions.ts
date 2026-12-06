import type { Level, Op, Scenario, World } from './data'

export interface Question {
  op: Op
  a: number
  b: number
  answer: number
  scenario: Scenario
  choices: number[]
}

const NATIVE = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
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

/** 정답 근처의 보기 3개(오름차순) */
function makeChoices(answer: number): number[] {
  const near = [-2, -1, 1, 2].map((d) => answer + d).filter((x) => x >= 1 && x <= 10)
  return [answer, ...shuffle(near).slice(0, 2)].sort((x, y) => x - y)
}

function makeOne(world: World, level: Level, prev?: Scenario): Question {
  const op = pick(level.ops)
  const total = rand(level.min, level.max)
  let a: number, b: number, answer: number
  if (op === 'add') {
    a = rand(1, total - 1)
    b = total - a
    answer = total
  } else {
    a = total
    b = rand(1, total - 1)
    answer = a - b
  }
  const candidates = world.scenarios.filter((s) => s.op === op)
  const fresh = candidates.filter((s) => s !== prev)
  const scenario = pick(fresh.length ? fresh : candidates)
  return { op, a, b, answer, scenario, choices: makeChoices(answer) }
}

export function makeRound(world: World, level: Level, count = 5): Question[] {
  const out: Question[] = []
  const seen = new Set<string>()
  let guard = 0
  while (out.length < count && guard++ < 200) {
    const q = makeOne(world, level, out[out.length - 1]?.scenario)
    const key = `${q.op}${q.a},${q.b}`
    if (seen.has(key) && guard < 150) continue
    seen.add(key)
    out.push(q)
  }
  return out
}

export function storyText(q: Question, forSpeech: boolean): string {
  const { unit } = q.scenario
  const n = forSpeech ? (x: number) => `${NATIVE[x]} ${unit}` : (x: number) => `${x}${unit}`
  return q.scenario.text(q.a, q.b, n)
}

/** 2는(이는), 3은(삼은) 처럼 한자어 숫자 읽기에 맞는 조사 */
function eunNeun(x: number): string {
  return [2, 4, 5, 9].includes(x) ? '는' : '은'
}

export function equationSpeech(q: Question): string {
  const opWord = q.op === 'add' ? '더하기' : '빼기'
  return `${q.a} ${opWord} ${q.b}${eunNeun(q.b)} ${q.answer}`
}
