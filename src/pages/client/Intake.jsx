import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Sheet from '../../components/ui/Sheet';
import Input from '../../components/ui/Input';
import { Spinner, FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../api';
import { useAuth } from '../../state/Auth';
import { useDebounced, useMutation, useQuery, fieldError } from '../../lib/hooks';
import Button from '../../components/ui/Button';
import { ChipGroup } from '../../components/ui/Chip';
import { Segmented } from '../../components/ui/Controls';
import { RangeSlider } from '../../components/ui/Sliders';
import { AvatarStack } from '../../components/ui/Media';
import { Card, Glow, Overline, KeyValue } from '../../components/ui/Surface';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { PreferenceGroups, VerifiedToggle } from './FilterFields';
import { useApp } from '../../state/AppState';
import { options, inr } from '../../data/placeholder';

/** Live match count for the current answers (debounced so sliders stay smooth). */
export function useLiveMatches() {
  const { filters } = useApp();
  const f = useDebounced(filters, 350);
  const key = JSON.stringify(f);
  const q = useQuery(() => api.client.matches({ filters: f }), [key]);
  const settling = key !== JSON.stringify(filters);
  return { list: q.data?.list || [], count: q.data?.list.length ?? 0, loading: q.loading || settling || q.refreshing, error: q.error, reload: q.reload, ready: q.data !== undefined };
}

function Budget() {
  const { filters, updateFilter } = useApp();
  return (
    <Card tone="brand-muted" className="flex flex-col gap-3 p-5">
      <Overline>Your budget per session</Overline>
      <p className="flex items-end gap-1">
        <span className="whitespace-nowrap t-num-l text-primary">
          {inr(filters.budget[0])} – {inr(filters.budget[1])}
        </span>
        <span className="pb-1 t-label text-secondary">per session</span>
      </p>
      <RangeSlider min={500} max={2500} step={100} value={filters.budget} onChange={(v) => updateFilter('budget', v)} ticks={options.budgetTicks} />
      <p className="t-caption text-secondary">We show each psychologist’s per-session price first. Packages appear only as an option.</p>
    </Card>
  );
}

function MeetLocation() {
  const { user } = useAuth();
  const toast = useToast();
  const c = user.client || {};
  const [open, setOpen] = useState(false);
  const [loc, setLoc] = useState(c.location || c.city || '');
  const [radius, setRadius] = useState(c.radiusKm || 8);
  const m = useMutation(() => api.client.saveLocation({ location: loc, radiusKm: radius }));
  const { filters } = useApp();
  if (filters.meet === 'Online') return null;
  return (
    <>
      <div className="flex items-center gap-2.5 rounded-md border border-subtle bg-surface p-3">
        <Icon name="globe" size={16} className="text-icon-brand" />
        <span className="flex-1 t-label-s text-secondary">
          {c.location ? `In-person near ${c.location} · within ${c.radiusKm || 8} km` : 'Add your area to see in-person options nearby'}
        </span>
        <button type="button" className="t-label-s text-brand" onClick={() => setOpen(true)}>
          {c.location ? 'Change' : 'Add'}
        </button>
      </div>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        width="lg:w-[460px]"
        title={<p className="t-h2 text-primary">Where can you travel to?</p>}
        footer={
          <Button
            full
            loading={m.loading}
            loadingText="Saving…"
            onClick={async () => {
              try {
                await m.run();
                setOpen(false);
                toast.success('Location updated.');
              } catch {
                /* shown */
              }
            }}
          >
            Save location
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Input label="Area or pin code" value={loc} onChange={setLoc} placeholder="e.g. Salt Lake, Kolkata" status={fieldError(m.error, 'location') ? 'error' : 'default'} hint={fieldError(m.error, 'location') || 'Only used to show in-person psychologists near you.'} />
          <div className="flex flex-col gap-2">
            <span className="t-label text-secondary">Within</span>
            <ChipGroup options={['3 km', '5 km', '8 km', '15 km', '25 km']} value={`${radius} km`} onChange={(v) => setRadius(parseInt(v, 10))} multiple={false} />
          </div>
          <FormError error={m.error && !m.error.field ? m.error : null} />
        </div>
      </Sheet>
    </>
  );
}

/** C1 Intake — concerns, per-session budget, cadence, mode and grouped preferences; matches update live. */
export default function Intake() {
  const navigate = useNavigate();
  const { filters, updateFilter } = useApp();
  const live = useLiveMatches();
  const matchCount = live.count;
  const matches = live.list;
  const go = () => navigate('/matches');
  const summary = [
    ['Help with', filters.concerns.join(', ') || '—'],
    ['Budget', `${inr(filters.budget[0])} – ${filters.budget[1].toLocaleString('en-IN')} / session`],
    ['How often', filters.frequency || '—'],
    ['Meet', filters.meet === 'Either' ? 'Online or in-person' : filters.meet],
    ['Qualification', filters.qualification.map((q) => q.split(' ')[0]).join(' · ') || 'Any'],
    ['Language', filters.languages.join(', ') || 'Any'],
    ['Feel', filters.feel.join(', ') || 'Any'],
  ];
  const meet = <Segmented options={options.meet} value={filters.meet} onChange={(v) => updateFilter('meet', v)} size="L" />;

  return (
    <ClientShell active="Discover">
      <MobileTopBar title="" onBack={() => navigate(-1)} />
      <div className="flex gap-1.5 px-5 lg:hidden" aria-label="Step 3 of 3">
        <span className="h-1 flex-1 rounded-full bg-brand" />
        <span className="h-1 flex-1 rounded-full bg-brand" />
        <span className="h-1 flex-1 rounded-full bg-track" />
      </div>

      {/* Mobile */}
      <main className="flex flex-col gap-7 px-5 pb-8 pt-5 lg:hidden">
        <div className="flex flex-col gap-2">
          <Overline tone="brand">Step 3 of 3 · two minutes</Overline>
          <h1 className="t-h1 text-primary">Let’s find someone who fits</h1>
          <p className="t-body text-secondary">You can change any answer later.</p>
        </div>
        <section className="flex flex-col gap-3">
          <Overline>What would you like help with?</Overline>
          <ChipGroup options={options.concerns} value={filters.concerns} onChange={(v) => updateFilter('concerns', v)} />
        </section>
        <Budget />
        <section className="flex flex-col gap-3">
          <Overline>How often? (optional)</Overline>
          <ChipGroup options={options.frequency} value={filters.frequency} onChange={(v) => updateFilter('frequency', v)} multiple={false} />
        </section>
        <section className="flex flex-col gap-3">
          <Overline>How would you like to meet?</Overline>
          {meet}
          <MeetLocation />
        </section>
        <section className="flex flex-col gap-3">
          <Overline>Your preferences</Overline>
          <Card className="px-5 py-1">
            <PreferenceGroups languages={['English', 'Hindi', 'Bengali', 'Tamil', 'Marathi']} />
            <VerifiedToggle />
          </Card>
        </section>
      </main>
      <BottomBar>
        <p className="flex items-center justify-center gap-2 t-label-s text-secondary" aria-live="polite">
          {live.loading ? <Spinner size={12} className="text-brand" /> : <span className="h-2 w-2 rounded-full bg-accent" />}
          {live.error && !live.ready ? 'Couldn’t count matches — you can still continue' : `${matchCount} psychologist${matchCount === 1 ? '' : 's'} fit so far`}
        </p>
        <Button full icon="arrow-right" onClick={go} disabled={live.ready && !matchCount && !live.loading}>
          Show my matches
        </Button>
      </BottomBar>

      {/* Desktop */}
      <main className="mx-auto hidden max-w-app gap-8 px-12 pb-12 pt-6 lg:flex">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Overline tone="brand">Step 3 of 3 · two minutes</Overline>
            <h1 className="t-display-l text-primary">Let’s find someone who fits</h1>
            <p className="t-body-l text-secondary">Answer what matters to you — matches update live on the right.</p>
          </div>
          <Card className="flex flex-col gap-3.5 p-6">
            <Overline>01 · What would you like help with?</Overline>
            <ChipGroup options={options.concerns} value={filters.concerns} onChange={(v) => updateFilter('concerns', v)} />
          </Card>
          <div className="grid grid-cols-2 gap-6">
            <Budget />
            <Card className="flex flex-col gap-5 p-6">
              <div className="flex flex-col gap-3">
                <Overline>How often? (optional)</Overline>
                <ChipGroup options={options.frequency} value={filters.frequency} onChange={(v) => updateFilter('frequency', v)} multiple={false} />
              </div>
              <div className="flex flex-col gap-3">
                <Overline>How would you like to meet?</Overline>
                {meet}
                <MeetLocation />
              </div>
            </Card>
          </div>
          <Card className="px-6 py-2">
            <Overline className="pt-4">04 · Your preferences — pick any in each group</Overline>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <PreferenceGroups groups={['qualification', 'languages']} languages={['English', 'Hindi', 'Bengali', 'Tamil', 'Marathi']} />
              </div>
              <div>
                <PreferenceGroups groups={['gender', 'feel']} />
              </div>
            </div>
            <VerifiedToggle />
          </Card>
        </div>
        <aside className="sticky top-6 flex h-fit w-[380px] shrink-0 flex-col gap-5 overflow-hidden rounded-xl bg-inverse p-7">
          <Glow tone="c" className="-top-30 left-44 h-72 w-72" />
          <Overline tone="on-dark" className="relative">
            Live matches
          </Overline>
          <p className="relative flex items-center gap-3 t-num-xl text-on-brand" aria-live="polite">
            {live.ready ? matchCount : '–'}
            {live.loading && <Spinner size={20} className="text-on-brand" />}
          </p>
          <p className="relative t-body text-on-brand-muted">
            psychologists fit {inr(filters.budget[0])}–{filters.budget[1].toLocaleString('en-IN')} per session,{' '}
            {filters.meet === 'Either' ? 'online or in-person' : filters.meet.toLowerCase()}
          </p>
          <div className="relative">
            <AvatarStack
              names={matches.slice(0, 4).map((m) => m.face)}
              size="M"
              ring="dark"
              extra={
                matchCount > 4 && (
                  <span className="-ml-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-accent t-label-s text-primary">+{matchCount - 4}</span>
                )
              }
            />
          </div>
          <hr className="relative border-on-dark" />
          <div className="relative flex flex-col gap-2.5">
            {summary.map(([k, v]) => (
              <KeyValue key={k} k={k} v={v} kClass="t-caption text-on-brand-muted" vClass="t-label-s text-on-brand" />
            ))}
          </div>
          {live.ready && !matchCount && !live.loading && <p className="relative t-caption text-on-brand-muted">No one fits all of these — try widening your budget or picking fewer preferences.</p>}
          <Button variant="accent" full icon="arrow-right" onClick={go} className="relative" disabled={live.ready && !matchCount && !live.loading}>
            Show my matches
          </Button>
        </aside>
      </main>
    </ClientShell>
  );
}
