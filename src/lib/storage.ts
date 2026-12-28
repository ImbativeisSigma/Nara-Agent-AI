/**
 * Persistensi:
 * - localStorage: percakapan + settings (teks, ringan)
 * - IndexedDB: isi file. localStorage hanya ~5 MB, tidak cukup untuk attachment 10 MB.
 */
import type { Conversation, Settings } from '../types';

const KEY = 'agent-chat:v1';
const DB = 'agent-chat-files';
const STORE = 'blobs';

export type Persisted = { conversations: Conversation[]; activeId: string | null; settings: Settings };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export const saveBlob = (id: string, blob: Blob) => run('readwrite', (s) => s.put(blob, id));

export function save(data: Persisted): void {
  // Object URL tidak berlaku setelah reload, jadi tidak ikut disimpan
  const conversations = data.conversations.map((c) => ({
    ...c,
    messages: c.messages.map((m) =>
      m.attachments ? { ...m, attachments: m.attachments.map((a) => ({ ...a, url: '' })) } : m,
    ),
  }));
  localStorage.setItem(KEY, JSON.stringify({ ...data, conversations }));
}

export async function load(): Promise<Persisted | null> {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  const data = JSON.parse(raw) as Persisted;
  if (!Array.isArray(data.conversations)) throw new Error('Invalid saved data');

  const used = new Set<string>();
  for (const c of data.conversations) {
    for (const m of c.messages) {
      // Balasan kosong = halaman ditutup saat streaming
      if (m.role === 'assistant' && !m.content && !m.error) m.stopped = true;
      for (const a of m.attachments ?? []) {
        used.add(a.id);
        try {
          const blob = await run<Blob | undefined>('readonly', (s) => s.get(a.id));
          a.url = blob ? URL.createObjectURL(blob) : '';
        } catch {
          a.url = '';
        }
      }
    }
  }

  // Bersihkan file yang tidak lagi dipakai pesan mana pun
  try {
    const keys = await run('readonly', (s) => s.getAllKeys());
    for (const k of keys) if (!used.has(String(k))) await run('readwrite', (s) => s.delete(k));
  } catch {
    /* pembersihan bersifat opsional */
  }
  return data;
}

/** Cadangkan data rusak sebelum ditimpa state kosong. */
export function backupCorrupted(): void {
  const raw = localStorage.getItem(KEY);
  if (raw) localStorage.setItem(`${KEY}:corrupted`, raw);
}
