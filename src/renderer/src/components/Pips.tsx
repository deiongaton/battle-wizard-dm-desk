export function Pips({
  total,
  spent,
  onChange,
  label,
}: {
  total: number;
  spent: number;
  onChange: (spent: number) => void;
  label: string;
}) {
  if (total <= 0) return null;
  const used = Math.max(0, Math.min(total, spent));
  return (
    <span className="pips" role="group" aria-label={label}>
      {Array.from({ length: total }, (_, index) => {
        const on = index < used;
        return (
          <button
            key={index}
            type="button"
            className={on ? 'pip on' : 'pip'}
            aria-pressed={on}
            aria-label={`${label}, box ${index + 1} of ${total}`}
            onClick={() => onChange(on ? index : index + 1)}
          />
        );
      })}
    </span>
  );
}
