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

export async function putLocalFile(key: string, blob: Blob): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(blob, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not save the file'))
      tx.onabort = () => reject(tx.error ?? new Error('Could not save the file'))
    })
  } finally {
    db.close()
  }
}

export async function getLocalFile(key: string): Promise<Blob | undefined> {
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

export async function deleteLocalFile(key: string): Promise<void> {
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
}

/** Stable id for a stored file key. */
export function makeMediaKey(prefix: string): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)
  return `${prefix}_${random}`
}
