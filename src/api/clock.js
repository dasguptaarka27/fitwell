/*
 * The app clock. The Demo panel can fast-forward it (e.g. to just before a
 * session so the video room opens); the offset is persisted with the demo data.
 */
import { storage } from './storage';

const KEY = 'fw.clockOffset';
let offset = Number(storage.get(KEY)) || 0;
const listeners = new Set();

export const now = () => Date.now() + offset;
export const clockOffset = () => offset;

export function setClockOffset(ms) {
  offset = Math.max(0, ms);
  storage.set(KEY, String(offset));
  listeners.forEach((l) => l());
}
export const advanceClock = (ms) => setClockOffset(offset + ms);
export const onClock = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
