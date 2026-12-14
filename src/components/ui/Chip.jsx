import Icon from './Icon';

/**
 * Chip — pill-shaped selectable. States: Default (outlined), Hover (tinted),
 * Selected (filled with checkmark). 36px tall inside a 44px touch target.
 */
export function Chip({ selected = false, onClick, children, className = '', showCheck = true }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 t-label transition-colors
        before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']
        ${
          selected
            ? 'bg-brand text-on-brand'
            : 'border border-default bg-surface text-primary hover:border-strong hover:bg-brand-muted'
        } ${className}`}
    >
      {selected && showCheck && <Icon name="check" size={16} />}
      {children}
    </button>
  );
}

/** Multi- or single-select group of chips bound to an array (or a single value). */
export function ChipGroup({ options, value, onChange, multiple = true, className = '' }) {
  const isSel = (o) => (multiple ? value.includes(o) : value === o);
  const toggle = (o) => {
    if (!multiple) return onChange(o);
    onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  };
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((o) => (
        <Chip key={o} selected={isSel(o)} onClick={() => toggle(o)}>
          {o}
        </Chip>
      ))}
    </div>
  );
}

/** Removable filter chip used for active filters (bg/brand-subtle with ×). */
export function FilterPill({ children, onRemove }) {
  return (
    <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-brand-subtle py-1.5 pl-3 pr-2.5 t-label-s text-brand">
      {children}
      <button type="button" onClick={onRemove} aria-label={`Remove ${children}`} className="-m-2 p-2">
        <Icon name="x" size={12} />
      </button>
    </span>
  );
}
