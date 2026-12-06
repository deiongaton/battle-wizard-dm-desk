import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { APP_DIR, migrateLegacyAppData } from '../shared/migrate';

app.setName('Battle Wizard');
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
    title: 'Battle Wizard',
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
  window.once('ready-to-show', () => window.show());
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
        const setNumber = async (label: string, value: number) => {
          await win.webContents.executeJavaScript(`
            (() => {
              const input = document.querySelector(${JSON.stringify(`[aria-label="${label}"]`)});
              if (!input) return false;
              const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
              setter.call(input, ${JSON.stringify(String(value))});
              input.dispatchEvent(new Event('input', { bubbles: true }));
              return true;
            })()
          `);
        };
        await waitFor(`document.querySelector('[data-testid="library"]')`);
        await shot('library.png');
        await win.webContents.executeJavaScript(`location.hash = '#/stat/seed-mage'`);
        await waitFor(`document.querySelector('[data-testid="stat-view"]')`);
        await shot('view-stat.png');
        await win.webContents.executeJavaScript(`location.hash = '#/encounter/seed-enc-ambush'`);
        await waitFor(`document.querySelector('[data-testid="encounter-view"]')`);
        await shot('encounter-levels.png');
        await win.webContents.executeJavaScript(`location.hash = '#/new/stat'`);
        await waitFor(`document.querySelector('[data-testid="stat-editor"]')`);
        await shot('editor-save.png');
        await click('Cancel');
        await waitFor(`document.querySelector('[data-testid="discard-dialog"]')`);
        await shot('editor-cancel.png');
        await win.webContents.executeJavaScript(`location.hash = '#/combat/seed-combat-study/edit'`);
        await waitFor(`document.querySelector('[data-testid="tracker"]')`);
        await click('Seraphine Vale');
        await waitFor(`document.querySelector('[data-testid="pc-effects"]')`);
        await shot('pc-effects.png');
        await click('Mage');
        await waitFor(`document.querySelector('[aria-label="Current Strength"]')`);
        await setNumber('Current Strength', 8);
        await setNumber('Current Dexterity', 8);
        await setNumber('Current Intelligence', 13);
        await setNumber('Current Wisdom', 8);
        await win.webContents.executeJavaScript(`
          [...document.querySelectorAll('strong')].find((node) => node.textContent === 'Saving Throws')?.scrollIntoView({ block: 'center' })
        `);
        await shot('adjusted-mods.png');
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

ipcMain.handle('window:title', (_event, title: unknown) => {
  if (typeof title === 'string' && mainWindow) mainWindow.setTitle(title);
});

function focusedWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? mainWindow;
}

ipcMain.handle('library:export', async (_event, data: unknown) => {
  assertLibrary(data);
  const options: Electron.SaveDialogOptions = {
    title: 'Export Battle Wizard library',
    defaultPath: 'battle-wizard-library.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  };
  const parent = focusedWindow();
  const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options);
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  writeJson(result.filePath, data);
  return { ok: true, path: result.filePath };
});

ipcMain.handle('library:import', async () => {
  const options: Electron.OpenDialogOptions = {
    title: 'Import Battle Wizard library',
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
