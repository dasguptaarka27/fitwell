import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Sheet from '../../components/ui/Sheet';
import StatTile from '../../components/ui/StatTile';
import { Stepper } from '../../components/ui/Controls';
import { TextArea } from '../../components/ui/Input';
import { SourceBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Media';
import { Card, IconBox, Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, FormError, Alert } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { PracticeShell } from '../../components/layout/Shells';
import { MobileTopBar, TopBarAction, TabBar } from '../../components/layout/MobileChrome';
import PracticeSessionSheet, { useMessageClient } from '../../components/session/PracticeSessionSheet';
import { STATUS_TAG } from '../client/Receipt';
import { api, inr, now } from '../../api';
import { useMutation, useQuery } from '../../lib/hooks';
import { dateShort, when as whenLabel, monShort, monthLabel, ago } from '../../lib/dates';

function CustomPackage({ c, compact }) {
  const toast = useToast();
  const [sessions, setSessions] = useState(6);
  const [each, setEach] = useState(Math.round(c.price * 0.9));
  const [months, setMonths] = useState(3);
  const send = useMutation(() => api.practice.sendOffer({ clientId: c.id, sessions, each, months }));
  const withdraw = useMutation(() => api.practice.withdrawOffer({ id: c.offer.id }));
  const total = sessions * each;
  const saves = sessions * c.price - total;
  const first = c.name.split(' ')[0];
  const live = c.status === 'active';
  if (c.offer?.status === 'sent') {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-brand bg-brand-subtle p-4 lg:p-6">
        <Overline tone="brand">Package offer sent · {ago(c.offer.at)}</Overline>
        <p className="t-title text-primary">
          {c.offer.sessions} sessions at {inr(c.offer.each)} each · {inr(c.offer.sessions * c.offer.each)}
        </p>
        <p className="t-caption text-secondary">Waiting for {first} to accept. It appears in their Sessions → Offers.</p>
        <FormError error={withdraw.error} />
        <Button
          size="M"
          variant="secondary"
          className="w-fit"
          loading={withdraw.loading}
          onClick={async () => {
            try {
              await withdraw.run();
              toast.success('Offer withdrawn.');
            } catch {
              /* shown */
            }
          }}
        >
          Withdraw offer
        </Button>
      </div>
    );
  }
  return (
    <div className={`flex flex-col gap-4 rounded-xl border border-brand bg-brand-subtle p-4 lg:p-6 ${live ? '' : 'opacity-60'}`}>
      <div className="flex items-center gap-2.5">
        <Icon name="sparkles" size={18} className="text-icon-brand" />
        <Overline tone="brand" className="flex-1">
          Custom package{compact ? ` · only for ${first}` : ''}
        </Overline>
        {!compact && <Tag>Only for {first}</Tag>}
      </div>
      {c.offer && <p className="t-caption text-secondary">Last offer {c.offer.status} · {dateShort(c.offer.respondedAt || c.offer.at)}</p>}
      <p className="t-title text-primary lg:t-h3">Offer {compact ? 'a package' : `${first} a package`} that fits how they come</p>
      <div className="grid grid-cols-3 gap-2.5 lg:gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="t-label-s text-secondary">Sessions</span>
          <Stepper value={sessions} onChange={setSessions} min={2} max={12} emphasis className="justify-between bg-surface" />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="t-label-s text-secondary">{compact ? 'Per session' : 'Price per session'}</span>
          <span className={`flex h-[46px] items-center gap-1 rounded-md border bg-surface px-3 ${each > c.price || each < 300 ? 'border-danger' : 'border-default'}`}>
            <span className="t-body-strong text-primary">₹</span>
            <input inputMode="numeric" value={each ? each.toLocaleString('en-IN') : ''} onChange={(e) => setEach(Number(e.target.value.replace(/\D/g, '')) || 0)} className="min-w-0 flex-1 bg-transparent t-body-strong text-primary outline-none" aria-label="Price per session" />
          </span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="t-label-s text-secondary">{compact ? 'Valid' : 'Valid for'}</span>
          <span className="relative">
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="h-[46px] w-full appearance-none rounded-md border border-default bg-surface pl-3 pr-8 t-body-strong text-primary">
              {[2, 3, 4, 6].map((m) => (
                <option key={m} value={m}>
                  {m} {compact ? 'mo' : 'months'}
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-icon-secondary" />
          </span>
        </label>
      </div>
      <div className="flex flex-col gap-1 rounded-lg bg-surface p-3 lg:flex-row lg:items-center lg:gap-4 lg:p-4">
        <div className="flex-1">
          <p className="t-body-strong text-primary">
            {first} pays {inr(total)} upfront{compact && saves > 0 ? ` · saves ${inr(saves)}` : ''}
          </p>
          <p className="t-caption text-secondary">{compact ? 'Fitwell commission: ₹0 · payment processing is separate' : `${saves > 0 ? `Saves them ${inr(saves)} vs ${sessions} single sessions` : 'No saving vs single sessions'} · unused sessions refunded pro-rata`}</p>
        </div>
        {!compact && (
          <div className="text-right">
            <p className="t-body-strong text-brand">Fitwell commission: ₹0</p>
            <p className="t-caption text-tertiary">No commission on this client session</p>
          </div>
        )}
      </div>
      <FormError error={send.error} />
      {!live && <p className="t-caption text-secondary">You can offer packages once {first} is an active client.</p>}
      <div className="flex flex-col gap-2.5 lg:flex-row">
        <Button
          size="M"
          icon="arrow-right"
          full={compact}
          loading={send.loading}
          disabled={!live || !each}
          onClick={async () => {
            try {
              await send.run();
              toast.success(`Offer sent — ${first} will see it in Sessions.`);
            } catch {
              /* shown */
            }
          }}
        >
          Send offer to {first}
        </Button>
      </div>
    </div>
  );
}

function NotesSheet({ open, onClose, c }) {
  const toast = useToast();
  const [notes, setNotes] = useState(c.notes);
  useEffect(() => setNotes(c.notes), [c.notes, open]);
  const m = useMutation(() => api.practice.saveClientNotes({ clientId: c.id, notes }));
  return (
    <Sheet
      open={open}
      onClose={() => !m.loading && onClose()}
      width="lg:w-[600px]"
      title={
        <div className="flex items-center gap-2">
          <Icon name="lock" size={16} className="text-icon-brand" />
          <p className="t-h2 text-primary">Private notes · {c.name}</p>
        </div>
      }
      footer={
        <div className="flex items-center gap-3">
          <span className="flex-1 t-caption text-tertiary">Only you can see these. Never shared with the client or Fitwell staff.</span>
          <Button
            loading={m.loading}
            disabled={notes === c.notes}
            onClick={async () => {
              try {
                await m.run();
                toast.success('Notes saved.');
                onClose();
              } catch {
                /* shown */
              }
            }}
          >
            Save
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <TextArea value={notes} onChange={setNotes} rows={10} placeholder="Themes, goals, things to follow up…" label="Private notes" />
        <FormError error={m.error} />
      </div>
    </Sheet>
  );
}

function Sessions({ c, compact, onOpen }) {
  const list = [...c.sessions].reverse().slice(0, compact ? 4 : 8);
  return (
    <Card className="flex flex-col gap-3.5 p-4 lg:gap-4 lg:p-6">
      <Overline tone="brand">Sessions</Overline>
      {!list.length && <p className="t-caption text-tertiary">No sessions yet.</p>}
      {list.map((s) => (
        <button key={s.id} type="button" onClick={() => onOpen(s)} className="flex items-start gap-3.5 text-left">
          <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${s.status === 'completed' ? 'bg-brand' : s.status === 'confirmed' ? 'bg-accent' : 'bg-track'}`} />
          <div className="min-w-0 flex-1">
            <p className="t-body-strong text-primary">
              {compact ? dateShort(s.start) : whenLabel(s.start)}
              {s.index ? ` · Session ${s.index}` : ''}
            </p>
            {!compact && (
              <p className="t-caption text-secondary">
                {s.mode} · {s.plan.label.toLowerCase()}
                {s.checkinDone ? ' · fit check-in received' : ''}
                {s.prepNote ? ' · has a note for you' : ''}
              </p>
            )}
          </div>
          <Tag tone={s.statusInfo.tone}>{s.statusInfo.label}</Tag>
        </button>
      ))}
    </Card>
  );
}

function Invoices({ c, compact }) {
  return (
    <Card className="flex flex-col gap-1 p-4 lg:gap-3.5 lg:p-6">
      <div className="flex items-center pb-2 lg:pb-0">
        <Overline tone="brand" className="flex-1">
          Billing & invoices
        </Overline>
        <Link to="/practice/earnings?tab=All invoices" className="t-label-s text-brand">
          View all
        </Link>
      </div>
      {!c.invoices.length && <p className="t-caption text-tertiary">Invoices are issued automatically when a payment is captured.</p>}
      {c.invoices.slice(0, 5).map((inv) => {
        const [label, tone] = STATUS_TAG[inv.status] || [inv.status, 'neutral'];
        const body = (
          <>
            {compact ? (
              <Icon name="file" size={18} className="text-icon-brand" />
            ) : (
              <IconBox tone="subtle" size="h-9 w-9">
                <Icon name="file" size={18} className="text-icon-brand" />
              </IconBox>
            )}
            <div className="min-w-0 flex-1">
              <p className="t-label text-primary">{inv.no || 'Payment on hold'}</p>
              <p className="t-caption text-secondary">
                {dateShort(inv.at)} · {inv.kind === 'package' ? 'Package' : 'Session'} · {inv.method}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="t-body-strong text-primary">{inr(inv.amount)}</span>
              {!compact && <Tag tone={tone}>{label}</Tag>}
            </div>
          </>
        );
        return inv.no ? (
          <Link key={inv.id} to={`/practice/earnings/invoice/${inv.no}`} className="flex items-center gap-3 border-t border-subtle py-3 hover:bg-brand-muted">
            {body}
          </Link>
        ) : (
          <div key={inv.id} className="flex items-center gap-3 border-t border-subtle py-3">
            {body}
          </div>
        );
      })}
      {!compact && c.invoices.length > 0 && (
        <p className="rounded-lg bg-subtle p-3 t-caption text-secondary">
          Paid {inr(c.paid)} · client commission {inr(c.fees)}
        </p>
      )}
    </Card>
  );
}

function Shared({ c, compact }) {
  const sh = c.shared;
  return (
    <Card className="flex flex-col gap-2.5 p-4 lg:gap-3 lg:p-6">
      <Overline>{compact ? `What ${c.name.split(' ')[0]} shared` : `What ${c.name.split(' ')[0]} shared when they requested`}</Overline>
      {!sh ? (
        <p className="t-caption text-tertiary">{c.source === 'referral' ? 'Your referral — they joined through your invite, so there’s no request form.' : 'Nothing shared yet.'}</p>
      ) : (
        [
          ['Help with', sh.helpWith],
          ['What matters most', sh.mattered],
          ['Budget per session', sh.budget ? `${inr(sh.budget[0])} – ${inr(sh.budget[1])}` : '—'],
          ['How often', sh.frequency || '—'],
        ]
          .filter(([k]) => !compact || k !== 'What matters most')
          .map(([k, v]) => (
            <div key={k}>
              <p className="t-caption text-tertiary">{k}</p>
              <p className="t-body-strong text-primary">{v}</p>
            </div>
          ))
      )}
      {c.sharedCheckins.map((ci) => (
        <div key={ci.id} className="mt-1 rounded-lg bg-lilac p-3">
          <p className="t-label-s text-primary">
            Fit check-in · {dateShort(ci.at)} · felt understood {ci.understood}/5 · matched: {ci.matched}
          </p>
          {ci.note && <p className="t-caption text-secondary">“{ci.note}”</p>}
        </div>
      ))}
    </Card>
  );
}

/** P8b Client detail — plan/billing KPIs, sessions, custom package offer, invoices, what they shared. */
export default function ClientDetail() {
  const { id } = useParams();
  const q = useQuery(() => api.practice.client(id), [id]);
  const [openSession, setOpenSession] = useState(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const message = useMessageClient();
  const c = q.data;
  if (!c) {
    return (
      <PracticeShell mobileTopBar={<MobileTopBar title="Client" />}>
        {q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={4} cols="lg:grid-cols-4" />}
        <TabBar variant="practice" />
      </PracticeShell>
    );
  }
  const first = c.name.split(' ')[0];
  const next = c.sessions.find((s) => ['confirmed', 'requested'].includes(s.status) && s.end > now());
  const plan = c.pkg ? `${c.pkg.sessions}-pack` : 'Single';
  const kpis = [
    { tone: 'dark', label: 'Plan', value: plan, caption: c.pkg ? `${c.pkg.left} of ${c.pkg.sessions} left · ${inr(c.pkg.each)} each` : `${inr(c.price)} per session${c.regular ? ` · every ${c.regular.every === 7 ? 'week' : c.regular.every === 14 ? '2 weeks' : 'month'}` : ''}`, icon: 'repeat' },
    { tone: 'light', label: monthLabel(now()).split(' ')[0], value: `${c.monthSessions.length} session${c.monthSessions.length === 1 ? '' : 's'}`, caption: next ? `Next ${dateShort(next.start)}` : 'Nothing booked', icon: 'calendar' },
    { tone: 'lilac', label: 'Paid so far', value: inr(c.paid), caption: `${c.invoices.filter((x) => x.no).length} invoices`, icon: 'wallet' },
    { tone: 'butter', label: 'Client commission', value: inr(c.fees), caption: 'No commission on this session — included in your subscription', icon: 'info' },
  ];
  const actions = (
    <div className="flex flex-wrap gap-2.5">
      <Button variant="secondary" size="M" iconLeft="message" onClick={() => message(c.id)}>
        Message
      </Button>
      {next && (
        <Button variant="secondary" size="M" onClick={() => setOpenSession(next.id)}>
          {next.status === 'requested' ? 'Review request' : 'Next session'}
        </Button>
      )}
      <Button size="M" iconLeft="lock" onClick={() => setNotesOpen(true)}>
        Private notes
      </Button>
    </div>
  );
  return (
    <PracticeShell mobileTopBar={<MobileTopBar title="Client" right={<TopBarAction onClick={() => message(c.id)}>Message</TopBarAction>} />}>
      {c.status === 'ended' && <Alert tone="info" title={`${first} has moved on`}>You can still see their history and invoices. They can book you again anytime.</Alert>}
      {c.status === 'pending' && <Alert tone="warning" title={`${first} has a request waiting`} action={<Button size="M" to={`/practice/requests/${next?.id || ''}`}>Review</Button>}>Accept, suggest another time or decline.</Alert>}
      {/* Mobile */}
      <div className="flex flex-col gap-5 lg:hidden">
        <div className="flex items-center gap-3.5">
          <Avatar name={c.face} label={c.name} size="L" />
          <div className="flex flex-col gap-1.5">
            <h1 className="t-h2 text-primary">{c.name}</h1>
            {c.meta && <p className="t-caption text-secondary">{c.meta}</p>}
            <span className="flex gap-1.5">
              <SourceBadge type={c.source} />
              <Tag tone="lilac">{c.mode}</Tag>
            </span>
          </div>
        </div>
        {actions}
        <div className="grid grid-cols-2 gap-3">
          {kpis.map((k) => (
            <StatTile key={k.label} {...k} compact />
          ))}
        </div>
        <Sessions c={c} compact onOpen={(s) => setOpenSession(s.id)} />
        <Invoices c={c} compact />
        <CustomPackage c={c} compact />
        <Shared c={c} compact />
      </div>
      <TabBar variant="practice" />

      {/* Desktop */}
      <div className="hidden flex-col gap-6 lg:flex">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 t-label">
          <Icon name="chevron-left" size={16} className="text-icon-secondary" />
          <Link to="/practice/clients" className="text-secondary hover:text-primary">
            Clients
          </Link>
          <span className="text-tertiary">/</span>
          <span className="text-primary">{c.name}</span>
        </nav>
        <div className="flex items-center gap-5">
          <Avatar name={c.face} label={c.name} size="XL" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h1 className="t-h1 text-primary">{c.fullName || c.name}</h1>
            {c.meta && <p className="t-body text-secondary">{c.meta}</p>}
            <span className="flex gap-1.5">
              <SourceBadge type={c.source}>{c.source === 'referral' ? 'Your referral' : 'Platform-sourced'}</SourceBadge>
              <Tag tone="lilac">{c.mode}</Tag>
              <Tag>Client since {monShort(c.since)} {new Date(c.since).getFullYear()}</Tag>
            </span>
          </div>
          {actions}
        </div>
        <div className="grid grid-cols-4 gap-4">
          {kpis.map((k) => (
            <StatTile key={k.label} {...k} compact />
          ))}
        </div>
        <div className="flex gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <Sessions c={c} onOpen={(s) => setOpenSession(s.id)} />
            <CustomPackage c={c} />
          </div>
          <div className="flex w-[400px] shrink-0 flex-col gap-6">
            <Invoices c={c} />
            <Shared c={c} />
          </div>
        </div>
      </div>
      <PracticeSessionSheet sessionId={openSession} onClose={() => setOpenSession(null)} />
      <NotesSheet open={notesOpen} onClose={() => setNotesOpen(false)} c={c} />
    </PracticeShell>
  );
}
