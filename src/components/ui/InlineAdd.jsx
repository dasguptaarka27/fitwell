import { useState } from 'react';
import { Chip } from './Chip';

/** "+ Add" chip that turns into a small inline input (no browser prompt). */
export default function InlineAdd({ label = '+ Add', placeholder = 'Type and press Enter', onAdd }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState('');
  if (!open) {
    return (
      <Chip onClick={() => setOpen(true)} showCheck={false}>
        {label}
      </Chip>
    );
  }
  const commit = () => {
    if (v.trim()) onAdd(v.trim());
    setV('');
    setOpen(false);
  };
  return (
    <input
      autoFocus
      value={v}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => (e.key === 'Enter' ? commit() : e.key === 'Escape' && setOpen(false))}
      onBlur={commit}
      placeholder={placeholder}
      className="h-9 w-44 rounded-full border-2 border-focus bg-surface px-3.5 t-label text-primary outline-none placeholder:text-tertiary"
    />
  );
}
