import { DmScreenPage } from './components/DmScreen';
import { EncounterBuilder } from './components/EncounterBuilder';
import { LibraryPanel, LibraryView } from './components/LibraryView';
import { PcEditor } from './components/PcEditor';
import { Shell } from './components/Shell';
import { StatBlockEditor } from './components/StatBlockEditor';
import { Tracker } from './components/Tracker';
import { CombatView, EncounterView, PcView, StatView } from './components/Views';
import { StoreProvider, useLibrary } from './store';

function Desk() {
  const { booted, view, saveError } = useLibrary();
  if (!booted) {
    return (
      <div className="splash">
        <img src="./icon.png" alt="" width="72" height="72" />
        <h1>Battle Wizard DM Desk</h1>
        <p>Opening the library…</p>
      </div>
    );
  }
  return (
    <Shell>
      {saveError && view.name === 'library' ? <p className="banner other">{saveError}</p> : null}
      {view.name === 'library' ? <LibraryView /> : null}
      {view.name === 'panel' ? <LibraryPanel section={view.section} /> : null}
      {view.name === 'dm-screen' ? <DmScreenPage /> : null}
      {view.name === 'new' && view.kind === 'stat' ? <StatBlockEditor /> : null}
      {view.name === 'new' && view.kind === 'encounter' ? <EncounterBuilder /> : null}
      {view.name === 'new' && view.kind === 'pc' ? <PcEditor /> : null}
      {view.name === 'new' && view.kind === 'combat' ? <Tracker /> : null}
      {view.name === 'stat' && view.mode === 'view' ? <StatView id={view.id} /> : null}
      {view.name === 'stat' && view.mode === 'edit' ? <StatBlockEditor id={view.id} /> : null}
      {view.name === 'encounter' && view.mode === 'view' ? <EncounterView id={view.id} /> : null}
      {view.name === 'encounter' && view.mode === 'edit' ? <EncounterBuilder id={view.id} /> : null}
      {view.name === 'pc' && view.mode === 'view' ? <PcView id={view.id} /> : null}
      {view.name === 'pc' && view.mode === 'edit' ? <PcEditor id={view.id} /> : null}
      {view.name === 'combat' && view.mode === 'view' ? <CombatView id={view.id} /> : null}
      {view.name === 'combat' && view.mode === 'edit' ? <Tracker id={view.id} /> : null}
    </Shell>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Desk />
    </StoreProvider>
  );
}
