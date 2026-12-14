/*
 * Practitioner endpoints: onboarding & profile settings, review → live,
 * requests (accept / decline / suggest a time), calendar & blocks, clients,
 * session completion & notes, custom-package offers, invites, earnings, invoices.
 */
import { request, fail, uid, nextNumber } from './core';
import { now } from './clock';
import { HOUR, DAY, SECOND } from './units';
import { me, myPsych, notify, hk, findByEmail, findByPhone, phoneDigits, userView, checkPhone, EMAIL_RE } from './shared';
import { monthKey } from './seed';
import {
  publicPsych,
  openSlots,
  busyRanges,
  linkOf,
  feeRateFor,
  creditsLeft,
  displayName,
  fullName,
  faceOf,
  inr,
  isUpcoming,
  sessionEnd,
  netOf,
  refundFor,
  releasePackage,
  SUBSCRIPTION_PLANS,
  DEFAULT_SUBSCRIPTION_PLAN,
  subscriptionPlanKey,
  hasActiveSubscriptionPayment,
} from './derive';
import { capture, bookingNo, sessionView, invoiceNo } from './client';
import { addDays, addMonths, startOfDay, startOfMonth, startOfWeek, sameMonth, sameDay, dayLabel, timeShort, when as whenLabel, monShort, dateShort, MIN } from '../lib/dates';

export const STEPS = ['credentials', 'identity', 'pricing', 'fee', 'availability'];
const REGISTER = { 'A-12345': 'Riya A.', 'A-20481': 'Meera S.', 'B-33107': 'Nandini B.', 'A-31890': 'Arjun M.', 'N-55120': 'Farhan Q.', 'A-40112': 'Test Psychologist', 'A-55555': 'Demo Practitioner' };
const REG_FORMAT = /^[A-Z]-\d{5}$/;

export function checkRegister(number, name) {
  const n = (number || '').trim().toUpperCase();
  if (!n) return { state: 'empty' };
  if (!REG_FORMAT.test(n)) return { state: 'format' };
  const on = REGISTER[n];
  if (!on) return { state: 'unmatched', reason: 'This number isn’t on the register yet.' };
  const norm = (x) => x.toLowerCase().replace(/[^a-z]/g, '');
  if (norm(on) !== norm(name || '') && !norm(on).startsWith(norm(name || '').slice(0, 4))) return { state: 'unmatched', reason: 'The register lists this number under a different name.' };
  return { state: 'matched', registeredAs: on };
}

function stepComplete(p, key) {
  const c = p.credentials || {};
  switch (key) {
    case 'credentials':
      return !!c.type && (c.type === 'Counsellor' || ['matched', 'unmatched'].includes(c.regState)) && !!c.degree;
    case 'identity':
      return (p.quote || '').trim().length >= 10 && (p.approach || []).length > 0 && (p.bestWith || []).length > 0 && (p.inWords || '').trim().length >= 20 && !!p.video?.uploaded;
    case 'pricing':
      return p.price >= 300;
    case 'fee':
      return (
        !!p.feePlan &&
        (p.onboarding?.done || []).includes('fee') &&
        (p.status !== 'draft' || hasActiveSubscriptionPayment(p, now(), p.subscriptionPlan || DEFAULT_SUBSCRIPTION_PLAN))
      );
    case 'availability':
      return (p.hours || []).some((h) => h.on) && (!p.modes.includes('In-person') || !!p.clinic?.address);
    default:
      return false;
  }
}

function practiceView(d, p) {
  const u = d.users[p.userId];
  const done = STEPS.filter((k) => (p.onboarding ? (p.onboarding.done || []).includes(k) : true));
  return {
    ...p,
    user: userView(u),
    public: publicPsych(d, p),
    steps: STEPS.map((k) => ({ key: k, done: done.includes(k), complete: stepComplete(p, k) })),
    onboardingDone: done.length === STEPS.length,
    aboutDone: p.onboarding ? !!p.onboarding.aboutDone : true,
    reviewSecondsLeft: p.status === 'review' ? Math.max(0, Math.ceil((p.reviewEndsAt - now()) / SECOND)) : 0,
    bookingLink: `fitwell.in/${p.slug}`,
    requestCount: Object.values(d.sessions).filter((s) => s.psychId === p.id && s.status === 'requested').length,
    activeClients: (() => {
      const act = d.links.filter((l) => l.psychId === p.id && l.status === 'active');
      return { total: act.length, platform: act.filter((l) => l.source === 'platform').length, referral: act.filter((l) => l.source === 'referral').length, month: monShort(now()) };
    })(),
    unseenRequests: Object.values(d.sessions).filter((s) => s.psychId === p.id && s.status === 'requested' && !s.seenByPsych).length,
  };
}

function markStep(p, key) {
  if (!p.onboarding) return;
  if (!p.onboarding.done.includes(key)) p.onboarding.done.push(key);
}

const clientName = (d, id) => displayName(d.users[id]);

function requestView(d, s) {
  const c = d.users[s.clientId];
  const p = d.psychs[s.psychId];
  const pkg = s.plan?.packageId ? d.packages[s.plan.packageId] : null;
  const link = linkOf(d, s.psychId, s.clientId);
  const ranges = busyRanges(d, s.psychId, s.id);
  const clash = ranges.some(([a, b]) => s.start < b && a < s.start + 50 * MIN);
  const outside = (() => {
    const idx = (new Date(s.start).getDay() + 6) % 7;
    const h = p.hours[idx];
    const hr = new Date(s.start).getHours();
    return !h?.on || hr < h.start || hr >= h.end;
  })();
  const pay = s.paymentId ? d.payments[s.paymentId] : pkg ? d.payments[pkg.paymentId] : null;
  const name = displayName(c);
  return {
    ...sessionView(d, s, { role: 'practitioner' }),
    name,
    face: faceOf(c),
    source: link?.source || 'platform',
    returning: link && link.status === 'active',
    headline: pkg && s.status === 'requested' ? `${name} asked for a ${pkg.kind === 'custom' ? 'custom package' : `${pkg.sessions}-session pack`}` : s.mode === 'In-person' ? `${name} would like an in-person session` : `${name} would like to start with you`,
    pay: pkg ? `${pkg.kind === 'custom' ? 'Custom' : 'Fixed'} ${pkg.sessions}-pack · ${inr(pkg.total)} (${inr(pkg.each)} each)` : `Single session · ${inr(s.price)} (your price)`,
    amount: pay?.amount ?? 0,
    held: pay?.status === 'held',
    modeLine: `${s.mode}${s.request?.frequency && s.request.frequency !== 'Not sure yet' ? ` · ${s.request.frequency.toLowerCase()}` : ''}`,
    clash,
    outside,
    fee: 'No commission on this client — your subscription covers Fitwell access.',
    tags: [{ label: s.mode, tone: s.mode === 'In-person' ? 'accent' : 'brand' }, ...(pkg ? [{ label: pkg.kind === 'custom' ? 'Custom package' : 'Package', tone: 'lilac' }] : [])],
    summary: pkg ? `${pkg.kind === 'custom' ? 'Custom package' : 'Package'} · ${pkg.sessions} sessions · ${inr(pkg.total)}` : `Single session · ${dayLabel(s.start).split(' ')[0]} ${timeShort(s.start)}`,
  };
}

function monthlyActive(d, psychId, monthT) {
  const out = { platform: new Set(), referral: new Set() };
  Object.values(d.sessions).forEach((s) => {
    if (s.psychId !== psychId || !['completed', 'confirmed'].includes(s.status) || !sameMonth(s.start, monthT)) return;
    const l = linkOf(d, psychId, s.clientId);
    out[l?.source === 'referral' ? 'referral' : 'platform'].add(s.clientId);
  });
  return { platform: out.platform.size, referral: out.referral.size };
}

function earningsFor(d, p, monthT) {
  const pays = Object.values(d.payments).filter((x) => x.psychId === p.id && x.status !== 'held' && x.status !== 'released' && sameMonth(x.capturedAt || x.at, monthT));
  const byClient = {};
  pays.forEach((x) => {
    const l = linkOf(d, p.id, x.clientId);
    const c = d.users[x.clientId];
    const row = (byClient[x.clientId] = byClient[x.clientId] || {
      id: x.clientId,
      name: displayName(c),
      face: faceOf(c),
      source: l?.source || 'platform',
      collected: 0,
      fee: 0,
      processing: 0,
      net: 0,
      invoices: [],
      sessions: 0,
      packages: 0,
    });
    const collected = x.amount - x.refunded;
    row.collected += collected;
    row.fee += x.fee || 0;
    row.processing += x.processing || 0;
    row.net += netOf(x);
    if (x.invoiceNo) row.invoices.push(x.invoiceNo);
    if (x.kind === 'package') row.packages += 1;
    else row.sessions += 1;
  });
  const rows = Object.values(byClient).sort((a, b) => b.collected - a.collected);
  rows.forEach((r) => {
    r.plan = r.packages ? `${r.packages > 1 ? `${r.packages} packages` : 'Package'}${r.sessions ? ` + ${r.sessions} single` : ''}` : `${r.sessions} single session${r.sessions === 1 ? '' : 's'}`;
  });
  const sum = (k, src) => rows.filter((r) => !src || r.source === src).reduce((a, r) => a + r[k], 0);
  const subscriptionPlan = subscriptionPlanKey(p);
  const subscriptionDetails = SUBSCRIPTION_PLANS[subscriptionPlan];
  const subscription = Math.round(subscriptionDetails.amount / subscriptionDetails.months);
  const collected = sum('collected');
  const fee = sum('fee');
  const platformRevenue = sum('collected', 'platform');
  const payoutDate = addDays(addMonths(startOfMonth(monthT), 1), -1);
  return {
    month: startOfMonth(monthT),
    rows,
    collected,
    platformRevenue,
    referralRevenue: sum('collected', 'referral'),
    platformClients: rows.filter((r) => r.source === 'platform').length,
    referralClients: rows.filter((r) => r.source === 'referral').length,
    fee,
    subscription,
    processing: sum('processing'),
    net: sum('net'),
    subscriptionPlan,
    subscriptionPlanNext: p.subscriptionPlanNext || null,
    payoutDate,
    paidOut: payoutDate < now(),
    invoices: rows.reduce((a, r) => a + r.invoices.length, 0),
  };
}

const practitioner = (d) => me(d, 'practitioner');

export const practiceApi = {
  async me() {
    return request((d) => {
      hk(d);
      return practiceView(d, myPsych(d));
    });
  },

  async checkRegistration({ number, name }) {
    return request(() => checkRegister(number, name));
  },

  async saveAbout({ display, years, gender, languages, modes, address, photo }) {
    return request((d) => {
      const p = myPsych(d);
      if (!display?.trim()) fail('required', 'Enter the name clients should see.', { field: 'display' });
      const y = Number(String(years).replace(/\D/g, ''));
      if (!y && y !== 0) fail('required', 'Enter your years of practice.', { field: 'years' });
      if (y > 60) fail('invalid', 'Check the number of years.', { field: 'years' });
      if (!languages?.length) fail('required', 'Pick at least one language.', { field: 'languages' });
      if (!modes?.length) fail('required', 'Choose online, in-person or both.', { field: 'modes' });
      if (modes.includes('In-person') && !address?.trim()) fail('required', 'Add your clinic address for in-person sessions.', { field: 'address' });
      p.name = display.trim();
      p.first = display.trim().split(' ')[0];
      p.years = y;
      p.gender = gender;
      p.pronoun = gender === 'Man' ? 'his' : gender === 'Woman' ? 'her' : 'their';
      p.languages = languages;
      p.modes = modes;
      if (modes.includes('In-person')) p.clinic = { ...(p.clinic || { name: 'My clinic', floor: '', landmark: '' }), address: address.trim(), area: address.split(',').slice(-2).join(',').trim() };
      if (photo !== undefined) p.photo = photo;
      if (p.onboarding) p.onboarding.aboutDone = true;
      return practiceView(d, p);
    });
  },

  async saveCredentials({ type, regNumber, regName, degree, university, degreeFile, training }) {
    return request((d) => {
      const p = myPsych(d);
      if (!type) fail('required', 'Choose how you practise.', { field: 'type' });
      const counsellor = type === 'Counsellor';
      let reg = { state: 'self' };
      if (!counsellor) {
        reg = checkRegister(regNumber, regName);
        if (reg.state === 'empty') fail('required', `Enter your ${type === 'Psychiatrist' ? 'NMC' : 'RCI'} registration number.`, { field: 'regNumber' });
        if (reg.state === 'format') fail('format', 'Use the format A-12345.', { field: 'regNumber' });
        if (!regName?.trim()) fail('required', 'Enter your name exactly as registered.', { field: 'regName' });
      }
      if (!degree?.trim()) fail('required', 'Enter your highest qualification.', { field: 'degree' });
      const c = p.credentials || {};
      const regChanged = c.regNumber !== regNumber || c.regName !== regName || c.type !== type;
      p.credentials = {
        ...c,
        type,
        regNumber: counsellor ? '' : regNumber.trim().toUpperCase(),
        regName: counsellor ? '' : regName.trim(),
        regState: counsellor ? 'self' : reg.state,
        regCheckedAt: regChanged ? now() : c.regCheckedAt || now(),
        degree: degree.trim(),
        university: (university || '').trim(),
        degreeFile: degreeFile ?? c.degreeFile ?? null,
        degreeStatus: degreeFile && degreeFile !== c.degreeFile ? 'pending' : c.degreeStatus === 'verified' ? 'verified' : degreeFile || c.degreeFile ? 'pending' : 'none',
        training: training || c.training || [],
      };
      p.role = type;
      p.qualification = degree.split(',')[0].trim();
      markStep(p, 'credentials');
      return { practice: practiceView(d, p), reg };
    });
  },

  async saveIdentity({ quote, style, approach, bestWith, inWords, video, voice }) {
    return request((d) => {
      const p = myPsych(d);
      if (!quote || quote.trim().length < 10) fail('too_short', 'Write a one-liner of at least 10 characters.', { field: 'quote' });
      if (quote.length > 90) fail('too_long', 'Keep it under 90 characters.', { field: 'quote' });
      if (!approach?.length) fail('required', 'Pick at least one approach.', { field: 'approach' });
      if (!bestWith?.length) fail('required', 'Pick at least one client group.', { field: 'bestWith' });
      if (!inWords || inWords.trim().length < 20) fail('too_short', 'Add two or three sentences in your own words.', { field: 'inWords' });
      if (!(video || p.video)?.uploaded) fail('required', 'Add a video intro — it’s what clients watch first.', { field: 'video' });
      Object.assign(p, { quote: quote.trim(), style, approach, bestWith, inWords: inWords.trim() });
      if (video) p.video = video;
      if (voice) p.voice = voice;
      markStep(p, 'identity');
      return practiceView(d, p);
    });
  },

  async savePricing({ price, samePrice, packs, custom, sliding, policy }) {
    return request((d) => {
      const p = myPsych(d);
      const rate = Number(price);
      if (!rate || rate < 300) fail('too_low', 'Set a price of at least ₹300 per session.', { field: 'price' });
      if (rate > 20000) fail('too_high', 'That price looks too high — check the number.', { field: 'price' });
      (packs || []).forEach((k, i) => {
        if (!k.on) return;
        if (!k.total) fail('required', `Enter a price for the ${k.sessions}-session pack.`, { field: `pack${i}` });
        if (k.total > rate * k.sessions) fail('pack_dearer', `The ${k.sessions}-session pack costs more than ${k.sessions} single sessions.`, { field: `pack${i}` });
      });
      if (custom?.on) {
        if (!(custom.min >= 2 && custom.min <= 12)) fail('invalid', 'Minimum sessions should be between 2 and 12.', { field: 'customMin' });
        if (!(custom.maxDiscount >= 0 && custom.maxDiscount <= 50)) fail('invalid', 'Maximum discount should be between 0% and 50%.', { field: 'customDiscount' });
      }
      const priceChanged = p.price !== rate;
      Object.assign(p, { price: rate, samePrice, packs, custom, sliding, policy });
      markStep(p, 'pricing');
      return { practice: practiceView(d, p), priceChanged };
    });
  },

  async saveFeePlan({ plan }) {
    return request((d) => {
      const p = myPsych(d);
      if (!Object.hasOwn(SUBSCRIPTION_PLANS, plan)) fail('invalid', 'Choose a billing term.');
      const live = p.status === 'live';
      let effective = 'now';
      const current = subscriptionPlanKey(p);
      if (live && current !== plan) {
        p.subscriptionPlanNext = plan;
        effective = dateShort(addMonths(startOfMonth(now()), 1));
      } else {
        p.subscriptionPlan = plan;
        p.subscriptionPlanNext = null;
      }
      p.feePlan = 'subscription';
      p.feePlanNext = null;
      markStep(p, 'fee');
      return { practice: practiceView(d, p), effective };
    });
  },

  async recordSubscriptionPayment() {
    return request((d) => {
      const p = myPsych(d);
      const planKey = p.subscriptionPlanNext || subscriptionPlanKey(p);
      const plan = SUBSCRIPTION_PLANS[planKey];
      if (!plan) fail('plan_required', 'Choose a subscription plan before continuing.');
      const effectiveAt = p.subscriptionPlanNext ? startOfMonth(addMonths(now(), 1)) : startOfMonth(now());
      p.subscriptionPayments ||= [];
      const existing = p.subscriptionPayments.find(
        (payment) => (payment.plan || DEFAULT_SUBSCRIPTION_PLAN) === planKey && payment.amount === plan.amount && payment.effectiveAt === effectiveAt,
      );
      if (existing) {
        p.subscriptionPlan = planKey;
        p.subscriptionPlanNext = null;
        p.feePlan = 'subscription';
        p.feePlanNext = null;
        return existing;
      }
      const payment = {
        id: uid('subpay'),
        reference: `SUB-${String(nextNumber(d, 'subscription-payment')).padStart(6, '0')}`,
        amount: plan.amount,
        plan: planKey,
        months: plan.months,
        at: now(),
        effectiveAt,
        status: 'simulated',
      };
      p.subscriptionPayments.push(payment);
      p.subscriptionPlan = planKey;
      p.subscriptionPlanNext = null;
      p.feePlan = 'subscription';
      p.feePlanNext = null;
      return payment;
    });
  },

  async cancelFeePlanChange() {
    return request((d) => {
      const p = myPsych(d);
      p.subscriptionPlanNext = null;
      p.feePlanNext = null;
      return practiceView(d, p);
    });
  },

  async saveAvailability({ modes, clinic, hours, share, intake }) {
    return request((d) => {
      const p = myPsych(d);
      if (!modes?.length) fail('required', 'Choose online, in-person or both.', { field: 'modes' });
      if (modes.includes('In-person')) {
        if (!clinic?.name?.trim()) fail('required', 'Add your clinic name.', { field: 'clinicName' });
        if (!clinic?.address?.trim()) fail('required', 'Add the clinic address.', { field: 'clinicAddress' });
      }
      if (!hours.some((h) => h.on)) fail('required', 'Open at least one day.', { field: 'hours' });
      hours.forEach((h, i) => {
        if (h.on && h.end <= h.start) fail('invalid', `${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}: the end time must be after the start.`, { field: 'hours' });
        if (h.on && !modes.includes('In-person') && h.mode !== 'Online') h.mode = 'Online';
        if (h.on && !modes.includes('Online') && h.mode !== 'In-person') h.mode = 'In-person';
      });
      p.modes = modes;
      if (modes.includes('In-person')) p.clinic = { ...clinic, area: clinic.address.split(',').slice(-2).join(',').replace(/\d{6}/, '').trim() };
      p.hours = hours;
      if (share) p.share = share;
      if (intake) p.intake = { ...p.intake, ...intake };
      markStep(p, 'availability');
      return practiceView(d, p);
    });
  },

  async setCalendarSync({ on }) {
    return request((d) => {
      const p = myPsych(d);
      p.gcal = on ? { connectedAt: now(), email: d.users[p.userId]?.email } : null;
      return practiceView(d, p);
    });
  },

  async setPaused({ paused }) {
    return request((d) => {
      const p = myPsych(d);
      p.intake = { ...p.intake, paused };
      return practiceView(d, p);
    });
  },

  async markStepDone({ key }) {
    return request((d) => {
      const p = myPsych(d);
      markStep(p, key);
      return practiceView(d, p);
    });
  },

  async submitForReview() {
    return request((d) => {
      const p = myPsych(d);
      const missing = STEPS.filter((k) => !stepComplete(p, k));
      if (missing.length) fail('incomplete', `Finish these first: ${missing.join(', ')}.`, { missing });
      if (p.status === 'live') return practiceView(d, p);
      STEPS.forEach((k) => markStep(p, k));
      p.status = 'review';
      p.submittedAt = now();
      p.reviewEndsAt = now() + 20 * SECOND; // Real reviews take ~2 working days; shortened for the demo.
      return practiceView(d, p);
    });
  },

  async setBank({ holder, account, ifsc }) {
    return request((d) => {
      const p = myPsych(d);
      if (!holder?.trim()) fail('required', 'Enter the account holder’s name.', { field: 'holder' });
      if (!/^\d{9,18}$/.test(String(account || '').replace(/\s/g, ''))) fail('invalid', 'Enter a valid account number (9–18 digits).', { field: 'account' });
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(ifsc || '')) fail('invalid', 'Enter a valid IFSC, like HDFC0001234.', { field: 'ifsc' });
      p.bank = { name: `${ifsc.slice(0, 4).toUpperCase()} Bank`, last4: String(account).slice(-4), holder: holder.trim(), ifsc: ifsc.toUpperCase() };
      return practiceView(d, p);
    });
  },

  /* Dashboard */
  async dashboard() {
    return request((d) => {
      hk(d);
      const p = myPsych(d);
      const t = now();
      const months = [5, 4, 3, 2, 1, 0].map((k) => addMonths(startOfMonth(t), -k));
      const chart = months.map((m) => ({ month: monShort(m), ...monthlyActive(d, p.id, m) }));
      const earningsChart = months.map((m) => {
        const earnings = earningsFor(d, p, m);
        return { month: monShort(m), income: earnings.net, subscription: earnings.subscription };
      });
      const links = d.links.filter((l) => l.psychId === p.id);
      const newPlatform = links.filter((l) => l.source === 'platform' && sameMonth(l.since, t) && l.status !== 'declined');
      const lastMonthPlatform = links.filter((l) => l.source === 'platform' && sameMonth(l.since, addMonths(startOfMonth(t), -1))).length;
      const referralsActive = links.filter((l) => l.source === 'referral' && l.status === 'active').length;
      const earn = earningsFor(d, p, t);
      const requests = Object.values(d.sessions).filter((s) => s.psychId === p.id && s.status === 'requested');
      const customRequests = requests.filter((s) => s.plan?.packageId && d.packages[s.plan.packageId]?.kind === 'custom').length;
      const stats = p.stats[monthKey(t)] || { views: 0, plays: 0 };
      const monthSessions = Object.values(d.sessions).filter((s) => s.psychId === p.id && sameMonth(s.requestedAt || s.start, t));
      const firstSessions = links.filter((l) => l.source === 'platform' && Object.values(d.sessions).some((s) => s.psychId === p.id && s.clientId === l.clientId && s.status === 'completed' && sameMonth(s.start, t))).length;
      const returning = links.filter((l) => Object.values(d.sessions).filter((s) => s.psychId === p.id && s.clientId === l.clientId && ['completed', 'confirmed'].includes(s.status)).length >= 2 && l.source === 'platform').length;
      const today = Object.values(d.sessions)
        .filter((s) => s.psychId === p.id && sameDay(s.start, t) && ['confirmed', 'completed', 'requested'].includes(s.status))
        .sort((a, b) => a.start - b.start)
        .map((s) => ({ ...sessionView(d, s, { role: 'practitioner' }), source: linkOf(d, p.id, s.clientId)?.source || 'platform' }));
      const openToday = openSlots(d, p.id, { from: startOfDay(t), days: 1, ignoreNotice: true }).slice(0, 3);
      const recentCheckins = d.checkins.filter((c) => c.psychId === p.id && t - c.at < 90 * DAY);
      const avg = (k) => (recentCheckins.length ? recentCheckins.reduce((a, c) => a + c[k], 0) / recentCheckins.length : 0);
      const matchedYes = recentCheckins.filter((c) => c.matched === 'Yes' || c.matched === 'Mostly').length;
      const hour = new Date(t).getHours();
      return {
        practice: practiceView(d, p),
        greeting: hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening',
        kpis: {
          newPlatform: newPlatform.length,
          newPlatformDelta: newPlatform.length - lastMonthPlatform,
          referrals: referralsActive,
          subscription: earn.subscription,
          platformRevenue: earn.platformRevenue,
          requests: requests.length,
          customRequests,
        },
        chart,
        earningsChart,
        funnel: [
          { label: 'Profile views', value: stats.views },
          { label: 'Video intro plays', value: stats.plays },
          { label: 'Requests', value: monthSessions.filter((s) => s.request).length },
          { label: 'First sessions', value: firstSessions, accent: true },
          { label: 'Booked a second session', value: returning, accent: true },
        ],
        today,
        openToday,
        checkins: {
          count: recentCheckins.length,
          matched: `${matchedYes} / ${recentCheckins.length || 0}`,
          understood: recentCheckins.length ? `${avg('understood').toFixed(1)} / 5` : '—',
          feel: recentCheckins.length ? (avg('feel') >= 66 ? 'Warm' : avg('feel') >= 40 ? 'Balanced' : 'Reserved') : '—',
          feelCaption: recentCheckins.length ? (avg('feel') >= 66 ? 'mostly “personal”' : 'mixed') : 'no check-ins yet',
        },
      };
    });
  },

  /* Requests */
  async requests() {
    return request((d) => {
      hk(d);
      const p = myPsych(d);
      const all = Object.values(d.sessions).filter((s) => s.psychId === p.id && (s.request || s.status === 'requested'));
      const view = (s) => requestView(d, s);
      return {
        new: all.filter((s) => s.status === 'requested').sort((a, b) => b.requestedAt - a.requestedAt).map(view),
        accepted: all.filter((s) => s.confirmedAt && ['confirmed', 'completed'].includes(s.status) && now() - s.confirmedAt < 30 * DAY).sort((a, b) => b.confirmedAt - a.confirmedAt).map(view),
        declined: all.filter((s) => ['declined', 'expired'].includes(s.status) || (s.status === 'cancelled' && s.requestedAt && !s.confirmedAt)).sort((a, b) => b.requestedAt - a.requestedAt).map(view),
      };
    });
  },

  async markSeen({ id }) {
    return request((d) => {
      const p = myPsych(d);
      const s = d.sessions[id];
      if (s && s.psychId === p.id) s.seenByPsych = true;
      return true;
    }, { fast: true });
  },

  async accept({ id }) {
    return request((d) => {
      hk(d);
      const p = myPsych(d);
      const s = d.sessions[id];
      if (!s || s.psychId !== p.id) fail('not_found', 'Request not found.');
      if (s.status !== 'requested') fail('stale', s.status === 'cancelled' ? 'The client withdrew this request.' : 'This request was already handled.');
      if (s.proposal) fail('waiting', 'You suggested another time — waiting for the client to reply.');
      const ranges = busyRanges(d, p.id, s.id);
      if (ranges.some(([a, b]) => s.start < b && a < s.start + 50 * MIN)) fail('clash', 'This time now clashes with another session or block. Suggest another time instead.');
      s.status = 'confirmed';
      s.no = bookingNo(d, s.start);
      s.confirmedAt = now();
      s.seenByPsych = true;
      s.history.push({ at: now(), text: 'Accepted' });
      const link = linkOf(d, p.id, s.clientId);
      if (link) {
        if (link.status === 'pending') link.since = now();
        link.status = 'active';
      }
      if (s.paymentId) capture(d, s.paymentId);
      const pkg = s.plan?.packageId && d.packages[s.plan.packageId];
      if (pkg?.status === 'requested') {
        pkg.status = 'active';
        pkg.validUntil = now() + (pkg.weeks || 12) * 7 * DAY;
        capture(d, pkg.paymentId);
      }
      const inPerson = s.mode === 'In-person';
      notify(d, s.clientId, 'confirmed', `${p.first} confirmed your ${inPerson ? 'in-person ' : ''}session`, `${whenLabel(s.start)} · booking ${s.no}${inPerson ? ' · address & contact now in Sessions' : ''}`, `/sessions/${s.id}`);
      return requestView(d, s);
    });
  },

  async decline({ id, reason }) {
    return request((d) => {
      const p = myPsych(d);
      const s = d.sessions[id];
      if (!s || s.psychId !== p.id) fail('not_found', 'Request not found.');
      if (s.status !== 'requested') fail('stale', 'This request was already handled.');
      s.status = 'declined';
      s.declineReason = reason || '';
      s.seenByPsych = true;
      s.history.push({ at: now(), text: 'Declined' });
      refundFor(d, s, 1);
      releasePackage(d, s, true);
      const link = linkOf(d, p.id, s.clientId);
      const others = Object.values(d.sessions).some((x) => x.id !== s.id && x.clientId === s.clientId && x.psychId === p.id && ['confirmed', 'completed'].includes(x.status));
      if (link && !others) link.status = 'declined';
      notify(d, s.clientId, 'declined', `${p.first} can’t take this request`, 'Your payment hold was released in full. Here are other psychologists who fit.', `/sessions/${s.id}`);
      return requestView(d, s);
    });
  },

  async propose({ id, start, mode }) {
    return request((d) => {
      const p = myPsych(d);
      const s = d.sessions[id];
      if (!s || s.psychId !== p.id) fail('not_found', 'Request not found.');
      if (s.status !== 'requested') fail('stale', 'This request was already handled.');
      if (!start || start < now() + HOUR) fail('too_soon', 'Suggest a time at least an hour from now.', { field: 'slot' });
      const free = openSlots(d, p.id, { from: startOfDay(start), days: 1, ignoreNotice: true, exceptSessionId: s.id }).some((x) => x.start === start);
      if (!free) fail('slot_taken', 'That time isn’t open in your calendar.', { field: 'slot' });
      s.proposal = { start, mode: mode || s.mode, at: now() };
      s.seenByPsych = true;
      s.history.push({ at: now(), text: `Suggested ${whenLabel(start)}` });
      notify(d, s.clientId, 'proposal', `${p.first} suggested another time`, `${whenLabel(start)} instead of ${whenLabel(s.start)} — accept or decline in Sessions.`, `/sessions/${s.id}`);
      return requestView(d, s);
    });
  },

  async mySlots({ from, days = 7, exceptSessionId }) {
    return request((d) => {
      const p = myPsych(d);
      return { slots: openSlots(d, p.id, { from, days, ignoreNotice: true, exceptSessionId }) };
    });
  },

  /* Calendar */
  async calendar({ weekStart }) {
    return request((d) => {
      hk(d);
      const p = myPsych(d);
      const ws = startOfWeek(weekStart || now());
      const we = addDays(ws, 7);
      const sessions = Object.values(d.sessions)
        .filter((s) => s.psychId === p.id && s.start >= ws && s.start < we && ['requested', 'confirmed', 'completed'].includes(s.status))
        .map((s) => ({ ...sessionView(d, s, { role: 'practitioner' }), source: linkOf(d, p.id, s.clientId)?.source || 'platform' }));
      const blocks = [];
      d.blocks
        .filter((b) => b.psychId === p.id)
        .forEach((b) => {
          if (b.repeat === 'weekly') {
            for (let k = -10; k < 60; k += 1) {
              const st = b.start + k * 7 * DAY;
              if (st >= ws && st < we) blocks.push({ ...b, start: st, end: b.end + k * 7 * DAY });
            }
          } else if (b.start >= ws && b.start < we) blocks.push(b);
        });
      const open = openSlots(d, p.id, { from: ws, days: 7, ignoreNotice: true });
      const booked = sessions.filter((s) => s.status !== 'requested');
      const nextInPerson = Object.values(d.sessions)
        .filter((s) => s.psychId === p.id && s.status === 'confirmed' && s.mode === 'In-person' && s.start > now())
        .sort((a, b) => a.start - b.start)[0];
      return {
        weekStart: ws,
        hours: p.hours,
        modes: p.modes,
        gcal: p.gcal || null,
        clinic: p.clinic,
        intake: p.intake,
        sessions,
        blocks,
        open,
        summary: {
          booked: booked.length,
          online: booked.filter((s) => s.mode === 'Online').length,
          inPerson: booked.filter((s) => s.mode === 'In-person').length,
          open: open.length,
          openOnline: open.filter((s) => s.mode !== 'In-person').length,
          openInPerson: open.filter((s) => s.mode !== 'Online').length,
          nextInPerson: nextInPerson ? { start: nextInPerson.start, name: clientName(d, nextInPerson.clientId), no: nextInPerson.no } : null,
        },
      };
    });
  },

  async block({ start, hours, label, repeat }) {
    return request((d) => {
      const p = myPsych(d);
      const end = start + (Number(hours) || 1) * HOUR;
      if (!start || end <= start) fail('invalid', 'Choose a valid time range.');
      const clash = Object.values(d.sessions).find((s) => s.psychId === p.id && ['confirmed', 'requested'].includes(s.status) && s.start < end && sessionEnd(s) > start);
      if (clash) fail('clash', `You have ${clientName(d, clash.clientId)} at ${timeShort(clash.start)}. Move or cancel that session first.`);
      const b = { id: uid('b'), psychId: p.id, start, end, label: (label || 'Blocked').trim(), repeat: repeat ? 'weekly' : null };
      d.blocks.push(b);
      return b;
    });
  },

  async unblock({ id }) {
    return request((d) => {
      const p = myPsych(d);
      d.blocks = d.blocks.filter((b) => !(b.id === id && b.psychId === p.id));
      return true;
    });
  },

  async complete({ id, note }) {
    return request((d) => {
      const p = myPsych(d);
      const s = d.sessions[id];
      if (!s || s.psychId !== p.id) fail('not_found', 'Session not found.');
      if (s.status !== 'confirmed') fail('stale', 'Only confirmed sessions can be marked complete.');
      if (s.start > now()) fail('too_early', 'You can mark a session complete once it has started.');
      s.status = 'completed';
      s.completedAt = now();
      if (note !== undefined) s.psychNote = note;
      s.history.push({ at: now(), text: 'Marked complete' });
      const first = !Object.values(d.sessions).some((x) => x.id !== s.id && x.psychId === p.id && x.clientId === s.clientId && x.status === 'completed');
      notify(d, s.clientId, 'checkin_due', first ? `How did your first session with ${p.first} feel?` : `Session with ${p.first} done`, first ? '1-minute fit check-in · private to you' : 'Your receipt is in Sessions.', first ? `/check-in/${s.id}` : `/sessions/${s.id}`);
      return sessionView(d, s, { role: 'practitioner' });
    });
  },

  async saveSessionNote({ id, note }) {
    return request((d) => {
      const p = myPsych(d);
      const s = d.sessions[id];
      if (!s || s.psychId !== p.id) fail('not_found', 'Session not found.');
      s.psychNote = note || '';
      return true;
    });
  },

  /* Clients */
  async clients() {
    return request((d) => {
      hk(d);
      const p = myPsych(d);
      const t = now();
      const rows = d.links
        .filter((l) => l.psychId === p.id && l.status !== 'declined')
        .map((l) => {
          const c = d.users[l.clientId];
          const mine = Object.values(d.sessions).filter((s) => s.psychId === p.id && s.clientId === l.clientId);
          const next = mine.filter((s) => isUpcoming(s)).sort((a, b) => a.start - b.start)[0];
          const last = mine.filter((s) => ['completed', 'confirmed'].includes(s.status)).sort((a, b) => b.start - a.start)[0];
          const pkg = Object.values(d.packages).filter((k) => k.psychId === p.id && k.clientId === l.clientId && ['active', 'requested'].includes(k.status)).sort((a, b) => b.createdAt - a.createdAt)[0];
          const pays = Object.values(d.payments).filter((x) => x.psychId === p.id && x.clientId === l.clientId && !['held', 'released'].includes(x.status));
          const monthPays = pays.filter((x) => sameMonth(x.capturedAt || x.at, t));
          const monthCount = mine.filter((s) => ['completed', 'confirmed'].includes(s.status) && sameMonth(s.start, t)).length;
          return {
            id: l.clientId,
            name: displayName(c),
            face: faceOf(c),
            source: l.source,
            status: l.status,
            since: l.since,
            mode: (next || last)?.mode || 'Online',
            plan: pkg ? `${pkg.kind === 'pack' ? `${pkg.sessions}-session pack` : `Custom ${pkg.sessions}-pack`} · ${inr(pkg.total)}` : 'Single sessions',
            planMeta: pkg ? null : `${inr(p.price)} each · ${monthCount} this month`,
            used: pkg && pkg.status === 'active' ? [pkg.used, pkg.sessions] : null,
            packages: !!pkg,
            next: next ? next.start : null,
            nextStatus: next?.status || null,
            collectedThisMonth: monthPays.reduce((a, x) => a + x.amount - x.refunded, 0),
            fee: monthPays.reduce((a, x) => a + (x.fee || 0), 0),
            invoices: pays.length,
            lastInvoice: pays.sort((a, b) => b.at - a.at)[0]?.invoiceNo || null,
          };
        })
        .sort((a, b) => (a.status === 'ended') - (b.status === 'ended') || (a.next || Infinity) - (b.next || Infinity));
      const earn = earningsFor(d, p, t);
      return {
        rows,
        invites: d.invites.filter((i) => i.psychId === p.id && i.status === 'pending'),
        totals: { platform: rows.filter((r) => r.source === 'platform' && r.status !== 'ended').length, referral: rows.filter((r) => r.source === 'referral' && r.status !== 'ended').length, platformRevenue: earn.platformRevenue, referralRevenue: earn.referralRevenue, fee: earn.fee, net: earn.net, collected: earn.collected },
        bookingLink: `fitwell.in/${p.slug}`,
        price: p.price,
      };
    });
  },

  async client(clientId) {
    return request((d) => {
      hk(d);
      const p = myPsych(d);
      const l = linkOf(d, p.id, clientId);
      if (!l) fail('not_found', 'This client isn’t connected to your practice.');
      const c = d.users[clientId];
      const sessions = Object.values(d.sessions)
        .filter((s) => s.psychId === p.id && s.clientId === clientId)
        .sort((a, b) => a.start - b.start)
        .map((s) => sessionView(d, s, { role: 'practitioner' }));
      const pays = Object.values(d.payments)
        .filter((x) => x.psychId === p.id && x.clientId === clientId && x.status !== 'released')
        .sort((a, b) => b.at - a.at);
      const pkg = Object.values(d.packages).filter((k) => k.psychId === p.id && k.clientId === clientId && ['active', 'requested'].includes(k.status)).sort((a, b) => b.createdAt - a.createdAt)[0];
      const first = sessions.find((s) => s.request);
      const age = c?.client?.dob ? Math.floor((now() - new Date(c.client.dob).getTime()) / (365.25 * DAY)) : null;
      const paid = pays.filter((x) => x.status !== 'held').reduce((a, x) => a + x.amount - x.refunded, 0);
      const fees = pays.reduce((a, x) => a + (x.fee || 0), 0);
      const offer = Object.values(d.offers).filter((o) => o.psychId === p.id && o.clientId === clientId).sort((a, b) => b.at - a.at)[0] || null;
      const shared = d.checkins.filter((ci) => ci.psychId === p.id && ci.clientId === clientId && ci.shareName);
      return {
        id: clientId,
        name: displayName(c),
        fullName: fullName(c),
        face: faceOf(c),
        meta: [age ? `${age}` : null, c?.client?.filters?.languages?.join(', '), c?.client?.city].filter(Boolean).join(' · '),
        source: l.source,
        status: l.status,
        since: l.since,
        regular: l.regular,
        notes: l.notes || '',
        sessions,
        invoices: pays.map((x) => ({ no: x.invoiceNo, amount: x.amount - x.refunded, status: x.status, at: x.capturedAt || x.at, kind: x.kind, method: x.methodLabel, id: x.id })),
        pkg: pkg ? { ...pkg, left: creditsLeft(pkg) } : null,
        paid,
        fees,
        feeRate: feeRateFor(d, p.id, clientId),
        shared: first?.request || null,
        offer,
        price: p.price,
        customRules: p.custom,
        mode: sessions.at(-1)?.mode || 'Online',
        sharedCheckins: shared,
        threadId: Object.values(d.threads).find((t) => t.psychId === p.id && t.clientId === clientId)?.id || null,
        monthSessions: sessions.filter((s) => ['completed', 'confirmed'].includes(s.status) && sameMonth(s.start, now())),
      };
    });
  },

  async saveClientNotes({ clientId, notes }) {
    return request((d) => {
      const p = myPsych(d);
      const l = linkOf(d, p.id, clientId);
      if (!l) fail('not_found', 'Client not found.');
      if ((notes || '').length > 5000) fail('too_long', 'Notes are limited to 5,000 characters.');
      l.notes = notes;
      l.notesAt = now();
      return { at: l.notesAt };
    });
  },

  async sendOffer({ clientId, sessions, each, months }) {
    return request((d) => {
      const p = myPsych(d);
      const l = linkOf(d, p.id, clientId);
      if (!l || l.status !== 'active') fail('not_active', 'You can only offer packages to active clients.');
      if (!(sessions >= 2 && sessions <= 12)) fail('invalid', 'Offer between 2 and 12 sessions.', { field: 'sessions' });
      if (!each || each < 300) fail('invalid', 'Set a price of at least ₹300 per session.', { field: 'each' });
      if (each > p.price) fail('invalid', `That’s more than your single-session price (${inr(p.price)}).`, { field: 'each' });
      if (Object.values(d.offers).some((o) => o.psychId === p.id && o.clientId === clientId && o.status === 'sent')) fail('exists', 'You already have an offer waiting for this client.');
      const o = { id: uid('of'), psychId: p.id, clientId, sessions, each, months, status: 'sent', at: now() };
      d.offers[o.id] = o;
      notify(d, clientId, 'offer', `${p.first} offered you a package`, `${sessions} sessions at ${inr(each)} each · ${inr(sessions * each)} total — saves ${inr(Math.max(0, sessions * p.price - sessions * each))}`, '/sessions?tab=Offers');
      return o;
    });
  },

  async withdrawOffer({ id }) {
    return request((d) => {
      const p = myPsych(d);
      const o = d.offers[id];
      if (!o || o.psychId !== p.id || o.status !== 'sent') fail('not_found', 'This offer can’t be withdrawn.');
      o.status = 'withdrawn';
      return o;
    });
  },

  async invite({ name, contact }) {
    return request((d) => {
      const p = myPsych(d);
      if (!name?.trim()) fail('required', 'Enter the client’s name.', { field: 'name' });
      if (!contact?.trim()) fail('required', 'Enter their email or mobile number.', { field: 'contact' });
      const isEmail = contact.includes('@');
      if (isEmail && !EMAIL_RE.test(contact.trim())) fail('invalid_email', 'Enter a valid email address.', { field: 'contact' });
      if (!isEmail) checkPhone(contact, 'contact');
      const u = isEmail ? findByEmail(d, contact) : findByPhone(d, contact);
      if (u && u.role !== 'client') fail('not_client', 'This contact belongs to a psychologist account.', { field: 'contact' });
      if (u) {
        const l = linkOf(d, p.id, u.id);
        if (l && l.status === 'active') fail('exists', `${displayName(u)} is already your client.`, { field: 'contact' });
        if (l) {
          l.status = 'active';
          l.source = 'referral';
        } else d.links.push({ id: uid('l'), psychId: p.id, clientId: u.id, source: 'referral', since: now(), status: 'active', regular: null });
        notify(d, u.id, 'invite', `${p.first} added you as a client`, 'Book, pay and message through Fitwell. No commission on your sessions.', `/psychologist/${p.id}?ref=${p.slug}`);
        return { linked: true, name: displayName(u) };
      }
      if (d.invites.some((i) => i.psychId === p.id && i.status === 'pending' && i.contact.toLowerCase() === contact.trim().toLowerCase())) fail('exists', 'You’ve already invited this person.', { field: 'contact' });
      d.invites.push({ id: uid('inv'), psychId: p.id, name: name.trim(), contact: contact.trim(), status: 'pending', at: now() });
      return { linked: false, name: name.trim() };
    });
  },

  async cancelInvite({ id }) {
    return request((d) => {
      const p = myPsych(d);
      const i = d.invites.find((x) => x.id === id && x.psychId === p.id);
      if (i) i.status = 'cancelled';
      return true;
    });
  },

  /* Earnings */
  async earnings({ month }) {
    return request((d) => {
      const p = myPsych(d);
      const firstPay = Object.values(d.payments).filter((x) => x.psychId === p.id).reduce((a, x) => Math.min(a, x.at), now());
      const months = [];
      for (let m = startOfMonth(now()); m >= startOfMonth(firstPay); m = addMonths(m, -1)) months.push(m);
      const e = earningsFor(d, p, month || now());
      const invoices = Object.values(d.payments)
        .filter((x) => x.psychId === p.id && x.invoiceNo && sameMonth(x.capturedAt || x.at, month || now()))
        .sort((a, b) => b.at - a.at)
        .map((x) => ({ no: x.invoiceNo, clientId: x.clientId, name: clientName(d, x.clientId), face: faceOf(d.users[x.clientId]), amount: x.amount - x.refunded, at: x.capturedAt || x.at, status: x.status, kind: x.kind }));
      return { ...e, months: months.length ? months : [startOfMonth(now())], invoicesList: invoices, feePlan: 'subscription', bank: p.bank };
    });
  },

  async invoice({ no }) {
    return request((d) => {
      const p = myPsych(d);
      const pay = Object.values(d.payments).find((x) => x.invoiceNo === no && x.psychId === p.id);
      if (!pay) fail('not_found', 'Invoice not found.');
      return invoiceView(d, pay, p);
    });
  },

  async clientInvoices({ clientId }) {
    return request((d) => {
      const p = myPsych(d);
      return Object.values(d.payments)
        .filter((x) => x.psychId === p.id && x.invoiceNo && (!clientId || x.clientId === clientId))
        .sort((a, b) => b.at - a.at)
        .map((x) => ({ no: x.invoiceNo, clientId: x.clientId, name: clientName(d, x.clientId), face: faceOf(d.users[x.clientId]), amount: x.amount - x.refunded, at: x.capturedAt || x.at, status: x.status, kind: x.kind }));
    });
  },

  async sendInvoice({ no }) {
    return request((d) => {
      const p = myPsych(d);
      const pay = Object.values(d.payments).find((x) => x.invoiceNo === no && x.psychId === p.id);
      if (!pay) fail('not_found', 'Invoice not found.');
      let t = Object.values(d.threads).find((x) => x.psychId === p.id && x.clientId === pay.clientId);
      if (!t) {
        t = { id: uid('t'), psychId: p.id, clientId: pay.clientId, messages: [] };
        d.threads[t.id] = t;
      }
      t.messages.push({ id: uid('m'), from: p.userId, text: `Here’s your invoice ${pay.invoiceNo} for ${inr(pay.amount - pay.refunded)}. You’ll also find it in Sessions → Receipts.`, at: now(), readBy: [p.userId], attachment: { type: 'invoice', no: pay.invoiceNo, paymentId: pay.id } });
      notify(d, pay.clientId, 'invoice', `${p.first} sent you invoice ${pay.invoiceNo}`, inr(pay.amount - pay.refunded), `/receipts/${pay.id}`);
      pay.sentAt = now();
      return { sentAt: pay.sentAt };
    });
  },
};

export function invoiceView(d, pay, p) {
  const c = d.users[pay.clientId];
  const s = pay.sessionId ? d.sessions[pay.sessionId] : null;
  const pkg = pay.packageId ? d.packages[pay.packageId] : null;
  const link = linkOf(d, p.id, pay.clientId);
  const line = pkg
    ? { title: `${pkg.kind === 'pack' ? `${pkg.sessions}-session pack` : `Custom ${pkg.sessions}-session package`}`, meta: `${inr(pkg.each)} per session · valid until ${pkg.validUntil ? dateShort(pkg.validUntil) : '—'}`, qty: 1, rate: pay.amount + (pay.creditUsed || 0), amount: pay.amount + (pay.creditUsed || 0) }
    : { title: 'Individual therapy session', meta: s ? `${s.mode} · 50 min · ${whenLabel(s.start)}` : '50 min', qty: 1, rate: pay.amount + (pay.creditUsed || 0), amount: pay.amount + (pay.creditUsed || 0) };
  return {
    no: pay.invoiceNo,
    paymentId: pay.id,
    at: pay.capturedAt || pay.at,
    status: pay.status,
    method: pay.methodLabel,
    ref: pay.ref,
    booking: s?.no || null,
    line,
    creditUsed: pay.creditUsed || 0,
    refunded: pay.refunded,
    total: pay.amount - pay.refunded,
    fee: pay.fee || 0,
    feeRate: pay.feeRate || 0,
    processing: pay.processing || 0,
    net: netOf(pay),
    source: link?.source || 'platform',
    sentAt: pay.sentAt || null,
    client: { id: pay.clientId, name: displayName(c), full: fullName(c), city: c?.client?.city || '', since: link?.since },
    practitioner: { name: p.name, fullName: p.fullName, role: p.role, clinic: p.clinic, email: d.users[p.userId]?.email, phone: d.users[p.userId]?.phone, bank: p.bank },
    payoutDate: addDays(addMonths(startOfMonth(pay.capturedAt || pay.at), 1), -1),
  };
}

export { phoneDigits };
