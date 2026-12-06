// 한글 놀이 더: 흉내 내는 말, 끝말잇기, 어려운 모음(ㅘ·ㅢ…), 받아쓰기·이야기 순서 자료
import type { Choice, ChoiceQuestion } from '../game/choice'
import { eulReul, hasBatchim } from '../game/korean'
import { pick, shuffle } from '../game/questions'
import { BATCHIM_WORDS, compose, decompose, euro, vowelSound, WORDS, type Word } from './hangul'

const W = (word: string, emoji: string): Word => ({ word, emoji })
const waGwa = (w: string) => (hasBatchim(w) ? '과' : '와')

// ---------- 흉내 내는 말 ----------

/** what: 누가·무엇이, how: 어떻게 하는지 (강아지가 멍멍 짖어요) */
export const MIMICS: { word: string; emoji: string; line: string }[] = [
  { word: '멍멍', emoji: '🐶', line: '강아지가 멍멍 짖어요' },
  { word: '야옹', emoji: '🐱', line: '고양이가 야옹 울어요' },
  { word: '꿀꿀', emoji: '🐷', line: '돼지가 꿀꿀' },
  { word: '꽥꽥', emoji: '🦆', line: '오리가 꽥꽥' },
  { word: '개굴개굴', emoji: '🐸', line: '개구리가 개굴개굴 울어요' },
  { word: '음매', emoji: '🐮', line: '소가 음매 울어요' },
  { word: '깡충깡충', emoji: '🐰', line: '토끼가 깡충깡충 뛰어요' },
  { word: '엉금엉금', emoji: '🐢', line: '거북이가 엉금엉금 기어가요' },
  { word: '뒤뚱뒤뚱', emoji: '🐧', line: '펭귄이 뒤뚱뒤뚱 걸어요' },
  { word: '훨훨', emoji: '🦋', line: '나비가 훨훨 날아요' },
  { word: '반짝반짝', emoji: '⭐', line: '별이 반짝반짝 빛나요' },
  { word: '주룩주룩', emoji: '🌧️', line: '비가 주룩주룩 내려요' },
  { word: '쿨쿨', emoji: '😴', line: '쿨쿨 잠을 자요' },
  { word: '부릉부릉', emoji: '🚗', line: '자동차가 부릉부릉' },
  { word: '칙칙폭폭', emoji: '🚂', line: '기차가 칙칙폭폭 달려요' },
  { word: '째깍째깍', emoji: '⏰', line: '시계가 째깍째깍' },
  { word: '데굴데굴', emoji: '⚽', line: '공이 데굴데굴 굴러가요' },
  { word: '보글보글', emoji: '🍲', line: '찌개가 보글보글 끓어요' },
  { word: '똑똑', emoji: '🚪', line: '문을 똑똑 두드려요' },
  { word: '펄펄', emoji: '❄️', line: '눈이 펄펄 내려요' },
  { word: '엉엉', emoji: '😭', line: '엉엉 울어요' },
  { word: '깔깔', emoji: '😆', line: '깔깔 웃어요' },
  { word: '살랑살랑', emoji: '🍃', line: '바람이 살랑살랑 불어요' },
  { word: '어흥', emoji: '🦁', line: '사자가 어흥' },
]

function makeMimic(i: number, toPicture: boolean): ChoiceQuestion {
  const m = MIMICS[i]
  const dis = shuffle(MIMICS.filter((_, k) => k !== i)).slice(0, 2)
  if (toPicture)
    return {
      kind: 'mimic',
      show: { text: m.word },
      prompt: `'${m.word}'${waGwa(m.word)} 어울리는 그림을 골라요.`,
      say: '흉내 내는 말을 읽고 어울리는 그림을 골라요.',
      choices: shuffle([m, ...dis]).map((x) => ({ id: x.word, emoji: x.emoji, name: x.line })),
      answer: m.word,
      reveal: { emoji: m.emoji, say: `${m.line}!` },
    }
  return {
    kind: 'mimic',
    show: { emoji: m.emoji },
    prompt: '그림과 어울리는 흉내 내는 말을 골라요.',
    say: '그림을 보고 어울리는 흉내 내는 말을 골라요.',
    choices: shuffle([m, ...dis]).map((x) => ({ id: x.word, text: x.word, name: x.word })),
    answer: m.word,
    reveal: { text: m.word, say: `${m.line}!` },
  }
}

// ---------- 끝말잇기 ----------

/** [앞 낱말, 이어지는 낱말] */
export const CHAINS: [Word, Word][] = [
  [W('사과', '🍎'), W('과자', '🍪')],
  [W('과자', '🍪'), W('자동차', '🚗')],
  [W('바나나', '🍌'), W('나비', '🦋')],
  [W('나비', '🦋'), W('비행기', '✈️')],
  [W('비행기', '✈️'), W('기린', '🦒')],
  [W('비누', '🧼'), W('누나', '👧')],
  [W('누나', '👧'), W('나무', '🌳')],
  [W('나무', '🌳'), W('무지개', '🌈')],
  [W('무지개', '🌈'), W('개미', '🐜')],
  [W('모자', '🧢'), W('자전거', '🚲')],
  [W('자전거', '🚲'), W('거북이', '🐢')],
  [W('거북이', '🐢'), W('이빨', '🦷')],
  [W('오이', '🥒'), W('이빨', '🦷')],
  [W('포도', '🍇'), W('도토리', '🌰')],
  [W('도토리', '🌰'), W('리본', '🎀')],
  [W('오리', '🦆'), W('리본', '🎀')],
  [W('수박', '🍉'), W('박쥐', '🦇')],
  [W('박쥐', '🦇'), W('쥐', '🐭')],
  [W('주사', '💉'), W('사과', '🍎')],
  [W('소라', '🐚'), W('라면', '🍜')],
  [W('버스', '🚌'), W('스키', '🎿')],
  [W('스키', '🎿'), W('키위', '🥝')],
  [W('사자', '🦁'), W('자석', '🧲')],
  [W('아기', '👶'), W('기차', '🚂')],
  [W('기차', '🚂'), W('차표', '🎫')],
  [W('하마', '🦛'), W('마늘', '🧄')],
  [W('시계', '⏰'), W('계단', '🪜')],
  [W('가방', '🎒'), W('방울', '🔔')],
  [W('우산', '☂️'), W('산타', '🎅')],
  [W('바다', '🌊'), W('다리', '🌉')],
]
const CHAIN_WORDS = [...new Map(CHAINS.flat().map((w) => [w.word, w])).values()]

function makeChain(i: number): ChoiceQuestion {
  const [from, to] = CHAINS[i]
  const last = from.word[from.word.length - 1]
  // 첫 글자가 같은 낱말(사과 → 사자)은 헷갈리기 쉬워서 먼저 보기로
  const wrong = CHAIN_WORDS.filter((w) => w.word[0] !== last && w.word !== from.word)
  const sameFirst = wrong.filter((w) => w.word[0] === from.word[0])
  const dis = [...shuffle(sameFirst).slice(0, 1), ...shuffle(wrong.filter((w) => !sameFirst.includes(w)))].slice(0, 2)
  const card = (w: Word): Choice => ({ id: w.word, emoji: w.emoji, text: w.word, name: w.word })
  return {
    kind: 'chain',
    show: { emoji: from.emoji, parts: [from.word, '→', `${last}?`] },
    prompt: `끝말잇기! '${last}'${euro(last)} 시작하는 낱말은?`,
    say: `${from.word}! 끝 글자 ${last}${euro(last)} 시작하는 낱말은 무엇일까?`,
    choices: shuffle([to, ...dis]).map(card),
    answer: to.word,
    reveal: { emoji: to.emoji, text: to.word, say: `${from.word}, ${to.word}! ${last}${euro(last)} 이어졌어요.` },
  }
}

// ---------- 어려운 모음 ----------

/** 모음 합치기: ㅘ = ㅗ + ㅏ */
const MADE_OF: Record<string, [string, string]> = {
  ㅘ: ['ㅗ', 'ㅏ'], ㅝ: ['ㅜ', 'ㅓ'], ㅢ: ['ㅡ', 'ㅣ'], ㅟ: ['ㅜ', 'ㅣ'], ㅚ: ['ㅗ', 'ㅣ'],
  ㅐ: ['ㅏ', 'ㅣ'], ㅔ: ['ㅓ', 'ㅣ'], ㅙ: ['ㅗ', 'ㅐ'], ㅖ: ['ㅕ', 'ㅣ'],
}
/** 헷갈리기 쉬운 모음 */
const VOWEL_CONFUSE: Record<string, string[]> = {
  ㅘ: ['ㅝ', 'ㅗ', 'ㅏ'], ㅝ: ['ㅘ', 'ㅜ', 'ㅓ'], ㅢ: ['ㅚ', 'ㅟ', 'ㅡ'], ㅟ: ['ㅚ', 'ㅢ', 'ㅜ'], ㅚ: ['ㅟ', 'ㅙ', 'ㅢ'],
  ㅐ: ['ㅔ', 'ㅏ'], ㅔ: ['ㅐ', 'ㅓ'], ㅙ: ['ㅚ', 'ㅐ'], ㅖ: ['ㅕ', 'ㅔ'],
}
/** 낱말과 어려운 모음이 든 글자 자리 */
export const DIPH_WORDS: { w: Word; at: number }[] = [
  { w: W('사과', '🍎'), at: 1 }, { w: W('과자', '🍪'), at: 0 }, { w: W('원숭이', '🐵'), at: 0 },
  { w: W('병원', '🏥'), at: 1 }, { w: W('의자', '🪑'), at: 0 }, { w: W('개미', '🐜'), at: 0 },
  { w: W('배', '⛵'), at: 0 }, { w: W('게', '🦀'), at: 0 }, { w: W('돼지', '🐷'), at: 0 },
  { w: W('귀', '👂'), at: 0 }, { w: W('쥐', '🐭'), at: 0 }, { w: W('가위', '✂️'), at: 1 },
  { w: W('시계', '⏰'), at: 1 }, { w: W('외계인', '👽'), at: 0 }, { w: W('열쇠', '🔑'), at: 1 },
  { w: W('왕관', '👑'), at: 0 }, { w: W('해', '☀️'), at: 0 }, { w: W('새', '🐦'), at: 0 },
  { w: W('바퀴', '🛞'), at: 1 }, { w: W('화분', '🪴'), at: 0 }, { w: W('회오리', '🌪️'), at: 0 },
]
/** 소리로 또렷하게 구별되는 모음만 듣기 문제로 */
const LISTEN_VOWELS = ['ㅘ', 'ㅝ', 'ㅢ', 'ㅟ']
const LISTEN_POOL = ['ㅘ', 'ㅝ', 'ㅢ', 'ㅟ', 'ㅗ', 'ㅜ', 'ㅡ']

function madeSay(v: string): string {
  const p = MADE_OF[v]
  if (!p) return ''
  const a = vowelSound(p[0])
  const b = vowelSound(p[1])
  return ` ${a}${waGwa(a)} ${b}${eulReul(b)} 합치면 ${vowelSound(v)}!`
}

function makeDiph(i: number): ChoiceQuestion {
  const { w, at } = DIPH_WORDS[i]
  const ch = w.word[at]
  const d = decompose(ch)!
  const v = d.jung
  // ㅢ는 ㅇ 말고는 거의 쓰지 않아 낯선 글자(즤)가 되므로 보기에서 빼요
  const pool = (VOWEL_CONFUSE[v] ?? []).filter((x) => x !== 'ㅢ' || d.cho === 'ㅇ')
  const dis = shuffle(pool).slice(0, 2).map((x) => compose(d.cho, x, d.jong))
  return {
    kind: 'diphthong',
    show: { emoji: w.emoji, parts: [...w.word].map((c, k) => (k === at ? '?' : c)) },
    prompt: '빈칸에 들어갈 글자를 골라요.',
    say: `${w.word}! 빈칸에 들어갈 글자는 무엇일까?`,
    choices: shuffle([ch, ...dis]).map((s) => ({ id: s, text: s, name: s })),
    answer: ch,
    reveal: { text: w.word, say: `${ch}! ${w.word.length > 1 ? `${w.word}의 ` : ''}${ch}에는 ${v} 모음이 있어요.${madeSay(v)}` },
  }
}

function makeDiphListen(v: string): ChoiceQuestion {
  const sound = vowelSound(v)
  const dis = shuffle(LISTEN_POOL.filter((x) => x !== v && MADE_OF[v]?.[0] !== x)).slice(0, 2)
  const ex = DIPH_WORDS.find((x) => decompose(x.w.word[x.at])?.jung === v)
  return {
    kind: 'diphthong',
    show: { listen: true },
    prompt: '잘 듣고 맞는 모음을 골라요.',
    say: `${sound}! ${sound} 소리가 나는 모음을 찾아요.`,
    choices: shuffle([v, ...dis]).map((x) => ({ id: x, text: x, name: vowelSound(x) })),
    answer: v,
    reveal: { emoji: ex?.w.emoji, text: v, say: `${sound}!${madeSay(v)}${ex && ex.w.word.length > 1 ? ` ${ex.w.word}의 ${ex.w.word[ex.at]}` : ''}` },
  }
}

export type MoreHangulKind = 'mimic' | 'chain' | 'diphthong'

export function makeMoreHangulRound(kind: MoreHangulKind, count: number): ChoiceQuestion[] {
  const fill = (n: number) => {
    const idx = shuffle(Array.from({ length: n }, (_, i) => i))
    while (idx.length < count) idx.push(Math.floor(Math.random() * n))
    return idx.slice(0, count)
  }
  if (kind === 'mimic') return fill(MIMICS.length).map((i) => makeMimic(i, Math.random() < 0.5))
  if (kind === 'chain') return fill(CHAINS.length).map(makeChain)
  // 어려운 모음: 빈칸 글자 대부분, 듣기는 한 판에 두세 개
  const listen = shuffle(LISTEN_VOWELS).slice(0, Math.min(3, Math.floor(count / 3)))
  const blanks = fill(DIPH_WORDS.length).slice(0, count - listen.length).map(makeDiph)
  return shuffle([...blanks, ...listen.map(makeDiphListen)])
}

// ---------- 받아쓰기 ----------

export interface Dictation {
  word: Word
  tiles: string[] // 누를 글자 (낱말 글자 + 헷갈리는 글자)
}

const BASIC_V = ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ']
const SIMPLE_C = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

/** 글자 하나와 모음이나 자음 하나만 다른 글자 */
function lookAlike(ch: string): string[] {
  const d = decompose(ch)
  if (!d) return []
  const out: string[] = []
  for (const v of BASIC_V) if (v !== d.jung) out.push(compose(d.cho, v, d.jong))
  // 자음 바꾸기는 기본 모음일 때만 (계 → 뎨처럼 낯선 글자가 되지 않게)
  if (BASIC_V.includes(d.jung)) for (const c of SIMPLE_C) if (c !== d.cho) out.push(compose(c, d.jung, d.jong))
  if (d.jong) out.push(compose(d.cho, d.jung)) // 받침 빠뜨리기
  return out
}

export function makeDictationRound(count: number): Dictation[] {
  // 받침 없는 두 글자 낱말부터, 뒤로 갈수록 받침 있는 낱말·세 글자 낱말
  const hasJong = (w: string) => [...w].some((c) => (decompose(c)?.jong ?? 0) > 0)
  const easy = shuffle(WORDS.filter((w) => w.word.length === 2 && !hasJong(w.word)))
  const hardAll = [...WORDS.filter((w) => w.word.length === 3 || hasJong(w.word)), ...BATCHIM_WORDS]
  const hard = shuffle([...new Map(hardAll.map((w) => [w.word, w])).values()])
  const half = Math.ceil(count / 2)
  const words = [...easy.slice(0, half), ...hard.filter((w) => !easy.includes(w)).slice(0, count - half)]
  return words.map((word) => {
    const chars = [...word.word]
    const extra: string[] = []
    for (const ch of shuffle(chars)) {
      const alike = shuffle(lookAlike(ch)).filter((x) => !chars.includes(x) && !extra.includes(x))
      if (alike.length) extra.push(alike[0])
      if (extra.length >= 3) break
    }
    while (extra.length < 3) {
      const x = pick(WORDS).word[0]
      if (!chars.includes(x) && !extra.includes(x)) extra.push(x)
    }
    return { word, tiles: shuffle([...chars, ...extra]) }
  })
}

// ---------- 이야기 순서 ----------

export interface Story {
  title: string
  intro?: string // 처음 읽어 줄 말 (없으면 '○○ 이야기!')
  steps: { emoji: string; say: string }[]
}

export const STORIES: Story[] = [
  { title: '병아리', steps: [
    { emoji: '🥚', say: '알이 있어요' }, { emoji: '🐣', say: '알이 톡톡 깨졌어요' },
    { emoji: '🐥', say: '병아리가 나왔어요' }, { emoji: '🐔', say: '닭이 되었어요' },
  ] },
  { title: '나무', steps: [
    { emoji: '🌰', say: '씨앗을 심어요' }, { emoji: '🌱', say: '싹이 났어요' },
    { emoji: '🌳', say: '나무가 자랐어요' }, { emoji: '🍎', say: '사과가 열렸어요' },
  ] },
  { title: '아침', steps: [
    { emoji: '😴', say: '쿨쿨 자요' }, { emoji: '⏰', say: '알람이 울려요' },
    { emoji: '🪥', say: '이를 닦아요' }, { emoji: '🎒', say: '유치원에 가요' },
  ] },
  { title: '눈사람', steps: [
    { emoji: '❄️', say: '눈이 펄펄 와요' }, { emoji: '⛄', say: '눈사람을 만들어요' },
    { emoji: '☀️', say: '해가 쨍쨍 났어요' }, { emoji: '💧', say: '눈사람이 녹았어요' },
  ] },
  { title: '자라요', steps: [
    { emoji: '👶', say: '아기예요' }, { emoji: '🧒', say: '어린이가 되었어요' },
    { emoji: '🧑', say: '어른이 되었어요' }, { emoji: '🧓', say: '할아버지가 되었어요' },
  ] },
  { title: '비 온 뒤', steps: [
    { emoji: '☁️', say: '구름이 몰려와요' }, { emoji: '🌧️', say: '비가 주룩주룩 와요' },
    { emoji: '🌈', say: '비가 그치고 무지개가 떴어요' },
  ] },
  { title: '나비', steps: [
    { emoji: '🥚', say: '나뭇잎에 작은 알이 있어요' }, { emoji: '🐛', say: '애벌레가 나왔어요' },
    { emoji: '🦋', say: '나비가 되어 훨훨 날아요' },
  ] },
  { title: '하루', steps: [
    { emoji: '🌅', say: '아침에 해가 떠요' }, { emoji: '☀️', say: '한낮에는 해가 높이 있어요' },
    { emoji: '🌇', say: '저녁에 해가 져요' }, { emoji: '🌙', say: '밤에는 달이 떠요' },
  ] },
  { title: '그림 그리기', steps: [
    { emoji: '📄', say: '종이를 꺼내요' }, { emoji: '✏️', say: '연필로 그려요' },
    { emoji: '🖍️', say: '크레파스로 색칠해요' }, { emoji: '🖼️', say: '그림을 걸어요' },
  ] },
  { title: '라면', steps: [
    { emoji: '🔥', say: '물을 끓여요' }, { emoji: '🍜', say: '라면을 넣어요' }, { emoji: '😋', say: '후후 불어 먹어요' },
  ] },
  { title: '생일', steps: [
    { emoji: '🎂', say: '케이크를 꺼내요' }, { emoji: '🕯️', say: '촛불을 켜요' },
    { emoji: '🎵', say: '생일 노래를 불러요' }, { emoji: '🎁', say: '선물을 열어요' },
  ] },
  { title: '꽃', steps: [
    { emoji: '🌱', say: '싹이 났어요' }, { emoji: '🌷', say: '꽃이 피었어요' }, { emoji: '🐝', say: '벌이 꿀을 먹으러 왔어요' },
  ] },
]

export function storyRound(count: number): Story[] {
  return shuffle(STORIES).slice(0, Math.min(count, 5))
}
