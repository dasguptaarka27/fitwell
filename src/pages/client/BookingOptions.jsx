import { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import { Radio, Stepper } from '../../components/ui/Controls';
import { Avatar } from '../../components/ui/Media';
import { PageSkeleton, ErrorState, Alert } from '../../components/ui/States';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { spreadOptions, inr } from '../../data/placeholder';
import { api } from '../../api';
import { useApp } from '../../state/AppState';
import { useQuery } from '../../lib/hooks';

/** Price of the current booking choice (mirrors the server's priceFor). */
export function bookingPrice(p, b) {
  if (b.option === 'credit' && p.package) return { total: 0, label: `Package session (${p.package.left} left)` };
  if (b.option === 'custom' && p.custom) {
    const n = Math.max(p.custom.min, b.customSessions);
    return { total: n * p.custom.each, label: `${n}-session custom package` };
  }
  const pack = p.packs.find((k) => `pack${k.sessions}` === b.option);
  if (pack) return { total: pack.total, label: `${pack.sessions}-session pack` };
  return { total: p.price, label: 'Single session' };
}

function CustomPackage({ p, selected, onSelect }) {
  const { booking, setBooking } = useApp();
  const n = Math.max(p.custom.min, booking.customSessions);
  const total = n * p.custom.each;
  const weeks = { 'Every week': n, 'Every 2 weeks': n * 2, 'Every month': n * 4 }[booking.customSpread];
  return (
    <div className={`relative flex flex-col gap-4 rounded-lg border bg-accent-subtle p-5 ${selected ? 'border-2 border-brand' : 'border-strong'}`} onClick={onSelect}>
      <button type="button" className="flex items-center gap-2.5 text-left" aria-pressed={selected}>
        <Radio checked={selected} />
        <span className="flex-1 t-body-strong text-primary">Build your own package</span>
        <Tag tone="accent">Custom</Tag>
      </button>
      <div className="flex items-center gap-3">
        <span className="flex-1 t-label text-secondary">Sessions</span>
        <Stepper value={n} min={p.custom.min} max={12} onChange={(v) => setBooking({ customSessions: v, option: 'custom' })} />
      </div>
      <label className="flex items-center gap-3">
        <span className="flex-1 t-label text-secondary">Spread over</span>
        <span className="relative">
          <select value={booking.customSpread} onChange={(e) => setBooking({ customSpread: e.target.value, option: 'custom' })} className="h-10 appearance-none rounded-md border border-default bg-surface pl-3 pr-8 t-label text-primary">
            {spreadOptions.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <Icon name="chevron-down" size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-icon-secondary" />
        </span>
      </label>
      <div className="rounded-md bg-surface px-3.5 py-3">
        <p className="t-body-strong text-primary">
          {inr(total)} for {n} sessions
        </p>
        <p className="t-caption text-tertiary">
          {inr(p.custom.each)} each · about {weeks} weeks · {p.custom.auto ? 'confirmed instantly' : `${p.first} confirms within 24 h`}
        </p>
      </div>
    </div>
  );
}

/** C6 Booking options — single session first, optional fixed packs, or a custom package. */
export default function BookingOptions() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { booking, setBooking, filters, resetBooking } = useApp();
  const q = useQuery(() => api.client.psych(id), [id]);
  const p = q.data;

  useEffect(() => {
    if (!p) return;
    if (booking.psychId !== p.id) resetBooking({ psychId: p.id, option: p.package ? 'credit' : 'single', mode: p.modes.includes('Online') ? 'Online' : 'In-person' });
    if (params.get('option') === 'custom' && p.custom) setBooking({ option: 'custom', customSessions: Math.max(p.custom.min, booking.customSessions) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id]);

  if (!p) {
    return (
      <ClientShell active="Discover">
        <MobileTopBar title="Book a session" />
        <main className="mx-auto max-w-app px-5 py-6 lg:px-12">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={4} cols="lg:grid-cols-4" />}</main>
      </ClientShell>
    );
  }

  const blocked = p.pending ? 'pending' : p.paused || p.status !== 'live' ? 'paused' : null;
  const choose = (option) => setBooking({ option });
  const { total, label } = bookingPrice(p, booking);
  const inBudget = p.price >= filters.budget[0] && p.price <= filters.budget[1];
  const cta = total ? `Continue · ${inr(total)}` : 'Continue';
  const next = () => navigate(`/book/${p.id}/when`);

  const opts = [
    ...(p.package
      ? [{ key: 'credit', title: 'Use a package session', sub: `${p.package.left} of ${p.package.sessions} left · already paid`, price: '₹0', note: 'from your package', noteBrand: true, tag: 'Yours' }]
      : []),
    { key: 'single', title: 'Single session', sub: 'Pay as you go — most people start here', price: inr(p.price), note: 'per session', noteBrand: false, tag: null },
    ...p.packs.map((k, i) => ({
      key: `pack${k.sessions}`,
      title: `${k.sessions}-session pack`,
      sub: `${inr(k.each)} each · valid ${k.weeks} weeks`,
      price: inr(k.total),
      note: k.save ? `save ${inr(k.save)}` : 'same as single',
      noteBrand: true,
      tag: i === 0 ? 'Popular' : null,
    })),
  ];

  const benefits = [
    ['bg-lilac', 'user', 'Same psychologist every session'],
    ['bg-butter', 'repeat', 'Unused package sessions move with you if you switch'],
    ['bg-brand-subtle', 'clock', `Free reschedule or cancel up to ${p.policy?.reschedule ?? 24} h before`],
  ];

  return (
    <ClientShell active="Discover">
      <MobileTopBar title="Book a session" />
      <main className="mx-auto flex max-w-app flex-col gap-6 px-5 pb-8 pt-3 lg:gap-7 lg:px-12 lg:pb-12 lg:pt-6">
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-2 t-label text-secondary">
            <Avatar name={p.face} label={p.name} size="S" />
            Booking with {p.name}
          </span>
          <h1 className="t-h1 text-primary lg:t-display-l">How would you like to book?</h1>
          <p className="t-body text-secondary">Prices are set by {p.first}. Start with one session — packages are optional and only save you money.</p>
        </div>
        {blocked === 'pending' && (
          <Alert tone="warning" title={`You already have a request waiting for ${p.first}`} action={<Button size="M" variant="secondary" to="/sessions">View</Button>}>
            You can change its time from Sessions while you wait.
          </Alert>
        )}
        {blocked === 'paused' && <Alert tone="warning" title={`${p.first} isn’t taking new bookings right now`}>Save the profile and check back soon, or see other matches.</Alert>}

        <div className={`flex flex-col gap-3 lg:grid lg:grid-cols-4 lg:gap-6 ${blocked ? 'pointer-events-none opacity-50' : ''}`}>
          {opts.map((o) => {
            const sel = booking.option === o.key;
            return (
              <button
                key={o.key}
                type="button"
                aria-pressed={sel}
                onClick={() => choose(o.key)}
                className={`flex items-center gap-4 rounded-lg bg-surface p-5 text-left transition-shadow lg:flex-col lg:items-start lg:gap-3.5 lg:rounded-xl lg:p-6 ${sel ? 'border-2 border-brand shadow-e2' : 'border border-subtle'}`}
              >
                <Radio checked={sel} className="lg:hidden" />
                <span className="flex min-w-0 flex-1 flex-col gap-1 lg:w-full lg:flex-none">
                  <span className="flex items-center gap-2">
                    <span className="t-body-strong text-primary lg:t-title lg:flex-1">{o.title}</span>
                    {o.tag && (
                      <Tag tone="accent" className="lg:hidden">
                        {o.tag}
                      </Tag>
                    )}
                    <Radio checked={sel} className="hidden lg:block" />
                  </span>
                  <span className="t-caption text-tertiary lg:hidden">{o.sub}</span>
                </span>
                <span className="flex flex-col items-end lg:items-start">
                  <span className="t-num-m text-primary lg:t-num-xl">{o.price}</span>
                  <span className={`t-caption lg:t-label ${o.noteBrand ? 'text-brand' : 'text-tertiary lg:text-brand'}`}>{o.note}</span>
                </span>
                <span className="hidden t-caption text-secondary lg:block">{o.sub}</span>
                {(o.tag || o.key === 'single') && (
                  <Tag tone="accent" className="hidden lg:inline-flex">
                    {o.key === 'single' ? 'Recommended to start' : o.tag}
                  </Tag>
                )}
              </button>
            );
          })}
          {p.custom && <CustomPackage p={p} selected={booking.option === 'custom'} onSelect={() => booking.option !== 'custom' && choose('custom')} />}
        </div>

        <div className={`flex items-center gap-3 rounded-lg p-4 ${inBudget ? 'bg-brand-muted' : 'bg-butter'}`}>
          <Icon name={inBudget ? 'check' : 'info'} size={18} className="text-icon-brand" />
          <p className="t-label text-primary">
            {inr(p.price)} {inBudget ? 'sits inside' : 'is outside'} your {inr(filters.budget[0])}–{filters.budget[1].toLocaleString('en-IN')} per-session budget.
          </p>
        </div>
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-3">
          {benefits.map(([bg, icon, text]) => (
            <div key={text} className={`flex items-center gap-3 rounded-lg p-4 ${bg}`}>
              <Icon name={icon} size={20} className="text-icon-primary" />
              <p className="t-label text-primary">{text}</p>
            </div>
          ))}
        </div>
        <div className="hidden items-center gap-4 rounded-full border border-subtle bg-surface py-4 pl-6 pr-4 shadow-e2 lg:flex">
          <Avatar name={p.face} label={p.name} size="M" />
          <div className="flex-1">
            <p className="t-body-strong text-primary">
              {p.name} · {label}
            </p>
            <p className="t-caption text-tertiary">{p.modes.join(' or ')} · choose your slot next</p>
          </div>
          <span className="t-num-m text-primary">{inr(total)}</span>
          <Button icon="arrow-right" onClick={next} disabled={!!blocked}>
            {cta}
          </Button>
        </div>
      </main>
      <BottomBar>
        <Button full icon="arrow-right" onClick={next} disabled={!!blocked}>
          {cta}
        </Button>
      </BottomBar>
    </ClientShell>
  );
}
