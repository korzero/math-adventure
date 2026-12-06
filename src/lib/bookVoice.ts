// 보호자가 그림책을 읽어 녹음한 목소리. 이 기기의 IndexedDB에만 저장하고 어디로도 보내지 않습니다.

const DB = 'math-adventure-book'
const STORE = 'pages'
export const BOOK_MAX_SECONDS = 20

/** 쪽 열쇠: "그림책 제목#쪽" (-1은 표지) */
export const pageKey = (title: string, page: number) => `${title}#${page}`

let urls: Record<string, string> = {}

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

/** 녹음한 쪽 → 재생 주소 */
export async function loadBookClips(): Promise<Record<string, string>> {
  try {
    const rows = await tx<{ id: string; blob: Blob }[]>('readonly', (s) => s.getAll())
    Object.values(urls).forEach((u) => URL.revokeObjectURL(u))
    urls = Object.fromEntries(rows.map((r) => [r.id, URL.createObjectURL(r.blob)]))
  } catch {
    urls = {}
  }
  return urls
}

export const bookClip = (key: string): string | undefined => urls[key]

export async function saveBookClip(key: string, blob: Blob) {
  await tx('readwrite', (s) => s.put({ id: key, blob }))
  return loadBookClips()
}

export async function deleteBookClip(key: string) {
  await tx('readwrite', (s) => s.delete(key))
  return loadBookClips()
}
