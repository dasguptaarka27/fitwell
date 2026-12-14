import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Input from '../../components/ui/Input';
import Sheet from '../../components/ui/Sheet';
import { Chip } from '../../components/ui/Chip';
import { SourceBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Media';
import { Card, Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, EmptyState, FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { PracticeShell, PageHeader, HeaderIconButton } from '../../components/layout/Shells';
import { api, inr, now } from '../../api';
import { fieldError, useCopy, useMutation, useQuery } from '../../lib/hooks';
import { relDay, monShort, ago } from '../../lib/dates';

export function UsageDots({ used, total, track = 'bg-track' }) {
  return (
    <span className="flex items-center gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-2 w-2 rounded-full ${i < used ? 'bg-brand' : track}`} />
      ))}
      <span className="ml-0.5 t-caption text-tertiary">
        {used} of {total} used
      </span>
    </span>
  );
}

const FILTERS = [
  ['All', (c) => c.status !== 'ended'],
  ['Platform', (c) => c.source === 'platform' && c.status !== 'ended'],
  ['Your referrals', (c) => c.source === 'referral' && c.status !== 'ended'],
  ['In-person', (c) => c.mode === 'In-person' && c.status !== 'ended'],
  ['Packages', (c) => c.packages],
  ['Past', (c) => c.status === 'ended'],
];

function InviteSheet({ open, onClose, link }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', contact: '' });
  const [state, copy] = useCopy();
  const m = useMutation(() => api.practice.invite(f));
  return (
    <Sheet
      open={open}
      onClose={() => !m.loading && onClose()}
      width="lg:w-[480px]"
      title={<p className="t-h2 text-primary">Invite an existing client</p>}
      footer={
        <Button
          full
          loading={m.loading}
          onClick={async () => {
            try {
              const r = await m.run();
              toast.success(r.linked ? `${r.name} is on Fitwell — added as your referral client.` : `Invite sent to ${r.name}. They’ll appear here when they join.`);
              setF({ name: '', contact: '' });
              onClose();
            } catch {
              /* shown */
            }
          }}
        >
          Send invite
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="t-body text-secondary">They get scheduling, reminders and UPI payments. Every client session is commission-free on your plan.</p>
        <Input label="Client’s name" value={f.name} onChange={(v) => setF((x) => ({ ...x, name: v }))} status={fieldError(m.error, 'name') ? 'error' : 'default'} hint={fieldError(m.error, 'name')} />
        <Input label="Email or mobile" value={f.contact} onChange={(v) => setF((x) => ({ ...x, contact: v }))} status={fieldError(m.error, 'contact') ? 'error' : 'default'} hint={fieldError(m.error, 'contact') || 'We send one message with your booking link. Nothing else.'} />
        <FormError error={m.error && !m.error.field ? m.error : null} />
        <div className="flex items-center gap-2 rounded-full bg-subtle py-1.5 pl-3.5 pr-1.5">
          <Icon name="link" size={16} className="text-icon-brand" />
          <span className="min-w-0 flex-1 truncate t-label text-primary">{link}</span>
          <Button size="M" variant="secondary" onClick={() => copy(`https://${link}`)}>
            {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy link'}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

function exportCsv(rows, toast) {
  const head = ['Client', 'Source', 'Status', 'Mode', 'Plan', 'Next session', 'Collected this month', 'Fee this month'];
  const lines = rows.map((c) => [c.name, c.source, c.status, c.mode, c.plan, c.next ? new Date(c.next).toISOString() : '', c.collectedThisMonth, c.fee].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }));
    a.download = 'fitwell-clients.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(`Exported ${rows.length} clients.`);
  } catch {
    toast.error('Downloads are blocked here. Open Fitwell in its own tab to export.');
  }
}

/** P8 Clients — source split bento, filters, table (desktop) / cards (mobile), invite. */
export default function Clients() {
  const navigate = useNavigate();
  const toast = useToast();
  const q = useQuery(() => api.practice.clients(), []);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [inviting, setInviting] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [linkState, copy] = useCopy();
  const data = q.data;
  const rows = useMemo(() => {
    if (!data) return [];
    const fn = FILTERS.find((f) => f[0] === filter)[1];
    return data.rows.filter(fn).filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()));
  }, [data, filter, search]);

  if (!data) {
    return <PracticeShell title="Clients">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={3} cols="lg:grid-cols-3" />}</PracticeShell>;
  }
  const counts = Object.fromEntries(FILTERS.map(([k, fn]) => [k, data.rows.filter(fn).length]));
  const mobileRows = showAll ? rows : rows.slice(0, 6);
  const t = data.totals;
  const chips = (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map(([k]) => (
        <Chip key={k} selected={filter === k} onClick={() => setFilter(k)}>
          {k} ({counts[k]})
        </Chip>
      ))}
    </div>
  );
  const nextLabel = (c) => (c.next ? `${relDay(c.next)}${c.nextStatus === 'requested' ? ' · requested' : ''}` : c.status === 'pending' ? 'Request waiting' : c.status === 'ended' ? 'Moved on' : 'Not booked');
  const empty = !data.rows.length ? (
    <EmptyState icon="users" title="No clients yet" body="Clients who book through Fitwell — or that you invite — show up here with their plan, billing and invoices." action={<Button size="M" onClick={() => setInviting(true)}>Invite an existing client</Button>} />
  ) : !rows.length ? (
    <EmptyState icon="search" title="No clients match" body="Try another filter or search." tone="subtle" />
  ) : null;

  return (
    <PracticeShell title="Clients" mobileAction={<HeaderIconButton icon="plus" label="Invite a client" onClick={() => setInviting(true)} />}>
      <PageHeader
        className="hidden lg:flex"
        title="Clients"
        subtitle="Your whole practice in one place — platform-sourced or your own."
        actions={
          <>
            <Button variant="secondary" size="M" iconLeft="download" onClick={() => exportCsv(rows, toast)} disabled={!rows.length}>
              Export
            </Button>
            <Button size="M" iconLeft="plus" onClick={() => setInviting(true)}>
              Invite an existing client
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <button type="button" onClick={() => setFilter('Platform')} className="flex flex-col gap-1 rounded-xl bg-brand p-4 text-left lg:gap-2 lg:p-6">
          <Overline tone="on-dark">Platform-sourced</Overline>
          <p className="t-title text-on-brand lg:t-h2">{t.platform} clients</p>
          <p className="t-caption text-on-brand-muted lg:t-body">
            {inr(t.platformRevenue)} <span className="hidden lg:inline">collected in {monShort(now())} </span>· commission {inr(t.fee)}
          </p>
        </button>
        <button type="button" onClick={() => setFilter('Your referrals')} className="flex flex-col gap-1 rounded-xl bg-accent-subtle p-4 text-left lg:gap-2 lg:p-6">
          <Overline tone="accent">Your referrals</Overline>
          <p className="t-title text-primary lg:t-h2">{t.referral} clients</p>
          <p className="t-caption text-secondary lg:t-body">
            {inr(t.referralRevenue)} <span className="hidden lg:inline">collected in {monShort(now())} </span>· commission ₹0
          </p>
        </button>
        <Link to="/practice/earnings" className="col-span-2 flex items-center gap-3 rounded-xl border border-subtle bg-surface px-4 py-3.5 lg:col-span-1 lg:flex-col lg:items-start lg:gap-2 lg:p-6">
          <Icon name="trending-up" size={20} className="text-icon-brand lg:hidden" />
          <span className="hidden w-full items-center justify-between lg:flex">
            <Overline tone="brand">{monShort(now())} net income</Overline>
            <Icon name="trending-up" size={18} className="text-icon-brand" />
          </span>
          <span className="hidden t-h2 text-primary lg:block">{inr(t.net)}</span>
          <span className="min-w-0 flex-1 lg:hidden">
            <span className="block t-body-strong text-primary">Income by client</span>
            <span className="block t-caption text-secondary">
              {monShort(now())} net {inr(t.net)} · invoices for every session
            </span>
          </span>
          <span className="hidden items-center gap-1.5 t-label text-brand lg:flex">
            Income by client <Icon name="arrow-right" size={16} />
          </span>
          <Icon name="chevron-right" size={18} className="text-icon-secondary lg:hidden" />
        </Link>
      </div>

      {data.invites.length > 0 && (
        <Card className="flex flex-col gap-2 p-4">
          <Overline>Invited · waiting to join</Overline>
          {data.invites.map((i) => (
            <div key={i.id} className="flex items-center gap-3">
              <Icon name="message" size={16} className="text-icon-secondary" />
              <span className="flex-1 t-label text-primary">
                {i.name} · <span className="text-tertiary">{i.contact}</span>
              </span>
              <span className="t-caption text-tertiary">{ago(i.at)}</span>
              <button type="button" className="t-label-s text-danger" onClick={() => api.practice.cancelInvite({ id: i.id }).then(() => toast.success('Invite cancelled.')).catch(toast.error)}>
                Cancel
              </button>
            </div>
          ))}
        </Card>
      )}

      {/* Mobile */}
      <div className="flex flex-col gap-4 lg:hidden">
        <p className="t-caption text-tertiary">Collected shows payments captured this month. Package use is shown separately; prepaid sessions aren’t counted as new collections.</p>
        <label className="flex h-11 items-center gap-2 rounded-full border border-subtle bg-surface px-4">
          <Icon name="search" size={16} className="text-icon-secondary" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clients" aria-label="Search clients" className="min-w-0 flex-1 bg-transparent t-body outline-none placeholder:text-tertiary" />
        </label>
        <div className="no-scrollbar -mx-5 overflow-x-auto px-5">{chips}</div>
        {empty}
        {mobileRows.map((c) => (
          <Link key={c.id} to={`/practice/clients/${c.id}`} className="flex flex-col gap-3 rounded-xl border border-subtle bg-surface p-4">
            <span className="flex items-center gap-2.5">
              <Avatar name={c.face} label={c.name} size="M" />
              <span className="min-w-0 flex-1">
                <span className="block t-body-strong text-primary">{c.name}</span>
                <span className="block t-caption text-secondary">Next · {nextLabel(c)}</span>
              </span>
              {c.lastInvoice && (
                <span
                  role="link"
                  tabIndex={0}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/practice/earnings/invoice/${c.lastInvoice}`);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-default text-icon-secondary"
                  aria-label={`Latest invoice for ${c.name}`}
                >
                  <Icon name="file" size={16} />
                </span>
              )}
            </span>
            <span className="flex gap-1.5">
              <SourceBadge type={c.source} />
              <Tag tone={c.mode === 'In-person' ? 'accent' : 'lilac'}>{c.mode}</Tag>
              {c.status === 'pending' && <Tag tone="butter">New request</Tag>}
            </span>
            <span className="flex items-center gap-3 rounded-lg bg-subtle p-3">
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="t-label text-primary">{c.plan}</span>
                {c.used ? <UsageDots used={c.used[0]} total={c.used[1]} track="bg-strong" /> : c.planMeta && <span className="t-caption text-tertiary">{c.planMeta}</span>}
              </span>
              <span className="flex flex-col items-end">
                <span className="t-body-strong text-primary">{inr(c.collectedThisMonth)}</span>
                <span className="t-caption text-tertiary">collected · commission {inr(c.fee)}</span>
              </span>
            </span>
          </Link>
        ))}
        {!showAll && rows.length > 6 && (
          <Button variant="secondary" size="M" full onClick={() => setShowAll(true)}>
            Show {rows.length - 6} more clients
          </Button>
        )}
        <Button variant="secondary" size="M" iconLeft={linkState === 'copied' ? 'check' : 'link'} onClick={() => copy(`https://${data.bookingLink}`)}>
          {linkState === 'copied' ? 'Invite link copied' : linkState === 'failed' ? `Copy failed · ${data.bookingLink}` : 'Copy invite link'}
        </Button>
      </div>

      {/* Desktop */}
      <div className="hidden flex-col gap-6 lg:flex">
        <div className="flex items-center gap-2">
          {chips}
          <span className="flex-1" />
          <label className="flex h-11 w-[260px] items-center gap-2 rounded-full border border-subtle bg-surface px-4">
            <Icon name="search" size={16} className="text-icon-secondary" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clients" aria-label="Search clients" className="min-w-0 flex-1 bg-transparent t-body outline-none placeholder:text-tertiary" />
          </label>
        </div>
        <p className="t-caption text-tertiary">Collected is money captured this month, not the value of sessions used. Prepaid package usage is shown separately.</p>
        {empty || (
          <Card className="overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-subtle">
                <tr className="[&>th]:px-5 [&>th]:py-3.5 [&>th]:t-overline [&>th]:text-tertiary">
                  <th>Client</th>
                  <th>Source</th>
                  <th>Mode</th>
                  <th>Plan</th>
                  <th>Next session</th>
                  <th>Collected {monShort(now())}</th>
                  <th>Commission</th>
                  <th className="text-right">Invoice</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} onClick={() => navigate(`/practice/clients/${c.id}`)} className="cursor-pointer border-t border-subtle hover:bg-brand-muted [&>td]:px-5 [&>td]:py-3.5">
                    <td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={c.face} label={c.name} size="S" />
                        <span className="t-body-strong text-primary">{c.name}</span>
                        {c.status === 'pending' && <Tag tone="butter">New</Tag>}
                      </span>
                    </td>
                    <td>
                      <SourceBadge type={c.source} />
                    </td>
                    <td>
                      <Tag tone={c.mode === 'In-person' ? 'accent' : 'lilac'}>{c.mode}</Tag>
                    </td>
                    <td>
                      <span className="flex flex-col gap-1">
                        <span className="t-body-strong text-primary">{c.plan}</span>
                        {c.used ? <UsageDots used={c.used[0]} total={c.used[1]} /> : c.planMeta && <span className="t-caption text-tertiary">{c.planMeta}</span>}
                      </span>
                    </td>
                    <td className="t-body text-secondary">{nextLabel(c)}</td>
                    <td className="t-body-strong text-primary">{inr(c.collectedThisMonth)}</td>
                    <td className={`t-body ${c.fee ? 'text-primary' : 'text-tertiary'}`}>{inr(c.fee)}</td>
                    <td className="text-right">
                      {c.lastInvoice ? (
                        <Link to={`/practice/earnings/invoice/${c.lastInvoice}`} onClick={(e) => e.stopPropagation()} aria-label={`Latest invoice for ${c.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-default text-icon-secondary hover:bg-surface">
                          <Icon name="file" size={16} />
                        </Link>
                      ) : (
                        <span className="t-caption text-tertiary">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-subtle">
                <tr className="[&>td]:px-5 [&>td]:py-4">
                  <td colSpan={5} className="t-label text-secondary">
                    {rows.length} client{rows.length === 1 ? '' : 's'} shown
                  </td>
                  <td colSpan={3}>
                    <span className="flex items-center gap-6">
                      <span className="t-caption text-tertiary">Total collected {monShort(now())}</span>
                      <span className="t-body-strong text-primary">{inr(t.collected)}</span>
                      <span className="t-body text-secondary">Commissions {inr(t.fee)}</span>
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </Card>
        )}
        <div className="flex items-center gap-4 rounded-xl bg-lilac px-5 py-4">
          <Icon name="users" size={20} className="text-icon-brand" />
          <div className="flex-1">
            <p className="t-body-strong text-primary">Bring your own clients onto scheduling, reminders and UPI payments</p>
            <p className="t-caption text-secondary">No commission on any client session. Set a package for them if you like.</p>
          </div>
          <Button variant="secondary" size="M" iconLeft={linkState === 'copied' ? 'check' : 'link'} onClick={() => copy(`https://${data.bookingLink}`)}>
            {linkState === 'copied' ? 'Copied' : linkState === 'failed' ? 'Copy failed' : 'Copy invite link'}
          </Button>
        </div>
      </div>
      <InviteSheet open={inviting} onClose={() => setInviting(false)} link={data.bookingLink} />
    </PracticeShell>
  );
}
