// 한글 탑과 영어 탑: 1층부터 100층까지.
// 층마다 세균이나 바이러스가 지키고 있어서, 글자 하나를 세 번 찾으면 물리치고 올라가요
import { pick, shuffle } from '../game/questions'
import { compose, decompose } from './hangul'

export const TOP = 100
/** 한 층에서 같은 글자를 찾는 횟수 */
export const HITS = 3
/** 카드를 받는 층의 간격 */
export const CARD_EVERY = 5

interface Stage {
  title: string
  targets: string[]
  /** 보기 수 (앞 다섯 층, 뒤 다섯 층) */
  choices: [number, number]
  /** 다른 보기를 얼마나 닮게 (한글): far는 아무 글자, 나머지는 그 부분만 바꿔요 */
  near?: 'far' | 'jung' | 'cho' | 'jong' | 'mix'
  /** 영어: 다른 보기를 고를 글자·낱말 (앞에 있을수록 정답과 닮은 것을 골라요) */
  pool?: string[]
}

/** 열 층씩 한 묶음: 조금씩 어려워져요 */
const KO_STAGES: Stage[] = [
  { title: '가나다 들판', targets: [...'가나다라마바사아자하'], choices: [2, 3], near: 'far' },
  { title: '오솔길', targets: [...'차카타파고노도로모보'], choices: [3, 3], near: 'far' },
  { title: '숲속 나라', targets: [...'거너더러머구누두루무'], choices: [3, 4], near: 'jung' },
  { title: '구름 다리', targets: [...'기니디리미비시이지치'], choices: [4, 4], near: 'cho' },
  { title: '메아리 동굴', targets: [...'소조호코토포수주후부'], choices: [4, 4], near: 'mix' },
  { title: '받침 마을', targets: [...'강산달곰밥옷문별눈공'], choices: [4, 4], near: 'jong' },
  { title: '쌍둥이 성', targets: [...'까따빠싸짜꼬또뽀쏘쭈'], choices: [4, 5], near: 'mix' },
  { title: '별빛 계단', targets: [...'와워위의개배새해과귀'], choices: [5, 5], near: 'mix' },
  { title: '낱말 나라', targets: ['나비', '토끼', '사과', '기차', '포도', '모자', '우유', '바다', '구름', '하늘'], choices: [4, 5], near: 'mix' },
  { title: '공룡 우주', targets: ['공룡', '세균', '화산', '발톱', '익룡', '뼈다귀', '백혈구', '랍토르', '스테고사우루스', '티라노사우루스'], choices: [4, 4], near: 'mix' },
]

const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const abc = [...'abcdefghijklmnopqrstuvwxyz']
const EASY_EN = ['cat', 'dog', 'pig', 'sun', 'hat', 'bus', 'bed', 'cup', 'box', 'bag', 'fox', 'hen', 'pen', 'map', 'red', 'leg', 'ant', 'net', 'bat', 'cow', 'big', 'run', 'ten', 'six']
const MID_EN = ['blue', 'green', 'black', 'white', 'three', 'seven', 'bear', 'lion', 'frog', 'duck', 'four', 'five', 'nine', 'eight', 'brown', 'bird', 'fish', 'tree', 'book', 'ball', 'moon', 'star']
const LONG_EN = ['apple', 'banana', 'milk', 'bread', 'train', 'rabbit', 'monkey', 'flower', 'happy', 'robot', 'carrot', 'grapes', 'rocket', 'peach', 'tiger', 'sleepy', 'orange', 'yellow', 'purple']
const HERO_EN = ['germ', 'virus', 'soap', 'doctor', 'shield', 'hero', 'rainbow', 'elephant', 'strawberry', 'dinosaur', 'watermelon', 'airplane', 'penguin', 'body', 'heart', 'hospital', 'medicine', 'handwash']

/** 영어 탑: 큰 글자 → 작은 글자 → 듣고 찾기 → 낱말 */
const EN_STAGES: Stage[] = [
  { title: '큰 글자 들판', targets: ABC.slice(0, 10), choices: [2, 3], pool: ABC },
  { title: '큰 글자 언덕', targets: ABC.slice(10, 20), choices: [3, 3], pool: ABC },
  { title: '알파벳 다리', targets: [...'UVWXYZabcd'], choices: [3, 4] },
  { title: '작은 글자 숲', targets: abc.slice(4, 14), choices: [4, 4], pool: abc },
  { title: '작은 글자 강', targets: [...'opqrstuvwx'], choices: [4, 4], pool: abc },
  { title: '메아리 동굴', targets: [...'BDPECGTMNS'], choices: [4, 4], pool: ABC },
  { title: '짧은 낱말 마을', targets: EASY_EN.slice(0, 10), choices: [4, 4], pool: EASY_EN },
  { title: '색깔과 숫자 성', targets: MID_EN.slice(0, 10), choices: [4, 5], pool: MID_EN },
  { title: '낱말 메아리', targets: LONG_EN.slice(0, 10), choices: [4, 4], pool: LONG_EN },
  { title: '영웅 우주', targets: HERO_EN.slice(0, 10), choices: [4, 4], pool: HERO_EN },
]

/** 모양이 헷갈리는 글자: 어려운 층에서 먼저 보기로 내요 */
const LOOKALIKE = ['bdpq', 'mnhu', 'uvw', 'ilj', 'gqy', 'ft', 'ceo', 'sz', 'OQCG', 'BPRD', 'MNW', 'VWY', 'EF', 'IJL', 'UV', 'KX']

const likeness = (a: string, b: string) => {
  if (a.length === 1) return LOOKALIKE.some((g) => g.includes(a) && g.includes(b)) ? 1 : 0
  const same = [...a].filter((c, i) => b[i] === c).length
  return same * 2 + (a[0] === b[0] ? 2 : 0) - Math.abs(a.length - b.length)
}

/** 이름이 비슷하게 들리는 알파벳 */
const SOUND_ALIKE = ['bdpvt', 'mn', 'czg', 'gj', 'fs']
/** 헷갈리는 소리를 하나로 모은 글자: 가·카·까, 거·고 */
const CHO_SOUND: Record<string, string> = { ㅋ: 'ㄱ', ㄲ: 'ㄱ', ㅌ: 'ㄷ', ㄸ: 'ㄷ', ㅍ: 'ㅂ', ㅃ: 'ㅂ', ㅊ: 'ㅈ', ㅉ: 'ㅈ', ㅆ: 'ㅅ' }
const heard = (w: string) =>
  [...w]
    .map((c) => {
      const d = decompose(c)!
      return compose(CHO_SOUND[d.cho] ?? d.cho, d.jung === 'ㅓ' ? 'ㅗ' : d.jung, d.jong)
    })
    .join('')
/** 소리만 듣고는 가려내기 어려운 둘인지 */
export function soundsAlike(a: string, b: string): boolean {
  if (/[a-z]/i.test(a)) return a.length === 1 && SOUND_ALIKE.some((g) => g.includes(a.toLowerCase()) && g.includes(b.toLowerCase()))
  return heard(a) === heard(b)
}

function enChoices(stage: Stage, target: string, size: number, easy: boolean, listen: boolean): string[] {
  const pool = (stage.pool ?? (target < 'a' ? ABC : abc)).filter((x) => x !== target && !(listen && soundsAlike(target, x)))
  const order = shuffle(pool)
  if (!easy) order.sort((x, y) => likeness(target, y) - likeness(target, x))
  // 닮은 것 여섯 개 안에서 골라 볼 때마다 달라지게
  return shuffle([target, ...shuffle(order.slice(0, easy ? order.length : 6)).slice(0, size - 1)])
}

const CHO = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ']
const CHO_ALL = [...CHO, ...'ㄲㄸㅃㅆㅉ']
const JUNG = [...'ㅏㅓㅗㅜㅣ']
const JUNG_HARD = [...'ㅏㅓㅗㅜㅣㅐㅘㅝㅟㅢ']
/** 받침: 없음, ㄱ, ㄴ, ㄹ, ㅁ, ㅂ, ㅇ */
const JONGS = [0, 1, 4, 8, 16, 17, 21]

/** 한 글자에서 한 군데만 바꾼 글자 */
function twist(c: string, near: Stage['near']): string {
  const d = decompose(c)!
  const part = near === 'mix' ? pick(['cho', 'jung'] as const) : near
  if (part === 'jong') return compose(d.cho, d.jung, pick(JONGS))
  if (part === 'cho') return compose(pick(CHO_ALL.includes(d.cho) && !CHO.includes(d.cho) ? CHO_ALL : CHO), d.jung, d.jong)
  if (part === 'jung') return compose(d.cho, pick(JUNG.includes(d.jung) ? JUNG : JUNG_HARD), d.jong)
  return compose(pick(CHO), pick(JUNG))
}

function koChoices(stage: Stage, target: string, size: number, listen: boolean): string[] {
  const near = stage.near ?? 'mix'
  const out = new Set([target])
  const add = (c: string) => {
    if (!listen || !soundsAlike(target, c)) out.add(c)
  }
  const chars = [...target]
  for (let g = 0; out.size < size && g < 400; g++) {
    if (chars.length === 1) {
      // 처음 두 묶음은 배운 글자 가운데서 (모양이 많이 달라요)
      add(near === 'far' ? pick(stage.targets) : twist(target, near))
      continue
    }
    const at = Math.floor(Math.random() * chars.length)
    add(chars.map((c, i) => (i === at ? twist(c, 'mix') : c)).join(''))
  }
  return shuffle([...out])
}

// ---------- 카드 ----------

export type TowerCard =
  | { floor: number; kind: 'dino'; id: string; name: string; text: string; en?: string }
  | { floor: number; kind: 'cell' | 'germ' | 'virus'; art: string; name: string; text: string; en?: string }

/** 5층마다 한 장. 낮은 층부터 차례로 */
const KO_CARDS: TowerCard[] = [
  { floor: 5, kind: 'cell', art: 'plain', name: '백혈구 병사', text: '몸속을 돌며 세균을 찾아요.' },
  { floor: 10, kind: 'dino', id: 'tricera', name: '트리케라톱스', text: '뿔이 세 개예요.' },
  { floor: 15, kind: 'germ', art: 'green', name: '꼬마 세균', text: '아주아주 작아서 눈에 안 보여요.' },
  { floor: 20, kind: 'dino', id: 'stego', name: '스테고사우루스', text: '등에 커다란 판이 있어요.' },
  { floor: 25, kind: 'cell', art: 'shield', name: '백혈구 방패병', text: '세균이 못 들어오게 막아요.' },
  { floor: 30, kind: 'dino', id: 'brachio', name: '브라키오사우루스', text: '목이 아주 길어요.' },
  { floor: 35, kind: 'germ', art: 'purple', name: '충치 세균', text: '이를 안 닦으면 좋아해요.' },
  { floor: 40, kind: 'dino', id: 'ankylo', name: '안킬로사우루스', text: '꼬리에 망치가 달렸어요.' },
  { floor: 45, kind: 'cell', art: 'sword', name: '백혈구 기사', text: '용감하게 세균과 싸워요.' },
  { floor: 50, kind: 'dino', id: 'veloci', name: '벨로키랍토르', text: '달리기가 아주 빨라요.' },
  { floor: 55, kind: 'virus', art: 'blue', name: '감기 바이러스', text: '콧물이 나고 기침이 나게 해요.' },
  { floor: 60, kind: 'dino', id: 'dilopho', name: '딜로포사우루스', text: '머리에 볏이 두 개 있어요.' },
  { floor: 65, kind: 'cell', art: 'medal', name: '백혈구 대장', text: '친구 백혈구들을 이끌어요.' },
  { floor: 70, kind: 'dino', id: 'carno', name: '카르노타우루스', text: '눈 위에 뿔이 있어요.' },
  { floor: 75, kind: 'germ', art: 'orange', name: '배탈 세균', text: '상한 음식에 숨어 있어요.' },
  { floor: 80, kind: 'dino', id: 'spino', name: '스피노사우루스', text: '등에 돛이 있고 헤엄을 쳐요.' },
  { floor: 85, kind: 'cell', art: 'general', name: '백혈구 장군', text: '몸을 지키는 가장 멋진 장군!' },
  { floor: 90, kind: 'dino', id: 'gigano', name: '기가노토사우루스', text: '아주 커다란 사냥꾼이에요.' },
  { floor: 95, kind: 'germ', art: 'king', name: '세균 대왕', text: '비누 거품을 가장 무서워해요.' },
  { floor: 100, kind: 'dino', id: 'tyranno', name: '티라노사우루스', text: '탑 꼭대기의 황금 카드!' },
]

const EN_CARDS: TowerCard[] = [
  { floor: 5, kind: 'cell', art: 'plain', name: '백혈구 친구', en: 'white blood cell', text: '영어로는 화이트 블러드 셀!' },
  { floor: 10, kind: 'virus', art: 'green', name: '꼬마 바이러스', en: 'virus', text: '세균보다 훨씬 더 작아요.' },
  { floor: 15, kind: 'dino', id: 'parasauro', name: '파라사우롤로푸스', en: 'dinosaur', text: '볏으로 부웅 소리를 냈어요.' },
  { floor: 20, kind: 'cell', art: 'doctor', name: '백혈구 의사', en: 'doctor', text: '아픈 곳을 찾아가 고쳐 줘요.' },
  { floor: 25, kind: 'germ', art: 'yellow', name: '먼지 세균', en: 'germ', text: '청소를 하면 사라져요.' },
  { floor: 30, kind: 'virus', art: 'red', name: '독감 바이러스', en: 'flu', text: '예방 주사를 맞으면 막을 수 있어요.' },
  { floor: 35, kind: 'dino', id: 'iguano', name: '이구아노돈', en: 'big thumb', text: '엄지손톱이 뾰족해요.' },
  { floor: 40, kind: 'cell', art: 'shield', name: '백혈구 수비대장', en: 'shield', text: '방패로 바이러스를 막아요.' },
  { floor: 45, kind: 'virus', art: 'purple', name: '변신 바이러스', en: 'change', text: '모습을 자꾸자꾸 바꿔요.' },
  { floor: 50, kind: 'dino', id: 'allo', name: '알로사우루스', en: 'sharp teeth', text: '이빨이 톱니처럼 날카로워요.' },
  { floor: 55, kind: 'cell', art: 'cape', name: '백혈구 영웅', en: 'hero', text: '망토를 휘날리며 출동해요.' },
  { floor: 60, kind: 'germ', art: 'orange', name: '흙장난 세균', en: 'dirty hands', text: '놀고 나서 손을 씻으면 없어져요.' },
  { floor: 65, kind: 'virus', art: 'orange', name: '재채기 바이러스', en: 'achoo', text: '팔꿈치로 입을 가리면 못 날아가요.' },
  { floor: 70, kind: 'dino', id: 'diplo', name: '디플로도쿠스', en: 'long tail', text: '꼬리가 아주아주 길어요.' },
  { floor: 75, kind: 'cell', art: 'magic', name: '백혈구 마법사', en: 'magic', text: '항체를 만들어 세균을 꼼짝 못 하게 해요.' },
  { floor: 80, kind: 'germ', art: 'king', name: '세균 임금님', en: 'king', text: '햇볕과 비누를 무서워해요.' },
  { floor: 85, kind: 'virus', art: 'king', name: '바이러스 대왕', en: 'virus king', text: '튼튼한 몸에는 들어오지 못해요.' },
  { floor: 90, kind: 'dino', id: 'tricera', name: '트리케라톱스', en: 'three horns', text: '뿔이 셋, 트리는 셋이라는 뜻이에요.' },
  { floor: 95, kind: 'cell', art: 'general', name: '백혈구 장군', en: 'general', text: '바이러스 대왕을 물리쳤어요!' },
  { floor: 100, kind: 'cell', art: 'gold', name: '황금 백혈구', en: 'super hero', text: '탑 꼭대기의 전설의 영웅!' },
]

// ---------- 탑 두 개 ----------

export interface TowerSpec {
  lang: 'ko' | 'en'
  title: string
  /** 탑을 오르는 주인공 */
  hero: string
  stages: Stage[]
  cards: TowerCard[]
}
export const TOWERS: Record<'ko' | 'en', TowerSpec> = {
  ko: { lang: 'ko', title: '한글 탑', hero: '🦖', stages: KO_STAGES, cards: KO_CARDS },
  en: { lang: 'en', title: '영어 탑', hero: ':wbc', stages: EN_STAGES, cards: EN_CARDS },
}

export const stageOf = (t: TowerSpec, floor: number) => t.stages[Math.floor((floor - 1) / 10)]
export const targetOf = (t: TowerSpec, floor: number) => stageOf(t, floor).targets[(floor - 1) % 10]
/** 글자를 가리고 소리만 들려줄 때: 처음 오르는 층은 한 번 보고 나서부터, 올랐던 층은 처음부터 (모양만 맞추지 않게) */
export const hiddenAt = (floor: number, hit: number, best: number) => floor <= best || hit > 0
export const cardAt = (t: TowerSpec, floor: number) => t.cards.find((c) => c.floor === floor)

/** 이 층의 보기: 정답 하나와 닮은 것들. 부를 때마다 자리와 보기가 바뀌어요. 소리만 들을 때(listen)는 소리가 헷갈리는 것을 빼요 */
export function towerChoices(t: TowerSpec, floor: number, listen = false): string[] {
  const stage = stageOf(t, floor)
  const size = stage.choices[(floor - 1) % 10 < 5 ? 0 : 1]
  return t.lang === 'ko' ? koChoices(stage, targetOf(t, floor), size, listen) : enChoices(stage, targetOf(t, floor), size, floor <= 20, listen)
}

/** 층을 지키는 세균·바이러스. 카드가 나오는 층은 왕관을 쓴 대장이에요 */
export interface Enemy {
  kind: 'germ' | 'virus'
  art: string
  name: string
}
const COLORS = ['green', 'purple', 'orange', 'blue', 'yellow', 'red']
export function enemyAt(floor: number): Enemy {
  const kind = floor % 2 ? 'germ' : 'virus'
  if (floor % CARD_EVERY === 0) return { kind, art: 'king', name: kind === 'germ' ? '세균 대장' : '바이러스 대장' }
  return { kind, art: COLORS[(floor * 5) % COLORS.length], name: kind === 'germ' ? '세균' : '바이러스' }
}
