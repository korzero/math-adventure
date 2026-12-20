// 영어 놀이: 문장 듣기, 영어 한마디, 빈칸 영어, 영어 읽기
import type { Choice, ChoiceQuestion } from '../game/choice'
import { pick, shuffle } from '../game/questions'
import { koName } from './abc'

export type EnKind = 'enphrase' | 'entalk' | 'enfill' | 'enread'

// ---------- 문장 듣기: 색깔 + 물건, 수 + 동물, 할 수 있어요, 좋아해요 ----------

interface Scene {
  en: string
  ko: string
  pic: string
}

const COLORS: [string, string][] = [['red', '빨간'], ['blue', '파란'], ['yellow', '노란'], ['green', '초록'], ['purple', '보라'], ['orange', '주황']]
const COLOR_THINGS: { en: string; ko: string; pics: Record<string, string> }[] = [
  { en: 'heart', ko: '하트', pics: { red: '❤️', blue: '💙', yellow: '💛', green: '💚', purple: '💜', orange: '🧡' } },
  { en: 'book', ko: '책', pics: { red: '📕', blue: '📘', green: '📗', orange: '📙' } },
  { en: 'circle', ko: '동그라미', pics: { red: '🔴', blue: '🔵', yellow: '🟡', green: '🟢', purple: '🟣', orange: '🟠' } },
  { en: 'square', ko: '네모', pics: { red: '🟥', blue: '🟦', yellow: '🟨', green: '🟩', purple: '🟪', orange: '🟧' } },
]
const ANIMALS: [string, string, string][] = [['cat', '🐱', '고양이'], ['dog', '🐶', '강아지'], ['pig', '🐷', '돼지'], ['rabbit', '🐰', '토끼'], ['bear', '🐻', '곰'], ['frog', '🐸', '개구리'], ['duck', '🦆', '오리']]
const COUNTS: [string, string][] = [['one', '한'], ['two', '두'], ['three', '세']]
const CAN: Scene[] = [
  { en: 'I can swim.', ko: '나는 수영할 수 있어요', pic: '🏊' }, { en: 'I can run.', ko: '나는 달릴 수 있어요', pic: '🏃' },
  { en: 'I can sing.', ko: '나는 노래할 수 있어요', pic: '🎤' }, { en: 'I can dance.', ko: '나는 춤출 수 있어요', pic: '💃' },
  { en: 'I can read.', ko: '나는 책을 읽을 수 있어요', pic: '📖' }, { en: 'I can ride a bike.', ko: '나는 자전거를 탈 수 있어요', pic: '🚲' },
  { en: 'I can draw.', ko: '나는 그림을 그릴 수 있어요', pic: '🖍️' },
]
const LIKE: Scene[] = [
  { en: 'I like apples.', ko: '나는 사과를 좋아해요', pic: '🍎' }, { en: 'I like bananas.', ko: '나는 바나나를 좋아해요', pic: '🍌' },
  { en: 'I like ice cream.', ko: '나는 아이스크림을 좋아해요', pic: '🍦' }, { en: 'I like pizza.', ko: '나는 피자를 좋아해요', pic: '🍕' },
  { en: 'I like milk.', ko: '나는 우유를 좋아해요', pic: '🥛' }, { en: 'I like dogs.', ko: '나는 강아지를 좋아해요', pic: '🐶' },
  { en: 'I like robots.', ko: '나는 로봇을 좋아해요', pic: '🤖' }, { en: 'I like flowers.', ko: '나는 꽃을 좋아해요', pic: '🌷' },
]

/** 보기 셋: 앞의 것이 정답. 하나는 색(수)만, 하나는 물건(동물)만 달라서 끝까지 들어야 해요 */
function colorScenes(): Scene[] {
  const [a, b] = shuffle(COLOR_THINGS)
  const both = shuffle(COLORS.filter(([c]) => a.pics[c] && b.pics[c]))
  const scene = (t: typeof a, [en, ko]: [string, string]): Scene => ({ en: `${en === 'orange' ? 'an' : 'a'} ${en} ${t.en}`, ko: `${ko} ${t.ko}`, pic: t.pics[en] })
  return [scene(a, both[0]), scene(a, both[1]), scene(b, both[0])]
}
function countScenes(): Scene[] {
  const [a, b] = shuffle(ANIMALS)
  const [n, m] = shuffle([1, 2, 3])
  const scene = ([en, pic, ko]: [string, string, string], k: number): Scene => ({
    en: `${COUNTS[k - 1][0]} ${en}${k > 1 ? 's' : ''}`,
    ko: `${ko} ${COUNTS[k - 1][1]} 마리`,
    pic: pic.repeat(k),
  })
  return [scene(a, n), scene(a, m), scene(b, n)]
}

function makePhrase(): ChoiceQuestion {
  const type = pick(['color', 'color', 'count', 'count', 'can', 'like'])
  const scenes = type === 'color' ? colorScenes() : type === 'count' ? countScenes() : shuffle(type === 'can' ? CAN : LIKE).slice(0, 3)
  const ans = scenes[0]
  const ask = type === 'can' ? '무엇을 할 수 있다고 했을까?' : type === 'like' ? '무엇을 좋아한다고 했을까?' : '어느 그림일까?'
  return {
    kind: 'enphrase',
    show: { emoji: '🎧' },
    prompt: `잘 듣고, ${ask}`,
    say: ask,
    sayEn: ans.en,
    choices: shuffle(scenes).map((s): Choice => ({ id: s.pic, emoji: s.pic, name: type === 'can' || type === 'like' ? `'${s.ko}'` : s.ko, wide: type === 'count' })),
    answer: ans.pic,
    reveal: { emoji: ans.pic, text: ans.en, say: `${ans.ko}!` },
    revealEn: ans.en,
  }
}

// ---------- 영어 한마디: 언제 하는 말일까 ----------

/** group이 같은 말은 서로 헷갈려서 한 문제에 같이 내지 않아요 */
const TALKS: { en: string; ko: string; pic: string; when: string; group?: string }[] = [
  { en: 'Hello!', ko: '안녕!', pic: '👋', when: '만났을 때', group: 'meet' },
  { en: 'Good morning!', ko: '좋은 아침이에요!', pic: '🌅', when: '아침에', group: 'meet' },
  { en: 'Goodbye!', ko: '잘 가!', pic: '🚌', when: '헤어질 때', group: 'part' },
  { en: 'Good night!', ko: '잘 자!', pic: '🌙', when: '잠잘 때', group: 'part' },
  { en: 'Thank you!', ko: '고마워!', pic: '🎁', when: '고마울 때' },
  { en: "I'm sorry.", ko: '미안해.', pic: '🙇', when: '미안할 때' },
  { en: 'Happy birthday!', ko: '생일 축하해!', pic: '🎂', when: '생일에' },
  { en: "I'm hungry.", ko: '배고파요.', pic: '🍽️', when: '배고플 때' },
  { en: "I'm thirsty.", ko: '목말라요.', pic: '🥤', when: '목마를 때' },
  { en: 'Help me, please!', ko: '도와주세요!', pic: '🆘', when: '도움이 필요할 때' },
  { en: "Let's play!", ko: '같이 놀자!', pic: '🛝', when: '같이 놀고 싶을 때' },
  { en: 'I love you!', ko: '사랑해!', pic: '❤️', when: '사랑한다고 할 때' },
  { en: 'Wash your hands.', ko: '손을 씻어요.', pic: '🧼', when: '손 씻을 때' },
  { en: 'Be careful!', ko: '조심해!', pic: '⚠️', when: '위험할 때', group: 'danger' },
]

function makeTalk(): ChoiceQuestion {
  const ans = pick(TALKS)
  const picked = [ans]
  for (const t of shuffle(TALKS)) {
    if (picked.length === 3) break
    if (!picked.some((p) => p === t || (p.group && p.group === t.group))) picked.push(t)
  }
  return {
    kind: 'entalk',
    show: { emoji: '💬' },
    prompt: '잘 듣고, 언제 하는 말일까?',
    say: '언제 하는 말일까?',
    sayEn: ans.en,
    choices: shuffle(picked).map((t) => ({ id: t.when, emoji: t.pic, text: t.when, name: `'${t.when}'` })),
    answer: ans.when,
    reveal: { emoji: ans.pic, text: ans.en, say: `${ans.ko} 우리도 따라 말해 봐요.` },
    revealEn: ans.en,
  }
}

// ---------- 짧은 낱말: 빈칸 채우기, 읽기 ----------

const SHORT: [string, string, string][] = [
  ['cat', '🐱', '고양이'], ['dog', '🐶', '강아지'], ['pig', '🐷', '돼지'], ['fox', '🦊', '여우'], ['hen', '🐔', '닭'], ['cow', '🐮', '소'], ['bat', '🦇', '박쥐'],
  ['ant', '🐜', '개미'], ['sun', '☀️', '해'], ['hat', '🎩', '모자'], ['bus', '🚌', '버스'], ['bed', '🛏️', '침대'], ['cup', '🥤', '컵'], ['box', '📦', '상자'],
  ['bag', '🎒', '가방'], ['map', '🗺️', '지도'], ['pen', '🖊️', '펜'], ['leg', '🦵', '다리'],
]
const VOWELS = 'aeiou'.split('')
const CONSONANTS = 'bcdfghlmnprstw'.split('')
/** 소리가 비슷해서 보기에 같이 두지 않는 글자 */
const SOUND_LIKE: Record<string, string> = { c: 's', s: 'c', b: 'p', p: 'b', d: 't', t: 'd', m: 'n', n: 'm', f: 'p', l: 'r', r: 'l' }

function makeFill(): ChoiceQuestion {
  const [en, emoji, ko] = pick(SHORT)
  // 첫소리를 가장 자주 (처음 읽기는 첫소리부터)
  const hole = pick([0, 0, 0, 1, 2])
  const ans = en[hole]
  const pool = (VOWELS.includes(ans) ? VOWELS : CONSONANTS).filter((l) => l !== ans && SOUND_LIKE[ans] !== l)
  return {
    kind: 'enfill',
    show: { emoji, parts: [...en].map((l, i) => (i === hole ? '?' : l)) },
    prompt: '잘 듣고, 빈칸에 들어갈 글자는?',
    say: `${ko}! 빈칸에 어떤 글자가 들어갈까?`,
    sayEn: `${en}. ${en}.`,
    choices: shuffle([ans, ...shuffle(pool).slice(0, 2)]).map((l) => ({ id: l, text: l, name: koName(l) })),
    answer: ans,
    reveal: { say: `${[...en].map(koName).join(', ')}. ${ko}!` },
    revealEn: en,
  }
}

function makeRead(): ChoiceQuestion {
  const ans = pick(SHORT)
  const picked = [ans]
  // 첫 글자가 모두 다르게: 첫소리만 알아도 풀 수 있어요
  for (const w of shuffle(SHORT)) if (picked.length < 3 && !picked.some((p) => p[0][0] === w[0][0])) picked.push(w)
  const [en, emoji, ko] = ans
  return {
    kind: 'enread',
    show: { text: en },
    prompt: '읽고 그림을 찾아요',
    say: `${koName(en[0])}로 시작하는 낱말이에요. 읽고, 맞는 그림을 찾아요.`,
    choices: shuffle(picked).map(([, e, k]) => ({ id: e, emoji: e, name: k })),
    answer: emoji,
    reveal: { emoji, text: `${en} = ${ko}`, say: `${ko}!` },
    revealEn: `${en}. ${en}.`,
  }
}

const EN_MAKERS: Record<EnKind, () => ChoiceQuestion> = { enphrase: makePhrase, entalk: makeTalk, enfill: makeFill, enread: makeRead }
export const isEnKind = (kind: string): kind is EnKind => kind in EN_MAKERS

export function makeEnRound(kind: EnKind, count: number): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const key = (q: ChoiceQuestion) => q.revealEn
  for (let g = 0; out.length < count && g < 300; g++) {
    const q = EN_MAKERS[kind]()
    if (!out.some((x) => key(x) === key(q))) out.push(q)
  }
  return out
}
