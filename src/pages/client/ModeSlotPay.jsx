import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Sheet from '../../components/ui/Sheet';
import { Chip } from '../../components/ui/Chip';
import { Radio, Toggle, CheckRow } from '../../components/ui/Controls';
import { Avatar } from '../../components/ui/Media';
import { Card, IconBox, KeyValue, Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, Skeleton, Alert, FormError, Spinner } from '../../components/ui/States';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { inr } from '../../data/placeholder';
import { api, now } from '../../api';
import { session } from '../../api/storage';
import { useApp } from '../../state/AppState';
import { useAuth } from '../../state/Auth';
import { useMutation, useQuery, fieldError } from '../../lib/hooks';
import { addDays, startOfDay, sameDay, dow, dayNum, monShort, time, DOW_LONG, dayLabel } from '../../lib/dates';
import { bookingPrice } from './BookingOptions';

function OptionRow({ selected, onClick, icon, tone, title, sub, children }) {
  return (
    <div className={`flex w-full flex-col rounded-lg bg-surface ${selected ? 'border-2 border-brand' : 'border border-subtle'}`}>
      <button type="button" aria-pressed={selected} onClick={onClick} className="flex w-full items-center gap-3 p-4 text-left">
        <IconBox tone={selected ? 'brand-subtle' : tone || 'subtle'}>
          <Icon name={icon} size={18} className={selected ? 'text-icon-brand' : 'text-icon-secondary'} />
        </IconBox>
        <span className="min-w-0 flex-1">
          <span className="block t-body-strong text-primary">{title}</span>
          <span className="block t-caption text-tertiary">{sub}</span>
        </span>
        <Radio checked={selected} />
      </button>
      {selected && children && <div className="flex flex-col gap-3 px-4 pb-4">{children}</div>}
    </div>
  );
}

const fmtCard = (v) =>
  v
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();
const fmtExp = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

/** C7 Mode, slot + pay — online / in-person, real open slots, then a simulated UPI / card payment. */
export default function ModeSlotPay() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { booking, setBooking, resetBooking } = useApp();
  const c = user.client;
  const pq = useQuery(() => api.client.psych(id), [id]);
  const p = pq.data;
  const [week, setWeek] = useState(() => (booking.start ? Math.max(0, Math.min(3, Math.floor((startOfDay(booking.start) - startOfDay(now())) / (7 * 864e5)))) : 0));
  const from = addDays(startOfDay(now()), week * 7);
  const sq = useQuery(() => api.client.slots({ psychId: id, from, days: 7 }), [id, week]);
  const [day, setDay] = useState(null);
  const [pay, setPay] = useState({ method: c.defaultPay === 'card' && c.cards.length ? 'card' : 'upi', upiId: c.upi || '', cardId: c.cards[0]?.id || 'new', number: '', exp: '', cvv: '', save: true });
  const [prep, setPrep] = useState('');
  const m = useMutation((payload) => api.client.book(payload));

  useEffect(() => {
    if (p && booking.psychId !== p.id) resetBooking({ psychId: p.id, option: p.package ? 'credit' : 'single', mode: p.modes.includes('Online') ? 'Online' : 'In-person' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id]);

  const slots = sq.data?.slots || [];
  const fits = (s) => s.mode === 'Both' || s.mode === booking.mode;
  const usable = slots.filter(fits);
  // Pick the first day with a slot (or the day of a pre-chosen slot).
  useEffect(() => {
    if (!sq.data) return;
    if (booking.start && usable.some((s) => s.start === booking.start)) setDay(startOfDay(booking.start));
    else if (!day || !usable.some((s) => sameDay(s.start, day))) setDay(usable[0] ? startOfDay(usable[0].start) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sq.data, booking.mode]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(from, i)), [from]);

  if (!p) {
    return (
      <ClientShell active="Discover">
        <MobileTopBar title="Book a session" />
        <main className="mx-auto max-w-app px-5 py-6 lg:px-12">{pq.error ? <ErrorState error={pq.error} onRetry={pq.reload} /> : <PageSkeleton cards={3} />}</main>
      </ClientShell>
    );
  }

  const { total, label } = bookingPrice(p, booking);
  const credit = Math.min(c.credit || 0, total);
  const due = total - credit;
  const daySlots = day ? usable.filter((s) => sameDay(s.start, day)) : [];
  const chosen = booking.start && usable.find((s) => s.start === booking.start);
  const when = chosen ? `${dayLabel(chosen.start)}, ${time(chosen.start)}` : 'Pick a time';
  const err = m.error;
  const payFields = ['upi', 'number', 'exp', 'cvv', 'card', 'payment'];

  const confirm = async () => {
    try {
      const s = await m.run({
        psychId: p.id,
        option: booking.option,
        customSessions: booking.customSessions,
        customSpread: booking.customSpread,
        mode: booking.mode,
        start: booking.start,
        regular: booking.regular,
        prepNote: prep,
        ref: session.get('fw.ref') || undefined,
        payment: due > 0 ? (pay.method === 'upi' ? { method: 'upi', upiId: pay.upiId, save: pay.save } : pay.cardId !== 'new' ? { method: 'card', cardId: pay.cardId } : { method: 'card', number: pay.number, exp: pay.exp, cvv: pay.cvv, save: pay.save }) : null,
      });
      resetBooking();
      navigate(`/booked/${s.id}`, { replace: true });
    } catch (e) {
      if (e.code === 'slot_taken') {
        setBooking({ start: null });
        sq.reload();
      }
    }
  };
  const cta = due > 0 ? `Request & pay ${inr(due)}` : 'Send request';
  const ready = !!chosen;

  const modes = (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2">
      {p.modes.includes('Online') && <OptionRow selected={booking.mode === 'Online'} onClick={() => setBooking({ mode: 'Online', start: null })} icon="video" title="Online" sub="Video session in Fitwell · from anywhere" />}
      {p.modes.includes('In-person') && p.clinic && (
        <OptionRow selected={booking.mode === 'In-person'} onClick={() => setBooking({ mode: 'In-person', start: null })} icon="users" title="In-person" sub={`${p.first}’s clinic · ${p.area}`} />
      )}
    </div>
  );
  const dayPicker = (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="flex-1 t-label text-secondary">
          {dayNum(days[0])} {monShort(days[0])} – {dayNum(days[6])} {monShort(days[6])}
        </span>
        <button type="button" aria-label="Previous week" disabled={week === 0} onClick={() => setWeek((w) => w - 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-icon-primary disabled:opacity-40">
          <Icon name="chevron-left" size={16} />
        </button>
        <button type="button" aria-label="Next week" disabled={week >= 3} onClick={() => setWeek((w) => w + 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-icon-primary disabled:opacity-40">
          <Icon name="chevron-right" size={16} />
        </button>
      </div>
      <div className="flex gap-1.5">
        {days.map((d) => {
          const has = usable.some((s) => sameDay(s.start, d));
          const sel = day && sameDay(day, d);
          return (
            <button
              key={d}
              type="button"
              disabled={!has || sq.loading}
              aria-pressed={!!sel}
              onClick={() => setDay(d)}
              className={`flex min-h-[62px] flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-2.5 ${sel ? 'bg-brand' : 'border border-subtle bg-surface'} disabled:cursor-not-allowed`}
            >
              <span className={`t-caption ${sel ? 'text-on-brand-muted' : 'text-tertiary'}`}>{dow(d)}</span>
              <span className={`t-title ${sel ? 'text-on-brand' : has ? 'text-primary' : 'text-disabled'}`}>{dayNum(d)}</span>
              {has && !sel && <span className="h-1 w-1 rounded-full bg-brand" />}
            </button>
          );
        })}
      </div>
    </div>
  );
  const times = sq.loading && !sq.data ? (
    <div className="flex flex-wrap gap-2">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-9 w-24 rounded-full" />
      ))}
    </div>
  ) : sq.error ? (
    <ErrorState compact error={sq.error} onRetry={sq.reload} title="Couldn’t load open times" />
  ) : sq.data?.paused ? (
    <Alert tone="warning">{p.first} has paused new bookings.</Alert>
  ) : !usable.length ? (
    <Alert tone="info" title={`No ${booking.mode.toLowerCase()} times this week`}>
      {week < 3 ? 'Try next week' : 'Try another mode'}, or message {p.first} after you request another time.
    </Alert>
  ) : (
    <div className="flex flex-wrap gap-2">
      {daySlots.map((s) => (
        <Chip key={s.start} selected={booking.start === s.start} onClick={() => setBooking({ start: s.start })}>
          {time(s.start)}
        </Chip>
      ))}
    </div>
  );
  const regular = chosen && (
    <Card className="flex items-center gap-3 p-4">
      <Icon name="repeat" size={20} className="text-icon-brand" />
      <div className="flex-1">
        <p className="t-body-strong text-primary">Make it a regular slot</p>
        <p className="t-caption text-tertiary">
          Optional · {(user.client.filters?.frequency || 'every 2 weeks').toLowerCase().replace('not sure yet', 'every 2 weeks')} on {DOW_LONG[new Date(chosen.start).getDay()]}, {time(chosen.start)}. Pay per session as you go.
        </p>
      </div>
      <Toggle checked={booking.regular} onChange={(v) => setBooking({ regular: v })} label="Make it a regular slot" />
    </Card>
  );
  const payment =
    due > 0 ? (
      <div className="flex flex-col gap-2.5">
        <Overline>Pay for this {booking.option === 'single' ? 'session' : 'package'}</Overline>
        <OptionRow selected={pay.method === 'upi'} onClick={() => setPay((x) => ({ ...x, method: 'upi' }))} icon="phone" title="UPI" sub={c.upi ? `${c.upi} · instant` : 'Any UPI app · instant'}>
          <Input label="UPI ID" value={pay.upiId} onChange={(v) => setPay((x) => ({ ...x, upiId: v.trim() }))} placeholder="name@okbank" status={fieldError(err, 'upi') ? 'error' : 'default'} hint={fieldError(err, 'upi') || 'You’ll approve the payment in your UPI app.'} />
          {!c.upi && (
            <CheckRow checked={pay.save} onChange={(v) => setPay((x) => ({ ...x, save: v }))}>
              <span className="text-secondary">Save for next time</span>
            </CheckRow>
          )}
        </OptionRow>
        <OptionRow selected={pay.method === 'card'} onClick={() => setPay((x) => ({ ...x, method: 'card' }))} icon="wallet" title="Card" sub={c.cards.length ? `${c.cards.length} saved · or add a new one` : 'Debit or credit card'}>
          {c.cards.map((k) => (
            <button key={k.id} type="button" onClick={() => setPay((x) => ({ ...x, cardId: k.id }))} className="flex items-center gap-2.5 text-left t-label text-primary">
              <Radio checked={pay.cardId === k.id} />
              {k.brand} ending {k.last4} · exp {k.exp}
            </button>
          ))}
          {c.cards.length > 0 && (
            <button type="button" onClick={() => setPay((x) => ({ ...x, cardId: 'new' }))} className="flex items-center gap-2.5 text-left t-label text-primary">
              <Radio checked={pay.cardId === 'new'} />
              Use a new card
            </button>
          )}
          {pay.cardId === 'new' && (
            <>
              <Input label="Card number" inputMode="numeric" autoComplete="cc-number" value={pay.number} onChange={(v) => setPay((x) => ({ ...x, number: fmtCard(v) }))} placeholder="4242 4242 4242 4242" status={fieldError(err, 'number') ? 'error' : 'default'} hint={fieldError(err, 'number')} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Expiry" inputMode="numeric" autoComplete="cc-exp" value={pay.exp} onChange={(v) => setPay((x) => ({ ...x, exp: fmtExp(v) }))} placeholder="MM/YY" status={fieldError(err, 'exp') ? 'error' : 'default'} hint={fieldError(err, 'exp')} />
                <Input label="CVV" inputMode="numeric" autoComplete="cc-csc" type="password" value={pay.cvv} onChange={(v) => setPay((x) => ({ ...x, cvv: v.replace(/\D/g, '').slice(0, 4) }))} placeholder="123" status={fieldError(err, 'cvv') ? 'error' : 'default'} hint={fieldError(err, 'cvv')} />
              </div>
              <CheckRow checked={pay.save} onChange={(v) => setPay((x) => ({ ...x, save: v }))}>
                <span className="text-secondary">Save this card</span>
              </CheckRow>
            </>
          )}
        </OptionRow>
        <p className="rounded-md bg-subtle p-3 t-caption text-tertiary">
          Test payments: any card like 4242 4242 4242 4242 works · 4000 0000 0000 0002 is declined · UPI ID fail@upi is declined.
        </p>
      </div>
    ) : (
      <Alert tone="success" title={booking.option === 'credit' ? 'Paid from your package' : 'Covered by your Fitwell credit'}>
        Nothing to pay today.
      </Alert>
    );
  const hold = (
    <div className="flex items-start gap-2.5 rounded-md bg-brand-muted p-3">
      <Icon name="lock" size={16} className="mt-0.5 text-icon-brand" />
      <p className="t-caption text-secondary">
        {booking.option === 'credit' ? `${p.first} confirms the time, then it’s booked.` : `We hold the payment until ${p.first} confirms (usually within a few hours). If ${p.pronoun === 'his' ? 'he' : p.pronoun === 'her' ? 'she' : 'they'} can’t, the hold is released in full.`}
      </p>
    </div>
  );
  const prepNote = (
    <label className="flex flex-col gap-1.5">
      <span className="t-label text-secondary">Anything you’d like {p.first} to know? (optional)</span>
      <textarea value={prep} onChange={(e) => setPrep(e.target.value.slice(0, 600))} rows={2} placeholder="A sentence is enough…" className="w-full resize-none rounded-md border border-default bg-surface p-3 t-body text-primary outline-none placeholder:text-tertiary focus:border-2 focus:border-focus" />
    </label>
  );
  const summary = (dark) => (
    <div className={`flex items-center gap-3 rounded-lg p-4 ${dark ? 'bg-inverse' : 'bg-brand-muted'}`}>
      <Avatar name={p.face} label={p.name} size="M" />
      <div className="min-w-0 flex-1">
        <p className={`t-body-strong ${dark ? 'text-on-brand' : 'text-primary'}`}>
          {p.name} · {label}
        </p>
        <p className={`t-caption ${dark ? 'text-on-brand-muted' : 'text-secondary'}`}>
          {when} · {booking.mode} · 50 min
        </p>
      </div>
      <span className={`t-title ${dark ? 'text-on-brand' : 'text-primary'}`}>{inr(due)}</span>
    </div>
  );
  const formErr = <FormError error={err && !payFields.includes(err.field) ? err : null} />;
  const policy = <p className="text-center t-caption text-tertiary">Free cancellation until {p.policy?.reschedule ?? 24} h before.</p>;

  return (
    <ClientShell active="Discover">
      <MobileTopBar title="Book a session" />

      {/* Mobile */}
      <main className="flex flex-col gap-6 px-5 pb-8 pt-3 lg:hidden">
        <div className="flex flex-col gap-2">
          <h1 className="t-h1 text-primary">When and where?</h1>
          <p className="t-body text-secondary">Choose online or in-person, then a time that works.</p>
        </div>
        {p.modes.length > 1 && (
          <section className="flex flex-col gap-3">
            <Overline>How would you like to meet?</Overline>
            {modes}
          </section>
        )}
        <section className="flex flex-col gap-3">
          <Overline>Day</Overline>
          {dayPicker}
        </section>
        <section className="flex flex-col gap-3">
          <Overline>{day ? `${dayLabel(day)} with ${p.first}` : 'Times'}</Overline>
          {times}
        </section>
        {regular}
        {prepNote}
        {payment}
        {hold}
        {summary(false)}
        {formErr}
      </main>
      <BottomBar>
        <Button full iconLeft="lock" onClick={confirm} loading={m.loading} loadingText={pay.method === 'upi' && due ? 'Waiting for UPI approval…' : 'Processing…'} disabled={!ready}>
          {ready ? cta : 'Pick a time first'}
        </Button>
        {policy}
      </BottomBar>

      {/* Desktop */}
      <main className="mx-auto hidden max-w-app gap-8 px-12 pb-12 pt-6 lg:flex">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Overline tone="brand">Step 2 of 2 · when and where</Overline>
            <h1 className="t-display-l text-primary">When and where?</h1>
            <p className="t-body-l text-secondary">Choose online or in-person, then a time that works for you. Times shown in your time zone (IST).</p>
          </div>
          <Card className="flex flex-col gap-4 p-6">
            <Overline>How would you like to meet?</Overline>
            {modes}
            <div className="flex items-center gap-2.5 rounded-md bg-subtle p-3">
              <Icon name="info" size={16} className="text-icon-secondary" />
              <p className="t-caption text-secondary">For in-person sessions, you’ll get the clinic address, {p.first}’s contact details and a booking number once confirmed.</p>
            </div>
          </Card>
          <Card className="flex flex-col gap-5 p-6">
            {dayPicker}
            <div className="flex flex-col gap-3">
              <Overline>{day ? `${dayLabel(day)} with ${p.first}` : 'Times'}</Overline>
              {times}
            </div>
          </Card>
          {regular}
          <Card className="p-6">{prepNote}</Card>
        </div>
        <aside className="sticky top-6 flex h-fit w-[420px] shrink-0 flex-col gap-5 rounded-xl border border-subtle bg-surface p-6 shadow-e2">
          {summary(true)}
          <div className="flex flex-col gap-2.5">
            <KeyValue k="Session" v={booking.option === 'single' ? 'Single · 50 min' : label} />
            <KeyValue k="Price" v={`${inr(total)} (set by ${p.first})`} />
            {credit > 0 && <KeyValue k="Fitwell credit" v={`– ${inr(credit)}`} />}
            <KeyValue k="Booking fee" v="₹0" />
            <KeyValue k="Mode" v={booking.mode} />
          </div>
          <hr className="border-subtle" />
          <div className="flex items-center justify-between">
            <span className="t-body-strong text-primary">Total today</span>
            <span className="t-num-l text-primary">{inr(due)}</span>
          </div>
          {payment}
          {hold}
          {formErr}
          <Button full iconLeft="lock" onClick={confirm} loading={m.loading} loadingText={pay.method === 'upi' && due ? 'Waiting for UPI approval…' : 'Processing…'} disabled={!ready}>
            {ready ? cta : 'Pick a time first'}
          </Button>
          {policy}
        </aside>
      </main>

      <Sheet open={m.loading && pay.method === 'upi' && due > 0} onClose={() => {}} width="lg:w-[420px]">
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          <Spinner size={40} className="text-brand" />
          <p className="t-h3 text-primary">Approve {inr(due)} in your UPI app</p>
          <p className="t-body text-secondary">We sent a collect request to {pay.upiId}. Keep this page open.</p>
        </div>
      </Sheet>
    </ClientShell>
  );
}
