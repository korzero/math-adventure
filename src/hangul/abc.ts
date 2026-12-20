// ABC 알파벳 놀이: 대문자·소문자, 첫소리, 듣고 찾기, 알파벳 순서, 따라 쓰기
import type { Choice, ChoiceQuestion } from '../game/choice'
import { hasBatchim } from '../game/korean'
import { pick, shuffle } from '../game/questions'

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/** 한국어로 읽는 알파벳 이름 */
const KO_NAME: Record<string, string> = {
  A: '에이', B: '비', C: '씨', D: '디', E: '이', F: '에프', G: '지', H: '에이치', I: '아이', J: '제이', K: '케이', L: '엘', M: '엠',
  N: '엔', O: '오', P: '피', Q: '큐', R: '알', S: '에스', T: '티', U: '유', V: '브이', W: '더블유', X: '엑스', Y: '와이', Z: '제트',
}
export const koName = (l: string) => KO_NAME[l.toUpperCase()]
const ieyo = (w: string) => (hasBatchim(w) ? '이에요' : '예요')
const eunNeun = (w: string) => (hasBatchim(w) ? '은' : '는')

/** 글자마다 낱말 하나 (영어, 그림, 한국어 뜻) */
export const ABC_WORDS: Record<string, [string, string, string]> = {
  A: ['Apple', '🍎', '사과'], B: ['Ball', '⚽', '공'], C: ['Cat', '🐱', '고양이'], D: ['Dog', '🐶', '강아지'], E: ['Egg', '🥚', '달걀'],
  F: ['Fish', '🐟', '물고기'], G: ['Grapes', '🍇', '포도'], H: ['Hat', '🎩', '모자'], I: ['Ice cream', '🍦', '아이스크림'],
  J: ['Juice', '🧃', '주스'], K: ['Kite', '🪁', '연'], L: ['Lion', '🦁', '사자'], M: ['Moon', '🌙', '달'], N: ['Nose', '👃', '코'],
  O: ['Orange', '🍊', '오렌지'], P: ['Pig', '🐷', '돼지'], Q: ['Queen', '👸', '여왕'], R: ['Rabbit', '🐰', '토끼'], S: ['Sun', '☀️', '해'],
  T: ['Tree', '🌳', '나무'], U: ['Umbrella', '☂️', '우산'], V: ['Violin', '🎻', '바이올린'], W: ['Watch', '⌚', '손목시계'],
  X: ['Fox', '🦊', '여우'], Y: ['Yo-yo', '🪀', '요요'], Z: ['Zebra', '🦓', '얼룩말'],
}

/** 헷갈리는 짝 (소문자) */
const LOOKALIKE: Record<string, string[]> = {
  b: ['d', 'p', 'q'], d: ['b', 'p', 'q'], p: ['q', 'b', 'd'], q: ['p', 'd', 'b'], m: ['n', 'w'], n: ['m', 'u', 'h'], u: ['n', 'v'],
  i: ['l', 'j'], l: ['i', 'j'], j: ['i', 'g'], g: ['q', 'j'], h: ['n', 'b'], v: ['u', 'w'], w: ['m', 'v'], f: ['t', 'l'], t: ['f', 'l'],
}

export type AbcKind = 'abccase' | 'abcsound' | 'abclisten' | 'abcorder' | 'abcword'
/** 알파벳·영어 놀이 (가나다 순서 'abc'와 헷갈리지 않게 목록으로 가려요) */
export const ABC_KINDS: AbcKind[] = ['abccase', 'abcsound', 'abclisten', 'abcorder', 'abcword']

const letterChoice = (l: string): Choice => ({ id: l, text: l, name: koName(l) })

/** 다른 보기 둘: 헷갈리는 글자를 먼저 */
function others(l: string, lower: boolean): string[] {
  const near = lower ? (LOOKALIKE[l.toLowerCase()] ?? []).map((x) => x) : []
  const rest = shuffle(LETTERS.filter((x) => x !== l.toUpperCase()).map((x) => (lower ? x.toLowerCase() : x)))
  return [...new Set([...shuffle(near), ...rest])].filter((x) => x !== (lower ? l.toLowerCase() : l)).slice(0, 2)
}

function makeCase(l: string): ChoiceQuestion {
  const toLower = Math.random() < 0.6
  const shown = toLower ? l : l.toLowerCase()
  const ans = toLower ? l.toLowerCase() : l
  return {
    kind: 'abccase',
    show: { text: shown },
    prompt: toLower ? `${shown}의 작은 글자는?` : `${shown}의 큰 글자는?`,
    say: `${koName(l)}! ${toLower ? '큰 글자 ' + koName(l) + '의 짝, 작은 글자는 어느 것일까?' : '작은 글자 ' + koName(l) + '의 짝, 큰 글자는 어느 것일까?'}`,
    sayEn: l,
    choices: shuffle([ans, ...others(ans, toLower)]).map(letterChoice),
    answer: ans,
    reveal: { text: `${l} ${l.toLowerCase()}`, say: `큰 글자 ${koName(l)}, 작은 글자 ${koName(l)}! 둘이 짝이에요.` },
    revealEn: `${l}`,
  }
}

function makeSound(l: string): ChoiceQuestion {
  const [en, emoji, ko] = ABC_WORDS[l]
  return {
    kind: 'abcsound',
    // 낱말을 보여 주면 첫 글자를 그냥 따라 고르게 되어서, 그림과 소리만
    show: { emoji },
    prompt: '잘 듣고, 무슨 글자로 시작할까?',
    say: `${ko}${eunNeun(ko)} 영어로 ${en}. 무슨 글자로 시작할까?`,
    sayEn: en,
    choices: shuffle([l, ...others(l, false)]).map(letterChoice),
    answer: l,
    reveal: { emoji, text: `${l} - ${en}`, say: `${koName(l)}! ${ko}, ${en}의 첫 글자예요.` },
    revealEn: `${l}. ${en}.`,
  }
}

function makeListen(l: string): ChoiceQuestion {
  return {
    kind: 'abclisten',
    show: { emoji: '👂' },
    prompt: '잘 듣고 글자를 찾아요',
    say: '이 글자를 찾아요.',
    sayEn: `${l}. ${l}.`,
    choices: shuffle([l, ...others(l, false)]).map(letterChoice),
    answer: l,
    reveal: { text: l, say: `${koName(l)}${ieyo(koName(l))}!` },
    revealEn: l,
  }
}

function makeOrder(): ChoiceQuestion {
  const start = Math.floor(Math.random() * 22)
  const run = LETTERS.slice(start, start + 4)
  const hole = 1 + Math.floor(Math.random() * 3)
  const ans = run[hole]
  const shown = run.map((x, i) => (i === hole ? '?' : x)).join(' ')
  return {
    kind: 'abcorder',
    show: { text: shown },
    prompt: '?에 들어갈 글자는?',
    say: `알파벳 노래 순서예요. ${run.map((x, i) => (i === hole ? '무엇' : koName(x))).join(', ')}. 빈칸에 들어갈 글자는?`,
    choices: shuffle([ans, ...shuffle(LETTERS.filter((x) => !run.includes(x))).slice(0, 2)]).map(letterChoice),
    answer: ans,
    reveal: { text: run.join(' '), say: `${run.map(koName).join(', ')}! 빈칸은 ${koName(ans)}${ieyo(koName(ans))}.` },
    revealEn: run.join(', '),
  }
}

// ---------- 영어 낱말: 듣고 그림 찾기 ----------

/** 묶음마다 [영어, 그림, 한국어] (한 문제의 보기는 같은 묶음에서) */
const EN_WORDS: [string, string, string][][] = [
  [['red', '🔴', '빨간색'], ['blue', '🔵', '파란색'], ['yellow', '🟡', '노란색'], ['green', '🟢', '초록색'], ['black', '⚫', '검은색'], ['white', '⚪', '하얀색'], ['purple', '🟣', '보라색'], ['brown', '🟤', '갈색']],
  [['dog', '🐶', '강아지'], ['cat', '🐱', '고양이'], ['rabbit', '🐰', '토끼'], ['bear', '🐻', '곰'], ['elephant', '🐘', '코끼리'], ['lion', '🦁', '사자'], ['monkey', '🐵', '원숭이'], ['pig', '🐷', '돼지'], ['cow', '🐮', '소'], ['frog', '🐸', '개구리'], ['duck', '🦆', '오리'], ['bird', '🐦', '새']],
  [['apple', '🍎', '사과'], ['banana', '🍌', '바나나'], ['strawberry', '🍓', '딸기'], ['grapes', '🍇', '포도'], ['watermelon', '🍉', '수박'], ['peach', '🍑', '복숭아'], ['carrot', '🥕', '당근'], ['bread', '🍞', '빵'], ['milk', '🥛', '우유'], ['egg', '🥚', '달걀']],
  [['eye', '👁️', '눈'], ['nose', '👃', '코'], ['ear', '👂', '귀'], ['mouth', '👄', '입'], ['hand', '✋', '손'], ['foot', '🦶', '발']],
  [['car', '🚗', '자동차'], ['bus', '🚌', '버스'], ['train', '🚂', '기차'], ['airplane', '✈️', '비행기'], ['ship', '🚢', '배'], ['bike', '🚲', '자전거']],
  [['one', '1', '하나'], ['two', '2', '둘'], ['three', '3', '셋'], ['four', '4', '넷'], ['five', '5', '다섯'], ['six', '6', '여섯'], ['seven', '7', '일곱'], ['eight', '8', '여덟'], ['nine', '9', '아홉'], ['ten', '10', '열']],
]

function makeEnWord(): ChoiceQuestion {
  const group = pick(EN_WORDS)
  const [ans, ...others] = shuffle(group).slice(0, 3)
  const [en, mark, ko] = ans
  const isNum = /^\d+$/.test(mark)
  const opt = ([, m, k]: [string, string, string]) => (isNum ? { id: m, text: m, name: k } : { id: m, emoji: m, name: k })
  return {
    kind: 'abcword',
    show: { emoji: '🎧' },
    prompt: isNum ? '잘 듣고 숫자를 찾아요' : '잘 듣고 그림을 찾아요',
    say: isNum ? '영어로 몇일까? 숫자를 찾아요.' : '영어로 무엇일까? 그림을 찾아요.',
    sayEn: `${en}. ${en}.`,
    choices: shuffle([ans, ...others]).map(opt),
    answer: mark,
    reveal: { emoji: isNum ? undefined : mark, text: `${en} = ${ko}`, say: `${ko}${eunNeun(ko)} 영어로 ${en}!` },
    revealEn: en,
  }
}


export function makeAbcRound(kind: AbcKind, count: number): ChoiceQuestion[] {
  if (kind === 'abcorder') return Array.from({ length: count }, makeOrder)
  if (kind === 'abcword') {
    // 같은 낱말이 두 번 나오지 않게
    const out: ChoiceQuestion[] = []
    for (let g = 0; out.length < count && g < 200; g++) {
      const q = makeEnWord()
      if (!out.some((x) => x.answer === q.answer && x.revealEn === q.revealEn)) out.push(q)
    }
    return out
  }
  const letters = shuffle(LETTERS).slice(0, count)
  const make = kind === 'abccase' ? makeCase : kind === 'abcsound' ? makeSound : makeListen
  return letters.map(make)
}
