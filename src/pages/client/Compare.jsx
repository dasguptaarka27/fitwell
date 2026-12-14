import { Navigate, useNavigate } from 'react-router-dom';
import { PageSkeleton, ErrorState } from '../../components/ui/States';
import { api } from '../../api';
import { useQuery } from '../../lib/hooks';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import { Avatar, Thumb } from '../../components/ui/Media';
import { VideoIntro } from '../../components/ui/IntroMedia';
import { Card, Overline } from '../../components/ui/Surface';
import { ClientShell, PageHeader } from '../../components/layout/Shells';
import { MobileTopBar, TopBarAction, BottomBar } from '../../components/layout/MobileChrome';
import { styleScales, inr } from '../../data/placeholder';
import { useApp } from '../../state/AppState';

// Knob colours per compared person (first = accent, second = brand, third = lilac text on lilac).
const KNOBS = ['bg-accent text-primary', 'bg-brand text-on-brand', 'bg-lilac text-lilac'];
const TILE = ['bg-accent-subtle', 'bg-brand-muted', 'bg-lilac'];

function ScaleRow({ left, right, people }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between t-label text-primary">
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <div className="relative h-7">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-track" />
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="absolute top-1/2 h-1.5 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-strong" style={{ left: `${i * 25}%` }} />
        ))}
        {people.map(({ p, i, v }) => (
          <span
            key={p.id}
            title={`${p.first}: ${v} of 5`}
            className={`absolute top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border-2 border-surface t-label-s ${KNOBS[i]}`}
            style={{ left: `calc(${(v - 1) * 25}% - 12px + ${i * 6 - 3}px)` }}
          >
            {p.first[0]}
          </span>
        ))}
      </div>
    </div>
  );
}

function rowsFor(people) {
  return [
    ['Qualification', people.map((p) => [p.role, `${p.qualification} · ${p.years} yrs`])],
    ['Per session', people.map((p) => [inr(p.price), '50 min', true])],
    ['Packages', people.map((p) => [p.packagesLabel, p.custom ? `custom from ${p.custom.min} sessions` : ''])],
    ['Session mode', people.map((p) => [p.modes.join(' · '), p.area])],
    ['Verified', people.map((p) => [`Licence ${p.licenceVerified ? '✓' : '—'} · Degree ${p.degreeVerified ? '✓' : '—'}`, `${p.selfReported} self-reported or pending`])],
    ['Languages', people.map((p) => [p.languages.join(', ')])],
    ['Next available', people.map((p) => [p.nextOpen])],
  ];
}

/** C5 Compare — same scales and same fields, side by side. */
export default function Compare() {
  const navigate = useNavigate();
  const { compare, resetBooking } = useApp();
  const q = useQuery(() => Promise.all(compare.map((id) => api.client.psych(id))), [compare.join(',')], { enabled: compare.length >= 2 });
  if (compare.length < 2) return <Navigate to="/compare/select" replace />;
  if (!q.data)
    return (
      <ClientShell active="Discover">
        <MobileTopBar title="Compare" />
        <main className="mx-auto max-w-app px-5 py-6 lg:px-12">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={compare.length} cols="lg:grid-cols-3" />}</main>
      </ClientShell>
    );
  const people = q.data;
  const names = people.map((p) => p.first);
  const title = names.length === 2 ? `${names[0]} and ${names[1]}, side by side` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}, side by side`;
  const book = (p) => {
    resetBooking({ psychId: p.id, option: p.package ? 'credit' : 'single', mode: p.modes.includes('Online') ? 'Online' : 'In-person' });
    navigate(p.pending ? '/sessions' : `/book/${p.id}`);
  };
  const rows = rowsFor(people);
  const legend = (
    <div className="flex gap-4">
      {people.map((p, i) => (
        <span key={p.id} className="flex items-center gap-1.5 t-caption text-secondary">
          <span className={`h-2.5 w-2.5 rounded-full ${KNOBS[i].split(' ')[0]}`} />
          {p.first}
        </span>
      ))}
    </div>
  );
  const scale = (idx) => people.map((p, i) => ({ p, i, v: p.style[idx] }));
  const cols = people.length === 3 ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <ClientShell active="Discover">
      <MobileTopBar title={`Compare (${people.length})`} right={<TopBarAction to="/compare/select">Edit</TopBarAction>} />

      {/* Mobile */}
      <main className="flex flex-col gap-6 px-5 pb-8 pt-3 lg:hidden">
        <div className={`grid gap-3 ${cols}`}>
          {people.map((p, i) => (
            <button key={p.id} type="button" onClick={() => navigate(`/psychologist/${p.id}`)} className={`flex flex-col gap-2.5 rounded-lg p-3 text-left ${TILE[i]}`}>
              <span className="relative block aspect-video overflow-hidden rounded-md bg-photo-tint">
                <Thumb name={p.face} />
                <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-glass text-icon-primary">
                  <Icon name="play" size={14} />
                </span>
              </span>
              <span className="flex items-center gap-2">
                <Avatar name={p.face} size="S" />
                <span className="t-title text-primary">{p.name}</span>
              </span>
            </button>
          ))}
        </div>
        <Card className="flex flex-col gap-5 p-5">
          <div className="flex items-center justify-between">
            <Overline>Style — same scales</Overline>
            {legend}
          </div>
          {styleScales.map(([l, r], idx) => (
            <ScaleRow key={l} left={l} right={r} people={scale(idx)} />
          ))}
        </Card>
        <Card>
          {rows.map(([label, vals], ri) => (
            <div key={label} className={`flex flex-col gap-2 p-4 ${ri ? 'border-t border-subtle' : ''}`}>
              <Overline>{label}</Overline>
              <div className={`grid gap-4 ${cols}`}>
                {vals.map(([a, b, num], i) => (
                  <div key={people[i].id} className="flex flex-col gap-0.5">
                    <span className={num ? 't-num-m text-primary' : 't-body-strong text-primary'}>{a}</span>
                    {b && <span className="t-caption text-tertiary">{b}</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Card>
      </main>
      <BottomBar>
        <div className={`grid gap-3 ${cols}`}>
          {people.map((p, i) => (
            <Button key={p.id} variant={i ? 'secondary' : 'primary'} onClick={() => book(p)} className="px-3" disabled={p.paused}>
              {p.pending ? 'Pending' : `Book ${p.first}`}
            </Button>
          ))}
        </div>
      </BottomBar>

      {/* Desktop */}
      <main className="mx-auto hidden max-w-app flex-col gap-6 px-12 pb-12 pt-6 lg:flex">
        <PageHeader
          overline={`Comparing ${people.length}`}
          title={title}
          subtitle="Same scales, same fields — so the difference is the person, not the profile format."
          actions={
            people.length < 3 && (
              <Button variant="secondary" size="M" iconLeft="plus" to="/compare/select">
                Add a third
              </Button>
            )
          }
        />
        <div className="flex gap-6">
          <div className="flex w-[220px] shrink-0 flex-col gap-2">
            <Overline>Video intros</Overline>
            <p className="t-body text-secondary">Watch both before you decide — each is about a minute.</p>
          </div>
          {people.map((p) => (
            <div key={p.id} className="flex min-w-0 flex-1 flex-col gap-3">
              <VideoIntro person={p.face} title={`Hear how ${p.first} works`} subtitle={p.video ? `Video intro · ${p.video} · captions on` : 'Video coming soon'} />
              <div className="flex items-center gap-2.5">
                <Avatar name={p.face} size="M" />
                <div className="min-w-0">
                  <p className="t-h3 text-primary">{p.name}</p>
                  <p className="truncate t-caption text-secondary">“{p.quote}”</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <Card className="flex flex-col gap-5 p-6">
          <div className="flex items-center justify-between">
            <Overline>Style — same four scales</Overline>
            {legend}
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-5">
            {styleScales.map(([l, r], idx) => (
              <ScaleRow key={l} left={l} right={r} people={scale(idx)} />
            ))}
          </div>
        </Card>
        <Card>
          {rows.map(([label, vals], ri) => (
            <div key={label} className={`flex items-center gap-6 px-6 py-4 ${ri ? 'border-t border-subtle' : ''}`}>
              <Overline className="w-[196px] shrink-0">{label}</Overline>
              {vals.map(([a, b, num], i) => (
                <div key={people[i].id} className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={num ? 't-num-m text-primary' : 't-body-strong text-primary'}>{a}</span>
                  {b && <span className="t-caption text-tertiary">{b}</span>}
                </div>
              ))}
            </div>
          ))}
        </Card>
        <div className={`grid gap-6 pl-[244px] ${cols}`}>
          {people.map((p, i) => (
            <Button key={p.id} full variant={i ? 'secondary' : 'primary'} icon={i ? undefined : 'arrow-right'} onClick={() => book(p)} disabled={p.paused}>
              {p.pending ? `${p.first}: request waiting` : p.paused ? `${p.first} is paused` : `Book ${p.first} · ${inr(p.price)}`}
            </Button>
          ))}
        </div>
      </main>
    </ClientShell>
  );
}
