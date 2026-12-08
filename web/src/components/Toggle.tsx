type Props<T extends string> = {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
  disabled?: T[];
};

export function Toggle<T extends string>({ label, value, options, onChange, disabled = [] }: Props<T>) {
  return (
    <div className="toggle" role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button
          key={option}
          aria-pressed={value === option}
          disabled={disabled.includes(option)}
          title={disabled.includes(option) ? `No ${text} trades in this league` : undefined}
          onClick={() => onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
