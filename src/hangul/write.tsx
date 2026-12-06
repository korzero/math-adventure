import { pickGlyphs, type TraceItem } from '../game/trace'
import { CONSONANT_NAME, EASY_CONSONANTS, EASY_VOWELS, WORDS, compose, decompose, euro, initialOf, vowelSound } from './hangul'
import { eunNeunW } from './questions'

/** 쓰는 순서: 자음 → 모음 → 받침 없는 글자 */
const ORDER = [...EASY_CONSONANTS, ...EASY_VOWELS, ...EASY_CONSONANTS.map((c) => compose(c, 'ㅏ'))]

/** 이 글자를 보여 줄 낱말 예시 */
function example(g: string) {
  const isCons = g in CONSONANT_NAME
  const d = decompose(g)
  const list = WORDS.filter((w) =>
    isCons ? initialOf(w.word) === g : d ? w.word[0] === g : decompose(w.word[0])?.jung === g,
  )
  // 모음은 'ㅇ'으로 시작하는 낱말(오리, 여우)을 먼저
  const best = isCons || d ? list : [...list.filter((w) => initialOf(w.word) === 'ㅇ'), ...list]
  return best[0]
}

function item(g: string): TraceItem {
  const ex = example(g)
  const isCons = g in CONSONANT_NAME
  const isVowel = !isCons && !decompose(g)
  const name = isCons ? CONSONANT_NAME[g] : isVowel ? vowelSound(g) : g
  const kindWord = isCons ? '자음' : isVowel ? '모음' : '글자'
  const hint = ex
    ? isCons
      ? ` ${ex.word}${eunNeunW(ex.word)} ${name}${euro(name)} 시작해요.`
      : isVowel
        ? ''
        : ` ${ex.word}의 ${g}!`
    : ''
  return {
    glyph: g,
    say: `${kindWord} ${name}!${hint} 따라 써 볼까?`,
    doneSay: `잘 썼어요! ${name}!`,
    side: ex ? (
      <div className="trace-example">
        <span className="te-emoji">{ex.emoji}</span>
        <span className="te-word">{ex.word}</span>
      </div>
    ) : undefined,
  }
}

/** 한글 따라 쓰기 한 판 */
export const hangulTraceItems = (traced: Record<string, number>) => pickGlyphs(ORDER, traced).map(item)
