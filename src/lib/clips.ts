// 미리 만든 F1 목소리(public/voice)를 내려받아 이어서 틀어요. 만드는 법은 scripts/voice에 있어요.
interface Index {
  packs: [file: string, size: number][]
  ko: Record<string, [pack: number, start: number, size: number]>
  en: Record<string, [pack: number, start: number, size: number]>
}
export type Lang = 'ko' | 'en'

const DIR = './voice/'
const CACHE = 'voice-clips'
const KEEP_PACKS = 12
const KEEP_SOUNDS = 150

let index: Index | null = null
let loading: Promise<Index | null> | null = null
const packs = new Map<number, Promise<ArrayBuffer>>()
const sounds = new Map<string, Promise<Float32Array>>()

const openCache = () => (typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(CACHE).catch(() => null))

/** 목차를 읽어요. 인터넷이 없으면 저장해 둔 것으로 */
export function loadIndex(): Promise<Index | null> {
  loading ??= (async () => {
    const cache = await openCache()
    const url = `${DIR}index.json`
    try {
      const res = await fetch(url, { cache: 'no-cache' })
      if (!res.ok) throw new Error(String(res.status))
      await cache?.put(url, res.clone()).catch(() => {})
      index = (await res.json()) as Index
    } catch {
      index = ((await (await cache?.match(url))?.json().catch(() => null)) as Index | null) ?? null
    }
    if (!index) loading = null // 다음에 다시 해 봐요
    return index
  })()
  return loading
}

/** 가장 오래 안 쓴 것부터 지워요 */
function touch<K, V>(map: Map<K, V>, key: K, make: () => V, max: number): V {
  const v = map.get(key) ?? make()
  map.delete(key)
  map.set(key, v)
  if (map.size > max) map.delete(map.keys().next().value as K)
  return v
}

async function fetchPack(file: string): Promise<ArrayBuffer> {
  const cache = await openCache()
  const hit = await cache?.match(DIR + file)
  if (hit) return hit.arrayBuffer()
  const res = await fetch(DIR + file)
  if (!res.ok) throw new Error(`${file} ${res.status}`)
  await cache?.put(DIR + file, res.clone()).catch(() => {})
  return res.arrayBuffer()
}

function pack(i: number): Promise<ArrayBuffer> {
  return touch(packs, i, () => {
    const p = fetchPack(index!.packs[i][0])
    p.catch(() => packs.delete(i))
    return p
  }, KEEP_PACKS)
}

const RATE = 24000
let decoder: OfflineAudioContext | null = null
/** 소리를 틀지 않고 풀기만 해서, 소리 장치가 쉬고 있어도 돼요 */
const decode = (data: ArrayBuffer) => (decoder ??= new OfflineAudioContext(1, 1, RATE)).decodeAudioData(data)

/** mp3는 앞뒤에 조용한 틈이 붙어서 잘라요 */
function trim(d: Float32Array): Float32Array {
  let from = 0
  let to = d.length - 1
  while (from < to && Math.abs(d[from]) < 0.0015) from++
  while (to > from && Math.abs(d[to]) < 0.0015) to--
  const pad = Math.round(RATE * 0.012)
  from = Math.max(0, from - pad)
  to = Math.min(d.length, to + pad)
  return to - from < pad * 3 ? d : d.slice(from, to)
}

/** 음높이는 그대로 두고 길이만 늘려요 (천천히 말하기). 파형이 가장 잘 이어지는 곳을 찾아 겹쳐요 */
export function stretch(x: Float32Array, rate: number, by: number): Float32Array<ArrayBuffer> {
  const size = Math.round(rate * 0.03)
  const hop = size >> 1
  const seek = Math.round(rate * 0.009)
  const n = Math.ceil((x.length * by) / hop)
  const out = new Float32Array(n * hop + size)
  const win = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
  let prev = 0
  for (let k = 0; k < n; k++) {
    const ideal = Math.round((k * hop) / by)
    let best = ideal
    if (k > 0) {
      // 바로 앞 조각이 그대로 이어졌다면 나왔을 소리와 가장 닮은 곳
      const want = prev + hop
      let top = -Infinity
      for (let s = Math.max(0, ideal - seek); s <= ideal + seek; s += 2) {
        let c = 0
        for (let i = 0; i < hop; i += 4) c += (x[s + i] ?? 0) * (x[want + i] ?? 0)
        if (c > top) [top, best] = [c, s]
      }
    }
    for (let i = 0; i < size; i++) out[k * hop + i] += (x[best + i] ?? 0) * win[i]
    prev = best
  }
  return out.slice(0, Math.round(x.length * by))
}

export const hasClip = (lang: Lang, key: string) => !!index?.[lang][key]

function sound(lang: Lang, key: string, slow: number): Promise<Float32Array> {
  const id = `${lang}:${key}:${slow}`
  return touch(sounds, id, () => {
    const p = (async () => {
      const [i, start, size] = index![lang][key]
      const x = trim((await decode((await pack(i)).slice(start, start + size))).getChannelData(0))
      return slow === 1 ? x : stretch(x, RATE, slow)
    })()
    p.catch(() => sounds.delete(id))
    return p
  }, KEEP_SOUNDS)
}

export interface Piece {
  lang: Lang
  key: string
  gap: number
}

/** 마디를 모두 준비해요. 늦거나 실패하면 null (기기 목소리로 읽어요) */
export async function prepare(pieces: Piece[], slow: number, wait: number): Promise<Float32Array[] | null> {
  const late = new Promise<null>((r) => setTimeout(() => r(null), wait))
  try {
    return await Promise.race([Promise.all(pieces.map((p) => sound(p.lang, p.key, slow))), late])
  } catch {
    return null
  }
}

/** 소리 조각을 쉼을 넣어 이어 붙인 WAV */
function wav(parts: Float32Array[], gaps: number[]): Blob {
  const rests = gaps.map((g) => Math.round(g * RATE))
  const n = parts.reduce((sum, p, i) => sum + p.length + rests[i], 0)
  const v = new DataView(new ArrayBuffer(44 + n * 2))
  const str = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + n * 2, true)
  str(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, RATE, true)
  v.setUint32(28, RATE * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, n * 2, true)
  let at = 44
  parts.forEach((p, i) => {
    for (const x of p) {
      v.setInt16(at, Math.max(-1, Math.min(1, x)) * 32767, true)
      at += 2
    }
    at += rests[i] * 2
  })
  return new Blob([v], { type: 'audio/wav' })
}

// Web Audio로 틀면 아이패드가 무음 모드일 때 안 들리고, 소리 장치가 멈춰도 알 수 없어요.
// 그래서 <audio> 하나를 계속 써요. 화면을 누를 때 한 번 틀어 두면 나중에도 저절로 틀 수 있어요.
let player: HTMLAudioElement | null = null
let unlocked = false
let url = ''
let cancel: (() => void) | null = null

function load(blob: Blob): HTMLAudioElement {
  player ??= new Audio()
  if (url) URL.revokeObjectURL(url)
  url = URL.createObjectURL(blob)
  player.src = url
  return player
}

/** 화면을 누른 순간에 불러요 */
export function unlockClips() {
  if (unlocked || cancel) return
  load(wav([new Float32Array(RATE / 20)], [0]))
    .play()
    .then(() => (unlocked = true))
    .catch(() => {}) // 다음에 누를 때 다시
}

/** 이어서 틀어요. 다 끝나면 done, 소리가 시작되지 않으면 fail */
export function play(parts: Float32Array[], pieces: Piece[], slow: number, done: () => void, fail: () => void) {
  stopClips()
  const a = load(wav(parts, pieces.map((p) => p.gap * slow)))
  const seconds = parts.reduce((sum, p, i) => sum + p.length / RATE + pieces[i].gap * slow, 0)
  const finish = (then?: () => void) => {
    clearTimeout(timer)
    a.onplaying = a.onended = a.onerror = null
    cancel = null
    then?.()
  }
  const giveUp = () => {
    finish()
    a.pause()
    fail()
  }
  let timer = setTimeout(giveUp, START_WAIT)
  a.onplaying = () => {
    unlocked = true
    clearTimeout(timer)
    // 끝났다고 알려 주지 않아도 이어 가요
    timer = setTimeout(() => finish(done), (seconds + 1.5) * 1000)
  }
  a.onended = () => finish(done)
  a.onerror = giveUp
  const mine = () => finish()
  cancel = mine
  a.play().catch(() => cancel === mine && giveUp())
}

/** 이만큼 기다려도 소리가 시작되지 않으면 기기 목소리로 읽어요 */
const START_WAIT = 1500

export function stopClips() {
  if (!cancel) return
  cancel()
  player?.pause()
}

// ---------- 미리 내려받기 ----------

export interface Download {
  done: number
  total: number
}
let state: Download = { done: 0, total: 0 }
const listeners = new Set<() => void>()
export const downloadState = () => state
export function onDownload(cb: () => void) {
  listeners.add(cb)
  return () => void listeners.delete(cb)
}

let busy = false
/** 남은 묶음을 하나씩 내려받아 두면 인터넷이 없어도 읽어 줘요 */
export async function downloadAll() {
  if (busy) return
  busy = true
  try {
    const ix = await loadIndex()
    const cache = await openCache()
    if (!ix || !cache) return
    const set = (done: number) => {
      state = { done, total: ix.packs.length }
      listeners.forEach((f) => f())
    }
    const want = new Set(ix.packs.map(([f]) => new URL(DIR + f, location.href).href))
    const have = new Set<string>()
    for (const req of await cache.keys()) {
      if (want.has(req.url)) have.add(req.url)
      else if (req.url.endsWith('.bin')) await cache.delete(req) // 예전 목소리
    }
    let done = have.size
    set(done)
    for (const url of want) {
      if (have.has(url)) continue
      const res = await fetch(url)
      if (!res.ok) throw new Error(String(res.status))
      await cache.put(url, res)
      set(++done)
    }
  } catch {
    // 인터넷이 끊기면 다음에 이어서
  } finally {
    busy = false
  }
}
