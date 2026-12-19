import { useMemo, useState } from 'react';
import {
  createCombatFromEncounter,
  createEncounter,
  createPc,
  creatureCatalog,
  encounterCreatureLabels,
  resolveStat,
  saveCombat,
  saveEncounter,
  savePc,
  uniqueName,
} from '../../../shared/model';
import { isOfficialId, officialMonsters } from '../../../shared/official';
import { encounterBudget, formatXp, parseCr } from '../../../shared/rules';
import type { Encounter } from '../../../shared/types';
import { useLibrary } from '../store';
import { DiscardDialog, Field, Missing, NumberField, WorkspaceHeader } from './ui';

export function EncounterBuilder({ id }: { id?: string }) {
  const { library, update, goLibrary, openCombat, openEncounter, openPc } = useLibrary();
  const existing = id ? library.encounters.find((entry) => entry.id === id) : undefined;
  const [encounter, setEncounter] = useState<Encounter>(() => structuredClone(existing ?? createEncounter({ name: '' })));
  const [baseline] = useState(() => JSON.stringify(encounter));
  const [discarding, setDiscarding] = useState(false);
  const [creatureQuery, setCreatureQuery] = useState('');
  const [creatureTab, setCreatureTab] = useState<'custom' | 'wotc'>('custom');
  const [creatureBand, setCreatureBand] = useState('all');
  const [creatureType, setCreatureType] = useState('all');
  const [quantity, setQuantity] = useState(1);
  const [pickedStat, setPickedStat] = useState('');
  const [addingPc, setAddingPc] = useState(false);
  const [newPc, setNewPc] = useState({ name: '', level: 1, maxHp: 10, ac: 10, dexScore: 10 });
  if (id && !existing) return <Missing label="encounter" onBack={() => goLibrary('encounters')} />;

  const patch = (partial: Partial<Encounter>) => setEncounter((current) => ({ ...current, ...partial }));
  const dirty = JSON.stringify(encounter) !== baseline;
  const displayName = encounter.name.trim() || 'Untitled encounter';
  const requestCancel = () => {
    if (!id || dirty) setDiscarding(true);
    else goLibrary('encounters');
  };
  const save = () => {
    const next = { ...encounter, name: displayName };
    update((lib) => saveEncounter(lib, next));
    openEncounter(next.id, 'view');
  };
  const catalog = creatureCatalog(library.statBlocks);
  const budget = encounterBudget(encounter, catalog, library.pcs);
  const labels = encounterCreatureLabels(encounter, catalog);
  const source = creatureTab === 'custom' ? library.statBlocks : officialMonsters;
  const creatureTypes = useMemo(() => [...new Set(source.map((stat) => stat.type))].sort((a, b) => a.localeCompare(b)), [source]);
  const matches = source.filter((stat) => {
    const q = creatureQuery.trim().toLowerCase();
    if (creatureBand !== 'all') {
      const cr = parseCr(stat.cr) ?? 0;
      if (creatureBand === '0-1' && !(cr >= 0 && cr <= 1)) return false;
      if (creatureBand === '2-4' && !(cr >= 2 && cr <= 4)) return false;
      if (creatureBand === '5-10' && !(cr >= 5 && cr <= 10)) return false;
      if (creatureBand === '11-16' && !(cr >= 11 && cr <= 16)) return false;
      if (creatureBand === '17+' && cr < 17) return false;
    }
    if (creatureType !== 'all' && stat.type !== creatureType) return false;
    if (!q) return true;
    return `${stat.name} ${stat.size} ${stat.type} ${stat.alignment} ${stat.cr}`.toLowerCase().includes(q);
  });
  const selected = matches.find((stat) => stat.id === pickedStat) ?? matches[0];

  const addCreature = () => {
    if (!selected) return;
    const count = Math.min(40, Math.max(1, quantity));
    const existing = encounter.creatures.find((row) => row.statBlockId === selected.id);
    const creatures = existing
      ? encounter.creatures.map((row) =>
          row.statBlockId === selected.id ? { ...row, count: Math.min(40, row.count + count) } : row,
        )
      : [...encounter.creatures, { id: crypto.randomUUID(), statBlockId: selected.id, count }];
    patch({ creatures });
  };

  const begin = () => {
    const next = { ...encounter, name: displayName };
    const name = uniqueName(
      library.combats.map((combat) => combat.name),
      next.name,
    );
    const combat = createCombatFromEncounter(library, next, name);
    update((lib) => saveCombat(saveEncounter(lib, next), combat));
    openCombat(combat.id, 'edit');
  };

  return (
    <div className="builder" data-testid="encounter-builder">
      {discarding ? <DiscardDialog name={displayName} onKeep={() => setDiscarding(false)} onDiscard={() => goLibrary('encounters')} /> : null}
      <WorkspaceHeader kicker="Encounter" title={displayName} onBack={requestCancel} backLabel="Cancel">
        <button type="button" className="btn brass" onClick={save}>
          Save
        </button>
        <button type="button" className="btn leather" onClick={requestCancel}>
          Cancel
        </button>
        <button type="button" className="btn brass" onClick={begin} disabled={encounter.creatures.length === 0 && encounter.pcIds.length === 0}>
          Begin combat
        </button>
      </WorkspaceHeader>
      <div className="builder-layout">
        <div className="stack">
          <section className="form-card">
            <Field label="Encounter name" value={encounter.name} onChange={(name) => patch({ name })} />
            <label className="field">
              <span>Notes</span>
              <textarea rows={2} value={encounter.notes} onChange={(event) => patch({ notes: event.target.value })} />
            </label>
            {budget.characterLevels ? (
              <p className="hint">
                Difficulty uses each saved character's level:{' '}
                {budget.characterLevels.map((pc) => `${pc.name} (level ${pc.level})`).join(', ')}.
              </p>
            ) : (
              <div className="form-grid">
                <NumberField label="Party level" min={1} max={20} value={encounter.partyLevel} onChange={(partyLevel) => patch({ partyLevel })} />
                <label className="field">
                  <span>Party size</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={encounter.partySizeOverride ?? ''}
                    onChange={(event) => {
                      const raw = event.target.value.trim();
                      patch({
                        partySizeOverride: raw === '' || !Number.isFinite(event.target.valueAsNumber) ? null : Math.max(0, Math.trunc(event.target.valueAsNumber)),
                      });
                    }}
                  />
                  <small>Used only when this encounter has no saved characters.</small>
                </label>
              </div>
            )}
          </section>

          <section className="form-card">
            <h3>Creatures</h3>
            <div className="stat-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={creatureTab === 'custom'} className={creatureTab === 'custom' ? 'on' : ''} onClick={() => { setCreatureTab('custom'); setCreatureType('all'); }}>
                Custom
              </button>
              <button type="button" role="tab" aria-selected={creatureTab === 'wotc'} className={creatureTab === 'wotc' ? 'on' : ''} onClick={() => { setCreatureTab('wotc'); setCreatureType('all'); }}>
                WotC
              </button>
            </div>
            <div className="filters">
              <input
                aria-label="Search library creatures"
                placeholder="Search name, type, CR"
                value={creatureQuery}
                onChange={(event) => setCreatureQuery(event.target.value)}
              />
              <select aria-label="Filter creatures by challenge" value={creatureBand} onChange={(event) => setCreatureBand(event.target.value)}>
                <option value="all">All CR</option>
                <option value="0-1">CR 0–1</option>
                <option value="2-4">CR 2–4</option>
                <option value="5-10">CR 5–10</option>
                <option value="11-16">CR 11–16</option>
                <option value="17+">CR 17+</option>
              </select>
              <select aria-label="Filter creatures by type" value={creatureType} onChange={(event) => setCreatureType(event.target.value)}>
                <option value="all">All types</option>
                {creatureTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div className="add-row">
              <select aria-label="Creature to add" value={selected?.id ?? ''} onChange={(event) => setPickedStat(event.target.value)}>
                {matches.map((stat) => (
                  <option key={stat.id} value={stat.id}>
                    {stat.name}
                    {isOfficialId(stat.id) && !library.statBlocks.some((entry) => entry.id === stat.id) ? ' · SRD' : ''} (CR {stat.cr})
                  </option>
                ))}
              </select>
              <input
                aria-label="Quantity"
                type="number"
                min={1}
                max={40}
                value={quantity}
                onChange={(event) => {
                  if (Number.isFinite(event.target.valueAsNumber)) setQuantity(Math.min(40, Math.max(1, Math.trunc(event.target.valueAsNumber))));
                }}
              />
              <button type="button" className="btn brass" onClick={addCreature} disabled={!selected}>
                Add
              </button>
            </div>
            {encounter.creatures.length === 0 ? <p className="empty">No creatures yet.</p> : null}
            <ul className="roster">
              {encounter.creatures.map((row) => {
                const stat = resolveStat(library.statBlocks, row.statBlockId);
                const plan = labels.find((entry) => entry.rowId === row.id);
                return (
                  <li key={row.id}>
                    <div>
                      <strong>{stat?.name ?? 'Missing creature'}</strong>
                      <p>{plan?.labels.join(', ')}</p>
                    </div>
                    <label>
                      Qty
                      <input
                        type="number"
                        min={1}
                        max={40}
                        value={row.count}
                        onChange={(event) => {
                          if (!Number.isFinite(event.target.valueAsNumber)) return;
                          const count = Math.min(40, Math.max(1, Math.trunc(event.target.valueAsNumber)));
                          patch({
                            creatures: encounter.creatures.map((entry) => (entry.id === row.id ? { ...entry, count } : entry)),
                          });
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className={row.ally ? 'btn brass small' : 'btn leather small'}
                      onClick={() =>
                        patch({
                          creatures: encounter.creatures.map((entry) => (entry.id === row.id ? { ...entry, ally: !entry.ally } : entry)),
                        })
                      }
                    >
                      {row.ally ? 'Ally' : 'Enemy'}
                    </button>
                    <button
                      type="button"
                      className="btn danger small"
                      onClick={() => patch({ creatures: encounter.creatures.filter((entry) => entry.id !== row.id) })}
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="form-card">
            <h3>Characters</h3>
            <p className="hint">Saved characters can be reused in any encounter. Their combat numbers are copied when the fight begins.</p>
            {library.pcs.length === 0 ? <p className="empty">No characters in the library yet.</p> : null}
            <ul className="roster">
              {library.pcs.map((pc) => {
                const included = encounter.pcIds.includes(pc.id);
                return (
                  <li key={pc.id}>
                    <div>
                      <strong>{pc.name}</strong>
                      <p>
                        {pc.maxHp} HP · AC {pc.ac}
                      </p>
                    </div>
                    <button type="button" className="btn leather small" onClick={() => openPc(pc.id)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className={included ? 'btn danger small' : 'btn brass small'}
                      onClick={() =>
                        patch({
                          pcIds: included ? encounter.pcIds.filter((pcId) => pcId !== pc.id) : [...encounter.pcIds, pc.id],
                        })
                      }
                    >
                      {included ? 'Remove' : 'Add'}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="btn leather" onClick={() => setAddingPc((value) => !value)}>
              {addingPc ? 'Close new character' : 'New character'}
            </button>
            {addingPc ? (
              <div className="stack">
                <Field label="Name" value={newPc.name} onChange={(name) => setNewPc({ ...newPc, name })} />
                <NumberField label="Level" min={1} max={20} value={newPc.level} onChange={(level) => setNewPc({ ...newPc, level })} />
                <NumberField label="Max HP" value={newPc.maxHp} onChange={(maxHp) => setNewPc({ ...newPc, maxHp })} />
                <NumberField label="Armor class" value={newPc.ac} onChange={(ac) => setNewPc({ ...newPc, ac })} />
                <NumberField label="Dexterity" value={newPc.dexScore} onChange={(dexScore) => setNewPc({ ...newPc, dexScore })} />
                <button
                  type="button"
                  className="btn brass"
                  onClick={() => {
                    const pc = createPc({ ...newPc, name: newPc.name.trim() || 'Untitled character' });
                    update((lib) => savePc(lib, pc));
                    patch({ pcIds: [...encounter.pcIds, pc.id] });
                    setAddingPc(false);
                    setNewPc({ name: '', level: 1, maxHp: 10, ac: 10, dexScore: 10 });
                  }}
                >
                  Save character
                </button>
              </div>
            ) : null}
          </section>
        </div>
        <aside className="budget">
          <h3>Difficulty</h3>
          {budget.lines.map((line) => (
            <p key={line.name}>
              {line.name} × {line.count} × {formatXp(line.xp)} XP
            </p>
          ))}
          {budget.missing > 0 ? <p>{budget.missing} row(s) point at a missing stat block.</p> : null}
          <p>
            <strong>Enemy XP</strong> {formatXp(budget.rawXp)}
            {budget.allyXp > 0 ? ` − ally ${formatXp(budget.allyXp)} = ${formatXp(Math.max(0, budget.rawXp - budget.allyXp))}` : ''}
          </p>
          <p>
            <strong>Adjusted</strong> {formatXp(budget.adjustedXp)} XP
            <span className="hint"> ×{budget.multiplier}</span>
          </p>
          {budget.allyCount > 0 ? (
            <p className="hint">Allies are factored in: {budget.allyCount} allied creature{budget.allyCount === 1 ? '' : 's'} offset {formatXp(budget.allyXp)} XP.</p>
          ) : null}
          <p className={`difficulty ${budget.difficulty?.toLowerCase() ?? 'none'}`}>{budget.difficulty ?? 'Add a party to rate this'}</p>
          {budget.thresholds ? (
            <p className="hint" data-testid="difficulty-note">
              {budget.characterLevels
                ? `Thresholds summed from ${budget.characterLevels.map((pc) => `${pc.name} level ${pc.level}`).join(' and ')}: `
                : `Thresholds for ${budget.partySize} level ${budget.partyLevel} character${budget.partySize === 1 ? '' : 's'}: `}
              easy {formatXp(budget.thresholds.easy)}, medium {formatXp(budget.thresholds.medium)}, hard {formatXp(budget.thresholds.hard)}, deadly{' '}
              {formatXp(budget.thresholds.deadly)}.
              {budget.partySize > 0 && budget.partySize < 3 ? ' A party smaller than 3 uses the next higher multiplier.' : ''}
              {budget.partySize >= 6 ? ' A party of 6 or more uses the next lower multiplier.' : ''}
            </p>
          ) : (
            <p className="hint">Add characters, or set a party size, to compare this fight with the usual easy / medium / hard / deadly bands.</p>
          )}
          <p className="hint">Beginning combat copies these creatures. Later edits here do not change a fight that is already underway.</p>
        </aside>
      </div>
    </div>
  );
}
