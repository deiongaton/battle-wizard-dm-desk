import { abilityMod, formatMod } from '../../../shared/rules';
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
        <Num label="Dexterity" value={pc.dexScore} onChange={(dexScore) => set({ dexScore })} hint={formatMod(abilityMod(pc.dexScore))} />
      </div>
      <label className="field">
        <span>Conditions and effects</span>
        <textarea rows={4} value={pc.conditions} onChange={(event) => set({ conditions: event.target.value })} placeholder="Prone, concentrating, poisoned…" />
      </label>
      <button type="button" className="btn danger" onClick={onRemove}>
        Remove from combat
      </button>
    </article>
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
