import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import { Avatar } from '../../components/ui/Media';
import { Card, Glow, Overline, KeyValue } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, Alert, FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { SuccessMark, Ticket, BookingNumber, MapCard, ContactCard, Tips, AddToCalendar, SlotSheet, CancelDialog } from '../../components/session/SessionParts';
import { api, inr, now } from '../../api';
import { useMutation, useQuery, useTick } from '../../lib/hooks';
import { when as whenLabel, until, ago, time, dayLabel } from '../../lib/dates';

/** Opens (or creates) the conversation with this session's psychologist. */
export function useMessagePsych() {
  const navigate = useNavigate();
  const toast = useToast();
  return async (psychId) => {
    try {
      const t = await api.inbox.open({ psychId });
      navigate(`/messages/${t.id}`);
    } catch (e) {
      toast.error(e);
    }
  };
}

function Header({ s, variant }) {
  const first = s.psych.first;
  const inPerson = s.mode === 'In-person';
  const cfg = {
    requested: s.proposal
      ? { mark: ['clock', 'accent'], title: `${first} suggested another time`, sub: `Instead of ${whenLabel(s.start)} — accept or decline below.` }
      : { mark: ['clock', 'butter'], title: variant === 'booked' ? `Request sent to ${first}` : `Waiting for ${first} to confirm`, sub: `${s.payment?.amount ? `We’re holding ${inr(s.payment.amount)} — not charged until ${first} confirms. ` : ''}Requests are answered within 24 hours, usually much sooner.` },
    confirmed: { mark: ['check', 'brand'], title: inPerson ? 'Your in-person session is confirmed' : `You’re booked with ${first}`, sub: `Booking no. ${s.no} · ${inPerson ? 'here’s everything you need to get there.' : 'we’ve sent the details to your phone.'}` },
    completed: { mark: ['check', 'brand'], title: `Session with ${first} done`, sub: `${whenLabel(s.start)} · ${s.mode}` },
    cancelled: { mark: ['x', 'butter'], title: 'This session was cancelled', sub: `${s.cancel?.by === 'client' ? 'You cancelled' : `${first} cancelled`} ${ago(s.cancel?.at || s.start)}${s.cancel?.refunded ? ` · ${inr(s.cancel.refunded)} refunded` : ''}${s.cancel?.late ? ' · late cancellation' : ''}` },
    declined: { mark: ['x', 'butter'], title: `${first} couldn’t take this request`, sub: 'Your payment hold was released in full. Other psychologists who fit are a tap away.' },
    expired: { mark: ['clock', 'butter'], title: 'This request expired', sub: `${first} didn’t reply in time. Your payment hold was released in full.` },
  }[s.status];
  return (
    <div className="flex flex-col items-center gap-3 text-center lg:flex-row lg:items-center lg:gap-8 lg:text-left">
      <SuccessMark size={104} icon={cfg.mark[0]} tone={cfg.mark[1]} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Overline tone="brand">{s.statusInfo.label}</Overline>
        <h1 className="t-h1 text-primary lg:t-display-l">{cfg.title}</h1>
        <p className="t-body text-secondary lg:t-body-l">{cfg.sub}</p>
      </div>
    </div>
  );
}

function PrepNote({ s }) {
  return (
    <Card className="flex flex-col gap-2.5 p-4">
      <Overline>Note for {s.psych.first}</Overline>
      {s.prepNote ? (
        <p className="rounded-md bg-subtle p-3 t-body text-primary">“{s.prepNote}”</p>
      ) : (
        <p className="t-caption text-tertiary">No note was added with this booking request.</p>
      )}
      <p className="t-caption text-tertiary">Sent with your request · only {s.psych.first} sees this.</p>
    </Card>
  );
}

function Proposal({ s }) {
  const toast = useToast();
  const yes = useMutation(() => api.client.respondProposal({ id: s.id, accept: true }));
  const no = useMutation(() => api.client.respondProposal({ id: s.id, accept: false }));
  return (
    <div className="flex flex-col gap-4 rounded-xl border-2 border-accent bg-accent-subtle p-5">
      <Overline tone="accent">{s.psych.first} suggested</Overline>
      <p className="t-h3 text-primary">{whenLabel(s.proposal.start)}</p>
      <p className="t-caption text-secondary">You asked for {whenLabel(s.start)}. Accept to confirm the new time, or decline to withdraw — your hold is released in full.</p>
      <FormError error={yes.error || no.error} />
      <div className="flex flex-col gap-2.5 lg:flex-row">
        <Button
          loading={yes.loading}
          disabled={no.loading}
          onClick={async () => {
            try {
              await yes.run();
              toast.success('New time confirmed.');
            } catch {
              /* shown */
            }
          }}
        >
          Accept new time
        </Button>
        <Button
          variant="secondary"
          loading={no.loading}
          disabled={yes.loading}
          onClick={async () => {
            try {
              await no.run();
              toast.success('Request withdrawn · hold released.');
            } catch {
              /* shown */
            }
          }}
        >
          Decline
        </Button>
      </div>
    </div>
  );
}

export function SessionView({ variant = 'detail' }) {
  const { id, sessionId } = useParams();
  const sid = id || sessionId;
  const navigate = useNavigate();
  const toast = useToast();
  useTick(20000);
  const q = useQuery(() => api.client.session(sid), [sid]);
  const s = q.data;
  const [moving, setMoving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const message = useMessagePsych();

  if (!s) {
    return (
      <ClientShell active="Sessions">
        <MobileTopBar title="Session" />
        <main className="mx-auto max-w-app px-5 py-6 lg:px-12">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={3} cols="lg:grid-cols-3" />}</main>
      </ClientShell>
    );
  }

  const inPerson = s.mode === 'In-person';
  const upcoming = ['requested', 'confirmed'].includes(s.status) && s.end > now() - 1;
  const joinLabel = s.canJoin ? 'Join session' : s.status === 'confirmed' && !inPerson ? `Room opens ${until(s.start - 10 * 60000)}` : null;
  const msg = () => message(s.psych.id);

  const actions = (
    <>
      {s.status === 'confirmed' && !inPerson && (
        <Button iconLeft="video" to={`/room/${s.id}`} disabled={!s.canJoin}>
          {joinLabel}
        </Button>
      )}
      {upcoming && s.reschedule?.ok && (
        <Button variant="secondary" iconLeft="repeat" onClick={() => setMoving(true)}>
          {s.status === 'requested' ? 'Change requested time' : 'Reschedule'}
        </Button>
      )}
      {s.status === 'confirmed' && <AddToCalendar s={s} size="L" />}
      <Button variant="secondary" iconLeft="message" onClick={msg}>
        Message {s.psych.first}
      </Button>
      {upcoming && (
        <Button variant="ghost" onClick={() => setCancelling(true)}>
          {s.status === 'requested' ? 'Withdraw request' : 'Cancel session'}
        </Button>
      )}
      {['declined', 'expired', 'cancelled'].includes(s.status) && (
        <>
          <Button to={`/book/${s.psych.id}`} icon="arrow-right">
            Book {s.psych.first} again
          </Button>
          <Button variant="secondary" to="/matches">
            See other matches
          </Button>
        </>
      )}
      {s.status === 'completed' && !s.checkinDone && (
        <Button to={`/check-in/${s.id}`} iconLeft="heart">
          1-minute fit check-in
        </Button>
      )}
      {s.status === 'completed' && (
        <Button variant="secondary" to={`/book/${s.psych.id}`}>
          Book next session
        </Button>
      )}
    </>
  );

  const details = (
    <Card className="flex flex-col gap-2.5 p-5">
      <Overline>Details</Overline>
      <KeyValue k="With" v={`${s.psych.name} · ${s.psych.role}`} />
      <KeyValue k="When" v={`${whenLabel(s.start)} · 50 min`} />
      <KeyValue k="Mode" v={s.mode} />
      <KeyValue k="Plan" v={s.plan.label} />
      {s.payment && <KeyValue k="Payment" v={`${inr(s.payment.amount)} · ${s.payment.status === 'held' ? 'held, not charged' : s.payment.status === 'released' ? 'hold released' : s.payment.status.replace('_', ' ')}`} />}
      {s.payment && s.payment.status !== 'held' && (
        <button type="button" onClick={() => navigate(`/receipts/${s.payment.id}`)} className="mt-1 flex w-fit items-center gap-1.5 t-label-s text-brand">
          <Icon name="file" size={14} /> View receipt
        </button>
      )}
      {upcoming && s.cancelTerms && <p className="mt-1 rounded-md bg-subtle p-2.5 t-caption text-secondary">{s.cancelTerms.late ? `Inside the ${s.psych.policy?.reschedule ?? 24} h window: ${s.cancelTerms.text}` : `Free to cancel or reschedule until ${dayLabel(s.start - (s.psych.policy?.reschedule ?? 24) * 3600000)}, ${time(s.start)}.`}</p>}
    </Card>
  );
  const history = (
    <Card className="flex flex-col gap-2.5 p-5">
      <Overline>Timeline</Overline>
      {[...(s.history || [])].reverse().map((h, i) => (
        <div key={i} className="flex gap-3">
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${i ? 'bg-track' : 'bg-brand'}`} />
          <span className="flex-1 t-caption text-secondary">{h.text}</span>
          <span className="t-caption text-tertiary">{ago(h.at)}</span>
        </div>
      ))}
    </Card>
  );
  const tips = inPerson ? (
    <Tips title="Tips for the day" items={[['file', 'Show your booking number at reception'], ['clock', 'Arrive 5 minutes early'], ['phone', 'Running late? Message or call the clinic']]} />
  ) : (
    <Tips
      title="Tips for your session"
      items={[
        ['play', `Watch ${s.psych.first}’s intro again`, () => navigate(`/psychologist/${s.psych.id}`)],
        ['message', 'Share what you’d like to talk about (optional)'],
        ['mic', 'Test your camera & mic — the room has a check', s.canJoin ? () => navigate(`/room/${s.id}`) : undefined],
      ]}
    />
  );

  return (
    <ClientShell active="Sessions">
      <MobileTopBar title={variant === 'booked' ? '' : 'Session'} onBack={variant === 'booked' ? () => navigate('/home') : undefined} />
      {variant === 'booked' && <Glow tone="b" dark={false} className="hidden lg:block -left-48 -top-48 h-[700px] w-[700px]" />}
      <main className="relative mx-auto flex max-w-app flex-col gap-5 px-5 pb-8 pt-4 lg:gap-7 lg:px-12 lg:pb-12 lg:pt-8">
        <Header s={s} variant={variant} />
        {s.status === 'confirmed' && s.end < now() && <Alert tone="info">This session has ended. {s.psych.first} will mark it complete — then you can share a fit check-in.</Alert>}
        {s.status === 'requested' && s.proposal && <Proposal s={s} />}
        {s.status === 'confirmed' && inPerson && s.no && <BookingNumber no={s.no} />}
        <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
          <div className="flex flex-col gap-5 lg:gap-6">
            <Ticket s={s} line={s.status === 'confirmed' ? `${s.payment?.amount ? `Paid ${inr(s.payment.amount)}` : s.plan.label} · cancel free up to ${s.psych.policy?.reschedule ?? 24} h before` : s.statusInfo.label} />
            {details}
          </div>
          <div className="flex flex-col gap-5 lg:gap-6">
            {s.status === 'confirmed' && inPerson ? <MapCard clinic={s.psych.share?.address === false ? null : s.psych.clinic} wide /> : upcoming ? <PrepNote s={s} /> : history}
            {s.status === 'confirmed' && inPerson && <ContactCard s={s} onMessage={msg} />}
          </div>
          <div className="flex flex-col gap-5 lg:gap-6">
            {s.status === 'confirmed' && inPerson && <PrepNote s={s} />}
            {upcoming ? tips : null}
            {upcoming && history}
          </div>
        </div>
        <div className="hidden flex-wrap gap-3 lg:flex">
          {variant === 'booked' && (
            <Button icon="arrow-right" to="/home">
              Go to home
            </Button>
          )}
          {actions}
        </div>
      </main>
      <BottomBar>
        {variant === 'booked' ? (
          <>
            <Button full to="/home">
              Go to home
            </Button>
            <Button full variant="ghost" size="M" iconLeft="message" onClick={msg}>
              Message {s.psych.first}
            </Button>
          </>
        ) : s.status === 'confirmed' && !inPerson ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Button iconLeft="video" to={`/room/${s.id}`} disabled={!s.canJoin} className="px-3">
              {s.canJoin ? 'Join' : 'Join soon'}
            </Button>
            {s.reschedule?.ok ? (
              <Button variant="secondary" onClick={() => setMoving(true)} className="px-3">
                Reschedule
              </Button>
            ) : (
              <Button variant="secondary" onClick={msg} className="px-3">
                Message
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">{actions}</div>
        )}
        {variant !== 'booked' && upcoming && s.status === 'confirmed' && (
          <div className="flex justify-center gap-5">
            <AddToCalendar s={s} variant="ghost" />
            <button type="button" className="t-label text-danger" onClick={() => setCancelling(true)}>
              Cancel session
            </button>
          </div>
        )}
      </BottomBar>

      <SlotSheet
        open={moving}
        onClose={() => setMoving(false)}
        title={s.status === 'requested' ? 'Pick a different time' : 'Reschedule session'}
        subtitle={`Currently ${whenLabel(s.start)} · ${s.mode}. ${s.psych.first} is notified straight away.`}
        psychId={s.psych.id}
        role="client"
        session={s}
        confirmLabel="Move to"
        onPick={async (slot) => {
          await api.client.reschedule({ id: s.id, start: slot.start });
          toast.success(`Moved to ${whenLabel(slot.start)}.`);
        }}
      />
      <CancelDialog open={cancelling} onClose={() => setCancelling(false)} s={s} role="client" />
    </ClientShell>
  );
}

export default function SessionDetail() {
  return <SessionView variant="detail" />;
}
