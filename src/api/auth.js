/*
 * Auth endpoints: email + password, phone OTP, Google / Apple SSO (simulated),
 * password reset, account security and deletion.
 */
import { request, fail, uid } from './core';
import { now } from './clock';
import { MIN, SECOND } from './units';
import {
  authSession,
  me,
  notify,
  checkEmail,
  checkPassword,
  checkPhone,
  findByEmail,
  findByPhone,
  normEmail,
  fmtPhone,
  phoneDigits,
  userView,
} from './shared';
import { displayName, refundFor, releasePackage, isUpcoming } from './derive';

const LOCK_AFTER = 5;
const LOCK_FOR = 60 * SECOND;
const OTP_TTL = 5 * MIN;
const OTP_RESEND = 30 * SECOND;

const roleError = (role) =>
  fail(
    'wrong_role',
    role === 'practitioner'
      ? 'This is a client account. Sign in from the client app instead.'
      : 'This is a psychologist account. Use “Sign in” on the For psychologists page.',
  );

function newPsychDraft(d, u, { type = 'Clinical psychologist' } = {}) {
  let slug = `${(u.first || 'new').toLowerCase()}-${(u.last || 'x')[0].toLowerCase()}`.replace(/[^a-z-]/g, '');
  let id = slug.replace('-', '');
  let n = 2;
  while (d.psychs[id]) {
    id = `${slug.replace('-', '')}${n}`;
    slug = `${slug}-${n}`;
    n += 1;
  }
  d.psychs[id] = {
    id,
    userId: u.id,
    slug,
    status: 'draft',
    createdAt: now(),
    name: `${u.first} ${(u.last || '')[0] || ''}.`.replace(' .', ''),
    first: u.first,
    fullName: `${u.first} ${u.last || ''}`.trim(),
    face: null,
    pronoun: 'their',
    gender: 'Prefer not to say',
    role: type,
    qualification: '',
    years: 0,
    languages: ['English'],
    modes: ['Online'],
    quote: '',
    inWords: '',
    style: [3, 3, 3, 3],
    approach: [],
    bestWith: [],
    price: 1200,
    samePrice: true,
    packs: [{ sessions: 4, total: 4400, weeks: 8, on: false }],
    custom: { on: false, min: 3, maxDiscount: 15, weeks: 16, auto: false },
    sliding: { on: false, seats: 2, price: 800 },
    policy: { reschedule: 24, lateFee: 50 },
    video: { uploaded: false, duration: null },
    voice: { recorded: false, duration: null },
    clinic: null,
    share: { address: true, phone: true, email: true, number: true },
    hours: [
      { on: true, start: 17, end: 21, mode: 'Online' },
      { on: true, start: 17, end: 21, mode: 'Online' },
      { on: true, start: 17, end: 21, mode: 'Online' },
      { on: true, start: 17, end: 21, mode: 'Online' },
      { on: false, start: 17, end: 21, mode: 'Online' },
      { on: false, start: 10, end: 13, mode: 'Online' },
      { on: false, start: 10, end: 13, mode: 'Online' },
    ],
    intake: { maxNew: 4, buffer: 15, paused: false },
    credentials: { type, regNumber: '', regName: `${u.first} ${(u.last || '')[0] || ''}.`, regState: 'none', degree: '', university: '', degreeFile: null, degreeStatus: 'none', training: [] },
    feePlan: 'subscription',
    subscriptionPlan: 'monthly',
    subscriptionPlanNext: null,
    subscriptionPayments: [],
    bank: null,
    onboarding: { done: [], aboutDone: false },
    stats: {},
  };
  u.psychId = id;
  return d.psychs[id];
}

function createUser(d, role, fields) {
  const id = uid('u');
  const u = {
    id,
    role,
    password: null,
    providers: [],
    createdAt: now(),
    first: '',
    last: '',
    email: null,
    phone: null,
    face: null,
    settings: { notify: { email: true, sms: true, push: true, reminders: true, marketing: false }, language: 'English' },
    ...fields,
  };
  if (role === 'client') {
    u.client = { dob: '', city: '', pronouns: 'Prefer not to say', location: '', radiusKm: 8, filters: null, saved: [], upi: '', cards: [], credit: 0, defaultPay: 'upi' };
  }
  d.users[id] = u;
  return u;
}

const done = (u, extra = {}) => {
  authSession.set(u.id);
  return { user: userView(u), ...extra };
};

export const authApi = {
  async signIn({ email, password, role }) {
    const res = await request((d) => {
      checkEmail(email);
      if (!password) fail('required', 'Enter your password.', { field: 'password' });
      const key = normEmail(email);
      const att = d.attempts[key];
      if (att?.until > now()) fail('locked', `Too many attempts. Try again in ${Math.ceil((att.until - now()) / SECOND)} seconds.`, { field: 'password' });
      const u = findByEmail(d, email);
      if (!u) fail('no_account', 'We couldn’t find an account with that email.', { field: 'email' });
      if (u.role !== role) roleError(role);
      if (!u.password) fail('sso_only', `This account signs in with ${u.providers.includes('apple') ? 'Apple' : 'Google'}. Use that button, or reset your password to set one.`, { field: 'password' });
      if (u.password !== password) {
        const count = (att?.count || 0) + 1;
        d.attempts[key] = count >= LOCK_AFTER ? { count: 0, until: now() + LOCK_FOR } : { count, until: 0 };
        fail('wrong_password', count >= LOCK_AFTER ? 'Too many attempts. Try again in 60 seconds.' : `That password isn’t right. ${LOCK_AFTER - count} ${LOCK_AFTER - count === 1 ? 'try' : 'tries'} left.`, { field: 'password' });
      }
      delete d.attempts[key];
      u.lastSignInAt = now();
      return u;
    });
    return done(res);
  },

  async signUp({ role, email, password, first, last, phone, type }) {
    const res = await request((d) => {
      if (role === 'practitioner' && !first?.trim()) fail('required', 'Enter your full name.', { field: 'name' });
      checkEmail(email);
      if (findByEmail(d, email)) fail('email_taken', 'An account with this email already exists. Sign in instead?', { field: 'email' });
      if (phone) {
        checkPhone(phone);
        if (findByPhone(d, phone)) fail('phone_taken', 'This mobile number is already registered.', { field: 'phone' });
      }
      checkPassword(password);
      const u = createUser(d, role, { email: email.trim(), password, first: (first || '').trim(), last: (last || '').trim(), phone: phone ? fmtPhone(phone) : null });
      if (role === 'practitioner') newPsychDraft(d, u, { type });
      return u;
    });
    return done(res, { isNew: true });
  },

  async requestOtp({ phone, role }) {
    return request((d) => {
      checkPhone(phone);
      const key = phoneDigits(phone);
      const u = findByPhone(d, phone);
      if (u && u.role !== role) roleError(role);
      if (!u && role === 'practitioner') fail('no_account', 'No practice is registered with this number. Create your practice first.', { field: 'phone' });
      const prev = d.otps[key];
      if (prev && now() - prev.sentAt < OTP_RESEND) fail('too_soon', 'Please wait before requesting another code.', { retryIn: Math.ceil((OTP_RESEND - (now() - prev.sentAt)) / SECOND) });
      const code = String(Math.floor(100000 + Math.random() * 900000));
      d.otps[key] = { code, sentAt: now(), expiresAt: now() + OTP_TTL, tries: 0 };
      return { code, retryIn: OTP_RESEND / SECOND, isNew: !u, sentTo: fmtPhone(phone) };
    });
  },

  async verifyOtp({ phone, code, role }) {
    const res = await request((d) => {
      const key = phoneDigits(phone);
      const otp = d.otps[key];
      if (!otp) fail('no_code', 'Request a code first.', { field: 'code' });
      if (otp.expiresAt < now()) fail('expired', 'This code has expired. Request a new one.', { field: 'code' });
      if (otp.tries >= 3) fail('too_many', 'Too many wrong codes. Request a new one.', { field: 'code' });
      if (String(code) !== otp.code) {
        otp.tries += 1;
        fail('wrong_code', otp.tries >= 3 ? 'Too many wrong codes. Request a new one.' : `That code isn’t right. ${3 - otp.tries} ${3 - otp.tries === 1 ? 'try' : 'tries'} left.`, { field: 'code' });
      }
      delete d.otps[key];
      let u = findByPhone(d, phone);
      let isNew = false;
      if (!u) {
        u = createUser(d, role, { phone: fmtPhone(phone) });
        isNew = true;
      }
      if (u.role !== role) roleError(role);
      u.lastSignInAt = now();
      return { u, isNew };
    });
    return done(res.u, { isNew: res.isNew });
  },

  /** Simulated Google / Apple sign-in. `identity` comes from the account chooser sheet. */
  async sso({ provider, email, name, role, hideEmail }) {
    const res = await request((d) => {
      const addr = hideEmail ? `${Math.random().toString(36).slice(2, 10)}@privaterelay.appleid.com` : email;
      checkEmail(addr);
      let u = findByEmail(d, addr);
      let isNew = false;
      if (u) {
        if (u.role !== role) roleError(role);
        if (!u.providers.includes(provider)) u.providers.push(provider);
      } else {
        const [first = '', ...rest] = (name || '').trim().split(/\s+/);
        u = createUser(d, role, { email: addr, first, last: rest.join(' '), providers: [provider] });
        if (role === 'practitioner') newPsychDraft(d, u);
        isNew = true;
      }
      u.lastSignInAt = now();
      return { u, isNew };
    });
    return done(res.u, { isNew: res.isNew });
  },

  async forgotPassword({ email }) {
    return request((d) => {
      checkEmail(email);
      const u = findByEmail(d, email);
      if (!u) return { sent: true, token: null };
      const token = Math.random().toString(36).slice(2, 12);
      d.resets[token] = { userId: u.id, expiresAt: now() + 30 * MIN };
      return { sent: true, token, role: u.role };
    });
  },

  async checkResetToken({ token }) {
    return request((d) => {
      const r = d.resets[token];
      if (!r || r.expiresAt < now()) fail('invalid_token', 'This reset link has expired or was already used.');
      return { email: d.users[r.userId]?.email, role: d.users[r.userId]?.role };
    });
  },

  async resetPassword({ token, password }) {
    const res = await request((d) => {
      const r = d.resets[token];
      if (!r || r.expiresAt < now()) fail('invalid_token', 'This reset link has expired or was already used.');
      checkPassword(password);
      const u = d.users[r.userId];
      u.password = password;
      delete d.resets[token];
      delete d.attempts[normEmail(u.email)];
      notify(d, u.id, 'security', 'Your password was changed', 'If this wasn’t you, contact support right away.', u.role === 'client' ? '/me/security' : '/practice/settings');
      return u;
    });
    return done(res);
  },

  async changePassword({ current, next }) {
    return request((d) => {
      const u = me(d);
      if (u.password && u.password !== current) fail('wrong_password', 'Your current password isn’t right.', { field: 'current' });
      checkPassword(next, 'next');
      if (u.password === next) fail('same_password', 'Choose a password you haven’t used here.', { field: 'next' });
      u.password = next;
      notify(d, u.id, 'security', 'Password updated', 'You’ll use the new password next time you sign in.', null);
      return userView(u);
    });
  },

  async linkProvider({ provider }) {
    return request((d) => {
      const u = me(d);
      if (!u.providers.includes(provider)) u.providers.push(provider);
      return userView(u);
    });
  },

  async unlinkProvider({ provider }) {
    return request((d) => {
      const u = me(d);
      const others = u.providers.filter((p) => p !== provider);
      if (!u.password && !others.length && !u.phone) fail('last_method', 'Set a password first — otherwise you won’t be able to sign in.');
      u.providers = others;
      return userView(u);
    });
  },

  async updateAccount({ first, last, email, phone }) {
    return request((d) => {
      const u = me(d);
      if (!first?.trim()) fail('required', 'Enter your first name.', { field: 'first' });
      if (email) {
        checkEmail(email);
        const other = findByEmail(d, email);
        if (other && other.id !== u.id) fail('email_taken', 'Another account already uses this email.', { field: 'email' });
      }
      if (phone) {
        checkPhone(phone);
        const other = findByPhone(d, phone);
        if (other && other.id !== u.id) fail('phone_taken', 'Another account already uses this number.', { field: 'phone' });
      }
      Object.assign(u, { first: first.trim(), last: (last || '').trim(), email: email ? email.trim() : u.email, phone: phone ? fmtPhone(phone) : u.phone });
      if (u.role === 'practitioner' && d.psychs[u.psychId]) {
        const p = d.psychs[u.psychId];
        p.fullName = `${u.first} ${u.last}`.trim();
      }
      return userView(u);
    });
  },

  async updateSettings({ notify: n, language }) {
    return request((d) => {
      const u = me(d);
      if (n) u.settings.notify = { ...u.settings.notify, ...n };
      if (language) u.settings.language = language;
      return userView(u);
    });
  },

  async deleteAccount({ confirm }) {
    await request((d) => {
      const u = me(d);
      if (confirm !== 'DELETE') fail('confirm', 'Type DELETE to confirm.', { field: 'confirm' });
      const name = displayName(u);
      Object.values(d.sessions)
        .filter((s) => isUpcoming(s) && (s.clientId === u.id || (u.psychId && s.psychId === u.psychId)))
        .forEach((s) => {
          s.status = 'cancelled';
          s.cancel = { by: u.role, at: now(), late: false, reason: 'Account deleted' };
          refundFor(d, s, 1);
          releasePackage(d, s, true);
          const other = u.role === 'client' ? d.psychs[s.psychId]?.userId : s.clientId;
          notify(d, other, 'cancelled', `${u.role === 'client' ? name : d.psychs[s.psychId].first} cancelled a session`, 'The account was closed. Any payment has been refunded in full.', u.role === 'client' ? '/practice/calendar' : '/sessions');
        });
      if (u.psychId && d.psychs[u.psychId]) d.psychs[u.psychId].status = 'deleted';
      u.deleted = true;
      u.email = `deleted+${u.id}@fitwell.invalid`;
      u.phone = null;
      return true;
    });
    authSession.clear();
    return true;
  },

  signOut() {
    authSession.clear();
  },
};
