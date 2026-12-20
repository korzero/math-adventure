import { eulReul, hasBatchim, iGa as iGaW } from '../game/korean'
import { riddleRound } from './fun'
import { ABC_KINDS, makeAbcRound, type AbcKind } from './abc'
import { isDinoKind, makeDinoRound, type DinoKind } from './dinos'
import { isEnKind, makeEnRound, type EnKind } from './english'
import { pick, shuffle } from '../game/questions'
import type { Choice, ChoiceQuestion } from '../game/choice'
import {
  BATCHIM_WORDS,
  OPPOSITES,
  SENT_DO,
  SENT_WHO,
  SOUND_TRIADS,
  CONSONANT_NAME,
  JONG,
  EASY_CONSONANTS,
  EASY_VOWELS,
  WORDS,
  compose,
  decompose,
  euro,
  initialOf,
  vowelSound,
  type Word,
} from './hangul'
import { makeMoreHangulRound, type MoreHangulKind } from './more'
import { makeExtraHangulRound, type ExtraHangulKind } from './extra'
import { makePlusHangulRound, PLUS_HANGUL_MAKERS, type PlusHangulKind } from './plus'

export type HangulKind =
  | 'match' | 'jamo' | 'vowel' | 'syllable' | 'write' | 'batchim' | 'first' | 'read' | 'listen' | 'build' | 'blank' | 'sound' | 'opposite'
  | 'double' | 'sentence' | MoreHangulKind | 'dictation' | 'story' | ExtraHangulKind | 'arrange' | 'book' | 'riddle' | 'myname' | PlusHangulKind | AbcKind | 'abcwrite' | EnKind | 'encard' | 'enbook' | 'abcboard' | 'abcfind' | 'abctrain' | 'dino' | 'tower' | 'entower' | DinoKind

export const HANGUL_KINDS: { kind: HangulKind; emoji: string; title: string; desc: string; say: string; easy?: boolean; abc?: boolean; english?: boolean; dino?: boolean }[] = [
  { kind: 'tower', emoji: '🏰', title: '한글 탑', desc: '세균을 물리치고 100층까지', say: '한글 탑! 글자를 찾아 세균과 바이러스를 물리치고 백 층까지 올라가요.', dino: true },
  { kind: 'dino', emoji: '🦖', title: '공룡 이름 한글', desc: '티·라·노 한 글자씩', say: '공룡 이름 한글! 공룡 이름을 한 글자씩 듣고 맞춰요.', dino: true },
  { kind: 'dinoblank', emoji: '🧩', title: '공룡 빈 글자', desc: '티 □ 노', say: '공룡 빈 글자! 공룡 이름에서 빠진 글자를 찾아요.', dino: true },
  { kind: 'dinoread', emoji: '📸', title: '공룡 이름 읽기', desc: '읽고 공룡 찾기', say: '공룡 이름 읽기! 이름을 읽고 맞는 공룡을 찾아요.', dino: true },
  { kind: 'myname', emoji: '📛', title: '내 이름 쓰기', desc: '내 이름 따라 쓰기', say: '내 이름 쓰기! 내 이름을 따라 써 봐요.', easy: true },
  { kind: 'match', emoji: '👀', title: '똑같은 글자', desc: '가 → 가', say: '똑같은 글자! 모양이 똑같은 글자를 찾아요.', easy: true },
  { kind: 'jamo', emoji: '🔔', title: '자음 듣고 찾기', desc: '기역 → ㄱ', say: '자음 듣고 찾기! 이름을 듣고 자음을 찾아요.', easy: true },
  { kind: 'vowel', emoji: '🅰️', title: '모음 듣고 찾기', desc: '아 → ㅏ', say: '모음 듣고 찾기! 소리를 듣고 모음을 찾아요.', easy: true },
  { kind: 'syllable', emoji: '🎵', title: '글자 듣고 찾기', desc: '나 → 나', say: '글자 듣고 찾기! 소리를 듣고 글자를 찾아요.', easy: true },
  { kind: 'abc', emoji: '🔤', title: '가나다 순서', desc: 'ㄱ ㄴ ? ㄹ', say: '가나다 순서! 자음, 모음, 글자의 차례를 알아봐요.', easy: true },
  { kind: 'clap', emoji: '👏', title: '몇 글자일까?', desc: '박수 치며 사·과', say: '몇 글자일까? 박수를 치며 낱말을 말하고, 몇 글자인지 세어 봐요.', easy: true },
  { kind: 'write', emoji: '✍️', title: '한글 따라 쓰기', desc: 'ㄱ·ㅏ·가 쓰기', say: '한글 따라 쓰기! 손가락으로 글자를 따라 써요.', easy: true },
  { kind: 'first', emoji: '🔍', title: '첫 글자 찾기', desc: '그림의 첫 글자는?', say: '첫 글자 찾기! 그림 이름이 어떤 글자로 시작하는지 골라요.' },
  { kind: 'sound', emoji: '👄', title: '첫소리 찾기', desc: 'ㄱ으로 시작하는 것', say: '첫소리 찾기! 자음으로 시작하는 그림을 찾아요.' },
  { kind: 'double', emoji: '👯', title: '쌍자음 찾기', desc: 'ㄱ·ㄲ·ㅋ', say: '쌍자음 찾기! 이름을 듣고 자음을 찾아요. 쌍기역, 쌍디귿도 있어요.' },
  { kind: 'build', emoji: '🧩', title: '글자 만들기', desc: 'ㄱ + ㅏ = 가', say: '글자 만들기! 자음과 모음을 합치면 어떤 글자가 될까?' },
  { kind: 'batchim', emoji: '🧱', title: '받침 놀이', desc: '고 + ㅁ = 곰', say: '받침 놀이! 글자 밑에 받침을 붙이면 어떤 글자가 될까?' },
  { kind: 'blank', emoji: '✏️', title: '빈칸 글자', desc: '토 □ = 토끼', say: '빈칸 글자! 낱말에서 빠진 글자를 찾아요.' },
  { kind: 'read', emoji: '📖', title: '낱말 읽기', desc: '읽고 그림 고르기', say: '낱말 읽기! 낱말을 읽고 맞는 그림을 골라요.' },
  { kind: 'listen', emoji: '👂', title: '듣고 고르기', desc: '듣고 낱말 고르기', say: '듣고 고르기! 소리를 듣고 맞는 낱말을 골라요.' },
  { kind: 'sentence', emoji: '📝', title: '문장 읽기', desc: '강아지가 자요', say: '문장 읽기! 짧은 문장을 읽고 맞는 그림을 골라요.' },
  { kind: 'opposite', emoji: '↔️', title: '반대말 찾기', desc: '크다 ↔ 작다', say: '반대말 찾기! 뜻이 반대인 낱말을 골라요.' },
  { kind: 'dictation', emoji: '🎧', title: '받아쓰기', desc: '듣고 글자 놓기', say: '받아쓰기! 낱말을 잘 듣고 글자를 차례로 놓아요.' },
  { kind: 'mimic', emoji: '🐸', title: '흉내 내는 말', desc: '멍멍·깡충깡충', say: '흉내 내는 말! 소리나 모양을 흉내 내는 말을 찾아요.' },
  { kind: 'chain', emoji: '🚂', title: '끝말잇기', desc: '기차 → 차표', say: '끝말잇기! 끝 글자로 시작하는 낱말을 찾아요.' },
  { kind: 'diphthong', emoji: '🍎', title: '어려운 모음', desc: 'ㅘ·ㅝ·ㅢ·ㅐ', say: '어려운 모음! 사과의 과, 의자의 의를 찾아요.' },
  { kind: 'story', emoji: '🎞️', title: '이야기 순서', desc: '무엇이 먼저일까?', say: '이야기 순서! 그림을 일어난 차례대로 놓아요.' },
  { kind: 'counter', emoji: '🧮', title: '세는 말', desc: '연필 한 자루', say: '세는 말! 연필은 한 자루, 책은 한 권. 알맞은 세는 말을 골라요.' },
  { kind: 'category', emoji: '🧺', title: '낱말 무리', desc: '사과·포도는 과일', say: '낱말 무리! 낱말을 무리로 묶고, 다른 하나를 찾아요.' },
  { kind: 'honor', emoji: '🙇', title: '높임말', desc: '밥 → 진지', say: '높임말! 할머니, 할아버지, 선생님께는 높여서 말해요.' },
  { kind: 'riddle', emoji: '🕵️', title: '수수께끼', desc: '나는 누구일까?', say: '수수께끼! 잘 듣고 나는 누구인지 맞혀요.' },
  { kind: 'book', emoji: '📖', title: '그림책 읽기', desc: '읽고 답해요', say: '그림책 읽기! 그림책을 함께 읽고, 물음에 답해요.' },
  { kind: 'arrange', emoji: '🗂️', title: '문장 만들기', desc: '낱말 카드 놓기', say: '문장 만들기! 문장을 듣고 낱말 카드를 차례로 놓아요.' },
  { kind: 'punct', emoji: '❓', title: '문장 부호', desc: '. ? ! 고르기', say: '문장 부호! 문장 끝에 마침표, 물음표, 느낌표 중 알맞은 것을 골라요.' },
  { kind: 'liaison', emoji: '🔀', title: '소리와 글자', desc: '[으막] → 음악', say: '소리와 글자! 소리 나는 것과 쓰는 것이 다른 낱말을 바르게 골라요.' },
  { kind: 'listenstory', emoji: '📻', title: '이야기 듣기', desc: '듣고 답해요', say: '이야기 듣기! 짧은 이야기를 잘 듣고 물음에 답해요.' },
  { kind: 'manners', emoji: '💬', title: '고운 말', desc: '고마워·미안해', say: '고운 말! 이럴 때는 뭐라고 말하면 좋을지 골라요.' },
  { kind: 'entower', emoji: '🗼', title: '영어 탑', desc: '바이러스를 물리치고 100층까지', say: '영어 탑! 알파벳을 찾아 세균과 바이러스를 물리치고 백 층까지 올라가요.', abc: true },
  { kind: 'abcboard', emoji: '🔤', title: '알파벳 판', desc: '눌러서 듣고 배워요', say: '알파벳 판! 에이부터 제트까지 눌러서 듣고 따라 말해요.', abc: true },
  { kind: 'abclisten', emoji: '👂', title: '듣고 찾기 ABC', desc: '듣고 글자 고르기', say: '듣고 찾기! 영어 소리를 듣고 알파벳을 찾아요.', abc: true },
  { kind: 'abcfind', emoji: '🔎', title: '글자 찾기', desc: 'B b 모두 찾기', say: '글자 찾기! 섞여 있는 글자에서 같은 글자를 모두 찾아요.', abc: true },
  { kind: 'abccase', emoji: '🔠', title: 'ABC 짝 찾기', desc: '큰 글자 A ↔ 작은 글자 a', say: '에이 비 씨 짝 찾기! 큰 글자와 작은 글자 짝을 찾아요.', abc: true },
  { kind: 'abctrain', emoji: '🚂', title: '알파벳 기차', desc: 'A부터 Z까지 태우기', say: '알파벳 기차! 글자를 차례대로 기차에 태워요.', abc: true },
  { kind: 'abcorder', emoji: '🎵', title: '알파벳 순서', desc: 'A B ? D', say: '알파벳 순서! 빈칸에 들어갈 글자를 찾아요.', abc: true },
  { kind: 'abcsound', emoji: '🍎', title: '첫 글자 ABC', desc: 'Apple → A', say: '첫 글자 에이 비 씨! 영어 낱말의 첫 글자를 찾아요.', abc: true },
  { kind: 'abcstart', emoji: '🖼️', title: '그림 찾기 ABC', desc: 'C → 🐱', say: '그림 찾기! 글자를 보고, 그 글자로 시작하는 그림을 찾아요.', abc: true },
  { kind: 'abcwrite', emoji: '✏️', title: 'ABC 따라 쓰기', desc: 'A a 따라 쓰기', say: '에이 비 씨 따라 쓰기! 손가락으로 알파벳을 써요.', abc: true },
  { kind: 'encard', emoji: '🃏', title: '영어 그림 카드', desc: '듣고 따라 말해요', say: '영어 그림 카드! 카드를 보고, 영어를 듣고 따라 말해요.', english: true },
  { kind: 'abcword', emoji: '🗣️', title: '영어 낱말', desc: 'dog → 🐶', say: '영어 낱말! 영어를 잘 듣고 알맞은 그림을 찾아요.', english: true },
  { kind: 'enphrase', emoji: '🎈', title: '영어 문장 듣기', desc: 'two cats → 🐱🐱', say: '영어 문장 듣기! 끝까지 잘 듣고 그림을 찾아요.', english: true },
  { kind: 'entalk', emoji: '👋', title: '영어 한마디', desc: 'Thank you!', say: '영어 한마디! 언제 하는 말인지 맞혀요.', english: true },
  { kind: 'enfill', emoji: '🧩', title: '빈칸 영어', desc: '□ a t = cat', say: '빈칸 영어! 소리를 듣고 빠진 글자를 찾아요.', english: true },
  { kind: 'enread', emoji: '👓', title: '영어 읽기', desc: 'sun → ☀️', say: '영어 읽기! 짧은 낱말을 읽고 그림을 찾아요.', english: true },
  { kind: 'enbook', emoji: '📚', title: '영어 그림책', desc: '영어로 읽고 답해요', say: '영어 그림책! 짧은 영어 이야기를 함께 읽어요.', english: true },
]

/** 'ABC 영어 놀이' 메뉴에 나오는 놀이인지 */
export const isEnglishKind = (kind: string) => HANGUL_KINDS.some((k) => k.kind === kind && (k.abc || k.english))

const BASIC_VOWELS = ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ']

export const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')

type HQuestion = ChoiceQuestion

const syl = (s: string): Choice => ({ id: s, text: s, name: `${s}` })
const pic = (w: Word): Choice => ({ id: w.word, emoji: w.emoji, name: w.word })
const txt = (w: Word): Choice => ({ id: w.word, text: w.word, name: w.word })

/** 다른 보기 2개 고르기 (정답과 겹치지 않고 서로 다르게) */
function others<T>(pool: T[], key: (x: T) => string, answerKey: string, n = 2): T[] {
  const out: T[] = []
  const seen = new Set([answerKey])
  for (const x of shuffle(pool)) {
    if (seen.has(key(x))) continue
    seen.add(key(x))
    out.push(x)
    if (out.length === n) break
  }
  return out
}

/** 모양이 비슷해 헷갈리기 쉬운 자음끼리 묶음 — 쉬운 놀이에서는 함께 보기로 내지 않아요 */
const LOOK_ALIKE = [['ㄱ', 'ㅋ'], ['ㄷ', 'ㅌ', 'ㄹ'], ['ㅂ', 'ㅍ'], ['ㅈ', 'ㅊ', 'ㅅ'], ['ㅇ', 'ㅎ'], ['ㄴ', 'ㄷ']]
const lookAlike = (a: string, b: string) => a === b || LOOK_ALIKE.some((g) => g.includes(a) && g.includes(b))

/** 쉬운 글자: 기본 자음 + 기본 모음, 받침 없음 (가, 너, 무…) */
const EASY_SYLLABLES = EASY_CONSONANTS.flatMap((c) => BASIC_VOWELS.map((v) => ({ c, v, s: compose(c, v) })))

/** 자음도 모음도 달라 한눈에 구별되는 쉬운 글자 2개 */
function distinctSyllables(c: string, v: string): string[] {
  const out: { c: string; v: string; s: string }[] = []
  for (const x of shuffle(EASY_SYLLABLES)) {
    if (x.v === v || lookAlike(x.c, c)) continue
    if (out.some((o) => o.v === x.v || lookAlike(o.c, x.c))) continue
    out.push(x)
    if (out.length === 2) break
  }
  return out.map((x) => x.s)
}

/** 이 글자(또는 자음)로 시작하는 낱말 예시 */
const exampleOf = (test: (w: string) => boolean) => {
  const list = WORDS.filter((x) => test(x.word))
  return list.length ? pick(list) : undefined
}

function makeEasy(kind: 'match' | 'jamo' | 'syllable', key: string): HQuestion {
  if (kind === 'jamo') {
    const c = key
    const name = CONSONANT_NAME[c]
    const dis: string[] = []
    for (const x of shuffle(EASY_CONSONANTS)) {
      if ([c, ...dis].some((y) => lookAlike(x, y))) continue
      dis.push(x)
      if (dis.length === 2) break
    }
    const ex = exampleOf((w) => initialOf(w) === c)
    return {
      kind,
      show: { listen: true },
      prompt: '잘 듣고 맞는 자음을 골라요.',
      say: `${name}! ${name}${eulReul(name)} 찾아요.`,
      choices: shuffle([c, ...dis]).map((x) => ({ id: x, text: x, name: CONSONANT_NAME[x] })),
      answer: c,
      reveal: ex
        ? { emoji: ex.emoji, text: c, say: `${name}! ${ex.word}${eunNeunW(ex.word)} ${name}${euro(name)} 시작해요.` }
        : { text: c, say: `${name}!` },
    }
  }
  const d = decompose(key)!
  const ans = key
  const ex = exampleOf((w) => w[0] === ans)
  const reveal = ex ? { emoji: ex.emoji, text: ans, say: `${ans}! ${ex.word}의 ${ans}` } : { text: ans, say: `${ans}!` }
  const choices = shuffle([ans, ...distinctSyllables(d.cho, d.jung)]).map(syl)
  if (kind === 'match')
    return {
      kind,
      show: { text: ans },
      prompt: '똑같은 글자를 찾아요.',
      say: `${ans}! 똑같은 글자를 찾아요.`,
      choices,
      answer: ans,
      reveal,
    }
  return {
    kind,
    show: { listen: true },
    prompt: '잘 듣고 맞는 글자를 골라요.',
    say: `${ans}! ${ans}${eulReul(ans)} 찾아요.`,
    choices,
    answer: ans,
    reveal,
  }
}

function make(kind: HangulKind, word: Word): HQuestion {
  const w = word.word
  switch (kind) {
    case 'first': {
      const ans = w[0]
      const dis = others(WORDS.map((x) => x.word[0]), (s) => s, ans)
      return {
        kind,
        show: { emoji: word.emoji },
        prompt: '그림 이름의 첫 글자를 골라요.',
        say: `${w}! ${w}${eunNeunW(w)} 어떤 글자로 시작할까?`,
        choices: shuffle([ans, ...dis]).map(syl),
        answer: ans,
        reveal: { text: w, say: `${ans}! ${w}` },
      }
    }
    case 'read': {
      const dis = others(WORDS, (x) => x.word, w)
      return {
        kind,
        show: { text: w },
        prompt: '낱말을 읽고 맞는 그림을 골라요.',
        say: '이 낱말을 읽고 맞는 그림을 골라요.',
        choices: shuffle([word, ...dis]).map(pic),
        answer: w,
        reveal: { emoji: word.emoji, say: `${w}! 잘 읽었어요.` },
      }
    }
    case 'listen': {
      // 비슷한 낱말(첫 글자가 같거나 글자 수가 같은 것)을 먼저 보기로
      const similar = WORDS.filter((x) => x.word !== w && (x.word[0] === w[0] || x.word.length === w.length))
      const dis = others(similar.length >= 2 ? similar : WORDS, (x) => x.word, w)
      return {
        kind,
        show: { listen: true },
        prompt: '잘 듣고 맞는 낱말을 골라요.',
        say: `${w}! ${w}${eulReul(w)} 찾아요.`,
        choices: shuffle([word, ...dis]).map(txt),
        answer: w,
        reveal: { emoji: word.emoji, text: w, say: `${w}!` },
      }
    }
    case 'sound': {
      const c = initialOf(w)
      const name = CONSONANT_NAME[c] ?? c
      const dis = others(
        WORDS.filter((x) => initialOf(x.word) !== c),
        (x) => initialOf(x.word),
        c,
      )
      return {
        kind,
        show: { text: c },
        prompt: `${c}${euro(name)} 시작하는 그림을 찾아요.`,
        say: `${name}${euro(name)} 시작하는 것을 찾아요.`,
        choices: shuffle([word, ...dis]).map(pic),
        answer: w,
        reveal: { text: w, say: `${w}! ${w[0]}, ${name}${euro(name)} 시작해요.` },
      }
    }
    case 'blank': {
      const i = Math.floor(Math.random() * w.length)
      const ans = w[i]
      const d = decompose(ans)!
      // 모음이 같은 글자와 자음이 같은 글자로 헷갈리게
      const sameVowel = EASY_CONSONANTS.filter((x) => x !== d.cho).map((x) => compose(x, d.jung, d.jong))
      // 헷갈리기 쉬운 기본 모음만 써서 낯선 글자(떌 같은)가 나오지 않게
      const sameCons = BASIC_VOWELS.filter((x) => x !== d.jung).map((x) => compose(d.cho, x, d.jong))
      // 겹모음·이중모음(돼, 원, 양 등)은 모음을 그대로 두면 낯선 글자가 되므로 자음 같은 글자만 씁니다
      const dis = BASIC_VOWELS.includes(d.jung)
        ? [...others(sameVowel, (s) => s, ans, 1), ...others(sameCons, (s) => s, ans, 1)]
        : others(sameCons, (s) => s, ans, 2)
      return {
        kind,
        show: { emoji: word.emoji, parts: [...w].map((ch, k) => (k === i ? '?' : ch)) },
        prompt: '빈칸에 들어갈 글자를 골라요.',
        say: `${w}! 빈칸에 들어갈 글자는 무엇일까?`,
        choices: shuffle([ans, ...dis]).map(syl),
        answer: ans,
        reveal: { text: w, say: `${ans}! ${w}` },
      }
    }
    default:
      throw new Error(`${kind}는 따로 만듭니다`)
  }
}

function makeBuild(): HQuestion {
  const c = pick(EASY_CONSONANTS)
  const v = pick(EASY_VOWELS)
  const ans = compose(c, v)
  const dis = [
    ...others(EASY_VOWELS.map((x) => compose(c, x)), (s) => s, ans, 1),
    ...others(EASY_CONSONANTS.map((x) => compose(x, v)), (s) => s, ans, 1),
  ]
  const name = CONSONANT_NAME[c]
  const vs = vowelSound(v)
  // 이 글자로 시작하는 낱말이 있으면 함께 알려 줍니다
  const ex = WORDS.find((x) => x.word[0] === ans)
  return {
    kind: 'build',
    show: { parts: [c, '+', v, '=', '?'] },
    prompt: '자음과 모음을 합치면 어떤 글자가 될까요?',
    say: `${name}에 ${vs}를 더하면 어떤 글자가 될까?`,
    choices: shuffle([ans, ...dis]).map(syl),
    answer: ans,
    reveal: ex ? { emoji: ex.emoji, text: ex.word, say: `${ans}! ${ex.word}의 ${ans}` } : { say: `${ans}!` },
  }
}

/** 받침 놀이: 고 + ㅁ = 곰 */
function makeBatchim(word: Word): HQuestion {
  const ans = word.word
  const d = decompose(ans)!
  const base = compose(d.cho, d.jung)
  const jamo = JONG[d.jong]
  const name = CONSONANT_NAME[jamo]
  // 받침 없는 글자 하나, 다른 받침을 붙인 글자 하나
  const other = others(
    Object.keys(JONG)
      .map(Number)
      .filter((j) => j !== d.jong)
      .map((j) => compose(d.cho, d.jung, j)),
    (x) => x,
    ans,
    1,
  )
  return {
    kind: 'batchim',
    show: { emoji: word.emoji, parts: [base, '+', jamo, '=', '?'] },
    prompt: '받침을 붙이면 어떤 글자가 될까요?',
    say: `${base}에 ${name} 받침을 붙이면 어떤 글자가 될까?`,
    choices: shuffle([ans, base, ...other]).map(syl),
    answer: ans,
    reveal: { text: ans, say: `${ans}! ${base}에 ${name}${eulReul(name)} 붙이면 ${ans}` },
  }
}

/** 모양이 비슷해 헷갈리기 쉬운 모음 (좌우·위아래 뒤집기, 획 하나 차이) */
const VOWEL_ALIKE = [['ㅏ', 'ㅓ'], ['ㅑ', 'ㅕ'], ['ㅗ', 'ㅜ'], ['ㅛ', 'ㅠ'], ['ㅏ', 'ㅑ'], ['ㅓ', 'ㅕ'], ['ㅗ', 'ㅛ'], ['ㅜ', 'ㅠ']]
const vowelAlike = (a: string, b: string) => a === b || VOWEL_ALIKE.some((g) => g.includes(a) && g.includes(b))

/** 모음 듣고 찾기: '아' 소리를 듣고 ㅏ 고르기 */
function makeVowel(v: string): HQuestion {
  const sound = vowelSound(v)
  const dis: string[] = []
  for (const x of shuffle(EASY_VOWELS)) {
    if ([v, ...dis].some((y) => vowelAlike(x, y))) continue
    dis.push(x)
    if (dis.length === 2) break
  }
  const ex = exampleOf((w) => w[0] === sound)
  return {
    kind: 'vowel',
    show: { listen: true },
    prompt: '잘 듣고 맞는 모음을 골라요.',
    say: `${sound}! ${sound} 소리가 나는 모음을 찾아요.`,
    choices: shuffle([v, ...dis]).map((x) => ({ id: x, text: x, name: vowelSound(x) })),
    answer: v,
    reveal: ex
      ? { emoji: ex.emoji, text: v, say: `${sound}! ${ex.word}의 ${sound}` }
      : { text: v, say: `${sound}! 이응을 붙이면 ${sound}` },
  }
}

/** 반대말 찾기: 크다 ↔ 작다 */
function makeOpposite(i: number, flip: boolean): HQuestion {
  const pair = OPPOSITES[i]
  const [q, a] = flip ? [pair[1], pair[0]] : pair
  // 다른 짝의 낱말 2개 (같은 짝에서 나오지 않게)
  const dis = shuffle(OPPOSITES.filter((_, k) => k !== i))
    .slice(0, 2)
    .map((p) => pick(p))
  return {
    kind: 'opposite',
    show: { emoji: q.emoji, text: q.word },
    prompt: `'${q.word}'의 반대말은 무엇일까요?`,
    say: `${q.word}! ${q.word}의 반대말은 무엇일까?`,
    choices: shuffle([a, ...dis]).map(txt),
    answer: a.word,
    reveal: { emoji: a.emoji, text: a.word, say: `${q.word}, ${a.word}! 뜻이 반대예요.` },
  }
}

/** 쌍자음 찾기: 쌍기역 → ㄲ (보기는 ㄱ·ㄲ·ㅋ 처럼 소리가 비슷한 묶음) */
function makeDouble(c: string): HQuestion {
  const name = CONSONANT_NAME[c]
  const triad = SOUND_TRIADS.find((t) => t.includes(c))!
  // 이 자음이 들어간 낱말 (어디에 있어도 돼요: 토끼의 끼)
  const ex = [...WORDS, ...BATCHIM_WORDS].find((w) => [...w.word].some((ch) => decompose(ch)?.cho === c))
  const at = ex ? [...ex.word].find((ch) => decompose(ch)?.cho === c)! : ''
  return {
    kind: 'double',
    show: { listen: true },
    prompt: '잘 듣고 맞는 자음을 골라요.',
    say: `${name}! ${name}${eulReul(name)} 찾아요.`,
    choices: shuffle(triad).map((x) => ({ id: x, text: x, name: CONSONANT_NAME[x] })),
    answer: c,
    reveal: ex
      ? { emoji: ex.emoji, text: c, say: `${name}! ${ex.word}의 ${at}` }
      : { text: c, say: `${name}!` },
  }
}

/** 문장 읽기: '강아지가 자요'를 읽고 그림 고르기 (누가·무엇을 하나만 다른 그림이 보기) */
function makeSentence(wi: number, di: number): HQuestion {
  const who = SENT_WHO[wi]
  const act = SENT_DO[di]
  const sentence = `${who.word}${iGaW(who.word)} ${act.say}`
  const otherDo = pick(SENT_DO.filter((_, k) => k !== di))
  const otherWho = pick(SENT_WHO.filter((_, k) => k !== wi))
  const card = (w: Word, d: (typeof SENT_DO)[number]): Choice => ({ id: `${w.word}|${d.say}`, emoji: `${w.emoji}${d.emoji}`, name: `${d.adj} ${w.word}`, wide: true })
  return {
    kind: 'sentence',
    show: { text: sentence },
    prompt: '문장을 읽고 맞는 그림을 골라요.',
    say: '문장을 읽고 맞는 그림을 골라요.',
    choices: shuffle([card(who, act), card(who, otherDo), card(otherWho, act)]),
    answer: `${who.word}|${act.say}`,
    reveal: { emoji: `${who.emoji}${act.emoji}`, say: `${sentence}! 잘 읽었어요.` },
  }
}

export function makeHangulRound(kind: HangulKind, count: number): HQuestion[] {
  if (kind === 'mimic' || kind === 'chain' || kind === 'diphthong') return makeMoreHangulRound(kind, count)
  if (kind === 'liaison' || kind === 'punct' || kind === 'manners' || kind === 'listenstory') return makeExtraHangulRound(kind, count)
  if (kind === 'riddle') return riddleRound(count)
  if (isDinoKind(kind)) return makeDinoRound(kind, count)
  if (isEnKind(kind)) return makeEnRound(kind, count)
  if ((ABC_KINDS as string[]).includes(kind)) return makeAbcRound(kind as AbcKind, count)
  if (kind in PLUS_HANGUL_MAKERS) return makePlusHangulRound(kind as PlusHangulKind, count)
  if (kind === 'double') {
    // 쌍자음 다섯 개를 먼저, 나머지는 예사·거센소리로
    const doubles = shuffle(['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'])
    const rest = shuffle(['ㄱ', 'ㅋ', 'ㄷ', 'ㅌ', 'ㅂ', 'ㅍ', 'ㅈ', 'ㅊ'])
    const keys = shuffle([...doubles, ...rest.slice(0, Math.max(0, count - doubles.length))]).slice(0, count)
    return keys.map(makeDouble)
  }
  if (kind === 'sentence') {
    const combos = shuffle(SENT_WHO.flatMap((_, w) => SENT_DO.map((_, d) => [w, d])))
    // 같은 동물이 이어서 나오지 않게 골고루
    const out: number[][] = []
    for (const c of combos) {
      if (out.some((o) => o[0] === c[0] || o[1] === c[1]) && out.length < SENT_WHO.length) continue
      out.push(c)
      if (out.length === count) break
    }
    for (const c of combos) {
      if (out.length >= count) break
      if (!out.includes(c)) out.push(c)
    }
    return out.map(([w, d]) => makeSentence(w, d))
  }
  if (kind === 'vowel') {
    const keys = shuffle(EASY_VOWELS)
    while (keys.length < count) keys.push(pick(EASY_VOWELS))
    return keys.slice(0, count).map(makeVowel)
  }
  if (kind === 'opposite') {
    const idx = shuffle(OPPOSITES.map((_, i) => i))
    while (idx.length < count) idx.push(Math.floor(Math.random() * OPPOSITES.length))
    return idx.slice(0, count).map((i) => makeOpposite(i, Math.random() < 0.5))
  }
  if (kind === 'batchim') {
    const list = shuffle(BATCHIM_WORDS)
    while (list.length < count) list.push(pick(BATCHIM_WORDS))
    return list.slice(0, count).map(makeBatchim)
  }
  if (kind === 'match' || kind === 'jamo' || kind === 'syllable') {
    // 한 판에 같은 것이 두 번 나오지 않게 (글자는 자음도 겹치지 않게 골고루)
    const keys: string[] = []
    if (kind === 'jamo') keys.push(...shuffle(EASY_CONSONANTS))
    else {
      const usedC = new Set<string>()
      for (const x of shuffle(EASY_SYLLABLES)) {
        if (usedC.has(x.c)) continue
        usedC.add(x.c)
        keys.push(x.s)
      }
    }
    while (keys.length < count) keys.push(kind === 'jamo' ? pick(EASY_CONSONANTS) : pick(EASY_SYLLABLES).s)
    return keys.slice(0, count).map((k) => makeEasy(kind, k))
  }
  if (kind === 'build') {
    const out: HQuestion[] = []
    const seen = new Set<string>()
    for (let guard = 0; out.length < count && guard < 200; guard++) {
      const q = makeBuild()
      if (seen.has(q.answer)) continue
      seen.add(q.answer)
      out.push(q)
    }
    return out
  }
  // 한 글자 낱말은 첫 글자·빈칸 문제에 맞지 않아요
  const pool = WORDS.filter((x) => (kind === 'blank' || kind === 'first' ? x.word.length >= 2 : true))
  // 첫소리 찾기는 한 판에 같은 자음이 두 번 나오지 않게
  const words: Word[] = []
  const used = new Set<string>()
  for (const x of shuffle(pool)) {
    const key = kind === 'sound' ? initialOf(x.word) : kind === 'first' ? x.word[0] : x.word
    if (used.has(key)) continue
    used.add(key)
    words.push(x)
    if (words.length === count) break
  }
  // 그래도 모자라면 겹쳐서라도 채웁니다
  while (words.length < count) words.push(pick(pool))
  return words.map((x) => make(kind, x))
}

/** 보기를 골라 푸는 놀이가 아닌 것 (따라 쓰기·받아쓰기·카드 놓기·그림책) */
export const CUSTOM_HANGUL: HangulKind[] = ['write', 'dictation', 'arrange', 'story', 'book', 'myname', 'abcwrite', 'encard', 'enbook', 'abcboard', 'abcfind', 'abctrain', 'dino', 'tower', 'entower']
