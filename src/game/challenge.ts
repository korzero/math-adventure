// 오늘의 도전: 날마다 생각 놀이·한글 놀이에서 고른 다섯 문제
import type { ChoiceQuestion } from './choice'
import { CUSTOM_HANGUL, HANGUL_KINDS, makeHangulRound } from '../hangul/questions'
import { CUSTOM_THINK, makeThinkRound, THINK_KINDS } from '../think/questions'

/** 날짜로 정해지는 난수 (같은 날에는 같은 놀이) */
function seeded(key: string) {
  let h = 2166136261
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

const THINK_POOL = THINK_KINDS.filter((k) => !(CUSTOM_THINK as string[]).includes(k.kind))
const HANGUL_POOL = HANGUL_KINDS.filter((k) => !CUSTOM_HANGUL.includes(k.kind))

/** 오늘 나올 놀이 다섯: 생각 놀이 셋, 한글 놀이 둘 (차례는 섞어서) */
export function challengeKinds(date: string, size: number) {
  const rnd = seeded(date)
  const take = <T,>(list: T[], n: number) => {
    const pool = [...list]
    const out: T[] = []
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0])
    return out
  }
  const think = take(THINK_POOL, Math.ceil(size * 0.6)).map((k) => ({ area: 'think' as const, kind: k.kind, emoji: k.emoji, title: k.title }))
  const hangul = take(HANGUL_POOL, size - think.length).map((k) => ({ area: 'hangul' as const, kind: k.kind, emoji: k.emoji, title: k.title }))
  return take([...think, ...hangul], size)
}

export function challengeRound(date: string, size: number): ChoiceQuestion[] {
  return challengeKinds(date, size).map((k) =>
    k.area === 'think' ? makeThinkRound(k.kind, 1)[0] : makeHangulRound(k.kind, 1)[0],
  )
}
