// 그림일기: 그림·글·녹음을 이 기기의 IndexedDB에만 저장합니다 (백업 파일에는 들어가지 않아요)

const DB = 'math-adventure-diary'
const STORE = 'entries'
export const MAX_DIARY = 60

export interface DiaryEntry {
  id: string
  t: number
  date: string // YYYY-MM-DD
  img: string // JPEG data URL
  mood: string // 기분 그림
  line: string // 한 줄 글
  audio?: Blob // 녹음 (있으면)
}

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

/** 최근 일기부터 */
export async function loadDiary(): Promise<DiaryEntry[]> {
  try {
    const rows = await tx<DiaryEntry[]>('readonly', (s) => s.getAll())
    return rows.sort((a, b) => b.t - a.t)
  } catch {
    return []
  }
}

export async function saveDiary(e: DiaryEntry): Promise<DiaryEntry[]> {
  await tx('readwrite', (s) => s.put(e))
  const all = await loadDiary()
  // 너무 많으면 오래된 것부터 지워요
  for (const old of all.slice(MAX_DIARY)) await tx('readwrite', (s) => s.delete(old.id))
  return all.slice(0, MAX_DIARY)
}

export async function deleteDiary(id: string): Promise<DiaryEntry[]> {
  await tx('readwrite', (s) => s.delete(id))
  return loadDiary()
}
