// 생각 놀이: 시계 보기, 돈 세기, 규칙 찾기
import type { Choice, ChoiceQuestion } from '../game/choice'
import { eulReul } from '../game/korean'
import { nativeNum, pick, rand, shuffle } from '../game/questions'

export type ThinkKind = 'clock' | 'money' | 'pattern'

export const THINK_KINDS: { kind: ThinkKind; emoji: string; title: string; desc: string; say: string }[] = [
  { kind: 'clock', emoji: '⏰', title: '시계 보기', desc: '몇 시일까?', say: '시계 보기! 시계가 몇 시를 가리키는지 맞혀요.' },
  { kind: 'money', emoji: '🪙', title: '돈 세기', desc: '동전으로 사요', say: '돈 세기! 동전을 세어서 얼마인지 맞혀요.' },
  { kind: 'pattern', emoji: '🧩', title: '규칙 찾기', desc: '다음에 올 것은?', say: '규칙 찾기! 다음에 무엇이 올지 찾아요.' },
]

const opt = (id: string, name: string, text = id): Choice => ({ id, text, name })

// ---------- 시계 ----------

const clockLabel = (h: number, m: number) => `${h}시${m ? ' 반' : ''}`
const clockSay = (h: number, m: number) => `${nativeNum(h)} 시${m ? ' 반' : ''}`
const nextHour = (h: number, d: number) => ((h - 1 + d + 12) % 12) + 1

function makeClock(h: number, m: number): ChoiceQuestion {
  const ans = clockLabel(h, m)
  const pool: [number, number][] =
    m === 30
      ? // 반일 때는 짧은 바늘이 두 숫자 사이에 있어 헷갈려요: 다음 시 반, 같은 시 정각
        [[nextHour(h, 1), 30], [h, 0], [nextHour(h, -1), 30]]
      : [[nextHour(h, 1), 0], [nextHour(h, -1), 0], [nextHour(h, rand(3, 9)), 0]]
  const dis = shuffle(pool).slice(0, 2)
  return {
    kind: 'clock',
    show: { clock: { h, m } },
    prompt: '시계가 몇 시를 가리킬까요?',
    say: '시계를 잘 봐요. 몇 시일까?',
    choices: shuffle([[h, m] as [number, number], ...dis]).map(([a, b]) => opt(clockLabel(a, b), clockSay(a, b))),
    answer: ans,
    reveal: {
      text: ans,
      say:
        m === 0
          ? `${clockSay(h, m)}! 짧은 바늘이 ${h}, 긴 바늘이 12를 가리켜요.`
          : `${clockSay(h, m)}! 긴 바늘이 6을 가리키면 반이에요.`,
    },
  }
}

function clockRound(count: number): ChoiceQuestion[] {
  // 처음 판들은 정각을 더 많이, 반은 가끔
  const hours = shuffle(Array.from({ length: 12 }, (_, i) => i + 1))
  return Array.from({ length: count }, (_, i) => makeClock(hours[i % 12], Math.random() < 0.35 ? 30 : 0))
}

// ---------- 돈 ----------

const SNACKS = [
  { emoji: '🍬', name: '사탕' }, { emoji: '🍪', name: '과자' }, { emoji: '🍌', name: '바나나' },
  { emoji: '🍎', name: '사과' }, { emoji: '🍦', name: '아이스크림' }, { emoji: '🍩', name: '도넛' },
  { emoji: '🥛', name: '우유' }, { emoji: '🍮', name: '푸딩' }, { emoji: '🧃', name: '주스' },
]

function coinSet(): number[] {
  const r = Math.random()
  if (r < 0.5) return Array(rand(1, 9)).fill(10) // 10원짜리만: 십, 이십, 삼십…
  if (r < 0.8) return [50, ...Array(rand(1, 4)).fill(10)]
  return Math.random() < 0.5 ? [100, ...Array(rand(1, 4)).fill(10)] : [100, 50, ...Array(rand(0, 3)).fill(10)]
}

function makeMoney(coins: number[]): ChoiceQuestion {
  const total = coins.reduce((a, b) => a + b, 0)
  const snack = pick(SNACKS)
  // 흔한 실수: 50원·100원도 10원처럼 동전 개수만 세기
  const countErr = coins.length * 10
  const near = shuffle([total + 10, total - 10, total + 20, total - 20])
  const dis = [...new Set([...(countErr !== total ? [countErr] : []), ...near])].filter((x) => x > 0 && x !== total).slice(0, 2)
  let run = 0
  const counting = coins.map((c) => (run += c)).join(', ')
  return {
    kind: 'money',
    show: { emoji: snack.emoji, coins },
    prompt: `${snack.name} 값이에요. 동전을 모두 세면 얼마일까요?`,
    say: `${snack.name}${eulReul(snack.name)} 사려고 해요. 동전을 모두 세면 얼마일까?`,
    choices: shuffle([total, ...dis]).map((v) => opt(`${v}원`, `${v}원`)),
    answer: `${total}원`,
    reveal: { text: `${total}원`, say: `${counting}! ${total}원이에요.` },
  }
}

const moneyRound = (count: number) => {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 200; g++) {
    const c = coinSet().sort((a, b) => b - a)
    const key = c.join(',')
    if (seen.has(key) && g < 150) continue
    seen.add(key)
    out.push(makeMoney(c))
  }
  return out
}

// ---------- 규칙 ----------

const SETS: { emoji: string; name: string }[][] = [
  [{ emoji: '🍎', name: '사과' }, { emoji: '🍌', name: '바나나' }, { emoji: '🍇', name: '포도' }, { emoji: '🍓', name: '딸기' }],
  [{ emoji: '🐶', name: '강아지' }, { emoji: '🐱', name: '고양이' }, { emoji: '🐰', name: '토끼' }, { emoji: '🐻', name: '곰' }],
  [{ emoji: '🔴', name: '빨간 동그라미' }, { emoji: '🔵', name: '파란 동그라미' }, { emoji: '🟡', name: '노란 동그라미' }, { emoji: '🟢', name: '초록 동그라미' }],
  [{ emoji: '⭐', name: '별' }, { emoji: '🌙', name: '달' }, { emoji: '☀️', name: '해' }, { emoji: '☁️', name: '구름' }],
  [{ emoji: '🚗', name: '자동차' }, { emoji: '🚌', name: '버스' }, { emoji: '🚂', name: '기차' }, { emoji: '✈️', name: '비행기' }],
]
/** 반복되는 묶음: 0, 1, 2는 서로 다른 것 */
const UNITS = [[0, 1], [0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]]

function makePattern(): ChoiceQuestion {
  const set = shuffle(pick(SETS))
  const unit = pick(UNITS).map((i) => set[i])
  const len = rand(5, 6) // 빈칸까지 합친 길이
  const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length])
  const ans = seq[len - 1]
  const used = [...new Set(unit)]
  const choices = [...used, ...set.filter((x) => !used.includes(x))].slice(0, 3)
  return {
    kind: 'pattern',
    show: { pattern: [...seq.slice(0, -1).map((x) => x.emoji), '?'] },
    prompt: '규칙을 찾아요. 물음표에 무엇이 올까요?',
    say: `${seq.slice(0, -1).map((x) => x.name).join(', ')}, 다음에는 무엇이 올까?`,
    choices: shuffle(choices).map((x) => ({ id: x.emoji, emoji: x.emoji, name: x.name })),
    answer: ans.emoji,
    reveal: { say: `${seq.map((x) => x.name).join(', ')}!` },
  }
}

export function makeThinkRound(kind: ThinkKind, count: number): ChoiceQuestion[] {
  if (kind === 'clock') return clockRound(count)
  if (kind === 'money') return moneyRound(count)
  return Array.from({ length: count }, makePattern)
}
