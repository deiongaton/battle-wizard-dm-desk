import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { emptyLibrary, normalizeLibrary, resolveStat } from '../../shared/model';
import { seedLibrary } from '../../shared/seed';
import type { LibraryFile, SessionFile } from '../../shared/types';
import { loadStoredLibrary, loadStoredSession, saveStoredLibrary, saveStoredNow, saveStoredSession, storageLocation } from './persistence';

export type Section = 'statBlocks' | 'encounters' | 'pcs' | 'combats';
export type RecordKind = 'stat' | 'encounter' | 'pc' | 'combat';
export type ViewMode = 'view' | 'edit';
export type View =
  | { name: 'library' }
  | { name: 'panel'; section: Section }
  | { name: RecordKind; id: string; mode: ViewMode }
  | { name: 'new'; kind: RecordKind }
  | { name: 'dm-screen' };

export interface StatPlace {
  query: string;
  band: string;
  typeFilter: string;
  sort: 'name' | 'cr';
  tab: 'custom' | 'wotc';
  scroll: number;
}

export interface ListPlace {
  query: string;
  scroll: number;
}

const DEFAULT_STAT_PLACE: StatPlace = { query: '', band: 'all', typeFilter: 'all', sort: 'name', tab: 'custom', scroll: 0 };
const DEFAULT_LIST_PLACE: ListPlace = { query: '', scroll: 0 };

interface StoreValue {
  library: LibraryFile;
  booted: boolean;
  saveState: 'saving' | 'saved' | 'error';
  saveError: string | null;
  userDataPath: string;
  view: View;
  section: Section;
  statPlace: StatPlace;
  listPlace: Record<'encounters' | 'pcs' | 'combats', ListPlace>;
  setStatPlace: (place: Partial<StatPlace>) => void;
  setListPlace: (section: 'encounters' | 'pcs' | 'combats', place: Partial<ListPlace>) => void;
  goBack: () => void;
  openPanel: (section: Section) => void;
  update: (recipe: (library: LibraryFile) => LibraryFile) => void;
  replaceLibrary: (library: LibraryFile) => void;
  goLibrary: (section?: Section) => void;
  openStat: (id: string, mode?: ViewMode) => void;
  openEncounter: (id: string, mode?: ViewMode) => void;
  openPc: (id: string, mode?: ViewMode) => void;
  openCombat: (id: string, mode?: ViewMode) => void;
  openNew: (kind: RecordKind) => void;
  openDmScreen: () => void;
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
  if (name === 'panel' && (id === 'statBlocks' || id === 'encounters' || id === 'pcs' || id === 'combats')) return { name: 'panel', section: id };
  if (name === 'dm-screen') return { name: 'dm-screen' };
  if (name === 'new' && isRecordKind(id)) return { name: 'new', kind: id };
  if (isRecordKind(name) && id) {
    return { name, id: decodeURIComponent(id), mode: mode === 'edit' ? 'edit' : 'view' };
  }
  return null;
}

function hashFor(view: View): string {
  if (view.name === 'library') return '#/library';
  if (view.name === 'panel') return `#/panel/${view.section}`;
  if (view.name === 'dm-screen') return '#/dm-screen';
  if (view.name === 'new') return `#/new/${view.kind}`;
  return `#/${view.name}/${encodeURIComponent(view.id)}${view.mode === 'edit' ? '/edit' : ''}`;
}

function sessionFrom(view: View, section: Section): SessionFile {
  if (view.name === 'library' || view.name === 'panel' || view.name === 'new' || view.name === 'dm-screen') {
    return { view: 'library', section: view.name === 'panel' ? view.section : section };
  }
  return { view: view.name, id: view.id, mode: view.mode, section };
}

async function readLibrary(): Promise<LibraryFile | null> {
  const data = await loadStoredLibrary();
  return data ? normalizeLibrary(data) : null;
}

async function readSession(): Promise<SessionFile | null> {
  try {
    const data = await loadStoredSession();
    if (!data || typeof data !== 'object') return null;
    return data as SessionFile;
  } catch {
    return null;
  }
}

async function writeLibrary(library: LibraryFile): Promise<void> {
  await saveStoredLibrary(library);
}

async function writeSession(session: SessionFile): Promise<void> {
  await saveStoredSession(session);
}

function titleFor(view: View, library: LibraryFile): string {
  const name = (() => {
    if (view.name === 'new') return 'New';
    if (view.name === 'dm-screen') return 'DM Screen';
    if (view.name === 'library') return 'Library';
    if (view.name === 'panel') return view.section === 'statBlocks' ? 'Stat blocks' : view.section === 'encounters' ? 'Encounters' : view.section === 'pcs' ? 'Characters' : 'Combats';
    if (view.name === 'stat') return resolveStat(library.statBlocks, view.id)?.name;
    if (view.name === 'encounter') return library.encounters.find((entry) => entry.id === view.id)?.name;
    if (view.name === 'pc') return library.pcs.find((entry) => entry.id === view.id)?.name;
    return library.combats.find((entry) => entry.id === view.id)?.name;
  })();
  return `${name || 'Battle Wizard DM Desk'} — Battle Wizard DM Desk`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<LibraryFile>(emptyLibrary());
  const [booted, setBooted] = useState(false);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'error'>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [userDataPath, setUserDataPath] = useState('');
  const [view, setView] = useState<View>({ name: 'library' });
  const [section, setSection] = useState<Section>('statBlocks');
  const [statPlace, setStatPlaceState] = useState<StatPlace>(DEFAULT_STAT_PLACE);
  const [listPlace, setListPlaceState] = useState<Record<'encounters' | 'pcs' | 'combats', ListPlace>>({
    encounters: DEFAULT_LIST_PLACE,
    pcs: DEFAULT_LIST_PLACE,
    combats: DEFAULT_LIST_PLACE,
  });
  const historyRef = useRef<Array<{ view: View; section: Section; statPlace: StatPlace; listPlace: Record<'encounters' | 'pcs' | 'combats', ListPlace> }>>([]);
  const statPlaceRef = useRef(statPlace);
  const listPlaceRef = useRef(listPlace);
  statPlaceRef.current = statPlace;
  listPlaceRef.current = listPlace;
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
          storageLocation(),
        ]);
        const next = disk ?? seedLibrary();
        if (cancel) return;
        setLibrary(next);
        setUserDataPath(dataPath);
        if (!disk) await writeLibrary(next);
        if (session?.section) setSection(session.section);
        setView({ name: 'library' });
        if (window.location.hash !== '#/library') window.location.hash = '#/library';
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
      saveStoredNow(libraryRef.current, session);
    };
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  const remember = () => {
    historyRef.current.push({
      view: viewRef.current,
      section: sectionRef.current,
      statPlace: { ...statPlaceRef.current },
      listPlace: {
        encounters: { ...listPlaceRef.current.encounters },
        pcs: { ...listPlaceRef.current.pcs },
        combats: { ...listPlaceRef.current.combats },
      },
    });
  };
  const value: StoreValue = {
    library,
    booted,
    saveState,
    saveError,
    userDataPath,
    view,
    section,
    statPlace,
    listPlace,
    setStatPlace: (place) => setStatPlaceState((current) => ({ ...current, ...place })),
    setListPlace: (key, place) => setListPlaceState((current) => ({ ...current, [key]: { ...current[key], ...place } })),
    goBack: () => {
      const previous = historyRef.current.pop();
      if (!previous) {
        setView({ name: 'library' });
        return;
      }
      setSection(previous.section);
      setStatPlaceState(previous.statPlace);
      setListPlaceState(previous.listPlace);
      setView(previous.view);
    },
    openPanel: (nextSection) => {
      remember();
      setSection(nextSection);
      setView({ name: 'panel', section: nextSection });
    },
    update: (recipe) => setLibrary((current) => recipe(current)),
    replaceLibrary: (next) => setLibrary(next),
    goLibrary: (nextSection) => {
      remember();
      if (nextSection) setSection(nextSection);
      setView({ name: 'library' });
    },
    openStat: (id, mode = 'view') => {
      remember();
      setSection('statBlocks');
      setView({ name: 'stat', id, mode });
    },
    openEncounter: (id, mode = 'view') => {
      remember();
      setSection('encounters');
      setView({ name: 'encounter', id, mode });
    },
    openPc: (id, mode = 'view') => {
      remember();
      setSection('pcs');
      setView({ name: 'pc', id, mode });
    },
    openCombat: (id, mode = 'view') => {
      remember();
      setSection('combats');
      setView({ name: 'combat', id, mode });
    },
    openNew: (kind) => {
      remember();
      setSection(kind === 'stat' ? 'statBlocks' : kind === 'encounter' ? 'encounters' : kind === 'pc' ? 'pcs' : 'combats');
      setView({ name: 'new', kind });
    },
    openDmScreen: () => {
      remember();
      setView({ name: 'dm-screen' });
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
