import type { PortfolioData } from './portfolioTypes';
import { INITIAL_PORTFOLIO_DATA } from './portfolioValidation';

const STORAGE_KEY = 'nocturne_portfolio_data_v1';
const DB_NAME = 'nocturne_media_db';
const STORE_NAME = 'media_blobs';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Saves an uploaded image or video File/Blob persistently in IndexedDB and returns a stable `idb:<key>` reference.
 */
export async function saveMediaFile(file: File): Promise<string> {
  const key = `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return `idb:${key}`;
  } catch {
    // Graceful fallback to in-memory object URL if IndexedDB is blocked
    return URL.createObjectURL(file);
  }
}

const resolvedBlobCache = new Map<string, string>();

/**
 * Resolves an `idb:<key>` media reference into a browser-playable `blob:` URL, caching across renders.
 */
export async function resolveMediaUrl(ref?: string): Promise<string | undefined> {
  if (!ref) return undefined;
  if (!ref.startsWith('idb:')) return ref;
  const cached = resolvedBlobCache.get(ref);
  if (cached) return cached;

  const key = ref.slice(4);
  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!blob) return undefined;
    const objUrl = URL.createObjectURL(blob);
    resolvedBlobCache.set(ref, objUrl);
    return objUrl;
  } catch {
    return undefined;
  }
}

export function loadPortfolioData(): PortfolioData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PORTFOLIO_DATA;
    const parsed = JSON.parse(raw) as Partial<PortfolioData>;
    return {
      graphic: Array.isArray(parsed.graphic) ? parsed.graphic : INITIAL_PORTFOLIO_DATA.graphic,
      developing: Array.isArray(parsed.developing)
        ? parsed.developing
        : INITIAL_PORTFOLIO_DATA.developing,
      video: Array.isArray(parsed.video) ? parsed.video : INITIAL_PORTFOLIO_DATA.video,
    };
  } catch {
    return INITIAL_PORTFOLIO_DATA;
  }
}

export function savePortfolioData(data: PortfolioData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
