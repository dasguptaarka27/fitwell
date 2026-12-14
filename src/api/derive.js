/*
 * Pure derivations over the database: what a psychologist's public profile
 * shows, open slots, matching, fees and display helpers. Keeping these in one
 * place is what makes screens depend on each other (edit pricing → matches,
 * profile, booking and earnings all change).
 */
import { now } from './clock';
import { DAY, HOUR, MIN, addDays, addMonths, atHour, startOfDay, dayLabel, timeShort, sameMonth, dateShort } from '../lib/dates';

export const SUBSCRIPTION_PLANS = {
  monthly: { key: 'monthly', label: 'Monthly', amount: 300, months: 1, discountPct: 0, billingLabel: 'every month' },
  quarterly: { key: 'quarterly', label: 'Quarterly', amount: 720, months: 3, discountPct: 20, billingLabel: 'every 3 months' },
  yearly: { key: 'yearly', label: 'Yearly', amount: 2160, months: 12, discountPct: 40, billingLabel: 'once a year' },
};
export const DEFAULT_SUBSCRIPTION_PLAN = 'monthly';
const PREVIOUS_SUBSCRIPTION_AMOUNTS = { monthly: 299, quarterly: 718, yearly: 2153 };
export const MONTHLY_SUBSCRIPTION_BASELINE = SUBSCRIPTION_PLANS.monthly.amount * 12;
export const PROCESSING = 0.015;
export const SESSION_MIN = 50;
export const MIN_NOTICE = 12 * HOUR;
export const BOOK_AHEAD_DAYS = 28;

export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
export const subscriptionPlanKey = (p) =>
  Object.hasOwn(SUBSCRIPTION_PLANS, p?.subscriptionPlan) ? p.subscriptionPlan : DEFAULT_SUBSCRIPTION_PLAN;

export function hasActiveSubscriptionPayment(p, at = now(), planKey) {
  return (p?.subscriptionPayments || []).some((payment) => {
    const key = Object.hasOwn(SUBSCRIPTION_PLANS, payment.plan) ? payment.plan : DEFAULT_SUBSCRIPTION_PLAN;
    if (planKey && key !== planKey) return false;
    const plan = SUBSCRIPTION_PLANS[key];
    if (payment.amount !== plan.amount && payment.amount !== PREVIOUS_SUBSCRIPTION_AMOUNTS[key]) return false;
    const start = payment.effectiveAt ?? payment.at;
    const months = payment.months || plan.months;
    return start <= at && addMonths(start, months) > at;
  });
}

/* ── People ─────────────────────────────────────────────────────────────── */
export const displayName = (u) => (u ? `${u.first || ''} ${u.last ? `${u.last[0]}.` : ''}`.trim() || u.email || 'New user' : 'Someone');
export const fullName = (u) => (u ? `${u.first || ''} ${u.last || ''}`.trim() : '');
export const faceOf = (u) => (u ? u.client?.photo || u.face || u.first || u.email || '?' : '?');

/* ── Psychologist profile ───────────────────────────────────────────────── */
export function feelFromStyle(style = [3, 3, 3, 3]) {
  const f = [];
  if (style[2] <= 2) f.push('Warm & personal');
  if (style[0] <= 2) f.push('Structured');
  if (style[0] >= 4) f.push('Exploratory');
  if (style[1] <= 2) f.push('Gentle');
  if (style[1] >= 4) f.push('Challenging');
  if (style[3] >= 4) f.push('Practical');
  return f;
}

export function tagsFor(p) {
  const s = p.style || [3, 3, 3, 3];
  return [
    { label: s[2] <= 2 ? 'Warm' : s[2] >= 4 ? 'Formal' : 'Balanced', tone: 'accent' },
    { label: s[0] <= 2 ? 'Structured' : s[0] >= 4 ? 'Exploratory' : s[3] >= 4 ? 'Practical' : 'Flexible', tone: 'brand' },
    ...(p.approach?.[0] ? [{ label: p.approach[0], tone: 'neutral' }] : []),
  ];
}

export const packsOf = (p) =>
  (p.packs || [])
    .filter((k) => k.on && k.sessions > 0 && k.total > 0)
    .map((k) => ({ ...k, each: Math.round(k.total / k.sessions), save: Math.max(0, p.price * k.sessions - k.total) }));

export function customOf(p) {
  if (!p.custom?.on) return null;
  const each = Math.round(p.price * (1 - (p.custom.maxDiscount || 0) / 100 / 2));
  return { ...p.custom, each, weeks: p.custom.weeks || 12 };
}

const regBody = (type) => (type === 'Psychiatrist' ? 'NMC' : 'RCI');

export function verificationOf(p) {
  const c = p.credentials || {};
  const items = [];
  if (c.type === 'Counsellor' || c.regState === 'self') {
    items.push({ label: 'Counsellor (no statutory register)', how: 'Stated by ' + p.first, status: 'self-reported', icon: 'user' });
  } else {
    items.push({
      label: `${regBody(c.type)} registration`,
      how: c.regState === 'matched' ? `Matched against the ${regBody(c.type)} register · ${dateShort(c.regCheckedAt || now())}` : 'Submitted · awaiting manual review',
      status: c.regState === 'matched' ? 'verified' : 'pending',
      icon: 'shield-check',
    });
  }
  if (c.degree) {
    items.push({
      label: c.degree,
      how: c.degreeStatus === 'verified' ? `Degree certificate reviewed · ${dateShort(c.degreeCheckedAt || now())}` : c.degreeFile ? 'Certificate uploaded · in review' : 'No certificate uploaded yet',
      status: c.degreeStatus === 'verified' ? 'verified' : 'pending',
      icon: 'file',
    });
  }
  (c.training || []).forEach((t) =>
    items.push({ label: t.label, how: t.file ? 'Uploaded, not yet checked' : 'Stated, no document', status: 'self-reported', icon: t.file ? 'upload' : 'info' }),
  );
  items.push({ label: `${p.years} years in practice`, how: `Stated by ${p.first}`, status: 'self-reported', icon: 'user' });
  return items;
}
export const licenceVerified = (p) => p.credentials?.regState === 'matched';
export const degreeVerified = (p) => p.credentials?.degreeStatus === 'verified';

/** Location label for in-person sessions. */
export const areaOf = (p) => (p.modes.includes('In-person') && p.clinic ? p.clinic.area || p.clinic.address : 'Online only');

/** Public view of a psychologist used by cards, profile, compare and booking. */
export function publicPsych(d, p) {
  const packs = packsOf(p);
  const verification = verificationOf(p);
  const next = nextOpen(d, p);
  const inPersonDays = (p.hours || [])
    .map((h, i) => (h.on && h.mode !== 'Online' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i] : null))
    .filter(Boolean);
  return {
    id: p.id,
    status: p.status,
    slug: p.slug,
    name: p.name,
    first: p.first,
    face: p.photo || p.face || p.first,
    photo: p.photo || null,
    pronoun: p.pronoun,
    gender: p.gender,
    role: p.role,
    qualification: p.qualification,
    years: p.years,
    languages: p.languages,
    modes: p.modes,
    quote: p.quote,
    inWords: p.inWords,
    style: p.style,
    approach: p.approach,
    bestWith: (p.bestWith || []).map((label, i) => ({ label, tone: i < 3 ? 'brand' : 'accent' })),
    feel: feelFromStyle(p.style),
    tags: tagsFor(p),
    price: p.price,
    packs,
    custom: customOf(p),
    sliding: p.sliding,
    policy: p.policy,
    video: p.video?.uploaded ? p.video.duration : null,
    voice: p.voice?.recorded ? p.voice.duration : null,
    clinic: p.modes.includes('In-person') ? p.clinic : null,
    area: areaOf(p),
    inPersonDays: inPersonDays.length ? inPersonDays.join(' & ') : null,
    verification,
    licenceVerified: licenceVerified(p),
    degreeVerified: degreeVerified(p),
    selfReported: verification.filter((v) => v.status !== 'verified').length,
    nextOpen: next ? `${dayLabel(next.start).split(' ')[0]} ${timeShort(next.start)}` : 'No open slots',
    nextOpenAt: next?.start || null,
    paused: !!p.intake?.paused,
    packagesLabel: packs.length ? packs.map((k) => `${k.sessions} for ${inr(k.total)}`).join(' · ') : 'Single sessions only',
  };
}

/* ── Slots ──────────────────────────────────────────────────────────────── */
const busy = (s) => ['requested', 'confirmed'].includes(s.status);

/** Sessions and blocks that occupy a psychologist's time. */
export function busyRanges(d, psychId, exceptSessionId) {
  const p = d.psychs[psychId];
  const buffer = (p?.intake?.buffer || 0) * MIN;
  const ranges = Object.values(d.sessions)
    .filter((s) => s.psychId === psychId && busy(s) && s.id !== exceptSessionId)
    .flatMap((s) => {
      const r = [[s.start - buffer, s.start + SESSION_MIN * MIN + buffer]];
      if (s.proposal) r.push([s.proposal.start - buffer, s.proposal.start + SESSION_MIN * MIN + buffer]);
      return r;
    });
  d.blocks
    .filter((b) => b.psychId === psychId)
    .forEach((b) => {
      if (b.repeat === 'weekly') {
        for (let k = -1; k < 6; k += 1) ranges.push([b.start + k * 7 * DAY, b.end + k * 7 * DAY]);
      } else ranges.push([b.start, b.end]);
    });
  return ranges;
}

const overlaps = (a0, a1, ranges) => ranges.some(([b0, b1]) => a0 < b1 && b0 < a1);

/** Hour-start slots a client can book between `from` and `from + days`. */
export function openSlots(d, psychId, { from = now(), days = 7, mode, exceptSessionId, ignoreNotice = false } = {}) {
  const p = d.psychs[psychId];
  if (!p) return [];
  const ranges = busyRanges(d, psychId, exceptSessionId);
  const earliest = now() + (ignoreNotice ? 30 * MIN : MIN_NOTICE);
  const limit = now() + BOOK_AHEAD_DAYS * DAY;
  const out = [];
  for (let i = 0; i < days; i += 1) {
    const day = addDays(startOfDay(from), i);
    const idx = (new Date(day).getDay() + 6) % 7;
    const h = p.hours?.[idx];
    if (!h?.on) continue;
    for (let hr = h.start; hr < h.end; hr += 1) {
      const t = atHour(day, hr);
      if (t < earliest || t > limit) continue;
      const slotMode = h.mode;
      if (mode && slotMode !== 'Both' && slotMode !== mode) continue;
      if (mode === 'In-person' && !p.modes.includes('In-person')) continue;
      if (mode === 'Online' && !p.modes.includes('Online')) continue;
      if (overlaps(t, t + SESSION_MIN * MIN, ranges)) continue;
      out.push({ start: t, mode: slotMode });
    }
  }
  return out;
}

export function nextOpen(d, p) {
  if (p.intake?.paused) return null;
  return openSlots(d, p.id, { days: BOOK_AHEAD_DAYS })[0] || null;
}

export function isSlotFree(d, psychId, start, mode, exceptSessionId, ignoreNotice) {
  return openSlots(d, psychId, { from: startOfDay(start), days: 1, mode, exceptSessionId, ignoreNotice }).some((s) => s.start === start);
}

/* ── Matching ───────────────────────────────────────────────────────────── */
export const DEFAULT_FILTERS = {
  concerns: [],
  budget: [500, 2500],
  frequency: 'Not sure yet',
  meet: 'Either',
  sessionModes: [],
  qualification: [],
  languages: [],
  gender: [],
  feel: [],
  approach: [],
  verifiedOnly: false,
  packagesOnly: false,
};

export function matchesFor(d, filters, sort = 'fit') {
  const f = { ...DEFAULT_FILTERS, ...(filters || {}) };
  const [lo, hi] = f.budget;
  const meetModes = f.meet === 'Online' ? ['Online'] : f.meet === 'In-person' ? ['In-person'] : [];
  const list = Object.values(d.psychs)
    .filter((p) => p.status === 'live')
    .map((p) => publicPsych(d, p))
    .filter((p) => p.price >= lo && (hi >= 2500 || p.price <= hi))
    .filter((p) => !f.sessionModes.length || p.modes.some((m) => f.sessionModes.includes(m)))
    .filter((p) => !meetModes.length || p.modes.some((m) => meetModes.includes(m)))
    .filter((p) => !f.packagesOnly || p.packs.length > 0)
    .filter((p) => !f.verifiedOnly || p.licenceVerified || p.role === 'Counsellor')
    .filter((p) => !f.qualification.length || f.qualification.includes(p.role))
    .filter((p) => !f.languages.length || p.languages.some((l) => f.languages.includes(l)))
    .filter((p) => !f.gender.length || f.gender.includes('No preference') || f.gender.includes(p.gender))
    .map((p) => {
      let score = 0;
      if (p.feel.some((x) => f.feel.includes(x))) score += 3;
      if (p.approach.some((a) => f.approach.includes(a))) score += 2;
      if (p.bestWith.some((b) => f.concerns.includes(b.label))) score += 2;
      if (p.languages.some((l) => f.languages.includes(l))) score += 1;
      if (p.licenceVerified) score += 1;
      if (p.nextOpenAt) score += 1;
      return { ...p, score };
    });
  const sorters = {
    fit: (a, b) => b.score - a.score || a.price - b.price,
    price: (a, b) => a.price - b.price,
    soonest: (a, b) => (a.nextOpenAt || Infinity) - (b.nextOpenAt || Infinity),
    experience: (a, b) => b.years - a.years,
  };
  return list.sort(sorters[sort] || sorters.fit);
}

/* ── Relationships & money ──────────────────────────────────────────────── */
export const linkOf = (d, psychId, clientId) => d.links.find((l) => l.psychId === psychId && l.clientId === clientId);

/** Fee rate on a payment made at time `at` by this client to this psychologist. */
export function feeRateFor() {
  return 0;
}

export const netOf = (pay) => pay.amount - pay.refunded - (pay.fee || 0) - (pay.processing || 0);

/** Package credits left (unused and not reserved by a live session). */
export function creditsLeft(pkg) {
  if (!pkg || pkg.status !== 'active') return 0;
  if (pkg.validUntil && pkg.validUntil < now()) return 0;
  return Math.max(0, pkg.sessions - pkg.used);
}

/* ── Session view helpers ───────────────────────────────────────────────── */
export const sessionEnd = (s) => s.start + (s.dur || SESSION_MIN) * MIN;
export const isUpcoming = (s) => ['requested', 'confirmed'].includes(s.status) && sessionEnd(s) > now();
export const canJoin = (s) => s.status === 'confirmed' && s.mode === 'Online' && now() >= s.start - 10 * MIN && now() <= sessionEnd(s);
export const hoursBefore = (s) => (s.start - now()) / HOUR;

export const STATUS_LABEL = {
  requested: { label: 'Awaiting confirmation', tone: 'butter' },
  confirmed: { label: 'Confirmed', tone: 'brand' },
  completed: { label: 'Done', tone: 'brand' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  declined: { label: 'Declined', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'neutral' },
};

export function sessionStatus(s) {
  if (s.status === 'requested' && s.proposal) return { label: 'New time suggested', tone: 'accent' };
  if (s.status === 'confirmed' && sessionEnd(s) < now()) return { label: 'Awaiting notes', tone: 'butter' };
  return STATUS_LABEL[s.status] || { label: s.status, tone: 'neutral' };
}

export const planLabel = (d, s) => {
  if (s.plan?.packageId) {
    const pkg = d.packages[s.plan.packageId];
    if (pkg) return `${pkg.kind === 'pack' ? `${pkg.sessions}-session pack` : `Custom ${pkg.sessions}-pack`} · ${s.plan.index} of ${pkg.sessions}`;
  }
  return 'Single session';
};

/* ── Housekeeping (runs on reads, like a server cron) ───────────────────── */
export function housekeep(d, notify) {
  const t = now();
  let changed = false;
  Object.values(d.psychs).forEach((p) => {
    if (p.status === 'review' && p.reviewEndsAt && p.reviewEndsAt <= t) {
      p.status = 'live';
      p.liveAt = t;
      changed = true;
      notify(p.userId, 'live', 'You’re live on Fitwell', 'Your profile passed review and now appears in client matches.', '/practice/live');
    }
  });
  Object.values(d.sessions).forEach((s) => {
    if (s.status !== 'requested') return;
    const stale = t - s.requestedAt > 24 * HOUR || s.start < t;
    if (!stale) return;
    s.status = 'expired';
    s.history.push({ at: t, text: 'Request expired without a reply' });
    refundFor(d, s, 1);
    releasePackage(d, s, true);
    changed = true;
    const p = d.psychs[s.psychId];
    notify(s.clientId, 'expired', `${p.first} couldn’t confirm in time`, 'Your request expired and your payment hold was released in full.', `/sessions/${s.id}`);
  });
  // Session reminders: one notification ~24 h before.
  Object.values(d.sessions).forEach((s) => {
    if (s.status !== 'confirmed' || s.reminded) return;
    const h = (s.start - t) / HOUR;
    if (h > 0 && h <= 24) {
      s.reminded = true;
      changed = true;
      const p = d.psychs[s.psychId];
      const c = d.users[s.clientId];
      if (c?.settings?.notify?.reminders !== false) notify(s.clientId, 'reminder', `Reminder: session with ${p.first}`, `${dayLabel(s.start)}, ${timeShort(s.start)} · ${s.mode}`, `/sessions/${s.id}`);
    }
  });
  return changed;
}

/** Refund `share` (0–1) of what was paid for a session or its held package. */
export function refundFor(d, s, share) {
  const payId = s.paymentId || (s.plan?.packageId && d.packages[s.plan.packageId]?.status === 'requested' ? d.packages[s.plan.packageId].paymentId : null);
  const pay = payId && d.payments[payId];
  if (!pay || share <= 0) return 0;
  if (pay.status === 'held') {
    pay.status = 'released';
    pay.refunded = pay.amount;
    pay.refundAt = now();
    return pay.amount;
  }
  const amount = Math.round((pay.amount - pay.refunded) * share);
  if (amount <= 0) return 0;
  pay.refunded += amount;
  pay.refundAt = now();
  pay.status = pay.refunded >= pay.amount ? 'refunded' : 'partially_refunded';
  pay.fee = Math.round((pay.amount - pay.refunded) * pay.feeRate);
  return amount;
}

/** Give a package credit back (on-time cancellation) or close a requested package. */
export function releasePackage(d, s, requestEnded = false) {
  const pkg = s.plan?.packageId && d.packages[s.plan.packageId];
  if (!pkg) return;
  if (pkg.status === 'requested' && requestEnded) pkg.status = 'declined';
  else if (pkg.status === 'active') pkg.used = Math.max(0, pkg.used - 1);
}

export const isThisMonth = (t) => sameMonth(t, now());
