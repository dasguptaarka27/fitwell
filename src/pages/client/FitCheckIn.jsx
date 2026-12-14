import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import { Segmented, CheckRow } from '../../components/ui/Controls';
import { FeelSlider, StyleScale } from '../../components/ui/Sliders';
import { TextArea } from '../../components/ui/Input';
import { Avatar } from '../../components/ui/Media';
import { VideoIntro } from '../../components/ui/IntroMedia';
import { Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, EmptyState, FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, TopBarAction, BottomBar } from '../../components/layout/MobileChrome';
import { api } from '../../api';
import { useMutation, useQuery } from '../../lib/hooks';
import { dayLabel } from '../../lib/dates';

function Rating({ value, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2" role="radiogroup" aria-label="Did you feel understood?">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={`flex h-13 flex-1 items-center justify-center rounded-full t-num-m lg:h-14 ${value === n ? 'bg-brand text-on-brand' : 'border border-default bg-surface text-primary hover:bg-brand-muted'}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between t-caption text-tertiary">
        <span>Not really</span>
        <span>Completely</span>
      </div>
    </div>
  );
}

/** C9 Fit check-in — private 1-minute check after a session, then continue or switch. */
export default function FitCheckIn() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const home = useQuery(() => api.client.home(), [], { enabled: !sessionId, live: false });
  const sid = sessionId || home.data?.checkinDue?.id;
  const q = useQuery(() => api.client.session(sid), [sid], { enabled: !!sid, live: false });
  const [understood, setUnderstood] = useState(null);
  const [feel, setFeel] = useState(60);
  const [matched, setMatched] = useState('Yes');
  const [note, setNote] = useState('');
  const [shareName, setShareName] = useState(false);
  const submit = useMutation((decision) => api.client.checkIn({ sessionId: sid, understood, feel, matched, note, shareName, decision }));
  const skip = useMutation(() => api.client.dismissCheckin(sid));

  if (!sessionId && home.data && !home.data.checkinDue) return <Navigate to="/sessions" replace />;
  const s = q.data;
  if (!s) {
    return (
      <ClientShell active="Sessions">
        <MobileTopBar title="Fit check-in" />
        <main className="mx-auto max-w-app px-5 py-6 lg:px-12">{q.error || home.error ? <ErrorState error={q.error || home.error} onRetry={q.reload} /> : <PageSkeleton cards={2} />}</main>
      </ClientShell>
    );
  }
  if (s.checkinDone || s.status !== 'completed') {
    return (
      <ClientShell active="Sessions">
        <MobileTopBar title="Fit check-in" />
        <main className="mx-auto max-w-xl px-5 py-8">
          <EmptyState
            icon={s.checkinDone ? 'check' : 'clock'}
            title={s.checkinDone ? 'You’ve already checked in for this session' : 'Check in once the session is done'}
            body={s.checkinDone ? 'Thanks — it helps us keep matches honest.' : `${s.psych.first} marks the session complete after it ends.`}
            action={<Button size="M" to="/home">Go to home</Button>}
          />
        </main>
      </ClientShell>
    );
  }

  const p = s.psych;
  const first = s.index === 1;
  const send = async (decision) => {
    try {
      await submit.run(decision);
      if (decision === 'switch') navigate(`/switch?from=${p.id}`);
      else {
        toast.success(`Thanks — that helps. ${shareName ? `${p.first} will see your note.` : 'It stays anonymous.'}`);
        navigate('/home');
      }
    } catch {
      /* shown */
    }
  };
  const doSkip = async () => {
    try {
      await skip.run();
    } catch {
      /* not critical */
    }
    navigate('/home');
  };
  const privacy = (
    <div className="flex flex-col gap-3 rounded-md bg-brand-muted p-3">
      <div className="flex items-center gap-2.5">
        <Icon name="lock" size={16} className="text-icon-brand" />
        <p className="t-caption text-brand">{shareName ? `${p.first} will see this with your name.` : `Private to you. ${p.first} only sees anonymous trends across clients.`}</p>
      </div>
      <CheckRow checked={shareName} onChange={setShareName}>
        <span className="t-label-s text-secondary">Share this with {p.first} by name</span>
      </CheckRow>
    </div>
  );
  const q1 = (
    <section className="flex flex-col gap-3">
      <Overline>Did you feel understood?</Overline>
      <Rating value={understood} onChange={setUnderstood} />
    </section>
  );
  const q2 = (
    <section className="flex flex-col gap-3">
      <Overline>How did it feel?</Overline>
      <FeelSlider left="Reserved" right="Warm & personal" value={feel} onChange={setFeel} />
    </section>
  );
  const q3 = (
    <section className="flex flex-col gap-3">
      <Overline>Did {p.first}’s profile and video match the session?</Overline>
      <Segmented options={['Yes', 'Mostly', 'Not really']} value={matched} onChange={setMatched} tone="brand" size="L" />
    </section>
  );
  const q4 = (
    <section className="flex flex-col gap-3">
      <Overline>Anything that surprised you? (optional)</Overline>
      <TextArea value={note} onChange={(v) => setNote(v.slice(0, 400))} placeholder="A sentence is enough…" rows={3} className="min-h-24" />
    </section>
  );
  const title = `How did ${first ? 'your first session' : `session ${s.index || ''}`} with ${p.first} feel?`;
  const err = <FormError error={submit.error} />;
  const pick = !understood && <p className="t-caption text-tertiary">Pick a number for “Did you feel understood?” to continue.</p>;

  return (
    <ClientShell active="Sessions">
      <MobileTopBar title="Fit check-in" right={<TopBarAction onClick={doSkip}>Skip</TopBarAction>} />
      <main className="flex flex-col gap-7 px-5 pb-8 pt-3 lg:hidden">
        <div className="flex flex-col gap-3">
          <h1 className="t-h1 text-primary">{title}</h1>
          {privacy}
        </div>
        {q1}
        {q2}
        {q3}
        {q4}
        {err}
        {pick}
      </main>
      <BottomBar>
        <Button full onClick={() => send('continue')} loading={submit.loading} disabled={!understood}>
          Continue with {p.first}
        </Button>
        <Button full variant="secondary" onClick={() => send('switch')} disabled={!understood || submit.loading}>
          Try someone else — no penalty
        </Button>
      </BottomBar>

      <main className="mx-auto hidden max-w-app gap-8 px-12 pb-12 pt-6 lg:flex">
        <aside className="flex h-fit w-[440px] shrink-0 flex-col gap-4 rounded-xl bg-brand-muted p-6">
          <Overline tone="brand">What the profile promised</Overline>
          <div className="flex items-center gap-3">
            <Avatar name={p.face} label={p.name} size="L" />
            <div>
              <p className="t-h3 text-primary">{p.name}</p>
              <p className="t-caption text-tertiary">
                {s.index ? `Session ${s.index} · ` : ''}
                {dayLabel(s.start)} · 50 min
              </p>
            </div>
          </div>
          <VideoIntro person={p.face} title={`Hear how ${p.first} works`} subtitle="Video intro · captions on" />
          <ProfilePromise psychId={p.id} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-7 rounded-xl border border-subtle bg-surface p-8 shadow-e2">
          <div className="flex flex-col gap-3">
            <Overline tone="brand">After your session · 1 minute</Overline>
            <h1 className="t-display-l text-primary">{title}</h1>
            {privacy}
          </div>
          <div className="grid grid-cols-2 gap-8">
            {q1}
            {q3}
          </div>
          {q2}
          {q4}
          {err}
          <div className="flex items-center gap-3">
            <Button icon="arrow-right" onClick={() => send('continue')} loading={submit.loading} disabled={!understood}>
              Continue with {p.first}
            </Button>
            <Button variant="secondary" onClick={() => send('switch')} disabled={!understood || submit.loading}>
              Try someone else — no penalty
            </Button>
            <span className="flex-1" />
            {pick}
            <Button variant="ghost" size="M" onClick={doSkip} loading={skip.loading}>
              Skip
            </Button>
          </div>
        </div>
      </main>
    </ClientShell>
  );
}

function ProfilePromise({ psychId }) {
  const q = useQuery(() => api.client.psych(psychId), [psychId], { live: false });
  if (!q.data) return null;
  return (
    <>
      <p className="t-quote text-primary">“{q.data.quote}”</p>
      <StyleScale left="Warm & casual" right="Formal" value={q.data.style[2]} />
    </>
  );
}
