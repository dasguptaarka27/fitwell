/*
 * Helpers shared by every endpoint module: the signed-in user, notifications,
 * validation and the house-keeping pass that runs before reads.
 */
import { storage } from './storage';
import { fail, getDb, uid } from './core';
import { now } from './clock';
import { housekeep } from './derive';

/* ── Auth session (which user this browser is signed in as) ─────────────── */
const AUTH_KEY = 'fw.auth';
const authListeners = new Set();
export const authSession = {
  userId: () => storage.get(AUTH_KEY),
  set(id) {
    storage.set(AUTH_KEY, id);
    authListeners.forEach((l) => l());
  },
  clear() {
    storage.remove(AUTH_KEY);
    authListeners.forEach((l) => l());
  },
  subscribe(fn) {
    authListeners.add(fn);
    return () => authListeners.delete(fn);
  },
};

/** The signed-in user (sync; used by guards). */
export function currentUser() {
  const id = authSession.userId();
  if (!id) return null;
  const u = getDb().users[id];
  return u && !u.deleted ? u : null;
}

export function me(d, role) {
  const id = authSession.userId();
  const u = id && d.users[id];
  if (!u || u.deleted) fail('unauthenticated', 'Your session has ended. Please sign in again.');
  if (role && u.role !== role) fail('forbidden', 'You don’t have access to this.');
  return u;
}

export function myPsych(d) {
  const u = me(d, 'practitioner');
  const p = d.psychs[u.psychId];
  if (!p) fail('not_found', 'Practice not found.');
  return p;
}

/* ── Notifications ──────────────────────────────────────────────────────── */
export function notify(d, userId, type, title, body, link) {
  if (!userId || !d.users[userId]) return;
  d.notifications.push({ id: uid('n'), userId, type, title, body, link, at: now(), read: false });
}

export function hk(d) {
  housekeep(d, (userId, type, title, body, link) => notify(d, userId, type, title, body, link));
}

/* ── Validation ─────────────────────────────────────────────────────────── */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const normEmail = (e = '') => e.trim().toLowerCase();
export const phoneDigits = (p = '') => {
  const d = String(p).replace(/\D/g, '');
  return d.length > 10 ? d.slice(-10) : d;
};
export const fmtPhone = (p) => {
  const d = phoneDigits(p);
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : p;
};

export function checkEmail(email, field = 'email') {
  if (!email?.trim()) fail('required', 'Enter your email address.', { field });
  if (!EMAIL_RE.test(email.trim())) fail('invalid_email', 'Enter a valid email address, like name@example.com.', { field });
}
export function checkPassword(pw, field = 'password') {
  if (!pw || pw.length < 8) fail('weak_password', 'Use at least 8 characters.', { field });
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) fail('weak_password', 'Use at least one letter and one number.', { field });
}
export function checkPhone(phone, field = 'phone') {
  if (phoneDigits(phone).length !== 10) fail('invalid_phone', 'Enter a 10-digit mobile number.', { field });
  if (!/^[6-9]/.test(phoneDigits(phone))) fail('invalid_phone', 'Indian mobile numbers start with 6, 7, 8 or 9.', { field });
}

export const findByEmail = (d, email) => Object.values(d.users).find((u) => !u.deleted && u.email && normEmail(u.email) === normEmail(email));
export const findByPhone = (d, phone) => Object.values(d.users).find((u) => !u.deleted && u.phone && phoneDigits(u.phone) === phoneDigits(phone));

/** Public-safe user summary for the UI. */
export function userView(u) {
  if (!u) return null;
  const { password, ...rest } = u;
  return { ...rest, hasPassword: !!password };
}
