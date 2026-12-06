import { useEffect, useRef, useState, type ReactNode } from 'react';
import { mergeLibrary, normalizeLibrary } from '../../../shared/model';
import type { LibraryFile } from '../../../shared/types';
import { useLibrary } from '../store';
import { Modal } from './Modal';

export function Shell({ children }: { children: ReactNode }) {
  const { library, saveState, saveError, userDataPath, view, goLibrary, replaceLibrary } = useLibrary();
  const [toast, setToast] = useState<string | null>(null);
  const [pending, setPending] = useState<LibraryFile | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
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
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'battle-wizard-library.json';
    link.click();
    URL.revokeObjectURL(url);
    setToast('Backup downloaded.');
  };

  const acceptImport = (data: unknown) => {
    try {
      setPending(normalizeLibrary(data));
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not read that file.');
    }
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

  return (
    <div className="shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => goLibrary()}>
          <img src="./icon.png" alt="" width="46" height="46" />
          <span>
            <strong>Battle Wizard</strong>
            <em>The DM's desk</em>
          </span>
        </button>
        <nav>
          <button type="button" className={view.name === 'library' ? 'nav on' : 'nav'} onClick={() => goLibrary()}>
            Library
          </button>
          <button type="button" className="nav" onClick={() => void exportLibrary()}>
            Export
          </button>
          <button type="button" className="nav" onClick={() => void beginImport()}>
            Import
          </button>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="statusbar">
        <span className={saveState === 'error' ? 'save bad' : 'save'}>{saveError ?? saveLabel}</span>
        <span className="path">
          {userDataPath ? `Stored in ${userDataPath}` : 'Stored with the app'}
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
      {pending ? (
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
            <button type="button" className="btn brass" onClick={() => apply('replace')}>
              Replace library
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
