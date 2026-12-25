// Pengaturan latar Display TV: diatur dari dasbor (CMS, peran TU/Admin Website),
// dibaca oleh permukaan Display. Mode disimpan di localStorage, berkas gambar/video
// pilihan sendiri disimpan sebagai Blob di IndexedDB agar bertahan setelah muat ulang
// pada perangkat yang sama. Di produksi ini menjadi pengaturan tenant di server + storage.
export type DisplayBgMode = 'gelap' | 'gambar' | 'slide' | 'video';

const MODE_KEY = 'sis-smk-display-bg';
const DB_NAME = 'sis-smk-display';
const STORE = 'bg';

export function getDisplayBgMode(): DisplayBgMode {
  try {
    const saved = localStorage.getItem(MODE_KEY);
    return saved === 'gambar' || saved === 'slide' || saved === 'video' ? saved : 'gelap';
  } catch {
    return 'gelap';
  }
}

export function setDisplayBgMode(mode: DisplayBgMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* abaikan */
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDisplayBgFile(file: File): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(file, 'file');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadDisplayBgFile(): Promise<File | null> {
  try {
    const db = await openDb();
    const file = await new Promise<File | null>((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get('file');
      req.onsuccess = () => resolve((req.result as File) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return file;
  } catch {
    return null;
  }
}

export async function clearDisplayBgFile(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete('file');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* abaikan */
  }
}
