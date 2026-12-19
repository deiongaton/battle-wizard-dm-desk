import { catalogOnly, copyOfficialStat, createCombatFromEncounter, creatureCatalog, encounterCreatureLabels, resolveStat, saveCombat, saveEncounter, saveStat, uniqueName } from '../../../shared/model';
import { abilityMod, encounterBudget, formatMod, formatXp } from '../../../shared/rules';
import { useLibrary } from '../store';
import { useIo } from './Shell';
import { StatBlockView } from './StatBlockView';
import { Missing, WorkspaceHeader } from './ui';

export function StatView({ id }: { id: string }) {
  const { library, update, goBack, openStat } = useLibrary();
  const io = useIo();
  const stat = resolveStat(library.statBlocks, id);
  if (!stat) return <Missing label="stat block" onBack={goBack} />;
  const official = catalogOnly(library.statBlocks, stat.id);
  const duplicate = () => {
    const copy = copyOfficialStat(stat);
    update((lib) => saveStat(lib, copy));
    openStat(copy.id, 'edit');
  };
  return (
    <div data-testid="stat-view">
      <WorkspaceHeader kicker={official ? 'SRD stat block' : 'Stat block'} title={stat.name || 'Untitled creature'} onBack={goBack}>
        {official ? (
          <button type="button" className="btn brass" data-testid="duplicate-official" onClick={duplicate}>
            Duplicate
          </button>
        ) : (
          <button type="button" className="btn brass" onClick={() => openStat(stat.id, 'edit')}>
            Edit
          </button>
        )}
        <button type="button" className="btn leather" onClick={() => void io.exportCreature(stat)}>
          Export Creature
        </button>
      </WorkspaceHeader>
      {official ? <p className="hint">Official SRD creature. Duplicate it to make an editable custom copy. It is not part of your library export.</p> : null}
      <StatBlockView stat={stat} presentation />
    </div>
  );
}

export function EncounterView({ id }: { id: string }) {
  const { library, update, goBack, openEncounter, openCombat } = useLibrary();
  const encounter = library.encounters.find((entry) => entry.id === id);
  if (!encounter) return <Missing label="encounter" onBack={goBack} />;
  const stats = creatureCatalog(library.statBlocks);
  const budget = encounterBudget(encounter, stats, library.pcs);
  const labels = encounterCreatureLabels(encounter, stats);
  return (
    <div className="builder" data-testid="encounter-view">
      <WorkspaceHeader kicker="Encounter" title={encounter.name || 'Untitled encounter'} onBack={goBack}>
        <button type="button" className="btn brass" onClick={() => openEncounter(encounter.id, 'edit')}>
          Edit
        </button>
        <button
          type="button"
          className="btn brass"
          data-testid="begin-combat"
          disabled={encounter.creatures.length === 0 && encounter.pcIds.length === 0}
          onClick={() => {
            const next = { ...encounter, name: encounter.name.trim() || 'Untitled encounter' };
            const combat = createCombatFromEncounter(
              library,
              next,
              uniqueName(library.combats.map((entry) => entry.name), next.name),
            );
            update((lib) => saveCombat(saveEncounter(lib, next), combat));
            openCombat(combat.id, 'edit');
          }}
        >
          Begin Combat
        </button>
      </WorkspaceHeader>
      <aside className="budget">
        <h3>Difficulty</h3>
        {labels.map((plan) => (
          <p key={plan.rowId}>{plan.labels.join(', ')}</p>
        ))}
        <p>
          Characters:{' '}
          {encounter.pcIds.map((pcId) => library.pcs.find((pc) => pc.id === pcId)?.name).filter(Boolean).join(', ') || 'none'}
        </p>
        <p>
          <strong>Total</strong> {formatXp(budget.rawXp)} XP · <strong>Adjusted</strong> {formatXp(budget.adjustedXp)} XP
        </p>
        {budget.allyCount > 0 ? (
          <p className="hint">Allies are factored in: {budget.allyCount} allied creature{budget.allyCount === 1 ? '' : 's'} offset {formatXp(budget.allyXp)} XP.</p>
        ) : null}
        <p className={`difficulty ${budget.difficulty?.toLowerCase() ?? 'none'}`}>{budget.difficulty ?? 'No party yet'}</p>
        {budget.characterLevels ? (
          <p className="hint" data-testid="difficulty-note">
            Levels: {budget.characterLevels.map((pc) => `${pc.name} ${pc.level}`).join(', ')}. Thresholds easy {formatXp(budget.thresholds?.easy ?? 0)}, medium{' '}
            {formatXp(budget.thresholds?.medium ?? 0)}, hard {formatXp(budget.thresholds?.hard ?? 0)}, deadly {formatXp(budget.thresholds?.deadly ?? 0)}.
          </p>
        ) : null}
      </aside>
    </div>
  );
}

export function PcView({ id }: { id: string }) {
  const { library, update, goBack, openPc } = useLibrary();
  const pc = library.pcs.find((entry) => entry.id === id);
  if (!pc) return <Missing label="character" onBack={goBack} />;
  return (
    <div className="pc-editor" data-testid="pc-view">
      <WorkspaceHeader kicker="Character" title={pc.name || 'Untitled character'} onBack={goBack}>
        <button type="button" className="btn brass" onClick={() => openPc(pc.id, 'edit')}>
          Edit
        </button>
      </WorkspaceHeader>
      <article className="pc-card">
        <p className="kicker">Level {pc.level}</p>
        <h2 className="pc-name">{pc.name}</h2>
        <label className="field">
          <span>Current HP</span>
          <input
            aria-label="Current HP"
            type="number"
            value={pc.currentHp}
            onChange={(event) => {
              if (!Number.isFinite(event.target.valueAsNumber)) return;
              const currentHp = Math.trunc(event.target.valueAsNumber);
              update((lib) => ({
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
        <p>
          Level {pc.level} · {pc.currentHp}/{pc.maxHp} hit points · AC {pc.ac} · Dexterity {pc.dexScore} ({formatMod(abilityMod(pc.dexScore))})
        </p>
        {pc.notes ? <p>{pc.notes}</p> : <p className="hint">No notes.</p>}
      </article>
    </div>
  );
}

export function CombatView({ id }: { id: string }) {
  const { library, goBack, openCombat } = useLibrary();
  const combat = library.combats.find((entry) => entry.id === id);
  if (!combat) return <Missing label="combat" onBack={goBack} />;
  return (
    <div data-testid="combat-view">
      <WorkspaceHeader kicker="Combat" title={combat.name || 'Untitled combat'} onBack={goBack}>
        <button type="button" className="btn brass" onClick={() => openCombat(combat.id, 'edit')}>
          Resume
        </button>
      </WorkspaceHeader>
      <aside className="budget">
        <p>Round {combat.round}</p>
        {combat.creatures.map((creature) => (
          <p key={creature.instanceId}>
            {creature.displayName} · {creature.currentHp} HP
            {creature.effects.length ? ` · ${creature.effects.map((effect) => effect.text).join(', ')}` : ''}
          </p>
        ))}
        {combat.pcs.map((pc) => (
          <p key={pc.instanceId}>
            {pc.name} · {pc.currentHp}/{pc.maxHp} HP
            {pc.effects.length ? ` · ${pc.effects.map((effect) => effect.text).join(', ')}` : ''}
          </p>
        ))}
      </aside>
    </div>
  );
}
