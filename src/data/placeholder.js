/*
 * ─────────────────────────────────────────────────────────────────────────────
 *  Fitwell static option lists (chips, scales, examples) taken from the Hi-Fi v2
 *  frames in Figma. All live data — people, sessions, payments, messages — now
 *  comes from the mock backend in src/api (seeded in src/api/seed.js).
 * ─────────────────────────────────────────────────────────────────────────────
 */
export { inr } from '../api/derive';

/* ── Intake & filter options ───────────────────────────────────────────────── */
export const options = {
  concerns: ['Work stress', 'Anxiety', 'Relationships', 'Low mood', 'Sleep', 'Not sure yet'],
  frequency: ['Weekly', 'Every 2 weeks', 'Monthly', 'Not sure yet'],
  meet: [
    { value: 'Online', label: 'Online', icon: 'video' },
    { value: 'In-person', label: 'In-person', icon: 'users' },
    { value: 'Either', label: 'Either', icon: 'repeat' },
  ],
  sessionModes: ['Online', 'In-person'],
  qualification: ['Counsellor', 'Counselling psychologist', 'Clinical psychologist', 'Psychiatrist', 'Psychotherapist'],
  languages: ['English', 'Hindi', 'Bengali', 'Tamil', 'Urdu', 'Marathi'],
  gender: ['Woman', 'Man', 'Non-binary', 'No preference'],
  feel: ['Warm & personal', 'Structured', 'Gentle', 'Challenging', 'Practical', 'Exploratory'],
  approach: ['CBT', 'ACT', 'Person-centred', 'Psychodynamic', 'Mindfulness'],
  pronouns: ['She/her', 'He/him', 'They/them', 'Prefer not to say'],
  budgetTicks: ['₹500', '₹1k', '₹1.5k', '₹2k', '₹2.5k+'],
  switchReasons: ['Felt too structured', 'Wanted more warmth', 'Timing didn’t work', 'Prefer in-person', 'Different approach', 'Something else'],
};

const SCALES = [
  ['Structured', 'Exploratory'],
  ['Gentle', 'Challenging'],
  ['Warm & casual', 'Formal'],
  ['Mostly talking', 'Skills & homework'],
];
export const styleScales = SCALES;


export const spreadOptions = ['Every week', 'Every 2 weeks', 'Every month'];

export const practiceTypes = ['Counsellor', 'Clinical psychologist', 'Counselling psychologist', 'Psychiatrist'];
export const approachOptions = ['CBT', 'ACT', 'Person-centred', 'Psychodynamic', 'DBT', 'Mindfulness', 'Schema therapy'];
export const clientGroupOptions = ['Work stress', 'Anxiety', 'Burnout', 'Early-career professionals', 'Couples', 'Teens', 'Caregivers'];
export const oneLinerExamples = [
  'Direct and curious — we’ll try small experiments each week.',
  'A slow, gentle space to talk. No homework unless you want it.',
];

