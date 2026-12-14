/*
 * Sliders
 *  - StyleScale: the four fixed 5-point style scales ("Structured" ↔ "Exploratory"…).
 *  - RangeSlider: dual-knob per-session budget range.
 *  - FeelSlider: single accent slider used in the fit check-in.
 */

export function StyleScale({ left, right, value, onChange, className = '' }) {
  const interactive = !!onChange;
  const pct = ((value - 1) / 4) * 100;
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex justify-between gap-3 t-label text-primary">
        <span>{left}</span>
        <span className="text-right">{right}</span>
      </div>
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-track" />
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="absolute top-1/2 h-1.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-[1px] bg-strong"
            style={{ left: `${i * 25}%` }}
          />
        ))}
        {interactive &&
          [1, 2, 3, 4, 5].map((pos) => (
            <button
              key={pos}
              type="button"
              aria-label={`${left} to ${right}: position ${pos} of 5`}
              aria-pressed={value === pos}
              onClick={() => onChange(pos)}
              className="absolute top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${(pos - 1) * 25}%` }}
            />
          ))}
        <span
          className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface bg-brand shadow-e1 transition-[left]"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Two-knob range; values snap to `step`. Knob = 24px surface with a 3px brand ring. */
export function RangeSlider({ min, max, step = 100, value, onChange, ticks, label = 'Budget per session' }) {
  const [lo, hi] = value;
  const pct = (v) => ((v - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-2">
      <div className="range-dual relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-track" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand"
          style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
        />
        <input
          type="range"
          aria-label={`${label} minimum`}
          min={min}
          max={max}
          step={step}
          value={lo}
          onChange={(e) => onChange([Math.min(Number(e.target.value), hi - step), hi])}
        />
        <input
          type="range"
          aria-label={`${label} maximum`}
          min={min}
          max={max}
          step={step}
          value={hi}
          onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo + step)])}
        />
      </div>
      {ticks && (
        <div className="flex justify-between t-caption text-tertiary">
          {ticks.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export function FeelSlider({ left, right, value, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between t-label text-primary">
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <div className="range-single relative h-7">
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-track" />
        <div className="absolute left-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-accent" style={{ width: `${value}%` }} />
        <input type="range" min={0} max={100} value={value} aria-label={`${left} to ${right}`} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
    </div>
  );
}
