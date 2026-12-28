/**
 * Tiny IndexedDB file store for uploads and draft media.
 * localStorage keeps ids and metadata; the blobs live here and get object URLs on boot.
 */

const DB_NAME = 'vela-media'
const DB_VERSION = 1
const STORE = 'files'

/** 1x1 transparent GIF data URL, used when a stored file is missing so no image breaks. */
export const MISSING_MEDIA_URL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

/** A store failure the UI can explain: out of space, blocked, or a write that did not stick. */
export class MediaStoreError extends Error {
  code: 'quota' | 'blocked' | 'verify' | 'write'

  constructor(code: MediaStoreError['code'], message: string) {
    super(message)
    this.name = 'MediaStoreError'
    this.code = code
  }
}

/** True when a failed store call was caused by the device being out of space. */
export function isQuotaError(error: unknown): boolean {
  if (!error) return false
  const name = (error as { name?: string }).name
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || (error instanceof MediaStoreError && error.code === 'quota')
}

/**
 * File writes and deletes run one at a time, in the order they were asked for. Put and delete use
 * separate IndexedDB connections, so without this queue a cleanup delete could commit after a new
 * write for the same key and remove the file a post was just saved with.
 */
let queue: Promise<unknown> = Promise.resolve()

function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task)
  queue = run.catch(() => undefined)
  return run
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open the media store'))
  })
}

async function writeOnce(key: string, blob: Blob): Promise<void> {
  let db: IDBDatabase
  try {
    db = await openDb()
  } catch (error) {
    throw error instanceof MediaStoreError ? error : new MediaStoreError('blocked', 'This device blocked local storage.')
  }
  try {
    await new Promise<void>((resolve, reject) => {
      let tx: IDBTransaction
      try {
        tx = db.transaction(STORE, 'readwrite')
        tx.objectStore(STORE).put(blob, key)
      } catch (error) {
        reject(error)
        return
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not save the file'))
      tx.onabort = () => reject(tx.error ?? new Error('Could not save the file'))
    })
  } catch (error) {
    if (isQuotaError(error)) throw new MediaStoreError('quota', 'This device is out of storage space.')
    throw error instanceof MediaStoreError ? error : new MediaStoreError('write', 'Could not save the file on this device.')
  } finally {
    db.close()
  }
}

/**
 * Store one file and prove it stuck. A committed transaction is not trusted on its own: the file
 * is read back and its size compared before the caller may point a post at this key. A failed
 * write throws MediaStoreError so the caller can report it or fall back instead of saving a post
 * that points at a missing file.
 */
export async function putLocalFile(key: string, blob: Blob): Promise<void> {
  return runExclusive(async () => {
    let lastError: unknown
    // One retry for a transient failure (a blocked or interrupted transaction). Quota errors stop at once.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await writeOnce(key, blob)
        const stored = await readOnce(key)
        if (!stored || stored.size !== blob.size) {
          throw new MediaStoreError('verify', 'The file did not stay saved on this device.')
        }
        return
      } catch (error) {
        lastError = error
        if (isQuotaError(error)) break
      }
    }
    throw lastError instanceof MediaStoreError ? lastError : new MediaStoreError('write', 'Could not save the file on this device.')
  })
}

async function readOnce(key: string): Promise<Blob | undefined> {
  const db = await openDb()
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const request = tx.objectStore(STORE).get(key)
      request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : undefined)
      request.onerror = () => reject(request.error ?? new Error('Could not read the file'))
    })
  } finally {
    db.close()
  }
}

export async function getLocalFile(key: string): Promise<Blob | undefined> {
  return readOnce(key)
}

/** True when the store holds a file for this key. Used before a post is pointed at it. */
export async function hasLocalFile(key: string): Promise<boolean> {
  try {
    const blob = await readOnce(key)
    return !!blob && blob.size > 0
  } catch {
    return false
  }
}

/** Remove one file. Queued behind writes so a late delete can never remove a newer file. */
export async function deleteLocalFile(key: string): Promise<void> {
  await runExclusive(async () => {
    try {
      const db = await openDb()
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE, 'readwrite')
          tx.objectStore(STORE).delete(key)
          tx.oncomplete = () => resolve()
          tx.onerror = () => reject(tx.error ?? new Error('Could not remove the file'))
        })
      } finally {
        db.close()
      }
    } catch {
      // Nothing stored, or storage is blocked. Nothing to clean up.
    }
  })
}

/** Stable id for a stored file key. */
export function makeMediaKey(prefix: string): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)
  return `${prefix}_${random}`
}
