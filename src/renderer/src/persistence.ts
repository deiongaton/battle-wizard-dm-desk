const DB_NAME = 'battle-wizard-dm-desk';
const STORE = 'kv';
const LEGACY_KEYS = {
  library: 'mythwright.library',
  session: 'mythwright.session',
} as const;

type StorageKey = keyof typeof LEGACY_KEYS;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open browser storage.'));
  });
}

function idbGet(key: string): Promise<unknown> {
  return openDb().then(
    (database) =>
      new Promise((resolve, reject) => {
        const request = database.transaction(STORE, 'readonly').objectStore(STORE).get(key);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error ?? new Error('Could not read browser storage.'));
      }),
  );
}

function idbSet(key: string, value: unknown): Promise<void> {
  return openDb().then(
    (database) =>
      new Promise((resolve, reject) => {
        const tx = database.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Could not write browser storage.'));
      }),
  );
}

async function readBrowser(key: StorageKey): Promise<unknown> {
  const stored = await idbGet(key);
  if (stored != null) return stored;
  const legacy = localStorage.getItem(LEGACY_KEYS[key]);
  if (!legacy) return null;
  const parsed = JSON.parse(legacy) as unknown;
  await idbSet(key, parsed);
  return parsed;
}

export async function loadStoredLibrary(): Promise<unknown> {
  if (window.mythwright) return window.mythwright.loadLibrary();
  return readBrowser('library');
}

export async function saveStoredLibrary(data: unknown): Promise<void> {
  if (window.mythwright) {
    const result = await window.mythwright.saveLibrary(data);
    if (!result.ok) throw new Error(result.error ?? 'Save failed.');
    return;
  }
  await idbSet('library', data);
}

export async function loadStoredSession(): Promise<unknown> {
  if (window.mythwright) return window.mythwright.loadSession();
  return readBrowser('session');
}

export async function saveStoredSession(data: unknown): Promise<void> {
  if (window.mythwright) {
    await window.mythwright.saveSession(data);
    return;
  }
  await idbSet('session', data);
}

/** Best-effort flush when the page is closing. Electron writes synchronously; the browser starts an IndexedDB transaction. */
export function saveStoredNow(library: unknown, session: unknown): void {
  if (window.mythwright) {
    window.mythwright.saveLibrarySync(library);
    window.mythwright.saveSessionSync(session);
    return;
  }
  void idbSet('library', library);
  void idbSet('session', session);
}

export async function storageLocation(): Promise<string> {
  if (window.mythwright) return window.mythwright.userDataPath();
  return 'this browser';
}

type SavePicker = (options: {
  suggestedName?: string;
  types?: Array<{ description?: string; accept: Record<string, string[]> }>;
}) => Promise<{ createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }> }>;

export async function saveJsonFile(data: unknown, filename: string): Promise<'saved' | 'canceled'> {
  const text = JSON.stringify(data, null, 2);
  const picker = (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  if (typeof picker === 'function') {
    try {
      const handle = await picker({
        suggestedName: filename,
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      return 'saved';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'canceled';
    }
  }
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
  return 'saved';
}
