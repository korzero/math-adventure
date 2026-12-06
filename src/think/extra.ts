// 생각 놀이 또 더: 100판, 짝수·홀수, 평면 모양, 덧셈·뺄셈 가족, 묶어 세기, 길이 재기, 계절과 달, 마음 알기
import type { Choice, ChoiceQuestion, ShapeId, Unit } from '../game/choice'
import { countWord, eulReul, hasBatchim, iGa, ieyo, nativeNum, waGwaW } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'
import { artCount, SHAPE_ART } from './shapeArt'

type Thing = { emoji: string; name: string }
const T = (emoji: string, name: string): Thing => ({ emoji, name })
const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')
const pic = (x: Thing): Choice => ({ id: x.emoji, emoji: x.emoji, name: x.name })
const word = (text: string, name = text): Choice => ({ id: text, text, name })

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

/** 서로 다른 보기 2개: 후보 중 범위 안의 것, 앞쪽 후보를 먼저 */
function twoOthers<V>(answer: V, cands: V[], ok: (v: V) => boolean = () => true): V[] {
  const list = [...new Set(cands)].filter((v) => v !== answer && ok(v))
  return [list[0], ...shuffle(list.slice(1))].filter((v) => v !== undefined).slice(0, 2)
}

// ---------- 수 읽기 (100까지) ----------

const SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
/** 한자어로 읽기: 47 → 사십칠, 100 → 백 */
export function sino(n: number): string {
  if (n === 100) return '백'
  if (n === 0) return '영'
  const t = Math.floor(n / 10)
  return (t ? (t > 1 ? SINO[t] : '') + '십' : '') + SINO[n % 10]
}
/** 숫자 조사: 받침으로 끝나는 한자어(일·삼·육·칠·팔·십·백)인지 */
const sinoBatchim = (n: number) => hasBatchim(sino(n))
const numEunNeun = (n: number) => (sinoBatchim(n) ? '은' : '는')
const numIeyo = (n: number) => (sinoBatchim(n) ? '이에요' : '예요')
/** 숫자 뒤 '로/으로': 일·칠·팔(ㄹ 받침)과 받침 없는 수는 '로' */
const numEuro = (n: number) => (sinoBatchim(n) && ![1, 7, 8].includes(n % 10) ? '으로' : '로')
const numOpt = (n: number): Choice => word(String(n), sino(n))

// ---------- 100판 ----------

function makeHundred(): ChoiceQuestion {
  const type = Math.random()
  if (type < 0.5) {
    // 빈칸에 들어갈 수: 옆 칸과 위아래 칸을 보고 찾아요
    const n = rand(12, 99)
    const row = Math.floor((n - 1) / 10)
    const from = Math.min(Math.max(row - 1, 0), 7) * 10 + 1
    const swap = n % 10 && Math.floor(n / 10) !== n % 10 ? (n % 10) * 10 + Math.floor(n / 10) : 0
    const dis = twoOthers(n, [pick([n + 1, n - 1]), pick([n + 10, n - 10]), swap, n + 1, n - 1], (v) => v >= 1 && v <= 100)
    return {
      kind: 'hundred',
      show: { chart: { from, rows: 3, hole: n } },
      prompt: '100판의 빈칸에 들어갈 수는 무엇일까요?',
      say: '수 배열판이에요. 옆으로 가면 하나씩, 아래로 가면 열씩 커져요. 빈칸에 들어갈 수는?',
      choices: shuffle([n, ...dis]).map(numOpt),
      answer: String(n),
      reveal: { text: String(n), say: `${sino(n - 1)} 다음은 ${sino(n)}! 빈칸은 ${sino(n)}${numIeyo(n)}.` },
    }
  }
  // ○보다 1·10 큰 수, 작은 수
  const steps = [
    { d: 1, word: '1 큰', sayW: '일 큰', how: '바로 오른쪽 칸' },
    { d: -1, word: '1 작은', sayW: '일 작은', how: '바로 왼쪽 칸' },
    { d: 10, word: '10 큰', sayW: '십 큰', how: '바로 아래 칸' },
    { d: -10, word: '10 작은', sayW: '십 작은', how: '바로 위 칸' },
  ]
  const s = pick(steps)
  let m = rand(11, 89)
  // 줄 끝을 넘어가는 1 큰·작은 수는 아직 어려워요
  if (Math.abs(s.d) === 1) while ((s.d === 1 && m % 10 === 0) || (s.d === -1 && m % 10 === 1)) m = rand(11, 89)
  const ans = m + s.d
  const row = Math.floor((Math.min(m, ans) - 1) / 10)
  const from = Math.min(Math.max(Math.abs(s.d) === 10 ? row : row - 1, 0), 7) * 10 + 1
  // 흔한 실수: 1과 10을 헷갈리기, 반대쪽으로 가기
  const dis = twoOthers(ans, [m - s.d, Math.abs(s.d) === 1 ? m + s.d * 10 : m + s.d / 10, ans + Math.sign(s.d)], (v) => v >= 1 && v <= 100 && v !== m)
  return {
    kind: 'hundred',
    show: { chart: { from, rows: 3, hole: ans, mark: m } },
    prompt: `${m}보다 ${s.word} 수는 무엇일까요?`,
    say: `${sino(m)}보다 ${s.sayW} 수는 무엇일까?`,
    choices: shuffle([ans, ...dis]).map(numOpt),
    answer: String(ans),
    reveal: { text: String(ans), say: `${s.how}! ${sino(m)}보다 ${s.sayW} 수는 ${sino(ans)}${numIeyo(ans)}.` },
  }
}

// ---------- 짝수·홀수 ----------

const PAIR_ITEMS = [
  T('🧦', '양말'), T('🍓', '딸기'), T('🐥', '병아리'), T('🍪', '쿠키'), T('🎈', '풍선'),
  T('🐟', '물고기'), T('🍎', '사과'), T('⭐', '별'), T('🧤', '장갑'), T('🚗', '자동차'),
]
const EVEN = '짝수'
const ODD = '홀수'

function makeEvenOdd(): ChoiceQuestion {
  if (Math.random() < 0.55) {
    // 둘씩 짝지어 보면 남는 것이 있을까?
    const n = rand(3, 16)
    const x = pick(PAIR_ITEMS)
    const even = n % 2 === 0
    const ans = even ? EVEN : ODD
    return {
      kind: 'evenodd',
      show: { pairs: { emoji: x.emoji, n } },
      prompt: `${x.name} ${n}개를 둘씩 짝지어요. 짝수일까요, 홀수일까요?`,
      say: `${x.name} ${nativeNum(n)} 개를 둘씩 짝지어 봐요. 남는 것이 없으면 짝수, 하나가 남으면 홀수예요. ${sino(n)}${numEunNeun(n)} 짝수일까, 홀수일까?`,
      choices: [word(EVEN), word(ODD)],
      answer: ans,
      reveal: {
        text: `${n}${numEunNeun(n)} ${ans}`,
        say: even ? `둘씩 짝지으니 남는 것이 없어요. ${sino(n)}${numEunNeun(n)} 짝수예요.` : `둘씩 짝지으니 하나가 남아요. ${sino(n)}${numEunNeun(n)} 홀수예요.`,
      },
    }
  }
  // 세 수 중에서 짝수(홀수) 하나 고르기
  const wantEven = Math.random() < 0.5
  const pool = Array.from({ length: 30 }, (_, i) => i + 1)
  const ans = pick(pool.filter((v) => (v % 2 === 0) === wantEven))
  const dis = shuffle(pool.filter((v) => (v % 2 === 0) !== wantEven && Math.abs(v - ans) <= 7)).slice(0, 2)
  const w = wantEven ? EVEN : ODD
  return {
    kind: 'evenodd',
    show: { emoji: wantEven ? '👫' : '🧍', text: `${w}는?` },
    prompt: `${w}를 골라요.`,
    say: `${w}를 골라요. 끝자리가 영, 이, 사, 육, 팔이면 짝수, 일, 삼, 오, 칠, 구면 홀수예요.`,
    choices: shuffle([ans, ...dis]).map(numOpt),
    answer: String(ans),
    reveal: { text: `${ans}${numEunNeun(ans)} ${w}`, say: `${sino(ans)}! 끝자리가 ${sino(ans % 10)}${numIeyo(ans % 10)}. 그래서 ${w}예요.` },
  }
}

// ---------- 평면 모양 ----------

const SHAPE_NAME: Record<ShapeId, string> = { sq: '네모 모양', tri: '세모 모양', cir: '동그라미 모양' }
const SHAPE_CORNERS: Record<ShapeId, number> = { sq: 4, tri: 3, cir: 0 }
const shapeOpt = (s: ShapeId): Choice => ({ id: s, shape: s, text: SHAPE_NAME[s].replace(' 모양', ''), name: SHAPE_NAME[s] })

const FLAT_THINGS: Record<ShapeId, Thing[]> = {
  sq: [T('📱', '휴대 전화'), T('🖼️', '액자'), T('📒', '공책'), T('🚪', '문'), T('📺', '텔레비전'), T('✉️', '편지 봉투'), T('🧇', '와플')],
  tri: [T('🍙', '삼각김밥'), T('⚠️', '표지판'), T('🍕', '피자 한 조각'), T('📐', '삼각자'), T('🔺', '빨간 세모')],
  cir: [T('🕐', '시계'), T('🍪', '쿠키'), T('🪙', '동전'), T('🎯', '과녁'), T('🍽️', '접시'), T('🔴', '빨간 동그라미')],
}
const SHAPE_IDS: ShapeId[] = ['sq', 'tri', 'cir']

function makePlane(): ChoiceQuestion {
  const type = rand(0, 3)
  if (type === 0) {
    // 물건은 어떤 모양?
    const s = pick(SHAPE_IDS)
    const x = pick(FLAT_THINGS[s])
    return {
      kind: 'plane',
      show: { emoji: x.emoji },
      prompt: `${x.name}${eunNeunW(x.name)} 어떤 모양일까요?`,
      say: `${x.name}${eunNeunW(x.name)} 어떤 모양일까? 네모, 세모, 동그라미 중에서 골라요.`,
      choices: SHAPE_IDS.map(shapeOpt),
      answer: s,
      reveal: { say: `${x.name}${eunNeunW(x.name)} ${SHAPE_NAME[s]}${ieyo(SHAPE_NAME[s])}.` },
    }
  }
  if (type === 1) {
    // 세모 모양인 것을 골라요
    const s = pick(SHAPE_IDS)
    // 🔺·🔴는 모양 그대로라 보기로는 너무 쉬워요
    const items = SHAPE_IDS.map((k) => pick(FLAT_THINGS[k].filter((x) => x.emoji !== '🔺' && x.emoji !== '🔴')))
    const ans = items[SHAPE_IDS.indexOf(s)]
    return {
      kind: 'plane',
      show: { shape: s },
      prompt: `${SHAPE_NAME[s]}인 것을 골라요.`,
      say: `${SHAPE_NAME[s]}인 것을 골라요.`,
      choices: shuffle(items).map(pic),
      answer: ans.emoji,
      reveal: { emoji: ans.emoji, say: `${ans.name}${eunNeunW(ans.name)} ${SHAPE_NAME[s]}${ieyo(SHAPE_NAME[s])}.` },
    }
  }
  if (type === 2) {
    // 뾰족한 곳 세기
    const s = pick(SHAPE_IDS)
    const n = SHAPE_CORNERS[s]
    return {
      kind: 'plane',
      show: { shape: s },
      prompt: `${SHAPE_NAME[s]}에 뾰족한 곳은 몇 군데일까요?`,
      say: `${SHAPE_NAME[s]}에 뾰족한 곳은 몇 군데일까?`,
      choices: [0, 3, 4].map((v) => word(String(v), v ? `${nativeNum(v)} 군데` : '없어요')),
      answer: String(n),
      reveal: {
        text: n ? `${n}군데` : '없어요',
        say: n ? `${Array.from({ length: n }, (_, i) => countWord(i + 1)).join(', ')}! 뾰족한 곳이 ${nativeNum(n)} 군데예요.` : '동그라미 모양은 둥글어서 뾰족한 곳이 없어요.',
      },
    }
  }
  // 모양으로 꾸민 그림에서 세기
  const id = pick(Object.keys(SHAPE_ART))
  const pc = SHAPE_ART[id]
  const ask = pick(SHAPE_IDS.filter((s) => artCount(id, s) > 0))
  const n = artCount(id, ask)
  const dis = twoOthers(n, [n + 1, n - 1, n + 2], (v) => v >= 1)
  return {
    kind: 'plane',
    show: { shapePic: { id, ask } },
    prompt: `${pc.name} 그림에 ${SHAPE_NAME[ask]}을 몇 개 썼을까요?`,
    say: `모양으로 ${pc.name}${eulReul(pc.name)} 꾸몄어요. ${SHAPE_NAME[ask]}을 몇 개 썼을까?`,
    choices: shuffle([n, ...dis]).map((v) => word(String(v), `${nativeNum(v)} 개`)),
    answer: String(n),
    reveal: { text: `${n}개`, say: `${Array.from({ length: n }, (_, i) => countWord(i + 1)).join(', ')}! ${SHAPE_NAME[ask]}이 ${nativeNum(n)} 개예요.` },
  }
}

// ---------- 덧셈·뺄셈 가족 ----------

const eqSay = (a: number, op: string, b: number, c: number) =>
  `${sino(a)} ${op === '+' ? '더하기' : '빼기'} ${sino(b)}${numEunNeun(b)} ${sino(c)}`
const eqText = (a: number, op: string, b: number, c: number) => `${a} ${op} ${b} = ${c}`
const eqOpt = (a: number, op: string, b: number, c: number): Choice => ({ id: eqText(a, op, b, c), text: eqText(a, op, b, c), name: eqSay(a, op, b, c) })

const FAM_PICS = [
  { a: T('🐶', '강아지'), b: T('🐱', '고양이'), unit: '마리' },
  { a: T('🍎', '사과'), b: T('🍌', '바나나'), unit: '개' },
  { a: T('🚗', '자동차'), b: T('🚌', '버스'), unit: '대' },
  { a: T('🐥', '병아리'), b: T('🐰', '토끼'), unit: '마리' },
]
const FLY = [
  { ...T('🎈', '풍선'), unit: '개', go: '날아갔어요' },
  { ...T('🐦', '새'), unit: '마리', go: '날아갔어요' },
  { ...T('🦋', '나비'), unit: '마리', go: '날아갔어요' },
  { ...T('🐟', '물고기'), unit: '마리', go: '헤엄쳐 갔어요' },
]

function makeFamily(): ChoiceQuestion {
  const a = rand(1, 8)
  const b = rand(1, 10 - a)
  const c = a + b
  const type = rand(0, 2)
  if (type === 0) {
    // 3 + 4 = 7을 보고 7 − 4 = ?
    const fromAdd = Math.random() < 0.6
    const known = fromAdd ? [String(a), '+', String(b), '=', String(c)] : [String(c), '−', String(b), '=', String(a)]
    const askSub = fromAdd
    const take = pick([a, b])
    const ans = askSub ? c - take : c
    const row = askSub ? [String(c), '−', String(take), '=', '?'] : [String(a), '+', String(b), '=', '?']
    const dis = twoOthers(ans, [askSub ? c + take : c - b, take, ans + 1, ans - 1], (v) => v >= 0 && v <= 20)
    return {
      kind: 'family',
      show: { eqs: [known, row] },
      prompt: '위의 식을 보고 빈칸에 들어갈 수를 찾아요.',
      say: `${fromAdd ? eqSay(a, '+', b, c) : eqSay(c, '-', b, a)}. 그러면 ${askSub ? `${sino(c)} 빼기 ${sino(take)}${numEunNeun(take)}` : `${sino(a)} 더하기 ${sino(b)}${numEunNeun(b)}`}?`,
      choices: shuffle([ans, ...dis]).map(numOpt),
      answer: String(ans),
      reveal: {
        text: askSub ? eqText(c, '−', take, ans) : eqText(a, '+', b, c),
        say: `${askSub ? eqSay(c, '-', take, ans) : eqSay(a, '+', b, c)}! 세 수 ${sino(a)}, ${sino(b)}, ${sino(c)}${numEunNeun(c)} 한 가족이에요.`,
      },
    }
  }
  if (type === 1) {
    // 세 수로 만든 식 중 맞는 것
    const right = pick([eqOpt(a, '+', b, c), eqOpt(b, '+', a, c), eqOpt(c, '−', a, b), eqOpt(c, '−', b, a)])
    const wrongs = shuffle([eqOpt(a, '−', c, b), eqOpt(a, '+', c, b), eqOpt(b, '−', a, c), eqOpt(c, '+', a, b)]).filter((x) => x.id !== right.id)
    return {
      kind: 'family',
      show: { text: `${a}  ${b}  ${c}` },
      prompt: `${a}, ${b}, ${c}${numEuro(c)} 바르게 만든 식을 골라요.`,
      say: `세 수 ${sino(a)}, ${sino(b)}, ${sino(c)}${eulReul(sino(c))} 써서 바르게 만든 식을 골라요.`,
      choices: shuffle([right, ...wrongs.slice(0, 2)]),
      answer: right.id,
      reveal: { text: right.text, say: `${right.name}! 맞는 식이에요.` },
    }
  }
  // 그림을 보고 알맞은 식
  if (Math.random() < 0.5) {
    const p = pick(FAM_PICS)
    const x = rand(1, 5)
    const y = rand(1, 5)
    const right = eqOpt(x, '+', y, x + y)
    const wrongs = [...new Map(shuffle([eqOpt(Math.max(x, y), '−', Math.min(x, y), Math.abs(x - y)), eqOpt(x, '+', x, x + x), eqOpt(x, '+', y + 1, x + y + 1), eqOpt(y, '+', y, y + y)]).map((o) => [o.id, o])).values()]
      .filter((o) => o.id !== right.id)
      .slice(0, 2)
    return {
      kind: 'family',
      show: { pile: [...Array(x).fill(p.a.emoji), ...Array(y).fill(p.b.emoji)] },
      prompt: `${p.a.name}${waGwaW(p.a.name)} ${p.b.name}${iGa(p.b.name)} 모두 몇 ${p.unit}인지 알맞은 식은?`,
      say: `${p.a.name} ${nativeNum(x)} ${p.unit}, ${p.b.name} ${nativeNum(y)} ${p.unit}. 모두 몇 ${p.unit}인지 알맞은 식을 골라요.`,
      choices: shuffle([right, ...wrongs]),
      answer: right.id,
      reveal: { text: right.text, say: `${right.name}! 모두 ${nativeNum(x + y)} ${p.unit}예요.` },
    }
  }
  const f = pick(FLY)
  const total = rand(4, 9)
  const go = rand(1, total - 1)
  const right = eqOpt(total, '−', go, total - go)
  const wrongs = shuffle([eqOpt(total, '+', go, total + go), eqOpt(total, '−', go + 1, total - go - 1), eqOpt(go, '+', total - go, total)])
    .filter((o) => o.id !== right.id)
    .slice(0, 2)
  return {
    kind: 'family',
    show: { pile: Array(total).fill(f.emoji), fade: go },
    prompt: `${f.name} ${total}${f.unit} 중에서 ${go}${f.unit}가 ${f.go}. 남은 것을 구하는 식은?`,
    say: `${f.name} ${nativeNum(total)} ${f.unit} 중에서 ${nativeNum(go)} ${f.unit}가 ${f.go}. 남은 것이 몇 ${f.unit}인지 구하는 식을 골라요.`,
    choices: shuffle([right, ...wrongs]),
    answer: right.id,
    reveal: { text: right.text, say: `${right.name}! ${nativeNum(total - go)} ${f.unit}가 남았어요.` },
  }
}

// ---------- 묶어 세기 ----------

const GROUP_ITEMS = [T('🍎', '사과'), T('🍓', '딸기'), T('🍪', '쿠키'), T('🐟', '물고기'), T('🌷', '꽃'), T('⭐', '별'), T('🥚', '달걀'), T('🍬', '사탕')]
const groupText = (size: number, count: number) => `${size}씩 ${count}묶음`
const groupSay = (size: number, count: number) => `${countWord(size)}씩 ${nativeNum(count)} 묶음`

function makeGroups(): ChoiceQuestion {
  const size = rand(2, 5)
  const count = rand(2, size === 5 ? 4 : 5)
  const x = pick(GROUP_ITEMS)
  const total = size * count
  const skips = Array.from({ length: count }, (_, i) => countWord(size * (i + 1))).join(', ')
  if (Math.random() < 0.55) {
    const dis = twoOthers(total, [size + count, total + size, total - size, total + 1], (v) => v >= 2 && v !== total)
    return {
      kind: 'groups',
      show: { groups: { emoji: x.emoji, size, count } },
      prompt: `${x.name}${iGa(x.name)} ${groupText(size, count)}이에요. 모두 몇 개일까요?`,
      say: `${x.name}${iGa(x.name)} ${groupSay(size, count)}이에요. 모두 몇 개일까? ${countWord(size)}씩 뛰어 세어 봐요.`,
      choices: shuffle([total, ...dis]).map((v) => word(String(v), `${nativeNum(v)} 개`)),
      answer: String(total),
      reveal: { text: `${total}개`, say: `${skips}! 모두 ${nativeNum(total)} 개예요.` },
    }
  }
  const cands: [number, number][] = [
    [count, size],
    [size, count + 1],
    [size, count - 1],
    [size + 1, count],
  ]
  const dis = twoOthers(
    groupText(size, count),
    cands.filter(([s, c]) => s >= 2 && c >= 1).map(([s, c]) => groupText(s, c)),
  )
  const sayOf = (t: string) => {
    const [s, c] = t.match(/\d+/g)!.map(Number)
    return groupSay(s, c)
  }
  return {
    kind: 'groups',
    show: { groups: { emoji: x.emoji, size, count } },
    prompt: '몇씩 몇 묶음일까요?',
    say: `${x.name}${iGa(x.name)} 몇 개씩 몇 묶음일까?`,
    choices: shuffle([groupText(size, count), ...dis]).map((t) => word(t, sayOf(t))),
    answer: groupText(size, count),
    reveal: { text: groupText(size, count), say: `한 묶음에 ${nativeNum(size)} 개씩, ${nativeNum(count)} 묶음! ${groupSay(size, count)}이에요.` },
  }
}

// ---------- 길이 재기 ----------

const CLIP: Unit = { icon: '📎', name: '클립', size: 1 }
const ERASER: Unit = { icon: '🧽', name: '지우개', size: 2 }
const LONG_THINGS = [
  T('✏️', '연필'), T('🖍️', '크레파스'), T('🥄', '숟가락'), T('🥢', '젓가락'), T('🪥', '칫솔'),
  T('🥕', '당근'), T('🍌', '바나나'), T('🔑', '열쇠'), T('🖌️', '붓'), T('🦎', '도마뱀'),
]

function makeRuler(): ChoiceQuestion {
  const type = rand(0, 2)
  if (type === 0) {
    // 클립 몇 개만큼?
    const x = pick(LONG_THINGS)
    const len = rand(3, 8)
    const dis = twoOthers(len, [len + 1, len - 1, len + 2], (v) => v >= 1)
    return {
      kind: 'ruler',
      show: { ruler: { bars: [{ ...x, len }], unit: CLIP } },
      prompt: `${x.name}의 길이는 클립 몇 개만큼일까요?`,
      say: `${x.name}의 길이를 클립으로 재었어요. 클립 몇 개만큼일까?`,
      choices: shuffle([len, ...dis]).map((v) => word(String(v), `${nativeNum(v)} 개`)),
      answer: String(len),
      reveal: { text: `클립 ${len}개`, say: `${Array.from({ length: len }, (_, i) => countWord(i + 1)).join(', ')}! 클립 ${nativeNum(len)} 개만큼이에요.` },
    }
  }
  if (type === 1) {
    // 무엇이 클립 몇 개만큼 더 길까?
    const [x, y] = shuffle(LONG_THINGS).slice(0, 2)
    const lx = rand(4, 8)
    const ly = rand(2, lx - 1)
    const d = lx - ly
    const dis = twoOthers(d, [d + 1, d - 1, lx, ly], (v) => v >= 1)
    const bars = shuffle([{ ...x, len: lx }, { ...y, len: ly }])
    return {
      kind: 'ruler',
      show: { ruler: { bars, unit: CLIP } },
      prompt: `${x.name}${eunNeunW(x.name)} ${y.name}보다 클립 몇 개만큼 더 길까요?`,
      say: `${x.name}${eunNeunW(x.name)} ${y.name}보다 클립 몇 개만큼 더 길까?`,
      choices: shuffle([d, ...dis]).map((v) => word(String(v), `${nativeNum(v)} 개`)),
      answer: String(d),
      reveal: { text: `${d}개 더`, say: `${x.name}${eunNeunW(x.name)} 클립 ${nativeNum(lx)} 개, ${y.name}${eunNeunW(y.name)} ${nativeNum(ly)} 개. 클립 ${nativeNum(d)} 개만큼 더 길어요.` },
    }
  }
  // 더 큰 단위로 재면?
  const x = pick(LONG_THINGS)
  const n = rand(2, 4)
  const len = n * ERASER.size
  const opts = ['더 많아요', '더 적어요', '똑같아요']
  return {
    kind: 'ruler',
    show: { ruler: { bars: [{ ...x, len }], unit: ERASER, more: CLIP } },
    prompt: `지우개로 재면 ${n}개예요. 더 작은 클립으로 재면?`,
    say: `${x.name}${eulReul(x.name)} 지우개로 재면 ${nativeNum(n)} 개예요. 지우개보다 작은 클립으로 재면, 수가 어떻게 될까?`,
    choices: opts.map((t) => word(t)),
    answer: opts[0],
    reveal: { text: `클립 ${len}개`, say: `클립으로 재면 ${nativeNum(len)} 개! 작은 것으로 잴수록 수가 더 많아져요.` },
  }
}

// ---------- 계절과 달 ----------

const SEASONS = [
  { name: '봄', emoji: '🌸', months: [3, 4, 5], things: [T('🌸', '벚꽃'), T('🌷', '튤립'), T('🐝', '꿀벌'), T('🌱', '새싹')] },
  { name: '여름', emoji: '☀️', months: [6, 7, 8], things: [T('🍉', '수박'), T('🏖️', '바닷가'), T('🩳', '반바지'), T('🍧', '빙수')] },
  { name: '가을', emoji: '🍁', months: [9, 10, 11], things: [T('🍁', '단풍잎'), T('🌰', '밤'), T('🍂', '낙엽'), T('🌾', '벼')] },
  { name: '겨울', emoji: '⛄', months: [12, 1, 2], things: [T('⛄', '눈사람'), T('🧤', '장갑'), T('🛷', '썰매'), T('🧣', '목도리')] },
]
const MONTH_SAY = ['', '일월', '이월', '삼월', '사월', '오월', '유월', '칠월', '팔월', '구월', '시월', '십일월', '십이월']
const seasonOpt = (s: (typeof SEASONS)[number]): Choice => ({ id: s.name, emoji: s.emoji, text: s.name, name: s.name })
const monthOpt = (m: number): Choice => word(`${m}월`, MONTH_SAY[m])
const nextMonth = (m: number, d: number) => ((m - 1 + d + 120) % 12) + 1

function makeSeason(): ChoiceQuestion {
  const type = rand(0, 3)
  if (type === 0) {
    // 계절 순서
    const start = rand(0, 3)
    const seq = [0, 1, 2].map((i) => SEASONS[(start + i) % 4])
    const ans = SEASONS[(start + 3) % 4]
    return {
      kind: 'season',
      show: { pattern: [...seq.map((s) => s.emoji), '?'] },
      prompt: `${seq.map((s) => s.name).join(', ')}, 다음 계절은?`,
      say: `${seq.map((s) => s.name).join(', ')}. 다음에 오는 계절은 무엇일까?`,
      choices: shuffle([ans, ...shuffle(SEASONS.filter((s) => s !== ans)).slice(0, 2)]).map(seasonOpt),
      answer: ans.name,
      reveal: { emoji: ans.emoji, text: ans.name, say: `${seq.map((s) => s.name).join(', ')}, ${ans.name}! 계절은 돌고 돌아요.` },
    }
  }
  if (type === 1) {
    // 이것은 어느 계절?
    const s = pick(SEASONS)
    const x = pick(s.things)
    const others = shuffle(SEASONS.filter((o) => o !== s)).slice(0, 2)
    return {
      kind: 'season',
      show: { emoji: x.emoji },
      prompt: `${x.name}${eunNeunW(x.name)} 어느 계절과 어울릴까요?`,
      say: `${x.name}${eunNeunW(x.name)} 어느 계절과 어울릴까?`,
      choices: shuffle([s, ...others]).map(seasonOpt),
      answer: s.name,
      reveal: { emoji: s.emoji, text: s.name, say: `${x.name}${eunNeunW(x.name)} ${s.name}과 어울려요.` },
    }
  }
  if (type === 2) {
    // ○월 다음은 몇 월? 앞은?
    const m = rand(1, 12)
    const after = Math.random() < 0.7
    const ans = nextMonth(m, after ? 1 : -1)
    const dis = twoOthers(ans, [nextMonth(m, after ? -1 : 1), nextMonth(m, after ? 2 : -2), after && m === 12 ? 13 : 0].filter((v) => v > 0 && v <= 12))
    return {
      kind: 'season',
      show: { text: `${m}월` },
      prompt: `${m}월 ${after ? '다음' : '바로 앞'}은 몇 월일까요?`,
      say: `${MONTH_SAY[m]} ${after ? '다음' : '바로 앞'}은 몇 월일까?`,
      choices: shuffle([ans, ...dis]).map(monthOpt),
      answer: `${ans}월`,
      reveal: {
        text: `${ans}월`,
        say: m === 12 && after ? '십이월 다음은 다시 일월! 한 해는 열두 달이에요.' : `${after ? `${MONTH_SAY[m]}, ${MONTH_SAY[ans]}` : `${MONTH_SAY[ans]}, ${MONTH_SAY[m]}`}! ${MONTH_SAY[ans]}이에요.`,
      },
    }
  }
  // 3월, 4월, 5월은 무슨 계절?
  const s = pick(SEASONS)
  const others = shuffle(SEASONS.filter((o) => o !== s)).slice(0, 2)
  const ms = s.months.map((m) => `${m}월`).join(', ')
  return {
    kind: 'season',
    show: { text: ms },
    prompt: `${ms}은 어느 계절일까요?`,
    say: `${s.months.map((m) => MONTH_SAY[m]).join(', ')}은 어느 계절일까?`,
    choices: shuffle([s, ...others]).map(seasonOpt),
    answer: s.name,
    reveal: { emoji: s.emoji, text: s.name, say: `${s.months.map((m) => MONTH_SAY[m]).join(', ')}은 ${s.name}이에요.` },
  }
}

// ---------- 마음 알기 ----------

const FEELINGS = [
  { id: 'happy', face: '😄', word: '기뻐요' },
  { id: 'sad', face: '😢', word: '슬퍼요' },
  { id: 'angry', face: '😠', word: '화나요' },
  { id: 'scared', face: '😨', word: '무서워요' },
  { id: 'surprised', face: '😲', word: '깜짝 놀랐어요' },
  { id: 'shy', face: '😳', word: '부끄러워요' },
]
const SITUATIONS: { emoji: string; text: string; feel: string }[] = [
  { emoji: '🎁', text: '생일 선물을 받았어요', feel: 'happy' },
  { emoji: '🎢', text: '놀이공원에 놀러 가요', feel: 'happy' },
  { emoji: '🍦', text: '아이스크림을 바닥에 떨어뜨렸어요', feel: 'sad' },
  { emoji: '🎈', text: '풍선이 하늘로 날아가 버렸어요', feel: 'sad' },
  { emoji: '🧱', text: '친구가 내가 쌓은 블록을 일부러 무너뜨렸어요', feel: 'angry' },
  { emoji: '⛈️', text: '한밤중에 천둥이 쾅쾅 쳐요', feel: 'scared' },
  { emoji: '🐕', text: '커다란 개가 왈왈 짖으며 달려와요', feel: 'scared' },
  { emoji: '🎉', text: '문을 열었더니 친구들이 짠 하고 나타났어요', feel: 'surprised' },
  { emoji: '🎤', text: '친구들 앞에서 처음으로 노래를 불러요', feel: 'shy' },
]
const feelOf = (id: string) => FEELINGS.find((f) => f.id === id)!

function makeFeel(): ChoiceQuestion {
  if (Math.random() < 0.4) {
    // 얼굴을 보고 마음 고르기
    const f = pick(FEELINGS)
    const dis = shuffle(FEELINGS.filter((x) => x !== f)).slice(0, 2)
    return {
      kind: 'feel',
      show: { emoji: f.face },
      prompt: '이 친구는 어떤 마음일까요?',
      say: '얼굴을 잘 봐요. 이 친구는 어떤 마음일까?',
      choices: shuffle([f, ...dis]).map((x) => word(x.word)),
      answer: f.word,
      reveal: { text: f.word, say: `${f.word}! 얼굴에 마음이 보여요.` },
    }
  }
  // 이럴 때는 어떤 마음?
  const s = pick(SITUATIONS)
  const f = feelOf(s.feel)
  const dis = shuffle(FEELINGS.filter((x) => x !== f)).slice(0, 2)
  return {
    kind: 'feel',
    show: { emoji: s.emoji, text: s.text },
    prompt: `${s.text}. 어떤 마음이 들까요?`,
    say: `${s.text}. 어떤 마음이 들까?`,
    choices: shuffle([f, ...dis]).map((x) => ({ id: x.word, emoji: x.face, text: x.word, name: x.word })),
    answer: f.word,
    reveal: { emoji: f.face, text: f.word, say: `${f.word}. 그런 마음이 드는 건 괜찮아요. 말로 이야기해 봐요.` },
  }
}

export const EXTRA_MAKERS = {
  hundred: makeHundred,
  evenodd: makeEvenOdd,
  plane: makePlane,
  family: makeFamily,
  groups: makeGroups,
  ruler: makeRuler,
  season: makeSeason,
  feel: makeFeel,
}
export type ExtraKind = keyof typeof EXTRA_MAKERS

export const makeExtraRound = (kind: ExtraKind, count: number) => unique(count, EXTRA_MAKERS[kind])
