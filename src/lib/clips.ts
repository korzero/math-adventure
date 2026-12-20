// 미리 만든 F1 목소리(public/voice)를 내려받아 이어서 틀어요. 만드는 법은 scripts/voice에 있어요.
import { audioContext } from './sound'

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
const sounds = new Map<string, Promise<AudioBuffer>>()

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

/** mp3는 앞뒤에 조용한 틈이 붙어서 잘라요 */
function trim(ctx: BaseAudioContext, b: AudioBuffer): AudioBuffer {
  const d = b.getChannelData(0)
  let from = 0
  let to = d.length - 1
  while (from < to && Math.abs(d[from]) < 0.0015) from++
  while (to > from && Math.abs(d[to]) < 0.0015) to--
  const pad = Math.round(b.sampleRate * 0.012)
  from = Math.max(0, from - pad)
  to = Math.min(d.length, to + pad)
  if (to - from < pad * 3) return b
  const out = ctx.createBuffer(1, to - from, b.sampleRate)
  out.getChannelData(0).set(d.subarray(from, to))
  return out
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

function sound(ctx: AudioContext, lang: Lang, key: string, slow: number): Promise<AudioBuffer> {
  return touch(sounds, `${lang}:${key}:${slow}`, () => {
    const p = (async () => {
      const [i, start, size] = index![lang][key]
      const data = (await pack(i)).slice(start, start + size)
      const b = trim(ctx, await ctx.decodeAudioData(data))
      if (slow === 1) return b
      const long = stretch(b.getChannelData(0), b.sampleRate, slow)
      const out = ctx.createBuffer(1, long.length, b.sampleRate)
      out.getChannelData(0).set(long)
      return out
    })()
    p.catch(() => sounds.delete(`${lang}:${key}:${slow}`))
    return p
  }, KEEP_SOUNDS)
}

export interface Piece {
  lang: Lang
  key: string
  gap: number
}

/** 마디를 모두 준비해요. 늦거나 실패하면 null (기기 목소리로 읽어요) */
export async function prepare(pieces: Piece[], slow: number, wait: number): Promise<AudioBuffer[] | null> {
  const ctx = audioContext()
  if (!ctx) return null
  const late = new Promise<null>((r) => setTimeout(() => r(null), wait))
  try {
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), late])
    if (ctx.state !== 'running') return null
    return await Promise.race([Promise.all(pieces.map((p) => sound(ctx, p.lang, p.key, slow))), late])
  } catch {
    return null
  }
}

let playing: AudioBufferSourceNode[] = []

/** 이어서 틀고, 다 끝나면 done */
export function play(buffers: AudioBuffer[], pieces: Piece[], slow: number, done: () => void) {
  const ctx = audioContext()
  if (!ctx) return done()
  // 아이패드가 무음이어도 들리게 (지원하는 기기에서)
  setSession('playback')
  let at = ctx.currentTime + 0.02
  playing = buffers.map((b, i) => {
    const node = ctx.createBufferSource()
    node.buffer = b
    node.connect(ctx.destination)
    node.start(at)
    at += b.duration + pieces[i].gap * slow
    return node
  })
  const last = playing.at(-1)
  if (last) last.onended = done
  else done()
}

export function stopClips() {
  for (const n of playing) {
    n.onended = null
    try {
      n.stop()
    } catch {
      // 아직 시작하지 않은 소리
    }
    n.disconnect()
  }
  playing = []
}

/** 녹음할 때는 'auto'로 돌려놓아야 마이크가 켜져요 */
export function setSession(type: 'playback' | 'auto') {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (s && s.type !== type) s.type = type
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
