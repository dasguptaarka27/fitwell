import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import PsychCard from '../../components/ui/PsychCard';
import { Card, Glow, Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, Spinner } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { SidebarApp } from '../../components/layout/Sidebar';
import { BottomBar, MobileTopBar } from '../../components/layout/MobileChrome';
import { ONBOARDING_STEPS } from '../../components/layout/Sidebar';
import { api, inr, now } from '../../api';
import { useCopy, useMutation, useQuery, useTick } from '../../lib/hooks';

function LiveMark({ size, icon = 'sparkles' }) {
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <span className="absolute inset-0 rounded-full bg-accent-subtle" />
      <span className="absolute rounded-full bg-accent-muted" style={{ inset: size * 0.13 }} />
      <span className="absolute rounded-full bg-accent" style={{ inset: size * 0.25 }} />
      <Icon name={icon} size={size * 0.24} className="relative text-icon-primary" />
    </span>
  );
}

function ShareLink({ link }) {
  const toast = useToast();
  const [state, copy] = useCopy();
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Overline>Your booking link — share anywhere</Overline>
      <div className="flex items-center gap-2 rounded-full bg-subtle py-1.5 pl-3.5 pr-1.5">
        <Icon name="link" size={16} className="text-icon-brand" />
        <span className="min-w-0 flex-1 truncate t-body-strong text-primary">{link}</span>
        <Button
          size="M"
          onClick={async () => {
            const ok = await copy(`https://${link}`);
            if (!ok) toast.error(`Couldn’t copy — select the link: ${link}`);
          }}
        >
          {state === 'copied' ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <p className="t-caption text-tertiary">Clients who book through your link are your referrals. All client sessions are commission-free on your plan.</p>
    </Card>
  );
}

function NextSteps({ p }) {
  const items = [
    ['users', 'Invite your existing clients', 'Scheduling, reminders and UPI — no commission', 'bg-brand-muted', '/practice/clients'],
    ['rupee', p.custom?.on ? 'Custom packages are on' : 'Turn on custom packages', p.custom?.on ? 'Clients can build one within your rules' : 'Let clients build a package within your rules', 'bg-accent-subtle', '/practice/onboarding/pricing'],
    ['wallet', p.bank ? 'Payouts are set up' : 'Add your bank for payouts', p.bank ? `${p.bank.name} ••${p.bank.last4} · monthly on the last day` : 'We pay out monthly, on the last day', 'bg-butter', '/practice/settings/payouts'],
  ];
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Overline>Next, when you have a minute</Overline>
      {items.map(([icon, title, sub, bg, to]) => (
        <Link key={title} to={to} className={`flex items-center gap-3 rounded-lg p-3.5 ${bg}`}>
          <Icon name={icon} size={20} className="text-icon-brand" />
          <span className="min-w-0 flex-1">
            <span className="block t-label text-primary">{title}</span>
            <span className="block t-caption text-secondary">{sub}</span>
          </span>
          <Icon name="chevron-right" size={16} className="text-icon-secondary" />
        </Link>
      ))}
    </Card>
  );
}

const Appear = ({ p }) => (
  <div className="flex flex-col gap-2 rounded-xl bg-inverse p-6">
    <Overline tone="on-dark">{p.status === 'live' ? 'You now appear in matches for' : 'You’ll appear in matches for'}</Overline>
    <p className="t-title text-on-brand">{(p.bestWith || []).slice(0, 3).join(' · ') || 'Add who you work best with'}</p>
    <p className="t-caption text-on-brand-muted">
      {p.modes.join(' & ')}
      {p.clinic && p.modes.includes('In-person') ? ` (${p.public.area.split(',')[0]})` : ''} · {p.languages.join(', ')} · {inr(p.price)} / session
    </p>
  </div>
);

const LiveCard = ({ p }) => (
  <div className="flex flex-col gap-3 rounded-xl bg-brand-muted p-5">
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full bg-accent" />
      <Overline tone="brand">{p.status === 'live' ? 'Live — how clients see you' : 'Preview — how clients will see you'}</Overline>
    </div>
    <PsychCard p={p.public} />
  </div>
);

/** P4c You’re live — review status, then confirmation with booking link, next steps and the live card. */
export default function Live() {
  useTick(1000);
  const q = useQuery(() => api.practice.me(), []);
  const submit = useMutation(() => api.practice.submitForReview());
  const p = q.data;
  // Poll while in review so the switch to "live" shows up without a refresh.
  useEffect(() => {
    if (p?.status !== 'review') return undefined;
    const id = setInterval(() => q.reload(), 4000);
    return () => clearInterval(id);
  }, [p?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) {
    return (
      <div className="flex min-h-screen bg-canvas">
        <SidebarApp />
        <main className="min-w-0 flex-1 p-6 lg:p-10">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={3} />}</main>
      </div>
    );
  }

  const secondsLeft = p.status === 'review' ? Math.max(0, Math.ceil((p.reviewEndsAt - now()) / 1000)) : 0;
  const missing = p.steps.filter((s) => !s.done || !s.complete);
  const head =
    p.status === 'live'
      ? { icon: 'sparkles', over: 'Practice set up', title: `You’re live, ${p.first}.`, body: 'Clients who match your style, price and hours can now watch your intro and book. Your profile does the talking.' }
      : p.status === 'review'
        ? { icon: 'clock', over: 'In review', title: 'We’re checking your profile', body: `We verify your registration and make sure your profile is complete. Reviews usually take up to 2 working days — in this demo, about ${secondsLeft || 'a few'} seconds.` }
        : { icon: 'edit', over: 'Not live yet', title: 'Finish setting up to go live', body: missing.length ? `Still to do: ${missing.map((s) => ONBOARDING_STEPS.find((x) => x.key === s.key)?.label).join(', ')}.` : 'Everything’s ready — submit your profile for review.' };
  const primary =
    p.status === 'live' ? (
      <Button icon="arrow-right" to="/practice/dashboard">
        Go to dashboard
      </Button>
    ) : p.status === 'review' ? (
      <Button variant="secondary" disabled>
        <Spinner size={16} /> Reviewing…
      </Button>
    ) : missing.length ? (
      <Button icon="arrow-right" to={ONBOARDING_STEPS.find((x) => x.key === missing[0].key).path}>
        Continue setup
      </Button>
    ) : (
      <Button icon="sparkles" loading={submit.loading} onClick={() => submit.run().catch(() => {})}>
        Submit for review
      </Button>
    );

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-canvas">
      <Glow tone="a" dark={false} className="right-[-80px] top-[-180px] hidden h-[500px] w-[500px] lg:block" />
      <SidebarApp />
      <div className="relative min-w-0 flex-1">
        <MobileTopBar title="" back={p.status !== 'live'} />
        {/* Mobile */}
        <main className="flex flex-col gap-5 px-5 pb-8 pt-2 lg:hidden">
          <div className="flex flex-col items-center gap-3 text-center">
            <LiveMark size={112} icon={head.icon} />
            <h1 className="t-h1 text-primary">{head.title}</h1>
            <p className="t-body text-secondary">{head.body}</p>
            {submit.error && <p className="t-caption text-danger">{submit.error.message}</p>}
          </div>
          <Appear p={p} />
          <LiveCard p={p} />
          {p.status === 'live' && <ShareLink link={p.bookingLink} />}
          {p.status === 'live' && <NextSteps p={p} />}
        </main>
        <BottomBar>{primary}</BottomBar>

        {/* Desktop */}
        <main className="mx-auto hidden max-w-[1600px] flex-col gap-7 px-10 pb-12 pt-9 lg:flex">
          <div className="flex items-center gap-8">
            <LiveMark size={160} icon={head.icon} />
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <Overline tone="brand">{head.over}</Overline>
              <h1 className="t-display-xl text-primary">{head.title}</h1>
              <p className="t-body-l text-secondary">{head.body}</p>
              {submit.error && <p className="t-caption text-danger">{submit.error.message}</p>}
              <div className="flex gap-3">
                {primary}
                <Button variant="secondary" icon="eye" to={`/psychologist/${p.id}`}>
                  Preview my profile
                </Button>
              </div>
            </div>
          </div>
          <div className="flex gap-6">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              {p.status === 'live' && <ShareLink link={p.bookingLink} />}
              {p.status === 'live' && <NextSteps p={p} />}
              <Appear p={p} />
            </div>
            <div className="w-[420px] shrink-0">
              <LiveCard p={p} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
