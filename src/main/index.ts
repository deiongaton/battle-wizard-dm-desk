import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { APP_DIR, migrateLegacyAppData } from '../shared/migrate';
import { SRD_CREDIT } from '../shared/srd';
import { checkForUpdate, downloadUpdate, launchInstaller, openReleasePage, revealDownload } from './updates';

const PRODUCT_NAME = 'Battle Wizard DM Desk';

app.setName(PRODUCT_NAME);
app.setAppUserModelId('com.battlewizard.desktop');

if (process.env.BATTLE_WIZARD_USER_DATA) {
  app.setPath('userData', process.env.BATTLE_WIZARD_USER_DATA);
} else {
  migrateLegacyAppData(app.getPath('appData'));
  app.setPath('userData', path.join(app.getPath('appData'), APP_DIR));
}

if (typeof process.getuid === 'function' && process.getuid() === 0) {
  app.commandLine.appendSwitch('no-sandbox');
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;

function libraryFile(): string {
  return path.join(app.getPath('userData'), 'library.json');
}

function sessionFile(): string {
  return path.join(app.getPath('userData'), 'session.json');
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return null;
    throw error;
  }
}

function writeJson(file: string, data: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function assertLibrary(data: unknown): void {
  if (!data || typeof data !== 'object') throw new Error('Library must be an object.');
  const record = data as Record<string, unknown>;
  for (const key of ['statBlocks', 'encounters', 'pcs', 'combats']) {
    if (!Array.isArray(record[key])) throw new Error(`Library is missing ${key}.`);
  }
  const encoded = JSON.stringify(data);
  if (encoded.length > 30_000_000) throw new Error('Library is too large to save.');
}

function iconPath(): string | undefined {
  const candidates = [
    path.join(process.resourcesPath, 'icon.png'),
    path.join(app.getAppPath(), 'build', 'icon.png'),
    path.join(__dirname, '../../build/icon.png'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function createWindow(): void {
  const icon = iconPath();
  const window = new BrowserWindow({
    width: 1440,
    height: process.env.BATTLE_WIZARD_SHOTS ? 1040 : 920,
    minWidth: 960,
    minHeight: 640,
    title: PRODUCT_NAME,
    backgroundColor: '#140d0a',
    icon,
    show: false,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow = window;
  window.once('ready-to-show', () => {
    window.maximize();
    window.show();
  });
  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void window.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
  buildMenu(window);
  if (process.env.BATTLE_WIZARD_SHOTS) scheduleShots(window);
}

function scheduleShots(win: BrowserWindow): void {
  const dir = process.env.BATTLE_WIZARD_SHOTS;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const waitFor = async (expression: string) => {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const ready = (await win.webContents.executeJavaScript(`Boolean(${expression})`)) as boolean;
      if (ready) return;
      await sleep(200);
    }
    throw new Error(`Timed out waiting for ${expression}`);
  };
  const shot = async (name: string) => {
    await sleep(400);
    const image = await win.webContents.capturePage();
    fs.writeFileSync(path.join(dir, name), image.toPNG());
  };
  win.webContents.once('did-finish-load', () => {
    void (async () => {
      try {
        const click = async (label: string) => {
          await win.webContents.executeJavaScript(`
            [...document.querySelectorAll('button')].find((button) => (button.textContent || '').replace(/\\s+/g, ' ').includes(${JSON.stringify(label)}))?.click()
          `);
        };
        await waitFor(`document.querySelector('[data-testid="library"]')`);
        await win.webContents.executeJavaScript(`document.querySelector('[data-testid="library-stats"] .entry')?.click()`);
        await waitFor(`document.querySelector('[data-testid="library-stats"] .entry.selected')`);
        await shot('library.png');
        await win.webContents.executeJavaScript(`location.hash = '#/stat/seed-mage'`);
        await waitFor(`document.querySelector('[data-testid="stat-view"]')`);
        await shot('stat-block.png');
        await win.webContents.executeJavaScript(`location.hash = '#/encounter/seed-enc-ambush'`);
        await waitFor(`document.querySelector('[data-testid="begin-combat"]')`);
        await shot('encounter-begin.png');
        await click('Begin Combat');
        await waitFor(`document.querySelector('[data-testid="turn-advance"]') && document.querySelector('[data-testid="turn-advance"]').textContent.includes('Begin')`);
        await shot('tracker-begin.png');
        await win.webContents.executeJavaScript(`document.querySelector('[data-testid="turn-advance"]').click()`);
        await waitFor(`document.querySelector('[data-testid="turn-advance"]').textContent.includes('Next') && document.querySelector('[data-testid="cheat-sheet"]')`);
        await shot('tracker-cheatsheet.png');
        await win.webContents.executeJavaScript(`location.hash = '#/dm-screen'`);
        await waitFor(`document.querySelector('[data-testid="dm-screen"]')`);
        await shot('dm-screen.png');
        await click('Add panel');
        await waitFor(`document.querySelector('.dm-add input')`);
        await win.webContents.executeJavaScript(`
          (() => {
            const input = document.querySelector('.dm-add input');
            const area = document.querySelector('.dm-add textarea');
            const setInput = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            const setArea = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
            setInput.call(input, 'Table ruling');
            input.dispatchEvent(new Event('input', { bubbles: true }));
            setArea.call(area, '**House rule.**\\n- Advantage on the first roll.\\n| Roll | Result |\\n| 1 | Reroll |');
            area.dispatchEvent(new Event('input', { bubbles: true }));
          })()
        `);
        await click('Save panel');
        await waitFor(`[...document.querySelectorAll('h3')].some((node) => node.textContent === 'Table ruling')`);
        await shot('dm-screen-custom.png');
        app.exit(0);
      } catch (error) {
        console.error(error);
        app.exit(1);
      }
    })();
  });
}

function buildMenu(window: BrowserWindow): void {
  const send = (action: 'export' | 'import') => {
    window.webContents.send('menu-action', action);
  };
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'Export Library…', accelerator: 'CmdOrCtrl+E', click: () => send('export') },
        { label: 'Import Library…', accelerator: 'CmdOrCtrl+I', click: () => send('import') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'togglefullscreen' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' as const }]),
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Open Library Folder',
          click: () => {
            void shell.openPath(app.getPath('userData'));
          },
        },
        {
          label: 'Check for Updates',
          click: () => window.webContents.send('menu-action', 'check-updates'),
        },
        {
          label: 'About Battle Wizard DM Desk',
          click: () => {
            void dialog.showMessageBox(window, {
              type: 'info',
              title: 'About Battle Wizard DM Desk',
              message: PRODUCT_NAME,
              detail: `Version ${app.getVersion()}\n\nA D&D 5e stat block library, encounter builder, combat tracker, and DM screen for Windows.\n\n${SRD_CREDIT}\n\nCode © 2026 Deion. Released under the MIT License.`,
            });
          },
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('library:load', () => readJson(libraryFile()));
ipcMain.handle('session:load', () => readJson(sessionFile()));
ipcMain.handle('app:userData', () => app.getPath('userData'));

ipcMain.handle('library:save', (_event, data: unknown) => {
  assertLibrary(data);
  writeJson(libraryFile(), data);
  return { ok: true };
});

ipcMain.handle('session:save', (_event, data: unknown) => {
  writeJson(sessionFile(), data);
  return { ok: true };
});

ipcMain.on('library:save-sync', (event, data: unknown) => {
  try {
    assertLibrary(data);
    writeJson(libraryFile(), data);
    event.returnValue = { ok: true };
  } catch (error) {
    event.returnValue = { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
});

ipcMain.on('session:save-sync', (event, data: unknown) => {
  try {
    writeJson(sessionFile(), data);
    event.returnValue = { ok: true };
  } catch (error) {
    event.returnValue = { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
});

ipcMain.handle('app:version', () => app.getVersion());

ipcMain.handle('updates:check', async () => {
  try {
    return { ok: true, update: await checkForUpdate() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not check for updates.' };
  }
});

ipcMain.handle('updates:install', async (_event, payload: unknown) => {
  const record = payload && typeof payload === 'object' ? (payload as { url?: string; version?: string; portable?: boolean }) : {};
  if (typeof record.url !== 'string' || typeof record.version !== 'string') return { ok: false, error: 'That update is missing a download.' };
  try {
    const fileName = record.portable
      ? `Battle-Wizard-DM-Desk-Portable-${record.version}.exe`
      : `Battle-Wizard-DM-Desk-Setup-${record.version}.exe`;
    const filePath = await downloadUpdate(record.url, fileName, (received, total) => {
      mainWindow?.webContents.send('update-progress', { received, total });
    });
    if (record.portable || process.env.PORTABLE_EXECUTABLE_FILE) {
      revealDownload(filePath);
      return { ok: true, path: filePath, portable: true };
    }
    launchInstaller(filePath);
    return { ok: true, path: filePath, portable: false };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not download the update.' };
  }
});

ipcMain.handle('updates:open-release', async (_event, url: unknown) => {
  await openReleasePage(typeof url === 'string' ? url : '');
  return { ok: true };
});

ipcMain.handle('window:title', (_event, title: unknown) => {
  if (typeof title === 'string' && mainWindow) mainWindow.setTitle(title);
});

function focusedWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? mainWindow;
}

ipcMain.handle('library:export', async (_event, data: unknown) => {
  assertLibrary(data);
  const options: Electron.SaveDialogOptions = {
    title: 'Export Battle Wizard DM Desk library',
    defaultPath: 'battle-wizard-dm-desk-library.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  };
  const parent = focusedWindow();
  const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options);
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  writeJson(result.filePath, data);
  return { ok: true, path: result.filePath };
});

ipcMain.handle('json:export', async (_event, payload: unknown) => {
  const record = payload && typeof payload === 'object' ? (payload as { data?: unknown; defaultPath?: string; title?: string }) : {};
  const options: Electron.SaveDialogOptions = {
    title: typeof record.title === 'string' ? record.title : 'Export JSON',
    defaultPath: typeof record.defaultPath === 'string' ? record.defaultPath : 'export.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  };
  const parent = focusedWindow();
  const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options);
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  writeJson(result.filePath, record.data ?? null);
  return { ok: true, path: result.filePath };
});

ipcMain.handle('json:import', async (_event, title: unknown) => {
  const options: Electron.OpenDialogOptions = {
    title: typeof title === 'string' ? title : 'Import JSON',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  };
  const parent = focusedWindow();
  const result = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options);
  if (result.canceled || result.filePaths.length === 0) return { ok: false, canceled: true };
  try {
    const data = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8')) as unknown;
    return { ok: true, data };
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
});

ipcMain.handle('library:import', async () => {
  const options: Electron.OpenDialogOptions = {
    title: 'Import Battle Wizard DM Desk library',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  };
  const parent = focusedWindow();
  const result = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options);
  if (result.canceled || result.filePaths.length === 0) return { ok: false, canceled: true };
  try {
    const data = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8')) as unknown;
    assertLibrary(data);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not read that file.' };
  }
});

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
