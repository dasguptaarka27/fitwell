import { useEffect } from 'react';
import Icon from './Icon';

/**
 * Sheet — bottom sheet on mobile (with grabber), centred dialog on desktop.
 * Scrim uses bg/overlay. Closes on Escape and scrim click.
 */
export default function Sheet({ open, onClose, title, children, footer, width = 'lg:w-[620px]', labelledBy }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-overlay" onClick={onClose} />
      <div
        className={`relative flex max-h-[96vh] w-full flex-col overflow-hidden rounded-t-xl bg-surface shadow-e3 lg:max-h-[90vh] lg:rounded-xl ${width}`}
      >
        <div className="flex justify-center pt-3 lg:hidden">
          <span className="h-[5px] w-10 rounded-full bg-strong" />
        </div>
        {title && (
          <div className="flex items-center gap-3 px-5 pt-4 lg:px-8 lg:pt-7">
            <div className="min-w-0 flex-1">{title}</div>
            <button type="button" onClick={onClose} aria-label="Close" className="hidden h-9 w-9 items-center justify-center rounded-full bg-subtle text-icon-primary lg:flex">
              <Icon name="x" size={18} />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-4 lg:px-8">{children}</div>
        {footer && <div className="border-t border-subtle px-5 py-4 pb-safe lg:px-8 lg:pb-6">{footer}</div>}
      </div>
    </div>
  );
}
