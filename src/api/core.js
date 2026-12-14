/*
 * Mock backend core: one JSON document persisted in localStorage, a change
 * feed for live UI updates, and `request()` — every API call goes through it so
 * the Demo panel can make the "network" slow, flaky or offline.
 */
import { storage } from './storage';
import { seed } from './seed';

const DB_KEY = 'fw.db.v3';
const DB_SCHEMA = 4;
const NET_KEY = 'fw.network';

let db = null;
let version = 0;
const listeners = new Set();

function migrate(data) {
  if ((data.schemaVersion || 0) >= DB_SCHEMA) return data;

  Object.values(data.psychs || {}).forEach((p) => {
    p.feePlan = 'subscription';
    p.feePlanNext = null;
    if (!['monthly', 'quarterly', 'yearly'].includes(p.subscriptionPlan)) p.subscriptionPlan = 'monthly';
    p.subscriptionPlanNext = null;
  });
  Object.values(data.payments || {}).forEach((payment) => {
    payment.fee = 0;
    payment.feeRate = 0;
  });
  data.schemaVersion = DB_SCHEMA;
  return data;
}

function load() {
  const raw = storage.get(DB_KEY);
  if (raw) {
    try {
      const previous = JSON.parse(raw);
      const data = migrate(previous);
      if ((previous.schemaVersion || 0) < DB_SCHEMA) storage.set(DB_KEY, JSON.stringify(data));
      return data;
    } catch {
      /* fall through to a fresh seed */
    }
  }
  const fresh = seed();
  storage.set(DB_KEY, JSON.stringify(fresh));
  return fresh;
}

export function getDb() {
  if (!db) db = load();
  return db;
}

export function commit() {
  storage.set(DB_KEY, JSON.stringify(db));
  version += 1;
  listeners.forEach((l) => l(version));
}

export const dbVersion = () => version;
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Another tab changed the data (e.g. client in one tab, psychologist in another). */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY && e.newValue) {
      try {
        db = JSON.parse(e.newValue);
        version += 1;
        listeners.forEach((l) => l(version));
      } catch {
        /* ignore */
      }
    }
  });
}

export function resetDb() {
  db = seed();
  commit();
}

/* ── Errors ─────────────────────────────────────────────────────────────── */
export class ApiError extends Error {
  constructor(code, message, extra = {}) {
    super(message);
    this.code = code;
    Object.assign(this, extra);
  }
}
export const fail = (code, message, extra) => {
  throw new ApiError(code, message, extra);
};

/* ── Network simulation ─────────────────────────────────────────────────── */
export const NETWORK_MODES = {
  normal: { label: 'Normal', delay: [250, 650] },
  slow: { label: 'Slow (3 s)', delay: [2500, 3500] },
  flaky: { label: 'Flaky (1 in 3 fail)', delay: [300, 900], failRate: 0.33 },
  offline: { label: 'Offline', delay: [200, 400], offline: true },
};
let network = storage.get(NET_KEY) || 'normal';
const netListeners = new Set();
export const getNetwork = () => network;
export function setNetwork(mode) {
  network = NETWORK_MODES[mode] ? mode : 'normal';
  storage.set(NET_KEY, network);
  netListeners.forEach((l) => l(network));
}
export const onNetwork = (fn) => {
  netListeners.add(fn);
  return () => netListeners.delete(fn);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = ([a, b]) => a + Math.random() * (b - a);

/**
 * Run `fn(db)` as if it were a server call. Writes made inside `fn` are
 * committed (and broadcast) only if it returns without throwing.
 * `opts.fast` skips most latency for background polling.
 */
export async function request(fn, opts = {}) {
  const mode = NETWORK_MODES[network];
  await sleep(opts.fast ? 60 : rand(mode.delay));
  if (mode.offline) throw new ApiError('offline', 'You’re offline. Check your connection and try again.');
  if (mode.failRate && Math.random() < mode.failRate) throw new ApiError('server', 'Something went wrong on our side. Please try again.');
  const data = getDb();
  const snapshot = JSON.stringify(data);
  try {
    const result = fn(data);
    if (JSON.stringify(data) !== snapshot) commit();
    return result === undefined ? null : JSON.parse(JSON.stringify(result));
  } catch (e) {
    db = JSON.parse(snapshot);
    throw e;
  }
}

/* ── Ids & numbering ────────────────────────────────────────────────────── */
export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export function nextNumber(d, key) {
  d.counters[key] = (d.counters[key] || 0) + 1;
  return d.counters[key];
}
