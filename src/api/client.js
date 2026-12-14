/*
 * Client endpoints: profile & intake, discovery, booking + payment, session
 * lifecycle (cancel, reschedule, proposals, prep notes), fit check-in, switching,
 * receipts, saved psychologists, offers and payment methods.
 */
import { request, fail, uid, nextNumber } from './core';
import { now } from './clock';
import { HOUR, DAY } from './units';
import { me, notify, hk, checkEmail, findByEmail, userView } from './shared';
import { monthKey } from './seed';
import {
  publicPsych,
  matchesFor,
  openSlots,
  isSlotFree,
  linkOf,
  feeRateFor,
  creditsLeft,
  displayName,
  faceOf,
  inr,
  isUpcoming,
  canJoin,
  sessionEnd,
  sessionStatus,
  planLabel,
  refundFor,
  releasePackage,
  packsOf,
  customOf,
  PROCESSING,
  DEFAULT_FILTERS,
  feelFromStyle,
  licenceVerified,
} from './derive';
import { dayLabel, timeShort, when as whenLabel, sameMonth } from '../lib/dates';

/* ── Shared session helpers (also used by practice.js) ──────────────────── */
export function bookingNo(d, t = now()) {
  const x = new Date(t);
  return `FW-${String(x.getFullYear()).slice(-2)}${String(x.getMonth() + 1).padStart(2, '0')}-${String(nextNumber(d, 'booking')).padStart(4, '0')}`;
}
export function invoiceNo(d, t = now()) {
  const x = new Date(t);
  return `INV-${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(nextNumber(d, 'invoice')).padStart(4, '0')}`;
}

/** Capture a held payment (on accept) and issue the invoice. */
export function capture(d, payId) {
  const pay = d.payments[payId];
  if (!pay || pay.status !== 'held') return;
  pay.status = 'paid';
  pay.capturedAt = now();
  pay.feeRate = feeRateFor(d, pay.psychId, pay.clientId, now());
  pay.fee = Math.round(pay.amount * pay.feeRate);
  pay.processing = Math.round(pay.amount * PROCESSING);
  pay.invoiceNo = invoiceNo(d);
}

/** Terms for cancelling: refund share and whether a package credit returns. */
export function cancelTerms(d, s, by) {
  const p = d.psychs[s.psychId];
  const windowH = p.policy?.reschedule ?? 24;
  const hrs = (s.start - now()) / HOUR;
  if (s.status === 'requested') return { late: false, share: 1, credit: true, text: 'Your payment hold is released in full.' };
  if (by === 'practitioner') return { late: false, share: 1, credit: true, text: 'The client is refunded in full and any package credit is returned.' };
  if (hrs >= windowH) return { late: false, share: 1, credit: true, text: s.plan?.packageId ? 'Free cancellation — the session goes back into your package.' : 'Free cancellation — you’ll be refunded in full.' };
  const fee = p.policy?.lateFee ?? 50;
  if (s.plan?.packageId) return { late: true, share: 0, credit: false, text: `This is within ${windowH} h of the session, so the package session is used.` };
  return { late: true, share: (100 - fee) / 100, credit: false, text: fee ? `Within ${windowH} h: ${p.first}’s late-cancellation fee is ${fee}% — you’ll get ${inr(s.price * (100 - fee) / 100)} back.` : 'No late fee — you’ll be refunded in full.' };
}

export function rescheduleAllowed(d, s, by) {
  if (by === 'practitioner') return { ok: ['requested', 'confirmed'].includes(s.status) && s.start > now() };
  const p = d.psychs[s.psychId];
  const windowH = p.policy?.reschedule ?? 24;
  if (s.status === 'requested') return { ok: true };
  if (s.status !== 'confirmed') return { ok: false, reason: 'This session can’t be moved.' };
  if ((s.start - now()) / HOUR < windowH) return { ok: false, reason: `Free rescheduling closes ${windowH} hours before the session. You can still cancel, or message ${p.first}.` };
  return { ok: true };
}

/** Rich view of a session for either party. */
export function sessionView(d, s, viewer) {
  const p = d.psychs[s.psychId];
  const c = d.users[s.clientId];
  const pay = s.paymentId ? d.payments[s.paymentId] : s.plan?.packageId ? d.payments[d.packages[s.plan.packageId]?.paymentId] : null;
  const pkg = s.plan?.packageId ? d.packages[s.plan.packageId] : null;
  const role = viewer?.role;
  const sameParty = d.sessions;
  const index =
    Object.values(sameParty)
      .filter((x) => x.psychId === s.psychId && x.clientId === s.clientId && ['completed', 'confirmed'].includes(x.status) && x.start <= s.start)
      .sort((a, b) => a.start - b.start)
      .findIndex((x) => x.id === s.id) + 1;
  const checkin = d.checkins.find((x) => x.sessionId === s.id);
  return {
    ...s,
    end: sessionEnd(s),
    index: index || null,
    statusInfo: sessionStatus(s),
    psych: { id: p.id, name: p.name, first: p.first, face: p.photo || p.face || p.first, role: p.role, clinic: p.clinic, share: p.share, policy: p.policy, phone: d.users[p.userId]?.phone, email: d.users[p.userId]?.email },
    client: c ? { id: c.id, name: displayName(c), first: c.first, face: faceOf(c) } : { name: 'Deleted user', face: '?' },
    plan: { ...s.plan, label: planLabel(d, s), pkg: pkg ? { ...pkg, left: creditsLeft(pkg) } : null },
    payment: pay ? { id: pay.id, amount: pay.amount, refunded: pay.refunded, status: pay.status, method: pay.methodLabel, invoiceNo: pay.invoiceNo, at: pay.at, kind: pay.kind } : null,
    canJoin: canJoin(s),
    canCancel: isUpcoming(s),
    cancelTerms: isUpcoming(s) && role ? cancelTerms(d, s, role) : null,
    reschedule: isUpcoming(s) && role ? rescheduleAllowed(d, s, role) : { ok: false },
    checkinDone: !!checkin,
    checkin: role === 'client' ? checkin || null : null,
    threadId: Object.values(d.threads).find((t) => t.psychId === s.psychId && t.clientId === s.clientId)?.id || null,
    privateNote: role === 'practitioner' ? s.psychNote : undefined,
    psychNote: role === 'practitioner' ? s.psychNote : undefined,
  };
}

function whyMatched(p, f) {
  const pub = { feel: feelFromStyle(p.style), licenceVerified: licenceVerified(p) };
  const why = [];
  const feel = pub.feel.filter((x) => f.feel?.includes(x));
  if (feel.length) why.push(`${feel.join(', ')} (their pick)`);
  if (f.qualification?.includes(p.role)) why.push(p.role);
  const concerns = (f.concerns || []).filter((c) => p.bestWith?.includes(c));
  if (concerns.length) why.push(concerns.join(', '));
  const langs = p.languages.filter((l) => f.languages?.includes(l));
  if (langs.length) why.push(langs.join(', '));
  if (pub.licenceVerified) why.push('Licence verified');
  if (f.budget && p.price >= f.budget[0] && p.price <= f.budget[1]) why.push(`${inr(p.price)} within their budget`);
  return why.length ? why : ['Found your profile directly'];
}

/** Payment validation for the simulated gateway. Test values are listed on the checkout screen. */
function chargeMethod(c, payment) {
  if (!payment) fail('payment_required', 'Choose how you’d like to pay.', { field: 'payment' });
  if (payment.method === 'upi') {
    const id = (payment.upiId || '').trim();
    if (!/^[\w.-]{2,}@[a-z]{2,}$/i.test(id)) fail('invalid_upi', 'Enter a UPI ID like name@okbank.', { field: 'upi' });
    if (/^(fail|decline)@/i.test(id)) fail('upi_declined', 'The payment was declined in your UPI app. Nothing was charged.', { field: 'upi' });
    if (/^timeout@/i.test(id)) fail('upi_timeout', 'We didn’t get approval from your UPI app in time. Nothing was charged — try again.', { field: 'upi' });
    return { label: `UPI · ${id}`, save: payment.save ? { upi: id } : null };
  }
  if (payment.method === 'card') {
    if (payment.cardId) {
      const card = c.client.cards.find((x) => x.id === payment.cardId);
      if (!card) fail('invalid_card', 'That card isn’t saved any more. Choose another.', { field: 'card' });
      return { label: `${card.brand} ••${card.last4}` };
    }
    const num = String(payment.number || '').replace(/\D/g, '');
    if (num.length < 15 || num.length > 16) fail('invalid_card', 'Enter the full card number.', { field: 'number' });
    const [mm, yy] = String(payment.exp || '').split('/').map((x) => Number(x));
    if (!mm || mm > 12 || !yy) fail('invalid_exp', 'Enter the expiry as MM/YY.', { field: 'exp' });
    const expT = new Date(2000 + yy, mm, 1).getTime();
    if (expT < now()) fail('card_expired', 'This card has expired.', { field: 'exp' });
    if (!/^\d{3,4}$/.test(String(payment.cvv || ''))) fail('invalid_cvv', 'Enter the 3-digit security code.', { field: 'cvv' });
    if (num === '4000000000000002') fail('card_declined', 'Your bank declined this card. Nothing was charged — try another card or UPI.', { field: 'number' });
    if (num === '4000000000009995') fail('insufficient_funds', 'The card has insufficient funds. Nothing was charged.', { field: 'number' });
    const brand = num.startsWith('4') ? 'Visa' : num.startsWith('5') ? 'Mastercard' : num.startsWith('6') ? 'RuPay' : 'Card';
    return { label: `${brand} ••${num.slice(-4)}`, save: payment.save ? { card: { id: uid('card'), brand, last4: num.slice(-4), exp: payment.exp } } : null };
  }
  fail('payment_required', 'Choose how you’d like to pay.', { field: 'payment' });
}

/** Price of a booking choice, server-side. */
export function priceFor(p, option, customSessions) {
  const packs = packsOf(p);
  if (option === 'credit') return { total: 0, label: 'Package session', kind: 'credit' };
  if (option === 'custom') {
    const c = customOf(p);
    if (!c) fail('no_custom', `${p.first} doesn’t offer custom packages.`);
    const n = Math.max(c.min, Math.min(12, Number(customSessions) || c.min));
    return { total: n * c.each, label: `${n}-session custom package`, kind: 'custom', sessions: n, each: c.each, weeks: c.weeks };
  }
  const pack = packs.find((k) => `pack${k.sessions}` === option);
  if (pack) return { total: pack.total, label: `${pack.sessions}-session pack`, kind: 'pack', sessions: pack.sessions, each: pack.each, weeks: pack.weeks };
  return { total: p.price, label: 'Single session', kind: 'single' };
}

const myClient = (d) => me(d, 'client');

export const clientApi = {
  /* Profile & intake */
  async saveProfile({ first, last, dob, city, pronouns, email, photo }) {
    return request((d) => {
      const u = myClient(d);
      if (!first?.trim()) fail('required', 'Enter your first name.', { field: 'first' });
      if (dob) {
        const t = new Date(dob).getTime();
        if (Number.isNaN(t)) fail('invalid_dob', 'Enter a valid date of birth.', { field: 'dob' });
        const age = (now() - t) / (365.25 * DAY);
        if (age < 18) fail('underage', 'You need to be 18 or older to book for yourself. Ask a parent or guardian to book with you.', { field: 'dob' });
        if (age > 110) fail('invalid_dob', 'Check the year of birth.', { field: 'dob' });
      }
      if (email) {
        checkEmail(email);
        const other = findByEmail(d, email);
        if (other && other.id !== u.id) fail('email_taken', 'Another account already uses this email.', { field: 'email' });
      }
      if (photo !== undefined && photo !== null && (typeof photo !== 'string' || !/^data:image\/(?:jpeg|png|webp);base64,/.test(photo) || photo.length > 300_000)) {
        fail('invalid_photo', 'Choose a smaller JPG, PNG or WebP image.', { field: 'photo' });
      }
      u.first = first.trim();
      u.last = (last || '').trim();
      if (email) u.email = email.trim();
      if (photo !== undefined) u.client.photo = photo || null;
      Object.assign(u.client, { dob: dob || u.client.dob, city: city ?? u.client.city, pronouns: pronouns || u.client.pronouns });
      if (city && !u.client.location) u.client.location = city;
      return userView(u);
    });
  },

  async saveFilters(filters) {
    return request((d) => {
      const u = myClient(d);
      u.client.filters = { ...DEFAULT_FILTERS, ...filters };
      return u.client.filters;
    }, { fast: true });
  },

  async saveLocation({ location, radiusKm }) {
    return request((d) => {
      const u = myClient(d);
      if (!location?.trim()) fail('required', 'Enter an area or pin code.', { field: 'location' });
      u.client.location = location.trim();
      u.client.radiusKm = Number(radiusKm) || 8;
      return userView(u);
    });
  },

  /* Discovery */
  async matches({ filters, sort }) {
    return request((d) => {
      hk(d);
      const list = matchesFor(d, filters, sort);
      return { list };
    });
  },

  async psych(idOrSlug) {
    return request((d) => {
      hk(d);
      const p = d.psychs[idOrSlug] || Object.values(d.psychs).find((x) => x.slug === idOrSlug);
      if (!p || p.status === 'deleted') fail('not_found', 'We couldn’t find this psychologist. They may have left Fitwell.');
      const viewerId = (() => {
        try {
          return me(d).id;
        } catch {
          return null;
        }
      })();
      const viewer = viewerId ? d.users[viewerId] : null;
      const owner = viewer && viewer.psychId === p.id;
      if (p.status !== 'live' && !owner) fail('not_live', `${p.first}’s profile isn’t live yet.`);
      const pub = publicPsych(d, p);
      const extra = {};
      if (viewer?.role === 'client') {
        extra.saved = viewer.client.saved.includes(p.id);
        extra.link = linkOf(d, p.id, viewer.id) || null;
        const pkg = Object.values(d.packages).find((k) => k.clientId === viewer.id && k.psychId === p.id && creditsLeft(k) > 0);
        extra.package = pkg ? { ...pkg, left: creditsLeft(pkg) } : null;
        extra.pending = Object.values(d.sessions).some((s) => s.clientId === viewer.id && s.psychId === p.id && s.status === 'requested');
        extra.filters = viewer.client.filters;
        extra.credit = viewer.client.credit;
      }
      extra.isOwner = !!owner;
      return { ...pub, ...extra };
    });
  },

  async trackView(psychId, kind = 'views') {
    return request((d) => {
      const p = d.psychs[psychId];
      if (!p) return null;
      const k = monthKey(now());
      p.stats[k] = p.stats[k] || { views: 0, plays: 0 };
      p.stats[k][kind] += 1;
      return null;
    }, { fast: true });
  },

  async toggleSaved(psychId) {
    return request((d) => {
      const u = myClient(d);
      const on = u.client.saved.includes(psychId);
      u.client.saved = on ? u.client.saved.filter((x) => x !== psychId) : [...u.client.saved, psychId];
      return { saved: !on };
    });
  },

  async saved() {
    return request((d) => {
      const u = myClient(d);
      return u.client.saved.map((id) => d.psychs[id]).filter((p) => p && p.status === 'live').map((p) => publicPsych(d, p));
    });
  },

  async slots({ psychId, from, days = 7, mode, exceptSessionId }) {
    return request((d) => {
      hk(d);
      const p = d.psychs[psychId];
      if (!p) fail('not_found', 'Psychologist not found.');
      if (p.intake?.paused) return { slots: [], paused: true };
      return { slots: openSlots(d, psychId, { from, days, mode, exceptSessionId }), paused: false };
    });
  },

  /* Booking */
  async book({ psychId, option, customSessions, customSpread, mode, start, regular, payment, prepNote, ref }) {
    return request((d) => {
      hk(d);
      const u = myClient(d);
      if (!u.first) fail('profile_incomplete', 'Add your name before booking.');
      const p = d.psychs[psychId];
      if (!p || p.status !== 'live') fail('not_live', 'This psychologist isn’t taking bookings right now.');
      if (p.intake?.paused) fail('paused', `${p.first} has paused new bookings. Save the profile and check back soon.`);
      if (!p.modes.includes(mode)) fail('mode', `${p.first} doesn’t offer ${mode.toLowerCase()} sessions.`, { field: 'mode' });
      if (!start) fail('slot_required', 'Choose a day and time.', { field: 'slot' });
      if (!isSlotFree(d, psychId, start, mode)) fail('slot_taken', 'Someone just booked this time. Please pick another slot.', { field: 'slot' });
      if (Object.values(d.sessions).some((s) => s.clientId === u.id && s.psychId === psychId && s.status === 'requested'))
        fail('pending_exists', `You already have a request waiting for ${p.first}. You can change its time from Sessions.`);
      const clash = Object.values(d.sessions).find((s) => s.clientId === u.id && isUpcoming(s) && Math.abs(s.start - start) < HOUR);
      if (clash) fail('own_clash', `You already have a session at ${timeShort(clash.start)} that day.`, { field: 'slot' });

      let link = linkOf(d, psychId, u.id);
      const isNewClient = !link || link.status === 'ended' || link.status === 'declined';
      if (isNewClient) {
        const monthNew = d.links.filter((l) => l.psychId === psychId && l.source === 'platform' && sameMonth(l.since, now()) && l.status !== 'declined').length;
        if (monthNew >= (p.intake?.maxNew ?? 99) && ref !== p.slug) fail('full', `${p.first} isn’t taking new clients this month. Save the profile and we’ll let you know when a spot opens.`);
      }

      const existingPkg = Object.values(d.packages).find((k) => k.clientId === u.id && k.psychId === psychId && creditsLeft(k) > 0);
      if (option === 'credit' && !existingPkg) fail('no_credit', 'You don’t have package sessions left with this psychologist.');
      const price = priceFor(p, option, customSessions);

      let total = price.total;
      const creditUsed = Math.min(u.client.credit || 0, total);
      total -= creditUsed;
      let methodLabel = 'Fitwell credit';
      let save = null;
      if (total > 0) ({ label: methodLabel, save } = chargeMethod(u, payment));

      // Keep attribution for reporting; client source never changes commission.
      if (!link) {
        link = { id: uid('l'), psychId, clientId: u.id, source: ref && ref === p.slug ? 'referral' : 'platform', since: now(), status: 'pending', regular: null };
        d.links.push(link);
      } else if (link.status === 'ended' || link.status === 'declined') {
        link.status = 'pending';
        link.since = now();
      }
      if (regular) link.regular = { every: { 'Every week': 7, 'Every 2 weeks': 14, Monthly: 28, 'Every month': 28 }[u.client.filters?.frequency] || 14, dow: new Date(start).getDay(), hour: new Date(start).getHours(), mode };

      const sid = uid('s');
      let pkgId = null;
      let index = null;
      if (price.kind === 'pack' || price.kind === 'custom') {
        pkgId = uid('pk');
        d.packages[pkgId] = { id: pkgId, clientId: u.id, psychId, kind: price.kind, sessions: price.sessions, each: price.each, total: price.total, used: 1, status: 'requested', createdAt: now(), validUntil: null, weeks: price.weeks, spread: customSpread || 'Every 2 weeks' };
        index = 1;
      } else if (price.kind === 'credit') {
        pkgId = existingPkg.id;
        existingPkg.used += 1;
        index = existingPkg.used;
      }

      let payId = null;
      if (price.total > 0) {
        payId = uid('pay');
        d.payments[payId] = {
          id: payId,
          clientId: u.id,
          psychId,
          amount: total,
          creditUsed,
          method: total > 0 ? payment.method : 'credit',
          methodLabel: total > 0 ? methodLabel : 'Fitwell credit',
          status: 'held',
          refunded: 0,
          at: now(),
          kind: pkgId ? 'package' : 'session',
          sessionId: pkgId ? null : sid,
          packageId: pkgId,
          ref: `••${String(nextNumber(d, 'payment')).slice(-4)}`,
          feeRate: 0,
          fee: 0,
          processing: 0,
          invoiceNo: null,
        };
        if (pkgId) d.packages[pkgId].paymentId = payId;
        if (creditUsed) u.client.credit -= creditUsed;
      }
      if (save?.upi) u.client.upi = save.upi;
      if (save?.card) u.client.cards.push(save.card);
      if (payment?.method) u.client.defaultPay = payment.method;

      const f = u.client.filters || DEFAULT_FILTERS;
      const autoAccept = price.kind === 'credit' || (price.kind === 'custom' && p.custom?.auto);
      d.sessions[sid] = {
        id: sid,
        no: null,
        psychId,
        clientId: u.id,
        start,
        dur: 50,
        mode,
        status: 'requested',
        createdAt: now(),
        requestedAt: now(),
        plan: { type: price.kind === 'credit' ? 'pack' : price.kind, packageId: pkgId, index },
        price: pkgId ? 0 : price.total,
        paymentId: pkgId ? null : payId,
        prepNote: prepNote || '',
        psychNote: '',
        seenByPsych: false,
        history: [{ at: now(), text: 'Requested' }],
        request: {
          why: whyMatched(p, f),
          helpWith: (f.concerns || []).join(', ') || 'Not shared',
          mattered: [f.verifiedOnly ? 'Verified credentials' : null, (f.feel || []).join(', ').toLowerCase() || null].filter(Boolean).join(' · ') || 'Not shared',
          frequency: f.frequency,
          budget: f.budget,
          option: price.label,
        },
      };
      const s = d.sessions[sid];
      if (autoAccept) {
        s.status = 'confirmed';
        s.no = bookingNo(d, start);
        s.confirmedAt = now();
        if (payId) capture(d, payId);
        if (pkgId && d.packages[pkgId].status === 'requested') {
          d.packages[pkgId].status = 'active';
          d.packages[pkgId].validUntil = now() + (d.packages[pkgId].weeks || 12) * 7 * DAY;
        }
        link.status = 'active';
        notify(d, p.userId, 'booked', `${displayName(u)} booked a session`, `${whenLabel(start)} · ${mode} · ${price.kind === 'credit' ? 'from their package' : price.label}`, `/practice/calendar?s=${sid}`);
      } else {
        notify(d, p.userId, 'request', `New request from ${displayName(u)}`, `${price.label} · ${dayLabel(start)}, ${timeShort(start)} · ${mode}`, `/practice/requests/${sid}`);
      }
      return sessionView(d, s, u);
    });
  },

  /* Sessions */
  async mySessions() {
    return request((d) => {
      hk(d);
      const u = myClient(d);
      return Object.values(d.sessions)
        .filter((s) => s.clientId === u.id)
        .sort((a, b) => a.start - b.start)
        .map((s) => sessionView(d, s, u));
    });
  },

  async session(id) {
    return request((d) => {
      hk(d);
      const u = me(d);
      const s = d.sessions[id];
      if (!s) fail('not_found', 'This session doesn’t exist.');
      const allowed = s.clientId === u.id || (u.psychId && s.psychId === u.psychId);
      if (!allowed) fail('forbidden', 'You don’t have access to this session.');
      return sessionView(d, s, u);
    });
  },

  async cancel({ id, reason }) {
    return request((d) => {
      const u = me(d);
      const s = d.sessions[id];
      if (!s) fail('not_found', 'This session doesn’t exist.');
      const by = s.clientId === u.id ? 'client' : u.psychId === s.psychId ? 'practitioner' : null;
      if (!by) fail('forbidden', 'You can’t cancel this session.');
      if (!isUpcoming(s)) fail('not_cancellable', 'This session has already happened or was cancelled.');
      const terms = cancelTerms(d, s, by);
      const wasRequest = s.status === 'requested';
      s.status = 'cancelled';
      s.cancel = { by, at: now(), late: terms.late, reason: reason || '' };
      const refunded = refundFor(d, s, terms.share);
      s.cancel.refunded = refunded;
      if (terms.credit) releasePackage(d, s, wasRequest);
      s.history.push({ at: now(), text: `Cancelled by ${by === 'client' ? 'client' : 'psychologist'}` });
      const p = d.psychs[s.psychId];
      if (by === 'client') {
        notify(d, p.userId, 'cancelled', `${displayName(u)} cancelled ${wasRequest ? 'a request' : 'a session'}`, `${dayLabel(s.start)}, ${timeShort(s.start)}${terms.late ? ' · late cancellation' : ''}`, `/practice/calendar`);
      } else {
        notify(d, s.clientId, 'cancelled', `${p.first} cancelled your session`, `${dayLabel(s.start)}, ${timeShort(s.start)} · ${refunded ? `${inr(refunded)} refunded` : 'package session returned'}${reason ? ` · “${reason}”` : ''}`, `/sessions/${s.id}`);
      }
      return { refunded, late: terms.late };
    });
  },

  async reschedule({ id, start, mode }) {
    return request((d) => {
      const u = me(d);
      const s = d.sessions[id];
      if (!s) fail('not_found', 'This session doesn’t exist.');
      const by = s.clientId === u.id ? 'client' : u.psychId === s.psychId ? 'practitioner' : null;
      if (!by) fail('forbidden', 'You can’t move this session.');
      const ok = rescheduleAllowed(d, s, by);
      if (!ok.ok) fail('too_late', ok.reason || 'This session can’t be moved.');
      const newMode = mode || s.mode;
      if (!isSlotFree(d, s.psychId, start, newMode, s.id, by === 'practitioner')) fail('slot_taken', 'That time isn’t free any more. Pick another.', { field: 'slot' });
      const from = s.start;
      s.start = start;
      s.mode = newMode;
      s.reminded = false;
      s.proposal = null;
      s.room = null;
      s.history.push({ at: now(), text: `Moved from ${whenLabel(from)} by ${by === 'client' ? 'client' : 'psychologist'}` });
      const p = d.psychs[s.psychId];
      if (by === 'client') notify(d, p.userId, 'rescheduled', `${displayName(u)} moved a session`, `${whenLabel(from)} → ${whenLabel(start)}`, `/practice/calendar?s=${s.id}`);
      else notify(d, s.clientId, 'rescheduled', `${p.first} moved your session`, `${whenLabel(from)} → ${whenLabel(start)}. Doesn’t work? Cancel free from Sessions.`, `/sessions/${s.id}`);
      return sessionView(d, s, u);
    });
  },

  async respondProposal({ id, accept }) {
    return request((d) => {
      const u = myClient(d);
      const s = d.sessions[id];
      if (!s || s.clientId !== u.id || !s.proposal) fail('not_found', 'This suggestion is no longer available.');
      const p = d.psychs[s.psychId];
      if (accept) {
        if (s.proposal.start < now()) fail('expired', 'That suggested time has passed. Request a new one.');
        s.start = s.proposal.start;
        s.mode = s.proposal.mode || s.mode;
        s.proposal = null;
        s.status = 'confirmed';
        s.no = bookingNo(d, s.start);
        s.confirmedAt = now();
        s.history.push({ at: now(), text: 'Client accepted the suggested time' });
        const pkg = s.plan?.packageId && d.packages[s.plan.packageId];
        if (pkg?.status === 'requested') {
          pkg.status = 'active';
          pkg.validUntil = now() + (pkg.weeks || 12) * 7 * DAY;
          capture(d, pkg.paymentId);
        }
        if (s.paymentId) capture(d, s.paymentId);
        const link = linkOf(d, s.psychId, u.id);
        if (link) link.status = 'active';
        notify(d, p.userId, 'confirmed', `${displayName(u)} accepted your suggested time`, `${whenLabel(s.start)} · booking ${s.no}`, `/practice/calendar?s=${s.id}`);
      } else {
        s.status = 'cancelled';
        s.cancel = { by: 'client', at: now(), late: false, reason: 'Suggested time didn’t work' };
        s.proposal = null;
        refundFor(d, s, 1);
        releasePackage(d, s, true);
        notify(d, p.userId, 'cancelled', `${displayName(u)} declined the suggested time`, 'The request was withdrawn and their payment hold released.', '/practice/requests');
      }
      return sessionView(d, s, u);
    });
  },

  async savePrepNote({ id, text }) {
    return request((d) => {
      const u = myClient(d);
      const s = d.sessions[id];
      if (!s || s.clientId !== u.id) fail('not_found', 'Session not found.');
      fail('locked', 'A note sent with a booking request can’t be edited.');
    });
  },

  /* Video room presence (both roles) */
  async room({ id, action }) {
    return request((d) => {
      const u = me(d);
      const s = d.sessions[id];
      if (!s) fail('not_found', 'This session doesn’t exist.');
      const role = s.clientId === u.id ? 'client' : u.psychId === s.psychId ? 'practitioner' : null;
      if (!role) fail('forbidden', 'You’re not part of this session.');
      if (action === 'join') {
        if (!canJoin(s)) fail('closed', s.start > now() ? 'The room opens 10 minutes before the session.' : 'This session has ended.');
        s.room = { ...(s.room || {}), [role]: { joinedAt: now(), leftAt: null } };
        if (role === 'client') {
          const p = d.psychs[s.psychId];
          notify(d, p.userId, 'room', `${displayName(u)} is in the waiting room`, `${timeShort(s.start)} session`, `/practice/room/${s.id}`);
        }
      } else if (action === 'leave' && s.room?.[role]) {
        s.room[role].leftAt = now();
      }
      return sessionView(d, s, u);
    }, { fast: action === 'poll' });
  },

  /* Fit check-in & switching */
  async checkIn({ sessionId, understood, feel, matched, note, shareName, decision }) {
    return request((d) => {
      const u = myClient(d);
      const s = d.sessions[sessionId];
      if (!s || s.clientId !== u.id) fail('not_found', 'Session not found.');
      if (s.status !== 'completed') fail('not_ready', 'You can check in once the session is done.');
      if (d.checkins.some((c) => c.sessionId === sessionId)) fail('already', 'You’ve already shared a check-in for this session.');
      if (!understood) fail('required', 'Pick how understood you felt.', { field: 'understood' });
      d.checkins.push({ id: uid('ci'), sessionId, clientId: u.id, psychId: s.psychId, understood, feel, matched, note: (note || '').trim(), shareName: !!shareName, decision, at: now() });
      const p = d.psychs[s.psychId];
      notify(
        d,
        p.userId,
        'checkin',
        shareName ? `${displayName(u)} shared a fit check-in` : 'New anonymous fit check-in',
        `Felt understood ${understood}/5 · profile matched: ${matched}${shareName && note ? ` · “${note.slice(0, 60)}”` : ''}`,
        shareName ? `/practice/clients/${u.id}` : '/practice/dashboard',
      );
      return { ok: true };
    });
  },

  async switchPsych({ psychId, reasons, note }) {
    return request((d) => {
      const u = myClient(d);
      const p = d.psychs[psychId];
      if (!p) fail('not_found', 'Psychologist not found.');
      let refunded = 0;
      let credit = 0;
      Object.values(d.sessions)
        .filter((s) => s.clientId === u.id && s.psychId === psychId && isUpcoming(s))
        .forEach((s) => {
          const wasRequest = s.status === 'requested';
          s.status = 'cancelled';
          s.cancel = { by: 'client', at: now(), late: false, reason: 'Switched psychologist' };
          refunded += refundFor(d, s, 1);
          releasePackage(d, s, wasRequest);
        });
      Object.values(d.packages)
        .filter((k) => k.clientId === u.id && k.psychId === psychId && k.status === 'active')
        .forEach((k) => {
          const left = creditsLeft(k);
          credit += left * k.each;
          k.status = 'closed';
          k.closedAt = now();
        });
      u.client.credit = (u.client.credit || 0) + credit;
      const link = linkOf(d, psychId, u.id);
      if (link) {
        link.status = 'ended';
        link.endedAt = now();
      }
      d.switches.push({ id: uid('sw'), clientId: u.id, psychId, reasons, note, at: now() });
      notify(d, p.userId, 'moved_on', `${displayName(u)} has moved on`, 'They switched psychologist. Reasons stay private to them.', `/practice/clients/${u.id}`);
      return { refunded, credit };
    });
  },

  /* Home summary */
  async home() {
    return request((d) => {
      hk(d);
      const u = myClient(d);
      const mine = Object.values(d.sessions).filter((s) => s.clientId === u.id).sort((a, b) => a.start - b.start);
      const activeLinks = d.links.filter((l) => l.clientId === u.id && ['active', 'pending'].includes(l.status));
      const latest = [...mine].reverse().find((s) => !['cancelled', 'declined', 'expired'].includes(s.status));
      const currentPsychId = latest?.psychId && activeLinks.some((l) => l.psychId === latest.psychId) ? latest.psychId : activeLinks[0]?.psychId || null;
      const p = currentPsychId ? d.psychs[currentPsychId] : null;
      const upcoming = mine.filter(isUpcoming);
      const next = upcoming.find((s) => s.status === 'confirmed') || null;
      const pending = upcoming.filter((s) => s.status === 'requested');
      const checkinDue = [...mine]
        .reverse()
        .find((s) => s.status === 'completed' && now() - s.start < 21 * DAY && !d.checkins.some((c) => c.sessionId === s.id) && !(u.client.dismissedCheckins || []).includes(s.id));
      const paidThisMonth = Object.values(d.payments)
        .filter((x) => x.clientId === u.id && ['paid', 'partially_refunded'].includes(x.status) && sameMonth(x.capturedAt || x.at, now()))
        .reduce((a, x) => a + x.amount - x.refunded, 0);
      const sessionsThisMonth = mine.filter((s) => ['completed', 'confirmed'].includes(s.status) && sameMonth(s.start, now())).length;
      const thread = p && Object.values(d.threads).find((t) => t.clientId === u.id && t.psychId === p.id);
      const lastFromPsych = thread && [...thread.messages].reverse().find((m) => m.from === p.userId);
      const pkg = p && Object.values(d.packages).find((k) => k.clientId === u.id && k.psychId === p.id && creditsLeft(k) > 0);
      const offers = Object.values(d.offers).filter((o) => o.clientId === u.id && o.status === 'sent');
      const link = p && linkOf(d, p.id, u.id);
      return {
        user: userView(u),
        psych: p ? publicPsych(d, p) : null,
        link: link || null,
        next: next ? sessionView(d, next, u) : null,
        pending: pending.map((s) => sessionView(d, s, u)),
        checkinDue: checkinDue ? sessionView(d, checkinDue, u) : null,
        paidThisMonth,
        sessionsThisMonth,
        budget: u.client.filters?.budget || null,
        lastMessage: lastFromPsych ? { ...lastFromPsych, threadId: thread.id } : null,
        package: pkg ? { ...pkg, left: creditsLeft(pkg) } : null,
        offers: offers.map((o) => ({ ...o, psych: publicPsych(d, d.psychs[o.psychId]) })),
        recent: mine.filter((s) => !['cancelled', 'declined', 'expired'].includes(s.status)).slice(-4).map((s) => sessionView(d, s, u)),
        savedCount: u.client.saved.length,
        credit: u.client.credit || 0,
        unreadMessages: Object.values(d.threads)
          .filter((t) => t.clientId === u.id)
          .reduce((a, t) => a + t.messages.filter((m) => m.from !== u.id && !m.readBy.includes(u.id)).length, 0),
        hasAnySession: mine.length > 0,
      };
    });
  },

  async dismissCheckin(sessionId) {
    return request((d) => {
      const u = myClient(d);
      u.client.dismissedCheckins = [...(u.client.dismissedCheckins || []), sessionId];
      return true;
    });
  },

  /* Money */
  async receipts() {
    return request((d) => {
      const u = myClient(d);
      return Object.values(d.payments)
        .filter((x) => x.clientId === u.id)
        .sort((a, b) => b.at - a.at)
        .map((x) => {
          const p = d.psychs[x.psychId];
          const s = x.sessionId ? d.sessions[x.sessionId] : null;
          const pkg = x.packageId ? d.packages[x.packageId] : null;
          return {
            ...x,
            psych: { id: p.id, name: p.name, face: p.photo || p.face || p.first, role: p.role },
            title: pkg ? `${pkg.kind === 'pack' ? `${pkg.sessions}-session pack` : `Custom ${pkg.sessions}-session package`} · ${p.name}` : `Session · ${p.name}`,
            sessionAt: s?.start || null,
          };
        });
    });
  },

  async respondOffer({ id, accept, payment }) {
    return request((d) => {
      const u = myClient(d);
      const o = d.offers[id];
      if (!o || o.clientId !== u.id || o.status !== 'sent') fail('not_found', 'This offer is no longer available.');
      const p = d.psychs[o.psychId];
      if (!accept) {
        o.status = 'declined';
        o.respondedAt = now();
        notify(d, p.userId, 'offer', `${displayName(u)} passed on your package offer`, 'They’ll keep booking single sessions.', `/practice/clients/${u.id}`);
        return { ok: true };
      }
      const total = o.sessions * o.each;
      const creditUsed = Math.min(u.client.credit || 0, total);
      const due = total - creditUsed;
      let label = 'Fitwell credit';
      if (due > 0) ({ label } = chargeMethod(u, payment));
      const pkgId = uid('pk');
      const payId = uid('pay');
      d.packages[pkgId] = { id: pkgId, clientId: u.id, psychId: o.psychId, kind: 'offer', sessions: o.sessions, each: o.each, total, used: 0, status: 'active', createdAt: now(), validUntil: now() + o.months * 30 * DAY, paymentId: payId, offerId: o.id };
      d.payments[payId] = { id: payId, clientId: u.id, psychId: o.psychId, amount: due, creditUsed, method: payment?.method || 'credit', methodLabel: label, status: 'held', refunded: 0, at: now(), kind: 'package', packageId: pkgId, ref: `••${String(nextNumber(d, 'payment')).slice(-4)}`, feeRate: 0, fee: 0, processing: 0 };
      capture(d, payId);
      u.client.credit -= creditUsed;
      o.status = 'accepted';
      o.respondedAt = now();
      notify(d, p.userId, 'offer', `${displayName(u)} accepted your package`, `${o.sessions} sessions · ${inr(total)} paid`, `/practice/clients/${u.id}`);
      return { packageId: pkgId };
    });
  },

  /* Payment methods */
  async setUpi({ upiId }) {
    return request((d) => {
      const u = myClient(d);
      if (upiId && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(upiId.trim())) fail('invalid_upi', 'Enter a UPI ID like name@okbank.', { field: 'upi' });
      u.client.upi = (upiId || '').trim();
      return userView(u);
    });
  },
  async addCard({ number, exp, cvv }) {
    return request((d) => {
      const u = myClient(d);
      const { save } = chargeMethod(u, { method: 'card', number, exp, cvv, save: true });
      if (u.client.cards.some((c) => c.last4 === save.card.last4)) fail('duplicate', 'This card is already saved.', { field: 'number' });
      u.client.cards.push(save.card);
      return userView(u);
    });
  },
  async removeCard({ id }) {
    return request((d) => {
      const u = myClient(d);
      u.client.cards = u.client.cards.filter((c) => c.id !== id);
      return userView(u);
    });
  },
  async setDefaultPay({ method }) {
    return request((d) => {
      const u = myClient(d);
      u.client.defaultPay = method;
      return userView(u);
    });
  },

  async exportData() {
    return request((d) => {
      const u = myClient(d);
      return {
        profile: userView(u),
        sessions: Object.values(d.sessions).filter((s) => s.clientId === u.id).map(({ psychNote, ...s }) => s),
        payments: Object.values(d.payments).filter((x) => x.clientId === u.id),
        checkins: d.checkins.filter((c) => c.clientId === u.id),
        messages: Object.values(d.threads).filter((t) => t.clientId === u.id),
        exportedAt: now(),
      };
    });
  },
};
