import { contextBridge, ipcRenderer } from 'electron';

const api = {
  loadLibrary: () => ipcRenderer.invoke('library:load'),
  saveLibrary: (data: unknown) => ipcRenderer.invoke('library:save', data),
  saveLibrarySync: (data: unknown) => ipcRenderer.sendSync('library:save-sync', data) as { ok: boolean; error?: string },
  loadSession: () => ipcRenderer.invoke('session:load'),
  saveSession: (data: unknown) => ipcRenderer.invoke('session:save', data),
  saveSessionSync: (data: unknown) => ipcRenderer.sendSync('session:save-sync', data) as { ok: boolean },
  exportLibrary: (data: unknown) => ipcRenderer.invoke('library:export', data),
  importLibrary: () => ipcRenderer.invoke('library:import'),
  exportJson: (payload: { data: unknown; defaultPath: string; title: string }) => ipcRenderer.invoke('json:export', payload),
  importJson: (title: string) => ipcRenderer.invoke('json:import', title),
  userDataPath: () => ipcRenderer.invoke('app:userData'),
  setTitle: (title: string) => ipcRenderer.invoke('window:title', title),
  appVersion: () => ipcRenderer.invoke('app:version') as Promise<string>,
  checkForUpdate: () => ipcRenderer.invoke('updates:check'),
  installUpdate: (payload: { url: string; version: string; portable: boolean }) => ipcRenderer.invoke('updates:install', payload),
  openReleasePage: (url: string) => ipcRenderer.invoke('updates:open-release', url),
  onUpdateProgress: (callback: (progress: { received: number; total: number }) => void) => {
    const listener = (_event: unknown, progress: { received: number; total: number }) => callback(progress);
    ipcRenderer.on('update-progress', listener);
    return () => ipcRenderer.removeListener('update-progress', listener);
  },
  onMenu: (callback: (action: 'export' | 'import' | 'check-updates') => void) => {
    const listener = (_event: unknown, action: 'export' | 'import' | 'check-updates') => callback(action);
    ipcRenderer.on('menu-action', listener);
    return () => ipcRenderer.removeListener('menu-action', listener);
  },
};

contextBridge.exposeInMainWorld('mythwright', api);

export type MythwrightApi = typeof api;
