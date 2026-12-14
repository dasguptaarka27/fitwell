import Icon from './Icon';

/** Toggle — 44×24, Off = border/strong track, On = bg/brand. */
export function Toggle({ checked, onChange, label, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors
        before:absolute before:-inset-2.5 before:content-[''] ${checked ? 'bg-brand' : 'bg-strong'} ${className}`}
    >
      <span className={`h-5 w-5 rounded-full bg-surface shadow-e1 transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

/** Radio — 22px, On = 6px brand ring. */
export function Radio({ checked, className = '' }) {
  return (
    <span
      aria-hidden
      className={`h-[22px] w-[22px] shrink-0 rounded-full bg-surface ${
        checked ? 'border-[6px] border-brand' : 'border-[1.5px] border-strong'
      } ${className}`}
    />
  );
}

/** Checkbox — 22px, On = bg/brand with check. Interactive when onChange is given. */
export function Checkbox({ checked, onChange, label, className = '' }) {
  const box = (
    <span
      className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-xs ${
        checked ? 'bg-brand text-icon-on-brand' : 'border-[1.5px] border-strong bg-surface'
      } ${className}`}
    >
      {checked && <Icon name="check" size={16} />}
    </span>
  );
  if (!onChange) return box;
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="relative before:absolute before:-inset-2.5 before:content-['']">
      {box}
    </button>
  );
}

/** Pressable row holding a checkbox + label (44px target). */
export function CheckRow({ checked, onChange, children, className = '' }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)} className={`flex min-h-[22px] w-full items-center gap-2.5 text-left ${className}`}>
      <Checkbox checked={checked} />
      <span className="flex-1 t-label text-primary">{children}</span>
    </button>
  );
}

/**
 * Segmented — pill track on bg/subtle; active segment is a raised white pill
 * (or bg/brand when `tone="brand"`). Each option can carry an icon.
 */
export function Segmented({ options, value, onChange, tone = 'surface', size = 'M', className = '' }) {
  const h = size === 'L' ? 'h-12' : 'h-11';
  return (
    <div role="tablist" className={`flex ${h} gap-1 rounded-full bg-subtle p-1 ${className}`}>
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o;
        const active = opt.value === value;
        const activeCls = tone === 'brand' ? 'bg-brand text-on-brand' : 'bg-surface text-primary shadow-e1';
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 t-label transition-colors ${
              active ? activeCls : 'text-secondary hover:text-primary'
            }`}
          >
            {opt.icon && <Icon name={opt.icon} size={16} />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/** Stepper — pill with – / + buttons (sessions count, intake limits). */
export function Stepper({ value, onChange, min = 0, max = 99, format = (v) => v, emphasis = false, className = '' }) {
  return (
    <div className={`flex items-center gap-1 rounded-full border border-default p-1 ${className}`}>
      <button
        type="button"
        aria-label="Decrease"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-subtle t-body-strong text-primary disabled:opacity-40"
        disabled={value <= min}
      >
        –
      </button>
      <span className="min-w-[28px] px-1 text-center t-title text-primary tabular-nums">{format(value)}</span>
      <button
        type="button"
        aria-label="Increase"
        onClick={() => onChange(Math.min(max, value + 1))}
        className={`flex h-9 w-9 items-center justify-center rounded-full t-body-strong disabled:opacity-40 ${emphasis ? 'bg-brand text-on-brand' : 'bg-subtle text-primary'}`}
        disabled={value >= max}
      >
        +
      </button>
    </div>
  );
}
