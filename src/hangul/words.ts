import { dateKey } from '../lib/storage'
import { WORDS, type Word } from './hangul'

/** 오늘의 낱말: 오늘 이미 받았으면 그 낱말, 아니면 아직 모으지 않은 낱말 중 날짜로 하나 */
export function todayWord(words: string[], wordDate: string): { word: Word; got: boolean } {
  const today = dateKey()
  if (wordDate === today && words.length) {
    const w = WORDS.find((x) => x.word === words[words.length - 1])
    if (w) return { word: w, got: true }
  }
  const fresh = WORDS.filter((x) => !words.includes(x.word))
  const pool = fresh.length ? fresh : WORDS
  let h = 0
  for (const ch of today) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return { word: pool[h % pool.length], got: false }
}
