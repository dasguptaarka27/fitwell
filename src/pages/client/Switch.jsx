import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import { ChipGroup } from '../../components/ui/Chip';
import { TextArea } from '../../components/ui/Input';
import { Avatar } from '../../components/ui/Media';
import { ThumbMini } from '../../components/ui/IntroMedia';
import { Card, Glow, Overline } from '../../components/ui/Surface';
import { SkeletonCard, ErrorState, EmptyState, PageSkeleton } from '../../components/ui/States';
import { ConfirmDialog } from '../../components/ui/Dialogs';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { options } from '../../data/placeholder';
import { api, inr } from '../../api';
import { useApp } from '../../state/AppState';
import { useQuery } from '../../lib/hooks';

/** Reasons nudge the suggestions (never shared with the psychologist). */
function adjust(filters, reasons) {
  const f = { ...filters, feel: [...(filters.feel || [])] };
  if (reasons.includes('Felt too structured')) f.feel = [...new Set([...f.feel.filter((x) => x !== 'Structured'), 'Exploratory'])];
  if (reasons.includes('Wanted more warmth')) f.feel = [...new Set([...f.feel, 'Warm & personal'])];
  if (reasons.includes('Prefer in-person')) f.meet = 'In-person';
  return f;
}

function Transfer({ pkg }) {
  return (
    <div className="relative flex flex-col gap-3 overflow-hidden rounded-xl bg-inverse p-5">
      <Glow tone="c" className="-top-24 right-[-40px] h-56 w-56" />
      <Overline tone="on-dark" className="relative">
        Nothing is lost
      </Overline>
      <p className="relative t-h3 text-on-brand">{pkg ? `${pkg.left} unused package session${pkg.left === 1 ? '' : 's'} become ${inr(pkg.left * pkg.each)} credit.` : 'You pay per session, so there’s nothing to cancel.'}</p>
      <p className="relative t-caption text-on-brand-muted">Upcoming sessions are cancelled and refunded in full. Credit applies automatically at your next booking — no fee, no penalty.</p>
    </div>
  );
}

/** C9b Switch — reasons, "nothing is lost" reassurance and better-fit suggestions. */
export default function Switch() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { filters } = useApp();
  const home = useQuery(() => api.client.home(), [], { live: false });
  const fromId = params.get('from') || home.data?.psych?.id;
  const cur = useQuery(() => api.client.psych(fromId), [fromId], { enabled: !!fromId });
  const [reasons, setReasons] = useState([]);
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const sugg = useQuery(() => api.client.matches({ filters: adjust(filters, reasons) }), [JSON.stringify(reasons), fromId]);
  const p = cur.data;
  const list = (sugg.data?.list || []).filter((x) => x.id !== fromId).slice(0, 3);

  if (!fromId && home.data) {
    return (
      <ClientShell active="Sessions">
        <MobileTopBar title="Switch psychologist" />
        <main className="mx-auto max-w-xl px-5 py-8">
          <EmptyState icon="repeat" title="You’re not seeing anyone right now" body="Find someone who fits — you can switch anytime later." action={<Button size="M" to="/matches">See matches</Button>} />
        </main>
      </ClientShell>
    );
  }
  if (!p) {
    return (
      <ClientShell active="Sessions">
        <MobileTopBar title="Switch psychologist" />
        <main className="mx-auto max-w-app px-5 py-6 lg:px-12">{cur.error || home.error ? <ErrorState error={cur.error || home.error} onRetry={cur.reload} /> : <PageSkeleton cards={2} />}</main>
      </ClientShell>
    );
  }

  const suggestions = (
    <div className="flex flex-col gap-3">
      <Overline>Better fits based on your answers{reasons.length ? ' and what didn’t click' : ''}</Overline>
      {sugg.loading && !sugg.data ? (
        <SkeletonCard lines={1} />
      ) : sugg.error && !sugg.data ? (
        <ErrorState compact error={sugg.error} onRetry={sugg.reload} />
      ) : list.length ? (
        list.map((x) => (
          <Link key={x.id} to={`/psychologist/${x.id}`} className="flex items-center gap-3.5 rounded-lg border border-subtle bg-surface p-4 hover:border-strong">
            <Avatar name={x.face} label={x.name} size="M" />
            <span className="min-w-0 flex-1">
              <span className="block t-body-strong text-primary">
                {x.name} · {x.role}
              </span>
              <span className="block t-caption text-brand">{[x.feel.slice(0, 2).join(', '), x.modes.includes('In-person') ? `in-person in ${x.area.split(',')[0]}` : 'online'].filter(Boolean).join(' · ')}</span>
              <span className="block t-caption text-tertiary">
                {inr(x.price)} / session · {x.modes.join(' · ')} · next {x.nextOpen}
              </span>
            </span>
            <ThumbMini person={x.face} />
          </Link>
        ))
      ) : (
        <p className="t-body text-tertiary">No one else fits all your filters right now — try widening them on the matches page.</p>
      )}
    </div>
  );
  const privacy = (
    <div className="flex items-center gap-2.5 rounded-md bg-subtle p-3">
      <Icon name="lock" size={16} className="text-icon-secondary" />
      <p className="t-caption text-secondary">{p.first} won’t see your reasons — only that you’ve moved on.</p>
    </div>
  );
  const confirmDlg = (
    <ConfirmDialog
      open={confirm}
      onClose={() => setConfirm(false)}
      title={`Move on from ${p.first}?`}
      body={`Upcoming sessions with ${p.first} are cancelled and refunded in full${p.package ? `, and ${p.package.left} unused package sessions become credit` : ''}. You can book ${p.first} again anytime.`}
      confirmLabel="Switch psychologist"
      cancelLabel="Stay"
      onConfirm={async () => {
        const r = await api.client.switchPsych({ psychId: p.id, reasons, note });
        toast.success([r.refunded ? `${inr(r.refunded)} refunded` : null, r.credit ? `${inr(r.credit)} credit added` : null].filter(Boolean).join(' · ') || 'Done — here are your matches.');
        navigate('/matches');
      }}
    />
  );

  return (
    <ClientShell active="Sessions">
      <MobileTopBar title="Switch psychologist" />
      <main className="flex flex-col gap-6 px-5 pb-8 pt-3 lg:hidden">
        <div className="flex flex-col gap-2">
          <h1 className="t-h1 text-primary">Let’s find a better fit</h1>
          <p className="t-body text-secondary">Switching early is a good outcome, not a failure. What didn’t click with {p.first}?</p>
        </div>
        <ChipGroup options={options.switchReasons} value={reasons} onChange={setReasons} />
        <Transfer pkg={p.package} />
        {suggestions}
        {privacy}
      </main>
      <BottomBar>
        <Button full icon="arrow-right" onClick={() => setConfirm(true)}>
          Switch from {p.first}
        </Button>
        <Button full variant="ghost" size="M" to="/home">
          Actually, stay with {p.first}
        </Button>
      </BottomBar>

      <main className="mx-auto hidden max-w-app gap-8 px-12 pb-12 pt-6 lg:flex">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="t-display-l text-primary">Let’s find a better fit</h1>
            <p className="t-body text-secondary">Switching early is a good outcome, not a failure. What didn’t click with {p.first}?</p>
          </div>
          <Card className="flex flex-col gap-4 p-6">
            <Overline>What didn’t click? Pick any</Overline>
            <ChipGroup options={options.switchReasons} value={reasons} onChange={setReasons} />
            <TextArea value={note} onChange={setNote} placeholder="Optional — tell us in your words…" rows={3} />
          </Card>
          {privacy}
        </div>
        <div className="flex w-[520px] shrink-0 flex-col gap-6">
          <Transfer pkg={p.package} />
          <Card className="p-6">{suggestions}</Card>
          <div className="flex gap-3">
            <Button full icon="arrow-right" onClick={() => setConfirm(true)}>
              Switch from {p.first}
            </Button>
            <Button variant="secondary" to="/home">
              Stay with {p.first}
            </Button>
          </div>
        </div>
      </main>
      {confirmDlg}
    </ClientShell>
  );
}
