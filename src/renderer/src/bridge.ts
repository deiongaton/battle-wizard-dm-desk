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
  appVersion(): Promise<string>;
  checkForUpdate(): Promise<{
    ok: boolean;
    error?: string;
    update?: {
      current: string;
      latest: string;
      available: boolean;
      portable: boolean;
      notes: string;
      releaseUrl: string;
      setupUrl: string | null;
      portableUrl: string | null;
    };
  }>;
  installUpdate(payload: { url: string; version: string; portable: boolean }): Promise<{ ok: boolean; path?: string; portable?: boolean; error?: string }>;
  openReleasePage(url: string): Promise<{ ok: boolean }>;
  onUpdateProgress(callback: (progress: { received: number; total: number }) => void): () => void;
  onMenu(callback: (action: 'export' | 'import' | 'check-updates') => void): () => void;
}

declare global {
  interface Window {
    mythwright?: MythwrightBridge;
  }
}

export {};
