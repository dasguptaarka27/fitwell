import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Input from '../../components/ui/Input';
import Sheet from '../../components/ui/Sheet';
import StatTile from '../../components/ui/StatTile';
import { Segmented, Toggle, Stepper, CheckRow } from '../../components/ui/Controls';
import { VerifyBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Media';
import { Card, Overline } from '../../components/ui/Surface';
import { Skeleton, ErrorState, FormError, Alert } from '../../components/ui/States';
import { ConfirmDialog } from '../../components/ui/Dialogs';
import { useToast } from '../../components/ui/Toast';
import { PracticeShell, PageHeader, HeaderIconButton } from '../../components/layout/Shells';
import PracticeSessionSheet from '../../components/session/PracticeSessionSheet';
import { api, now } from '../../api';
import { useCopy, useMutation, useQuery, useTick } from '../../lib/hooks';
import { addDays, startOfWeek, startOfDay, sameDay, dow, dayNum, monShort, hourLabel, hoursRange, time, dayLabel, MONTHS_LONG, atHour } from '../../lib/dates';

const HOUR_PX = 52;
const START = 8;
const END = 22;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const EVENT_STYLE = {
  Online: { box: 'bg-brand-subtle', bar: 'bg-brand', sub: 'text-secondary', icon: 'video', name: 'text-primary' },
  'In-person': { box: 'bg-accent-subtle', bar: 'bg-accent', sub: 'text-accent', icon: 'users', name: 'text-primary' },
  requested: { box: 'border border-dashed border-accent bg-butter', bar: '', sub: 'text-secondary', icon: 'clock', name: 'text-primary' },
  open: { box: 'border border-strong bg-surface hover:bg-brand-muted', bar: '', sub: 'text-secondary', icon: null, name: 'text-brand' },
  blocked: { box: 'bg-subtle', bar: '', sub: 'text-secondary', icon: 'lock', name: 'text-secondary' },
};
const weekLabel = (ws) => {
  const we = addDays(ws, 6);
  return `${dayNum(ws)} ${monShort(ws) !== monShort(we) ? `${monShort(ws)} ` : ''}– ${dayNum(we)} ${MONTHS_LONG[new Date(we).getMonth()]} ${new Date(we).getFullYear()}`;
};

function WeekGrid({ c, onSession, onOpen, onBlock }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(c.weekStart, i));
  const hours = Array.from({ length: END - START }, (_, i) => START + i);
  const t = now();
  const nowH = new Date(t).getHours() + new Date(t).getMinutes() / 60;
  const events = (d) => {
    const ses = c.sessions.filter((s) => sameDay(s.start, d)).map((s) => ({ key: s.id, start: s.start, dur: 1, kind: s.status === 'requested' ? 'requested' : s.mode, name: s.client.name, sub: s.status === 'requested' ? 'Request' : `${s.source === 'referral' ? 'Referral' : 'Platform'}${s.index === 1 ? ' · 1st' : ''}${s.status === 'completed' ? ' · done' : ''}`, onClick: () => onSession(s.id) }));
    const blk = c.blocks.filter((b) => sameDay(b.start, d)).map((b) => ({ key: `${b.id}-${b.start}`, start: b.start, dur: (b.end - b.start) / 3600000, kind: 'blocked', name: b.label, sub: b.repeat ? 'Weekly' : 'Blocked', onClick: () => onBlock(b) }));
    const open = c.open.filter((o) => sameDay(o.start, d)).map((o) => ({ key: `o${o.start}`, start: o.start, dur: 1, kind: 'open', name: 'Open', sub: o.mode === 'Both' ? 'Online · in-person' : o.mode, onClick: () => onOpen(o) }));
    return [...blk, ...open, ...ses];
  };
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-subtle bg-surface p-4">
      <div className="grid grid-cols-[58px_repeat(7,1fr)] pb-2">
        <span />
        {days.map((d, i) => {
          const h = c.hours[i];
          const today = sameDay(d, t);
          return (
            <div key={d} className="flex flex-col items-center gap-1">
              <span className="t-caption text-tertiary">{DAYS[i]}</span>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full t-body-strong ${today ? 'bg-accent text-primary' : !h.on ? 'text-tertiary' : 'text-primary'}`}>{dayNum(d)}</span>
              {h.on && h.mode !== 'Online' ? <span className="rounded-full bg-accent-subtle px-2 py-0.5 t-label-s text-accent">{h.mode === 'Both' ? 'Both' : 'In-person'}</span> : <span className="h-5" />}
            </div>
          );
        })}
      </div>
      <div className="relative grid grid-cols-[58px_repeat(7,1fr)]" style={{ height: hours.length * HOUR_PX }}>
        <div className="relative">
          {hours.map((h, i) => (
            <span key={h} className="absolute left-0 -translate-y-1/2 t-caption text-tertiary" style={{ top: i * HOUR_PX }}>
              {hourLabel(h)}
            </span>
          ))}
        </div>
        {days.map((d, di) => (
          <div key={d} className={`relative border-l border-subtle ${!c.hours[di].on ? 'bg-subtle' : ''}`}>
            {hours.map((h, i) => (
              <span key={h} className="absolute inset-x-0 border-t border-subtle" style={{ top: i * HOUR_PX }} />
            ))}
            {events(d).map((e) => {
              const s = EVENT_STYLE[e.kind];
              const hr = new Date(e.start).getHours() + new Date(e.start).getMinutes() / 60;
              if (hr < START || hr >= END) return null;
              return (
                <button
                  key={e.key}
                  type="button"
                  onClick={e.onClick}
                  title={`${e.name} · ${time(e.start)}`}
                  className={`absolute inset-x-1 flex flex-col gap-0.5 overflow-hidden rounded-[8px] py-1.5 pl-2.5 pr-2 text-left ${s.box}`}
                  style={{ top: (hr - START) * HOUR_PX + 3, height: Math.max(e.dur * HOUR_PX - 6, 24) }}
                >
                  {s.bar && <span className={`absolute inset-y-0 left-0 w-[3px] ${s.bar}`} />}
                  <span className={`flex items-center gap-1 truncate t-label-s ${s.name}`}>
                    {s.icon && <Icon name={s.icon} size={12} />}
                    {e.name}
                  </span>
                  <span className={`truncate t-caption ${s.sub}`}>{e.sub}</span>
                </button>
              );
            })}
            {sameDay(d, t) && nowH >= START && nowH < END && (
              <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: (nowH - START) * HOUR_PX }}>
                <span className="-ml-1 h-2 w-2 rounded-full bg-accent" />
                <span className="h-0.5 flex-1 bg-accent" />
                <span className="absolute -top-2.5 left-1 rounded-full bg-accent px-1.5 t-label-s text-primary">{time(t).replace(/ (AM|PM)/, '')}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SessionModes({ c }) {
  const toast = useToast();
  const value = c.modes.length === 2 ? 'Both' : c.modes[0];
  const m = useMutation((modes) => api.practice.saveAvailability({ modes, clinic: c.clinic, hours: c.hours }));
  const set = async (v) => {
    const modes = v === 'Both' ? ['Online', 'In-person'] : [v];
    if (modes.includes('In-person') && !c.clinic?.address) {
      toast.info('Add your clinic address in Availability first.');
      return;
    }
    try {
      await m.run(modes);
      toast.success(`Clients can now book ${v === 'Both' ? 'online or in-person' : v.toLowerCase()} sessions.`);
    } catch (e) {
      toast.error(e);
    }
  };
  return (
    <Card className="flex flex-col gap-3.5 p-5">
      <Overline tone="brand">Session modes</Overline>
      <p className="t-title text-primary">How you offer sessions</p>
      <div className={m.loading ? 'pointer-events-none opacity-60' : ''}>
        <Segmented options={['Online', 'In-person', 'Both']} value={value} onChange={set} />
      </div>
      {value !== 'Online' && c.clinic && (
        <div className="flex gap-2.5 rounded-lg bg-accent-subtle p-3">
          <Icon name="home" size={18} className="text-icon-accent" />
          <div className="min-w-0 flex-1">
            <p className="t-body-strong text-primary">{c.clinic.name}</p>
            <p className="t-caption text-secondary">{c.clinic.address}</p>
          </div>
          <Button size="M" variant="ghost" to="/practice/onboarding/availability">
            Edit
          </Button>
        </div>
      )}
      <p className="t-caption text-tertiary">In-person bookings get a booking number, this address and your clinic phone automatically.</p>
    </Card>
  );
}

function WeeklyHours({ c }) {
  const toast = useToast();
  const [saving, setSaving] = useState(null);
  const toggle = async (i, on) => {
    setSaving(i);
    const hours = c.hours.map((h, j) => (j === i ? { ...h, on } : h));
    try {
      await api.practice.saveAvailability({ modes: c.modes, clinic: c.clinic, hours });
      toast.success(`${DAYS[i]} ${on ? 'open' : 'closed'} for bookings.`);
    } catch (e) {
      toast.error(e);
    } finally {
      setSaving(null);
    }
  };
  return (
    <Card className="flex flex-col gap-1.5 p-5">
      <div className="flex items-center">
        <Overline tone="brand" className="flex-1">
          Weekly hours
        </Overline>
        <Button size="M" variant="ghost" to="/practice/onboarding/availability">
          Edit
        </Button>
      </div>
      {c.hours.map((d, i) => (
        <div key={DAYS[i]} className={`flex items-center gap-2.5 py-1 ${saving === i ? 'opacity-50' : ''}`}>
          <Toggle checked={d.on} onChange={(v) => toggle(i, v)} label={`${DAYS[i]} available`} />
          <span className="w-9 t-body-strong text-primary">{DAYS[i]}</span>
          <span className={`flex-1 t-body ${d.on ? 'text-primary' : 'text-tertiary'}`}>{d.on ? hoursRange(d.start, d.end) : 'Off'}</span>
          {d.on && <Tag tone={d.mode === 'In-person' ? 'accent' : d.mode === 'Both' ? 'lilac' : 'brand'}>{d.mode}</Tag>}
        </div>
      ))}
    </Card>
  );
}

function Intake({ c }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const save = async (patch, msg) => {
    setBusy(true);
    try {
      if ('paused' in patch) await api.practice.setPaused({ paused: patch.paused });
      else await api.practice.saveAvailability({ modes: c.modes, clinic: c.clinic, hours: c.hours, intake: patch });
      toast.success(msg);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className={`flex flex-col gap-3 p-5 ${busy ? 'pointer-events-none opacity-70' : ''}`}>
      <Overline tone="brand">Intake</Overline>
      <div className="flex items-center justify-between gap-2">
        <span className="t-body text-secondary">Max new clients / month</span>
        <Stepper value={c.intake.maxNew} min={0} max={20} onChange={(v) => save({ maxNew: v }, `Up to ${v} new clients a month.`)} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="t-body text-secondary">Buffer between sessions</span>
        <Stepper value={c.intake.buffer / 5} min={0} max={12} format={(v) => `${v * 5}m`} onChange={(v) => save({ buffer: v * 5 }, `${v * 5}-minute buffer between sessions.`)} />
      </div>
      <div className="flex items-center justify-between">
        <span className="t-body text-secondary">Pause new requests</span>
        <Toggle checked={c.intake.paused} onChange={(v) => save({ paused: v }, v ? 'New bookings paused. Existing clients can still book.' : 'You’re taking new bookings again.')} label="Pause new requests" />
      </div>
    </Card>
  );
}

function BlockSheet({ open, onClose, initial }) {
  const toast = useToast();
  const [f, setF] = useState({ day: '', hour: 13, hours: 1, label: '', repeat: false });
  useEffect(() => {
    if (open) {
      const t = initial || atHour(addDays(startOfDay(now()), 1), 13);
      setF({ day: new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 10), hour: new Date(t).getHours(), hours: 1, label: '', repeat: false });
    }
  }, [open, initial]);
  const m = useMutation(() => {
    const [y, mo, da] = f.day.split('-').map(Number);
    return api.practice.block({ start: new Date(y, mo - 1, da, f.hour).getTime(), hours: f.hours, label: f.label || 'Blocked', repeat: f.repeat });
  });
  return (
    <Sheet
      open={open}
      onClose={() => !m.loading && onClose()}
      width="lg:w-[480px]"
      title={<p className="t-h2 text-primary">Block time</p>}
      footer={
        <Button
          full
          loading={m.loading}
          onClick={async () => {
            try {
              await m.run();
              toast.success('Time blocked — clients won’t see it.');
              onClose();
            } catch {
              /* shown */
            }
          }}
        >
          Block time
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label="Day" type="date" value={f.day} onChange={(v) => setF((x) => ({ ...x, day: v }))} min={new Date().toISOString().slice(0, 10)} />
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="t-label text-secondary">From</span>
            <select value={f.hour} onChange={(e) => setF((x) => ({ ...x, hour: Number(e.target.value) }))} className="h-13 rounded-md border border-default bg-surface px-3 t-body text-primary">
              {Array.from({ length: 15 }, (_, i) => i + 7).map((h) => (
                <option key={h} value={h}>
                  {hourLabel(h)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="t-label text-secondary">For</span>
            <select value={f.hours} onChange={(e) => setF((x) => ({ ...x, hours: Number(e.target.value) }))} className="h-13 rounded-md border border-default bg-surface px-3 t-body text-primary">
              {[1, 2, 3, 4, 8].map((h) => (
                <option key={h} value={h}>
                  {h} hour{h > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Input label="Label (only you see it)" value={f.label} onChange={(v) => setF((x) => ({ ...x, label: v }))} placeholder="Supervision, personal…" />
        <CheckRow checked={f.repeat} onChange={(v) => setF((x) => ({ ...x, repeat: v }))}>
          Repeat every week
        </CheckRow>
        <FormError error={m.error} />
      </div>
    </Sheet>
  );
}

function OpenSlotSheet({ slot, onClose, onBlock, link }) {
  const toast = useToast();
  const [, copy] = useCopy();
  return (
    <Sheet open={!!slot} onClose={onClose} width="lg:w-[440px]" title={slot && <p className="t-h2 text-primary">Open · {dayLabel(slot.start)}, {time(slot.start)}</p>}>
      {slot && (
        <div className="flex flex-col gap-3 pb-2">
          <p className="t-body text-secondary">Clients in your matches can request this {slot.mode === 'Both' ? 'online or in-person' : slot.mode.toLowerCase()} slot.</p>
          <Button
            iconLeft="link"
            onClick={async () => {
              const ok = await copy(`https://${link}`);
              toast[ok ? 'success' : 'error'](ok ? 'Booking link copied — share it with a client.' : `Couldn’t copy. Your link: ${link}`);
              onClose();
            }}
          >
            Share my booking link
          </Button>
          <Button
            variant="secondary"
            iconLeft="lock"
            onClick={() => {
              onBlock(slot.start);
              onClose();
            }}
          >
            Block this time
          </Button>
        </div>
      )}
    </Sheet>
  );
}

function MobileAgenda({ c, day, setDay, onSession, onOpen }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(c.weekStart, i));
  const items = [
    ...c.sessions.filter((s) => sameDay(s.start, day)).map((s) => ({ t: s.start, s })),
    ...c.open.filter((o) => sameDay(o.start, day)).map((o) => ({ t: o.start, o })),
    ...c.blocks.filter((b) => sameDay(b.start, day)).map((b) => ({ t: b.start, b })),
  ].sort((a, b) => a.t - b.t);
  const idx = (new Date(day).getDay() + 6) % 7;
  const h = c.hours[idx];
  return (
    <>
      <div className="flex gap-1.5">
        {days.map((x) => {
          const sel = sameDay(x, day);
          const ses = c.sessions.filter((s) => sameDay(s.start, x));
          const inP = ses.some((s) => s.mode === 'In-person');
          return (
            <button key={x} type="button" aria-pressed={sel} onClick={() => setDay(x)} className={`flex flex-1 flex-col items-center gap-1 rounded-lg py-2 ${sel ? 'bg-brand' : `border bg-surface ${sameDay(x, now()) ? 'border-accent' : 'border-subtle'}`}`}>
              <span className={`t-caption ${sel ? 'text-on-brand-muted' : 'text-tertiary'}`}>{dow(x)}</span>
              <span className={`t-body-strong ${sel ? 'text-on-brand' : 'text-primary'}`}>{dayNum(x)}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${ses.length ? (inP ? 'bg-accent' : sel ? 'bg-surface' : 'bg-brand') : ''}`} />
            </button>
          );
        })}
      </div>
      {h.on && h.mode !== 'Online' && c.clinic && (
        <div className="flex items-center gap-3 rounded-xl bg-accent-subtle p-3.5">
          <Icon name="home" size={20} className="text-icon-accent" />
          <div>
            <p className="t-body-strong text-primary">{DAYS[idx]} is {h.mode === 'Both' ? 'online & in-person' : 'an in-person day'}</p>
            <p className="t-caption text-secondary">
              {c.clinic.name} · {hoursRange(h.start, h.end)}
            </p>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2.5">
        {items.length === 0 && <p className="py-4 text-center t-body text-tertiary">{h.on ? 'No sessions or open slots' : 'Day off'}</p>}
        {items.map((it) => (
          <div key={it.s?.id || it.b?.id || it.t} className="flex gap-3">
            <span className="w-16 shrink-0 pt-3 t-label-s text-tertiary">{time(it.t)}</span>
            {it.o ? (
              <button type="button" onClick={() => onOpen(it.o)} className="flex flex-1 items-center gap-2 rounded-lg border border-strong px-3.5 py-3 text-left">
                <span className="flex-1 t-label text-brand">Open slot</span>
                <span className="t-caption text-accent">{it.o.mode === 'Both' ? 'Online · in-person' : it.o.mode}</span>
              </button>
            ) : it.b ? (
              <div className="flex flex-1 items-center gap-2 rounded-lg bg-subtle px-3.5 py-3">
                <Icon name="lock" size={14} className="text-icon-secondary" />
                <span className="flex-1 t-label text-secondary">{it.b.label}</span>
              </div>
            ) : (
              <button type="button" onClick={() => onSession(it.s.id)} className={`flex flex-1 flex-col gap-2.5 rounded-lg p-3.5 text-left ${it.s.status === 'requested' ? 'border border-dashed border-accent bg-butter' : 'border border-subtle bg-surface'}`}>
                <span className="flex items-center gap-2.5">
                  <Avatar name={it.s.client.face} label={it.s.client.name} size="M" />
                  <span>
                    <span className="block t-body-strong text-primary">{it.s.client.name}</span>
                    <span className="block t-caption text-secondary">
                      {it.s.status === 'requested' ? 'Request — tap to review' : `${it.s.source === 'referral' ? 'Referral' : 'Platform'} · ${it.s.statusInfo.label}`}
                    </span>
                  </span>
                </span>
                {it.s.mode === 'In-person' && (
                  <span className="flex gap-1.5">
                    <Tag tone="accent">In-person</Tag>
                    {it.s.no && <Tag>{it.s.no}</Tag>}
                  </span>
                )}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/** P7 Calendar & availability — week grid (desktop) / day agenda (mobile), modes, hours, intake. */
export default function Calendar() {
  useTick(60000);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [weekStart, setWeekStart] = useState(startOfWeek(now()));
  const [day, setDay] = useState(startOfDay(now()));
  const [openSlot, setOpenSlot] = useState(null);
  const [blocking, setBlocking] = useState(null);
  const [removing, setRemoving] = useState(null);
  const q = useQuery(() => api.practice.calendar({ weekStart }), [weekStart]);
  const pq = useQuery(() => api.practice.me(), []);
  const sessionId = params.get('s');
  const openSession = (id) => {
    const s = q.data?.sessions.find((x) => x.id === id);
    if (s?.status === 'requested') return navigate(`/practice/requests/${id}`);
    return setParams({ s: id });
  };
  const go = (n) => {
    const ws = addDays(weekStart, n * 7);
    setWeekStart(ws);
    setDay(n === 0 ? startOfDay(now()) : ws);
  };
  const c = q.data;
  const link = pq.data?.bookingLink || '';

  const summary = c && [
    { tone: 'light', label: 'Booked this week', value: String(c.summary.booked), caption: `sessions · ${Math.round((c.summary.booked * 50) / 60)} hours`, icon: 'calendar' },
    { tone: 'lilac', label: 'By mode', value: `${c.summary.online} · ${c.summary.inPerson}`, caption: 'online · in-person', icon: 'video' },
    { tone: 'butter', label: 'Open slots', value: String(c.summary.open), caption: `${c.summary.openOnline} online · ${c.summary.openInPerson} in-person`, icon: 'clock' },
    { tone: 'accent', label: 'Next in-person', value: c.summary.nextInPerson ? `${dow(c.summary.nextInPerson.start)} ${time(c.summary.nextInPerson.start).replace(':00', '')}` : '—', caption: c.summary.nextInPerson ? `${c.summary.nextInPerson.name} · ${c.summary.nextInPerson.no}` : 'None booked', icon: 'users' },
  ];
  const nav = (
    <span className="flex items-center gap-2">
      <button type="button" aria-label="Previous week" onClick={() => go(-1)} className="flex h-9 w-9 items-center justify-center rounded-full text-icon-primary hover:bg-subtle">
        <Icon name="chevron-left" size={18} />
      </button>
      <span className="t-title text-primary">{weekLabel(weekStart)}</span>
      <button type="button" aria-label="Next week" onClick={() => go(1)} className="flex h-9 w-9 items-center justify-center rounded-full text-icon-primary hover:bg-subtle">
        <Icon name="chevron-right" size={18} />
      </button>
    </span>
  );

  return (
    <PracticeShell title="Calendar" mobileAction={<HeaderIconButton icon="plus" label="Block time" onClick={() => setBlocking(atHour(addDays(startOfDay(now()), 1), 13))} />}>
      <PageHeader
        className="hidden lg:flex"
        title="Calendar & availability"
        subtitle="You choose when — and how — you work. Clients only ever see slots you open."
        actions={
          <>
            {c?.gcal ? <VerifyBadge>Google Calendar synced</VerifyBadge> : <Button variant="ghost" size="M" to="/practice/onboarding/availability">Connect Google Calendar</Button>}
            <Button variant="secondary" size="M" iconLeft="plus" onClick={() => setBlocking(atHour(addDays(startOfDay(now()), 1), 13))}>
              Block time
            </Button>
            <Button size="M" iconLeft="calendar" to="/practice/onboarding/availability">
              Open slots
            </Button>
          </>
        }
      />
      {!c ? (
        q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <Skeleton className="h-[520px] w-full rounded-xl" />
      ) : (
        <>
          {c.intake.paused && <Alert tone="warning" title="New requests are paused">Only existing clients can book. Turn it back on under Intake.</Alert>}
          {/* Mobile */}
          <div className="flex flex-col gap-5 lg:hidden">
            <div className="flex items-center gap-2">
              <span className="flex-1 t-title text-primary">
                {dayNum(weekStart)} – {dayNum(addDays(weekStart, 6))} {monShort(addDays(weekStart, 6))}
              </span>
              <button type="button" onClick={() => go(0)} className="rounded-full border border-default px-3 py-1.5 t-label-s text-secondary">
                Today
              </button>
              <button type="button" aria-label="Previous week" className="p-2 text-icon-primary" onClick={() => go(-1)}>
                <Icon name="chevron-left" size={18} />
              </button>
              <button type="button" aria-label="Next week" className="p-2 text-icon-primary" onClick={() => go(1)}>
                <Icon name="chevron-right" size={18} />
              </button>
            </div>
            <MobileAgenda c={c} day={day} setDay={setDay} onSession={openSession} onOpen={setOpenSlot} />
            <SessionModes c={c} />
            <WeeklyHours c={c} />
            <Intake c={c} />
            <div className="flex items-center gap-2 rounded-lg bg-lilac p-3">
              <Icon name="lock" size={16} className="text-icon-secondary" />
              <p className="t-caption text-secondary">Personal calendar busy times are hidden — clients only see open slots.</p>
            </div>
          </div>
          {/* Desktop */}
          <div className="hidden flex-col gap-6 lg:flex">
            <div className="flex items-center gap-4">
              {nav}
              <button type="button" onClick={() => go(0)} className="rounded-full border border-default px-3 py-1.5 t-label-s text-secondary hover:text-primary">
                Today
              </button>
              <span className="flex-1" />
              <span className="flex items-center gap-4 rounded-full border border-subtle bg-surface px-3.5 py-2">
                {[
                  ['bg-brand', 'Online'],
                  ['bg-accent', 'In-person'],
                  ['border border-dashed border-accent bg-butter', 'Request'],
                  ['border border-strong', 'Open slot'],
                  ['bg-subtle', 'Blocked'],
                ].map(([cl, l]) => (
                  <span key={l} className="flex items-center gap-1.5 t-label-s text-secondary">
                    <span className={`h-3.5 w-3.5 rounded-[4px] ${cl}`} />
                    {l}
                  </span>
                ))}
              </span>
            </div>
            <div className="flex gap-6">
              <WeekGrid c={c} onSession={openSession} onOpen={setOpenSlot} onBlock={setRemoving} />
              <div className="flex w-[324px] shrink-0 flex-col gap-4">
                <SessionModes c={c} />
                <WeeklyHours c={c} />
                <Intake c={c} />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4">
              {summary.map((s) => (
                <StatTile key={s.label} {...s} compact />
              ))}
            </div>
          </div>
        </>
      )}
      <PracticeSessionSheet sessionId={sessionId} onClose={() => setParams({}, { replace: true })} />
      <OpenSlotSheet slot={openSlot} onClose={() => setOpenSlot(null)} onBlock={(t) => setBlocking(t)} link={link} />
      <BlockSheet open={!!blocking} initial={blocking} onClose={() => setBlocking(null)} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Remove “${removing?.label}”?`}
        body={removing?.repeat ? 'This weekly block is removed from every week.' : 'The time opens up for bookings again.'}
        confirmLabel="Remove block"
        cancelLabel="Keep"
        onConfirm={async () => {
          await api.practice.unblock({ id: removing.id });
          toast.success('Block removed.');
        }}
      />
    </PracticeShell>
  );
}
