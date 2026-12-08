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
  onMenu: (callback: (action: 'export' | 'import') => void) => {
    const listener = (_event: unknown, action: 'export' | 'import') => callback(action);
    ipcRenderer.on('menu-action', listener);
    return () => ipcRenderer.removeListener('menu-action', listener);
  },
};

contextBridge.exposeInMainWorld('mythwright', api);

export type MythwrightApi = typeof api;
