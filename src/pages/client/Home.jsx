import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import { Avatar } from '../../components/ui/Media';
import { Card, Glow, Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState } from '../../components/ui/States';
import { ClientShell, PageHeader } from '../../components/layout/Shells';
import { TabBar } from '../../components/layout/MobileChrome';
import NotificationBell from '../../components/layout/Notifications';
import { api, inr, now, displayName, faceOf } from '../../api';
import { useQuery, useTick } from '../../lib/hooks';
import { todayLong, relDay, when as whenLabel, daysUntil, dayLabel, dateShort, dayNum, monShort, ago, until } from '../../lib/dates';
import { useMessagePsych } from './SessionDetail';

function NextSession({ h }) {
  const s = h.next;
  if (!s) {
    return (
      <div className="relative flex flex-col gap-4 overflow-hidden rounded-xl bg-inverse p-5">
        <Glow tone="c" className="-top-28 right-[-60px] h-64 w-64" />
        <div className="relative flex flex-col gap-1">
          <Overline tone="on-dark">Your next session</Overline>
          <p className="t-title text-on-brand">{h.pending.length ? 'Waiting for confirmation' : 'Nothing booked yet'}</p>
          <p className="t-caption text-on-brand-muted">
            {h.pending.length ? `Your request is with ${h.pending[0].psych.first}.` : h.psych ? `Book your next session with ${h.psych.first} — or find someone new.` : 'Find someone who fits, then book one session at a time.'}
          </p>
        </div>
        <div className="relative flex flex-wrap gap-2">
          {h.psych && !h.pending.length ? (
            <Button variant="accent" size="M" iconLeft="calendar" to={`/book/${h.psych.id}`}>
              Book with {h.psych.first}
            </Button>
          ) : !h.pending.length ? (
            <Button variant="accent" size="M" iconLeft="search" to="/matches">
              See your matches
            </Button>
          ) : (
            <Button variant="accent" size="M" to={`/sessions/${h.pending[0].id}`}>
              View request
            </Button>
          )}
        </div>
      </div>
    );
  }
  const online = s.mode === 'Online';
  return (
    <div className="relative flex flex-col gap-4 overflow-hidden rounded-xl bg-inverse p-5">
      <Glow tone="c" className="-top-28 right-[-60px] h-64 w-64" />
      <Link to={`/sessions/${s.id}`} className="relative flex items-center gap-3">
        <Avatar name={s.psych.face} label={s.psych.name} size="M" />
        <div className="min-w-0">
          <Overline tone="on-dark">Your next session</Overline>
          <p className="t-title text-on-brand">
            {s.psych.name} · {relDay(s.start)}
          </p>
          <p className="t-caption text-on-brand-muted">
            {s.mode}
            {h.link?.regular ? ` · every ${h.link.regular.every === 7 ? 'week' : h.link.regular.every === 14 ? '2 weeks' : 'month'}` : ''} · {s.plan.label.toLowerCase()}
          </p>
        </div>
      </Link>
      <div className="relative flex flex-wrap gap-2">
        {online ? (
          <Button variant="accent" size="M" iconLeft="video" to={`/room/${s.id}`} disabled={!s.canJoin}>
            {s.canJoin ? 'Join now' : `Join · opens ${until(s.start - 10 * 60000)}`}
          </Button>
        ) : (
          <Button variant="accent" size="M" iconLeft="compass" to={`/sessions/${s.id}`}>
            Address & booking no.
          </Button>
        )}
        {s.reschedule?.ok && (
          <Button variant="secondary" size="M" to={`/sessions/${s.id}`}>
            Reschedule
          </Button>
        )}
      </div>
    </div>
  );
}

function PendingTile({ s }) {
  return (
    <Link to={`/sessions/${s.id}`} className={`flex items-center gap-3 rounded-xl p-4 ${s.proposal ? 'border-2 border-accent bg-accent-subtle' : 'bg-butter'}`}>
      <Avatar name={s.psych.face} label={s.psych.name} size="M" />
      <span className="min-w-0 flex-1">
        <span className="block t-body-strong text-primary">{s.proposal ? `${s.psych.first} suggested ${whenLabel(s.proposal.start)}` : `Waiting for ${s.psych.first} to confirm`}</span>
        <span className="block t-caption text-secondary">{s.proposal ? 'Tap to accept or decline' : `${whenLabel(s.start)} · requested ${ago(s.requestedAt)}`}</span>
      </span>
      <Icon name="chevron-right" size={18} className="text-icon-secondary" />
    </Link>
  );
}

const FitCheckInTile = ({ s }) => (
  <Link to={`/check-in/${s.id}`} className="flex items-center gap-3 rounded-xl bg-lilac p-4">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-icon-brand">
      <Icon name="heart" size={18} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block t-body-strong text-primary">How did {s.index === 1 ? 'your first session' : `session ${s.index || ''}`} with {s.psych.first} feel?</span>
      <span className="block t-caption text-secondary">1-minute fit check-in · private to you</span>
    </span>
    <Icon name="chevron-right" size={18} className="text-icon-secondary" />
  </Link>
);

const Spend = ({ h }) => (
  <Link to="/me/payments" className="flex flex-col gap-1.5 rounded-xl bg-brand-muted p-4">
    <Overline tone="brand">Paid in {monShort(now())}</Overline>
    <span className="t-num-l text-primary">{inr(h.paidThisMonth)}</span>
    <span className="t-caption text-secondary">
      {h.sessionsThisMonth} session{h.sessionsThisMonth === 1 ? '' : 's'}
      {h.budget ? ` · budget ${inr(h.budget[0])}–${h.budget[1].toLocaleString('en-IN')}` : ''}
    </span>
  </Link>
);

const Countdown = ({ h }) => (
  <Link to={h.next ? `/sessions/${h.next.id}` : '/sessions'} className="flex flex-col gap-1.5 rounded-xl bg-accent-subtle p-4">
    <Overline tone="accent">Next in</Overline>
    <span className="t-num-l text-primary">{h.next ? (daysUntil(h.next.start) === 0 ? 'Today' : `${daysUntil(h.next.start)} day${daysUntil(h.next.start) === 1 ? '' : 's'}`) : '—'}</span>
    <span className="t-caption text-secondary">{h.next ? dayLabel(h.next.start) : 'Nothing booked'}</span>
  </Link>
);

function QuickActions({ h }) {
  const message = useMessagePsych();
  const items = [
    h.psych ? ['message', `Message ${h.psych.first}${h.unreadMessages ? ` (${h.unreadMessages})` : ''}`, 'bg-surface border border-subtle', null, () => message(h.psych.id)] : ['search', 'Find a match', 'bg-surface border border-subtle', '/matches'],
    h.psych ? ['calendar', h.package ? `Book · ${h.package.left} left` : 'Book another', 'bg-surface border border-subtle', `/book/${h.psych.id}`] : ['edit', 'Edit my answers', 'bg-surface border border-subtle', '/intake'],
    ['file', 'Receipts', 'bg-butter', '/me/payments'],
    ['bookmark', `Saved (${h.savedCount})`, 'bg-brand-subtle', '/me/saved'],
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map(([icon, label, cls, to, onClick]) => {
        const inner = (
          <>
            <Icon name={icon} size={20} className="text-icon-brand" />
            <span className="t-label text-primary">{label}</span>
          </>
        );
        return to ? (
          <Link key={label} to={to} className={`flex flex-col gap-3 rounded-lg p-4 ${cls}`}>
            {inner}
          </Link>
        ) : (
          <button key={label} type="button" onClick={onClick} className={`flex flex-col gap-3 rounded-lg p-4 text-left ${cls}`}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}

function PackageTile({ h }) {
  if (!h.psych) return null;
  if (h.package) {
    return (
      <Card className="flex flex-col gap-2.5 p-4">
        <Overline tone="brand">Your package with {h.psych.first}</Overline>
        <p className="t-body-strong text-primary">
          {h.package.left} of {h.package.sessions} sessions left
        </p>
        <div className="flex gap-1">
          {Array.from({ length: h.package.sessions }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < h.package.sessions - h.package.left ? 'bg-brand' : 'bg-track'}`} />
          ))}
        </div>
        <p className="t-caption text-secondary">{h.package.validUntil ? `Valid until ${dateShort(h.package.validUntil)}` : 'Active once confirmed'} · unused sessions move with you if you switch.</p>
      </Card>
    );
  }
  const pack = h.psych.packs[0];
  if (!pack) return null;
  return (
    <Card className="flex flex-col gap-2.5 p-4">
      <span className="flex items-center gap-2">
        <Icon name="sparkles" size={16} className="text-icon-accent" />
        <Overline tone="accent">Optional · if you’re staying</Overline>
      </span>
      <p className="t-body-strong text-primary">
        {pack.sessions} sessions with {h.psych.first} for {inr(pack.total)}
        {pack.save ? ` — saves ${inr(pack.save)}` : ''}
      </p>
      <p className="t-caption text-secondary">No pressure: you can keep paying per session. Unused sessions move with you if you switch.</p>
      <Button variant="secondary" size="M" to={`/book/${h.psych.id}`} className="w-fit">
        See packages
      </Button>
    </Card>
  );
}

function Offers({ h }) {
  if (!h.offers.length) return null;
  return h.offers.map((o) => (
    <Link key={o.id} to="/sessions?tab=Offers" className="flex items-center gap-3 rounded-xl border-2 border-brand bg-brand-subtle p-4">
      <Icon name="sparkles" size={20} className="text-icon-brand" />
      <span className="min-w-0 flex-1">
        <span className="block t-body-strong text-primary">
          {o.psych.first} offered you {o.sessions} sessions at {inr(o.each)} each
        </span>
        <span className="block t-caption text-secondary">{inr(o.sessions * o.each)} total · tap to review</span>
      </span>
      <Icon name="chevron-right" size={18} className="text-icon-secondary" />
    </Link>
  ));
}

function LastMessage({ h }) {
  const navigate = useNavigate();
  if (!h.lastMessage || !h.psych) return null;
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-lilac p-5">
      <span className="flex items-center gap-2.5">
        <Avatar name={h.psych.face} label={h.psych.name} size="S" />
        <span className="t-label text-primary">
          {h.psych.name} · {ago(h.lastMessage.at)}
        </span>
      </span>
      <p className="t-quote text-primary">“{h.lastMessage.text}”</p>
      <Button variant="secondary" size="M" className="w-fit" onClick={() => navigate(`/messages/${h.lastMessage.threadId}`)}>
        Reply
      </Button>
    </div>
  );
}

function SessionsList({ h }) {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-center">
        <Overline className="flex-1">Your sessions</Overline>
        <Link to="/sessions" className="t-label-s text-brand">
          See all
        </Link>
      </div>
      {h.recent.length === 0 && <p className="t-caption text-tertiary">Sessions you book appear here.</p>}
      {h.recent.map((s) => (
        <Link key={s.id} to={`/sessions/${s.id}`} className="flex items-center gap-3">
          <span className="flex w-[42px] flex-col items-center rounded-md bg-subtle px-2.5 py-1.5">
            <span className="t-title text-primary">{dayNum(s.start)}</span>
            <span className="t-caption text-tertiary">{monShort(s.start)}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate t-label text-primary">
              {s.index ? `Session ${s.index} · ` : ''}
              {s.psych.name}
            </span>
            <span className="block t-caption text-tertiary">{s.mode} · {s.plan.label.toLowerCase()}</span>
          </span>
          <Tag tone={s.statusInfo.tone}>{s.statusInfo.label}</Tag>
        </Link>
      ))}
    </Card>
  );
}

function FirstVisit({ h }) {
  return (
    <div className="relative flex flex-col gap-4 overflow-hidden rounded-xl bg-inverse p-6">
      <Glow tone="c" className="-top-24 right-[-40px] h-64 w-64" />
      <Overline tone="on-dark" className="relative">
        Welcome to Fitwell
      </Overline>
      <p className="relative t-h2 text-on-brand">Let’s find someone who fits, {h.user.first}.</p>
      <p className="relative t-body text-on-brand-muted">Watch intros, see exactly what’s verified, compare on the same scales — then book one session.</p>
      <div className="relative flex flex-wrap gap-2">
        <Button variant="accent" icon="arrow-right" to="/matches">
          See my matches
        </Button>
        <Button variant="on-dark" to="/intake">
          Edit my answers
        </Button>
      </div>
    </div>
  );
}

/** C8 Home — bento: next session, requests, fit check-in, spend, countdown, quick actions, packages. */
export default function Home() {
  useTick(30000);
  const q = useQuery(() => api.client.home(), []);
  const h = q.data;
  const t = now();

  const header = (
    <header className="flex items-center gap-3 px-5 pb-1 pt-4 lg:hidden">
      <div className="flex-1">
        <p className="t-caption text-tertiary">{todayLong(t)}</p>
        <h1 className="t-h1 text-primary">Hi {h?.user.first || ''}</h1>
      </div>
      <NotificationBell />
      <Link to="/me" aria-label="Me">
        <Avatar name={h ? faceOf(h.user) : '?'} label={h ? displayName(h.user) : ''} size="M" />
      </Link>
    </header>
  );

  if (!h) {
    return (
      <ClientShell active="Home">
        {header}
        <main className="mx-auto max-w-app px-5 py-4 lg:px-12 lg:py-6">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={4} cols="lg:grid-cols-3" />}</main>
        <TabBar />
      </ClientShell>
    );
  }

  const subtitle = h.next
    ? `${todayLong(t)} · your next session is ${daysUntil(h.next.start) === 0 ? 'today' : `in ${daysUntil(h.next.start)} day${daysUntil(h.next.start) === 1 ? '' : 's'}`}.`
    : h.pending.length
      ? `${todayLong(t)} · ${h.pending[0].proposal ? `${h.pending[0].psych.first} suggested a new time.` : `waiting for ${h.pending[0].psych.first} to confirm.`}`
      : `${todayLong(t)} · nothing booked yet.`;

  return (
    <ClientShell active="Home">
      {header}
      {/* Mobile */}
      <main className="flex flex-col gap-4 px-5 pb-8 pt-3 lg:hidden">
        {!h.hasAnySession && <FirstVisit h={h} />}
        <Offers h={h} />
        {h.pending.map((s) => (
          <PendingTile key={s.id} s={s} />
        ))}
        {h.checkinDue && <FitCheckInTile s={h.checkinDue} />}
        {h.hasAnySession && <NextSession h={h} />}
        <div className="grid grid-cols-2 gap-3">
          <Spend h={h} />
          <Countdown h={h} />
        </div>
        <QuickActions h={h} />
        <LastMessage h={h} />
        <PackageTile h={h} />
        {h.credit > 0 && <p className="rounded-lg bg-brand-muted p-3 t-caption text-primary">You have {inr(h.credit)} Fitwell credit — it’s applied automatically at checkout.</p>}
      </main>
      <TabBar />

      {/* Desktop */}
      <main className="mx-auto hidden max-w-app flex-col gap-6 px-12 pb-12 pt-6 lg:flex">
        <PageHeader
          title={`Hi ${h.user.first}`}
          subtitle={subtitle}
          actions={
            <Button variant="secondary" size="M" iconLeft="search" to="/matches">
              {h.psych ? 'Find another psychologist' : 'Find a psychologist'}
            </Button>
          }
        />
        {!h.hasAnySession && <FirstVisit h={h} />}
        <div className="grid grid-cols-[576fr_360fr_360fr] gap-6">
          <div className="flex flex-col gap-6">
            <Offers h={h} />
            {h.pending.map((s) => (
              <PendingTile key={s.id} s={s} />
            ))}
            {h.hasAnySession && <NextSession h={h} />}
            {h.checkinDue && <FitCheckInTile s={h.checkinDue} />}
          </div>
          <div className="flex flex-col gap-6">
            <Spend h={h} />
            <Countdown h={h} />
            <LastMessage h={h} />
            {h.credit > 0 && (
              <div className="flex flex-col gap-1 rounded-xl bg-brand-subtle p-4">
                <Overline tone="brand">Fitwell credit</Overline>
                <span className="t-num-m text-primary">{inr(h.credit)}</span>
                <span className="t-caption text-secondary">Applied automatically at checkout</span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-6">
            <SessionsList h={h} />
            <QuickActions h={h} />
            <PackageTile h={h} />
          </div>
        </div>
      </main>
    </ClientShell>
  );
}
