/*
 * Public surface of the mock backend. Screens import `api` and call
 * e.g. `api.client.book(...)`; every call is async, can be slow and can fail.
 */
import { authApi } from './auth';
import { clientApi } from './client';
import { practiceApi } from './practice';
import { inboxApi } from './inbox';

export const api = { auth: authApi, client: clientApi, practice: practiceApi, inbox: inboxApi };

export { ApiError, subscribe, dbVersion, resetDb, getNetwork, setNetwork, onNetwork, NETWORK_MODES, getDb } from './core';
export { currentUser, authSession } from './shared';
export { now, advanceClock, setClockOffset, clockOffset, onClock } from './clock';
export { DEMO_PASSWORD } from './seed';
export * from './derive';
