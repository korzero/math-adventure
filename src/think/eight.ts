// 생각 놀이: 수 크기 비교, 그래프 읽기, 색 섞기, 과학 놀이, 하는 일, 우리나라, 누구일까?
import type { Choice, ChoiceQuestion } from '../game/choice'
import { countWord, eulReul, eunNeun, hasBatchim, iGa, ieyo, nativeNum, waGwa } from '../game/korean'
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

// ---------- 수 크기 비교 ----------

const SIGN: Record<string, Choice> = {
  '>': { id: '>', text: '>', name: '왼쪽이 큰 표시' },
  '<': { id: '<', text: '<', name: '오른쪽이 큰 표시' },
  '=': { id: '=', text: '=', name: '같다 표시' },
}

/** 헷갈리기 쉬운 두 수: 자리를 바꾼 수(34·43), 십의 자리만 같은 수 */
function twoNumbers(): [number, number] {
  const r = Math.random()
  if (r < 0.12) {
    const n = rand(1, 50)
    return [n, n]
  }
  if (r < 0.4) {
    const t = rand(1, 4)
    let o = rand(1, 9)
    while (o === t || o * 10 + t > 99) o = rand(1, 9)
    return shuffle([t * 10 + o, o * 10 + t]) as [number, number]
  }
  if (r < 0.65) {
    const t = rand(1, 4) * 10
    const a = t + rand(0, 9)
    let b = t + rand(0, 9)
    while (b === a) b = t + rand(0, 9)
    return [a, b]
  }
  const a = rand(1, 50)
  let b = rand(1, 50)
  while (b === a) b = rand(1, 50)
  return [a, b]
}

function makeCompare(): ChoiceQuestion {
  if (Math.random() < 0.6) {
    const [a, b] = twoNumbers()
    const ans = a > b ? '>' : a < b ? '<' : '='
    const tell = a === b ? `${a}${waGwa(a)} ${b}${eunNeun(b)} 같아요.` : `${a}${eunNeun(a)} ${b}보다 ${a > b ? '커요' : '작아요'}.`
    return {
      kind: 'compare',
      show: { parts: [String(a), '?', String(b)] },
      prompt: '어떤 표시가 들어갈까요? 🐊 악어 입은 큰 수 쪽으로 벌려요.',
      say: `${a}하고 ${b}, 어느 쪽이 더 클까? 악어 입은 큰 수 쪽으로 벌려요.`,
      choices: [SIGN['>'], SIGN['<'], SIGN['=']],
      answer: ans,
      reveal: { text: `${a} ${ans} ${b}`, say: tell },
    }
  }
  // 세 수 중 가장 큰 수 · 가장 작은 수
  const t = rand(1, 4)
  const o = rand(1, 9)
  const pool = [...new Set([t * 10 + o, o * 10 + t, t * 10 + rand(0, 9), (t + 1) * 10 + rand(0, 9), rand(5, 60)])].filter((n) => n > 0 && n < 100)
  const nums = shuffle(pool).slice(0, 3)
  while (nums.length < 3) {
    const n = rand(1, 60)
    if (!nums.includes(n)) nums.push(n)
  }
  const big = Math.random() < 0.6
  const ans = big ? Math.max(...nums) : Math.min(...nums)
  return {
    kind: 'compare',
    show: { emoji: '🐊' },
    prompt: big ? '가장 큰 수는 무엇일까요?' : '가장 작은 수는 무엇일까요?',
    say: `${nums.join(', ')}. 이 중에서 가장 ${big ? '큰' : '작은'} 수는? 십의 자리부터 견주어 봐요.`,
    choices: nums.map(numOpt),
    answer: String(ans),
    reveal: { text: String(ans), say: `가장 ${big ? '큰' : '작은'} 수는 ${ans}! 십의 자리 수를 먼저 견주었지요?` },
  }
}

// ---------- 그래프 읽기 ----------

/** 그림그래프: 친구들이 고른 것 (count는 친구 수) */
const GRAPH_SETS: { title: string; say: string; who: (name: string) => string; items: [string, string][] }[] = [
  { title: '좋아하는 과일', say: '친구들이 좋아하는 과일', who: (n) => `${n}${eulReul(n)} 좋아하는 친구`, items: [['🍎', '사과'], ['🍌', '바나나'], ['🍇', '포도'], ['🍓', '딸기']] },
  { title: '좋아하는 동물', say: '친구들이 좋아하는 동물', who: (n) => `${n}${eulReul(n)} 좋아하는 친구`, items: [['🐶', '강아지'], ['🐱', '고양이'], ['🐰', '토끼'], ['🐼', '판다']] },
  { title: '타고 온 것', say: '친구들이 유치원에 타고 온 것', who: (n) => `${n}${eulReul(n)} 타고 온 친구`, items: [['🚌', '버스'], ['🚗', '자동차'], ['🚲', '자전거'], ['🛴', '킥보드']] },
  { title: '좋아하는 간식', say: '친구들이 좋아하는 간식', who: (n) => `${n}${eulReul(n)} 좋아하는 친구`, items: [['🍪', '쿠키'], ['🍩', '도넛'], ['🍫', '초콜릿'], ['🍿', '팝콘']] },
  { title: '좋아하는 색', say: '친구들이 좋아하는 색', who: (n) => `${n}${eulReul(n)} 좋아하는 친구`, items: [['❤️', '빨강'], ['💛', '노랑'], ['💙', '파랑'], ['💚', '초록']] },
]

function makeGraph(): ChoiceQuestion {
  const set = pick(GRAPH_SETS)
  const kinds = shuffle(set.items).slice(0, Math.random() < 0.5 ? 3 : 4)
  const counts = shuffle([1, 2, 3, 4, 5, 6]).slice(0, kinds.length) // 서로 다른 수라서 가장 많은 것이 하나예요
  const rows = kinds.map(([emoji, name], i) => ({ emoji, name, count: counts[i] }))
  const type = rand(0, 2)
  const sorted = [...rows].sort((x, y) => y.count - x.count)
  if (type === 0) {
    const most = Math.random() < 0.6
    const ans = most ? sorted[0] : sorted[sorted.length - 1]
    const others = shuffle(rows.filter((r) => r !== ans)).slice(0, 2)
    return {
      kind: 'graph',
      show: { graph: { title: set.title, rows, ask: [ans.emoji] } },
      prompt: `${set.title}: 가장 ${most ? '많은' : '적은'} 것은 무엇일까요?`,
      say: `${set.say}${eulReul(set.say)} 그래프로 나타냈어요. 가장 ${most ? '많은' : '적은'} 것은 무엇일까?`,
      choices: shuffle([ans, ...others]).map((r) => both(r.emoji, r.name)),
      answer: ans.name,
      reveal: { text: `${ans.name} ${ans.count}명`, say: `${set.who(ans.name)}가 ${nativeNum(ans.count)} 명, 가장 ${most ? '많아요' : '적어요'}!` },
    }
  }
  if (type === 1) {
    const r = pick(rows)
    return {
      kind: 'graph',
      show: { graph: { title: set.title, rows, ask: [r.emoji] } },
      prompt: `${set.who(r.name)}는 몇 명일까요?`,
      say: `${set.say}${eulReul(set.say)} 그래프로 나타냈어요. ${set.who(r.name)}는 몇 명일까?`,
      choices: shuffle([r.count, ...twoOthers(r.count, [r.count + 1, r.count - 1, r.count + 2])]).map(numOpt),
      answer: String(r.count),
      reveal: { text: `${r.count}명`, say: `${set.who(r.name)}는 ${nativeNum(r.count)} 명!` },
    }
  }
  const [x, y] = shuffle(rows).slice(0, 2).sort((p, q) => q.count - p.count)
  const d = x.count - y.count
  return {
    kind: 'graph',
    show: { graph: { title: set.title, rows, ask: [x.emoji, y.emoji] } },
    prompt: `${x.name}${eunNeunW(x.name)} ${y.name}보다 몇 명 더 많을까요?`,
    say: `${set.say}${eulReul(set.say)} 그래프로 나타냈어요. ${x.name}${eunNeunW(x.name)} ${y.name}보다 몇 명 더 많을까? 두 줄을 나란히 견주어 봐요.`,
    choices: shuffle([d, ...twoOthers(d, [d + 1, d + 2, d - 1, x.count])]).map(numOpt),
    answer: String(d),
    reveal: { text: `${x.count} − ${y.count} = ${d}`, say: `${x.name} ${nativeNum(x.count)} 명, ${y.name} ${nativeNum(y.count)} 명. ${nativeNum(d)} 명 더 많아요!` },
  }
}

// ---------- 색 섞기 ----------

const COLOR: Record<string, string> = {
  빨강: '❤️', 노랑: '💛', 파랑: '💙', 주황: '🧡', 초록: '💚', 보라: '💜', 하양: '🤍', 분홍: '🩷', 검정: '🖤', 회색: '🩶', 갈색: '🤎',
}
/** [섞는 색, 섞는 색, 나오는 색, 틀린 보기로 쓸 만한 색] */
const MIX: [string, string, string, string[]][] = [
  ['빨강', '노랑', '주황', ['초록', '보라', '분홍']],
  ['파랑', '노랑', '초록', ['주황', '보라', '갈색']],
  ['빨강', '파랑', '보라', ['주황', '초록', '분홍']],
  ['빨강', '하양', '분홍', ['보라', '주황', '회색']],
  ['검정', '하양', '회색', ['분홍', '파랑', '갈색']],
]
const colorOpt = (name: string): Choice => ({ id: COLOR[name], emoji: COLOR[name], text: name, name })

function makeColorMix(): ChoiceQuestion {
  const [a, b, c, wrongs] = pick(MIX)
  const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a]
  const say = `${x}하고 ${y}${eulReul(y)} 섞으면 ${c}!`
  if (Math.random() < 0.65) {
    return {
      kind: 'colormix',
      show: { parts: [COLOR[x], '+', COLOR[y], '=', '?'] },
      prompt: `${x} 물감과 ${y} 물감을 섞으면 무슨 색이 될까요?`,
      say: `${x} 물감하고 ${y} 물감을 섞으면 무슨 색이 될까?`,
      choices: shuffle([c, ...shuffle(wrongs).slice(0, 2)]).map(colorOpt),
      answer: COLOR[c],
      reveal: { text: c, say },
    }
  }
  const others = shuffle(Object.keys(COLOR).filter((k) => k !== y && k !== x && k !== c && k !== '하양')).slice(0, 2)
  return {
    kind: 'colormix',
    show: { parts: [COLOR[x], '+', '?', '=', COLOR[c]] },
    prompt: `${x}에 무슨 색을 섞어야 ${c}${iGa(c)} 될까요?`,
    say: `${x} 물감에 무슨 색을 섞으면 ${c}${iGa(c)} 될까?`,
    choices: shuffle([y, ...others]).map(colorOpt),
    answer: COLOR[y],
    reveal: { text: y, say },
  }
}

// ---------- 과학 놀이 ----------

/** [그림, 이름, 뜰까?] */
const FLOAT: [string, string, boolean][] = [
  ['🍃', '나뭇잎', true], ['🪨', '돌멩이', false], ['🦆', '오리 장난감', true], ['🪙', '동전', false],
  ['⚽', '공', true], ['🔑', '열쇠', false], ['🪵', '나무토막', true], ['🥄', '쇠숟가락', false], ['🍎', '사과', true], ['⚓', '닻', false],
]
/** [그림, 이름, 자석에 붙을까?] */
const MAGNET: [string, string, boolean][] = [
  ['📎', '클립', true], ['🔩', '나사못', true], ['🧷', '옷핀', true], ['✏️', '연필', false],
  ['📄', '종이', false], ['🧸', '곰 인형', false], ['🍎', '사과', false], ['🥢', '나무젓가락', false],
]
/** [그림, 화면 글, 물음, 정답, 틀린 보기 둘, 맞힌 뒤 말] */
const SCIENCE: [string, string, string, string, [string, string], string][] = [
  ['🧊', '얼음을 햇볕에 두면?', '얼음을 햇볕에 두면 어떻게 될까?', '녹아서 물이 돼요', ['점점 커져요', '돌이 돼요'], '얼음은 따뜻하면 녹아서 물이 돼요.'],
  ['💧', '물을 꽁꽁 얼리면?', '물을 냉동실에 넣어 꽁꽁 얼리면 무엇이 될까?', '얼음', ['수증기', '모래'], '물이 꽁꽁 얼면 얼음이 돼요.'],
  ['♨️', '물을 끓이면?', '물을 펄펄 끓이면 무엇이 올라갈까?', '김(수증기)', ['얼음', '모래'], '물이 끓으면 김이 되어 하늘로 올라가요.'],
  ['🌱', '씨앗이 자라려면?', '씨앗이 싹을 틔우고 자라려면 무엇이 필요할까?', '물과 햇빛', ['사탕과 과자', '어둠과 쓰레기'], '식물은 물과 햇빛을 먹고 자라요.'],
  ['🌧️', '먹구름이 끼었어요', '하늘에 시커먼 먹구름이 잔뜩 끼었어요. 곧 어떻게 될까?', '비가 와요', ['해가 쨍쨍해요', '무지개가 떠요'], '먹구름이 끼면 비가 오기 쉬워요. 우산을 챙겨요.'],
  ['🌈', '무지개가 떴어요', '무지개는 언제 잘 보일까?', '비 그친 뒤 해가 날 때', ['한밤중에', '눈이 펑펑 올 때'], '비가 그치고 해가 나면 무지개가 생겨요.'],
  ['🌞', '해와 그림자', '해를 등지고 서면 내 그림자는 어디에 생길까?', '내 앞쪽', ['해 쪽', '머리 위'], '그림자는 빛을 가린 반대쪽에 생겨요.'],
  ['🍦', '아이스크림', '더운 날 아이스크림을 밖에 오래 두면?', '녹아 버려요', ['더 꽁꽁 얼어요', '커다래져요'], '더우면 아이스크림이 녹아 흘러내려요.'],
  ['🎈', '풍선에 바람', '풍선에 바람을 자꾸 넣으면?', '커지다가 펑 터져요', ['작아져요', '무거워져요'], '공기를 넣으면 풍선이 커지고, 너무 많으면 펑!'],
  ['🌙', '낮과 밤', '해가 지고 나면 무엇이 와요?', '밤', ['아침', '점심'], '해가 지면 밤이 오고, 해가 뜨면 아침이 와요.'],
  ['🐛', '애벌레가 자라면', '애벌레가 번데기가 되고 나면 무엇이 될까?', '나비', ['개구리', '거미'], '애벌레 → 번데기 → 나비! 모습이 바뀌어요.'],
  ['👂', '소리를 막으면', '귀를 두 손으로 꼭 막으면 소리가 어떻게 들릴까?', '작게 들려요', ['더 크게 들려요', '그대로예요'], '귀를 막으면 소리가 작게 들려요.'],
]

function makeScience(): ChoiceQuestion {
  const r = Math.random()
  if (r < 0.3) {
    const [emoji, name, floats] = pick(FLOAT)
    return {
      kind: 'science',
      show: { emoji: `${emoji}💧`, text: `${name}${eulReul(name)} 물에 넣으면?` },
      prompt: `${name}${eulReul(name)} 물에 넣으면 어떻게 될까요?`,
      say: `${name}${eulReul(name)} 물에 퐁당 넣으면 어떻게 될까? 둥둥 뜰까, 가라앉을까?`,
      choices: [word('둥둥 떠요'), word('가라앉아요')],
      answer: floats ? '둥둥 떠요' : '가라앉아요',
      reveal: { text: floats ? '둥둥 떠요' : '가라앉아요', say: floats ? `${name}${eunNeunW(name)} 가벼워서 물에 둥둥 떠요.` : `${name}${eunNeunW(name)} 무거워서 물속으로 가라앉아요.` },
      layout: 'stack',
    }
  }
  if (r < 0.5) {
    const [emoji, name, sticks] = pick(MAGNET)
    return {
      kind: 'science',
      show: { emoji: `🧲${emoji}`, text: `${name}${eunNeunW(name)} 자석에?` },
      prompt: `${name}${eunNeunW(name)} 자석에 붙을까요?`,
      say: `자석을 ${name}에 가까이 대면 붙을까, 안 붙을까?`,
      choices: [word('찰싹 붙어요'), word('안 붙어요')],
      answer: sticks ? '찰싹 붙어요' : '안 붙어요',
      reveal: { text: sticks ? '찰싹 붙어요' : '안 붙어요', say: sticks ? `${name}${eunNeunW(name)} 쇠로 만들어서 자석에 찰싹 붙어요.` : `${name}${eunNeunW(name)} 쇠가 아니라서 자석에 붙지 않아요.` },
      layout: 'stack',
    }
  }
  const [emoji, text, say, ans, wrongs, after] = pick(SCIENCE)
  return {
    kind: 'science',
    show: { emoji, text },
    prompt: say,
    say,
    choices: shuffle([ans, ...wrongs]).map((t) => word(t)),
    answer: ans,
    reveal: { text: ans, say: after },
    layout: 'stack',
  }
}

// ---------- 하는 일 ----------

const JOBS: { emoji: string; name: string; does: string; tool: [string, string]; notTools: string[] }[] = [
  { emoji: '🧑‍🚒', name: '소방관', does: '불을 끄고 위험한 사람을 구해요', tool: ['🧯', '소화기'], notTools: [] },
  { emoji: '👮', name: '경찰관', does: '우리를 지켜 주고 길을 잃은 아이를 도와요', tool: ['🚓', '경찰차'], notTools: [] },
  { emoji: '🧑‍⚕️', name: '의사', does: '아픈 사람을 진찰하고 낫게 해 줘요', tool: ['🩺', '청진기'], notTools: [] },
  { emoji: '🧑‍🍳', name: '요리사', does: '맛있는 음식을 만들어요', tool: ['🍳', '프라이팬'], notTools: [] },
  { emoji: '🧑‍🏫', name: '선생님', does: '아이들을 가르쳐 줘요', tool: ['📚', '책'], notTools: [] },
  { emoji: '🧑‍🌾', name: '농부', does: '밭에서 쌀과 채소를 길러요', tool: ['🚜', '트랙터'], notTools: [] },
  { emoji: '🧑‍✈️', name: '조종사', does: '비행기를 운전해서 하늘을 날아요', tool: ['✈️', '비행기'], notTools: ['🚀'] },
  { emoji: '💇', name: '미용사', does: '머리카락을 예쁘게 잘라 줘요', tool: ['✂️', '가위'], notTools: [] },
  { emoji: '🧑‍🚀', name: '우주비행사', does: '로켓을 타고 우주에 가요', tool: ['🚀', '로켓'], notTools: ['✈️'] },
  { emoji: '🧑‍🎨', name: '화가', does: '멋진 그림을 그려요', tool: ['🎨', '물감'], notTools: [] },
  { emoji: '🧑‍🔬', name: '과학자', does: '궁금한 것을 실험해서 알아내요', tool: ['🔬', '현미경'], notTools: [] },
  { emoji: '🧑‍🔧', name: '정비사', does: '고장 난 자동차를 고쳐요', tool: ['🔧', '스패너'], notTools: [] },
]

function makeJob(): ChoiceQuestion {
  const j = pick(JOBS)
  const others = shuffle(JOBS.filter((x) => x !== j && !j.notTools.includes(x.tool[0]))).slice(0, 2)
  if (Math.random() < 0.55) {
    return {
      kind: 'jobs',
      show: { emoji: '❓', text: `${j.does}.` },
      prompt: '누가 하는 일일까요?',
      say: `${j.does}. 누가 하는 일일까?`,
      choices: shuffle([j, ...others]).map((x) => both(x.emoji, x.name)),
      answer: j.name,
      reveal: { emoji: j.emoji, text: j.name, say: `${j.name}${ieyo(j.name)}! ${j.does}.` },
    }
  }
  return {
    kind: 'jobs',
    show: { emoji: j.emoji, text: j.name },
    prompt: `${j.name}에게 꼭 필요한 것은 무엇일까요?`,
    say: `${j.name}에게 꼭 필요한 것은 무엇일까?`,
    choices: shuffle([j, ...others]).map((x) => both(x.tool[0], x.tool[1])),
    answer: j.tool[1],
    reveal: { emoji: j.tool[0], text: j.tool[1], say: `${j.name}${eunNeunW(j.name)} ${j.tool[1]}${eulReul(j.tool[1])} 써요. ${j.does}.` },
  }
}

// ---------- 우리나라 ----------

/** [그림, 물음, 정답, 틀린 보기 둘, 맞힌 뒤 말, 보기 그림(있으면)] */
const KOREA: [string, string, string, [string, string], string, Record<string, string>?][] = [
  ['🎍', '설날 아침에 먹는 음식은 무엇일까요?', '떡국', ['송편', '팥빙수'], '설날에는 떡국을 먹고 한 살 더 먹어요.'],
  ['🌕', '추석에 빚어 먹는 떡은 무엇일까요?', '송편', ['떡국', '케이크'], '추석에는 가족이 모여 송편을 빚어요.'],
  ['🙇', '설날에 어른께 드리는 큰절을 뭐라고 할까요?', '세배', ['박수', '악수'], '"새해 복 많이 받으세요!" 하고 세배를 드려요.'],
  ['🌕', '추석 밤하늘에 뜨는 크고 둥근 달은?', '보름달', ['반달', '초승달'], '추석에는 둥근 보름달을 보며 소원을 빌어요.', { 보름달: '🌕', 반달: '🌓', 초승달: '🌙' }],
  ['🚩', '우리나라 국기의 이름은 무엇일까요?', '태극기', ['무궁화', '한복'], '우리나라 국기는 태극기예요.', { 태극기: '🇰🇷' }],
  ['🌺', '우리나라를 나타내는 꽃은 무엇일까요?', '무궁화', ['장미', '해바라기'], '무궁화는 우리나라 꽃이에요.', { 무궁화: '🌺', 장미: '🌹', 해바라기: '🌻' }],
  ['👗', '명절에 입는 우리나라 옷은 무엇일까요?', '한복', ['수영복', '우비'], '고운 한복을 입고 명절을 보내요.'],
  ['✍️', '가나다처럼 우리가 쓰는 글자 이름은?', '한글', ['알파벳', '숫자'], '우리 글자는 한글이에요.'],
  ['👑', '한글을 만든 임금님은 누구일까요?', '세종대왕', ['이순신', '단군'], '세종대왕이 백성을 위해 한글을 만들었어요.'],
  ['🎲', '설날에 윷을 던지며 하는 놀이는?', '윷놀이', ['줄넘기', '숨바꼭질'], '도, 개, 걸, 윷, 모! 윷놀이를 해요.'],
  ['🥬', '배추에 양념을 버무려 만드는 우리 음식은?', '김치', ['피자', '햄버거'], '김치는 우리나라를 대표하는 음식이에요.'],
  ['🏙️', '우리나라의 수도는 어디일까요?', '서울', ['부산', '제주'], '우리나라의 수도는 서울이에요.'],
  ['🪁', '바람 부는 날 하늘 높이 날리는 놀이는?', '연날리기', ['팽이치기', '제기차기'], '실을 잡고 연을 하늘 높이 날려요.', { 연날리기: '🪁' }],
]

function makeKorea(): ChoiceQuestion {
  const [emoji, ask, ans, wrongs, after, pics] = pick(KOREA)
  const opt = (t: string): Choice => (pics?.[t] ? both(pics[t], t) : word(t))
  return {
    kind: 'korea',
    show: { emoji },
    prompt: ask,
    say: ask.replace('무엇일까요?', '무엇일까?').replace('누구일까요?', '누구일까?').replace('어디일까요?', '어디일까?').replace('할까요?', '할까?'),
    choices: shuffle([ans, ...wrongs]).map(opt),
    answer: ans,
    reveal: { emoji: pics?.[ans], text: ans, say: after },
  }
}

// ---------- 누구일까? (조건 두 개로 찾기) ----------

const ANIMALS: [string, string][] = [['🐶', '강아지'], ['🐱', '고양이'], ['🐰', '토끼'], ['🐻', '곰'], ['🐷', '돼지'], ['🐸', '개구리']]
const THINGS: [string, string][] = [['🎈', '풍선'], ['🌂', '우산'], ['🍦', '아이스크림'], ['⚽', '공'], ['🌻', '꽃'], ['🎁', '선물']]

function makeLogic(): ChoiceQuestion {
  // 동물 둘 × 물건 둘 = 친구 넷. 단서 하나로는 둘이 남고, 둘을 함께 써야 하나가 남아요.
  const [a1, a2] = shuffle(ANIMALS).slice(0, 2)
  const [t1, t2] = shuffle(THINGS).slice(0, 2)
  const cards = [[a1, t1], [a1, t2], [a2, t1], [a2, t2]] as [string, string][][]
  const [ansA, ansT] = pick(cards)
  const otherA = ansA === a1 ? a2 : a1
  const otherT = ansT === t1 ? t2 : t1
  const animalClue = Math.random() < 0.5 ? `${ansA[1]}${ieyo(ansA[1])}.` : `${otherA[1]}${iGa(otherA[1])} 아니에요.`
  const thingClue = Math.random() < 0.5 ? `${ansT[1]}${eulReul(ansT[1])} 들고 있어요.` : `${otherT[1]}${eunNeunW(otherT[1])} 안 들었어요.`
  const clues = Math.random() < 0.5 ? [animalClue, thingClue] : [thingClue, animalClue]
  const card = ([a, t]: [string, string][]): Choice => ({
    id: `${a[1]}|${t[1]}`,
    emoji: `${a[0]}${t[0]}`,
    name: `${t[1]}${eulReul(t[1])} 든 ${a[1]}`,
    wide: true,
  })
  return {
    kind: 'logic',
    show: { emoji: '🧐', text: clues.join(' ') },
    prompt: '나는 누구일까요? 단서 두 개를 다 맞는 친구를 찾아요.',
    say: `나는 누구일까? ${clues.join(' ')} 두 가지를 다 맞는 친구를 찾아요.`,
    choices: shuffle(cards).map(card),
    answer: `${ansA[1]}|${ansT[1]}`,
    reveal: { emoji: `${ansA[0]}${ansT[0]}`, say: `${ansT[1]}${eulReul(ansT[1])} 든 ${ansA[1]}! 단서 두 개를 모두 썼어요.` },
  }
}

export const EIGHT_MAKERS = {
  compare: makeCompare,
  graph: makeGraph,
  colormix: makeColorMix,
  science: makeScience,
  jobs: makeJob,
  korea: makeKorea,
  logic: makeLogic,
}
export type EightKind = keyof typeof EIGHT_MAKERS
export const makeEightRound = (kind: EightKind, count: number) => unique(count, EIGHT_MAKERS[kind])
