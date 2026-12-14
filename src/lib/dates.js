/*
 * Date helpers. Everything takes epoch milliseconds and formats in the
 * browser's local time zone (the product is India-first, so labels read "IST").
 * `now()` honours the Demo panel's clock offset — never call Date.now() directly.
 */
import { now } from '../api/clock';

export const MIN = 60 * 1000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DOW_LONG = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const startOfDay = (t) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
export const addDays = (t, n) => {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
};
export const atHour = (dayT, h, m = 0) => {
  const d = new Date(dayT);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};
/** Monday 00:00 of the week containing t. */
export const startOfWeek = (t) => {
  const d = new Date(startOfDay(t));
  const dow = (d.getDay() + 6) % 7;
  return addDays(d.getTime(), -dow);
};
export const startOfMonth = (t) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
};
export const addMonths = (t, n) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime();
};
export const sameDay = (a, b) => startOfDay(a) === startOfDay(b);
export const sameMonth = (a, b) => {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth();
};

const d = (t) => new Date(t);
export const dow = (t) => DOW[d(t).getDay()];
export const dayNum = (t) => d(t).getDate();
export const monShort = (t) => MONTHS[d(t).getMonth()];
export const monthLabel = (t) => `${MONTHS_LONG[d(t).getMonth()]} ${d(t).getFullYear()}`;

/** "7:00 PM" */
export const time = (t) => {
  const x = d(t);
  const h = x.getHours();
  const m = String(x.getMinutes()).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${m} ${h >= 12 ? 'PM' : 'AM'}`;
};
/** "7 PM" (drops :00) */
export const timeShort = (t) => time(t).replace(':00', '');
/** "Tue 28 Oct" */
export const dayLabel = (t) => `${dow(t)} ${dayNum(t)} ${monShort(t)}`;
/** "28 Oct" */
export const dateShort = (t) => `${dayNum(t)} ${monShort(t)}`;
/** "28 Oct 2026" */
export const dateLong = (t) => `${dayNum(t)} ${monShort(t)} ${d(t).getFullYear()}`;
/** "Tue 28 Oct, 7:00 PM" */
export const when = (t) => `${dayLabel(t)}, ${time(t)}`;
/** "Thursday, 16 October" */
export const todayLong = (t) =>
  `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d(t).getDay()]}, ${dayNum(t)} ${MONTHS_LONG[d(t).getMonth()]}`;

/** "Today, 5 PM" · "Tomorrow, 7 PM" · "Tue 28 Oct, 7 PM" */
export const relDay = (t) => {
  const n = now();
  if (sameDay(t, n)) return `Today, ${timeShort(t)}`;
  if (sameDay(t, addDays(n, 1))) return `Tomorrow, ${timeShort(t)}`;
  if (sameDay(t, addDays(n, -1))) return `Yesterday, ${timeShort(t)}`;
  return `${dayLabel(t)}, ${timeShort(t)}`;
};

/** "2h ago" · "just now" · "3 days ago" */
export const ago = (t) => {
  const s = Math.max(0, now() - t);
  if (s < MIN) return 'just now';
  if (s < HOUR) return `${Math.floor(s / MIN)}m ago`;
  if (s < DAY) return `${Math.floor(s / HOUR)}h ago`;
  const days = Math.floor(s / DAY);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return dateShort(t);
};

/** "in 12 days" · "in 3 hours" · "in 9 min" · "now" */
export const until = (t) => {
  const s = t - now();
  if (s <= 0) return 'now';
  if (s < HOUR) return `in ${Math.ceil(s / MIN)} min`;
  if (s < DAY) return `in ${Math.round(s / HOUR)} hour${Math.round(s / HOUR) === 1 ? '' : 's'}`;
  const days = Math.round((startOfDay(t) - startOfDay(now())) / DAY);
  return days === 1 ? 'tomorrow' : `in ${days} days`;
};
export const daysUntil = (t) => Math.max(0, Math.round((startOfDay(t) - startOfDay(now())) / DAY));

export const hourLabel = (h) => `${((h + 11) % 12) + 1} ${h >= 12 ? 'PM' : 'AM'}`;
export const hoursRange = (a, b) => {
  const pm = (h) => (h >= 12 ? 'PM' : 'AM');
  const f = (h) => ((h + 11) % 12) + 1;
  return pm(a) === pm(b) ? `${f(a)} – ${f(b)} ${pm(b)}` : `${f(a)} ${pm(a)} – ${f(b)} ${pm(b)}`;
};
