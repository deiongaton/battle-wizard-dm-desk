import { useState } from 'react';
import { abilityMod, formatMod } from '../../../shared/rules';
import { savePc } from '../../../shared/model';
import { useLibrary } from '../store';
import { AreaField, Field, Missing, NumberField, WorkspaceHeader } from './ui';

export function PcEditor({ id }: { id: string }) {
  const { library, update, goLibrary } = useLibrary();
  const pc = library.pcs.find((entry) => entry.id === id);
  const [confirming, setConfirming] = useState(false);
  if (!pc) return <Missing label="character" onBack={() => goLibrary('pcs')} />;

  const patch = (partial: Partial<typeof pc>) => update((lib) => savePc(lib, { ...pc, ...partial }));
  const encounters = library.encounters.filter((encounter) => encounter.pcIds.includes(pc.id));

  return (
    <div className="pc-editor">
      <WorkspaceHeader kicker="Character" title={pc.name || 'Unnamed character'} onBack={() => goLibrary('pcs')}>
        <button type="button" className="btn danger" onClick={() => setConfirming(true)}>
          Delete
        </button>
      </WorkspaceHeader>
      <section className="form-card pc-form">
        <Field label="Name" value={pc.name} onChange={(name) => patch({ name })} />
        <div className="form-grid">
          <NumberField label="Maximum hit points" value={pc.maxHp} min={1} onChange={(maxHp) => patch({ maxHp })} />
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
