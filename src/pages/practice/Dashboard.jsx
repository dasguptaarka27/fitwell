import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import StatTile from '../../components/ui/StatTile';
import { SourceBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Media';
import { Card, Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, Alert } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { PracticeShell, PageHeader } from '../../components/layout/Shells';
import PracticeSessionSheet from '../../components/session/PracticeSessionSheet';
import { api, inr, now, SUBSCRIPTION_PLANS, DEFAULT_SUBSCRIPTION_PLAN } from '../../api';
import { useCopy, useQuery, useTick } from '../../lib/hooks';
import { time, dayLabel, monShort, monthLabel } from '../../lib/dates';

/** Stacked bars: referral (orange) under platform (mauve) — "beyond referrals". */
function SourceChart({ chart, barWidth = 'w-16' }) {
  const max = Math.max(1, ...chart.map((m) => m.referral + m.platform));
  const first = chart.find((m) => m.platform + m.referral > 0) || chart[0];
  const last = chart.at(-1);
  return (
    <Card className="flex flex-col gap-4 p-6">
      <div className="flex flex-col gap-2">
        <Overline>Active clients by source — last 6 months</Overline>
        <div className="flex gap-3.5">
          <span className="flex items-center gap-1.5 t-caption text-secondary">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-platform" />
            Platform
          </span>
          <span className="flex items-center gap-1.5 t-caption text-secondary">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-referral" />
            Your referrals
          </span>
        </div>
      </div>
      <div className="flex h-[174px] items-end justify-between lg:h-56" role="img" aria-label={`Platform clients went from ${first.platform} to ${last.platform}; referrals from ${first.referral} to ${last.referral}`}>
        {chart.map((m, i) => {
          const isLast = i === chart.length - 1;
          const total = m.referral + m.platform;
          return (
            <div key={m.month} className="flex h-full flex-col items-center justify-end gap-1.5">
              <span className={`t-label-s ${isLast ? 'text-primary' : 'text-tertiary'}`}>{total || ''}</span>
              <div className="flex flex-col-reverse gap-0.5" style={{ height: `${Math.max((total / max) * 82, total ? 4 : 1)}%` }}>
                {m.referral > 0 && <span className={`${barWidth} bg-referral`} style={{ flex: m.referral }} title={`${m.referral} referral`} />}
                {m.platform > 0 && <span className={`${barWidth} bg-platform`} style={{ flex: m.platform }} title={`${m.platform} platform`} />}
                {!total && <span className={`${barWidth} h-0.5 bg-track`} />}
              </div>
              <span className={`t-caption ${isLast ? 'text-primary' : 'text-tertiary'}`}>{m.month}</span>
            </div>
          );
        })}
      </div>
      <p className="t-caption text-secondary">
        {last.platform > first.platform
          ? `Platform clients grew from ${first.platform} to ${last.platform} while referrals ${last.referral >= first.referral ? 'held steady' : 'dipped'} — that’s “beyond referrals”.`
          : last.platform + last.referral === 0
            ? 'Your first clients will show up here.'
            : 'Counts clients with at least one session that month.'}
      </p>
    </Card>
  );
}

function RevenueExpenseChart({ chart, barWidth = 'w-3' }) {
  const max = Math.max(1, ...chart.flatMap((m) => [m.income, m.subscription]));
  const current = chart.at(-1);
  const height = (value) => (value > 0 ? Math.max((value / max) * 100, 2) : 0);

  return (
    <Card className="flex flex-col gap-4 p-6">
      <div className="flex flex-col gap-2">
        <Overline>Monthly earnings vs platform fee · last 6 months</Overline>
        <div className="flex flex-wrap gap-3.5">
          <span className="flex items-center gap-1.5 t-caption text-secondary">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-platform" />
            Client payout
          </span>
          <span className="flex items-center gap-1.5 t-caption text-secondary">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-referral" />
            Fitwell plan fee
          </span>
        </div>
      </div>
      <div
        className="flex h-[174px] items-end justify-between lg:h-56"
        role="img"
        aria-label={`For ${current.month}, client payout was ${inr(current.income)} and monthly average Fitwell plan cost was ${inr(current.subscription)}`}
      >
        {chart.map((m, i) => {
          const isLast = i === chart.length - 1;
          return (
            <div key={m.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              <div className="flex w-full flex-1 items-end justify-center gap-1">
                <span
                  className={`${barWidth} rounded-t-sm bg-platform`}
                  style={{ height: `${height(m.income)}%` }}
                  title={`${m.month} client payout: ${inr(m.income)}`}
                />
                <span
                  className={`${barWidth} rounded-t-sm bg-referral`}
                  style={{ height: `${height(m.subscription)}%` }}
                  title={`${m.month} Fitwell plan fee: ${inr(m.subscription)} monthly average`}
                />
              </div>
              <span className={`t-caption ${isLast ? 'text-primary' : 'text-tertiary'}`}>{m.month}</span>
            </div>
          );
        })}
      </div>
      <p className="t-caption text-secondary">
        This month: {inr(current.income)} client payout after processing · {inr(current.subscription)} monthly average plan cost. Quarterly and yearly plans are paid upfront.
      </p>
    </Card>
  );
}

function Funnel({ funnel, checkins }) {
  const max = Math.max(1, funnel[0].value);
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Overline>From profile to returning client · {monShort(now())}</Overline>
      {funnel.map((f) => (
        <div key={f.label} className="flex flex-col gap-1">
          <div className="flex justify-between">
            <span className="t-label text-primary">{f.label}</span>
            <span className="t-body-strong text-primary">{f.value}</span>
          </div>
          <div className="h-2 rounded-full bg-track">
            <div className={`h-2 rounded-full ${f.accent ? 'bg-accent' : 'bg-platform'}`} style={{ width: `${Math.max((f.value / max) * 100, f.value ? 2 : 0)}%` }} />
          </div>
        </div>
      ))}
      {checkins.count > 0 && (
        <div className="flex items-center gap-2 rounded-md bg-accent-subtle p-3">
          <Icon name="heart" size={16} className="text-icon-accent" />
          <p className="t-caption text-primary">Fit check-in: {checkins.matched} recent clients said your profile and video matched the session.</p>
        </div>
      )}
    </Card>
  );
}

function Today({ d, compact, onOpen }) {
  const toast = useToast();
  const [, copy] = useCopy();
  const link = `https://${d.practice.bookingLink}`;
  const rows = [
    ...d.today.map((s) => ({ kind: 'session', t: s.start, s })),
    ...d.openToday.map((o) => ({ kind: 'open', t: o.start, o })),
  ].sort((a, b) => a.t - b.t);
  return (
    <Card className="flex flex-col gap-1 p-6">
      <Overline>Today · {dayLabel(now())}</Overline>
      {rows.length === 0 && <p className="py-3 t-body text-tertiary">Nothing on today. Enjoy the breathing room.</p>}
      {rows.map((r) => {
        if (r.kind === 'session') {
          const action = r.s.status === 'requested' ? (
            <Button variant="secondary" size="M" to={`/practice/requests/${r.s.id}`}>Review</Button>
          ) : r.s.canJoin && r.s.mode === 'Online' && r.s.start > now() - 50 * 60000 ? (
            <Button size="M" iconLeft="video" to={`/practice/room/${r.s.id}`}>Join</Button>
          ) : (
            <Button variant="secondary" size="M" onClick={() => onOpen(r.s.id)}>
              {r.s.status === 'completed' ? 'Notes' : r.s.statusInfo.label === 'Awaiting notes' ? 'Complete' : 'Open notes'}
            </Button>
          );
          const details = (
            <button type="button" onClick={() => onOpen(r.s.id)} className="min-w-0 flex-1 text-left">
              <p className="t-label text-primary">{r.s.client.name}</p>
              <p className="t-caption text-tertiary">
                {r.s.source === 'referral' ? 'Your referral' : 'Platform'} · {r.s.plan.label.toLowerCase()} · {r.s.mode.toLowerCase()}
                {r.s.room?.client?.joinedAt && !r.s.room.client.leftAt ? ' · waiting in room' : ''}
              </p>
            </button>
          );
          return compact ? (
            <div key={r.s.id} className="flex flex-col gap-2 border-t border-subtle py-3">
              <div className="flex items-center gap-2.5">
                <span className="w-12 shrink-0 t-label text-secondary">{time(r.s.start)}</span>
                <Avatar name={r.s.client.face} label={r.s.client.name} size="S" />
                {details}
              </div>
              <div className="flex justify-end">{action}</div>
            </div>
          ) : (
            <div key={r.s.id} className="flex items-center gap-3 py-3">
              <span className="w-[62px] shrink-0 t-label text-secondary">{time(r.s.start)}</span>
              <Avatar name={r.s.client.face} label={r.s.client.name} size="S" />
              {details}
              <SourceBadge type={r.s.source} />
              {action}
            </div>
          );
        }
        const share = (
          <Button
            variant="secondary"
            size="M"
            onClick={async () => {
              const ok = await copy(link);
              if (ok) toast.success('Booking link copied — share it with a client.');
              else toast.error(`Couldn’t copy. Your link: ${d.practice.bookingLink}`);
            }}
          >
            Share slot
          </Button>
        );
        return compact ? (
          <div key={r.o.start} className="flex flex-col gap-2 border-t border-subtle py-3">
            <div className="flex items-center gap-2.5">
              <span className="w-12 shrink-0 t-label text-secondary">{time(r.o.start)}</span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-strong text-icon-secondary"><Icon name="plus" size={14} /></span>
              <div className="min-w-0 flex-1">
                <p className="t-label text-primary">Open slot</p>
                <p className="t-caption text-tertiary">Visible to clients in your matches</p>
              </div>
            </div>
            <div className="flex justify-end">{share}</div>
          </div>
        ) : (
          <div key={r.o.start} className="flex items-center gap-3 py-3">
            <span className="w-[62px] shrink-0 t-label text-secondary">{time(r.o.start)}</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-strong text-icon-secondary"><Icon name="plus" size={14} /></span>
            <div className="min-w-0 flex-1">
              <p className="t-label text-primary">Open slot</p>
              <p className="t-caption text-tertiary">Visible to clients in your matches</p>
            </div>
            <SourceBadge type="open" />
            {share}
          </div>
        );
      })}
    </Card>
  );
}

function Aggregates({ c }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-lilac p-6">
      <Overline tone="lilac">After sessions · anonymous, last 90 days</Overline>
      <div className="grid grid-cols-3 gap-3">
        {[
          [c.matched, 'said profile matched'],
          [c.understood, 'felt understood'],
          [c.feel, c.feelCaption],
        ].map(([v, l]) => (
          <div key={l} className="flex flex-col gap-0.5 rounded-lg bg-glass p-3">
            <span className="t-num-m text-primary">{v}</span>
            <span className="t-caption text-secondary">{l}</span>
          </div>
        ))}
      </div>
      <p className="t-caption text-secondary">{c.count ? `From ${c.count} check-in${c.count === 1 ? '' : 's'}. Shown only as aggregates to protect client privacy.` : 'Clients’ 1-minute check-ins appear here once you have a few — always anonymous.'}</p>
    </div>
  );
}

function SetupBanner({ p }) {
  const done = p.steps.filter((s) => s.done).length;
  if (p.status === 'live') return null;
  return (
    <Alert
      tone={p.status === 'review' ? 'info' : 'warning'}
      title={p.status === 'review' ? 'Your profile is in review' : `Finish setting up — ${done} of 5 steps done`}
      action={
        <Button size="M" to={p.status === 'review' ? '/practice/live' : p.steps.find((s) => !s.done) ? `/practice/onboarding/${{ fee: 'fee-plan' }[p.steps.find((s) => !s.done).key] || p.steps.find((s) => !s.done).key}` : '/practice/live'}>
          {p.status === 'review' ? 'See status' : 'Continue setup'}
        </Button>
      }
    >
      {p.status === 'review' ? 'We’re checking your details. You’ll appear in client matches as soon as it passes.' : 'Clients can’t find you until your profile is live.'}
    </Alert>
  );
}

/** P5 Dashboard — KPI bento, source chart, funnel, today's schedule, anonymous fit aggregates. */
export default function Dashboard() {
  useTick(30000);
  const q = useQuery(() => api.practice.dashboard(), []);
  const [openId, setOpenId] = useState(null);
  const [state, copy] = useCopy();
  const toast = useToast();
  const d = q.data;
  if (!d) {
    return (
      <PracticeShell>
        {q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={6} cols="lg:grid-cols-2" />}
      </PracticeShell>
    );
  }
  const p = d.practice;
  const k = d.kpis;
  const share = async () => {
    const ok = await copy(`https://${p.bookingLink}`);
    if (ok) toast.success('Booking link copied. Your client sessions are commission-free on every Fitwell plan.');
    else toast.error(`Couldn’t copy. Your link: ${p.bookingLink}`);
  };
  const tiles = [
    { tone: 'dark', label: 'New clients via platform', value: String(k.newPlatform), caption: `This month · ${k.newPlatformDelta >= 0 ? `${k.newPlatformDelta} more` : `${-k.newPlatformDelta} fewer`} than last month`, icon: 'trending-up', to: '/practice/clients' },
    { tone: 'accent', label: 'Clients from your referrals', value: String(k.referrals), caption: 'No commission on any client session', icon: 'users', to: '/practice/clients' },
    { tone: 'light', label: 'Subscription · monthly equivalent', value: inr(k.subscription), caption: `${inr((SUBSCRIPTION_PLANS[p.subscriptionPlan] || SUBSCRIPTION_PLANS[DEFAULT_SUBSCRIPTION_PLAN]).amount)} billed ${(SUBSCRIPTION_PLANS[p.subscriptionPlan] || SUBSCRIPTION_PLANS[DEFAULT_SUBSCRIPTION_PLAN]).billingLabel} · ₹0 commission`, icon: 'rupee', to: '/practice/earnings' },
    { tone: 'butter', label: 'Open requests', value: String(k.requests), caption: k.requests ? `${k.customRequests ? `${k.customRequests} custom package${k.customRequests > 1 ? 's' : ''} to review` : 'Waiting for your reply'}` : 'You’re all caught up', icon: 'inbox', to: '/practice/requests' },
  ];

  return (
    <PracticeShell>
      <div className="lg:hidden">
        <h1 className="t-h1 text-primary">
          {d.greeting}, {p.first}
        </h1>
        <p className="t-caption text-tertiary">{monthLabel(now())} · is the platform adding clients beyond your referrals?</p>
      </div>
      <PageHeader
        className="hidden lg:flex"
        title={`${d.greeting}, ${p.first}`}
        subtitle={`${monthLabel(now())} · Is the platform adding clients beyond your referrals?`}
        actions={
          <>
            <Button variant="secondary" size="M" iconLeft="eye" to={`/psychologist/${p.id}`}>
              Preview my profile
            </Button>
            <Button size="M" iconLeft={state === 'copied' ? 'check' : 'link'} onClick={share}>
              {state === 'copied' ? 'Link copied' : 'Share booking link'}
            </Button>
          </>
        }
      />
      <SetupBanner p={p} />
      {p.intake?.paused && (
        <Alert tone="warning" title="New bookings are paused" action={<Button size="M" variant="secondary" to="/practice/calendar">Resume</Button>}>
          Existing clients can still book; new clients can’t.
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
        {tiles.map(({ to, ...t }) => (
          <Link key={t.label} to={to}>
            <StatTile {...t} className="h-full" />
          </Link>
        ))}
      </div>
      <div className="flex flex-col gap-4 lg:hidden">
        <Today d={d} compact onOpen={setOpenId} />
        <SourceChart chart={d.chart} barWidth="w-9" />
        <RevenueExpenseChart chart={d.earningsChart} barWidth="w-2.5" />
        <Funnel funnel={d.funnel} checkins={d.checkins} />
        <Aggregates c={d.checkins} />
        <Button variant="secondary" iconLeft="link" onClick={share}>
          Share booking link
        </Button>
      </div>
      <div className="hidden grid-cols-2 gap-6 lg:grid">
        <SourceChart chart={d.chart} />
        <RevenueExpenseChart chart={d.earningsChart} barWidth="w-5" />
        <Funnel funnel={d.funnel} checkins={d.checkins} />
        <Today d={d} onOpen={setOpenId} />
        <Aggregates c={d.checkins} />
      </div>
      <PracticeSessionSheet sessionId={openId} onClose={() => setOpenId(null)} />
    </PracticeShell>
  );
}
