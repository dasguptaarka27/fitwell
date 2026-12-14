/*
 * Safe browser storage. Some hosts block localStorage (or it throws in private
 * modes); we fall back to memory so the app still works for the session.
 */
const mem = new Map();

function safe(fn, fallback) {
  try {
    return fn();
  } catch {
    return fallback();
  }
}

export const storage = {
  get: (k) => safe(() => window.localStorage.getItem(k), () => mem.get(k) ?? null),
  set: (k, v) => safe(() => window.localStorage.setItem(k, v), () => mem.set(k, v)),
  remove: (k) => safe(() => window.localStorage.removeItem(k), () => mem.delete(k)),
};

export const session = {
  get: (k) => safe(() => window.sessionStorage.getItem(k), () => mem.get(`s:${k}`) ?? null),
  set: (k, v) => safe(() => window.sessionStorage.setItem(k, v), () => mem.set(`s:${k}`, v)),
  remove: (k) => safe(() => window.sessionStorage.removeItem(k), () => mem.delete(`s:${k}`)),
};
