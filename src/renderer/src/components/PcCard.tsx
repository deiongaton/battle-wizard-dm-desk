import { useState } from 'react';
import type { PcState } from '../../../shared/types';

export function PcCard({
  pc,
  onChange,
  onRemove,
}: {
  pc: PcState;
  onChange: (pc: PcState) => void;
  onRemove: () => void;
}) {
  const set = (partial: Partial<PcState>) => onChange({ ...pc, ...partial });
  return (
    <article className="pc-card" data-testid="pc-card">
      <p className="kicker">Player character</p>
      <input className="pc-name" aria-label="Character name" value={pc.name} onChange={(event) => set({ name: event.target.value })} />
      <div className="pc-grid">
        <Num label="Current HP" value={pc.currentHp} onChange={(currentHp) => set({ currentHp })} />
        <Num label="Max HP" value={pc.maxHp} onChange={(maxHp) => set({ maxHp })} />
        <Num label="Temporary HP" value={pc.tempHp} onChange={(tempHp) => set({ tempHp })} />
        <Num label="Original AC" value={pc.ac} onChange={(ac) => set({ ac })} />
        <Num label="Modified AC" value={pc.modifiedAc} onChange={(modifiedAc) => set({ modifiedAc })} />
        <label className="field">
          <span>Initiative</span>
          <input
            type="number"
            value={pc.initiative ?? ''}
            onChange={(event) => {
              const raw = event.target.value.trim();
              set({
                initiative: raw === '' || !Number.isFinite(event.target.valueAsNumber) ? null : Math.trunc(event.target.valueAsNumber),
              });
            }}
          />
        </label>
      </div>
      <EffectsList effects={pc.effects} onChange={(effects) => set({ effects })} />
      <button type="button" className="btn danger" onClick={onRemove}>
        Remove from combat
      </button>
    </article>
  );
}

function EffectsList({
  effects,
  onChange,
}: {
  effects: PcState['effects'];
  onChange: (effects: PcState['effects']) => void;
}) {
  const [draft, setDraft] = useState('');
  return (
    <div data-testid="pc-effects">
      <h3 className="section-title">Effects</h3>
      {effects.length === 0 ? <p className="effects-empty">No conditions or effects yet.</p> : null}
      <ul className="effects">
        {effects.map((effect) => (
          <li key={effect.id}>
            <span>{effect.text}</span>
            <button
              type="button"
              className="ink-btn tiny"
              aria-label={`Remove ${effect.text}`}
              onClick={() => onChange(effects.filter((entry) => entry.id !== effect.id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form
        className="effect-add"
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) return;
          onChange([...effects, { id: crypto.randomUUID(), text }]);
          setDraft('');
        }}
      >
        <input aria-label="New effect" placeholder="Add a condition or effect" value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button type="submit" className="ink-btn tiny">
          Add
        </button>
      </form>
    </div>
  );
}

function Num({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>
        {label}
        {hint ? ` (${hint})` : ''}
      </span>
      <input
        type="number"
        value={value}
        onChange={(event) => {
          if (Number.isFinite(event.target.valueAsNumber)) onChange(Math.trunc(event.target.valueAsNumber));
        }}
      />
    </label>
  );
}
