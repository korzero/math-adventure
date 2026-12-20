import type { ChoiceQuestion } from '../game/choice'
import type { Op, WorldId } from '../game/data'

/** 문제 하나를 푼 기록 */
export interface Attempt {
  t: number // 끝낸 시각(ms)
  d: string // 기기 시간 기준 날짜 YYYY-MM-DD
  w: WorldId
  l: number // 단계 (놀이터 미니게임은 20번대)
  op: Op
  a: number
  b: number
  c?: number // 세 수 더하기의 세 번째 수, 뛰어 세기 간격
  ok: boolean // 처음에 바로 맞혔는지
  tries: number
  ms: number // 걸린 시간
  np?: boolean // 숫자만 모드로 풀었는지
}

export interface Settings {
  dailyGoal: number // 하루 목표 판 수
  slowSpeech: boolean
  numbersOnly: boolean // 그림 없이 식만 보기
  timeLimit: number // 하루 이용 시간 알림(분), 0이면 끔
  voicePraise: boolean // 녹음한 칭찬 틀기
  roundSize: number // 한 판 문제 수
  f1: boolean // 미리 만든 F1 목소리로 읽기
  voice: string // f1을 안 쓸 때 읽을 기기 목소리(voiceURI). 비어 있으면 기기 설정 그대로
  childName: string // 아이 이름 (내 이름 쓰기, 칭찬할 때 불러 주기). 비어 있으면 안 씀
}

export type ShopSlot = 'buddy' | 'hat' | 'deco' | 'bg'

/** 꼬마 놀이방(동생용)에서 그린 그림 */
export type Artwork =
  | { id: string; t: number; kind: 'color'; pic: string; fills: Record<string, string> }
  | { id: string; t: number; kind: 'draw'; img: string }

/** 꼬마 놀이방 기록. 형·언니의 별, 스티커, 학습 기록과는 따로 둡니다. */
export interface Little {
  stamps: number // 지금 도장판에 찍힌 도장(0~9)
  trophies: number // 도장판을 다 채운 횟수
  plays: number // 끝낸 놀이 수
  gallery: Artwork[]
}

export const MAX_COLORINGS = 24
export const MAX_DRAWINGS = 8

export interface Progress {
  stars: number // 쓸 수 있는 별
  stickers: string[]
  /** "animal-1" 같은 키 → 처음에 바로 맞힌 문제 수의 최고 기록 */
  best: Record<string, number>
  log: Attempt[]
  daily: { date: string; rounds: number; seconds: number; extended: boolean }
  goalDays: string[]
  settings: Settings
  shop: { owned: string[]; equip: Partial<Record<ShopSlot, string>> }
  traced: Record<string, number> // 숫자 따라 쓰기 성공 횟수
  little: Little
  /** 한글 놀이 종류별 기록: 푼 문제 수, 처음에 바로 맞힌 수 */
  hangul: Record<string, { n: number; ok: number }>
  /** 생각 놀이(시계·돈·규칙) 종류별 기록 */
  think: Record<string, { n: number; ok: number }>
  /** 오늘의 낱말로 모은 낱말(모은 순서)과 마지막으로 받은 날 */
  words: string[]
  wordDate: string
  /** 한글 놀이·놀이터에서 틀린 문제 (보기를 골라 푸는 놀이만). 다시 하기에서 맞히면 빠져요 */
  missed: Missed[]
  /** 오늘의 도전을 끝낸 날 */
  challengeDays: string[]
  /** 날마다 한 놀이 (주간 보고용): 날짜, 놀이 이름(영역:종류), 문제 수, 바로 맞힌 수 */
  acts: Act[]
  /** 날마다 쓴 시간(초) */
  usage: Record<string, number>
  /** 생활 칭찬판: 날짜 → 한 일 */
  chores: Record<string, string[]>
  /** 아이가 쓴 편지 */
  letters: Letter[]
  /** 양치·정리 타이머를 끝낸 횟수 (날짜 → 종류들) */
  timers: Record<string, string[]>
  /** 씨앗 키우기 */
  garden: Garden
  /** 한글 탑·영어 탑: 올라간 가장 높은 층 (카드도 이 층으로 정해져요) */
  tower: number
  towerEn: number
}

/** 씨앗 키우기: 지금 키우는 식물과 다 키운 식물 */
export interface Garden {
  seed: string // 지금 키우는 씨앗 (''이면 아직 안 심음)
  stage: number // 0 씨앗 ~ 5 꽃·열매
  water: string // 마지막으로 물 준 날
  sun: string // 마지막으로 햇빛 쬔 날
  days: string[] // 물과 햇빛을 다 준 날 (지금 식물)
  bloomed: string[] // 다 키운 씨앗들 (차례대로)
}
export const MAX_BLOOMED = 60
export const GARDEN_LAST = 5

export interface Act {
  d: string
  k: string
  n: number
  ok: number
}
export interface Letter {
  id: string
  t: number
  to: string
  lines: string[]
  deco: string
}
export const MAX_LETTERS = 30
const KEEP_DAYS = 35

export type MissedArea = 'think' | 'hangul'
export interface Missed {
  area: MissedArea
  q: ChoiceQuestion
}
const MAX_MISSED = 40

export const ROUND_SIZES = [5, 8, 10]

const KEY = 'math-adventure-v1'
const MAX_LOG = 3000
const MAX_GOAL_DAYS = 400

const DEFAULT_SETTINGS: Settings = {
  dailyGoal: 3,
  slowSpeech: false,
  numbersOnly: false,
  timeLimit: 0,
  voicePraise: true,
  roundSize: 10,
  f1: false,
  voice: '',
  childName: '',
}

export const emptyProgress = (settings: Settings = DEFAULT_SETTINGS): Progress => ({
  stars: 0,
  stickers: [],
  best: {},
  log: [],
  daily: { date: '', rounds: 0, seconds: 0, extended: false },
  goalDays: [],
  settings,
  shop: { owned: ['b-dog', 'bg-basic'], equip: { buddy: 'b-dog', bg: 'bg-basic' } },
  traced: {},
  little: { stamps: 0, trophies: 0, plays: 0, gallery: [] },
  hangul: {},
  think: {},
  words: [],
  wordDate: '',
  missed: [],
  challengeDays: [],
  acts: [],
  usage: {},
  chores: {},
  letters: [],
  timers: {},
  garden: { seed: '', stage: 0, water: '', sun: '', days: [], bloomed: [] },
  tower: 0,
  towerEn: 0,
})

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const arr = <T,>(x: unknown, ok: (v: unknown) => boolean): T[] => (Array.isArray(x) ? (x.filter(ok) as T[]) : [])
const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d)
const str = (x: unknown) => typeof x === 'string'

/** 저장된 값이나 백업 파일을 믿지 않고 모양을 맞춰 읽습니다 */
function normalizeProgress(raw: unknown): Progress {
  const base = emptyProgress()
  if (!isObj(raw)) return base
  const daily = isObj(raw.daily) ? raw.daily : {}
  const settings = isObj(raw.settings) ? raw.settings : {}
  const shop = isObj(raw.shop) ? raw.shop : {}
  const equip = isObj(shop.equip) ? shop.equip : {}
  const owned = arr<string>(shop.owned, str)
  const pickEquip = (slot: ShopSlot) => (str(equip[slot]) && owned.includes(equip[slot] as string) ? (equip[slot] as string) : undefined)
  const numRecord = (x: unknown) =>
    isObj(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v === 'number')) as Record<string, number> : {}

  return {
    stars: Math.max(0, num(raw.stars, 0)),
    stickers: arr<string>(raw.stickers, str),
    best: numRecord(raw.best),
    log: arr<Attempt>(raw.log, (x) => isObj(x) && typeof x.op === 'string' && typeof x.a === 'number' && typeof x.b === 'number'),
    daily: {
      date: str(daily.date) ? (daily.date as string) : '',
      rounds: num(daily.rounds, 0),
      seconds: num(daily.seconds, 0),
      extended: daily.extended === true,
    },
    goalDays: arr<string>(raw.goalDays, str),
    settings: {
      dailyGoal: num(settings.dailyGoal, base.settings.dailyGoal),
      slowSpeech: settings.slowSpeech === true,
      numbersOnly: settings.numbersOnly === true,
      timeLimit: num(settings.timeLimit, 0),
      voicePraise: settings.voicePraise !== false,
      f1: settings.f1 === true,
      voice: str(settings.voice) ? (settings.voice as string).slice(0, 300) : '',
      childName: str(settings.childName) ? cleanName(settings.childName as string) : '',
      roundSize: ROUND_SIZES.includes(settings.roundSize as number) ? (settings.roundSize as number) : base.settings.roundSize,
    },
    shop: {
      owned: owned.length ? [...new Set(['b-dog', 'bg-basic', ...owned])] : base.shop.owned,
      equip: {
        buddy: pickEquip('buddy') ?? 'b-dog',
        hat: pickEquip('hat'),
        deco: pickEquip('deco'),
        bg: pickEquip('bg') ?? 'bg-basic',
      },
    },
    traced: numRecord(raw.traced),
    little: normalizeLittle(raw.little),
    hangul: kindStats(raw.hangul),
    think: kindStats(raw.think),
    words: [...new Set(arr<string>(raw.words, str))],
    wordDate: str(raw.wordDate) ? (raw.wordDate as string) : '',
    missed: arr<Missed>(raw.missed, isMissed).slice(-MAX_MISSED * 2),
    challengeDays: arr<string>(raw.challengeDays, str).slice(-MAX_GOAL_DAYS),
    acts: arr<Act>(raw.acts, (a) => isObj(a) && str(a.d) && str(a.k) && typeof a.n === 'number' && typeof a.ok === 'number').slice(-1500),
    usage: recentDays(numRecord(raw.usage)),
    chores: recentDays(strListRecord(raw.chores)),
    letters: arr<Letter>(
      raw.letters,
      (l) => isObj(l) && str(l.id) && typeof l.t === 'number' && str(l.to) && str(l.deco) && Array.isArray(l.lines) && l.lines.every(str),
    ).slice(-MAX_LETTERS),
    timers: recentDays(strListRecord(raw.timers)),
    garden: normalizeGarden(raw.garden),
    tower: floorNum(raw.tower),
    towerEn: floorNum(raw.towerEn),
  }
}

const floorNum = (x: unknown) => Math.min(100, Math.max(0, Math.floor(num(x, 0))))

function normalizeGarden(raw: unknown): Garden {
  const base = emptyProgress().garden
  if (!isObj(raw)) return base
  const day = (x: unknown) => (str(x) && /^\d{4}-\d{2}-\d{2}$/.test(x as string) ? (x as string) : '')
  const seed = str(raw.seed) ? (raw.seed as string).slice(0, 20) : ''
  return {
    seed,
    stage: seed ? Math.min(GARDEN_LAST, Math.max(0, Math.floor(num(raw.stage, 0)))) : 0,
    water: day(raw.water),
    sun: day(raw.sun),
    days: seed ? arr<string>(raw.days, (x) => !!day(x)).slice(-20) : [],
    bloomed: arr<string>(raw.bloomed, (x) => str(x) && (x as string).length <= 20).slice(-MAX_BLOOMED),
  }
}

const strListRecord = (x: unknown): Record<string, string[]> =>
  isObj(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).filter(str) as string[]])) : {}

/** 날짜 키 기록은 최근 것만 남겨요 */
export function recentDays<T>(rec: Record<string, T>): Record<string, T> {
  const keys = Object.keys(rec).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-KEEP_DAYS)
  return Object.fromEntries(keys.map((k) => [k, rec[k]]))
}

/** 오늘 한 놀이를 더해요 */
export function addAct(acts: Act[], k: string, results: boolean[]): Act[] {
  const d = dateKey()
  const i = acts.findIndex((a) => a.d === d && a.k === k)
  const ok = results.filter(Boolean).length
  if (i < 0) return [...acts, { d, k, n: results.length, ok }].slice(-1500)
  return acts.map((a, j) => (j === i ? { ...a, n: a.n + results.length, ok: a.ok + ok } : a))
}

/** 저장된 틀린 문제가 보기를 골라 푸는 문제 모양인지 */
function isMissed(x: unknown): boolean {
  if (!isObj(x) || (x.area !== 'think' && x.area !== 'hangul') || !isObj(x.q)) return false
  const q = x.q
  return (
    str(q.kind) && str(q.prompt) && str(q.say) && str(q.answer) && isObj(q.show) && isObj(q.reveal) &&
    Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.every((c) => isObj(c) && str(c.id) && str(c.name)) &&
    q.choices.some((c) => (c as { id: string }).id === q.answer)
  )
}

/** 틀린 문제를 더해요 (같은 문제는 한 번만, 영역마다 최근 것만) */
export function addMissed(list: Missed[], area: MissedArea, qs: ChoiceQuestion[]): Missed[] {
  const key = (q: ChoiceQuestion) => q.kind + q.say + q.answer
  const keys = new Set(qs.map(key))
  const kept = list.filter((m) => m.area !== area || !keys.has(key(m.q)))
  const mine = [...kept.filter((m) => m.area === area), ...qs.map((q) => ({ area, q }))].slice(-MAX_MISSED)
  return [...kept.filter((m) => m.area !== area), ...mine]
}

/** 다시 하기에서 맞힌 문제를 빼요 */
export function removeMissed(list: Missed[], area: MissedArea, qs: ChoiceQuestion[]): Missed[] {
  const key = (q: ChoiceQuestion) => q.kind + q.say + q.answer
  const done = new Set(qs.map(key))
  return list.filter((m) => m.area !== area || !done.has(key(m.q)))
}

/** 아이 이름: 한글·영문만, 6글자까지 (입력 중인 낱자 ㅅ·ㅣ도 받아 둬요) */
export const cleanName = (s: string) => s.replace(/[^가-힣ㄱ-ㅣa-zA-Z]/g, '').slice(0, 6)

/** 놀이 종류별 기록: 푼 문제 수, 처음에 바로 맞힌 수 */
function kindStats(raw: unknown): Record<string, { n: number; ok: number }> {
  if (!isObj(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([, v]) => isObj(v))
      .map(([k, v]) => {
        const o = v as Record<string, unknown>
        return [k, { n: Math.max(0, num(o.n, 0)), ok: Math.max(0, num(o.ok, 0)) }]
      }),
  )
}

/** 종류별 기록에 한 판 결과를 더합니다 */
export function addKindStat(rec: Record<string, { n: number; ok: number }>, kind: string, results: boolean[]) {
  const cur = rec[kind] ?? { n: 0, ok: 0 }
  return { ...rec, [kind]: { n: cur.n + results.length, ok: cur.ok + results.filter(Boolean).length } }
}

const COLOR_RE = /^#[0-9a-f]{6}$/i
const IMG_RE = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/

function normalizeLittle(raw: unknown): Little {
  if (!isObj(raw)) return emptyProgress().little
  const gallery: Artwork[] = []
  for (const a of Array.isArray(raw.gallery) ? raw.gallery : []) {
    if (!isObj(a) || !str(a.id)) continue
    const t = num(a.t, 0)
    if (a.kind === 'color' && str(a.pic) && isObj(a.fills)) {
      const fills = Object.fromEntries(
        Object.entries(a.fills).filter(([, v]) => typeof v === 'string' && COLOR_RE.test(v)),
      ) as Record<string, string>
      gallery.push({ id: a.id as string, t, kind: 'color', pic: a.pic as string, fills })
    } else if (a.kind === 'draw' && str(a.img) && IMG_RE.test(a.img as string)) {
      gallery.push({ id: a.id as string, t, kind: 'draw', img: a.img as string })
    }
  }
  return {
    stamps: Math.min(9, Math.max(0, num(raw.stamps, 0))),
    trophies: Math.max(0, num(raw.trophies, 0)),
    plays: Math.max(0, num(raw.plays, 0)),
    gallery,
  }
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? normalizeProgress(JSON.parse(raw)) : emptyProgress()
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(p: Progress) {
  try {
    const trimmed: Progress = { ...p, log: p.log.slice(-MAX_LOG), goalDays: p.goalDays.slice(-MAX_GOAL_DAYS) }
    try {
      localStorage.setItem(KEY, JSON.stringify(trimmed))
    } catch {
      // 저장 공간이 꽉 차면 손그림(가장 큰 데이터)을 줄여서라도 학습 기록은 지킵니다
      const drawings = trimmed.little.gallery.filter((a) => a.kind === 'draw')
      const keep = new Set(drawings.slice(-2))
      const gallery = trimmed.little.gallery.filter((a) => a.kind !== 'draw' || keep.has(a))
      localStorage.setItem(KEY, JSON.stringify({ ...trimmed, little: { ...trimmed.little, gallery } }))
    }
  } catch {
    /* 그래도 막혀 있으면 게임은 계속 */
  }
}

// ---------- 백업 ----------

const BACKUP_APP = 'math-adventure'

export function exportBackup(p: Progress): string {
  return JSON.stringify({ app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), progress: p })
}

/** 백업 파일 내용을 읽어 Progress로. 형식이 틀리면 null */
export function importBackup(text: string): Progress | null {
  try {
    const data = JSON.parse(text) as unknown
    if (!isObj(data) || data.app !== BACKUP_APP || !isObj(data.progress)) return null
    return normalizeProgress(data.progress)
  } catch {
    return null
  }
}

// ---------- 날짜 ----------

export const bestKey = (worldId: string, levelId: number) => `${worldId}-${levelId}`

/** 기기 시간 기준 YYYY-MM-DD */
export function dateKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function shiftDate(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dateKey(new Date(y, m - 1, d + days))
}

/** 날짜가 바뀌었으면 오늘 기록을 새로 시작 */
export function todayDaily(p: Progress): Progress['daily'] {
  const today = dateKey()
  return p.daily.date === today ? p.daily : { date: today, rounds: 0, seconds: 0, extended: false }
}

export const roundsToday = (p: Progress) => todayDaily(p).rounds

/** 놀이한 시간(초)을 오늘 기록과 날짜별 이용 시간에 더해요 */
export function addPlayTime(p: Progress, seconds: number): Progress {
  if (seconds <= 0) return p
  const d = todayDaily(p)
  const day = dateKey()
  return { ...p, daily: { ...d, seconds: d.seconds + seconds }, usage: recentDays({ ...p.usage, [day]: (p.usage[day] ?? 0) + seconds }) }
}

/** 하루 이용 시간을 넘겼는지 (보호자가 오늘 더 하기를 허락하면 false) */
export function overTimeLimit(p: Progress): boolean {
  const d = todayDaily(p)
  return p.settings.timeLimit > 0 && !d.extended && d.seconds >= p.settings.timeLimit * 60
}

/** 목표를 이어서 달성한 날 수(오늘을 아직 못 채웠으면 어제까지) */
export function goalStreak(p: Progress): number {
  const set = new Set(p.goalDays)
  let d = dateKey()
  if (!set.has(d)) d = shiftDate(d, -1)
  let n = 0
  while (set.has(d)) {
    n++
    d = shiftDate(d, -1)
  }
  return n
}
