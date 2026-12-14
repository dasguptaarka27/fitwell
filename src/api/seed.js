/*
 * Seed data for the mock backend. Content comes from the Hi-Fi v2 frames in
 * Figma; every date is generated relative to "now" so the demo always looks
 * current. Demo accounts all use the password `fitwell123`.
 */
import { now } from './clock';
import { DAY, HOUR, atHour, startOfDay, addDays, startOfMonth } from '../lib/dates';

export const DEMO_PASSWORD = 'fitwell123';

/* ── Helpers ────────────────────────────────────────────────────────────── */
const nextDow = (from, dowIdx, hour) => {
  let t = atHour(from, hour);
  while (new Date(t).getDay() !== dowIdx || t <= from) t = atHour(addDays(t, 1), hour);
  return t;
};
const prevDow = (from, dowIdx, hour) => {
  let t = atHour(from, hour);
  while (new Date(t).getDay() !== dowIdx || t >= from) t = atHour(addDays(t, -1), hour);
  return t;
};
// Days of week index (Date.getDay): Sun 0 … Sat 6.
const SUN = 0, MON = 1, TUE = 2, WED = 3, THU = 4, SAT = 6;

/** Weekly hours, Mon → Sun. */
const H = (on, start, end, mode) => ({ on, start, end, mode });
const OFF = H(false, 17, 21, 'Online');

const defaultNotify = { email: true, sms: true, push: true, reminders: true, marketing: false };

function user(id, role, fields) {
  return {
    id,
    role,
    password: DEMO_PASSWORD,
    providers: [],
    createdAt: now() - 200 * DAY,
    settings: { notify: { ...defaultNotify }, language: 'English' },
    ...fields,
  };
}

const clientExtras = (fields = {}) => ({
  dob: '',
  city: 'Kolkata',
  pronouns: 'Prefer not to say',
  location: 'Salt Lake, Kolkata',
  radiusKm: 8,
  filters: null,
  saved: [],
  upi: '',
  cards: [],
  credit: 0,
  defaultPay: 'upi',
  ...fields,
});

/* ── Psychologists ──────────────────────────────────────────────────────── */
const policy = { reschedule: 24, lateFee: 50 };

function psych(base) {
  return {
    status: 'live',
    createdAt: now() - 180 * DAY,
    samePrice: true,
    custom: { on: false, min: 3, maxDiscount: 15, weeks: 16, auto: false },
    sliding: { on: false, seats: 2, price: 800 },
    policy: { ...policy },
    video: { uploaded: true, duration: '1:00', recordedAt: now() - 60 * DAY },
    voice: { recorded: true, duration: '0:45', recordedAt: now() - 60 * DAY },
    share: { address: true, phone: true, email: true, number: true },
    intake: { maxNew: 4, buffer: 15, paused: false },
    feePlan: 'subscription',
    feePlanNext: null,
    subscriptionPlan: 'monthly',
    subscriptionPlanNext: null,
    subscriptionPayments: [],
    stats: {},
    ...base,
  };
}

const PSYCHS = [
  psych({
    id: 'riya',
    userId: 'u_riya',
    slug: 'riya-a',
    name: 'Riya A.',
    first: 'Riya',
    fullName: 'Riya Agarwal',
    face: 'Riya',
    pronoun: 'her',
    gender: 'Woman',
    role: 'Clinical psychologist',
    qualification: 'M.Phil',
    years: 6,
    languages: ['English', 'Hindi'],
    modes: ['Online', 'In-person'],
    quote: 'Calm, practical, and I won’t treat you like a case file.',
    inWords: 'Most people I see are juggling demanding jobs. We’ll set small goals together — but there’s always room to just talk.',
    style: [2, 2, 2, 4],
    approach: ['CBT', 'Mindfulness', 'Schema therapy'],
    bestWith: ['Work stress', 'Anxiety', 'Burnout', 'Early-career professionals'],
    price: 1200,
    packs: [
      { sessions: 4, total: 4400, weeks: 8, on: true },
      { sessions: 8, total: 8400, weeks: 16, on: true },
    ],
    custom: { on: true, min: 3, maxDiscount: 15, weeks: 16, auto: false },
    sliding: { on: true, seats: 2, price: 800 },
    video: { uploaded: true, duration: '1:00', recordedAt: now() - 60 * DAY },
    voice: { recorded: true, duration: '0:45', recordedAt: now() - 60 * DAY },
    clinic: { name: 'Calm Practice Clinic', floor: '2nd floor', address: 'AD-41, Sector 1, Salt Lake, Kolkata 700064', landmark: 'Opposite City Centre gate 2', area: 'Salt Lake, Kolkata' },
    hours: [H(true, 17, 21, 'Online'), H(true, 17, 21, 'Both'), H(true, 10, 13, 'Online'), H(true, 17, 21, 'Online'), OFF, H(true, 10, 13, 'In-person'), OFF],
    credentials: {
      type: 'Clinical psychologist',
      regNumber: 'A-12345',
      regName: 'Riya A.',
      regState: 'matched',
      regCheckedAt: now() - 70 * DAY,
      degree: 'M.Phil, Clinical Psychology',
      university: 'University of Calcutta · 2018',
      degreeFile: { name: 'degree_certificate.pdf', size: '1.2 MB' },
      degreeStatus: 'verified',
      degreeCheckedAt: now() - 68 * DAY,
      training: [
        { id: 't1', label: 'CBT certification', file: 'certificate.pdf', status: 'self-reported' },
        { id: 't2', label: 'Trauma-informed care workshop', file: null, status: 'self-reported' },
      ],
    },
    bank: { name: 'HDFC Bank', last4: '4421', holder: 'Riya Agarwal' },
    gcal: { connectedAt: now() - 60 * DAY, email: 'riya@calmpractice.in' },
    stats: {},
  }),
  psych({
    id: 'arjun',
    userId: 'u_arjun',
    slug: 'arjun-m',
    name: 'Arjun M.',
    first: 'Arjun',
    fullName: 'Arjun Mehta',
    face: 'Arjun',
    pronoun: 'his',
    gender: 'Man',
    role: 'Counselling psychologist',
    qualification: 'M.A.',
    years: 9,
    languages: ['English'],
    modes: ['Online'],
    quote: 'Direct and curious — we’ll try small experiments each week.',
    inWords: 'I like to be practical. Each week we try one small thing, see what changes, and adjust together.',
    style: [2, 4, 2, 4],
    approach: ['ACT'],
    bestWith: ['Procrastination', 'Work stress', 'Young professionals'],
    price: 1400,
    packs: [{ sessions: 4, total: 5200, weeks: 8, on: true }],
    clinic: null,
    hours: [H(true, 18, 22, 'Online'), OFF, H(true, 18, 22, 'Online'), H(true, 18, 22, 'Online'), H(true, 18, 21, 'Online'), OFF, OFF],
    credentials: { type: 'Counselling psychologist', regNumber: 'A-31890', regName: 'Arjun M.', regState: 'matched', regCheckedAt: now() - 90 * DAY, degree: 'M.A., Counselling Psychology', university: 'TISS · 2015', degreeStatus: 'verified', degreeCheckedAt: now() - 90 * DAY, training: [{ id: 't1', label: 'ACT practitioner training', file: null, status: 'self-reported' }] },
    bank: { name: 'ICICI Bank', last4: '7781', holder: 'Arjun Mehta' },
  }),
  psych({
    id: 'meera',
    userId: 'u_meera',
    slug: 'meera-s',
    name: 'Meera S.',
    first: 'Meera',
    fullName: 'Meera Sen',
    face: 'Meera',
    pronoun: 'her',
    gender: 'Woman',
    role: 'Clinical psychologist',
    qualification: 'M.Phil',
    years: 4,
    languages: ['Hindi', 'English'],
    modes: ['Online', 'In-person'],
    quote: 'A slow, gentle space to talk. No homework unless you want it.',
    inWords: 'There’s no rush with me. We go at the pace that feels right, and you lead what we talk about.',
    style: [4, 1, 2, 1],
    approach: ['Person-centred'],
    bestWith: ['Low mood', 'Grief', 'Relationships'],
    price: 900,
    packs: [{ sessions: 4, total: 3400, weeks: 8, on: true }],
    clinic: { name: 'Ballygunge Wellness Rooms', floor: '1st floor', address: '12 Gariahat Road, Ballygunge, Kolkata 700019', landmark: 'Near Gariahat crossing', area: 'Ballygunge, Kolkata' },
    hours: [OFF, H(true, 10, 14, 'Online'), H(true, 17, 21, 'Both'), H(true, 10, 14, 'Online'), H(true, 17, 20, 'In-person'), OFF, OFF],
    credentials: { type: 'Clinical psychologist', regNumber: 'A-20481', regName: 'Meera S.', regState: 'matched', regCheckedAt: now() - 50 * DAY, degree: 'M.Phil, Clinical Psychology', university: 'NIMHANS · 2021', degreeStatus: 'verified', degreeCheckedAt: now() - 50 * DAY, training: [{ id: 't1', label: 'Grief counselling certificate', file: 'grief.pdf', status: 'self-reported' }] },
    bank: { name: 'SBI', last4: '1180', holder: 'Meera Sen' },
  }),
  psych({
    id: 'kavya',
    userId: 'u_kavya',
    slug: 'kavya-r',
    name: 'Kavya R.',
    first: 'Kavya',
    fullName: 'Kavya Raman',
    face: 'Kavya',
    pronoun: 'her',
    gender: 'Woman',
    role: 'Counsellor',
    qualification: 'M.Sc',
    years: 3,
    languages: ['English', 'Tamil'],
    modes: ['Online'],
    quote: 'Let’s make room for whatever you’re carrying — at your pace.',
    inWords: 'I blend mindfulness with plain conversation. You won’t be judged for anything you bring.',
    style: [3, 1, 1, 2],
    approach: ['Mindfulness'],
    bestWith: ['Anxiety', 'Sleep', 'Students'],
    price: 800,
    packs: [{ sessions: 4, total: 3000, weeks: 8, on: true }],
    clinic: null,
    hours: [H(true, 18, 21, 'Online'), H(true, 18, 21, 'Online'), OFF, H(true, 18, 21, 'Online'), OFF, H(true, 9, 12, 'Online'), H(true, 9, 12, 'Online')],
    credentials: { type: 'Counsellor', regNumber: '', regName: '', regState: 'self', degree: 'M.Sc, Counselling', university: 'Madras University · 2022', degreeStatus: 'verified', degreeCheckedAt: now() - 40 * DAY, training: [{ id: 't1', label: 'Mindfulness-based stress reduction', file: null, status: 'self-reported' }] },
    bank: { name: 'Axis Bank', last4: '5502', holder: 'Kavya Raman' },
  }),
  psych({
    id: 'farhan',
    userId: 'u_farhan',
    slug: 'farhan-q',
    name: 'Farhan Q.',
    first: 'Farhan',
    fullName: 'Farhan Qureshi',
    face: 'Farhan',
    pronoun: 'his',
    gender: 'Man',
    role: 'Psychiatrist',
    qualification: 'MD',
    years: 15,
    languages: ['English', 'Hindi', 'Urdu'],
    modes: ['In-person', 'Online'],
    quote: 'Clear explanations, careful prescriptions, and time for your questions.',
    inWords: 'Medication is one tool among several. I’ll always explain why, what to expect and how we’ll review it.',
    style: [1, 3, 4, 3],
    approach: ['Medication review'],
    bestWith: ['Depression', 'Anxiety', 'ADHD (adults)'],
    price: 2000,
    packs: [],
    clinic: { name: 'Park Street Clinic', floor: '4th floor', address: '22 Park Street, Kolkata 700016', landmark: 'Above the bookstore', area: 'Park Street, Kolkata' },
    hours: [OFF, H(true, 11, 15, 'In-person'), OFF, H(true, 11, 15, 'Both'), H(true, 11, 14, 'Online'), OFF, OFF],
    credentials: { type: 'Psychiatrist', regNumber: 'N-55120', regName: 'Farhan Q.', regState: 'matched', regCheckedAt: now() - 120 * DAY, degree: 'MD, Psychiatry', university: 'AIIMS · 2010', degreeStatus: 'verified', degreeCheckedAt: now() - 120 * DAY, training: [] },
    bank: { name: 'HDFC Bank', last4: '9034', holder: 'Farhan Qureshi' },
  }),
  psych({
    id: 'nandini',
    userId: 'u_nandini',
    slug: 'nandini-b',
    name: 'Nandini B.',
    first: 'Nandini',
    fullName: 'Nandini Bose',
    face: 'Nandini',
    pronoun: 'her',
    gender: 'Woman',
    role: 'Counselling psychologist',
    qualification: 'M.Phil',
    years: 22,
    languages: ['Bengali', 'English'],
    modes: ['In-person', 'Online'],
    quote: 'Two decades of listening — I’ll help you find your own words.',
    inWords: 'I’ve listened to people for over twenty years. Together we’ll make sense of patterns that keep coming back.',
    style: [4, 2, 1, 1],
    approach: ['Psychodynamic'],
    bestWith: ['Relationships', 'Life transitions', 'Work stress'],
    price: 1500,
    packs: [{ sessions: 4, total: 5600, weeks: 8, on: true }],
    clinic: { name: 'Jadavpur Counselling Centre', floor: 'Ground floor', address: '8 Raja SC Mullick Road, Jadavpur, Kolkata 700032', landmark: 'Near Jadavpur 8B bus stand', area: 'Jadavpur, Kolkata' },
    hours: [H(true, 10, 13, 'Online'), OFF, H(true, 10, 13, 'In-person'), OFF, H(true, 16, 19, 'Online'), H(true, 10, 13, 'In-person'), OFF],
    credentials: { type: 'Counselling psychologist', regNumber: 'B-33107', regName: 'Nandini B.', regState: 'matched', regCheckedAt: now() - 200 * DAY, degree: 'M.Phil, Counselling Psychology', university: 'Jadavpur University · 2003', degreeStatus: 'verified', degreeCheckedAt: now() - 200 * DAY, training: [{ id: 't1', label: 'Psychodynamic psychotherapy diploma', file: 'diploma.pdf', status: 'self-reported' }] },
    bank: { name: 'SBI', last4: '6620', holder: 'Nandini Bose' },
  }),
];

/* ── Seed ───────────────────────────────────────────────────────────────── */
export function seed() {
  const T0 = now();
  const today = startOfDay(T0);
  const db = {
    schemaVersion: 4,
    seededAt: T0,
    users: {},
    psychs: {},
    links: [],
    sessions: {},
    packages: {},
    payments: {},
    checkins: [],
    threads: {},
    notifications: [],
    offers: {},
    blocks: [],
    invites: [],
    switches: [],
    otps: {},
    resets: {},
    attempts: {},
    counters: { booking: 380, invoice: 40, payment: 7700 },
  };

  /* Users */
  const practitionerUsers = [
    ['u_riya', 'riya', 'Riya', 'Agarwal', 'riya@calmpractice.in', '+91 98300 12345', 'Riya'],
    ['u_arjun', 'arjun', 'Arjun', 'Mehta', 'arjun@fitwell.demo', '+91 98300 22222', 'Arjun'],
    ['u_meera', 'meera', 'Meera', 'Sen', 'meera@fitwell.demo', '+91 98300 33333', 'Meera'],
    ['u_kavya', 'kavya', 'Kavya', 'Raman', 'kavya@fitwell.demo', '+91 98300 44444', 'Kavya'],
    ['u_farhan', 'farhan', 'Farhan', 'Qureshi', 'farhan@fitwell.demo', '+91 98300 55555', 'Farhan'],
    ['u_nandini', 'nandini', 'Nandini', 'Bose', 'nandini@fitwell.demo', '+91 98300 66666', 'Nandini'],
  ];
  practitionerUsers.forEach(([id, psychId, first, last, email, phone, face]) => {
    db.users[id] = user(id, 'practitioner', { psychId, first, last, email, phone, face });
  });
  PSYCHS.forEach((p) => {
    db.psychs[p.id] = JSON.parse(JSON.stringify(p));
  });
  db.psychs.riya.stats[monthKey(T0)] = { views: 182, plays: 71 };
  db.psychs.riya.stats[monthKey(addDays(startOfMonth(T0), -1))] = { views: 140, plays: 52 };

  const clients = [
    ['u_sana', 'Sana', 'Kapoor', 'sana.kapoor@gmail.com', '+91 98765 43210', 'Sana', { dob: '1997-03-14', pronouns: 'She/her', upi: 'sana@okhdfc', cards: [{ id: 'c1', brand: 'Visa', last4: '4021', exp: '08/29' }] }, ['google']],
    ['u_dev', 'Dev', 'Patel', 'dev@fitwell.demo', '+91 90000 11111', 'Dev', { upi: 'dev@okicici' }],
    ['u_neha', 'Neha', 'Thakur', 'neha@fitwell.demo', '+91 90000 22222', 'Neha', { upi: 'neha@oksbi', pronouns: 'She/her' }],
    ['u_kabir', 'Kabir', 'Rao', 'kabir@fitwell.demo', '+91 90000 33333', 'Kabir', { upi: 'kabir@okaxis', pronouns: 'He/him' }],
    ['u_karan', 'Karan', 'Kohli', 'karan@fitwell.demo', '+91 90000 44444', 'Karan', { upi: 'karan@okhdfc' }],
    ['u_aman', 'Aman', 'Sethi', 'aman@fitwell.demo', '+91 90000 55555', 'Aman', { upi: 'aman@okicici' }],
    ['u_ira', 'Ira', 'Mitra', 'ira@fitwell.demo', '+91 90000 66666', 'Ira', { upi: 'ira@oksbi' }],
    ['u_rohan', 'Rohan', 'Mukherjee', 'rohan@fitwell.demo', '+91 90000 77777', null, { upi: 'rohan@okhdfc' }],
    ['u_priya', 'Priya', 'Sharma', 'priya@fitwell.demo', '+91 90000 88888', null, { upi: 'priya@okaxis' }],
    ['u_zoya', 'Zoya', 'Hussain', 'zoya@fitwell.demo', '+91 90000 99999', null, { upi: 'zoya@oksbi' }],
    ['u_tara', 'Tara', 'Das', 'tara@fitwell.demo', '+91 90000 10101', null, { upi: 'tara@okhdfc' }],
  ];
  clients.forEach(([id, first, last, email, phone, face, extra, providers]) => {
    db.users[id] = user(id, 'client', { first, last, email, phone, face: face || null, providers: providers || [], client: clientExtras(extra) });
  });
  db.users.u_sana.createdAt = T0 - 20 * DAY;
  db.users.u_sana.client.filters = {
    concerns: ['Work stress', 'Anxiety'],
    budget: [800, 1500],
    frequency: 'Every 2 weeks',
    meet: 'Either',
    sessionModes: ['Online', 'In-person'],
    qualification: ['Counselling psychologist', 'Clinical psychologist'],
    languages: ['English', 'Hindi'],
    gender: ['Woman'],
    feel: ['Warm & personal'],
    approach: [],
    verifiedOnly: true,
    packagesOnly: false,
  };
  db.users.u_sana.client.saved = ['riya', 'meera', 'nandini'];

  /* Builders */
  const s = (id, f) => {
    db.sessions[id] = { id, dur: 50, mode: 'Online', prepNote: '', psychNote: '', history: [], seenByPsych: true, ...f };
    return db.sessions[id];
  };
  const pay = (f) => {
    const id = `pay_${f.sessionId || f.packageId}`;
    const feeRate = 0;
    const captured = f.status !== 'held';
    db.payments[id] = {
      ref: `••${String(7000 + Object.keys(db.payments).length * 37).slice(-4)}`,
      refunded: 0,
      kind: f.packageId ? 'package' : 'session',
      fee: captured ? Math.round(f.amount * feeRate) : 0,
      processing: captured ? Math.round(f.amount * 0.015) : 0,
      invoiceNo: captured ? `INV-${new Date(f.at).getFullYear()}-${String(new Date(f.at).getMonth() + 1).padStart(2, '0')}-${String(++db.counters.invoice).padStart(4, '0')}` : null,
      ...f,
      feeRate,
      id,
    };
    return id;
  };
  const bookingNo = (t) => {
    const d = new Date(t);
    return `FW-${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}-${String(++db.counters.booking).padStart(4, '0')}`;
  };
  const link = (clientId, source, since, extra = {}) => db.links.push({ id: `l_${clientId}_riya`, psychId: 'riya', clientId, source, since, status: 'active', regular: null, ...extra });

  /** A run of completed single sessions (paid at booking). */
  const series = (clientId, prefix, first, everyDays, until, source, opts = {}) => {
    let t = first;
    let i = 0;
    while (t < until) {
      const id = `${prefix}_${i}`;
      const pid = pay({ clientId, psychId: 'riya', amount: 1200, method: 'upi', methodLabel: 'UPI', status: 'paid', at: t - 3 * DAY, sessionId: id, feeRate: source === 'platform' ? 0.1 : 0 });
      s(id, { no: bookingNo(t), psychId: 'riya', clientId, start: t, mode: opts.mode || 'Online', status: 'completed', completedAt: t + 50 * 60 * 1000, createdAt: t - 3 * DAY, requestedAt: t - 3 * DAY, plan: { type: 'single' }, price: 1200, paymentId: pid });
      t = addDays(t, everyDays);
      i += 1;
    }
    return t;
  };

  /* Sana — platform, one session done, next booked, check-in pending */
  const sana1 = prevDow(T0 - DAY, TUE, 19);
  let sana2 = addDays(sana1, 14);
  if (sana2 < T0 + 2 * DAY) sana2 = addDays(sana2, 7);
  link('u_sana', 'platform', sana1 - 3 * DAY, { regular: { every: 14, dow: TUE, hour: 19, mode: 'Online' } });
  s('s_sana_1', {
    no: bookingNo(sana1), psychId: 'riya', clientId: 'u_sana', start: sana1, status: 'completed', completedAt: sana1 + 50 * 60000, createdAt: sana1 - 3 * DAY, requestedAt: sana1 - 3 * DAY,
    plan: { type: 'single' }, price: 1200, paymentId: pay({ clientId: 'u_sana', psychId: 'riya', amount: 1200, method: 'upi', methodLabel: 'UPI · sana@okhdfc', status: 'paid', at: sana1 - 3 * DAY, sessionId: 's_sana_1', feeRate: 0.1 }),
    psychNote: 'Work stress, sleep dipping before deadlines. Agreed: notice one stress spike this week.',
    request: { why: ['Warm & personal (her pick)', 'Clinical psychologist', 'Work stress', 'English, Hindi', 'Licence verified', '₹1,200 within her budget'], helpWith: 'Work stress, anxiety', mattered: 'Verified credentials · warm & personal feel', frequency: 'Every 2 weeks', budget: [800, 1500] },
  });
  s('s_sana_2', {
    no: bookingNo(sana2), psychId: 'riya', clientId: 'u_sana', start: sana2, status: 'confirmed', createdAt: sana1 + DAY, requestedAt: sana1 + DAY, confirmedAt: sana1 + DAY + 2 * HOUR,
    plan: { type: 'single' }, price: 1200, paymentId: pay({ clientId: 'u_sana', psychId: 'riya', amount: 1200, method: 'upi', methodLabel: 'UPI · sana@okhdfc', status: 'paid', at: sana1 + DAY, sessionId: 's_sana_2', feeRate: 0.1 }),
  });

  /* Dev — platform, 4-pack, 2 used + 1 booked */
  const devPackAt = T0 - 24 * DAY;
  link('u_dev', 'platform', devPackAt - DAY);
  db.packages.pk_dev = { id: 'pk_dev', clientId: 'u_dev', psychId: 'riya', kind: 'pack', sessions: 4, each: 1100, total: 4400, used: 3, status: 'active', createdAt: devPackAt, validUntil: devPackAt + 8 * 7 * DAY, spread: 'Every week', paymentId: pay({ clientId: 'u_dev', psychId: 'riya', amount: 4400, method: 'upi', methodLabel: 'UPI · dev@okicici', status: 'paid', at: devPackAt, packageId: 'pk_dev', feeRate: 0.1 }) };
  const dev1 = nextDow(devPackAt, MON, 20);
  const dev2 = addDays(dev1, 14) < T0 ? addDays(dev1, 14) : addDays(dev1, 7);
  const dev3 = nextDow(T0 + 12 * HOUR, MON, 20);
  [dev1, dev2].forEach((t, i) => s(`s_dev_${i}`, { no: bookingNo(t), psychId: 'riya', clientId: 'u_dev', start: t, status: 'completed', completedAt: t + 50 * 60000, createdAt: devPackAt, requestedAt: devPackAt, plan: { type: 'pack', packageId: 'pk_dev', index: i + 1 }, price: 0 }));
  s('s_dev_2', { no: bookingNo(dev3), psychId: 'riya', clientId: 'u_dev', start: dev3, status: 'confirmed', createdAt: T0 - 5 * DAY, requestedAt: T0 - 5 * DAY, confirmedAt: T0 - 5 * DAY + HOUR, plan: { type: 'pack', packageId: 'pk_dev', index: 3 }, price: 0 });

  /* Neha — platform, custom 6-pack request waiting */
  const neha1 = nextDow(T0 + 2 * DAY, THU, 18);
  link('u_neha', 'platform', T0 - 5 * HOUR, { status: 'pending' });
  db.packages.pk_neha = { id: 'pk_neha', clientId: 'u_neha', psychId: 'riya', kind: 'custom', sessions: 6, each: 1075, total: 6450, used: 1, status: 'requested', createdAt: T0 - 5 * HOUR, validUntil: null, spread: 'Every week', paymentId: pay({ clientId: 'u_neha', psychId: 'riya', amount: 6450, method: 'upi', methodLabel: 'UPI · neha@oksbi', status: 'held', at: T0 - 5 * HOUR, packageId: 'pk_neha', feeRate: 0.1 }) };
  s('s_neha_0', {
    no: null, psychId: 'riya', clientId: 'u_neha', start: neha1, status: 'requested', createdAt: T0 - 5 * HOUR, requestedAt: T0 - 5 * HOUR, seenByPsych: false,
    plan: { type: 'custom', packageId: 'pk_neha', index: 1 }, price: 0,
    request: { why: ['Gentle & practical', 'Clinical psychologist', 'Anxiety', 'English', 'Licence verified', '₹1,075 within her budget'], helpWith: 'Anxiety, sleep', mattered: 'Same psychologist every week · packages', frequency: 'Every week', budget: [800, 1200], watched: 'watched your video intro and compared 3 profiles' },
  });

  /* Kabir — platform, in-person single request waiting */
  const kabir1 = nextDow(T0 + DAY, SAT, 10);
  link('u_kabir', 'platform', T0 - 6 * HOUR, { status: 'pending' });
  s('s_kabir_0', {
    no: null, psychId: 'riya', clientId: 'u_kabir', start: kabir1, mode: 'In-person', status: 'requested', createdAt: T0 - 6 * HOUR, requestedAt: T0 - 6 * HOUR, seenByPsych: false,
    plan: { type: 'single' }, price: 1200, paymentId: pay({ clientId: 'u_kabir', psychId: 'riya', amount: 1200, method: 'card', methodLabel: 'Visa ••8812', status: 'held', at: T0 - 6 * HOUR, sessionId: 's_kabir_0', feeRate: 0.1 }),
    request: { why: ['Structured', 'Clinical psychologist', 'Work stress', 'English, Hindi', 'Licence verified', 'In-person nearby'], helpWith: 'Work stress', mattered: 'In-person · verified credentials', frequency: 'Not sure yet', budget: [1000, 1500], watched: 'prefers your Salt Lake clinic on Saturdays' },
  });

  /* Referral clients — long-running, no session commission */
  const karanStart = prevDow(T0 - 150 * DAY, MON, 17);
  link('u_karan', 'referral', karanStart - 2 * DAY, { regular: { every: 14, dow: MON, hour: 17, mode: 'Online' } });
  const karanPackAt = T0 - 20 * DAY;
  series('u_karan', 's_karan', karanStart, 14, karanPackAt, 'referral');
  db.packages.pk_karan = { id: 'pk_karan', clientId: 'u_karan', psychId: 'riya', kind: 'pack', sessions: 4, each: 1100, total: 4400, used: 3, status: 'active', createdAt: karanPackAt, validUntil: karanPackAt + 8 * 7 * DAY, spread: 'Every 2 weeks', paymentId: pay({ clientId: 'u_karan', psychId: 'riya', amount: 4400, method: 'upi', methodLabel: 'UPI · karan@okhdfc', status: 'paid', at: karanPackAt, packageId: 'pk_karan', feeRate: 0 }) };
  const kp1 = nextDow(karanPackAt, MON, 17);
  const kp2 = addDays(kp1, 14);
  [kp1, kp2].forEach((t, i) => s(`s_karanp_${i}`, { no: bookingNo(t), psychId: 'riya', clientId: 'u_karan', start: t, status: t < T0 ? 'completed' : 'confirmed', completedAt: t < T0 ? t + 50 * 60000 : undefined, createdAt: karanPackAt, requestedAt: karanPackAt, confirmedAt: karanPackAt + HOUR, plan: { type: 'pack', packageId: 'pk_karan', index: i + 1 }, price: 0 }));
  const kp3 = nextDow(Math.max(T0 + 12 * HOUR, kp2), MON, 17);
  if (!Object.values(db.sessions).some((x) => x.clientId === 'u_karan' && x.start > T0)) {
    s('s_karanp_2', { no: bookingNo(kp3), psychId: 'riya', clientId: 'u_karan', start: kp3, status: 'confirmed', createdAt: T0 - 4 * DAY, requestedAt: T0 - 4 * DAY, confirmedAt: T0 - 4 * DAY, plan: { type: 'pack', packageId: 'pk_karan', index: 3 }, price: 0 });
  }

  const amanStart = prevDow(T0 - 120 * DAY, TUE, 17);
  link('u_aman', 'referral', amanStart - 2 * DAY, { regular: { every: 14, dow: TUE, hour: 17, mode: 'Online' } });
  series('u_aman', 's_aman', amanStart, 14, T0, 'referral');
  const amanNext = nextDow(T0 + 12 * HOUR, TUE, 17);
  s('s_aman_next', { no: bookingNo(amanNext), psychId: 'riya', clientId: 'u_aman', start: amanNext, status: 'confirmed', createdAt: T0 - 3 * DAY, requestedAt: T0 - 3 * DAY, confirmedAt: T0 - 3 * DAY, plan: { type: 'single' }, price: 1200, paymentId: pay({ clientId: 'u_aman', psychId: 'riya', amount: 1200, method: 'upi', methodLabel: 'UPI', status: 'paid', at: T0 - 3 * DAY, sessionId: 's_aman_next', feeRate: 0 }) });

  // Ira's next session is "today" (in about an hour) so the video room can be tried quickly.
  const iraStart = prevDow(T0 - 90 * DAY, THU, 17);
  link('u_ira', 'referral', iraStart - 2 * DAY);
  series('u_ira', 's_ira', iraStart, 14, T0 - 2 * DAY, 'referral');
  let iraNext = atHour(T0, new Date(T0).getHours() + 2);
  if (new Date(iraNext).getHours() > 21 || new Date(iraNext).getHours() < 8 || !sameDayish(iraNext, T0)) iraNext = atHour(addDays(today, 1), 17);
  s('s_ira_next', { no: bookingNo(iraNext), psychId: 'riya', clientId: 'u_ira', start: iraNext, status: 'confirmed', createdAt: T0 - 2 * DAY, requestedAt: T0 - 2 * DAY, confirmedAt: T0 - 2 * DAY, plan: { type: 'single' }, price: 1200, paymentId: pay({ clientId: 'u_ira', psychId: 'riya', amount: 1200, method: 'upi', methodLabel: 'UPI', status: 'paid', at: T0 - 2 * DAY, sessionId: 's_ira_next', feeRate: 0 }), prepNote: 'Would like to talk about the move next month.' });

  const rohanStart = prevDow(T0 - 170 * DAY, SAT, 12);
  link('u_rohan', 'referral', rohanStart - 2 * DAY);
  series('u_rohan', 's_rohan', rohanStart, 28, T0 - 5 * DAY, 'referral');

  const priyaStart = prevDow(T0 - 160 * DAY, WED, 11);
  link('u_priya', 'referral', priyaStart - 2 * DAY);
  series('u_priya', 's_priya', priyaStart, 14, T0, 'referral');
  const priyaNext = nextDow(T0 + 12 * HOUR, WED, 11);
  s('s_priya_next', { no: bookingNo(priyaNext), psychId: 'riya', clientId: 'u_priya', start: priyaNext, status: 'confirmed', createdAt: T0 - 6 * DAY, requestedAt: T0 - 6 * DAY, confirmedAt: T0 - 6 * DAY, plan: { type: 'single' }, price: 1200, paymentId: pay({ clientId: 'u_priya', psychId: 'riya', amount: 1200, method: 'upi', methodLabel: 'UPI', status: 'paid', at: T0 - 6 * DAY, sessionId: 's_priya_next', feeRate: 0 }) });

  const zoyaStart = prevDow(T0 - 60 * DAY, SAT, 12);
  link('u_zoya', 'referral', zoyaStart - 2 * DAY);
  series('u_zoya', 's_zoya', zoyaStart, 14, T0, 'referral', { mode: 'In-person' });

  /* Tara — platform client who moved on two months ago */
  const taraStart = prevDow(T0 - 110 * DAY, THU, 19);
  link('u_tara', 'platform', taraStart - 2 * DAY, { status: 'ended', endedAt: T0 - 55 * DAY });
  series('u_tara', 's_tara', taraStart, 14, T0 - 60 * DAY, 'platform');

  /* Supervision block every Wednesday morning this week */
  const wed = nextDow(startOfDay(addDays(T0, -7)), WED, 10);
  db.blocks.push({ id: 'b_sup', psychId: 'riya', start: wed + (wed < T0 - 7 * DAY ? 7 * DAY : 0), end: wed + 2 * HOUR + (wed < T0 - 7 * DAY ? 7 * DAY : 0), label: 'Supervision', repeat: 'weekly' });

  /* Anonymous fit check-ins already received */
  [
    ['s_tara_0', 4, 78, 'Yes'],
    ['s_dev_0', 5, 85, 'Yes'],
    ['s_zoya_0', 4, 72, 'Mostly'],
    ['s_priya_0', 4, 88, 'Yes'],
    ['s_rohan_0', 3, 64, 'Mostly'],
  ].forEach(([sessionId, understood, feel, matched], i) => {
    const ses = db.sessions[sessionId];
    if (!ses) return;
    db.checkins.push({ id: `ci_${i}`, sessionId, clientId: ses.clientId, psychId: 'riya', understood, feel, matched, note: '', shareName: false, decision: 'continue', at: ses.start + DAY });
  });

  /* Messages */
  db.threads.t_sana_riya = {
    id: 't_sana_riya',
    clientId: 'u_sana',
    psychId: 'riya',
    messages: [
      { id: 'm1', from: 'u_riya', text: `Good to meet you on Tuesday, Sana. This week, just notice one moment when work stress spikes.`, at: sana1 + DAY, readBy: [] },
    ],
  };
  db.threads.t_dev_riya = {
    id: 't_dev_riya',
    clientId: 'u_dev',
    psychId: 'riya',
    messages: [
      { id: 'm1', from: 'u_dev', text: 'Hi Riya — could we talk about sleep next time?', at: T0 - 2 * DAY, readBy: ['u_dev', 'u_riya'] },
      { id: 'm2', from: 'u_riya', text: 'Of course. Keep a short sleep log until then if you can.', at: T0 - 2 * DAY + 3 * HOUR, readBy: ['u_riya'] },
    ],
  };

  /* Notifications */
  const note = (userId, type, title, body, link, at, read = false) => db.notifications.push({ id: `n_${db.notifications.length}`, userId, type, title, body, link, at, read });
  note('u_riya', 'request', 'New request from Neha T.', 'Custom package · 6 sessions · ₹6,450', '/practice/requests/s_neha_0', T0 - 5 * HOUR);
  note('u_riya', 'request', 'New request from Kabir R.', 'In-person single session', '/practice/requests/s_kabir_0', T0 - 6 * HOUR);
  note('u_riya', 'checkin', 'New anonymous fit check-in', '“Felt understood: 4 / 5” — added to your aggregates', '/practice/dashboard', T0 - 3 * DAY, true);
  note('u_sana', 'message', 'Riya A. sent you a message', 'Good to meet you on Tuesday, Sana…', '/messages/t_sana_riya', sana1 + DAY);
  note('u_sana', 'confirmed', 'Session 2 confirmed', `Riya confirmed your session`, '/sessions', sana1 + DAY + 2 * HOUR, true);

  return db;
}

function sameDayish(a, b) {
  return startOfDay(a) === startOfDay(b);
}

export function monthKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
