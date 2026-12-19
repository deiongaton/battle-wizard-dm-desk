import { useState } from 'react';
import {
  addCreaturesToCombat,
  addPcToCombat,
  advanceTurn,
  combatInProgress,
  createEmptyCombat,
  createPc,
  creatureCatalog,
  removeCombatant,
  resolveStat,
  saveCombat,
  savePc,
  sortCombatOrder,
} from '../../../shared/model';
import { isOfficialId } from '../../../shared/official';
import { abilityMod, formatAdjusted, formatCombatTime, rollInitiative } from '../../../shared/rules';
import type { Combat } from '../../../shared/types';
import { useLibrary } from '../store';
import { CheatSheet } from './CheatSheet';
import { PcCard } from './PcCard';
import { StatBlockView } from './StatBlockView';
import { DiscardDialog, Field, Missing, NumberField, WorkspaceHeader } from './ui';

export function Tracker({ id }: { id?: string }) {
  const { library, update, goLibrary, openCombat } = useLibrary();
  const existing = id ? library.combats.find((entry) => entry.id === id) : undefined;
  const [draft, setDraft] = useState<Combat | null>(() => (id ? null : createEmptyCombat('')));
  const [baseline] = useState(() => JSON.stringify(draft));
  const [discarding, setDiscarding] = useState(false);
  const combat = id ? existing : draft;
  const [creatureQuery, setCreatureQuery] = useState('');
  const [pickedStat, setPickedStat] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [makingPc, setMakingPc] = useState(false);
  const [draftPc, setDraftPc] = useState({ name: '', maxHp: 20, ac: 14, dexScore: 12 });
  if (!combat) return <Missing label="combat" onBack={() => goLibrary('combats')} />;

  const commit = (next: Combat) => {
    if (!id) {
      setDraft(next);
      return;
    }
    update((lib) => {
      let saved = saveCombat(lib, next);
      for (const state of next.pcs) {
        if (!state.pcId) continue;
        const pc = saved.pcs.find((entry) => entry.id === state.pcId);
        if (!pc || pc.currentHp === state.currentHp) continue;
        saved = {
          ...saved,
          pcs: saved.pcs.map((entry) => (entry.id === pc.id ? { ...entry, currentHp: state.currentHp } : entry)),
        };
      }
      return saved;
    });
  };
  const displayName = combat.name.trim() || 'Untitled combat';
  const requestCancel = () => {
    if (!id || JSON.stringify(combat) !== baseline) setDiscarding(true);
    else goLibrary('combats');
  };
  const saveDraft = () => {
    const next = { ...combat, name: displayName };
    update((lib) => saveCombat(lib, next));
    openCombat(next.id, 'edit');
  };
  const begun = combatInProgress(combat);
  const viewingId = combat.viewId && combat.order.includes(combat.viewId) ? combat.viewId : combat.activeId;
  const activeName = combatantName(combat, combat.activeId);
  const viewingOther = Boolean(combat.viewId && combat.activeId && combat.viewId !== combat.activeId);
  const creature = combat.creatures.find((entry) => entry.instanceId === viewingId);
  const pc = combat.pcs.find((entry) => entry.instanceId === viewingId);
  const catalog = creatureCatalog(library.statBlocks);
  const stat = creature ? combat.snapshots[creature.statBlockId] ?? resolveStat(library.statBlocks, creature.statBlockId) : undefined;
  const matches = catalog.filter((entry) => entry.name.toLowerCase().includes(creatureQuery.trim().toLowerCase()));
  const selected = catalog.find((entry) => entry.id === pickedStat) ?? matches[0];
  const availablePcs = library.pcs.filter((entry) => !combat.pcs.some((state) => state.pcId === entry.id));

  return (
    <div className="tracker" data-testid="tracker">
      {discarding ? <DiscardDialog name={displayName} onKeep={() => setDiscarding(false)} onDiscard={() => goLibrary('combats')} /> : null}
      <WorkspaceHeader kicker="Combat" title={displayName} onBack={id ? () => goLibrary('combats') : requestCancel} backLabel={id ? 'Library' : 'Cancel'}>
        {id ? null : (
          <>
            <button type="button" className="btn brass" onClick={saveDraft}>
              Save
            </button>
            <button type="button" className="btn leather" onClick={requestCancel}>
              Cancel
            </button>
          </>
        )}
        <button type="button" className="btn leather" onClick={() => commit(sortCombatOrder(combat))}>
          Sort turn order
        </button>
        <button
          type="button"
          className="btn leather"
          onClick={() =>
            commit({
              ...combat,
              creatures: combat.creatures.map((entry) => ({
                ...entry,
                initiative: rollInitiative(entry.currentAbilities.dex),
              })),
            })
          }
        >
          Roll monsters
        </button>
      </WorkspaceHeader>
      <div className="tracker-layout">
        <aside className="tracker-rail">
          <div className="clock">
            <label>
              <span>Round</span>
              {begun ? (
                <input
                  aria-label="Round"
                  type="number"
                  min={1}
                  value={combat.round}
                  onChange={(event) => {
                    if (Number.isFinite(event.target.valueAsNumber)) {
                      commit({ ...combat, round: Math.max(1, Math.trunc(event.target.valueAsNumber)) });
                    }
                  }}
                />
              ) : (
                <strong aria-label="Round">—</strong>
              )}
            </label>
            <div>
              <span>Elapsed</span>
              <strong data-testid="combat-time">{begun ? formatCombatTime(combat.round) : '0 sec'}</strong>
            </div>
          </div>
          <div className="turn-buttons">
            <button type="button" className="btn leather" onClick={() => commit(advanceTurn(combat, -1))} disabled={!begun || combat.order.length === 0}>
              Previous
            </button>
            <button type="button" className="btn brass" data-testid="turn-advance" onClick={() => commit(advanceTurn(combat, 1))} disabled={combat.order.length === 0}>
              {begun ? 'Next' : 'Begin'}
            </button>
          </div>
          <p className="hint">Sort uses initiative, then Dexterity score. Ties still fall back to name.</p>
          <ol className="init-list">
            {combat.order.map((instanceId) => {
              const rowCreature = combat.creatures.find((entry) => entry.instanceId === instanceId);
              const rowPc = combat.pcs.find((entry) => entry.instanceId === instanceId);
              if (!rowCreature && !rowPc) return null;
              const name = rowCreature?.displayName ?? rowPc?.name ?? 'Combatant';
              const initiative = rowCreature?.initiative ?? rowPc?.initiative ?? null;
              const dex = rowCreature?.currentAbilities.dex ?? rowPc?.dexScore ?? 10;
              const baseDex = rowCreature ? (combat.snapshots[rowCreature.statBlockId]?.abilities.dex ?? dex) : dex;
              const isTurn = combat.activeId === instanceId;
              const isView = viewingId === instanceId;
              return (
                <li key={instanceId} className={`${isTurn ? 'is-turn' : ''} ${isView ? 'is-view' : ''}`.trim()}>
                  <button type="button" className="who" onClick={() => commit({ ...combat, viewId: isTurn ? null : instanceId })}>
                    <span>
                      {name}
                      {rowCreature?.ally ? <em className="ally-tag"> Ally</em> : null}
                    </span>
                    {isTurn ? <em>Turn</em> : null}
                  </button>
                  <label>
                    Init
                    <input
                      aria-label={`${name} initiative`}
                      type="number"
                      value={initiative ?? ''}
                      onChange={(event) => {
                        const raw = event.target.value.trim();
                        const value = raw === '' || !Number.isFinite(event.target.valueAsNumber) ? null : Math.trunc(event.target.valueAsNumber);
                        if (rowCreature) {
                          commit({
                            ...combat,
                            creatures: combat.creatures.map((entry) =>
                              entry.instanceId === instanceId ? { ...entry, initiative: value } : entry,
                            ),
                          });
                        } else {
                          commit({
                            ...combat,
                            pcs: combat.pcs.map((entry) => (entry.instanceId === instanceId ? { ...entry, initiative: value } : entry)),
                          });
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn leather small"
                    onClick={() => {
                      const value = rollInitiative(dex);
                      if (rowCreature) {
                        commit({
                          ...combat,
                          creatures: combat.creatures.map((entry) =>
                            entry.instanceId === instanceId ? { ...entry, initiative: value } : entry,
                          ),
                        });
                      } else if (rowPc) {
                        commit({
                          ...combat,
                          pcs: combat.pcs.map((entry) => (entry.instanceId === instanceId ? { ...entry, initiative: value } : entry)),
                        });
                      }
                    }}
                  >
                    d20
                  </button>
                  <span className="dex">Dex {formatAdjusted(abilityMod(baseDex), abilityMod(dex))}</span>
                </li>
              );
            })}
          </ol>
          {combat.order.length === 0 ? <p className="empty">Add a creature or character to start.</p> : null}

          <section className="rail-add">
            <h3>Add a creature</h3>
            <input
              aria-label="Search creatures to add"
              placeholder="Search stat blocks"
              value={creatureQuery}
              onChange={(event) => setCreatureQuery(event.target.value)}
            />
            <select aria-label="Stat block to add" value={selected?.id ?? ''} onChange={(event) => setPickedStat(event.target.value)}>
              {matches.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                  {isOfficialId(entry.id) && !library.statBlocks.some((stat) => stat.id === entry.id) ? ' · SRD' : ''}
                </option>
              ))}
            </select>
            <div className="add-row">
              <input
                aria-label="Number to add"
                type="number"
                min={1}
                max={40}
                value={quantity}
                onChange={(event) => {
                  if (Number.isFinite(event.target.valueAsNumber)) setQuantity(Math.min(40, Math.max(1, Math.trunc(event.target.valueAsNumber))));
                }}
              />
              <button
                type="button"
                className="btn brass small"
                disabled={!selected}
                onClick={() => {
                  if (!selected) return;
                  commit(addCreaturesToCombat(combat, selected, quantity));
                }}
              >
                Add
              </button>
            </div>
          </section>
          <section className="rail-add">
            <h3>Add a character</h3>
            {availablePcs.map((entry) => (
              <button key={entry.id} type="button" className="btn leather small wide" onClick={() => commit(addPcToCombat(combat, entry))}>
                {entry.name}
              </button>
            ))}
            <button type="button" className="btn leather small" onClick={() => setMakingPc((value) => !value)}>
              {makingPc ? 'Close' : 'New character'}
            </button>
            {makingPc ? (
              <div className="stack">
                <Field label="Name" value={draftPc.name} onChange={(name) => setDraftPc({ ...draftPc, name })} />
                <NumberField label="Max HP" value={draftPc.maxHp} onChange={(maxHp) => setDraftPc({ ...draftPc, maxHp })} />
                <NumberField label="AC" value={draftPc.ac} onChange={(ac) => setDraftPc({ ...draftPc, ac })} />
                <NumberField label="Dexterity" value={draftPc.dexScore} onChange={(dexScore) => setDraftPc({ ...draftPc, dexScore })} />
                <button
                  type="button"
                  className="btn brass small"
                  onClick={() => {
                    const pc = createPc({ ...draftPc, name: draftPc.name.trim() || 'New Character' });
                    update((lib) => saveCombat(savePc(lib, pc), addPcToCombat(combat, pc)));
                    setMakingPc(false);
                    setDraftPc({ name: '', maxHp: 20, ac: 14, dexScore: 12 });
                  }}
                >
                  Save and add
                </button>
              </div>
            ) : null}
          </section>
        </aside>
        <section className="tracker-stage">
          <div className={viewingOther ? 'banner other' : 'banner'}>
            {!begun ? (
              <p>Set initiative if you need it, then press Begin.</p>
            ) : combat.activeId ? (
              viewingOther ? (
                <>
                  <p>
                    Viewing <strong>{combatantName(combat, viewingId)}</strong>. It is <strong>{activeName}</strong>'s turn.
                  </p>
                  <button type="button" className="btn brass small" onClick={() => commit({ ...combat, viewId: null })}>
                    Back to current turn
                  </button>
                </>
              ) : (
                <p>
                  <strong>{activeName}</strong>'s turn
                </p>
              )
            ) : (
              <p>Fill initiative, sort the list, then press Next to begin the round.</p>
            )}
          </div>
          {creature && stat ? (
            <StatBlockView
              stat={stat}
              instanceName={creature.displayName}
              state={creature}
              onChange={(next) =>
                commit({
                  ...combat,
                  creatures: combat.creatures.map((entry) => (entry.instanceId === creature.instanceId ? next : entry)),
                })
              }
            />
          ) : null}
          {pc ? (
            <PcCard
              pc={pc}
              onChange={(next) =>
                commit({
                  ...combat,
                  pcs: combat.pcs.map((entry) => (entry.instanceId === pc.instanceId ? next : entry)),
                })
              }
              onRemove={() => commit(removeCombatant(combat, pc.instanceId))}
            />
          ) : null}
          {creature && !stat ? <p className="empty">This creature's stat block is missing from the combat copy.</p> : null}
          {!creature && !pc ? <p className="empty">Choose a combatant, or add one from the library.</p> : null}
          {creature ? (
            <button type="button" className="btn danger" onClick={() => commit(removeCombatant(combat, creature.instanceId))}>
              Remove {creature.displayName} from combat
            </button>
          ) : null}
        </section>
        <CheatSheet screen={library.dmScreen} />
      </div>
    </div>
  );
}

function combatantName(combat: Combat, id: string | null): string {
  if (!id) return 'nobody';
  return (
    combat.creatures.find((entry) => entry.instanceId === id)?.displayName ??
    combat.pcs.find((entry) => entry.instanceId === id)?.name ??
    'Combatant'
  );
}
