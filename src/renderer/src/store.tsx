import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { emptyLibrary, normalizeLibrary } from '../../shared/model';
import { seedLibrary } from '../../shared/seed';
import type { LibraryFile, SessionFile } from '../../shared/types';

export type Section = 'statBlocks' | 'encounters' | 'pcs' | 'combats';
export type RecordKind = 'stat' | 'encounter' | 'pc' | 'combat';
export type ViewMode = 'view' | 'edit';
export type View =
  | { name: 'library' }
  | { name: RecordKind; id: string; mode: ViewMode }
  | { name: 'new'; kind: RecordKind };

interface StoreValue {
  library: LibraryFile;
  booted: boolean;
  saveState: 'saving' | 'saved' | 'error';
  saveError: string | null;
  userDataPath: string;
  view: View;
  section: Section;
  update: (recipe: (library: LibraryFile) => LibraryFile) => void;
  replaceLibrary: (library: LibraryFile) => void;
  goLibrary: (section?: Section) => void;
  openStat: (id: string, mode?: ViewMode) => void;
  openEncounter: (id: string, mode?: ViewMode) => void;
  openPc: (id: string, mode?: ViewMode) => void;
  openCombat: (id: string, mode?: ViewMode) => void;
  openNew: (kind: RecordKind) => void;
  setSection: (section: Section) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

const RECORD_KINDS: RecordKind[] = ['stat', 'encounter', 'pc', 'combat'];

function isRecordKind(value: string): value is RecordKind {
  return RECORD_KINDS.includes(value as RecordKind);
}

function parseHash(hash: string): View | null {
  const cleaned = hash.replace(/^#\/?/, '');
  if (!cleaned) return null;
  const [name, id = '', mode = ''] = cleaned.split('/');
  if (name === 'library') return { name: 'library' };
  if (name === 'new' && isRecordKind(id)) return { name: 'new', kind: id };
  if (isRecordKind(name) && id) {
    return { name, id: decodeURIComponent(id), mode: mode === 'edit' ? 'edit' : 'view' };
  }
  return null;
}

function hashFor(view: View): string {
  if (view.name === 'library') return '#/library';
  if (view.name === 'new') return `#/new/${view.kind}`;
  return `#/${view.name}/${encodeURIComponent(view.id)}${view.mode === 'edit' ? '/edit' : ''}`;
}

function sessionFrom(view: View, section: Section): SessionFile {
  if (view.name === 'library' || view.name === 'new') return { view: 'library', section };
  return { view: view.name, id: view.id, mode: view.mode, section };
}

async function readLibrary(): Promise<LibraryFile | null> {
  if (window.mythwright) {
    const data = await window.mythwright.loadLibrary();
    return data ? normalizeLibrary(data) : null;
  }
  const raw = localStorage.getItem('mythwright.library');
  return raw ? normalizeLibrary(JSON.parse(raw) as unknown) : null;
}

async function readSession(): Promise<SessionFile | null> {
  try {
    const data = window.mythwright
      ? await window.mythwright.loadSession()
      : JSON.parse(localStorage.getItem('mythwright.session') ?? 'null');
    if (!data || typeof data !== 'object') return null;
    return data as SessionFile;
  } catch {
    return null;
  }
}

async function writeLibrary(library: LibraryFile): Promise<void> {
  if (window.mythwright) {
    const result = await window.mythwright.saveLibrary(library);
    if (!result.ok) throw new Error(result.error ?? 'Save failed.');
    return;
  }
  localStorage.setItem('mythwright.library', JSON.stringify(library));
}

async function writeSession(session: SessionFile): Promise<void> {
  if (window.mythwright) {
    await window.mythwright.saveSession(session);
    return;
  }
  localStorage.setItem('mythwright.session', JSON.stringify(session));
}

function viewFromSession(session: SessionFile): View {
  const mode: ViewMode = session.mode === 'edit' ? 'edit' : 'view';
  switch (session.view) {
    case 'stat':
      return session.id ? { name: 'stat', id: session.id, mode } : { name: 'library' };
    case 'encounter':
      return session.id ? { name: 'encounter', id: session.id, mode } : { name: 'library' };
    case 'pc':
      return session.id ? { name: 'pc', id: session.id, mode } : { name: 'library' };
    case 'combat':
      return session.id ? { name: 'combat', id: session.id, mode } : { name: 'library' };
    default:
      return { name: 'library' };
  }
}

function titleFor(view: View, library: LibraryFile): string {
  const name = (() => {
    if (view.name === 'new') return 'New';
    if (view.name === 'library') return 'Library';
    if (view.name === 'stat') return library.statBlocks.find((entry) => entry.id === view.id)?.name;
    if (view.name === 'encounter') return library.encounters.find((entry) => entry.id === view.id)?.name;
    if (view.name === 'pc') return library.pcs.find((entry) => entry.id === view.id)?.name;
    return library.combats.find((entry) => entry.id === view.id)?.name;
  })();
  return `${name || 'Battle Wizard'} — Battle Wizard`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<LibraryFile>(emptyLibrary());
  const [booted, setBooted] = useState(false);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'error'>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [userDataPath, setUserDataPath] = useState('');
  const [view, setView] = useState<View>({ name: 'library' });
  const [section, setSection] = useState<Section>('statBlocks');
  const libraryRef = useRef(library);
  const viewRef = useRef(view);
  const sectionRef = useRef(section);
  const bootedRef = useRef(false);
  libraryRef.current = library;
  viewRef.current = view;
  sectionRef.current = section;

  useEffect(() => {
    let cancel = false;
    void (async () => {
      try {
        const [disk, session, dataPath] = await Promise.all([
          readLibrary(),
          readSession(),
          window.mythwright ? window.mythwright.userDataPath() : Promise.resolve(''),
        ]);
        const next = disk ?? seedLibrary();
        if (cancel) return;
        setLibrary(next);
        setUserDataPath(dataPath);
        if (!disk) await writeLibrary(next);
        if (session?.section) setSection(session.section);
        const hashed = parseHash(window.location.hash);
        if (hashed && hashed.name !== 'library') setView(hashed);
        else if (session) setView(viewFromSession(session));
        else setView({ name: 'library' });
      } catch (error) {
        if (cancel) return;
        setLibrary(seedLibrary());
        setSaveError(error instanceof Error ? error.message : 'Could not open the library.');
        setSaveState('error');
      } finally {
        if (!cancel) {
          bootedRef.current = true;
          setBooted(true);
        }
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (!booted) return;
    const next = hashFor(view);
    if (window.location.hash !== next) window.location.hash = next;
  }, [booted, view]);

  useEffect(() => {
    const onHash = () => {
      const next = parseHash(window.location.hash);
      if (!next) return;
      setView((current) => (hashFor(current) === hashFor(next) ? current : next));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!booted) return;
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      void writeLibrary(library)
        .then(() => {
          setSaveState('saved');
          setSaveError(null);
        })
        .catch((error: unknown) => {
          setSaveState('error');
          setSaveError(error instanceof Error ? error.message : 'Save failed.');
        });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [booted, library]);

  useEffect(() => {
    if (!booted) return;
    const timer = window.setTimeout(() => {
      void writeSession(sessionFrom(view, section));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [booted, view, section]);

  useEffect(() => {
    if (!booted) return;
    const label = titleFor(view, library);
    document.title = label;
    void window.mythwright?.setTitle(label);
  }, [booted, view, library]);

  useEffect(() => {
    const flush = () => {
      if (!bootedRef.current) return;
      const session = sessionFrom(viewRef.current, sectionRef.current);
      if (window.mythwright) {
        window.mythwright.saveLibrarySync(libraryRef.current);
        window.mythwright.saveSessionSync(session);
        return;
      }
      localStorage.setItem('mythwright.library', JSON.stringify(libraryRef.current));
      localStorage.setItem('mythwright.session', JSON.stringify(session));
    };
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  const value: StoreValue = {
    library,
    booted,
    saveState,
    saveError,
    userDataPath,
    view,
    section,
    update: (recipe) => setLibrary((current) => recipe(current)),
    replaceLibrary: (next) => setLibrary(next),
    goLibrary: (nextSection) => {
      if (nextSection) setSection(nextSection);
      setView({ name: 'library' });
    },
    openStat: (id, mode = 'view') => {
      setSection('statBlocks');
      setView({ name: 'stat', id, mode });
    },
    openEncounter: (id, mode = 'view') => {
      setSection('encounters');
      setView({ name: 'encounter', id, mode });
    },
    openPc: (id, mode = 'view') => {
      setSection('pcs');
      setView({ name: 'pc', id, mode });
    },
    openCombat: (id, mode = 'view') => {
      setSection('combats');
      setView({ name: 'combat', id, mode });
    },
    openNew: (kind) => {
      setSection(kind === 'stat' ? 'statBlocks' : kind === 'encounter' ? 'encounters' : kind === 'pc' ? 'pcs' : 'combats');
      setView({ name: 'new', kind });
    },
    setSection,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useLibrary(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useLibrary must be used inside StoreProvider');
  return value;
}
