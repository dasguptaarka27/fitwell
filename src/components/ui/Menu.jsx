import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon';

/*
 * Menu — kebab / avatar dropdown. Opens on click, closes on outside click,
 * Escape or selection; arrow keys move between items.
 * items: [{ label, icon, onClick?, to?, tone?: 'danger', divider?: true }]
 */
export default function Menu({ trigger, items, align = 'right', placement = 'bottom', label = 'More actions', triggerClassName = '', className = '', portal = false }) {
  const [open, setOpen] = useState(false);
  const [portalPosition, setPortalPosition] = useState(null);
  const ref = useRef(null);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!ref.current?.contains(e.target) && !menuRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const els = [...menuRef.current.querySelectorAll('[role=menuitem]')];
        if (!els.length) return;
        const i = els.indexOf(document.activeElement);
        const next = e.key === 'ArrowDown' ? (i + 1) % els.length : (i - 1 + els.length) % els.length;
        els[next]?.focus();
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    const focusTimer = setTimeout(() => menuRef.current?.querySelector('[role=menuitem]')?.focus(), 0);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !portal) {
      setPortalPosition(null);
      return undefined;
    }

    const updatePosition = () => {
      const triggerRect = ref.current?.getBoundingClientRect();
      const menuRect = menuRef.current?.getBoundingClientRect();
      if (!triggerRect || !menuRect) return;

      const margin = 12;
      const gap = 8;
      const above = triggerRect.top - menuRect.height - gap;
      const below = triggerRect.bottom + gap;
      const fitsAbove = above >= margin;
      const fitsBelow = below + menuRect.height <= window.innerHeight - margin;
      const top = placement === 'top'
        ? (fitsAbove || !fitsBelow ? above : below)
        : (fitsBelow || !fitsAbove ? below : above);
      const left = align === 'right' ? triggerRect.right - menuRect.width : triggerRect.left;

      setPortalPosition({
        left: Math.max(margin, Math.min(left, window.innerWidth - menuRect.width - margin)),
        top: Math.max(margin, Math.min(top, window.innerHeight - menuRect.height - margin)),
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, portal, align, placement]);

  const pos = `${align === 'right' ? 'right-0' : 'left-0'} ${placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'}`;
  const menu = open ? (
    <div
      ref={menuRef}
      role="menu"
      className={`min-w-[220px] overflow-hidden rounded-lg border border-subtle bg-surface py-1.5 shadow-e3 ${
        portal ? 'fixed z-[70]' : `absolute z-50 ${pos}`
      }`}
      style={portal ? {
        left: portalPosition?.left ?? 0,
        top: portalPosition?.top ?? 0,
        visibility: portalPosition ? 'visible' : 'hidden',
      } : undefined}
    >
      {items.filter(Boolean).map((it, i) =>
        it.divider ? (
          <hr key={`d${i}`} className="my-1.5 border-subtle" />
        ) : it.header ? (
          <div key={`h${i}`} className="px-4 pb-1.5 pt-2">
            {it.header}
          </div>
        ) : (
          <button
            key={it.label}
            type="button"
            role="menuitem"
            disabled={it.disabled}
            onClick={() => {
              setOpen(false);
              if (it.to) navigate(it.to);
              it.onClick?.();
            }}
            className={`flex w-full items-center gap-3 px-4 py-2.5 text-left t-label outline-none hover:bg-brand-muted focus:bg-brand-muted disabled:opacity-40 ${it.tone === 'danger' ? 'text-danger' : 'text-primary'}`}
          >
            {it.icon && <Icon name={it.icon} size={18} className={it.tone === 'danger' ? 'text-danger' : 'text-icon-secondary'} />}
            <span className="flex-1">{it.label}</span>
            {it.meta && <span className="t-caption text-tertiary">{it.meta}</span>}
          </button>
        ),
      )}
    </div>
  ) : null;

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName || 'flex h-9 w-9 items-center justify-center rounded-full text-icon-secondary hover:bg-subtle'}
      >
        {trigger || <Icon name="more" size={18} />}
      </button>
      {portal && menu ? createPortal(menu, document.body) : menu}
    </div>
  );
}
