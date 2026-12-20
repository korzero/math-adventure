// 보호자가 녹음한 칭찬 음성. 이 기기의 IndexedDB에만 저장하고 어디로도 보내지 않습니다.

import { setSession } from './clips'

export interface Clip {
  id: string
  created: number
  url: string
}

const DB = 'math-adventure-voice'
const STORE = 'clips'
export const MAX_CLIPS = 5
export const MAX_SECONDS = 5

let cache: Clip[] = []
let current: HTMLAudioElement | null = null

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const req = fn(db.transaction(STORE, mode).objectStore(STORE))
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      }),
  )
}

export async function loadClips(): Promise<Clip[]> {
  try {
    const rows = await tx<{ id: string; created: number; blob: Blob }[]>('readonly', (s) => s.getAll())
    cache.forEach((c) => URL.revokeObjectURL(c.url))
    cache = rows.sort((a, b) => a.created - b.created).map((r) => ({ id: r.id, created: r.created, url: URL.createObjectURL(r.blob) }))
  } catch {
    cache = []
  }
  return cache
}

export async function saveClip(blob: Blob) {
  const id = `c${Date.now()}`
  await tx('readwrite', (s) => s.put({ id, created: Date.now(), blob }))
  return loadClips()
}

export async function deleteClip(id: string) {
  await tx('readwrite', (s) => s.delete(id))
  return loadClips()
}

export async function deleteAllClips() {
  await tx('readwrite', (s) => s.clear())
  return loadClips()
}

/** 녹음 시작. stop()을 부르거나 최대 길이가 지나면 Blob으로 끝납니다. */
export async function startRecording(maxSeconds = MAX_SECONDS): Promise<{ stop: () => void; done: Promise<Blob> }> {
  setSession('auto')
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const rec = new MediaRecorder(stream)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const done = new Promise<Blob>((resolve) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      resolve(new Blob(chunks, { type: rec.mimeType || 'audio/mp4' }))
    }
  })
  rec.start()
  const timer = window.setTimeout(() => rec.state === 'recording' && rec.stop(), maxSeconds * 1000)
  return {
    stop: () => {
      clearTimeout(timer)
      if (rec.state === 'recording') rec.stop()
    },
    done,
  }
}

export const canRecord = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

/** 녹음 재생. 끝나면(또는 실패하면) resolve */
export function playClip(url: string): Promise<void> {
  stopClip()
  return new Promise((resolve) => {
    const a = new Audio(url)
    current = a
    a.onended = () => resolve()
    a.onerror = () => resolve()
    a.play().catch(() => resolve())
  })
}

export function stopClip() {
  if (current) {
    current.pause()
    current = null
  }
}

/** 정답일 때 가끔(절반 정도) 녹음한 칭찬을 고릅니다 */
export function maybePraiseClip(): string | null {
  if (!cache.length || Math.random() < 0.5) return null
  return cache[Math.floor(Math.random() * cache.length)].url
}
