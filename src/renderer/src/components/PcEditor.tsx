import { useState } from 'react';
import { createPc, savePc } from '../../../shared/model';
import { abilityMod, formatMod } from '../../../shared/rules';
import type { PlayerCharacter } from '../../../shared/types';
import { useLibrary } from '../store';
import { AreaField, DiscardDialog, Field, Missing, NumberField, WorkspaceHeader } from './ui';

export function PcEditor({ id }: { id?: string }) {
  const { library, update, goLibrary, openPc } = useLibrary();
  const existing = id ? library.pcs.find((entry) => entry.id === id) : undefined;
  const [pc, setPc] = useState<PlayerCharacter>(() => structuredClone(existing ?? createPc({ name: '' })));
  const [baseline] = useState(() => JSON.stringify(pc));
  const [confirming, setConfirming] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  if (id && !existing) return <Missing label="character" onBack={() => goLibrary('pcs')} />;

  const patch = (partial: Partial<PlayerCharacter>) => setPc((current) => ({ ...current, ...partial }));
  const dirty = JSON.stringify(pc) !== baseline;
  const displayName = pc.name.trim() || 'Untitled character';
  const requestCancel = () => {
    if (!id || dirty) setDiscarding(true);
    else goLibrary('pcs');
  };
  const save = () => {
    const next = { ...pc, name: displayName, level: Math.min(20, Math.max(1, pc.level || 1)) };
    update((lib) => savePc(lib, next));
    openPc(next.id, 'view');
  };
  const encounters = id ? library.encounters.filter((encounter) => encounter.pcIds.includes(pc.id)) : [];

  return (
    <div className="pc-editor" data-testid="pc-editor">
      {discarding ? <DiscardDialog name={displayName} onKeep={() => setDiscarding(false)} onDiscard={() => goLibrary('pcs')} /> : null}
      <WorkspaceHeader kicker="Character" title={displayName} onBack={requestCancel} backLabel="Cancel">
        <button type="button" className="btn brass" onClick={save}>
          Save
        </button>
        <button type="button" className="btn leather" onClick={requestCancel}>
          Cancel
        </button>
        {id ? (
          <button type="button" className="btn danger" onClick={() => setConfirming(true)}>
            Delete
          </button>
        ) : null}
      </WorkspaceHeader>
      <section className="form-card pc-form">
        <Field label="Name" value={pc.name} onChange={(name) => patch({ name })} />
        <div className="form-grid">
          <NumberField label="Level" min={1} max={20} value={pc.level} onChange={(level) => patch({ level: Math.min(20, Math.max(1, level)) })} />
          <NumberField label="Maximum hit points" value={pc.maxHp} min={1} onChange={(maxHp) => patch({ maxHp, currentHp: Math.min(pc.currentHp, maxHp) })} />
          <NumberField label="Current hit points" value={pc.currentHp} onChange={(currentHp) => patch({ currentHp })} />
          <NumberField label="Armor class" value={pc.ac} onChange={(ac) => patch({ ac })} />
          <NumberField
            label="Dexterity score"
            value={pc.dexScore}
            onChange={(dexScore) => patch({ dexScore })}
            hint={`Modifier ${formatMod(abilityMod(pc.dexScore))}. Used when rolling initiative and breaking ties.`}
          />
        </div>
        <AreaField label="Notes" value={pc.notes} onChange={(notes) => patch({ notes })} placeholder="Class, role, anything you want to remember." />
        <p className="hint">
          Current hit points, temporary hit points, modified armor, initiative, and conditions are tracked on each combat, not on this saved character.
          {encounters.length ? ` On the roster for ${encounters.map((encounter) => encounter.name).join(', ')}.` : ''}
        </p>
      </section>
      {confirming ? (
        <div className="modal-back" role="presentation" onMouseDown={() => setConfirming(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Delete character" onMouseDown={(event) => event.stopPropagation()}>
            <h2>Delete {pc.name}?</h2>
            <p>They leave every encounter roster. Combats already running keep the copy they started with.</p>
            <div className="modal-actions">
              <button type="button" className="btn leather" onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  update((lib) => ({
                    ...lib,
                    pcs: lib.pcs.filter((entry) => entry.id !== pc.id),
                    encounters: lib.encounters.map((encounter) => ({
                      ...encounter,
                      pcIds: encounter.pcIds.filter((pcId) => pcId !== pc.id),
                    })),
                  }));
                  goLibrary('pcs');
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
