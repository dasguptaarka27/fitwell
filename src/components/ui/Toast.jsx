import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Icon from './Icon';

/*
 * Toasts — short confirmations ("Session cancelled · ₹1,200 refunded") and
 * errors from background actions. Dark plum pill, orange for the action link.
 */
const Ctx = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);
  const dismiss = useCallback((id) => setItems((x) => x.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (tone, message, opts = {}) => {
      const id = ++idRef.current;
      setItems((x) => [...x.slice(-2), { id, tone, message, ...opts }]);
      setTimeout(() => dismiss(id), opts.duration || (tone === 'error' ? 6000 : 3800));
      return id;
    },
    [dismiss],
  );
  const api = useMemo(
    () => ({
      success: (m, o) => push('success', m, o),
      error: (m, o) => push('error', typeof m === 'string' ? m : m?.message || 'Something went wrong.', o),
      info: (m, o) => push('info', m, o),
      dismiss,
    }),
    [push, dismiss],
  );
  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:top-auto">
        {items.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-[460px] items-start gap-3 rounded-lg bg-inverse px-4 py-3 shadow-e3"
          >
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${t.tone === 'error' ? 'bg-danger-subtle text-danger' : t.tone === 'success' ? 'bg-accent text-primary' : 'bg-on-dark text-on-brand'}`}>
              <Icon name={t.tone === 'error' ? 'x' : t.tone === 'success' ? 'check' : 'info'} size={12} />
            </span>
            <p className="min-w-0 flex-1 t-label text-on-brand">{t.message}</p>
            {t.action && (
              <button
                type="button"
                className="t-label text-accent-fill"
                onClick={() => {
                  t.action.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="-m-1 p-1 text-icon-on-brand opacity-70">
              <Icon name="x" size={14} />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
