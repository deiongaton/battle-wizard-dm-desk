import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal } from './Modal';

export function WorkspaceHeader({
  kicker,
  title,
  onBack,
  backLabel = 'Back',
  children,
}: {
  kicker: string;
  title: string;
  onBack: () => void;
  backLabel?: string;
  children?: ReactNode;
}) {
  return (
    <div className="workspace-head">
      <button type="button" className="btn leather" onClick={onBack}>
        {backLabel}
      </button>
      <div className="workspace-title">
        <p className="kicker">{kicker}</p>
        <h2>{title}</h2>
      </div>
      <div className="workspace-actions">{children}</div>
    </div>
  );
}

export function DiscardDialog({
  name,
  onKeep,
  onDiscard,
}: {
  name: string;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <Modal title="Discard changes?" onClose={onKeep}>
      <p data-testid="discard-dialog">Are you sure? Progress on '{name}' will be lost.</p>
      <div className="modal-actions">
        <button type="button" className="btn leather" onClick={onKeep}>
          Keep editing
        </button>
        <button type="button" className="btn danger" onClick={onDiscard}>
          Discard
        </button>
      </div>
    </Modal>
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
  fallback,
  hint,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  fallback?: number;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <DraftNumber value={value} min={min} max={max} fallback={fallback ?? min ?? 0} onChange={onChange} />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function DraftNumber({
  value,
  onChange,
  fallback,
  min,
  max,
  step,
  label,
}: {
  value: number | null;
  onChange: (value: number) => void;
  fallback: number;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
}) {
  const [draft, setDraft] = useState(value == null ? '' : String(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setDraft(value == null ? '' : String(value));
  }, [value]);
  return (
    <input
      type="number"
      aria-label={label}
      step={step}
      value={draft}
      onFocus={() => {
        focused.current = true;
      }}
      onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        if (raw.trim() === '') return;
        const next = Number(raw);
        if (Number.isFinite(next)) onChange(Math.trunc(next));
      }}
      onBlur={() => {
        focused.current = false;
        if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
          setDraft(String(fallback));
          onChange(fallback);
          return;
        }
        let next = Math.trunc(Number(draft));
        if (min != null) next = Math.max(min, next);
        if (max != null) next = Math.min(max, next);
        setDraft(String(next));
        onChange(next);
      }}
    />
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
