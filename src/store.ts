// IndexedDB through idb, with an in-memory fallback when storage is blocked (private mode, sandboxed iframe).
import { openDB, type IDBPDatabase } from 'idb';

const mem = new Map<string, unknown>();
let dbp: Promise<IDBPDatabase | null> | null = null;

function db(): Promise<IDBPDatabase | null> {
  if (!dbp) {
    dbp = (async () => {
      try {
        if (typeof indexedDB === 'undefined') return null;
        return await openDB('gaaro', 1, {
          upgrade(d) {
            d.createObjectStore('kv');
          }
        });
      } catch {
        return null;
      }
    })();
  }
  return dbp;
}

export let storageOk = true;

export async function load<T>(key: string): Promise<T | undefined> {
  try {
    const d = await db();
    if (!d) { storageOk = false; return mem.get(key) as T | undefined; }
    return (await d.get('kv', key)) as T | undefined;
  } catch {
    storageOk = false;
    return mem.get(key) as T | undefined;
  }
}

export async function save(key: string, value: unknown): Promise<void> {
  mem.set(key, value);
  try {
    const d = await db();
    if (!d) { storageOk = false; return; }
    await d.put('kv', value, key);
  } catch {
    storageOk = false;
  }
}
