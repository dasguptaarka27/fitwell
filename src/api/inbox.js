/*
 * Messages and notifications — shared by clients and practitioners.
 */
import { request, fail, uid } from './core';
import { now } from './clock';
import { me, notify, hk } from './shared';
import { displayName, faceOf, linkOf } from './derive';
import { invoiceView } from './practice';

function threadSummary(d, t, u) {
  const p = d.psychs[t.psychId];
  const c = d.users[t.clientId];
  const otherIsPsych = u.role === 'client';
  const last = t.messages.at(-1);
  return {
    id: t.id,
    psychId: t.psychId,
    clientId: t.clientId,
    other: otherIsPsych ? { id: p.id, name: p.name, face: p.photo || p.face || p.first, sub: p.role } : { id: c?.id, name: displayName(c), face: faceOf(c), sub: linkOf(d, p.id, t.clientId)?.source === 'referral' ? 'Your referral' : 'Platform client' },
    last: last ? { text: last.text, at: last.at, mine: last.from === u.id } : null,
    unread: t.messages.filter((m) => m.from !== u.id && !m.readBy.includes(u.id)).length,
  };
}

const mineThreads = (d, u) => Object.values(d.threads).filter((t) => (u.role === 'client' ? t.clientId === u.id : t.psychId === u.psychId));

export const inboxApi = {
  async threads() {
    return request((d) => {
      const u = me(d);
      return mineThreads(d, u)
        .map((t) => threadSummary(d, t, u))
        .sort((a, b) => (b.last?.at || 0) - (a.last?.at || 0));
    });
  },

  async thread(id) {
    return request((d) => {
      const u = me(d);
      const t = d.threads[id];
      if (!t || !mineThreads(d, u).includes(t)) fail('not_found', 'This conversation doesn’t exist.');
      t.messages.forEach((m) => {
        if (!m.readBy.includes(u.id)) m.readBy.push(u.id);
      });
      // Mark related message notifications read.
      d.notifications.forEach((n) => {
        if (n.userId === u.id && n.type === 'message' && n.link?.endsWith(id)) n.read = true;
      });
      const p = d.psychs[t.psychId];
      const otherId = u.role === 'client' ? p.userId : t.clientId;
      const link = linkOf(d, t.psychId, t.clientId);
      return {
        ...threadSummary(d, t, u),
        me: u.id,
        otherUserId: otherId,
        canSend: !!link && !d.users[otherId]?.deleted && link.status !== 'declined',
        endedNote: link?.status === 'ended' ? (u.role === 'client' ? `You’ve moved on from ${p.first}. You can still message about past sessions.` : 'This client has moved on.') : null,
        messages: t.messages.map((m) => ({ ...m, mine: m.from === u.id, seen: m.from === u.id && m.readBy.includes(otherId) })),
      };
    });
  },

  /** Find or start the conversation between the signed-in user and the other party. */
  async open({ psychId, clientId }) {
    return request((d) => {
      const u = me(d);
      const pId = u.role === 'client' ? psychId : u.psychId;
      const cId = u.role === 'client' ? u.id : clientId;
      const link = linkOf(d, pId, cId);
      if (!link) fail('no_relationship', u.role === 'client' ? 'You can message a psychologist once you’ve sent them a request.' : 'This person isn’t your client.');
      let t = Object.values(d.threads).find((x) => x.psychId === pId && x.clientId === cId);
      if (!t) {
        t = { id: uid('t'), psychId: pId, clientId: cId, messages: [] };
        d.threads[t.id] = t;
      }
      return { id: t.id };
    });
  },

  async send({ threadId, text }) {
    return request((d) => {
      const u = me(d);
      const t = d.threads[threadId];
      if (!t || !mineThreads(d, u).includes(t)) fail('not_found', 'This conversation doesn’t exist.');
      const body = (text || '').trim();
      if (!body) fail('empty', 'Write a message first.');
      if (body.length > 2000) fail('too_long', 'Messages are limited to 2,000 characters.');
      const p = d.psychs[t.psychId];
      const otherId = u.role === 'client' ? p.userId : t.clientId;
      if (d.users[otherId]?.deleted) fail('gone', 'This account has been closed.');
      const m = { id: uid('m'), from: u.id, text: body, at: now(), readBy: [u.id] };
      t.messages.push(m);
      const name = u.role === 'client' ? displayName(u) : p.name;
      // Collapse repeated message notifications per thread.
      const existing = d.notifications.find((n) => n.userId === otherId && n.type === 'message' && !n.read && n.link?.endsWith(t.id));
      const link = u.role === 'client' ? `/practice/messages/${t.id}` : `/messages/${t.id}`;
      if (existing) {
        existing.body = body.slice(0, 90);
        existing.at = now();
        existing.title = `${name} sent you messages`;
      } else notify(d, otherId, 'message', `${name} sent you a message`, body.slice(0, 90), link);
      return { ...m, mine: true, seen: false };
    });
  },

  async unreadCount() {
    return request((d) => {
      const u = me(d);
      return mineThreads(d, u).reduce((a, t) => a + t.messages.filter((m) => m.from !== u.id && !m.readBy.includes(u.id)).length, 0);
    }, { fast: true });
  },

  /* Notifications */
  async notifications() {
    return request((d) => {
      hk(d);
      const u = me(d);
      return d.notifications
        .filter((n) => n.userId === u.id)
        .sort((a, b) => b.at - a.at)
        .slice(0, 40);
    }, { fast: true });
  },

  async markRead({ id }) {
    return request((d) => {
      const u = me(d);
      const n = d.notifications.find((x) => x.id === id && x.userId === u.id);
      if (n) n.read = true;
      return true;
    }, { fast: true });
  },

  async markAllRead() {
    return request((d) => {
      const u = me(d);
      d.notifications.forEach((n) => {
        if (n.userId === u.id) n.read = true;
      });
      return true;
    }, { fast: true });
  },

  /* Client receipt (same document as the practitioner's invoice, minus their statement). */
  async receipt(paymentId) {
    return request((d) => {
      const u = me(d, 'client');
      const pay = d.payments[paymentId];
      if (!pay || pay.clientId !== u.id) fail('not_found', 'Receipt not found.');
      const p = d.psychs[pay.psychId];
      const v = invoiceView(d, pay, p);
      delete v.fee;
      delete v.feeRate;
      delete v.net;
      delete v.processing;
      return { ...v, held: pay.status === 'held', released: pay.status === 'released', psychId: p.id, face: p.photo || p.face || p.first };
    });
  },
};
