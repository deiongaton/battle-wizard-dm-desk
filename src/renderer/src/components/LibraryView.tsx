import { useEffect, useMemo, useRef, useState } from 'react';
import { copyOfficialStat, creatureCatalog, duplicateStatBlock, saveCombat, saveEncounter, savePc, saveStat } from '../../../shared/model';
import { officialMonsters } from '../../../shared/official';
import { formatXp, parseCr, statXp } from '../../../shared/rules';
import type { Combat, Encounter, PlayerCharacter, StatBlock } from '../../../shared/types';
import { useLibrary, type Section } from '../store';
import { Modal } from './Modal';
import { useIo } from './Shell';

type CrBand = 'all' | '0-1' | '2-4' | '5-10' | '11-16' | '17+';

export function LibraryPanel({ section }: { section: Section }) {
  const { goBack } = useLibrary();
  const title = section === 'statBlocks' ? 'Stat blocks' : section === 'encounters' ? 'Encounters' : section === 'pcs' ? 'Characters' : 'Combats';
  return (
    <div className="library-panel" data-testid="library-panel">
      <div className="workspace-head">
        <button type="button" className="btn leather" onClick={goBack}>
          Back
        </button>
        <div className="workspace-title">
          <p className="kicker">Library</p>
          <h2>{title}</h2>
        </div>
      </div>
      <LibraryView only={section} />
    </div>
  );
}

export function LibraryView({ only }: { only?: Section } = {}) {
  const store = useLibrary();
  const io = useIo();
  const { library } = store;
  const [rename, setRename] = useState<{ section: Section; id: string; name: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ section: Section; id: string; name: string; detail: string } | null>(null);

  const askRename = (section: Section, id: string, name: string) => setRename({ section, id, name });
  const askDelete = (section: Section, id: string, name: string, detail: string) => setPendingDelete({ section, id, name, detail });

  const commitRename = () => {
    if (!rename) return;
    const name = rename.name.trim();
    if (!name) return;
    store.update((lib) => {
      if (rename.section === 'statBlocks') {
        const stat = lib.statBlocks.find((entry) => entry.id === rename.id);
        return stat ? saveStat(lib, { ...stat, name }) : lib;
      }
      if (rename.section === 'encounters') {
        const encounter = lib.encounters.find((entry) => entry.id === rename.id);
        return encounter ? saveEncounter(lib, { ...encounter, name }) : lib;
      }
      if (rename.section === 'pcs') {
        const pc = lib.pcs.find((entry) => entry.id === rename.id);
        return pc ? savePc(lib, { ...pc, name }) : lib;
      }
      const combat = lib.combats.find((entry) => entry.id === rename.id);
      return combat ? saveCombat(lib, { ...combat, name }) : lib;
    });
    setRename(null);
  };

  const commitDelete = () => {
    if (!pendingDelete) return;
    const { section, id } = pendingDelete;
    store.update((lib) => {
      if (section === 'statBlocks') return { ...lib, statBlocks: lib.statBlocks.filter((entry) => entry.id !== id) };
      if (section === 'encounters') return { ...lib, encounters: lib.encounters.filter((entry) => entry.id !== id) };
      if (section === 'pcs') {
        return {
          ...lib,
          pcs: lib.pcs.filter((entry) => entry.id !== id),
          encounters: lib.encounters.map((encounter) => ({
            ...encounter,
            pcIds: encounter.pcIds.filter((pcId) => pcId !== id),
          })),
        };
      }
      return { ...lib, combats: lib.combats.filter((entry) => entry.id !== id) };
    });
    setPendingDelete(null);
  };

  return (
    <div className="library" data-testid="library">
      {only ? null : (<div className="library-intro">
        <div className="library-intro-row">
          <div>
            <h2>The library</h2>
            <p>Everything you save lives here: creatures, encounters, characters, and fights in progress. The file on disk is only the drawer underneath.</p>
          </div>
          <div className="library-io">
            <button type="button" className="btn brass" onClick={() => void io.beginImport()}>
              Import Library
            </button>
            <button type="button" className="btn leather" onClick={() => void io.exportLibrary()}>
              Export Library
            </button>
            <button type="button" className="btn brass" onClick={() => store.openDmScreen()}>
              DM Screen
            </button>
          </div>
        </div>
      </div>)}
      <div className={only ? 'library-grid panel-only' : 'library-grid'}>
        {!only || only === 'statBlocks' ? <StatSection
          stats={library.statBlocks}
          onView={(stat) => store.openStat(stat.id, 'view')}
          onEdit={(stat) => store.openStat(stat.id, 'edit')}
          onCreate={() => store.openNew('stat')}
          onRename={(stat) => askRename('statBlocks', stat.id, stat.name)}
          onDuplicate={(stat) => store.update((lib) => saveStat(lib, duplicateStatBlock(stat)))}
          onDelete={(stat) => {
            const used = library.encounters.filter((encounter) => encounter.creatures.some((row) => row.statBlockId === stat.id)).length;
            askDelete(
              'statBlocks',
              stat.id,
              stat.name,
              used
                ? `It is used in ${used} encounter${used === 1 ? '' : 's'}. Those rows will show as missing. Combats already started keep their copy.`
                : 'Combats already started keep their own copy.',
            );
          }}
        /> : null}
        {!only || only === 'encounters' ? <EncounterSection
          encounters={library.encounters}
          stats={creatureCatalog(library.statBlocks)}
          pcs={library.pcs}
          onView={(encounter) => store.openEncounter(encounter.id, 'view')}
          onEdit={(encounter) => store.openEncounter(encounter.id, 'edit')}
          onCreate={() => store.openNew('encounter')}
          onRename={(encounter) => askRename('encounters', encounter.id, encounter.name)}
          onDelete={(encounter) =>
            askDelete('encounters', encounter.id, encounter.name, 'Combats already started from this encounter are kept.')
          }
        /> : null}
        {!only || only === 'pcs' ? <PcSection
          pcs={library.pcs}
          onView={(pc) => store.openPc(pc.id, 'view')}
          onEdit={(pc) => store.openPc(pc.id, 'edit')}
          onCreate={() => store.openNew('pc')}
          onRename={(pc) => askRename('pcs', pc.id, pc.name)}
          onDelete={(pc) =>
            askDelete(
              'pcs',
              pc.id,
              pc.name,
              'They leave every encounter roster. A combat that already includes them keeps that copy.',
            )
          }
        /> : null}
        {!only || only === 'combats' ? <CombatSection
          combats={library.combats}
          onView={(combat) => store.openCombat(combat.id, 'view')}
          onEdit={(combat) => store.openCombat(combat.id, 'edit')}
          onCreate={() => store.openNew('combat')}
          onRename={(combat) => askRename('combats', combat.id, combat.name)}
          onDelete={(combat) => askDelete('combats', combat.id, combat.name, 'The in-progress tracker state will be lost.')}
        /> : null}
      </div>
      {rename ? (
        <Modal title="Rename" onClose={() => setRename(null)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              commitRename();
            }}
          >
            <label className="field">
              <span>Name</span>
              <input autoFocus value={rename.name} onChange={(event) => setRename({ ...rename, name: event.target.value })} />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn leather" onClick={() => setRename(null)}>
                Cancel
              </button>
              <button type="submit" className="btn brass">
                Rename
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
      {pendingDelete ? (
        <Modal title={`Delete ${pendingDelete.name}?`} onClose={() => setPendingDelete(null)}>
          <p>{pendingDelete.detail}</p>
          <div className="modal-actions">
            <button type="button" className="btn leather" onClick={() => setPendingDelete(null)}>
              Cancel
            </button>
            <button type="button" className="btn danger" onClick={commitDelete}>
              Delete
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function StatSection({
  stats,
  onView,
  onEdit,
  onCreate,
  onRename,
  onDuplicate,
  onDelete,
}: {
  stats: StatBlock[];
  onView: (stat: StatBlock) => void;
  onEdit: (stat: StatBlock) => void;
  onCreate: () => void;
  onRename: (stat: StatBlock) => void;
  onDuplicate: (stat: StatBlock) => void;
  onDelete: (stat: StatBlock) => void;
}) {
  const io = useIo();
  const store = useLibrary();
  const { tab, query, typeFilter, sort } = store.statPlace;
  const band = store.statPlace.band as CrBand;
  const setTab = (next: 'custom' | 'wotc') => store.setStatPlace({ tab: next });
  const setQuery = (next: string) => store.setStatPlace({ query: next });
  const setBand = (next: CrBand) => store.setStatPlace({ band: next });
  const setTypeFilter = (next: string) => store.setStatPlace({ typeFilter: next });
  const setSort = (next: 'name' | 'cr') => store.setStatPlace({ sort: next });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = store.statPlace.scroll;
  }, [store.statPlace.scroll, tab]);
  const source = tab === 'custom' ? stats : officialMonsters;
  const types = useMemo(() => [...new Set(source.map((stat) => stat.type))].sort((a, b) => a.localeCompare(b)), [source]);
  const selected = source.find((stat) => stat.id === selectedId) ?? null;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return source
      .filter((stat) => {
        if (band !== 'all' && crBand(stat.cr) !== band) return false;
        if (typeFilter !== 'all' && stat.type !== typeFilter) return false;
        if (!q) return true;
        return `${stat.name} ${stat.size} ${stat.type} ${stat.alignment} ${stat.cr}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : (parseCr(a.cr) ?? 0) - (parseCr(b.cr) ?? 0)));
  }, [source, query, band, typeFilter, sort]);
  const duplicateOfficial = (stat: StatBlock) => {
    const copy = copyOfficialStat(stat);
    store.update((lib) => saveStat(lib, copy));
    store.openStat(copy.id, 'edit');
  };

  return (
    <section className="library-section" data-testid="library-stats">
      <header>
        <h3>
          <button type="button" className="panel-title" data-testid="open-stat-panel" onClick={() => store.openPanel('statBlocks')}>
            Stat blocks
          </button>
        </h3>
        <div className="stat-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'custom'} className={tab === 'custom' ? 'on' : ''} data-testid="tab-custom" onClick={() => { setTab('custom'); setSelectedId(null); setTypeFilter('all'); }}>
            Custom
          </button>
          <button type="button" role="tab" aria-selected={tab === 'wotc'} className={tab === 'wotc' ? 'on' : ''} data-testid="tab-wotc" onClick={() => { setTab('wotc'); setSelectedId(null); setTypeFilter('all'); }}>
            WotC
          </button>
        </div>
        <div className="section-actions">
          <button type="button" className="btn leather small" onClick={() => void io.importCreature()}>
            Import Creature
          </button>
          <button type="button" className="btn leather small" onClick={() => selected && void io.exportCreature(selected)} disabled={!selected}>
            Export Creature
          </button>
          <button type="button" className="btn brass small" onClick={onCreate}>
            New
          </button>
        </div>
      </header>
      <div className="filters">
        <input aria-label="Search stat blocks" placeholder="Search name, type, CR" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select aria-label="Filter by challenge" value={band} onChange={(event) => setBand(event.target.value as CrBand)}>
          <option value="all">All CR</option>
          <option value="0-1">CR 0–1</option>
          <option value="2-4">CR 2–4</option>
          <option value="5-10">CR 5–10</option>
          <option value="11-16">CR 11–16</option>
          <option value="17+">CR 17+</option>
        </select>
        <select aria-label="Filter by type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
          <option value="all">All types</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <select aria-label="Sort stat blocks" value={sort} onChange={(event) => setSort(event.target.value as 'name' | 'cr')}>
          <option value="name">Name</option>
          <option value="cr">Challenge</option>
        </select>
      </div>
      <p className="hint">{visible.length} shown{tab === 'wotc' ? ` of ${officialMonsters.length} SRD creatures` : ''}.</p>
      <div className="entry-list" ref={listRef} onScroll={(event) => store.setStatPlace({ scroll: event.currentTarget.scrollTop })}>
        {visible.length === 0 ? <p className="empty">No stat blocks match.</p> : null}
        {visible.map((stat) => (
          <article key={stat.id} className={stat.id === selectedId ? 'entry selected' : 'entry'} onClick={() => setSelectedId(stat.id)}>
            <div>
              <h4>{stat.name}</h4>
              <p>
                {stat.size} {stat.type} · CR {stat.cr || '0'} · {formatXp(statXp(stat))} XP
              </p>
            </div>
            <Actions
              onView={() => onView(stat)}
              onEdit={tab === 'custom' ? () => onEdit(stat) : undefined}
              onRename={tab === 'custom' ? () => onRename(stat) : undefined}
              onDuplicate={() => (tab === 'wotc' ? duplicateOfficial(stat) : onDuplicate(stat))}
              onDelete={tab === 'custom' ? () => onDelete(stat) : undefined}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

function EncounterSection({
  encounters,
  stats,
  pcs,
  onView,
  onEdit,
  onCreate,
  onRename,
  onDelete,
}: {
  encounters: Encounter[];
  stats: StatBlock[];
  pcs: PlayerCharacter[];
  onView: (encounter: Encounter) => void;
  onEdit: (encounter: Encounter) => void;
  onCreate: () => void;
  onRename: (encounter: Encounter) => void;
  onDelete: (encounter: Encounter) => void;
}) {
  const store = useLibrary();
  const query = store.listPlace.encounters.query;
  const setQuery = (next: string) => store.setListPlace('encounters', { query: next });
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = store.listPlace.encounters.scroll;
  }, [store.listPlace.encounters.scroll]);
  const visible = encounters.filter((encounter) => {
    const names = encounter.creatures
      .map((row) => stats.find((stat) => stat.id === row.statBlockId)?.name ?? '')
      .concat(encounter.pcIds.map((id) => pcs.find((pc) => pc.id === id)?.name ?? ''));
    return `${encounter.name} ${encounter.notes} ${names.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  return (
    <section className="library-section" data-testid="library-encounters">
      <header>
        <h3>
          <button type="button" className="panel-title" onClick={() => store.openPanel('encounters')}>
            Encounters
          </button>
        </h3>
        <button type="button" className="btn brass small" onClick={onCreate}>
          New
        </button>
      </header>
      <div className="filters">
        <input aria-label="Search encounters" placeholder="Search encounters" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="entry-list" ref={listRef} onScroll={(event) => store.setListPlace('encounters', { scroll: event.currentTarget.scrollTop })}>
        {visible.length === 0 ? <p className="empty">No encounters yet. Build one and it stays in this list.</p> : null}
        {visible.map((encounter) => {
          const creatures = encounter.creatures.reduce((sum, row) => sum + row.count, 0);
          const party = encounter.pcIds.length;
          return (
            <article key={encounter.id} className="entry">
              <div>
                <h4>{encounter.name}</h4>
                <p>
                  {creatures} creature{creatures === 1 ? '' : 's'} · {party} character{party === 1 ? '' : 's'}
                </p>
              </div>
              <Actions
                onView={() => onView(encounter)}
                onEdit={() => onEdit(encounter)}
                onRename={() => onRename(encounter)}
                onDelete={() => onDelete(encounter)}
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}

function PcSection({
  pcs,
  onView,
  onEdit,
  onCreate,
  onRename,
  onDelete,
}: {
  pcs: PlayerCharacter[];
  onView: (pc: PlayerCharacter) => void;
  onEdit: (pc: PlayerCharacter) => void;
  onCreate: () => void;
  onRename: (pc: PlayerCharacter) => void;
  onDelete: (pc: PlayerCharacter) => void;
}) {
  const store = useLibrary();
  const query = store.listPlace.pcs.query;
  const setQuery = (next: string) => store.setListPlace('pcs', { query: next });
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = store.listPlace.pcs.scroll;
  }, [store.listPlace.pcs.scroll]);
  const visible = pcs.filter((pc) => `${pc.name} ${pc.notes}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section className="library-section" data-testid="library-pcs">
      <header>
        <h3>
          <button type="button" className="panel-title" onClick={() => store.openPanel('pcs')}>
            Characters
          </button>
        </h3>
        <button type="button" className="btn brass small" onClick={onCreate}>
          New
        </button>
      </header>
      <div className="filters">
        <input aria-label="Search characters" placeholder="Search characters" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="entry-list" ref={listRef} onScroll={(event) => store.setListPlace('pcs', { scroll: event.currentTarget.scrollTop })}>
        {visible.length === 0 ? <p className="empty">No saved characters. Add the party once and reuse them in any encounter.</p> : null}
        {visible.map((pc) => (
          <article key={pc.id} className="entry">
            <div>
              <h4>{pc.name}</h4>
              <p>
                Level {pc.level} · {pc.currentHp}/{pc.maxHp} HP · AC {pc.ac}
                {pc.notes ? ` · ${pc.notes}` : ''}
              </p>
              <label className="hp-inline">
                Current HP
                <input
                  aria-label={`${pc.name} current HP`}
                  type="number"
                  value={pc.currentHp}
                  onChange={(event) => {
                    if (!Number.isFinite(event.target.valueAsNumber)) return;
                    const currentHp = Math.trunc(event.target.valueAsNumber);
                    store.update((lib) => ({
                      ...lib,
                      pcs: lib.pcs.map((entry) => (entry.id === pc.id ? { ...entry, currentHp } : entry)),
                      combats: lib.combats.map((combat) => ({
                        ...combat,
                        pcs: combat.pcs.map((state) => (state.pcId === pc.id ? { ...state, currentHp } : state)),
                      })),
                    }));
                  }}
                />
              </label>
            </div>
            <Actions
              onView={() => onView(pc)}
              onEdit={() => onEdit(pc)}
              onRename={() => onRename(pc)}
              onDelete={() => onDelete(pc)}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

function CombatSection({
  combats,
  onView,
  onEdit,
  onCreate,
  onRename,
  onDelete,
}: {
  combats: Combat[];
  onView: (combat: Combat) => void;
  onEdit: (combat: Combat) => void;
  onCreate: () => void;
  onRename: (combat: Combat) => void;
  onDelete: (combat: Combat) => void;
}) {
  const store = useLibrary();
  const query = store.listPlace.combats.query;
  const setQuery = (next: string) => store.setListPlace('combats', { query: next });
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = store.listPlace.combats.scroll;
  }, [store.listPlace.combats.scroll]);
  const visible = combats.filter((combat) => {
    const names = [...combat.creatures.map((creature) => creature.displayName), ...combat.pcs.map((pc) => pc.name)];
    return `${combat.name} ${names.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  return (
    <section className="library-section" data-testid="library-combats">
      <header>
        <h3>
          <button type="button" className="panel-title" onClick={() => store.openPanel('combats')}>
            Combats
          </button>
        </h3>
        <button type="button" className="btn brass small" onClick={onCreate}>
          New
        </button>
      </header>
      <div className="filters">
        <input aria-label="Search combats" placeholder="Search combats" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="entry-list" ref={listRef} onScroll={(event) => store.setListPlace('combats', { scroll: event.currentTarget.scrollTop })}>
        {visible.length === 0 ? <p className="empty">No fights yet. Begin one from an encounter, or start an empty combat here.</p> : null}
        {visible.map((combat) => (
          <article key={combat.id} className="entry">
            <div>
              <h4>{combat.name}</h4>
              <p>
                Round {combat.round} · {combat.creatures.length} creature{combat.creatures.length === 1 ? '' : 's'} · {combat.pcs.length}{' '}
                character{combat.pcs.length === 1 ? '' : 's'}
              </p>
            </div>
            <Actions
              viewLabel="View"
              editLabel="Resume"
              onView={() => onView(combat)}
              onEdit={() => onEdit(combat)}
              onRename={() => onRename(combat)}
              onDelete={() => onDelete(combat)}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

function Actions({
  onView,
  onEdit,
  onRename,
  onDuplicate,
  onDelete,
  viewLabel = 'View',
  editLabel = 'Edit',
}: {
  onView: () => void;
  onEdit?: () => void;
  onRename?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  viewLabel?: string;
  editLabel?: string;
}) {
  return (
    <div className="entry-actions" onClick={(event) => event.stopPropagation()}>
      <button type="button" className="btn brass small" onClick={onView}>
        {viewLabel}
      </button>
      {onEdit ? (
        <button type="button" className="btn leather small" onClick={onEdit}>
          {editLabel}
        </button>
      ) : null}
      {onRename ? (
        <button type="button" className="btn leather small" onClick={onRename}>
          Rename
        </button>
      ) : null}
      {onDuplicate ? (
        <button type="button" className="btn leather small" onClick={onDuplicate}>
          Duplicate
        </button>
      ) : null}
      {onDelete ? (
        <button type="button" className="btn danger small" onClick={onDelete}>
          Delete
        </button>
      ) : null}
    </div>
  );
}

function crBand(cr: string): CrBand {
  const value = parseCr(cr) ?? 0;
  if (value <= 1) return '0-1';
  if (value <= 4) return '2-4';
  if (value <= 10) return '5-10';
  if (value <= 16) return '11-16';
  return '17+';
}
