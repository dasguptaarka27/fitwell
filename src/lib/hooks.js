/*
 * Data hooks for the mock backend.
 *  useQuery(fn, deps)  → { data, loading, error, reload, refreshing }
 *     First load shows loading; later database changes (from this tab or
 *     another) refetch silently so every screen stays in sync.
 *  useMutation(fn)     → { run, loading, error, reset }
 *     `run` resolves with the result, or rejects (and sets `error`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { subscribe, onClock } from '../api';

export function useQuery(fn, deps = [], { enabled = true, live = true } = {}) {
  const [state, setState] = useState({ data: undefined, loading: enabled, error: null, refreshing: false });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const seq = useRef(0);

  const run = useCallback(
    async (silent) => {
      const id = ++seq.current;
      setState((s) => ({ ...s, loading: silent ? s.loading : true, refreshing: silent, error: silent ? s.error : null }));
      try {
        const data = await fnRef.current();
        if (id === seq.current) setState({ data, loading: false, error: null, refreshing: false });
      } catch (error) {
        if (id !== seq.current) return;
        // A failed background refresh keeps the data we already show.
        setState((s) => (silent && s.data !== undefined ? { ...s, refreshing: false } : { data: s.data, loading: false, error, refreshing: false }));
      }
    },
    [],
  );

  useEffect(() => {
    if (!enabled) {
      setState({ data: undefined, loading: false, error: null, refreshing: false });
      return undefined;
    }
    run(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  useEffect(() => {
    if (!enabled || !live) return undefined;
    let t;
    const refetch = () => {
      clearTimeout(t);
      t = setTimeout(() => run(true), 30);
    };
    const un1 = subscribe(refetch);
    const un2 = onClock(refetch);
    return () => {
      clearTimeout(t);
      un1();
      un2();
    };
  }, [enabled, live, run]);

  return { ...state, reload: () => run(false), setData: (data) => setState((s) => ({ ...s, data })) };
}

export function useMutation(fn) {
  const [state, setState] = useState({ loading: false, error: null });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const run = useCallback(async (...args) => {
    setState({ loading: true, error: null });
    try {
      const res = await fnRef.current(...args);
      if (mounted.current) setState({ loading: false, error: null });
      return res;
    } catch (error) {
      if (mounted.current) setState({ loading: false, error });
      throw error;
    }
  }, []);
  return { ...state, run, reset: () => setState({ loading: false, error: null }) };
}

/** Re-render every `ms` (for countdowns, "Join opens in…", relative times). */
export function useTick(ms = 30000) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((x) => x + 1), ms);
    const un = onClock(() => set((x) => x + 1));
    return () => {
      clearInterval(id);
      un();
    };
  }, [ms]);
}

/** Field error helper: returns the message when an ApiError targets `field`. */
export const fieldError = (error, field) => (error && error.field === field ? error.message : undefined);
/** A form-level error is any error that isn't tied to a specific field. */
export const formError = (error, fields = []) => (error && (!error.field || !fields.includes(error.field)) ? error : null);

/** Debounce a value (e.g. live registration check, search). */
export function useDebounced(value, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Copy to clipboard. State is 'copied' | 'failed' | null (clipboard can be blocked in embedded pages). */
export function useCopy() {
  const [state, setState] = useState(null);
  const copy = async (text) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        ok = document.execCommand('copy');
        el.remove();
      } catch {
        ok = false;
      }
    }
    setState(ok ? 'copied' : 'failed');
    setTimeout(() => setState(null), 2200);
    return ok;
  };
  return [state, copy];
}
