import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import { Segmented } from '../../components/ui/Controls';
import { SourceBadge, VerifyBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Media';
import { Overline } from '../../components/ui/Surface';
import { SkeletonCard, ErrorState, EmptyState, FormError, Alert } from '../../components/ui/States';
import { ConfirmDialog } from '../../components/ui/Dialogs';
import { useToast } from '../../components/ui/Toast';
import { PracticeShell, PageHeader } from '../../components/layout/Shells';
import { MobileTopBar, TopBarAction, BottomBar } from '../../components/layout/MobileChrome';
import { SlotSheet } from '../../components/session/SessionParts';
import { useMessageClient } from '../../components/session/PracticeSessionSheet';
import { api, inr } from '../../api';
import { useMutation, useQuery } from '../../lib/hooks';
import { ago, dow, dayNum, when as whenLabel } from '../../lib/dates';

function Detail({ r, actions }) {
  const facts = [
    ['Looking for help with', r.request?.helpWith || 'Not shared', 'bg-surface border border-subtle'],
    ['How they’ll pay', r.pay, 'bg-accent-subtle'],
    ['Session mode', r.modeLine, 'bg-surface border border-subtle'],
    ['What mattered most', r.request?.mattered || 'Not shared', 'bg-lilac'],
  ];
  const pending = r.status === 'requested';
  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <div className="flex items-center gap-4">
        <Avatar name={r.face} label={r.name} size="L" className="lg:hidden" />
        <Avatar name={r.face} label={r.name} size="XL" className="hidden lg:inline-flex" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 className="t-h2 text-primary lg:t-h1">{r.headline}</h2>
          <p className="t-caption text-tertiary">
            Requested {ago(r.requestedAt)}
            {r.request?.watched ? ` · ${r.request.watched}` : ''}
          </p>
          <SourceBadge type={r.source} className="w-fit">
            {r.source === 'referral' ? 'Your referral' : 'Platform-sourced'}
          </SourceBadge>
        </div>
      </div>
      {r.request?.why?.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl bg-brand-muted p-5">
          <Overline tone="brand">Why you matched</Overline>
          <div className="flex flex-wrap gap-2">
            {r.request.why.map((w) => (
              <span key={w} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-surface py-1.5 pl-2 pr-3 t-label-s text-primary">
                <Icon name="check" size={14} className="text-icon-brand" />
                {w}
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {facts.map(([k, v, cls]) => (
          <div key={k} className={`flex flex-col gap-1.5 rounded-lg p-4 ${cls}`}>
            <Overline>{k}</Overline>
            <p className="t-body-strong text-primary">{v}</p>
          </div>
        ))}
      </div>
      {r.prepNote && (
        <div className="flex flex-col gap-1 rounded-lg border border-subtle p-4">
          <Overline>Their note</Overline>
          <p className="t-body text-primary">“{r.prepNote}”</p>
        </div>
      )}
      <div className="flex items-center gap-3 rounded-lg bg-inverse p-4">
        <span className="flex flex-col items-center rounded-md bg-accent px-3 py-1.5">
          <span className="t-overline text-primary">{dow(r.start).toUpperCase()}</span>
          <span className="t-num-m text-primary">{dayNum(r.start)}</span>
        </span>
        <div className="min-w-0 flex-1">
          <Overline tone="on-dark">{r.status === 'requested' ? 'First session' : 'Session'}</Overline>
          <p className="t-body-strong text-on-brand">
            {whenLabel(r.start)} · {r.mode}
          </p>
        </div>
        {pending && (r.clash ? <VerifyBadge type="pending">Clashes</VerifyBadge> : r.outside ? <VerifyBadge type="self-reported">Outside your hours</VerifyBadge> : <VerifyBadge>No clash</VerifyBadge>)}
      </div>
      {pending && r.clash && <Alert tone="warning" title="This time clashes with something in your calendar">Suggest another time, or move the other booking first.</Alert>}
      {pending && r.proposal && (
        <Alert tone="info" title={`You suggested ${whenLabel(r.proposal.start)}`}>
          Waiting for {r.client.first} to accept or decline. Their payment stays on hold.
        </Alert>
      )}
      <div className="flex items-center gap-2.5 rounded-md bg-butter p-3">
        <Icon name="info" size={16} className="text-icon-primary" />
        <p className="t-caption text-primary">{r.fee}</p>
      </div>
      {!pending && (
        <div className={`flex items-center gap-2.5 rounded-lg p-4 ${r.status === 'confirmed' || r.status === 'completed' ? 'bg-brand-subtle' : 'bg-subtle'}`} role="status">
          <Icon name={r.status === 'confirmed' || r.status === 'completed' ? 'check' : 'x'} size={18} className="text-icon-brand" />
          <p className="t-body-strong text-primary">
            {r.status === 'confirmed' || r.status === 'completed'
              ? `Accepted — ${r.client.first} has booking ${r.no}.`
              : r.status === 'expired'
                ? 'Expired without a reply — the client’s hold was released.'
                : r.status === 'cancelled'
                  ? 'Withdrawn by the client.'
                  : 'Declined — they’ll see other matches, never your reason.'}
          </p>
        </div>
      )}
      {actions}
    </div>
  );
}

/** P6 Client requests — accept, suggest another time or decline; commission terms shown before you accept. */
export default function Requests() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const q = useQuery(() => api.practice.requests(), []);
  const [tab, setTab] = useState('New');
  const [suggesting, setSuggesting] = useState(false);
  const [declining, setDeclining] = useState(false);
  const accept = useMutation((rid) => api.practice.accept({ id: rid }));
  const message = useMessageClient();
  const data = q.data;
  const lists = data ? { New: data.new, Accepted: data.accepted, Declined: data.declined } : { New: [], Accepted: [], Declined: [] };
  const all = [...lists.New, ...lists.Accepted, ...lists.Declined];
  const list = lists[tab];
  const current = (id && all.find((r) => r.id === id)) || list[0];

  // Opening a request from a link shows it in its own tab.
  useEffect(() => {
    if (!id || !data) return;
    const t = Object.keys(lists).find((k) => lists[k].some((r) => r.id === id));
    if (t && t !== tab) setTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, data]);
  useEffect(() => {
    if (current && current.status === 'requested' && !current.seenByPsych) api.practice.markSeen({ id: current.id }).catch(() => {});
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (r) => navigate(`/practice/requests/${r.id}`, { replace: true });
  const idx = current ? list.findIndex((r) => r.id === current.id) : -1;
  const next = () => list.length && select(list[(idx + 1) % list.length]);
  const doAccept = async () => {
    try {
      const r = await accept.run(current.id);
      toast.success(`Accepted · ${r.client.first} has booking ${r.no}.`);
      const rest = lists.New.filter((x) => x.id !== current.id);
      if (rest[0]) select(rest[0]);
    } catch {
      /* shown in detail */
    }
  };
  const pending = current?.status === 'requested';
  const blocked = pending && !!current.proposal;
  const actions = pending && (
    <>
      <FormError error={accept.error} />
      <div className="hidden flex-wrap gap-3 lg:flex">
        <Button onClick={doAccept} loading={accept.loading} loadingText="Accepting…" disabled={blocked || current.clash}>
          Accept & confirm slot
        </Button>
        <Button variant="secondary" onClick={() => setSuggesting(true)} disabled={accept.loading}>
          {current.proposal ? 'Suggest a different time' : 'Suggest another time'}
        </Button>
        <Button variant="secondary" iconLeft="message" onClick={() => message(current.client.id)}>
          Message
        </Button>
        <Button variant="ghost" onClick={() => setDeclining(true)} disabled={accept.loading}>
          Decline
        </Button>
      </div>
    </>
  );

  const tabs = (
    <Segmented
      options={[
        { value: 'New', label: `New (${lists.New.length})` },
        { value: 'Accepted', label: 'Accepted' },
        { value: 'Declined', label: 'Declined' },
      ]}
      value={tab}
      onChange={(v) => {
        setTab(v);
        navigate('/practice/requests', { replace: true });
      }}
    />
  );
  const emptyNew = (
    <EmptyState
      icon="inbox"
      title={tab === 'New' ? 'No new requests' : `Nothing ${tab.toLowerCase()} yet`}
      body={tab === 'New' ? 'New clients’ requests arrive here with why they matched with you. Every client session is commission-free on your plan.' : 'Requests you handle appear here for 30 days.'}
      action={tab === 'New' ? <Button size="M" variant="secondary" to="/practice/calendar">Check my availability</Button> : null}
    />
  );

  return (
    <PracticeShell
      mobileTopBar={
        <MobileTopBar
          title={current && list.length ? `Request · ${idx + 1} of ${list.length}` : 'Requests'}
          onBack={() => navigate('/practice/dashboard')}
          right={list.length > 1 ? <TopBarAction onClick={next}>Next</TopBarAction> : null}
        />
      }
    >
      <PageHeader className="hidden lg:flex" title="Client requests" subtitle="Every request arrives with why the client matched with you. Payments are held until you accept." actions={<Button variant="secondary" size="M" iconLeft="settings" to="/practice/onboarding/availability">Request settings</Button>} />
      {!data ? (
        q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <div className="grid gap-4 lg:grid-cols-[360px_1fr]"><SkeletonCard /><SkeletonCard lines={6} /></div>
      ) : (
        <>
          {/* Mobile */}
          <div className="flex flex-col gap-4 lg:hidden">
            {tabs}
            {current ? <Detail r={current} actions={pending && <FormError error={accept.error} />} /> : emptyNew}
          </div>
          {/* Desktop */}
          <div className="hidden gap-6 lg:flex">
            <div className="flex w-[360px] shrink-0 flex-col gap-3 self-start">
              {tabs}
              {list.length === 0 && <p className="p-4 t-body text-tertiary">Nothing here.</p>}
              {list.map((r) => {
                const sel = current && r.id === current.id;
                return (
                  <button key={r.id} type="button" onClick={() => select(r)} className={`flex flex-col gap-2 rounded-lg p-4 text-left ${sel ? 'border-2 border-brand bg-surface' : 'border border-subtle hover:bg-surface'}`}>
                    <span className="flex items-center gap-2.5">
                      <Avatar name={r.face} label={r.name} size="S" />
                      <span className="flex-1 t-body-strong text-primary">{r.name}</span>
                      {!r.seenByPsych && r.status === 'requested' && <span className="h-2 w-2 rounded-full bg-accent" aria-label="New" />}
                      <span className="t-caption text-tertiary">{ago(r.requestedAt)}</span>
                    </span>
                    <span className="t-label-s text-secondary">{r.summary}</span>
                    <span className="flex flex-wrap gap-1.5">
                      {r.tags.map((t) => (
                        <Tag key={t.label} tone={t.tone}>
                          {t.label}
                        </Tag>
                      ))}
                      {r.proposal && <Tag tone="butter">Time suggested</Tag>}
                      {r.clash && r.status === 'requested' && <Tag tone="butter">Clash</Tag>}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="min-w-0 flex-1 rounded-xl border border-subtle bg-surface p-8 shadow-e1">{current ? <Detail r={current} actions={actions} /> : emptyNew}</div>
          </div>
        </>
      )}
      {pending && (
        <BottomBar>
          <Button full onClick={doAccept} loading={accept.loading} loadingText="Accepting…" disabled={blocked || current.clash}>
            Accept & confirm slot
          </Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={() => setSuggesting(true)} className="px-3">
              Suggest time
            </Button>
            <Button variant="ghost" onClick={() => setDeclining(true)} className="px-3">
              Decline
            </Button>
          </div>
        </BottomBar>
      )}
      {current && (
        <SlotSheet
          open={suggesting}
          onClose={() => setSuggesting(false)}
          title={`Suggest another time to ${current.client.first}`}
          subtitle={`They asked for ${whenLabel(current.start)}. They’ll accept or decline your suggestion; the payment stays on hold until then.`}
          role="practitioner"
          session={current}
          confirmLabel="Suggest"
          onPick={async (slot) => {
            await api.practice.propose({ id: current.id, start: slot.start, mode: current.mode });
            toast.success(`Suggested ${whenLabel(slot.start)} to ${current.client.first}.`);
          }}
        />
      )}
      {current && (
        <ConfirmDialog
          open={declining}
          onClose={() => setDeclining(false)}
          title={`Decline ${current.client.first}’s request?`}
          body={`${current.client.first} gets their hold of ${inr(current.amount)} back in full and sees other matches. They never see your reason.`}
          reason="Private note for yourself (optional)"
          confirmLabel="Decline request"
          tone="danger"
          cancelLabel="Back"
          onConfirm={async (reason) => {
            await api.practice.decline({ id: current.id, reason });
            toast.success('Request declined · hold released.');
          }}
        />
      )}
    </PracticeShell>
  );
}
