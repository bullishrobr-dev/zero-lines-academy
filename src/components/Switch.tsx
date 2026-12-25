/** 56x32 track inside a 56x44 hit area, because the track alone is too small to hit. */
export default function Switch({ on, label, onClick, disabled = false }: {
  on: boolean;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-touch w-14 shrink-0 items-center justify-center disabled:opacity-60"
    >
      <span
        className={`relative block h-8 w-14 rounded-full border transition-colors ${
          on ? 'border-teal bg-teal' : 'border-line-strong bg-surface-sunken'
        }`}
      >
        <span
          className={`absolute top-1 block h-6 w-6 rounded-full bg-surface shadow-raised transition-transform ${
            on ? 'translate-x-7' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}
