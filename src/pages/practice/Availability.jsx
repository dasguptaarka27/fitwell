import { useState } from 'react';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Input from '../../components/ui/Input';
import { Segmented, Toggle, CheckRow, Stepper } from '../../components/ui/Controls';
import { VerifyBadge } from '../../components/ui/Badge';
import { Card, Overline } from '../../components/ui/Surface';
import { useToast } from '../../components/ui/Toast';
import { OnboardingShell } from '../../components/layout/Shells';
import { api } from '../../api';
import { fieldError, useMutation } from '../../lib/hooks';
import { hourLabel } from '../../lib/dates';
import { withPractice, same } from './withPractice';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MODE_TONE = { Online: 'brand', Both: 'lilac', 'In-person': 'accent' };
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7);

export function MiniMap({ className = 'h-[150px]' }) {
  return (
    <div className={`relative overflow-hidden rounded-lg bg-subtle ${className}`} aria-hidden>
      <span className="absolute left-1/4 top-1/4 h-3/5 w-1/2 rounded-full bg-brand-subtle" />
      <span className="absolute bottom-4 right-6 h-2/5 w-1/3 rounded-full bg-lilac" />
      <span className="absolute inset-x-0 top-1/3 h-2.5 bg-surface" />
      <span className="absolute inset-y-0 left-1/3 w-2.5 bg-surface" />
      <span className="absolute inset-x-0 bottom-1/4 h-1.5 bg-surface" />
      <span className="absolute inset-y-0 right-1/4 w-1.5 bg-surface" />
      <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-icon-primary shadow-e2">
        <Icon name="heart" size={14} />
      </span>
    </div>
  );
}

function HourSelect({ value, onChange, label, min = 7, max = 22 }) {
  return (
    <span className="relative inline-flex">
      <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-9 appearance-none rounded-md border border-default bg-surface py-1 pl-3 pr-9 t-label text-primary">
        {HOURS.filter((h) => h >= min && h <= max).map((h) => (
          <option key={h} value={h}>
            {hourLabel(h)}
          </option>
        ))}
      </select>
      <Icon name="chevron-down" size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-icon-secondary" />
    </span>
  );
}

/** P4b Availability — where you see clients, weekly hours & mode, contact sharing, intake limits. */
function AvailabilityForm({ p }) {
  const toast = useToast();
  const init = {
    modes: p.modes || ['Online'],
    clinic: { name: '', floor: '', address: '', landmark: '', ...(p.clinic || {}) },
    hours: (p.hours || []).map((h) => ({ ...h })),
    share: { address: true, phone: true, email: true, number: true, ...(p.share || {}) },
    intake: { maxNew: 4, buffer: 15, paused: false, ...(p.intake || {}) },
  };
  const [f, setF] = useState(init);
  const [saved, setSaved] = useState(init);
  const [error, setError] = useState(null);
  const [gcal, setGcal] = useState(p.gcal || null);
  const sync = useMutation((on) => api.practice.setCalendarSync({ on }));
  const fe = (k) => fieldError(error, k);
  const where = f.modes.length === 2 ? 'Both' : f.modes[0];
  const setWhere = (v) => setF((x) => ({ ...x, modes: v === 'Both' ? ['Online', 'In-person'] : [v] }));
  const setClinic = (k) => (v) => setF((x) => ({ ...x, clinic: { ...x.clinic, [k]: v } }));
  const setDay = (i, patch) => setF((x) => ({ ...x, hours: x.hours.map((d, j) => (j === i ? { ...d, ...patch } : d)) }));
  const copyAll = () => {
    const src = f.hours.find((d) => d.on);
    if (src) setF((x) => ({ ...x, hours: x.hours.map((d) => (d.on ? { ...d, start: src.start, end: src.end, mode: src.mode } : d)) }));
  };
  const nextMode = (m) => {
    const opts = where === 'Both' ? ['Online', 'In-person', 'Both'] : [where];
    return opts[(opts.indexOf(m) + 1) % opts.length];
  };
  const onSave = async () => {
    setError(null);
    try {
      await api.practice.saveAvailability(f);
      setSaved(f);
    } catch (e) {
      setError(e);
      throw e;
    }
  };

  const whereCard = (
    <Card className="flex flex-col gap-4 p-6">
      <Overline>Where you see clients</Overline>
      <Segmented
        size="L"
        value={where}
        onChange={setWhere}
        options={[
          { value: 'Online', label: 'Online', icon: 'video' },
          { value: 'In-person', label: 'In-person', icon: 'users' },
          { value: 'Both', label: 'Both', icon: 'repeat' },
        ]}
      />
      {where !== 'Online' && (
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <Input label="Clinic name" value={f.clinic.name} onChange={setClinic('name')} status={fe('clinicName') ? 'error' : 'default'} hint={fe('clinicName')} />
            <Input label="Address" value={f.clinic.address} onChange={setClinic('address')} status={fe('clinicAddress') ? 'error' : 'default'} hint={fe('clinicAddress') || 'Shared only after an in-person booking is confirmed.'} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Floor (optional)" value={f.clinic.floor} onChange={setClinic('floor')} />
              <Input label="Landmark (optional)" value={f.clinic.landmark} onChange={setClinic('landmark')} />
            </div>
          </div>
          <MiniMap className="h-[150px] lg:h-[220px] lg:w-[260px] lg:shrink-0" />
        </div>
      )}
    </Card>
  );
  const hoursCard = (
    <Card className={`flex flex-col gap-1 p-6 ${fe('hours') ? 'border-danger' : ''}`}>
      <div className="flex items-center justify-between pb-2">
        <Overline>Weekly hours & mode</Overline>
        <button type="button" onClick={copyAll} className="t-label-s text-brand">
          Copy first day to all
        </button>
      </div>
      {f.hours.map((d, i) => (
        <div key={DAYS[i]} className="flex flex-wrap items-center gap-2.5 py-2">
          <Toggle checked={d.on} onChange={(v) => setDay(i, { on: v })} label={`${DAYS[i]} available`} />
          <span className="w-9 t-body-strong text-primary">{DAYS[i]}</span>
          {d.on ? (
            <>
              <HourSelect label={`${DAYS[i]} start`} value={d.start} onChange={(v) => setDay(i, { start: v, end: Math.max(v + 1, d.end) })} max={21} />
              <span className="t-caption text-tertiary">to</span>
              <HourSelect label={`${DAYS[i]} end`} value={d.end} onChange={(v) => setDay(i, { end: v })} min={d.start + 1} />
              <button type="button" title="Change mode" onClick={() => setDay(i, { mode: nextMode(where === 'Both' ? d.mode : where) })} disabled={where !== 'Both'}>
                <Tag tone={MODE_TONE[where === 'Both' ? d.mode : where]}>{where === 'Both' ? d.mode : where}</Tag>
              </button>
            </>
          ) : (
            <span className="t-body text-tertiary">Off</span>
          )}
        </div>
      ))}
      {fe('hours') && <p className="t-caption text-danger">{fe('hours')}</p>}
      {where === 'Both' && <p className="pt-2 t-caption text-tertiary">Tap a mode tag to switch it between Online, In-person and Both for that day.</p>}
    </Card>
  );
  const gcalCard = (
    <div className="flex items-center gap-3 rounded-xl bg-lilac p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface text-icon-brand">
        <Icon name="calendar" size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="t-body-strong text-primary">{gcal ? 'Google Calendar connected' : 'Google Calendar'}</p>
        <p className="t-caption text-secondary">{gcal ? 'Busy times stay hidden — clients only see open slots.' : 'Connect so personal busy times block slots.'}</p>
      </div>
      {gcal ? (
        <button
          type="button"
          className="flex flex-col items-end"
          onClick={async () => {
            try {
              await sync.run(false);
              setGcal(null);
              toast.success('Disconnected.');
            } catch (e) {
              toast.error(e);
            }
          }}
        >
          <VerifyBadge>Synced</VerifyBadge>
          <span className="mt-1 t-label-s text-brand">{sync.loading ? 'Disconnecting…' : 'Disconnect'}</span>
        </button>
      ) : (
        <Button
          size="M"
          variant="secondary"
          loading={sync.loading}
          onClick={async () => {
            try {
              const r = await sync.run(true);
              setGcal(r.gcal);
              toast.success('Google Calendar connected.');
            } catch (e) {
              toast.error(e);
            }
          }}
        >
          Connect
        </Button>
      )}
    </div>
  );
  const shareCard = (
    <div className="flex flex-col gap-3 rounded-xl bg-accent-subtle p-6">
      <Overline tone="accent">Shared after an in-person booking is confirmed</Overline>
      {[
        ['address', 'Clinic address & map pin'],
        ['phone', `Your phone${p.user?.phone ? ` · ${p.user.phone}` : ''}`],
        ['email', `Your email${p.user?.email ? ` · ${p.user.email}` : ''}`],
        ['number', 'Booking number for reception'],
      ].map(([k, l]) => (
        <CheckRow key={k} checked={f.share[k]} onChange={(v) => setF((x) => ({ ...x, share: { ...x.share, [k]: v } }))}>
          {l}
        </CheckRow>
      ))}
      <p className="t-caption text-secondary">Clients never see your address or contact before booking.</p>
    </div>
  );
  const intake = (
    <Card className="flex flex-col gap-3.5 p-6">
      <Overline>Intake limits</Overline>
      <div className="flex items-center gap-3">
        <span className="flex-1 t-label text-primary">Max new clients per month</span>
        <Stepper value={f.intake.maxNew} onChange={(v) => setF((x) => ({ ...x, intake: { ...x.intake, maxNew: v } }))} min={0} max={20} />
      </div>
      <div className="flex items-center gap-3">
        <span className="flex-1 t-label text-primary">Buffer between sessions</span>
        <Stepper value={f.intake.buffer / 5} onChange={(v) => setF((x) => ({ ...x, intake: { ...x.intake, buffer: v * 5 } }))} min={0} max={12} format={(v) => `${v * 5} min`} />
      </div>
      <p className="t-caption text-tertiary">Clients you invite aren’t counted. Requests stop showing you once the monthly limit is reached.</p>
    </Card>
  );

  return (
    <OnboardingShell
      step="availability"
      title="When and where do you want to work?"
      subtitle="Step 5 of 5 · Clients only ever see slots and modes you open"
      mobileSubtitle="Clients only see slots and modes you open."
      ctaLabel="Publish my profile"
      ctaIcon="sparkles"
      onSave={onSave}
      dirty={!same(f, saved)}
    >
      <div className="flex flex-col gap-5 lg:hidden">
        {whereCard}
        {where !== 'Online' && shareCard}
        {hoursCard}
        {gcalCard}
        {intake}
      </div>
      <div className="hidden gap-6 lg:flex">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {whereCard}
          {hoursCard}
        </div>
        <aside className="flex w-[380px] shrink-0 flex-col gap-6">
          {gcalCard}
          {where !== 'Online' && shareCard}
          {intake}
        </aside>
      </div>
    </OnboardingShell>
  );
}

export default withPractice(AvailabilityForm, 'availability');
