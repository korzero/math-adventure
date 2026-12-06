// 생각 놀이 더: 몇째일까, 위치와 방향, 수 읽기(하나·둘과 일·이), 분류하기, 입체 모양
import type { Choice, ChoiceQuestion } from '../game/choice'
import { countWord, hasBatchim, iGa, ieyo, nativeNum } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'

type Thing = { emoji: string; name: string }
const T = (emoji: string, name: string): Thing => ({ emoji, name })
const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')
const pic = (x: Thing): Choice => ({ id: x.emoji, emoji: x.emoji, name: x.name })
const word = (text: string): Choice => ({ id: text, text, name: text })

/** 여러 번 만들어 겹치지 않는 문제로 한 판 채우기 */
function unique(count: number, make: () => ChoiceQuestion): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 300; g++) {
    const q = make()
    const key = q.say + q.answer
    if (seen.has(key) && g < 200) continue
    seen.add(key)
    out.push(q)
  }
  return out
}

// ---------- 몇째일까 ----------

const LINE_FRIENDS = [
  T('🐶', '강아지'), T('🐱', '고양이'), T('🐰', '토끼'), T('🐻', '곰'), T('🐷', '돼지'),
  T('🐸', '개구리'), T('🐵', '원숭이'), T('🦊', '여우'), T('🐼', '판다'), T('🐯', '호랑이'),
]
const ORD = ['', '첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째']

function makeOrdinal(): ChoiceQuestion {
  const len = rand(4, 5)
  const items = shuffle(LINE_FRIENDS).slice(0, len)
  const fromLeft = Math.random() < 0.65
  const side = fromLeft ? '왼쪽' : '오른쪽'
  const k = rand(1, len) // 몇째 (1부터)
  const idx = fromLeft ? k - 1 : len - k
  const ans = items[idx]
  const line = { items: items.map((x) => x.emoji), fromLeft, mark: idx }
  if (Math.random() < 0.5) {
    // 왼쪽에서 셋째는 누구? (헷갈리기 쉬운 바로 옆 친구들이 보기)
    const near = [idx - 1, idx + 1].filter((i) => i >= 0 && i < len).map((i) => items[i])
    const rest = items.filter((x) => x !== ans && !near.includes(x))
    const dis = [...near, ...shuffle(rest)].slice(0, 2)
    return {
      kind: 'ordinal',
      show: { line },
      prompt: `${side}에서 ${ORD[k]}에 있는 친구는 누구일까요?`,
      say: `${side}에서부터 세어 봐요. ${ORD[k]}에 있는 친구는 누구일까?`,
      choices: shuffle([ans, ...dis]).map(pic),
      answer: ans.emoji,
      reveal: { emoji: ans.emoji, say: `${ORD.slice(1, k + 1).join(', ')}! ${side}에서 ${ORD[k]}는 ${ans.name}${ieyo(ans.name)}.` },
    }
  }
  // 토끼는 왼쪽에서 몇째?
  const cands = [k - 1, k + 1, k + 2, k - 2].filter((x) => x >= 1 && x <= len)
  const dis = [cands[0], ...shuffle(cands.slice(1))].slice(0, 2)
  return {
    kind: 'ordinal',
    show: { line: { ...line, ask: idx } },
    prompt: `${ans.name}${eunNeunW(ans.name)} ${side}에서 몇째일까요?`,
    say: `${ans.name}${eunNeunW(ans.name)} ${side}에서 몇째일까?`,
    choices: shuffle([k, ...dis]).map((x) => word(ORD[x])),
    answer: ORD[k],
    reveal: { text: ORD[k], say: `${ORD.slice(1, k + 1).join(', ')}! ${ans.name}${eunNeunW(ans.name)} ${side}에서 ${ORD[k]}예요.` },
  }
}

// ---------- 위치와 방향 ----------

const ROOM_THINGS = [
  T('🍎', '사과'), T('⚽', '공'), T('🎈', '풍선'), T('🌸', '꽃'), T('⭐', '별'), T('🚗', '자동차'),
  T('🎁', '선물'), T('🍌', '바나나'), T('🧸', '곰 인형'), T('🍦', '아이스크림'), T('🐟', '물고기'), T('🌳', '나무'),
]
const CENTERS = [T('🐻', '곰'), T('🐰', '토끼'), T('🐱', '고양이'), T('🐶', '강아지'), T('🐧', '펭귄')]
/** 3×3 칸에서 가운데(4) 기준 위·아래·왼쪽·오른쪽 칸 */
const DIRS = [
  { word: '위', cell: 1, opp: '아래' },
  { word: '아래', cell: 7, opp: '위' },
  { word: '왼쪽', cell: 3, opp: '오른쪽' },
  { word: '오른쪽', cell: 5, opp: '왼쪽' },
]

function makePosition(): ChoiceQuestion {
  const center = pick(CENTERS)
  const things = shuffle(ROOM_THINGS).slice(0, 4)
  const grid = Array(9).fill('')
  grid[4] = center.emoji
  DIRS.forEach((d, i) => (grid[d.cell] = things[i].emoji))
  const di = rand(0, 3)
  const d = DIRS[di]
  const ans = things[di]
  if (Math.random() < 0.55) {
    // 곰의 왼쪽에 있는 것은? (반대쪽에 있는 것을 꼭 보기로: 왼쪽·오른쪽 헷갈림)
    const opp = things[DIRS.findIndex((x) => x.word === d.opp)]
    const other = pick(things.filter((x) => x !== ans && x !== opp))
    return {
      kind: 'position',
      show: { grid, gridMark: d.cell },
      prompt: `${center.name}의 ${d.word}에 있는 것은 무엇일까요?`,
      say: `${center.name}의 ${d.word}에 있는 것은 무엇일까?`,
      choices: shuffle([ans, opp, other]).map(pic),
      answer: ans.emoji,
      reveal: { say: `${ans.name}! ${ans.name}${eunNeunW(ans.name)} ${center.name}의 ${d.word}에 있어요.` },
    }
  }
  // 사과는 곰의 어느 쪽에 있을까?
  const other = pick(DIRS.filter((x) => x !== d && x.word !== d.opp))
  const words = shuffle([d.word, d.opp, other.word])
  return {
    kind: 'position',
    show: { grid, gridMark: d.cell },
    prompt: `${ans.name}${eunNeunW(ans.name)} ${center.name}의 어느 쪽에 있을까요?`,
    say: `${ans.name}${eunNeunW(ans.name)} ${center.name}의 어느 쪽에 있을까?`,
    choices: words.map(word),
    answer: d.word,
    reveal: { text: d.word, say: `${d.word}! ${ans.name}${eunNeunW(ans.name)} ${center.name}의 ${d.word}에 있어요.` },
  }
}

// ---------- 수 읽기: 하나·둘(세 개)과 일·이(삼 층) ----------

const SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
const sino = (n: number) => (n >= 10 ? (n >= 20 ? SINO[Math.floor(n / 10)] : '') + '십' + SINO[n % 10] : SINO[n])
const NATIVE_ALONE: Record<number, string> = { 10: '열' }
const native = (n: number) => NATIVE_ALONE[n] ?? nativeNum(n)

/** native: 하나·둘로 읽는 것, glue: 숫자와 단위를 붙여 읽는 것(삼월) */
const READ_UNITS: { unit: string; emoji: string; native: boolean; nums: number[]; what: string; glue?: boolean }[] = [
  { unit: '개', emoji: '🍎', native: true, nums: [2, 3, 4, 5, 6, 7, 8], what: '사과' },
  { unit: '마리', emoji: '🐶', native: true, nums: [2, 3, 4, 5, 6, 7], what: '강아지' },
  { unit: '명', emoji: '🧒', native: true, nums: [2, 3, 4, 5, 6, 8], what: '어린이' },
  { unit: '살', emoji: '🎂', native: true, nums: [3, 4, 5, 6, 7, 8, 9], what: '나이' },
  { unit: '시', emoji: '⏰', native: true, nums: [1, 2, 3, 4, 5, 7, 8, 9, 10], what: '시계' },
  { unit: '권', emoji: '📚', native: true, nums: [2, 3, 4, 5, 6], what: '책' },
  { unit: '층', emoji: '🏢', native: false, nums: [2, 3, 4, 5, 7, 8, 9], what: '엘리베이터' },
  { unit: '월', emoji: '🗓️', native: false, nums: [1, 2, 3, 4, 5, 7, 8, 9, 11, 12], what: '달력', glue: true },
  { unit: '분', emoji: '⏱️', native: false, nums: [5, 10, 20, 30], what: '시간' },
  { unit: '원', emoji: '🪙', native: false, nums: [10, 50], what: '동전' },
  { unit: '학년', emoji: '🎒', native: false, nums: [1, 2, 3, 4, 5], what: '학교' },
]

function makeNumRead(): ChoiceQuestion {
  const u = pick(READ_UNITS)
  const n = pick(u.nums)
  const sep = u.glue ? '' : ' '
  const nat = `${native(n)}${sep}${u.unit}`
  const sin = `${sino(n)}${sep}${u.unit}`
  const ans = u.native ? nat : sin
  const why = u.native ? `${u.unit}${eunNeunW(u.unit)} 하나, 둘, 셋으로 읽어요` : `${u.unit}${eunNeunW(u.unit)} 일, 이, 삼으로 읽어요`
  return {
    kind: 'numread',
    show: { emoji: u.emoji, text: `${n}${u.unit}` },
    prompt: `'${n}${u.unit}', 어떻게 읽을까요?`,
    say: '숫자와 붙은 말을 잘 보고, 어떻게 읽을지 골라요.',
    choices: shuffle([nat, sin]).map(word),
    answer: ans,
    reveal: { text: ans, say: `${ans}! ${why}.` },
  }
}

// ---------- 분류하기 ----------

const GROUPS: { name: string; items: Thing[] }[] = [
  { name: '과일', items: [T('🍎', '사과'), T('🍌', '바나나'), T('🍇', '포도'), T('🍓', '딸기'), T('🍊', '귤'), T('🍉', '수박')] },
  { name: '동물', items: [T('🐶', '강아지'), T('🐱', '고양이'), T('🐰', '토끼'), T('🐻', '곰'), T('🐸', '개구리'), T('🐷', '돼지')] },
  { name: '탈것', items: [T('🚗', '자동차'), T('🚌', '버스'), T('🚂', '기차'), T('✈️', '비행기'), T('🚲', '자전거'), T('⛵', '배')] },
  { name: '옷', items: [T('👕', '티셔츠'), T('👖', '바지'), T('🧦', '양말'), T('🧢', '모자'), T('👗', '원피스'), T('🧤', '장갑')] },
  { name: '채소', items: [T('🥕', '당근'), T('🥒', '오이'), T('🌽', '옥수수'), T('🥦', '브로콜리'), T('🍅', '토마토'), T('🧅', '양파')] },
]

function makeSort(): ChoiceQuestion {
  const r = Math.random()
  if (r < 0.3) {
    // 다른 무리 찾기: 과일 셋 + 동물 하나
    const [g, h] = shuffle(GROUPS).slice(0, 2)
    const same = shuffle(g.items).slice(0, 3)
    const odd = pick(h.items)
    return {
      kind: 'sort',
      show: { emoji: '🧺', text: `${g.name} 바구니` },
      prompt: `${g.name}${iGa(g.name)} 아닌 것을 골라요.`,
      say: `${g.name} 바구니에 넣을 수 없는 것은 무엇일까?`,
      choices: shuffle([...same, odd]).map(pic),
      answer: odd.emoji,
      reveal: { emoji: odd.emoji, say: `${same.map((x) => x.name).join(', ')}${eunNeunW(same[2].name)} ${g.name}! ${odd.name}${eunNeunW(odd.name)} ${h.name}${ieyo(h.name)}.` },
    }
  }
  // 세 가지를 섞어 놓고 세기
  const g = pick(GROUPS)
  const kinds = shuffle(g.items).slice(0, 3)
  const counts = shuffle([1, 2, 3, 4, 5]).slice(0, 3)
  const pile = shuffle(kinds.flatMap((k, i) => Array(counts[i]).fill(k.emoji)))
  const tally = kinds.map((k, i) => ({ emoji: k.emoji, count: counts[i] }))
  // 탈것·동물·과일이 섞여 단위(대·마리·개)가 다르니 하나·둘로 세요
  const tallySay = kinds.map((k, i) => `${k.name} ${countWord(counts[i])}`).join(', ')
  if (r < 0.65) {
    const most = Math.random() < 0.6
    const target = most ? Math.max(...counts) : Math.min(...counts)
    const ans = kinds[counts.indexOf(target)]
    const word = most ? '가장 많은' : '가장 적은'
    return {
      kind: 'sort',
      show: { pile, tally },
      prompt: `종류별로 세어 봐요. ${word} 것은 무엇일까요?`,
      say: `종류별로 세어 봐요. ${word} 것은 무엇일까?`,
      choices: shuffle(kinds).map(pic),
      answer: ans.emoji,
      reveal: { emoji: ans.emoji, say: `${tallySay}. ${ans.name}${iGa(ans.name)} ${most ? '가장 많아요' : '가장 적어요'}!` },
    }
  }
  const i = rand(0, 2)
  const k = kinds[i]
  const n = counts[i]
  const dis = shuffle([n + 1, n - 1, n + 2].filter((x) => x >= 1 && x !== n)).slice(0, 2)
  return {
    kind: 'sort',
    show: { pile, tally, ask: k.emoji },
    prompt: `${k.name}${eunNeunW(k.name)} 모두 몇일까요?`,
    say: `여러 가지가 섞여 있어요. ${k.name}${eunNeunW(k.name)} 모두 몇일까?`,
    choices: shuffle([n, ...dis]).map((x) => ({ id: String(x), text: String(x), name: countWord(x) })),
    answer: String(n),
    reveal: { text: String(n), say: `${tallySay}. ${k.name}${eunNeunW(k.name)} ${countWord(n)}${ieyo(countWord(n))}.` },
  }
}

// ---------- 입체 모양 ----------

const SOLIDS: { id: 'box' | 'can' | 'ball'; name: string; items: Thing[]; trait: string }[] = [
  {
    id: 'box', name: '상자 모양', trait: '평평해서 잘 쌓을 수 있지만 굴러가지 않아요',
    items: [T('📦', '택배 상자'), T('🎁', '선물 상자'), T('🧊', '얼음'), T('🎲', '주사위'), T('🧱', '벽돌')],
  },
  {
    id: 'can', name: '둥근기둥 모양', trait: '세우면 쌓을 수 있고, 눕히면 굴러가요',
    items: [T('🥫', '통조림'), T('🥁', '북'), T('🧻', '휴지'), T('🕯️', '양초'), T('🔋', '건전지'), T('🪵', '통나무')],
  },
  {
    id: 'ball', name: '공 모양', trait: '어느 쪽으로든 잘 굴러가요',
    items: [T('⚽', '축구공'), T('🏀', '농구공'), T('🍊', '귤'), T('🌍', '지구본'), T('🔮', '구슬'), T('🏐', '배구공')],
  },
]
const ROLL_QUESTIONS: { id: 'box' | 'can' | 'ball'; ask: string }[] = [
  { id: 'ball', ask: '어느 쪽으로 밀어도 데굴데굴 잘 굴러가는 것은?' },
  { id: 'box', ask: '굴러가지 않고 차곡차곡 쌓기 좋은 것은?' },
  { id: 'can', ask: '눕히면 굴러가고, 세우면 쌓을 수 있는 것은?' },
]

function makeSolid(): ChoiceQuestion {
  const one = SOLIDS.map((s) => ({ s, x: pick(s.items) }))
  const r = Math.random()
  if (r < 0.4) {
    const t = pick(one)
    return {
      kind: 'solid',
      show: { text: t.s.name },
      prompt: `${t.s.name}인 것을 찾아요.`,
      say: `${t.s.name}인 것을 찾아요.`,
      choices: shuffle(one).map((o) => pic(o.x)),
      answer: t.x.emoji,
      reveal: { emoji: t.x.emoji, say: `${t.x.name}${eunNeunW(t.x.name)} ${t.s.name}! ${t.s.trait}.` },
    }
  }
  if (r < 0.7) {
    // 이것과 같은 모양은?
    const t = pick(one)
    const shown = pick(t.s.items.filter((x) => x !== t.x))
    return {
      kind: 'solid',
      show: { emoji: shown.emoji },
      prompt: `${shown.name}${waGwaW(shown.name)} 같은 모양을 찾아요.`,
      say: `${shown.name}${waGwaW(shown.name)} 같은 모양은 무엇일까?`,
      choices: shuffle(one).map((o) => pic(o.x)),
      answer: t.x.emoji,
      reveal: { emoji: t.x.emoji, say: `${shown.name}${waGwaW(shown.name)} ${t.x.name}${eunNeunW(t.x.name)} 둘 다 ${t.s.name}${ieyo(t.s.name)}.` },
    }
  }
  const q = pick(ROLL_QUESTIONS)
  const t = one.find((o) => o.s.id === q.id)!
  return {
    kind: 'solid',
    show: { emoji: '🛝' },
    prompt: q.ask,
    say: q.ask.replace('것은?', '것은 무엇일까?'),
    choices: shuffle(one).map((o) => pic(o.x)),
    answer: t.x.emoji,
    reveal: { emoji: t.x.emoji, say: `${t.x.name}! ${t.s.name}${eunNeunW(t.s.name)} ${t.s.trait}.` },
  }
}

const waGwaW = (w: string) => (hasBatchim(w) ? '과' : '와')

export const MORE_MAKERS = {
  ordinal: makeOrdinal,
  position: makePosition,
  numread: makeNumRead,
  sort: makeSort,
  solid: makeSolid,
}
export type MoreKind = keyof typeof MORE_MAKERS

export const makeMoreRound = (kind: MoreKind, count: number) => unique(count, MORE_MAKERS[kind])
