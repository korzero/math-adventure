// 생각 놀이: 양팔 저울, 어림하기, 분리수거, 골고루 먹기, 해·달·별
import type { Choice, ChoiceQuestion, ScaleView } from '../game/choice'
import { countWord, eulReul, hasBatchim, iGa, ieyo, nativeNum } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'

function unique(count: number, make: () => ChoiceQuestion): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 300; g++) {
    const q = make()
    const key = q.say + q.answer + JSON.stringify(q.choices.map((c) => c.id).sort())
    if (seen.has(key) && g < 200) continue
    seen.add(key)
    out.push(q)
  }
  return out
}

const numOpt = (n: number): Choice => ({ id: String(n), text: String(n), name: countWord(n) })
const word = (text: string, name = text): Choice => ({ id: text, text, name })
const both = (emoji: string, text: string): Choice => ({ id: text, emoji, text, name: text })
const pic = (emoji: string, name: string): Choice => ({ id: emoji, emoji, name })
const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')
/** 으로/로: 받침이 없거나 ㄹ 받침이면 '로' (음식물로, 캔으로) */
const euro = (w: string) => {
  const c = w.charCodeAt(w.length - 1) - 0xac00
  return hasBatchim(w) && c % 28 !== 8 ? '으로' : '로'
}
const waGwaW = (w: string) => (hasBatchim(w) ? '과' : '와')

// ---------- 양팔 저울 ----------

/** 가벼운 것부터 [그림, 이름] (견줄 때는 두 칸 이상 떨어진 것끼리) */
const WEIGHTS: [string, string][] = [
  ['🪶', '깃털'], ['🍃', '나뭇잎'], ['🎈', '풍선'], ['✏️', '연필'], ['🍓', '딸기'], ['🍎', '사과'], ['📕', '책'],
  ['🧸', '곰 인형'], ['🍉', '수박'], ['🎳', '볼링공'], ['🪨', '큰 돌'],
]
const BALLS: [string, string][] = [['🔴', '빨간 공'], ['🔵', '파란 공'], ['🟢', '초록 공'], ['🟡', '노란 공']]
/** 저울로 잴 때 쓰는 [무거운 것, 이름, 가벼운 것, 이름, 몇 개면 같을까] */
const UNITS: [string, string, string, string, number][] = [
  ['🍎', '사과', '🍓', '딸기', 3], ['🍉', '수박', '🍎', '사과', 4], ['🍍', '파인애플', '🍌', '바나나', 2],
  ['📕', '책', '✏️', '연필', 5], ['🥥', '코코넛', '🍊', '귤', 3],
]

/** 저울을 보고 어느 쪽이 더 무거울까 (내려간 쪽이 무거워요) */
function scaleRead(): ChoiceQuestion {
  let i = rand(0, WEIGHTS.length - 1)
  let j = rand(0, WEIGHTS.length - 1)
  while (Math.abs(i - j) < 2) {
    i = rand(0, WEIGHTS.length - 1)
    j = rand(0, WEIGHTS.length - 1)
  }
  const [a, b] = [WEIGHTS[i], WEIGHTS[j]]
  const heavy = i > j ? a : b
  const light = i > j ? b : a
  const askHeavy = Math.random() < 0.65
  const ans = askHeavy ? heavy : light
  const scale: ScaleView = { left: [a[0]], right: [b[0]], tilt: i > j ? -1 : 1 }
  const which = askHeavy ? '더 무거운' : '더 가벼운'
  return {
    kind: 'scale',
    show: { scales: [scale] },
    prompt: `저울을 봐요. ${which} 것은 어느 것일까요?`,
    say: `양팔 저울에 ${a[1]}${waGwaW(a[1])} ${b[1]}${eulReul(b[1])} 올렸어요. ${which} 것은 어느 것일까?`,
    choices: shuffle([pic(a[0], a[1]), pic(b[0], b[1])]),
    answer: ans[0],
    reveal: {
      emoji: ans[0],
      text: ans[1],
      say: askHeavy
        ? `저울이 ${heavy[1]} 쪽으로 쿵 내려갔어요. 내려간 쪽이 더 무거워요.`
        : `${light[1]} 쪽이 위로 올라갔어요. 올라간 쪽이 더 가벼워요.`,
    },
  }
}

/** 저울 두 개로 셋 견주기: 빨간 공 > 파란 공, 파란 공 > 초록 공 → 가장 무거운 것은? */
function scaleThree(): ChoiceQuestion {
  const [h, m, l] = shuffle(BALLS).slice(0, 3) // 무거운 차례
  // 저울 위 왼쪽·오른쪽은 섞어요
  const sc = (x: [string, string], y: [string, string]): ScaleView =>
    Math.random() < 0.5 ? { left: [x[0]], right: [y[0]], tilt: -1 } : { left: [y[0]], right: [x[0]], tilt: 1 }
  const scales = shuffle([sc(h, m), sc(m, l)])
  const askHeavy = Math.random() < 0.6
  const ans = askHeavy ? h : l
  const most = askHeavy ? '가장 무거운' : '가장 가벼운'
  return {
    kind: 'scale',
    show: { scales },
    prompt: `저울 두 개를 봐요. ${most} 공은 어느 것일까요?`,
    say: `저울 두 개를 잘 봐요. 내려간 쪽이 더 무거워요. ${most} 공은 어느 것일까?`,
    choices: shuffle([h, m, l]).map(([e, n]) => pic(e, n)),
    answer: ans[0],
    reveal: {
      emoji: ans[0],
      text: ans[1],
      say: `${h[1]}${iGa(h[1])} ${m[1]}보다 무겁고, ${m[1]}${iGa(m[1])} ${l[1]}보다 무거워요. 그러니까 ${most} 공은 ${ans[1]}${ieyo(ans[1])}!`,
    },
  }
}

/** 단위로 재기: 사과 1개 = 딸기 3개, 사과 2개는 딸기 몇 개? */
function scaleUnits(): ChoiceQuestion {
  const [he, hn, le, ln, k] = pick(UNITS)
  const n = rand(2, k >= 4 ? 2 : 3)
  const total = n * k
  // 흔한 실수: 한 번만 더하기(n + k), 하나만 보고 k
  const wrong = shuffle([...new Set([n + k, k, total + k, total - 1])].filter((v) => v !== total && v > 0)).slice(0, 2)
  return {
    kind: 'scale',
    show: { scales: [{ left: [he], right: Array.from({ length: k }, () => le), tilt: 0 }], text: `${he} ${n}개 = ${le} ?개` },
    prompt: `${hn} 1개는 ${ln} ${k}개와 무게가 같아요. ${hn} ${n}개는 ${ln} 몇 개와 같을까요?`,
    say: `저울이 똑바로 섰어요. ${hn} 한 개와 ${ln} ${nativeNum(k)} 개가 무게가 같아요. 그럼 ${hn} ${nativeNum(n)} 개는 ${ln} 몇 개와 같을까?`,
    choices: shuffle([total, ...wrong]).map(numOpt),
    answer: String(total),
    reveal: {
      text: `${he} ${n}개 = ${le} ${total}개`,
      say: `${hn} 한 개마다 ${ln} ${nativeNum(k)} 개씩! ${Array.from({ length: n }, (_, i) => countWord(k * (i + 1))).join(', ')}. ${ln} ${nativeNum(total)} 개예요.`,
    },
  }
}

function makeScale(): ChoiceQuestion {
  const r = Math.random()
  return r < 0.4 ? scaleRead() : r < 0.72 ? scaleThree() : scaleUnits()
}

// ---------- 어림하기 ----------

/** [그림, 이름, 세는 말] */
const GUESS_ITEMS: [string, string, string][] = [['🍬', '사탕', '개'], ['🫐', '블루베리', '개'], ['🐞', '무당벌레', '마리'], ['⭐', '별', '개'], ['🌰', '도토리', '개'], ['🐟', '물고기', '마리'], ['🍪', '쿠키', '개']]
/** 어림 보기와 그 근처 수 */
const GUESS_BINS: [number, [number, number]][] = [[5, [4, 6]], [10, [8, 12]], [20, [17, 23]], [30, [27, 33]]]

/** 흩어 놓은 자리 (겹치지 않게 칸을 나눠 고르고 칸 안에서 조금 흔들어요) */
function scatterSpots(n: number): [number, number][] {
  const cols = 8
  const rows = 5
  const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n)
  return cells.map((c) => [((c % cols) + 0.2 + Math.random() * 0.6) / cols * 100, ((Math.floor(c / cols)) + 0.2 + Math.random() * 0.6) / rows * 100])
}

function makeGuess(): ChoiceQuestion {
  const bi = rand(0, GUESS_BINS.length - 1)
  const [target, [lo, hi]] = GUESS_BINS[bi]
  const n = rand(lo, hi)
  const [emoji, name, ctr] = pick(GUESS_ITEMS)
  // 보기 셋: 정답 칸과 다른 칸 둘 (5와 30처럼 멀리 떨어진 것도 섞여요)
  const others = shuffle(GUESS_BINS.filter((_, i) => i !== bi)).slice(0, 2).map(([t]) => t)
  const opts = [target, ...others].sort((a, b) => a - b)
  const opt = (t: number): Choice => ({ id: String(t), text: `${t}${ctr}쯤`, name: `${nativeNum(t)} ${ctr}쯤` })
  return {
    kind: 'guess',
    show: { scatter: { emoji, spots: scatterSpots(n) } },
    prompt: `${name}${iGa(name)} 몇 ${ctr}쯤 있을까요? 하나하나 세지 말고 어림해 봐요.`,
    say: `${name}${iGa(name)} 몇 ${ctr}쯤 있을까? 하나하나 세지 말고, 눈으로 어림해 봐요.`,
    choices: opts.map(opt),
    answer: String(target),
    reveal: { text: `${n}${ctr}`, say: `세어 보니 ${nativeNum(n)} ${ctr}! ${nativeNum(target)} ${ctr}쯤이 맞아요. 어림을 잘했어요.` },
  }
}

// ---------- 분리수거 ----------

type Bin = 'paper' | 'plastic' | 'can' | 'glass' | 'food'
const BINS: Record<Bin, [string, string]> = {
  paper: ['📄', '종이'],
  plastic: ['🧴', '플라스틱'],
  can: ['🥫', '캔'],
  glass: ['🍾', '유리병'],
  food: ['🍲', '음식물'],
}
/** [그림, 이름, 넣을 곳] */
const TRASH: [string, string, Bin][] = [
  ['📦', '종이 상자', 'paper'], ['📰', '신문지', 'paper'], ['📓', '다 쓴 공책', 'paper'],
  ['🧴', '샴푸 통', 'plastic'], ['🥤', '플라스틱 컵', 'plastic'],
  ['🥫', '참치 캔', 'can'], ['🥫', '음료수 캔', 'can'],
  ['🫙', '잼 병', 'glass'], ['🍾', '주스 유리병', 'glass'],
  ['🍌', '바나나 껍질', 'food'], ['🍉', '수박 껍질', 'food'], ['🥬', '남은 채소', 'food'],
]
const binChoice = (b: Bin): Choice => ({ ...both(BINS[b][0], BINS[b][1]), id: b })
/** [그림, 화면 글, 물음, 정답, 틀린 보기 둘, 맞힌 뒤 말] */
const RECYCLE_WHY: [string, string, string, string, [string, string], string][] = [
  ['♻️', '왜 나눠서 버릴까?', '쓰레기를 종이, 플라스틱, 캔으로 나눠서 버리는 까닭은 무엇일까?', '다시 쓸 수 있어서', ['쓰레기통이 예뻐서', '빨리 버리려고'], '나눠서 버리면 다시 녹이고 만들어서 새 물건으로 쓸 수 있어요. 이것을 재활용이라고 해요.'],
  ['🧴', '버리기 전에', '샴푸 통이나 요구르트 병을 버리기 전에 어떻게 할까?', '속을 비우고 헹궈요', ['그대로 버려요', '흙을 담아요'], '속을 깨끗이 비우고 헹궈야 다시 쓸 수 있어요.'],
  ['📦', '종이 상자', '종이 상자를 버릴 때 어떻게 할까?', '테이프를 떼고 납작하게', ['물에 적셔서', '돌돌 말아 음식물 통에'], '테이프를 떼고 납작하게 펴서 종이끼리 모아요.'],
  ['🛍️', '장 보러 갈 때', '쓰레기를 줄이려면 장 보러 갈 때 무엇을 챙길까?', '장바구니', ['비닐봉지 많이', '종이컵'], '장바구니를 쓰면 비닐 쓰레기가 줄어요.'],
  ['🚰', '물 아끼기', '이를 닦을 때 물을 아끼려면?', '컵에 물을 받아 써요', ['물을 계속 틀어 놔요', '물을 안 써요'], '컵에 물을 받아 쓰면 물을 많이 아낄 수 있어요.'],
]

function makeRecycle(): ChoiceQuestion {
  if (Math.random() < 0.72) {
    const [emoji, name, bin] = pick(TRASH)
    const others = shuffle((Object.keys(BINS) as Bin[]).filter((b) => b !== bin)).slice(0, 2)
    return {
      kind: 'recycle',
      show: { emoji, text: name },
      prompt: `${name}${eunNeunW(name)} 어디에 버릴까요?`,
      say: `${name}${eunNeunW(name)} 어느 통에 넣을까?`,
      choices: shuffle([bin, ...others]).map(binChoice),
      answer: bin,
      reveal: { emoji: BINS[bin][0], text: BINS[bin][1], say: `${name}${eunNeunW(name)} ${BINS[bin][1]}${euro(BINS[bin][1])}! 잘 나눠 버리면 다시 쓸 수 있어요.` },
    }
  }
  const [emoji, text, ask, ans, wrong, after] = pick(RECYCLE_WHY)
  return {
    kind: 'recycle',
    show: { emoji, text },
    prompt: ask,
    say: ask,
    choices: shuffle([ans, ...wrong]).map((t) => word(t)),
    answer: ans,
    reveal: { text: ans, say: after },
    layout: 'stack',
  }
}

// ---------- 골고루 먹기 ----------

type FoodGroup = 'grain' | 'protein' | 'veggie' | 'milk'
/** [그림, 이름, 몸에 주는 것] */
const FOOD_GROUPS: Record<FoodGroup, [string, string, string]> = {
  grain: ['🍚', '밥·빵', '힘이 나게 해요'],
  protein: ['🍗', '고기·생선·달걀', '근육을 튼튼하게 해요'],
  veggie: ['🥦', '채소·과일', '감기에 덜 걸리게 해요'],
  milk: ['🥛', '우유·치즈', '뼈와 이를 튼튼하게 해요'],
}
const FOODS: [string, string, FoodGroup][] = [
  ['🍚', '밥', 'grain'], ['🍞', '빵', 'grain'], ['🍜', '국수', 'grain'], ['🍠', '고구마', 'grain'],
  ['🍗', '닭고기', 'protein'], ['🐟', '생선', 'protein'], ['🥚', '달걀', 'protein'], ['🫘', '콩', 'protein'],
  ['🥕', '당근', 'veggie'], ['🥬', '배추', 'veggie'], ['🍎', '사과', 'veggie'], ['🍅', '토마토', 'veggie'],
  ['🥛', '우유', 'milk'], ['🧀', '치즈', 'milk'],
]
const SWEETS: [string, string][] = [['🍭', '막대사탕'], ['🍩', '도넛'], ['🥤', '탄산음료'], ['🍫', '초콜릿'], ['🍰', '케이크']]
const SNACKS: [string, string][] = [['🍎', '사과'], ['🍌', '바나나'], ['🥕', '당근 막대'], ['🧀', '치즈'], ['🥛', '우유'], ['🍠', '군고구마']]

function makeFood(): ChoiceQuestion {
  const r = Math.random()
  if (r < 0.4) {
    const [emoji, name, g] = pick(FOODS)
    const others = shuffle((Object.keys(FOOD_GROUPS) as FoodGroup[]).filter((x) => x !== g)).slice(0, 2)
    const gc = (x: FoodGroup): Choice => ({ ...both(FOOD_GROUPS[x][0], FOOD_GROUPS[x][1]), id: x })
    return {
      kind: 'food',
      show: { emoji, text: name },
      prompt: `${name}${eunNeunW(name)} 어느 무리일까요?`,
      say: `${name}${eunNeunW(name)} 어느 무리 음식일까?`,
      choices: shuffle([g, ...others]).map(gc),
      answer: g,
      reveal: { emoji: FOOD_GROUPS[g][0], text: FOOD_GROUPS[g][1], say: `${name}${eunNeunW(name)} ${FOOD_GROUPS[g][1].replaceAll('·', ', ')} 무리! ${FOOD_GROUPS[g][2]}.` },
    }
  }
  if (r < 0.7) {
    const g = pick(Object.keys(FOOD_GROUPS) as FoodGroup[])
    const ans = pick(FOODS.filter((f) => f[2] === g))
    const others = shuffle(FOODS.filter((f) => f[2] !== g))
      .filter((f, i, all) => all.findIndex((x) => x[2] === f[2]) === i)
      .slice(0, 2)
    return {
      kind: 'food',
      show: { emoji: '💪', text: FOOD_GROUPS[g][2] },
      prompt: `${FOOD_GROUPS[g][2].replace(/해요$/, '하는')} 음식은 어느 것일까요?`,
      say: `${FOOD_GROUPS[g][2].replace(/해요$/, '해 주는')} 음식은 어느 것일까?`,
      choices: shuffle([ans, ...others]).map(([e, n]) => both(e, n)),
      answer: ans[1],
      reveal: { emoji: ans[0], text: ans[1], say: `${ans[1]}! ${FOOD_GROUPS[g][1].replaceAll('·', ', ')} 무리는 ${FOOD_GROUPS[g][2]}. 여러 가지를 골고루 먹어요.` },
    }
  }
  const good = pick(SNACKS)
  const bad = shuffle(SWEETS).slice(0, 2)
  return {
    kind: 'food',
    show: { emoji: '🕒', text: '간식 시간' },
    prompt: '몸에 더 좋은 간식은 어느 것일까요?',
    say: '간식 시간이에요. 몸에 더 좋은 간식은 어느 것일까?',
    choices: shuffle([good, ...bad]).map(([e, n]) => both(e, n)),
    answer: good[1],
    reveal: { emoji: good[0], text: good[1], say: `${good[1]}! 단 것은 이가 썩기 쉬워서 가끔만 조금 먹어요.` },
  }
}

// ---------- 해·달·별 ----------

/** 달 모양 차례 (초승달 → 반달 → 보름달 → 반달 → 그믐달) */
const MOON: [string, string][] = [['🌒', '초승달'], ['🌓', '반달'], ['🌕', '보름달'], ['🌗', '반달'], ['🌘', '그믐달']]
/** [그림, 화면 글, 물음, 정답, 틀린 보기 둘, 맞힌 뒤 말] */
const SKY: [string, string, string, string, [string, string], string][] = [
  ['🌍', '우리가 사는 곳', '우리가 살고 있는 둥근 별의 이름은 무엇일까?', '지구', ['달', '해'], '우리는 둥근 지구에 살아요. 바다가 많아서 우주에서 보면 파랗게 보여요.'],
  ['☀️', '해는 무엇일까?', '해는 무엇일까?', '아주 뜨겁고 큰 별', ['커다란 전구', '노란 풍선'], '해는 스스로 빛나는 아주 뜨겁고 큰 별이에요. 지구에 빛과 따뜻함을 줘요.'],
  ['🕶️', '해를 볼 때', '해를 맨눈으로 똑바로 쳐다봐도 될까?', '안 돼요, 눈이 다쳐요', ['괜찮아요', '오래 볼수록 좋아요'], '해는 너무 밝아서 똑바로 보면 눈이 다쳐요.'],
  ['🌙', '달은 왜 빛날까?', '밤에 달이 환하게 보이는 까닭은 무엇일까?', '햇빛을 받아서', ['달에 전기가 있어서', '달이 불타서'], '달은 스스로 빛나지 않아요. 햇빛을 받아서 환하게 보여요.'],
  ['⭐', '낮에는 별이?', '낮에는 왜 별이 안 보일까?', '해가 너무 밝아서', ['별이 잠을 자서', '별이 없어져서'], '별은 낮에도 하늘에 있어요. 해가 너무 밝아서 안 보일 뿐이에요.'],
  ['☁️', '별이 안 보이는 밤', '밤인데 별이 하나도 안 보여요. 왜 그럴까?', '구름이 가려서', ['별이 다 떨어져서', '달이 먹어서'], '구름이 하늘을 덮으면 별과 달이 가려져요.'],
  ['🧑‍🚀', '우주에 가면', '우주에 가면 몸이 어떻게 될까?', '둥둥 떠다녀요', ['몸이 아주 무거워져요', '키가 커져요'], '우주에서는 몸이 둥둥 떠다녀요. 그래서 우주비행사는 몸을 묶고 잠을 자요.'],
  ['🚀', '우주에 가려면', '우주에 가려면 무엇을 타고 갈까?', '로켓', ['자전거', '배'], '로켓은 불을 힘차게 뿜으며 하늘 높이 우주까지 날아가요.'],
  ['👣', '달에 간 사람', '사람이 달에 간 적이 있을까?', '있어요', ['없어요', '달에는 못 가요'], '오래전에 우주비행사가 로켓을 타고 달에 가서 발자국을 남겼어요.'],
  ['🌅', '아침이 오면', '아침이 되면 해는 어떻게 될까?', '떠올라요', ['져요', '사라져요'], '아침에 해가 떠오르고, 저녁에 해가 져요.'],
]

function makeSky(): ChoiceQuestion {
  if (Math.random() < 0.3) {
    // 달 모양 차례: 앞의 셋을 보고 다음 모양 (그믐달 다음은 다시 초승달)
    const start = rand(0, MOON.length - 1)
    const at = (i: number) => MOON[(start + i) % MOON.length]
    const run = [at(0), at(1), at(2)]
    const ans = at(3)
    // 이름이 같은 보기(반달 둘)는 하나만
    const wrongs = shuffle(MOON.filter((m) => m[1] !== ans[1])).filter((m, i, all) => all.findIndex((x) => x[1] === m[1]) === i).slice(0, 2)
    return {
      kind: 'sky',
      show: { pattern: [...run.map((m) => m[0]), '?'] },
      prompt: '달 모양이 날마다 바뀌어요. 다음에 올 달 모양은?',
      say: `달은 날마다 모양이 조금씩 바뀌어요. ${run.map((m) => m[1]).join(', ')}. 다음은 어떤 모양일까?`,
      choices: shuffle([ans, ...wrongs]).map(([e, n]) => ({ id: e, emoji: e, name: n })),
      answer: ans[0],
      reveal: {
        emoji: ans[0],
        text: ans[1],
        say: `${ans[1]}${ieyo(ans[1])}! 달은 가늘어졌다가 동그래지고, 다시 가늘어져요. 한 바퀴 도는 데 한 달쯤 걸려요.`,
      },
    }
  }
  const [emoji, text, ask, ans, wrong, after] = pick(SKY)
  return {
    kind: 'sky',
    show: { emoji, text },
    prompt: ask,
    say: ask,
    choices: shuffle([ans, ...wrong]).map((t) => word(t)),
    answer: ans,
    reveal: { text: ans, say: after },
    layout: 'stack',
  }
}

export const TEN_MAKERS = {
  scale: makeScale,
  guess: makeGuess,
  recycle: makeRecycle,
  food: makeFood,
  sky: makeSky,
}
export type TenKind = keyof typeof TEN_MAKERS
export const makeTenRound = (kind: TenKind, count: number) => unique(count, TEN_MAKERS[kind])
