import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Logo from '../../components/ui/Logo';
import { Avatar } from '../../components/ui/Media';
import { Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, EmptyState, Skeleton } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { PracticeShell, PageHeader } from '../../components/layout/Shells';
import { MobileTopBar, TopBarAction, BottomBar } from '../../components/layout/MobileChrome';
import { usePrint, STATUS_TAG } from '../client/Receipt';
import { api, inr, now } from '../../api';
import { useMutation, useQuery } from '../../lib/hooks';
import { dateLong, dateShort, monShort, ago } from '../../lib/dates';

function Totals({ v }) {
  return (
    <div className="flex flex-col gap-1.5 lg:items-end">
      {[
        ['Subtotal', inr(v.line.amount), false],
        v.creditUsed ? ['Fitwell credit', `– ${inr(v.creditUsed)}`, false] : null,
        ['GST (healthcare service)', 'Exempt', false],
        v.refunded ? ['Refunded', `– ${inr(v.refunded)}`, false] : null,
        ['Total paid', inr(v.total), true],
      ]
        .filter(Boolean)
        .map(([k, val, strong]) => (
          <div key={k} className="flex w-full justify-between gap-8 lg:w-[326px]">
            <span className={strong ? 't-body-strong text-primary' : 't-body text-secondary'}>{k}</span>
            <span className={strong ? 't-title text-brand' : 't-body text-primary'}>{val}</span>
          </div>
        ))}
    </div>
  );
}

function Statement({ v, compact }) {
  const rows = [
    ['Session fee', inr(v.total)],
    [`Client commission · ${Math.round(v.feeRate * 100)}%`, v.fee ? `– ${inr(v.fee)}` : '₹0'],
    ['Payment processing', `– ${inr(v.processing)}`],
    ['Net to you', inr(v.net), true],
  ];
  const why = 'No commission is deducted from client sessions. Your subscription covers Fitwell access.';
  return (
    <div className={`flex flex-col gap-3 rounded-xl bg-lilac ${compact ? 'p-4' : 'p-5'}`}>
      <div className="flex items-center gap-2">
        <Icon name="lock" size={compact ? 14 : 16} className="text-icon-brand" />
        <Overline tone="brand">{compact ? 'Your statement' : 'Your statement for this invoice'}</Overline>
      </div>
      {compact ? (
        rows.map(([k, val, strong]) => (
          <div key={k} className={`flex justify-between ${strong ? 'rounded-md bg-surface px-3 py-2.5' : ''}`}>
            <span className={strong ? 't-body-strong text-primary' : 't-body text-secondary'}>{strong ? `${k} · ${dateShort(v.payoutDate)}` : k}</span>
            <span className={strong ? 't-body-strong text-brand' : 't-body text-primary'}>{val}</span>
          </div>
        ))
      ) : (
        <div className="grid grid-cols-4 gap-3">
          {rows.map(([k, val, strong]) => (
            <div key={k} className="flex flex-col gap-1 rounded-lg bg-surface p-3.5">
              <span className="t-caption text-secondary">{k}</span>
              <span className={`t-title ${strong ? 'text-brand' : 'text-primary'}`}>{val}</span>
            </div>
          ))}
        </div>
      )}
      <p className="t-caption text-secondary">
        {v.status === 'refunded' ? 'Refunded — nothing is paid out for this invoice. ' : `Paid out ${v.payoutDate < now() ? 'on' : 'with your payout on'} ${dateShort(v.payoutDate)}${v.practitioner.bank ? ` to ••${v.practitioner.bank.last4}` : ''}. `}
        {why}
      </p>
    </div>
  );
}

/** P9b Client invoice — the client-facing invoice plus the practitioner's private statement for it. */
export default function Invoice() {
  const { no } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const print = usePrint();
  const [search, setSearch] = useState('');
  const list = useQuery(() => api.practice.clientInvoices({}), []);
  const q = useQuery(() => api.practice.invoice({ no }), [no], { enabled: !!no });
  const send = useMutation(() => api.practice.sendInvoice({ no }));
  const v = q.data;

  if (!no) {
    if (list.data?.length) return <Navigate to={`/practice/earnings/invoice/${list.data[0].no}`} replace />;
    return (
      <PracticeShell mobileTopBar={<MobileTopBar title="Invoices" />}>
        {list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : list.data ? <EmptyState icon="file" title="No invoices yet" body="Invoices are issued automatically when a payment is captured." /> : <PageSkeleton cards={2} />}
      </PracticeShell>
    );
  }

  const doSend = async () => {
    try {
      await send.run();
      toast.success(`Sent to ${v.client.name.split(' ')[0]} in Messages.`);
    } catch (e) {
      toast.error(e);
    }
  };
  const sentLabel = v?.sentAt ? `Sent ${ago(v.sentAt)}` : null;
  const groups = {};
  (list.data || [])
    .filter((x) => !search.trim() || x.name.toLowerCase().includes(search.toLowerCase()) || x.no.toLowerCase().includes(search.toLowerCase()))
    .forEach((x) => {
      groups[x.clientId] = groups[x.clientId] || { name: x.name, face: x.face, items: [] };
      groups[x.clientId].items.push(x);
    });

  const [label, tone] = v ? STATUS_TAG[v.status] || [v.status, 'neutral'] : ['', 'neutral'];
  const doc = v && (
    <article className="flex flex-col gap-6 rounded-lg border border-subtle bg-raised p-5 shadow-e2 lg:gap-7 lg:p-10">
      <div className="flex gap-4">
        <div className="flex flex-1 flex-col gap-1.5">
          <Logo />
          <p className="t-caption text-tertiary">Issued via Fitwell on behalf of the practitioner</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Overline tone="brand">Invoice</Overline>
          <p className="t-title text-primary">{v.no}</p>
          <Tag tone={tone}>
            {label} · {v.method.split(' ')[0]}
          </Tag>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="flex flex-col gap-1">
          <Overline>Billed by</Overline>
          <p className="t-body-strong text-primary">
            {v.practitioner.fullName} · {v.practitioner.role}
          </p>
          {v.practitioner.clinic && (
            <>
              <p className="t-caption text-secondary">{v.practitioner.clinic.name}</p>
              <p className="t-caption text-secondary">{v.practitioner.clinic.address}</p>
            </>
          )}
          <p className="t-caption text-secondary">
            {v.practitioner.email}
            <br />
            {v.practitioner.phone}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <Overline>Billed to</Overline>
          <p className="t-body-strong text-primary">{v.client.full || v.client.name}</p>
          {v.client.city && <p className="t-caption text-secondary">{v.client.city}</p>}
          {v.client.since && (
            <p className="t-caption text-secondary">
              Client since {monShort(v.client.since)} {new Date(v.client.since).getFullYear()}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <Overline>Details</Overline>
          <p className="t-body-strong text-primary">{dateLong(v.at)}</p>
          {v.booking && <p className="t-caption text-secondary">Booking {v.booking}</p>}
          <p className="t-caption text-secondary">
            {v.method} · ref {v.ref}
          </p>
        </div>
      </div>
      <div>
        <div className="hidden grid-cols-[1fr_80px_100px_100px] border-b border-default py-2.5 t-overline text-tertiary lg:grid">
          <span>Description</span>
          <span>Qty</span>
          <span>Rate</span>
          <span className="text-right">Amount</span>
        </div>
        <div className="flex gap-3 border-b border-subtle py-3.5 lg:grid lg:grid-cols-[1fr_80px_100px_100px]">
          <span className="flex-1">
            <span className="block t-body-strong text-primary">{v.line.title}</span>
            <span className="block t-caption text-secondary">{v.line.meta}</span>
          </span>
          <span className="hidden t-body text-primary lg:block">{v.line.qty}</span>
          <span className="hidden t-body text-primary lg:block">{inr(v.line.rate)}</span>
          <span className="text-right t-body-strong text-primary">{inr(v.line.amount)}</span>
        </div>
        <div className="pt-3.5">
          <Totals v={v} />
        </div>
      </div>
      <p className="t-caption text-tertiary">Thank you, {v.client.name.split(' ')[0]}. Questions about this invoice? Reply in your Fitwell messages.</p>
    </article>
  );

  return (
    <PracticeShell mobileTopBar={<MobileTopBar title="Invoice" right={v && <TopBarAction onClick={doSend}>{send.loading ? 'Sending…' : 'Send'}</TopBarAction>} />}>
      {!v ? (
        q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={2} />
      ) : (
        <>
          {/* Mobile */}
          <div className="flex flex-col gap-5 lg:hidden">
            {doc}
            <Statement v={v} compact />
            {sentLabel && <p className="t-caption text-tertiary">{sentLabel} to {v.client.name}</p>}
          </div>
          <BottomBar>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={doSend} loading={send.loading}>
                {sentLabel ? 'Send again' : `Send to ${v.client.name.split(' ')[0]}`}
              </Button>
              <Button iconLeft="download" onClick={print}>
                Print / PDF
              </Button>
            </div>
          </BottomBar>

          {/* Desktop */}
          <div className="hidden flex-col gap-6 lg:flex">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 t-label">
              <Icon name="chevron-left" size={16} className="text-icon-secondary" />
              <Link to="/practice/earnings" className="text-secondary hover:text-primary">
                Earnings
              </Link>
              <span className="text-tertiary">/</span>
              <Link to="/practice/earnings?tab=All invoices" className="text-secondary hover:text-primary">
                Invoices
              </Link>
              <span className="text-tertiary">/</span>
              <span className="text-primary">{v.no}</span>
            </nav>
            <PageHeader
              title={`Invoice · ${v.client.name}`}
              subtitle={`${v.line.title} · ${v.method} · issued ${dateShort(v.at)}${sentLabel ? ` · ${sentLabel.toLowerCase()}` : ''}`}
              actions={
                <>
                  <Button variant="secondary" size="M" iconLeft="message" onClick={doSend} loading={send.loading}>
                    {sentLabel ? 'Send again' : 'Send to client'}
                  </Button>
                  <Button size="M" iconLeft="download" onClick={print}>
                    Print / save as PDF
                  </Button>
                </>
              }
            />
            <div className="flex gap-6">
              <aside className="flex max-h-[80vh] w-[300px] shrink-0 flex-col gap-3 self-start overflow-y-auto rounded-xl border border-subtle bg-surface p-4">
                <label className="flex h-[42px] items-center gap-2 rounded-full bg-subtle px-3.5">
                  <Icon name="search" size={16} className="text-icon-secondary" />
                  <input value={search} onChange={(ev) => setSearch(ev.target.value)} placeholder="Search client or invoice no." aria-label="Search invoices" className="min-w-0 flex-1 bg-transparent t-body outline-none placeholder:text-tertiary" />
                </label>
                {list.loading && !list.data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
                {list.data && !Object.keys(groups).length && <p className="p-2 t-caption text-tertiary">No invoices match.</p>}
                {Object.entries(groups).map(([cid, g], gi) => (
                  <div key={cid} className={`flex flex-col gap-1 ${gi ? 'border-t border-subtle pt-3' : ''}`}>
                    <div className="flex items-center gap-2.5 px-1 py-2">
                      <Avatar name={g.face} label={g.name} size="S" />
                      <span className="flex-1 t-body-strong text-primary">{g.name}</span>
                      <span className="t-label-s text-tertiary">{g.items.length}</span>
                    </div>
                    {g.items.map((it) => {
                      const sel = it.no === no;
                      return (
                        <button key={it.no} type="button" onClick={() => navigate(`/practice/earnings/invoice/${it.no}`, { replace: true })} className={`flex items-center gap-2 rounded-md px-3 py-2.5 text-left ${sel ? 'border border-brand bg-brand-subtle' : 'hover:bg-subtle'}`}>
                          <span className="flex-1">
                            <span className={`block t-label-s ${sel ? 'text-brand' : 'text-primary'}`}>{it.no}</span>
                            <span className="block t-caption text-tertiary">
                              {dateShort(it.at)} · {(STATUS_TAG[it.status] || [it.status])[0]}
                            </span>
                          </span>
                          <span className="t-label text-primary">{inr(it.amount)}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </aside>
              <div className="flex min-w-0 flex-1 flex-col gap-5">
                {doc}
                <Statement v={v} />
              </div>
            </div>
          </div>
        </>
      )}
    </PracticeShell>
  );
}
