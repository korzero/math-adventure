// 생각 놀이: 곱셈 맛보기, 반으로 나누기, 들이 재기, 날씨와 옷, 요리 놀이, 우리 동네 지도
import type { Choice, ChoiceQuestion, CupItem, FracPic, TownPlace } from '../game/choice'
import { countWord, eulReul, eunNeun, hasBatchim, iGa, ieyo, nativeNum } from '../game/korean'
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
const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')
/** 정답과 다르고 서로 다른 보기 둘 (1 이상) */
const twoOthers = (ans: number, cands: number[]) => shuffle([...new Set(cands)].filter((v) => v > 0 && v !== ans)).slice(0, 2)

const SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
/** 한자어로 읽기: 12 → 십이 */
function sino(n: number): string {
  if (n === 0) return '영'
  const t = Math.floor(n / 10)
  return (t ? (t > 1 ? SINO[t] : '') + '십' : '') + SINO[n % 10]
}
/** 낱말 뒤 '라고/이라고': 삼이라고, 이라고 */
const rago = (w: string) => (hasBatchim(w) ? '이라고' : '라고')

// ---------- 곱셈 맛보기 ----------

/** [그림, 이름, 세는 말] */
const GROUP_ITEMS: [string, string, string][] = [
  ['🍓', '딸기', '개'], ['🍪', '쿠키', '개'], ['🐞', '무당벌레', '마리'], ['🌸', '꽃', '송이'],
  ['🍎', '사과', '개'], ['⚽', '공', '개'], ['🥚', '달걀', '개'], ['🐟', '물고기', '마리'],
]
const plusRow = (size: number, count: number) => Array.from({ length: count }, () => String(size)).join(' + ')
const plusSay = (row: string) => row.split(' + ').map((x) => sino(Number(x))).join(' 더하기 ')
/** 뛰어 세기: 둘, 넷, 여섯 */
const skipSay = (size: number, count: number) => Array.from({ length: count }, (_, i) => countWord(size * (i + 1))).join(', ')

function makeTimes(): ChoiceQuestion {
  const size = pick([2, 2, 3, 4, 5, 5])
  const count = rand(2, size >= 4 ? 4 : 5) // 모두 20까지
  const total = size * count
  const [emoji, name, ctr] = pick(GROUP_ITEMS)
  const groups = { emoji, size, count }
  const mul = `${sino(size)} 곱하기 ${sino(count)}`
  const has = `${name}${iGa(name)} ${nativeNum(size)} ${ctr}씩 ${nativeNum(count)} 묶음 있어요.`
  // 흔한 실수: 묶음 수와 한 묶음의 수를 더하기(2 + 3), 한 묶음 더·덜 세기
  const totalChoices = () => shuffle([total, ...twoOthers(total, [size + count, total + size, total - size, total + 1])]).map(numOpt)
  const r = Math.random()
  if (r < 0.45) {
    return {
      kind: 'times',
      show: { groups },
      prompt: `${name}${iGa(name)} ${size}${ctr}씩 ${count}묶음 있어요. 모두 몇 ${ctr}일까요?`,
      say: `${has} 모두 몇 ${ctr}일까? 묶음씩 뛰어 세어 봐요.`,
      choices: totalChoices(),
      answer: String(total),
      reveal: { text: `${size} × ${count} = ${total}`, say: `${skipSay(size, count)}! 모두 ${nativeNum(total)} ${ctr}. 이것을 ${mul}${rago(sino(count))} 해요.` },
    }
  }
  if (r < 0.75) {
    const ans = plusRow(size, count)
    const cands = [`${size} + ${count}`, plusRow(size, count + 1), ...(count > 2 ? [plusRow(size, count - 1)] : []), plusRow(size + 1, count)]
    const dis = [...new Set(cands)].filter((x) => x !== ans)
    const picks = [dis[0], ...shuffle(dis.slice(1))].slice(0, 2)
    return {
      kind: 'times',
      show: { groups },
      prompt: '그림에 맞는 덧셈식은 무엇일까요?',
      say: `${has} 그림에 맞는 덧셈식은 무엇일까?`,
      choices: shuffle([ans, ...picks]).map((t) => word(t, plusSay(t))),
      answer: ans,
      reveal: {
        text: `${ans} = ${total}`,
        say: `${plusSay(ans)}${eunNeunW(sino(size))} ${sino(total)}! 같은 수를 여러 번 더하는 것을 곱셈이라고 해요. ${mul}${rago(sino(count))} 해요.`,
      },
      layout: 'stack',
    }
  }
  return {
    kind: 'times',
    show: { eqs: [[String(size), '×', String(count), '=', '?']], groups },
    prompt: `${size} × ${count}${eunNeun(count)} ${size}씩 ${count}묶음이에요. 모두 몇일까요?`,
    say: `${mul}${eunNeunW(sino(count))} 얼마일까? 곱하기는 같은 수를 여러 번 더하는 거예요. ${nativeNum(size)} 개씩 ${nativeNum(count)} 묶음을 세어 봐요.`,
    choices: totalChoices(),
    answer: String(total),
    reveal: { text: `${size} × ${count} = ${total}`, say: `${skipSay(size, count)}! ${mul}${eunNeunW(sino(count))} ${sino(total)}${ieyo(sino(total))}.` },
  }
}

// ---------- 반으로 나누기 ----------

const PIE_FOODS = ['피자', '케이크', '부침개']
const BAR_FOODS = ['초콜릿', '식빵']
const FOOD_EMOJI: Record<string, string> = { 피자: '🍕', 케이크: '🎂', 부침개: '🥞', 초콜릿: '🍫', 식빵: '🍞' }
const INTO: Record<number, string> = { 2: '둘로', 3: '셋으로', 4: '넷으로' }
/** 똑같지 않게 나눈 조각 크기 */
const UNEVEN: Record<number, number[][]> = { 2: [[1, 2], [1, 3]], 3: [[1, 1, 2], [1, 2, 3]], 4: [[1, 1, 1, 3], [1, 1, 2, 2]] }
const even = (n: number) => Array.from({ length: n }, () => 1)
const food = (): [FracPic['shape'], string] => (Math.random() < 0.6 ? ['pie', pick(PIE_FOODS)] : ['bar', pick(BAR_FOODS)])

/** 똑같이 나눈 것 고르기 */
function halfPick(): ChoiceQuestion {
  const n = pick([2, 2, 3, 4, 4])
  const [shape, name] = food()
  const other = pick([2, 3, 4].filter((m) => m !== n))
  const opts: Choice[] = [
    { id: 'even', name: `똑같이 ${INTO[n]} 나눈 것`, frac: { shape, parts: even(n) } },
    { id: 'uneven', name: '크기가 다르게 나눈 것', frac: { shape, parts: shuffle(pick(UNEVEN[n])) } },
    { id: 'other', name: `똑같이 ${INTO[other]} 나눈 것`, frac: { shape, parts: even(other) } },
  ]
  return {
    kind: 'half',
    show: { emoji: FOOD_EMOJI[name] },
    prompt: `${name}${eulReul(name)} 똑같이 ${INTO[n]} 나눈 것은 어느 것일까요?`,
    say: `${name}${eulReul(name)} 똑같이 ${INTO[n]} 나눈 것은 어느 것일까? 조각 수와 조각 크기를 잘 봐요.`,
    choices: shuffle(opts),
    answer: 'even',
    reveal: { text: `똑같이 ${n}조각`, say: `조각이 ${countWord(n)}, 크기도 모두 같아요!${n === 2 ? ' 똑같이 둘로 나눈 하나를 반이라고 해요.' : ''}` },
  }
}

/** 색칠한 조각은 몇 조각 중 몇 조각? */
function halfShade(): ChoiceQuestion {
  const n = pick([2, 3, 4, 4, 6])
  const k = rand(1, n - 1)
  const [shape, name] = food()
  const shade = shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, k)
  const label = (a: number, b: number) => `${a}조각 중 ${b}조각`
  const ans = label(n, k)
  // 흔한 실수: 색칠 안 한 조각 세기, 모두 몇 조각인지 잘못 세기
  const cands: [number, number][] = [[n, n - k], [n + 1, k], [n, k + 1], [n - 1, k], [n + 2, k]]
  const ok = cands.filter(([a, b]) => b >= 1 && b < a && label(a, b) !== ans)
  const dis = [...new Map(ok.map((p) => [label(...p), p])).values()]
  const picks = [dis[0], ...shuffle(dis.slice(1))].slice(0, 2)
  return {
    kind: 'half',
    show: { frac: { shape, parts: even(n), shade } },
    prompt: `${name}${eulReul(name)} 똑같이 나눴어요. 색칠한 것은 몇 조각 중 몇 조각일까요?`,
    say: `${name}${eulReul(name)} 똑같이 나눴어요. 색칠한 것은 몇 조각 중 몇 조각일까? 모두 몇 조각인지 먼저 세어 봐요.`,
    choices: shuffle([[n, k] as [number, number], ...picks]).map(([a, b]) => word(label(a, b), `${nativeNum(a)} 조각 중 ${nativeNum(b)} 조각`)),
    answer: ans,
    reveal: {
      text: `${n}분의 ${k}`,
      say: `모두 ${nativeNum(n)} 조각 중에서 ${nativeNum(k)} 조각! ${sino(n)}분의 ${sino(k)}${rago(sino(k))}도 해요.${n === 2 ? ' 반이에요!' : ''}`,
    },
    layout: 'stack',
  }
}

const HALF_TREATS: [string, string][] = [['🍬', '사탕'], ['🍪', '쿠키'], ['🍓', '딸기'], ['🧁', '컵케이크'], ['🍇', '포도'], ['🥟', '만두']]

/** 반은 몇 개? */
function halfCount(): ChoiceQuestion {
  const half = rand(1, 6)
  const total = half * 2
  const [emoji, name] = pick(HALF_TREATS)
  return {
    kind: 'half',
    show: { share: { item: emoji, total, friends: ['🐶', '🐱'] } },
    prompt: `${name} ${total}개를 반으로 나누면 한쪽은 몇 개일까요?`,
    say: `${name} ${nativeNum(total)} 개를 반으로 똑같이 나누면, 한쪽은 몇 개일까?`,
    // 흔한 실수: 나누지 않고 모두 세기, 하나 차이
    choices: shuffle([half, ...twoOthers(half, [total, half + 1, half - 1, half + 2])]).map(numOpt),
    answer: String(half),
    reveal: { text: `${half}개씩`, say: `반은 똑같이 둘로 나눈 것! ${nativeNum(half)} 개씩 가져요.` },
  }
}

/** 똑같이 나누었을까? */
function halfFair(): ChoiceQuestion {
  const n = pick([2, 3, 4])
  const fair = Math.random() < 0.5
  const [shape, name] = food()
  const ans = fair ? '똑같아요' : '달라요'
  return {
    kind: 'half',
    show: { frac: { shape, parts: fair ? even(n) : shuffle(pick(UNEVEN[n])) } },
    prompt: `${name}${eulReul(name)} ${n}조각으로 나눴어요. 조각 크기가 모두 똑같을까요?`,
    say: `${name}${eulReul(name)} ${nativeNum(n)} 조각으로 나눴어요. 조각 크기가 모두 똑같을까, 다를까?`,
    choices: [word('똑같아요'), word('달라요')],
    answer: ans,
    reveal: {
      text: ans,
      say: fair ? '조각 크기가 모두 같아요. 똑같이 나누었어요!' : '큰 조각과 작은 조각이 있어요. 이러면 똑같이 나눈 게 아니에요.',
    },
  }
}

function makeHalf(): ChoiceQuestion {
  const r = Math.random()
  if (r < 0.3) return halfPick()
  if (r < 0.6) return halfShade()
  if (r < 0.8) return halfCount()
  return halfFair()
}

// ---------- 들이 재기 ----------

const LABELS = ['가', '나', '다']
const CUP = '🥛'
/** 넓이가 비슷해서 눈으로는 헷갈리는 그릇 [폭, 높이] */
const VESSELS: [number, number][] = [[1.0, 3.0], [2.3, 1.35], [1.6, 1.9], [1.25, 2.4]]

/** 같은 병: 물 높이로 견주기 */
function cupsLevel(): ChoiceQuestion {
  const levels = shuffle([0.25, 0.45, 0.65, 0.85]).slice(0, 3)
  const most = Math.random() < 0.6
  const ans = LABELS[levels.indexOf(most ? Math.max(...levels) : Math.min(...levels))]
  const word2 = most ? '많이' : '적게'
  return {
    kind: 'cups',
    show: { cups: { items: levels.map((level, i) => ({ label: LABELS[i], w: 1.4, h: 2.6, level })), unit: CUP } },
    prompt: `똑같은 병이에요. 물이 가장 ${word2} 들어 있는 병은?`,
    say: `똑같은 병 세 개에 물이 들어 있어요. 물이 가장 ${word2} 들어 있는 병은 가, 나, 다 중에서 어느 것일까?`,
    choices: LABELS.map((l) => word(l)),
    answer: ans,
    reveal: { text: `${ans} 병`, say: `${ans} 병! 병 모양이 같으면 물 높이가 ${most ? '높을수록 많아요' : '낮을수록 적어요'}.` },
  }
}

/** 모양이 다른 그릇: 컵 수로 견주기 */
function cupsMeasure(): ChoiceQuestion {
  const k = Math.random() < 0.5 ? 2 : 3
  const caps = shuffle([2, 3, 4, 5, 6, 7]).slice(0, k)
  const dims = shuffle(VESSELS).slice(0, k)
  const most = Math.random() < 0.65
  const target = most ? Math.max(...caps) : Math.min(...caps)
  const ans = LABELS[caps.indexOf(target)]
  const how = `${k === 2 ? '더' : '가장'} ${most ? '많이' : '적게'}`
  const items: CupItem[] = caps.map((c, i) => ({ label: LABELS[i], w: dims[i][0], h: dims[i][1], level: 1, cups: c }))
  return {
    kind: 'cups',
    show: { cups: { items, unit: CUP } },
    prompt: `${CUP} 컵으로 물을 부어 그릇을 가득 채웠어요. 물이 ${how} 들어가는 그릇은?`,
    say: `컵으로 물을 부어서 그릇을 가득 채웠어요. 물이 ${how} 들어가는 그릇은 어느 것일까? 눈으로 보면 헷갈려요. 컵 수를 세어 봐요.`,
    choices: LABELS.slice(0, k).map((l) => word(l)),
    answer: ans,
    reveal: { text: `${ans} 그릇`, say: `${ans} 그릇은 컵으로 ${nativeNum(target)} 번! 물이 ${how} 들어가요. 그릇에 담기는 양은 컵으로 재면 알 수 있어요.` },
  }
}

/** 컵으로 몇 번? */
function cupsCount(): ChoiceQuestion {
  const n = rand(2, 8)
  return {
    kind: 'cups',
    show: { cups: { items: [{ label: '', w: 1.5, h: 3.2, level: 1, bands: n }], unit: CUP, legend: true } },
    prompt: `이 물병을 가득 채우려면 ${CUP} 컵으로 몇 번 부어야 할까요?`,
    say: '컵 하나에 물 한 칸이에요. 이 물병을 가득 채우려면 컵으로 몇 번 부어야 할까? 칸을 세어 봐요.',
    choices: shuffle([n, ...twoOthers(n, [n + 1, n - 1, n + 2])]).map(numOpt),
    answer: String(n),
    reveal: { text: `${n}컵`, say: `${Array.from({ length: n }, (_, i) => countWord(i + 1)).join(', ')}! 컵으로 ${nativeNum(n)} 번 부었어요.` },
  }
}

/** 똑같이 부었는데 높이가 달라 보여요 (양은 그대로) */
function cupsSame(): ChoiceQuestion {
  const c = rand(1, 3)
  const tall = { w: 0.95, h: 3.0, level: 0.78, cups: c }
  const wide = { w: 2.6, h: 1.5, level: 0.55, cups: c }
  const items: CupItem[] = (Math.random() < 0.5 ? [tall, wide] : [wide, tall]).map((x, i) => ({ ...x, label: LABELS[i] }))
  return {
    kind: 'cups',
    show: { cups: { items, unit: CUP } },
    prompt: `두 그릇에 ${CUP} 컵으로 똑같이 ${c}번씩 부었어요. 물이 더 많은 그릇은?`,
    say: `두 그릇에 컵으로 물을 똑같이 ${nativeNum(c)} 번씩 부었어요. 물이 더 많은 그릇은 어느 것일까?`,
    choices: [word('가'), word('나'), word('똑같아요')],
    answer: '똑같아요',
    reveal: { text: '똑같아요', say: `똑같이 ${nativeNum(c)} 번씩 부었으니까 물의 양은 같아요! 그릇 모양이 달라서 물 높이만 달라 보여요.` },
  }
}

function makeCups(): ChoiceQuestion {
  const r = Math.random()
  if (r < 0.3) return cupsLevel()
  if (r < 0.6) return cupsMeasure()
  if (r < 0.85) return cupsCount()
  return cupsSame()
}

// ---------- 날씨와 옷 ----------

/** wear·play: [그림, 이름, 맞힌 뒤 말] */
interface Weather {
  id: string
  emoji: string
  name: string
  short: string
  wear: [string, string, string][]
  play: [string, string, string]
}
const WEATHERS: Weather[] = [
  {
    id: 'hot', emoji: '☀️', name: '해가 쨍쨍한 더운 날', short: '더운 날',
    wear: [['👕', '반팔 옷', '더운 날에는 시원한 반팔 옷을 입어요.'], ['🧢', '모자', '햇볕이 뜨거울 때는 모자를 써요.'], ['🩳', '반바지', '더운 날에는 반바지가 시원해요.'], ['🕶️', '선글라스', '선글라스는 눈부신 햇빛을 막아 줘요.']],
    play: ['🏊', '물놀이', '더운 날에는 시원하게 물놀이를 해요!'],
  },
  {
    id: 'rain', emoji: '🌧️', name: '비가 주룩주룩 오는 날', short: '비 오는 날',
    wear: [['☂️', '우산', '우산을 쓰면 비를 맞지 않아요.'], ['🥾', '장화', '장화를 신으면 발이 젖지 않아요.']],
    play: ['💦', '물웅덩이 첨벙', '장화를 신고 물웅덩이에서 첨벙첨벙!'],
  },
  {
    id: 'snow', emoji: '❄️', name: '눈이 펑펑 오는 추운 날', short: '추운 날',
    wear: [['🧤', '장갑', '장갑을 끼면 손이 따뜻해요.'], ['🧣', '목도리', '목도리를 두르면 목이 따뜻해요.'], ['🧥', '두꺼운 외투', '추운 날에는 두꺼운 외투를 입어요.']],
    play: ['⛄', '눈사람 만들기', '눈이 오면 눈사람을 만들어요!'],
  },
  {
    id: 'wind', emoji: '🌬️', name: '바람이 쌩쌩 부는 날', short: '바람 부는 날',
    wear: [],
    play: ['🪁', '연날리기', '바람이 불면 연이 하늘 높이 날아요!'],
  },
]
const WEAR_WEATHERS = WEATHERS.filter((w) => w.wear.length)

/** 이런 날에는 무엇이 필요할까? */
function weatherWear(): ChoiceQuestion {
  const wx = pick(WEAR_WEATHERS)
  const [emoji, name, why] = pick(wx.wear)
  const others = WEAR_WEATHERS.filter((w) => w !== wx).map((w) => pick(w.wear))
  return {
    kind: 'weather',
    show: { emoji: wx.emoji, text: wx.name },
    prompt: `${wx.name}에는 무엇이 필요할까요?`,
    say: `${wx.name}${ieyo(wx.name)}. 무엇이 필요할까?`,
    choices: shuffle([[emoji, name], ...others]).map(([e, n]) => both(e, n)),
    answer: name,
    reveal: { emoji, text: name, say: why },
  }
}

/** 이 물건은 언제 필요할까? */
function weatherWhen(): ChoiceQuestion {
  const wx = pick(WEAR_WEATHERS)
  const [emoji, name, why] = pick(wx.wear)
  return {
    kind: 'weather',
    show: { emoji, text: name },
    prompt: `${name}${eunNeunW(name)} 언제 필요할까요?`,
    say: `${name}${eunNeunW(name)} 언제 필요할까?`,
    choices: shuffle(WEAR_WEATHERS).map((w) => both(w.emoji, w.short)),
    answer: wx.short,
    reveal: { emoji: wx.emoji, text: wx.short, say: why },
  }
}

/** 이런 날 하기 좋은 놀이 */
function weatherPlay(): ChoiceQuestion {
  const wx = pick(WEATHERS)
  // 물놀이와 물웅덩이 첨벙은 헷갈리니까 함께 내지 않아요
  const clash: Record<string, string> = { hot: 'rain', rain: 'hot' }
  const others = shuffle(WEATHERS.filter((w) => w !== wx && w.id !== clash[wx.id])).slice(0, 2)
  const [emoji, name, why] = wx.play
  return {
    kind: 'weather',
    show: { emoji: wx.emoji, text: wx.name },
    prompt: `${wx.name}에 하기 좋은 놀이는 무엇일까요?`,
    say: `${wx.name}${ieyo(wx.name)}. 무엇을 하고 놀면 좋을까?`,
    choices: shuffle([wx, ...others]).map((w) => both(w.play[0], w.play[1])),
    answer: name,
    reveal: { emoji, text: name, say: why },
  }
}

const tempText = (t: number) => (t < 0 ? `영하 ${-t}도` : `${t}도`)
const tempSay = (t: number) => (t < 0 ? `영하 ${sino(-t)}도` : `${sino(t)}도`)

/** 기온을 보고 더울까 추울까 */
function weatherTemp(): ChoiceQuestion {
  const hot = Math.random() < 0.5
  const t = hot ? pick([28, 30, 32, 35]) : pick([-5, -2, 0, 3])
  const ans = hot ? '더워요' : '추워요'
  return {
    kind: 'weather',
    show: { emoji: '🌡️', text: `오늘 기온 ${tempText(t)}` },
    prompt: `오늘 기온은 ${tempText(t)}예요. 더울까요, 추울까요?`,
    say: `오늘 기온은 ${tempSay(t)}예요. 더울까, 추울까?`,
    choices: [both('🥵', '더워요'), both('🥶', '추워요')],
    answer: ans,
    reveal: {
      emoji: hot ? '☀️' : '❄️',
      text: ans,
      say: hot ? `${tempSay(t)}는 아주 더워요! 기온 숫자가 클수록 더워요.` : `${tempSay(t)}는 아주 추워요! 기온 숫자가 작을수록 추워요. 0도보다 낮으면 물이 꽁꽁 얼어요.`,
    },
  }
}

/** 두 기온 견주기 */
function weatherCompare(): ChoiceQuestion {
  const [a, b] = shuffle([5, 10, 15, 20, 25, 30]).slice(0, 2)
  const hotter = Math.random() < 0.5
  const ans = hotter ? Math.max(a, b) : Math.min(a, b)
  return {
    kind: 'weather',
    show: { emoji: '🌡️', text: `${a}도 · ${b}도` },
    prompt: `어느 날이 더 ${hotter ? '더울까요' : '추울까요'}?`,
    say: `${sino(a)}도인 날하고 ${sino(b)}도인 날. 어느 날이 더 ${hotter ? '더울까' : '추울까'}?`,
    choices: [a, b].map((t) => word(`${t}도`, `${sino(t)}도`)),
    answer: `${ans}도`,
    reveal: { text: `${ans}도`, say: `${sino(ans)}도가 더 ${hotter ? '더워요. 기온 숫자가 클수록 더워요' : '추워요. 기온 숫자가 작을수록 추워요'}!` },
  }
}

function makeWeather(): ChoiceQuestion {
  const r = Math.random()
  if (r < 0.3) return weatherWear()
  if (r < 0.5) return weatherWhen()
  if (r < 0.7) return weatherPlay()
  if (r < 0.85) return weatherTemp()
  return weatherCompare()
}

// ---------- 요리 놀이 ----------

/** steps: [그림, 할 일] 차례대로. hot: 불을 쓰는 요리 */
const RECIPES: { name: string; emoji: string; hot?: boolean; steps: [string, string][] }[] = [
  { name: '달걀 프라이', emoji: '🍳', hot: true, steps: [['🥚', '달걀 꺼내기'], ['🍳', '팬에 톡 깨기'], ['🔥', '지글지글 익히기'], ['🍽️', '접시에 담기']] },
  { name: '라면', emoji: '🍜', hot: true, steps: [['💧', '물 붓기'], ['♨️', '보글보글 끓이기'], ['🍜', '면 넣기'], ['🥢', '후루룩 먹기']] },
  { name: '바나나 우유', emoji: '🥤', steps: [['🍌', '바나나 까기'], ['🥛', '우유 붓기'], ['🌀', '윙윙 갈기'], ['🥤', '쭉 마시기']] },
  { name: '쿠키', emoji: '🍪', hot: true, steps: [['🥣', '반죽 만들기'], ['⭐', '모양 찍기'], ['🔥', '오븐에 굽기'], ['🍪', '냠냠 먹기']] },
  { name: '주먹밥', emoji: '🍙', steps: [['🧼', '손 씻기'], ['🍚', '밥 담기'], ['🤲', '꾹꾹 뭉치기'], ['🍙', '냠냠 먹기']] },
  { name: '과일 샐러드', emoji: '🥗', steps: [['🚰', '과일 씻기'], ['🥣', '그릇에 담기'], ['🍯', '요구르트 붓기'], ['🥄', '섞어 먹기']] },
  { name: '피자 토스트', emoji: '🍕', hot: true, steps: [['🍞', '식빵 놓기'], ['🍅', '소스 바르기'], ['🧀', '치즈 올리기'], ['🔥', '노릇노릇 굽기']] },
]

/** 다음에 할 일은? (보기: 정답, 그보다 나중에 할 일, 다른 요리의 일) */
function cookOrder(): ChoiceQuestion {
  const r = pick(RECIPES)
  const hole = pick([1, 1, 2, 2, 3])
  const mine = new Set(r.steps.map(([e]) => e))
  const later = r.steps.slice(hole + 1)
  // 다른 요리의 일 (그림이 겹치지 않게 그림마다 하나씩)
  const elsewhere = [...new Map(shuffle(RECIPES.filter((x) => x !== r).flatMap((x) => x.steps)).filter(([e]) => !mine.has(e)).map((s) => [s[0], s])).values()]
  // 같은 말('냠냠 먹기')이 두 번 나오면 어느 것이 맞는지 알 수 없어요
  const said = new Set([r.steps[hole][1]])
  const wrongs = [...later, ...elsewhere].filter(([, t]) => !said.has(t) && said.add(t)).slice(0, 2)
  const before = r.steps.slice(0, hole)
  return {
    kind: 'cook',
    show: { pattern: [...before.map(([e]) => e), '?'] },
    prompt: `${r.emoji} ${r.name} 만들기! 다음에 할 일은 무엇일까요?`,
    say: `${r.name} 만들기! ${before.map(([, t]) => t).join(', ')}. 다음에는 무엇을 할까?`,
    choices: shuffle([r.steps[hole], ...wrongs]).map(([e, t]) => ({ id: e, emoji: e, text: t, name: t })),
    answer: r.steps[hole][0],
    reveal: {
      emoji: r.emoji,
      text: `${r.name} 완성!`,
      say: `${r.steps.map(([, t]) => t).join(', ')}! 맛있는 ${r.name} 완성!${r.hot ? ' 불은 꼭 어른과 함께 써요.' : ''}`,
    },
  }
}

/** [요리 그림, 요리, 재료 그림, 재료] */
const NEED: [string, string, string, string][] = [
  ['🎂', '딸기 케이크', '🍓', '딸기'],
  ['🥞', '팬케이크', '🥚', '달걀'],
  ['🥤', '바나나 우유', '🍌', '바나나'],
  ['🍲', '토마토 수프', '🍅', '토마토'],
  ['🧃', '사과 주스', '🍎', '사과'],
  ['🥗', '당근 샐러드', '🥕', '당근'],
]

/** 재료가 몇 개 더 있어야 할까? (이어 세기) */
function cookNeed(): ChoiceQuestion {
  const [dishE, dish, e, item] = pick(NEED)
  const need = rand(3, 9)
  const have = rand(1, need - 1)
  const more = need - have
  return {
    kind: 'cook',
    show: { eqs: [[String(have), '+', '?', '=', String(need)]], pile: Array.from({ length: have }, () => e) },
    prompt: `${dishE} ${dish}에 ${item} ${need}개가 필요해요. 지금 ${have}개 있어요. 몇 개 더 있어야 할까요?`,
    say: `${dish}${eulReul(dish)} 만들어요. ${item}${iGa(item)} ${nativeNum(need)} 개 필요한데, 지금 ${nativeNum(have)} 개 있어요. 몇 개 더 있어야 할까?`,
    // 흔한 실수: 필요한 수나 있는 수를 그대로 고르기
    choices: shuffle([more, ...twoOthers(more, [need, have, more + 1, more - 1])]).map(numOpt),
    answer: String(more),
    reveal: {
      text: `${have} + ${more} = ${need}`,
      say: `${countWord(have)} 다음부터 ${Array.from({ length: more }, (_, i) => countWord(have + i + 1)).join(', ')}! ${nativeNum(more)} 개 더 있으면 돼요.`,
    },
  }
}

/** 부엌 안전과 도구: [그림, 물음, 정답 [그림, 이름], 틀린 보기, 맞힌 뒤 말] */
const KITCHEN: [string, string, [string, string], [string, string][], string][] = [
  ['🍲', '뜨거운 냄비를 잡을 때는 무엇이 필요할까요?', ['🧤', '두꺼운 장갑'], [['🧦', '양말'], ['🎈', '풍선']], '뜨거운 냄비는 두꺼운 장갑을 끼고, 꼭 어른과 함께 잡아요.'],
  ['🧑‍🍳', '요리하기 전에 꼭 해야 하는 것은?', ['🧼', '손 씻기'], [['📺', '텔레비전 보기'], ['😴', '낮잠 자기']], '요리하기 전에는 손을 비누로 깨끗이 씻어요.'],
  ['🔪', '칼을 써야 할 때는 누구와 함께할까요?', ['🧑', '어른'], [['🐶', '강아지'], ['🧸', '곰 인형']], '칼은 날카로워서 위험해요. 꼭 어른과 함께해요.'],
  ['🥛', '우유를 시원하게 두려면 어디에 넣을까요?', ['🧊', '냉장고'], [['🔥', '오븐'], ['🛏️', '침대']], '우유는 냉장고에 넣어야 상하지 않아요.'],
  ['🥚', '달걀을 휘휘 저을 때 쓰는 것은?', ['🥢', '젓가락'], [['✂️', '가위'], ['🔨', '망치']], '젓가락으로 달걀을 휘휘 저어요.'],
  ['🍎', '사과를 먹기 전에 어떻게 할까요?', ['🚰', '물로 씻기'], [['🗑️', '버리기'], ['🎨', '색칠하기']], '과일은 물로 깨끗이 씻어서 먹어요.'],
]

function cookKitchen(): ChoiceQuestion {
  const [emoji, ask, [ae, at], wrongs, after] = pick(KITCHEN)
  return {
    kind: 'cook',
    show: { emoji },
    prompt: ask,
    say: ask.replace(/요\?$/, '?'),
    choices: shuffle([[ae, at], ...wrongs]).map(([e, t]) => both(e, t)),
    answer: at,
    reveal: { emoji: ae, text: at, say: after },
  }
}

function makeCook(): ChoiceQuestion {
  const r = Math.random()
  if (r < 0.45) return cookOrder()
  if (r < 0.85) return cookNeed()
  return cookKitchen()
}

// ---------- 우리 동네 지도 ----------

const COLS = 4
const ROWS = 3
interface Dir {
  id: string
  arrow: string
  go: string
  dr: number
  dc: number
}
const DIRS: Dir[] = [
  { id: '위', arrow: '⬆️', go: '위로', dr: -1, dc: 0 },
  { id: '아래', arrow: '⬇️', go: '아래로', dr: 1, dc: 0 },
  { id: '왼쪽', arrow: '⬅️', go: '왼쪽으로', dr: 0, dc: -1 },
  { id: '오른쪽', arrow: '➡️', go: '오른쪽으로', dr: 0, dc: 1 },
]
const opposite = (d: Dir) => DIRS.find((x) => x.dr === -d.dr && x.dc === -d.dc)!
/** 꺾어서 갈 수 있는 방향 (가로 ↔ 세로) */
const across = (d: Dir) => DIRS.filter((x) => (x.dr === 0) !== (d.dr === 0))
const PLACES: TownPlace[] = [
  { emoji: '🏫', name: '학교' }, { emoji: '🏥', name: '병원' }, { emoji: '🏪', name: '가게' }, { emoji: '🌳', name: '공원' },
  { emoji: '🚒', name: '소방서' }, { emoji: '📮', name: '우체국' }, { emoji: '🏦', name: '은행' }, { emoji: '🎠', name: '놀이터' },
]

/** from에서 d쪽으로 n칸 가며 지나는 칸 (마지막이 도착). 지도 밖으로 나가면 null */
function walk(from: number, d: Dir, n: number): number[] | null {
  const out: number[] = []
  let r = Math.floor(from / COLS)
  let c = from % COLS
  for (let k = 0; k < n; k++) {
    r += d.dr
    c += d.dc
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null
    out.push(r * COLS + c)
  }
  return out
}
const end = (cells: number[]) => cells[cells.length - 1]

/** 정해 둔 곳에 장소를 놓고, 빈 칸 몇 곳에 다른 장소를 더 놓아요 */
function townMap(me: number, fixed: [number, TownPlace][], extra: number): (TownPlace | null)[] {
  const cells: (TownPlace | null)[] = Array.from({ length: COLS * ROWS }, () => null)
  for (const [i, p] of fixed) cells[i] = p
  const free = shuffle(cells.map((_, i) => i).filter((i) => i !== me && !cells[i]))
  const rest = shuffle(PLACES.filter((p) => !fixed.some(([, q]) => q === p)))
  free.slice(0, extra).forEach((i, k) => {
    if (rest[k]) cells[i] = rest[k]
  })
  return cells
}

/** 길을 따라가면 어디에 도착할까? (한 번 또는 꺾어서 두 번) */
function tryTownGo(): ChoiceQuestion | null {
  const me = rand(0, COLS * ROWS - 1)
  const d1 = pick(DIRS)
  const n1 = rand(1, 3)
  const leg1 = walk(me, d1, n1)
  if (!leg1) return null
  const two = Math.random() < 0.5
  const d2 = pick(across(d1))
  const n2 = rand(1, 2)
  const leg2 = two ? walk(end(leg1), d2, n2) : []
  if (!leg2) return null
  const path = [...leg1, ...leg2]
  const goal = end(path)
  // 헷갈리기 쉬운 곳: 반대 방향, 한 칸 더·덜, 꺾기 전에 멈춤, 꺾는 방향을 반대로
  const over = walk(me, d1, n1 + 1)
  const near = two
    ? [leg1, walk(end(leg1), opposite(d2), n2), over && walk(end(over), d2, n2)]
    : [walk(me, opposite(d1), n1), over, n1 > 1 ? walk(me, d1, n1 - 1) : null]
  const wrongs = [...new Set(near.filter((x): x is number[] => !!x && x.length > 0).map(end))].filter((i) => i !== goal && i !== me).slice(0, 2)
  const places = shuffle(PLACES).slice(0, 1 + wrongs.length)
  const cells = townMap(me, [[goal, places[0]], ...wrongs.map((w, i): [number, TownPlace] => [w, places[i + 1]])], 2)
  const ans = places[0]
  const extras = shuffle(cells.filter((p): p is TownPlace => !!p && !places.includes(p)))
  const route = two ? `${d1.go} ${n1}칸, ${d2.go} ${n2}칸` : `${d1.go} ${n1}칸`
  const routeSay = two ? `${d1.go} ${nativeNum(n1)} 칸, ${d2.go} ${nativeNum(n2)} 칸` : `${d1.go} ${nativeNum(n1)} 칸`
  return {
    kind: 'town',
    show: { town: { cols: COLS, cells, me, goal, path } },
    prompt: `🧒가 ${route} 가면 어디에 도착할까요?`,
    say: `내가 ${routeSay} 가면 어디에 도착할까? 손가락으로 한 칸씩 따라가 봐요.`,
    choices: shuffle([...places, ...extras].slice(0, 3)).map((p) => both(p.emoji, p.name)),
    answer: ans.name,
    reveal: { emoji: ans.emoji, text: ans.name, say: `${routeSay}! ${ans.name}에 도착했어요.` },
  }
}

/** 어느 쪽으로 가야 할까? */
function townWay(): ChoiceQuestion {
  const me = rand(0, COLS * ROWS - 1)
  const ways = DIRS.flatMap((d) => [1, 2, 3].map((n) => ({ d, n, path: walk(me, d, n) }))).filter(
    (w): w is { d: Dir; n: number; path: number[] } => !!w.path,
  )
  const { d, n, path } = pick(ways)
  const goal = end(path)
  const target = pick(PLACES)
  const cells = townMap(me, [[goal, target]], 3)
  return {
    kind: 'town',
    show: { town: { cols: COLS, cells, me, goal, path } },
    prompt: `🧒가 ${target.name}에 가려면 어느 쪽으로 가야 할까요?`,
    say: `내가 ${target.name}에 가려면 어느 쪽으로 가야 할까?`,
    choices: shuffle([d, opposite(d), pick(across(d))]).map((x) => ({ id: x.id, emoji: x.arrow, text: x.id, name: x.id })),
    answer: d.id,
    reveal: { emoji: d.arrow, text: `${d.go} ${n}칸`, say: `${d.go} ${nativeNum(n)} 칸 가면 ${target.name}${iGa(target.name)} 나와요!` },
  }
}

function makeTown(): ChoiceQuestion {
  if (Math.random() < 0.4) return townWay()
  for (let g = 0; g < 100; g++) {
    const q = tryTownGo()
    if (q) return q
  }
  return townWay()
}

export const NINE_MAKERS = {
  times: makeTimes,
  half: makeHalf,
  cups: makeCups,
  weather: makeWeather,
  cook: makeCook,
  town: makeTown,
}
export type NineKind = keyof typeof NINE_MAKERS
export const makeNineRound = (kind: NineKind, count: number) => unique(count, NINE_MAKERS[kind])
