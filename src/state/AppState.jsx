import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, DEFAULT_FILTERS } from '../api';
import { useAuth } from './Auth';

/*
 * Client-side working state shared across screens:
 *  - filters   → the client's intake answers; saved to their account (debounced)
 *  - compare   → up to three psychologists picked for side-by-side
 *  - booking   → the in-progress booking draft (option → slot → payment)
 */
const Ctx = createContext(null);

const STARTER_FILTERS = { ...DEFAULT_FILTERS, budget: [800, 1500], frequency: 'Every 2 weeks', verifiedOnly: true };
const EMPTY_BOOKING = { psychId: null, option: 'single', customSessions: 6, customSpread: 'Every 2 weeks', mode: 'Online', start: null, regular: true };

export function AppStateProvider({ children }) {
  const { user } = useAuth();
  const [filters, setFilters] = useState(STARTER_FILTERS);
  const [compare, setCompare] = useState([]);
  const [booking, setBookingState] = useState(EMPTY_BOOKING);
  const userId = user?.id;
  const saveTimer = useRef();

  // Load this user's saved answers when they sign in; clear working state on sign-out.
  useEffect(() => {
    setFilters(user?.client?.filters ? { ...STARTER_FILTERS, ...user.client.filters } : STARTER_FILTERS);
    setCompare([]);
    setBookingState(EMPTY_BOOKING);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const persist = (next) => {
    clearTimeout(saveTimer.current);
    if (user?.role !== 'client') return;
    saveTimer.current = setTimeout(() => api.client.saveFilters(next).catch(() => {}), 600);
  };

  const value = useMemo(
    () => ({
      filters,
      setFilters: (f) => {
        setFilters(f);
        persist(f);
      },
      updateFilter: (key, v) =>
        setFilters((f) => {
          const next = { ...f, [key]: v };
          persist(next);
          return next;
        }),
      resetFilters: () => {
        const next = { ...DEFAULT_FILTERS, concerns: filters.concerns, frequency: filters.frequency, meet: filters.meet };
        setFilters(next);
        persist(next);
      },
      compare,
      toggleCompare: (id) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id])),
      setCompare,
      clearCompare: () => setCompare([]),
      booking,
      setBooking: (patch) => setBookingState((b) => ({ ...b, ...patch })),
      resetBooking: (patch = {}) => setBookingState({ ...EMPTY_BOOKING, ...patch }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters, compare, booking, user?.role],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
