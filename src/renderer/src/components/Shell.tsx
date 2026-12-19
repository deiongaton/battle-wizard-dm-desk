import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { mergeLibrary, normalizeLibrary, numberedCopyName, parseCreatureFile, saveStat, uid } from '../../../shared/model';
import { saveJsonFile } from '../persistence';
import type { LibraryFile, StatBlock } from '../../../shared/types';
import { useLibrary } from '../store';
import { Modal } from './Modal';
import { UpdateBanner } from './UpdateBanner';

interface IoApi {
  exportLibrary: () => Promise<void>;
  beginImport: () => Promise<void>;
  exportCreature: (stat: StatBlock) => Promise<void>;
  importCreature: () => Promise<void>;
}

const IoContext = createContext<IoApi | null>(null);

export function useIo(): IoApi {
  const value = useContext(IoContext);
  if (!value) throw new Error('useIo must be used inside Shell');
  return value;
}

function safeFileName(name: string): string {
  const cleaned = name.replace(/[<>:"/\\|?*]/g, '').trim();
  return `${cleaned || 'creature'}.json`;
}

export function Shell({ children }: { children: ReactNode }) {
  const { library, saveState, saveError, userDataPath, view, goLibrary, replaceLibrary, update } = useLibrary();
  const [toast, setToast] = useState<string | null>(null);
  const [pending, setPending] = useState<LibraryFile | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [updateCheck, setUpdateCheck] = useState(0);
  const [appVersion, setAppVersion] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const creatureFileRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef(library);
  libraryRef.current = library;

  const exportLibrary = async () => {
    const data = libraryRef.current;
    if (window.mythwright) {
      const result = await window.mythwright.exportLibrary(data);
      if (result.canceled) return;
      if (!result.ok) {
        setToast(result.error ?? 'Export failed.');
        return;
      }
      setToast(`Backup saved to ${result.path}`);
      return;
    }
    const result = await saveJsonFile(data, 'battle-wizard-dm-desk-library.json');
    if (result === 'canceled') return;
    setToast('Backup downloaded.');
  };

  const acceptImport = (data: unknown) => {
    try {
      setPending(normalizeLibrary(data));
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not read that file.');
    }
  };

  const exportJson = async (data: unknown, defaultPath: string, title: string) => {
    if (window.mythwright?.exportJson) {
      const result = await window.mythwright.exportJson({ data, defaultPath, title });
      if (result.canceled) return;
      if (!result.ok) {
        setToast(result.error ?? 'Export failed.');
        return;
      }
      setToast(`Saved to ${result.path}`);
      return;
    }
    const result = await saveJsonFile(data, defaultPath);
    if (result === 'canceled') return;
    setToast('File downloaded.');
  };

  const exportCreature = async (stat: StatBlock) => {
    await exportJson(stat, safeFileName(stat.name), 'Export Creature');
  };

  const importCreature = async () => {
    const finish = (data: unknown) => {
      try {
        const stat = parseCreatureFile(data);
        const name = numberedCopyName(
          libraryRef.current.statBlocks.map((entry) => entry.name),
          stat.name,
        );
        const next = { ...stat, id: uid(), name };
        update((lib) => saveStat(lib, next));
        setToast(name === stat.name ? `Added ${name}.` : `Added ${name}. That name was already in the library.`);
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'That file is not a creature.');
      }
    };
    if (window.mythwright?.importJson) {
      const result = await window.mythwright.importJson('Import Creature');
      if (result.canceled) return;
      if (!result.ok) {
        setToast(result.error ?? 'Could not read that file.');
        return;
      }
      finish(result.data);
      return;
    }
    creatureFileRef.current?.click();
  };

  const beginImport = async () => {
    if (window.mythwright) {
      const result = await window.mythwright.importLibrary();
      if (result.canceled) return;
      if (!result.ok) {
        setToast(result.error ?? 'Import failed.');
        return;
      }
      acceptImport(result.data);
      return;
    }
    fileRef.current?.click();
  };

  useEffect(() => {
    if (!window.mythwright) return;
    return window.mythwright.onMenu((action) => {
      if (action === 'export') void exportLibrary();
      if (action === 'import') void beginImport();
      if (action === 'check-updates') setUpdateCheck((count) => count + 1);
    });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const apply = (mode: 'replace' | 'merge') => {
    if (!pending) return;
    const next = mode === 'replace' ? pending : mergeLibrary(libraryRef.current, pending);
    replaceLibrary(next);
    setPending(null);
    goLibrary();
    setToast(mode === 'replace' ? 'Library replaced from backup.' : 'Backup merged into the library.');
  };

  const saveLabel = saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Save failed' : 'Saved in the library';

  const api: IoApi = { exportLibrary, beginImport, exportCreature, importCreature };

  return (
    <IoContext.Provider value={api}>
    <div className="shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => goLibrary()}>
          <img src="./icon.png" alt="" width="46" height="46" />
          <span>
            <strong>Battle Wizard DM Desk</strong>
            <em>5e library, combat, and screen</em>
          </span>
        </button>
        <nav>
          <button type="button" className={view.name === 'library' ? 'nav on' : 'nav'} onClick={() => goLibrary()}>
            Library
          </button>
        </nav>
      </header>
      <UpdateBanner manualCheck={updateCheck} onVersion={setAppVersion} />
      <main>{children}</main>
      <footer className="statusbar">
        <span className={saveState === 'error' ? 'save bad' : 'save'}>{saveError ?? saveLabel}</span>
        <span className="path">
          {userDataPath ? `Stored in ${userDataPath}` : 'Stored with the app'}
        </span>
        <span className="version-chip">
          {appVersion ? `v${appVersion}` : ''}
          {window.mythwright ? (
            <button type="button" className="btn leather small" onClick={() => setUpdateCheck((count) => count + 1)}>
              Check for Updates
            </button>
          ) : null}
        </span>
      </footer>
      {toast ? <div className="toast">{toast}</div> : null}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          void file.text().then((text) => {
            try {
              acceptImport(JSON.parse(text) as unknown);
            } catch {
              setToast('That file is not valid JSON.');
            }
          });
        }}
      />
      <input
        ref={creatureFileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          void file.text().then((text) => {
            try {
              const stat = parseCreatureFile(JSON.parse(text) as unknown);
              const name = numberedCopyName(libraryRef.current.statBlocks.map((entry) => entry.name), stat.name);
              update((lib) => saveStat(lib, { ...stat, id: uid(), name }));
              setToast(`Added ${name}.`);
            } catch (error) {
              setToast(error instanceof Error ? error.message : 'That file is not valid JSON.');
            }
          });
        }}
      />
      {confirmReplace && pending ? (
        <Modal title="Replace the library?" onClose={() => setConfirmReplace(false)}>
          <p>Are you sure? Replacing overwrites every stat block, encounter, character, combat, and DM screen panel.</p>
          <div className="modal-actions">
            <button type="button" className="btn leather" onClick={() => setConfirmReplace(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                setConfirmReplace(false);
                apply('replace');
              }}
            >
              Replace library
            </button>
          </div>
        </Modal>
      ) : null}
      {pending && !confirmReplace ? (
        <Modal title="Import backup" onClose={() => setPending(null)}>
          <p>
            This file holds {pending.statBlocks.length} stat blocks, {pending.encounters.length} encounters, {pending.pcs.length} characters, and{' '}
            {pending.combats.length} combats.
          </p>
          <div className="modal-actions">
            <button type="button" className="btn leather" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button type="button" className="btn leather" onClick={() => apply('merge')}>
              Merge
            </button>
            <button type="button" className="btn brass" onClick={() => setConfirmReplace(true)}>
              Replace library
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
    </IoContext.Provider>
  );
}
