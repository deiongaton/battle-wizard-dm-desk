export interface MythwrightBridge {
  loadLibrary(): Promise<unknown>;
  saveLibrary(data: unknown): Promise<{ ok: boolean; error?: string }>;
  saveLibrarySync(data: unknown): { ok: boolean; error?: string };
  loadSession(): Promise<unknown>;
  saveSession(data: unknown): Promise<{ ok: boolean }>;
  saveSessionSync(data: unknown): { ok: boolean };
  exportLibrary(data: unknown): Promise<{ ok: boolean; canceled?: boolean; path?: string; error?: string }>;
  importLibrary(): Promise<{ ok: boolean; canceled?: boolean; data?: unknown; error?: string }>;
  exportJson(payload: { data: unknown; defaultPath: string; title: string }): Promise<{ ok: boolean; canceled?: boolean; path?: string; error?: string }>;
  importJson(title: string): Promise<{ ok: boolean; canceled?: boolean; data?: unknown; error?: string }>;
  userDataPath(): Promise<string>;
  setTitle(title: string): Promise<void>;
  onMenu(callback: (action: 'export' | 'import') => void): () => void;
}

declare global {
  interface Window {
    mythwright?: MythwrightBridge;
  }
}

export {};
