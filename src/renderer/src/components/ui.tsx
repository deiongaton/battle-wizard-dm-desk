import type { ReactNode } from 'react';

export function WorkspaceHeader({
  kicker,
  title,
  onBack,
  children,
}: {
  kicker: string;
  title: string;
  onBack: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="workspace-head">
      <button type="button" className="btn leather" onClick={onBack}>
        Library
      </button>
      <div className="workspace-title">
        <p className="kicker">{kicker}</p>
        <h2>{title}</h2>
      </div>
      <div className="workspace-actions">{children}</div>
    </div>
  );
}

export function Missing({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <div className="missing">
      <h2>That {label} is no longer in the library.</h2>
      <button type="button" className="btn brass" onClick={onBack}>
        Back to the library
      </button>
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  hint,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        onChange={(event) => {
          const next = event.target.valueAsNumber;
          if (Number.isFinite(next)) onChange(Math.trunc(next));
        }}
      />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function AreaField({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea rows={3} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}
