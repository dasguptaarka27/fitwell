import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Input from '../../components/ui/Input';
import Sheet from '../../components/ui/Sheet';
import { Segmented, Radio } from '../../components/ui/Controls';
import { Avatar, Face } from '../../components/ui/Media';
import { Card, IconBox, Overline } from '../../components/ui/Surface';
import { SkeletonCard, ErrorState, EmptyState, FormError, Alert } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { TabBar } from '../../components/layout/MobileChrome';
import { api, inr, now, faceOf } from '../../api';
import { useAuth } from '../../state/Auth';
import { fieldError, useMutation, useQuery, useTick } from '../../lib/hooks';
import { dow, dayNum, monShort, time, when as whenLabel, until, dateShort } from '../../lib/dates';

function SessionCard({ s, highlight }) {
  const online = s.mode === 'Online';
  return (
    <Link to={`/sessions/${s.id}`} className={`flex flex-col gap-4 rounded-xl bg-surface p-5 ${highlight ? 'border-2 border-brand' : 'border border-subtle hover:border-strong'}`}>
      <div className="flex items-center gap-3">
        <span className={`flex flex-col items-center rounded-lg px-3 py-2 ${s.status === 'requested' ? 'bg-butter' : 'bg-accent'}`}>
          <span className="t-overline text-primary">{dow(s.start).toUpperCase()}</span>
          <span className="t-num-m text-primary">{dayNum(s.start)}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="t-body-strong text-primary">
            {s.index ? `Session ${s.index} · ` : ''}
            {s.psych.name}
          </p>
          <p className="t-caption text-tertiary">
            {time(s.start)} · {s.mode} · {s.plan.label.toLowerCase()}
          </p>
        </div>
        <Tag tone={s.statusInfo.tone}>{s.statusInfo.label}</Tag>
      </div>
      {s.prepNote && (
        <p className="flex items-start gap-2 rounded-md bg-subtle p-3 t-label-s text-secondary">
          <Icon name="edit" size={14} className="mt-0.5" />
          {s.prepNote}
        </p>
      )}
      {s.status === 'confirmed' && online && (
        <span className={`flex h-10 items-center justify-center gap-2 rounded-full t-body-strong ${s.canJoin ? 'bg-brand text-on-brand' : 'bg-subtle text-secondary'}`}>
          <Icon name="video" size={16} />
          {s.canJoin ? 'Join now' : `Room opens ${until(s.start - 10 * 60000)}`}
        </span>
      )}
      {s.status === 'requested' && <span className="t-caption text-secondary">{s.proposal ? `New time suggested: ${whenLabel(s.proposal.start)} — tap to respond` : `Waiting for ${s.psych.first} · usually within a few hours`}</span>}
    </Link>
  );
}

function Stats({ sessions, receipts }) {
  const paid = receipts.filter((r) => !['held', 'released'].includes(r.status)).reduce((a, r) => a + r.amount - r.refunded, 0);
  const done = sessions.filter((s) => s.status === 'completed').length;
  const next = sessions.find((s) => s.status === 'confirmed' && s.end > now());
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex flex-col gap-1.5 rounded-xl bg-brand-muted p-4">
        <Overline tone="brand">Spent so far</Overline>
        <span className="t-num-l text-primary">{inr(paid)}</span>
        <span className="t-caption text-secondary">
          {done} session{done === 1 ? '' : 's'} done
        </span>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xl bg-accent-subtle p-4">
        <Overline tone="accent">Next</Overline>
        <span className="t-num-m text-primary">{next ? dateShort(next.start) : '—'}</span>
        <span className="t-caption text-secondary">{next ? `${dow(next.start)} · ${time(next.start)}` : 'Nothing booked'}</span>
      </div>
    </div>
  );
}

export function ReceiptRows({ receipts, limit }) {
  const navigate = useNavigate();
  const list = limit ? receipts.slice(0, limit) : receipts;
  if (!list.length) return <p className="py-4 t-body text-tertiary">Receipts appear here after each payment.</p>;
  return list.map((r) => (
    <button key={r.id} type="button" onClick={() => navigate(`/receipts/${r.id}`)} className="flex w-full items-center gap-3 border-t border-subtle py-3.5 text-left first:border-t-0 hover:bg-brand-muted">
      <IconBox tone="butter">
        <Icon name="file" size={18} className="text-icon-primary" />
      </IconBox>
      <div className="min-w-0 flex-1">
        <p className="t-label text-primary">{r.title}</p>
        <p className="t-caption text-tertiary">
          {dateShort(r.at)} · {r.methodLabel}
          {r.invoiceNo ? ` · ${r.invoiceNo}` : ''}
        </p>
      </div>
      <span className="flex flex-col items-end">
        <span className={`t-body-strong ${r.status === 'released' || r.status === 'refunded' ? 'text-tertiary line-through' : 'text-primary'}`}>{inr(r.amount)}</span>
        {r.status !== 'paid' && <span className="t-caption text-tertiary">{{ held: 'Held', released: 'Released', refunded: 'Refunded', partially_refunded: `${inr(r.refunded)} refunded` }[r.status]}</span>}
      </span>
      <Icon name="chevron-right" size={16} className="text-icon-secondary" />
    </button>
  ));
}

function OfferSheet({ offer, onClose }) {
  const { user } = useAuth();
  const toast = useToast();
  const c = user.client;
  const [pay, setPay] = useState({ method: 'upi', upiId: c.upi || '' });
  const accept = useMutation(() => api.client.respondOffer({ id: offer.id, accept: true, payment: pay.method === 'upi' ? { method: 'upi', upiId: pay.upiId } : { method: 'card', cardId: pay.cardId } }));
  const total = offer.sessions * offer.each;
  const credit = Math.min(c.credit || 0, total);
  return (
    <Sheet
      open
      onClose={() => !accept.loading && onClose()}
      width="lg:w-[520px]"
      title={<p className="t-h2 text-primary">Accept {offer.psych.first}’s package</p>}
      footer={
        <Button
          full
          loading={accept.loading}
          loadingText="Processing payment…"
          onClick={async () => {
            try {
              await accept.run();
              toast.success(`Package active — book your sessions with ${offer.psych.first} anytime.`);
              onClose();
            } catch {
              /* shown */
            }
          }}
        >
          Pay {inr(total - credit)} & activate
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-lg bg-brand-muted p-4">
          <Avatar name={offer.psych.face} label={offer.psych.name} size="M" />
          <div className="flex-1">
            <p className="t-body-strong text-primary">
              {offer.sessions} sessions · {inr(offer.each)} each
            </p>
            <p className="t-caption text-secondary">
              Valid {offer.months} months · saves {inr(Math.max(0, offer.sessions * offer.psych.price - total))} vs single sessions
            </p>
          </div>
          <span className="t-title text-primary">{inr(total)}</span>
        </div>
        {credit > 0 && <Alert tone="success">{inr(credit)} of Fitwell credit is applied.</Alert>}
        <Overline>Pay with</Overline>
        <button type="button" onClick={() => setPay((x) => ({ ...x, method: 'upi' }))} className="flex items-center gap-2.5 text-left t-label text-primary">
          <Radio checked={pay.method === 'upi'} /> UPI
        </button>
        {pay.method === 'upi' && <Input label="UPI ID" value={pay.upiId} onChange={(v) => setPay((x) => ({ ...x, upiId: v }))} status={fieldError(accept.error, 'upi') ? 'error' : 'default'} hint={fieldError(accept.error, 'upi')} />}
        {c.cards.map((k) => (
          <button key={k.id} type="button" onClick={() => setPay({ method: 'card', cardId: k.id })} className="flex items-center gap-2.5 text-left t-label text-primary">
            <Radio checked={pay.method === 'card' && pay.cardId === k.id} /> {k.brand} ending {k.last4}
          </button>
        ))}
        <FormError error={accept.error && accept.error.field !== 'upi' ? accept.error : null} />
        <p className="t-caption text-tertiary">Unused sessions are refunded pro-rata or move with you as credit if you switch.</p>
      </div>
    </Sheet>
  );
}

function OffersList({ offers }) {
  const toast = useToast();
  const [open, setOpen] = useState(null);
  const decline = useMutation((id) => api.client.respondOffer({ id, accept: false }));
  if (!offers.length) return <EmptyState icon="sparkles" title="No offers right now" body="If your psychologist creates a package just for you, it appears here." />;
  return (
    <>
      {offers.map((o) => (
        <Card key={o.id} className="flex flex-col gap-3 border-2 border-brand p-5">
          <div className="flex items-center gap-3">
            <Avatar name={o.psych.face} label={o.psych.name} size="M" />
            <div className="flex-1">
              <p className="t-body-strong text-primary">{o.psych.name} made you an offer</p>
              <p className="t-caption text-tertiary">
                {o.sessions} sessions at {inr(o.each)} each · valid {o.months} months
              </p>
            </div>
            <span className="t-title text-primary">{inr(o.sessions * o.each)}</span>
          </div>
          <div className="flex gap-2.5">
            <Button size="M" onClick={() => setOpen(o)}>
              Review & accept
            </Button>
            <Button
              size="M"
              variant="ghost"
              loading={decline.loading}
              onClick={async () => {
                try {
                  await decline.run(o.id);
                  toast.success('Offer declined. You’ll keep paying per session.');
                } catch (e) {
                  toast.error(e);
                }
              }}
            >
              No thanks
            </Button>
          </div>
        </Card>
      ))}
      {open && <OfferSheet offer={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function WaitingRoom({ next }) {
  const { user } = useAuth();
  const [check, setCheck] = useState('idle');
  const navigate = useNavigate();
  const test = () => {
    setCheck('testing');
    setTimeout(() => setCheck('ok'), 1400);
  };
  return (
    <aside className="hidden w-[540px] shrink-0 flex-col gap-4 self-start rounded-xl bg-inverse p-6 lg:flex">
      <div className="relative aspect-[532/330] overflow-hidden rounded-lg bg-panel-deep">
        <Face name={faceOf(user)} rounded="rounded-none" className="h-full w-full" />
        <span className="absolute left-4 top-4 rounded-full bg-glass px-2.5 py-1 t-label-s text-primary">
          {check === 'ok' ? 'Camera & mic look good' : check === 'testing' ? 'Checking camera & mic…' : 'Camera & mic not checked yet'}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <Overline tone="on-dark">Your room</Overline>
        <p className="t-h3 text-on-brand">{next ? (next.canJoin ? 'Your room is open' : `Opens ${whenLabel(next.start - 10 * 60000)}`) : 'No online session booked'}</p>
        <p className="t-body text-on-brand-muted">{next ? `${next.psych.first} joins at ${time(next.start)}. A quiet corner and headphones help — that’s all.` : 'When you book an online session, you’ll join it from here.'}</p>
      </div>
      <div className="flex gap-2.5">
        {next?.canJoin && (
          <Button variant="accent" size="M" iconLeft="video" onClick={() => navigate(`/room/${next.id}`)}>
            Join now
          </Button>
        )}
        <Button variant="on-dark" size="M" onClick={test} loading={check === 'testing'}>
          {check === 'ok' ? 'Test again' : 'Test camera & mic'}
        </Button>
      </div>
    </aside>
  );
}

/** C8b Sessions — upcoming, past, receipts and package offers; desktop adds a waiting room. */
export default function Sessions() {
  useTick(20000);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'Upcoming';
  const setTab = (t) => setParams(t === 'Upcoming' ? {} : { tab: t }, { replace: true });
  const sq = useQuery(() => api.client.mySessions(), []);
  const rq = useQuery(() => api.client.receipts(), []);
  const hq = useQuery(() => api.client.home(), []);
  const sessions = sq.data || [];
  const upcoming = sessions.filter((s) => ['requested', 'confirmed'].includes(s.status) && s.end > now());
  const past = sessions.filter((s) => !upcoming.includes(s)).reverse();
  const offers = hq.data?.offers || [];
  const nextOnline = upcoming.find((s) => s.status === 'confirmed' && s.mode === 'Online');

  const loading = sq.loading && !sq.data;
  const content = loading ? (
    [0, 1].map((i) => <SkeletonCard key={i} />)
  ) : sq.error && !sq.data ? (
    <ErrorState error={sq.error} onRetry={sq.reload} />
  ) : tab === 'Upcoming' ? (
    <>
      {upcoming.length ? upcoming.map((s, i) => <SessionCard key={s.id} s={s} highlight={i === 0} />) : <EmptyState icon="calendar" title="Nothing booked" body="When you book a session it shows up here — with the room link, address and receipt." action={<Button size="M" to={hq.data?.psych ? `/book/${hq.data.psych.id}` : '/matches'}>{hq.data?.psych ? `Book with ${hq.data.psych.first}` : 'Find a psychologist'}</Button>} />}
      {rq.data && <Stats sessions={sessions} receipts={rq.data} />}
      {offers.length > 0 && (
        <button type="button" onClick={() => setTab('Offers')} className="flex items-center gap-3 rounded-xl bg-brand-subtle p-4 text-left">
          <Icon name="sparkles" size={18} className="text-icon-brand" />
          <span className="flex-1 t-label text-primary">You have {offers.length} package offer{offers.length > 1 ? 's' : ''} waiting</span>
          <Icon name="chevron-right" size={16} className="text-icon-secondary" />
        </button>
      )}
    </>
  ) : tab === 'Past' ? (
    past.length ? (
      <Card className="flex flex-col gap-1 p-3">
        {past.map((s) => (
          <Link key={s.id} to={`/sessions/${s.id}`} className="flex items-center gap-3 rounded-md p-2 hover:bg-brand-muted">
            <span className="flex w-[42px] flex-col items-center rounded-md bg-subtle px-2.5 py-1.5">
              <span className="t-title text-primary">{dayNum(s.start)}</span>
              <span className="t-caption text-tertiary">{monShort(s.start)}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block t-label text-primary">
                {s.index ? `Session ${s.index} · ` : ''}
                {s.psych.name}
              </span>
              <span className="block t-caption text-tertiary">
                {s.mode} · {s.status === 'completed' ? (s.checkinDone ? 'fit check-in sent' : 'check-in not sent') : s.statusInfo.label.toLowerCase()}
              </span>
            </span>
            <Tag tone={s.statusInfo.tone}>{s.statusInfo.label}</Tag>
          </Link>
        ))}
      </Card>
    ) : (
      <EmptyState icon="clock" title="No past sessions yet" />
    )
  ) : tab === 'Receipts' ? (
    <Card className="px-5 py-2">
      {rq.loading && !rq.data ? <SkeletonCard lines={2} className="border-0 p-0" /> : rq.error && !rq.data ? <ErrorState compact error={rq.error} onRetry={rq.reload} className="border-0" /> : <ReceiptRows receipts={rq.data} />}
    </Card>
  ) : (
    <OffersList offers={offers} />
  );

  const tabs = ['Upcoming', 'Past', 'Receipts', ...(offers.length || tab === 'Offers' ? [{ value: 'Offers', label: `Offers (${offers.length})` }] : [])];
  return (
    <ClientShell active="Sessions">
      <main className="mx-auto flex max-w-app gap-6 px-5 pb-8 pt-4 lg:px-12 lg:pb-12 lg:pt-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <h1 className="t-h1 text-primary lg:flex-1">Sessions</h1>
            <Segmented options={tabs} value={tab} onChange={setTab} className="no-scrollbar overflow-x-auto lg:w-[460px]" />
          </div>
          {content}
        </div>
        <WaitingRoom next={nextOnline} />
      </main>
      <TabBar />
    </ClientShell>
  );
}
