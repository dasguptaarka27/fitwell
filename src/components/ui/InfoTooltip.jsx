import { useId, useState } from 'react';
import Icon from './Icon';

export default function InfoTooltip({ label, children }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className="relative inline-flex"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? tooltipId : undefined}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-icon-secondary hover:bg-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
      >
        <Icon name="info" size={16} />
      </button>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute left-1/2 top-full z-30 mt-2 w-[18rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg bg-inverse p-4 t-caption leading-relaxed text-left text-on-brand shadow-e2"
        >
          {children}
        </span>
      )}
    </span>
  );
}
