import { EncounterBuilder } from './components/EncounterBuilder';
import { LibraryView } from './components/LibraryView';
import { PcEditor } from './components/PcEditor';
import { Shell } from './components/Shell';
import { StatBlockEditor } from './components/StatBlockEditor';
import { Tracker } from './components/Tracker';
import { StoreProvider, useLibrary } from './store';

function Desk() {
  const { booted, view, saveError } = useLibrary();
  if (!booted) {
    return (
      <div className="splash">
        <img src="./icon.png" alt="" width="72" height="72" />
        <h1>Battle Wizard</h1>
        <p>Opening the library…</p>
      </div>
    );
  }
  return (
    <Shell>
      {saveError && view.name === 'library' ? <p className="banner other">{saveError}</p> : null}
      {view.name === 'library' ? <LibraryView /> : null}
      {view.name === 'stat' ? <StatBlockEditor id={view.id} /> : null}
      {view.name === 'encounter' ? <EncounterBuilder id={view.id} /> : null}
      {view.name === 'pc' ? <PcEditor id={view.id} /> : null}
      {view.name === 'combat' ? <Tracker id={view.id} /> : null}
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
