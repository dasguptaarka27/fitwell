import { useState } from 'react';
import Icon from './Icon';
import { CountBadge } from './Badge';
import { ChipGroup } from './Chip';

/** FilterGroup — collapsible titled group of chips with a selected-count badge. */
export default function FilterGroup({ title, options, value, onChange, divider = true, defaultOpen = true, collapsible = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`flex flex-col gap-3 py-4 ${divider ? 'border-t border-subtle first:border-t-0' : ''}`}>
      <button
        type="button"
        onClick={() => collapsible && setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-[22px] items-center gap-2 text-left"
      >
        <span className="flex-1 t-body-strong text-primary">{title}</span>
        {value.length > 0 && <CountBadge>{value.length}</CountBadge>}
        {collapsible && <Icon name={open ? 'chevron-down' : 'chevron-right'} size={16} className="text-icon-secondary" />}
      </button>
      {open && <ChipGroup options={options} value={value} onChange={onChange} />}
    </section>
  );
}
