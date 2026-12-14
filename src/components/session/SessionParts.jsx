import { useMemo, useState } from 'react';
import Icon from '../ui/Icon';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import Menu from '../ui/Menu';
import { Chip } from '../ui/Chip';
import { Avatar } from '../ui/Media';
import { Card, Glow, Overline } from '../ui/Surface';
import { Skeleton, ErrorState, Alert, FormError } from '../ui/States';
import { useToast } from '../ui/Toast';
import { ConfirmDialog } from '../ui/Dialogs';
import { api, now, inr } from '../../api';
import { useCopy, useMutation, useQuery } from '../../lib/hooks';
import { addDays, startOfDay, sameDay, dow, dayNum, monShort, time, dayLabel, when as whenLabel } from '../../lib/dates';

export function SuccessMark({ size = 104, icon = 'check', tone = 'brand' }) {
  const t = tone === 'accent' ? ['bg-accent-subtle', 'bg-accent-muted', 'bg-accent', 'text-icon-primary'] : tone === 'butter' ? ['bg-butter', 'bg-surface', 'bg-butter', 'text-icon-primary'] : ['bg-brand-muted', 'bg-brand-subtle', 'bg-brand', 'text-icon-on-brand'];
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <span className={`absolute inset-0 rounded-full ${t[0]}`} />
      <span className={`absolute rounded-full ${t[1]}`} style={{ inset: size * 0.13 }} />
      <span className={`absolute rounded-full ${t[2]}`} style={{ inset: size * 0.25 }} />
      <Icon name={icon} size={size * 0.24} className={`relative ${t[3]}`} />
    </span>
  );
}

/** Dark ticket with the date block. */
export function Ticket({ s, line }) {
  const end = new Date(s.end);
  const endLabel = `${((end.getHours() + 11) % 12) + 1}:${String(end.getMinutes()).padStart(2, '0')} ${end.getHours() >= 12 ? 'PM' : 'AM'}`;
  const inPerson = s.mode === 'In-person';
  return (
    <div className="relative flex items-center gap-4 overflow-hidden rounded-xl bg-inverse p-5">
      <Glow tone="c" className="-top-20 left-44 h-48 w-48" />
      <div className="relative flex w-15 flex-col items-center rounded-lg bg-accent px-3.5 py-2.5">
        <span className="t-overline text-primary">{dow(s.start).toUpperCase()}</span>
        <span className="t-num-l text-primary">{dayNum(s.start)}</span>
        <span className="t-overline text-primary">{monShort(s.start).toUpperCase()}</span>
      </div>
      <div className="relative flex min-w-0 flex-col gap-1">
        <p className="t-body-strong text-on-brand">
          {inPerson ? 'In-person' : 'Online'} session with {s.psych.first}
        </p>
        <p className="t-caption text-on-brand-muted">
          {time(s.start).replace(/ (AM|PM)/, '')} – {endLabel} · {inPerson ? 'please arrive 5 min early' : 'join 10 min early'}
        </p>
        {line && <p className="t-caption text-on-brand-muted">{line}</p>}
      </div>
    </div>
  );
}

export function Qr({ value = '' }) {
  // Deterministic decorative pattern from the booking number (stand-in for a real QR code).
  const cells = useMemo(() => {
    let h = 7;
    return Array.from({ length: 49 }, (_, i) => {
      h = (h * 31 + value.charCodeAt(i % (value.length || 1)) + i) % 97;
      const r = Math.floor(i / 7);
      const c = i % 7;
      const corner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      return corner || h % 3 === 0;
    });
  }, [value]);
  return (
    <span className="grid h-14 w-14 shrink-0 grid-cols-7 gap-px" aria-hidden>
      {cells.map((on, i) => (
        <span key={i} className={on ? 'rounded-[1px] bg-ink' : ''} />
      ))}
    </span>
  );
}

export function BookingNumber({ no }) {
  const toast = useToast();
  const [state, copy] = useCopy();
  return (
    <div className="flex items-center gap-3.5 rounded-lg border border-subtle bg-surface p-4">
      <Qr value={no} />
      <div className="min-w-0 flex-1">
        <Overline>Booking number</Overline>
        <p className="t-num-m text-primary lg:t-num-l">{no}</p>
        <p className="t-caption text-tertiary">Show this at reception</p>
      </div>
      <button
        type="button"
        aria-label="Copy booking number"
        className="p-2 text-icon-primary"
        onClick={async () => {
          if (navigator.share) {
            try {
              await navigator.share({ title: 'Fitwell booking', text: no });
              return;
            } catch {
              /* fall back to copy */
            }
          }
          const ok = await copy(no);
          if (ok) toast.success('Booking number copied.');
          else toast.error(`Couldn’t copy — your booking number is ${no}.`);
        }}
      >
        <Icon name={state === 'copied' ? 'check' : 'share'} size={18} />
      </button>
    </div>
  );
}

function CopyLink({ text }) {
  const [state, copy] = useCopy();
  return (
    <button type="button" className="t-label-s text-brand" onClick={() => copy(text)}>
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select to copy' : 'Copy'}
    </button>
  );
}

export function MapCard({ clinic, wide }) {
  const [state, copy] = useCopy();
  if (!clinic) return null;
  return (
    <Card className="flex flex-col gap-3.5 p-4">
      <Overline>Where</Overline>
      <div className="relative h-[150px] overflow-hidden rounded-lg bg-subtle" aria-label={`Map: ${clinic.name}`}>
        <span className="absolute left-1/4 top-6 h-[90px] w-1/2 rounded-full bg-brand-subtle" />
        <span className="absolute bottom-4 right-6 h-14 w-24 rounded-full bg-lilac" />
        <span className="absolute inset-x-0 top-12 h-2.5 bg-surface" />
        <span className="absolute inset-y-0 left-1/3 w-2.5 bg-surface" />
        <span className="absolute inset-x-0 bottom-10 h-1.5 bg-surface" />
        <span className="absolute inset-y-0 right-1/4 w-1.5 bg-surface" />
        <span className="absolute left-1/2 top-[38px] flex -translate-x-1/2 flex-col items-center">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-icon-primary shadow-e2">
            <Icon name="heart" size={16} />
          </span>
          <span className="h-2.5 w-[3px] rounded-[1px] bg-accent" />
        </span>
        <span className={`absolute top-[96px] rounded-full bg-surface px-2.5 py-1 t-label-s text-primary shadow-e1 ${wide ? 'left-[56%]' : 'left-[52%]'}`}>{clinic.name}</span>
      </div>
      <div>
        <p className="t-body-strong text-primary">
          {clinic.name}
          {clinic.floor ? `, ${clinic.floor}` : ''}
        </p>
        <p className="t-caption text-secondary">{clinic.address}</p>
        {clinic.landmark && <p className="t-caption text-tertiary">Landmark: {clinic.landmark}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button size="M" icon="arrow-right" href={`https://maps.google.com/?q=${encodeURIComponent(clinic.address)}`} target="_blank" rel="noreferrer">
          Directions
        </Button>
        <Button size="M" variant="secondary" onClick={() => copy(clinic.address)}>
          {state === 'copied' ? 'Copied' : state === 'failed' ? 'Couldn’t copy' : 'Copy address'}
        </Button>
      </div>
    </Card>
  );
}

export function ContactCard({ s, onMessage }) {
  const p = s.psych;
  const share = p.share || {};
  const rows = [share.phone && p.phone && ['phone', p.phone], share.email && p.email && ['message', p.email]].filter(Boolean);
  return (
    <Card className="flex flex-col gap-3.5 p-4">
      <Overline>Your psychologist’s contact</Overline>
      <div className="flex items-center gap-3">
        <Avatar name={p.face} label={p.name} size="M" />
        <div>
          <p className="t-body-strong text-primary">{p.name}</p>
          <p className="t-caption text-tertiary">{p.role}</p>
        </div>
      </div>
      {rows.length > 0 ? (
        <div className="flex flex-col gap-2">
          {rows.map(([i, v]) => (
            <div key={v} className="flex items-center gap-2.5">
              <Icon name={i} size={16} className="text-icon-brand" />
              <span className="flex-1 t-label text-primary">{v}</span>
              <CopyLink text={v} />
            </div>
          ))}
        </div>
      ) : (
        <p className="t-caption text-tertiary">{p.first} prefers messages in Fitwell.</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {share.phone && p.phone ? (
          <Button size="M" variant="secondary" iconLeft="phone" href={`tel:${p.phone.replace(/\s/g, '')}`}>
            Call
          </Button>
        ) : (
          <span />
        )}
        <Button size="M" variant="secondary" iconLeft="message" onClick={onMessage}>
          Message
        </Button>
      </div>
    </Card>
  );
}

export function Tips({ title, items }) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <Overline>{title}</Overline>
      {items.map(([i, t, onClick]) => (
        <div key={t} className="flex items-center gap-2.5">
          <Icon name={i} size={20} className="text-icon-brand" />
          {onClick ? (
            <button type="button" onClick={onClick} className="text-left t-label text-brand">
              {t}
            </button>
          ) : (
            <span className="t-label text-primary">{t}</span>
          )}
        </div>
      ))}
    </Card>
  );
}

const icsDate = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Add to calendar: Google Calendar link + downloadable .ics file. */
export function AddToCalendar({ s, children, variant = 'secondary', size = 'M', full, className }) {
  const toast = useToast();
  const title = `Session with ${s.psych.name}`;
  const where = s.mode === 'In-person' ? s.psych.clinic?.address || '' : 'Online · Fitwell video room';
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${icsDate(s.start)}/${icsDate(s.end)}&details=${encodeURIComponent(`Booking ${s.no || ''}`)}&location=${encodeURIComponent(where)}`;
  const ics = () => {
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fitwell//EN', 'BEGIN:VEVENT', `UID:${s.id}@fitwell`, `DTSTAMP:${icsDate(now())}`, `DTSTART:${icsDate(s.start)}`, `DTEND:${icsDate(s.end)}`, `SUMMARY:${title}`, `LOCATION:${where}`, `DESCRIPTION:Booking ${s.no || ''}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
      a.download = `fitwell-${s.no || s.id}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success('Calendar file downloaded.');
    } catch {
      toast.error('Downloads are blocked here — use Google Calendar instead.');
    }
  };
  return (
    <Menu
      label="Add to calendar"
      align="left"
      className={full ? 'w-full' : ''}
      triggerClassName={className || `inline-flex ${full ? 'w-full' : ''} items-center justify-center gap-2 rounded-full ${size === 'M' ? 'h-10 px-4' : 'h-13 px-6'} t-body-strong ${variant === 'ghost' ? 'text-brand hover:bg-brand-muted' : 'border border-default bg-surface text-primary hover:bg-brand-muted'}`}
      trigger={
        children || (
          <>
            <Icon name="calendar" size={18} />
            Add to calendar
          </>
        )
      }
      items={[
        { label: 'Google Calendar', icon: 'calendar', onClick: () => window.open(google, '_blank', 'noopener') },
        { label: 'Apple / Outlook (.ics file)', icon: 'download', onClick: ics },
      ]}
    />
  );
}

/** Slot picker sheet used for rescheduling (both roles) and suggesting a time. */
export function SlotSheet({ open, onClose, title, subtitle, psychId, role, session: s, onPick, confirmLabel = 'Move session' }) {
  const [week, setWeek] = useState(0);
  const [pick, setPick] = useState(null);
  const from = addDays(startOfDay(now()), week * 7);
  const q = useQuery(() => (role === 'practitioner' ? api.practice.mySlots({ from, days: 7, exceptSessionId: s?.id }) : api.client.slots({ psychId, from, days: 7, exceptSessionId: s?.id })), [week, psychId, open], { enabled: open });
  const m = useMutation((slot) => onPick(slot));
  const slots = (q.data?.slots || []).filter((x) => !s || x.mode === 'Both' || x.mode === s.mode || role === 'practitioner');
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const close = () => {
    if (m.loading) return;
    setPick(null);
    m.reset();
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      width="lg:w-[560px]"
      title={<p className="t-h2 text-primary">{title}</p>}
      footer={
        <div className="flex flex-col gap-2.5 lg:flex-row lg:justify-end">
          <Button variant="secondary" onClick={close} disabled={m.loading}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              try {
                await m.run(pick);
                setPick(null);
                onClose();
              } catch (e) {
                if (e.code === 'slot_taken') q.reload();
              }
            }}
            loading={m.loading}
            loadingText="Saving…"
            disabled={!pick}
          >
            {pick ? `${confirmLabel} · ${dayLabel(pick.start).split(' ').slice(0, 2).join(' ')} ${time(pick.start)}` : 'Pick a time'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {subtitle && <p className="t-body text-secondary">{subtitle}</p>}
        <div className="flex items-center gap-2">
          <span className="flex-1 t-label text-secondary">
            {dayNum(days[0])} {monShort(days[0])} – {dayNum(days[6])} {monShort(days[6])}
          </span>
          <button type="button" aria-label="Previous week" disabled={week === 0} onClick={() => setWeek((w) => w - 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle text-icon-primary disabled:opacity-40">
            <Icon name="chevron-left" size={16} />
          </button>
          <button type="button" aria-label="Next week" disabled={week >= 3} onClick={() => setWeek((w) => w + 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle text-icon-primary disabled:opacity-40">
            <Icon name="chevron-right" size={16} />
          </button>
        </div>
        {q.loading && !q.data ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : q.error ? (
          <ErrorState compact error={q.error} onRetry={q.reload} />
        ) : !slots.length ? (
          <Alert tone="info" title="No open times this week">
            Try the next week.
          </Alert>
        ) : (
          <div className="flex flex-col gap-3">
            {days
              .filter((d) => slots.some((x) => sameDay(x.start, d)))
              .map((d) => (
                <div key={d} className="flex flex-col gap-2">
                  <p className="t-label text-primary">{dayLabel(d)}</p>
                  <div className="flex flex-wrap gap-2">
                    {slots
                      .filter((x) => sameDay(x.start, d))
                      .map((x) => (
                        <Chip key={x.start} selected={pick?.start === x.start} onClick={() => setPick(x)}>
                          {time(x.start)}
                          {x.mode === 'In-person' ? ' · In-person' : ''}
                        </Chip>
                      ))}
                  </div>
                </div>
              ))}
          </div>
        )}
        <FormError error={m.error} />
      </div>
    </Sheet>
  );
}

/** Cancel with policy preview. */
export function CancelDialog({ open, onClose, s, role, onDone }) {
  const toast = useToast();
  const terms = s?.cancelTerms;
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={s?.status === 'requested' ? 'Withdraw this request?' : 'Cancel this session?'}
      body={
        s && (
          <div className="flex flex-col gap-3">
            <p>
              {role === 'client' ? `${s.psych.name}` : s.client.name} · {whenLabel(s.start)} · {s.mode}
            </p>
            {terms && (
              <Alert tone={terms.late ? 'warning' : 'success'} title={terms.late ? 'Late cancellation' : role === 'practitioner' ? 'Full refund to the client' : 'Free cancellation'}>
                {terms.text}
              </Alert>
            )}
          </div>
        )
      }
      reason={role === 'practitioner' ? 'Message to the client (optional)' : 'Anything you’d like to tell us? (optional)'}
      confirmLabel={s?.status === 'requested' ? 'Withdraw request' : 'Cancel session'}
      cancelLabel="Keep it"
      tone="danger"
      onConfirm={async (reason) => {
        const r = await api.client.cancel({ id: s.id, reason });
        toast.success(r.refunded ? `Cancelled · ${inr(r.refunded)} ${s.status === 'requested' ? 'hold released' : 'refunded'}` : 'Cancelled.');
        onDone?.(r);
      }}
    />
  );
}
