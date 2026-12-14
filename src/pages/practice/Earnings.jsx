import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Menu from '../../components/ui/Menu';
import { Segmented } from '../../components/ui/Controls';
import { SourceBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Media';
import { Card, Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, EmptyState } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import InfoTooltip from '../../components/ui/InfoTooltip';
import { PracticeShell, PageHeader } from '../../components/layout/Shells';
import { usePrint, STATUS_TAG } from '../client/Receipt';
import Tag from '../../components/ui/Tag';
import { api, inr, now, SUBSCRIPTION_PLANS, DEFAULT_SUBSCRIPTION_PLAN } from '../../api';
import { useQuery } from '../../lib/hooks';
import { monthLabel, dateShort, sameMonth } from '../../lib/dates';

function MonthPicker({ months, value, onChange, compact }) {
  return (
    <Menu
      label="Choose month"
      align="left"
      triggerClassName={`flex items-center gap-2 rounded-full border border-subtle bg-surface t-label text-primary ${compact ? 'h-[38px] w-fit px-3.5' : 'h-[42px] px-4'}`}
      trigger={
        <>
          <Icon name="calendar" size={compact ? 14 : 16} className="text-icon-brand" />
          {monthLabel(value)}
          <Icon name="chevron-down" size={compact ? 14 : 16} className="text-icon-secondary" />
        </>
      }
      items={months.map((m) => ({ label: monthLabel(m), icon: sameMonth(m, value) ? 'check' : undefined, onClick: () => onChange(m) }))}
    />
  );
}

function SubscriptionSummary({ e }) {
  const plan = SUBSCRIPTION_PLANS[e.subscriptionPlan] || SUBSCRIPTION_PLANS[DEFAULT_SUBSCRIPTION_PLAN];
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-accent-subtle p-4 lg:p-5">
      <Overline tone="accent">Your current plan</Overline>
      <p className="t-title text-primary">{inr(plan.amount)} billed {plan.billingLabel}</p>
      <p className="t-caption text-secondary">Client payment processing is 1.5% per transaction and is itemised separately on invoices.</p>
      <Button variant="secondary" size="M" className="w-fit" to="/practice/onboarding/fee-plan">Review billing options</Button>
    </div>
  );
}

function exportStatement(e, toast) {
  const head = ['Client', 'Source', 'Plan', 'Collected', 'Processing', 'Net', 'Invoices'];
  const rows = e.rows.map((r) => [r.name, r.source, r.plan, r.collected, r.processing, r.net, r.invoices.join(' ')]);
  const csv = [head, ...rows, [], ['Total', '', '', e.collected, e.processing, e.net, e.invoices]].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `fitwell-statement-${new Date(e.month).getFullYear()}-${String(new Date(e.month).getMonth() + 1).padStart(2, '0')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success('Statement downloaded.');
  } catch {
    toast.error('Downloads are blocked here. Open Fitwell in its own tab to export.');
  }
}

/** P9 Earnings statement — client revenue and subscription are shown separately. */
export default function Earnings() {
  const toast = useToast();
  const print = usePrint();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'By client';
  const setTab = (t) => setParams({ tab: t }, { replace: true });
  const [month, setMonth] = useState(now());
  const q = useQuery(() => api.practice.earnings({ month }), [month]);
  const e = q.data;
  if (!e) {
    return <PracticeShell title="Earnings">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={3} cols="lg:grid-cols-3" />}</PracticeShell>;
  }
  const platformPct = e.collected ? (e.platformRevenue / e.collected) * 100 : 0;
  const downloadMenu = (compact) => (
    <Menu
      label="Download statement"
      align="right"
      triggerClassName={compact ? 'flex h-10 w-10 items-center justify-center rounded-full border border-subtle bg-surface text-icon-primary' : 'inline-flex h-10 items-center gap-2 rounded-full bg-brand px-4 t-body-strong text-on-brand hover:bg-brand-hover'}
      trigger={
        compact ? (
          <Icon name="download" size={18} />
        ) : (
          <>
            <Icon name="download" size={18} /> Download statement
          </>
        )
      }
      items={[
        { label: 'Print / save as PDF', icon: 'file', onClick: print },
        { label: 'Download CSV', icon: 'download', onClick: () => exportStatement(e, toast) },
      ]}
    />
  );
  const kpis = [
    { label: 'Collected', value: inr(e.collected), cap: `${e.rows.length} client${e.rows.length === 1 ? '' : 's'} · ${monthLabel(e.month).split(' ')[0]}`, icon: 'wallet', cls: 'bg-surface border border-subtle', dark: false },
    { label: 'Monthly average cost', value: inr(e.subscription), cap: `Current ${SUBSCRIPTION_PLANS[e.subscriptionPlan]?.label.toLowerCase() || 'monthly'} plan`, icon: 'rupee', cls: 'bg-butter', dark: false, tooltip: 'This is your plan price divided by its coverage period. For quarterly or yearly billing, the full plan amount is paid upfront; this is only an equivalent monthly amount.' },
    { label: 'Net from client payments', value: inr(e.net), cap: e.bank ? `To ${e.bank.name} ••${e.bank.last4} ${e.paidOut ? 'on' : 'by'} ${dateShort(e.payoutDate)}` : 'After payment processing', icon: 'download', cls: 'bg-lilac', dark: false },
  ];
  const byClient = e.rows.length ? (
    <Card className="overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-subtle">
          <tr className="[&>th]:px-5 [&>th]:py-3.5 [&>th]:t-overline [&>th]:text-tertiary">
            <th>Client</th>
            <th>Source</th>
            <th>Plan · {monthLabel(e.month).split(' ')[0]}</th>
            <th>Collected</th>
            <th>Net to you</th>
            <th className="text-right">Invoices</th>
          </tr>
        </thead>
        <tbody>
          {e.rows.map((c) => (
            <tr key={c.id} className="border-t border-subtle [&>td]:px-5 [&>td]:py-3">
              <td>
                <Link to={`/practice/clients/${c.id}`} className="flex items-center gap-2.5 hover:underline">
                  <Avatar name={c.face} label={c.name} size="S" />
                  <span className="t-body-strong text-primary">{c.name}</span>
                </Link>
              </td>
              <td>
                <SourceBadge type={c.source} />
              </td>
              <td className="t-body text-secondary">{c.plan}</td>
              <td className="t-body text-primary">{inr(c.collected)}</td>
              <td className="t-body-strong text-primary">{inr(c.net)}</td>
              <td className="text-right">
                {c.invoices[0] ? (
                  <Link to={`/practice/earnings/invoice/${c.invoices[0]}`} className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-default px-3 t-label-s text-brand hover:bg-brand-muted">
                    <Icon name="file" size={14} />
                    {c.invoices.length} invoice{c.invoices.length > 1 ? 's' : ''}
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
            <td colSpan={3} className="t-body-strong text-primary">
              Total · {e.rows.length} clients
            </td>
            <td className="t-body-strong text-primary">{inr(e.collected)}</td>
            <td className="t-title text-brand">{inr(e.net)}</td>
            <td className="text-right t-label-s text-tertiary">{e.invoices} invoices</td>
          </tr>
        </tfoot>
      </table>
    </Card>
  ) : (
    <EmptyState icon="wallet" title="No payments this month" body="Client payments appear here when a request is accepted." />
  );
  const invoices = e.invoicesList.length ? (
    <Card className="px-4 py-1">
      {e.invoicesList.map((inv, i) => {
        const [label, tone] = STATUS_TAG[inv.status] || [inv.status, 'neutral'];
        return (
          <Link key={inv.no} to={`/practice/earnings/invoice/${inv.no}`} className={`flex items-center gap-3 py-3 hover:bg-brand-muted ${i ? 'border-t border-subtle' : ''}`}>
            <Avatar name={inv.face} label={inv.name} size="S" />
            <span className="min-w-0 flex-1">
              <span className="block t-label text-primary">{inv.no}</span>
              <span className="block t-caption text-secondary">
                {inv.name} · {dateShort(inv.at)} · {inv.kind}
              </span>
            </span>
            <Tag tone={tone}>{label}</Tag>
            <span className="t-body-strong text-primary">{inr(inv.amount)}</span>
            <Icon name="chevron-right" size={16} className="text-icon-secondary" />
          </Link>
        );
      })}
    </Card>
  ) : (
    <EmptyState icon="file" title="No invoices this month" />
  );
  const overview = (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="flex flex-col gap-3.5 p-5">
        <Overline>Client revenue</Overline>
        {e.collected ? (
          <div className="flex h-9 gap-1">
            {e.platformRevenue > 0 && (
              <span className="flex items-center overflow-hidden whitespace-nowrap rounded-md bg-brand px-3 t-label-s text-on-brand" style={{ width: `${Math.max(platformPct, 12)}%` }}>
                Platform {inr(e.platformRevenue)}
              </span>
            )}
            {e.referralRevenue > 0 && <span className="flex flex-1 items-center overflow-hidden whitespace-nowrap rounded-md bg-accent px-3 t-label-s text-primary">Your referrals {inr(e.referralRevenue)}</span>}
          </div>
        ) : (
          <p className="t-body text-tertiary">Nothing collected yet.</p>
        )}
        <div className="flex flex-col gap-3 lg:flex-row lg:gap-6">
          {[
            ['bg-brand', `Fitwell clients · ${e.platformClients}`, inr(e.platformRevenue)],
            ['bg-accent', `Your referrals · ${e.referralClients}`, inr(e.referralRevenue)],
          ].map(([cl, t, s]) => (
            <span key={t} className="flex gap-2">
              <span className={`mt-1.5 h-2.5 w-2.5 rounded-[3px] ${cl}`} />
              <span>
                <span className="block t-body-strong text-primary">{t}</span>
                <span className="block t-caption text-secondary">{s}</span>
              </span>
            </span>
          ))}
        </div>
        {e.processing > 0 && <p className="t-caption text-tertiary">Payment processing (1.5%): {inr(e.processing)}, itemised on every invoice.</p>}
      </Card>
      <SubscriptionSummary e={e} />
    </div>
  );
  const content = tab === 'Overview' ? overview : tab === 'All invoices' ? invoices : byClient;

  return (
    <PracticeShell title="Earnings" mobileAction={downloadMenu(true)}>
      <PageHeader className="hidden lg:flex" title="Earnings" subtitle="Review client payments, processing costs and your subscription." actions={<><MonthPicker months={e.months} value={month} onChange={setMonth} />{downloadMenu(false)}</>} />

      {/* Mobile */}
      <div className="flex flex-col gap-5 lg:hidden">
        <MonthPicker months={e.months} value={month} onChange={setMonth} compact />
        <div className="flex flex-col gap-3 rounded-xl bg-brand p-5">
          <Overline tone="on-dark">Net payout · {dateShort(e.payoutDate)}</Overline>
          <p className="t-num-l text-on-brand">{inr(e.net)}</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Collected', inr(e.collected)],
              ['Monthly average cost', inr(e.subscription), true],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 rounded-lg border border-on-dark p-3">
                <span className="flex items-center gap-1 t-caption text-on-brand-muted">
                  {k}
                  {k === 'Monthly average cost' && (
                    <InfoTooltip label="About monthly average cost">
                      This is your plan price divided by its coverage period. For quarterly or yearly billing, the full plan amount is paid upfront; this is only an equivalent monthly amount.
                    </InfoTooltip>
                  )}
                </span>
                <span className="t-body-strong text-on-brand">{v}</span>
              </div>
            ))}
          </div>
        </div>
        {e.collected > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex h-2.5 gap-1">
              {e.platformRevenue > 0 && <span className="rounded-full bg-brand" style={{ width: `${platformPct}%` }} />}
              {e.referralRevenue > 0 && <span className="flex-1 rounded-full bg-accent" />}
            </div>
            <div className="flex gap-2 t-caption">
              <span className="flex-1 text-secondary">
                Fitwell clients {inr(e.platformRevenue)}
              </span>
              <span className="text-accent">Referrals {inr(e.referralRevenue)}</span>
            </div>
          </div>
        )}
        <SubscriptionSummary e={e} />
        <Segmented options={['Overview', 'By client', 'All invoices'].map((v) => ({ value: v, label: v === 'All invoices' ? 'Invoices' : v }))} value={tab} onChange={setTab} />
        {tab === 'By client' ? (
          e.rows.length ? (
            <Card className="px-4 py-1">
              {e.rows.map((c, i) => (
                <Link key={c.id} to={c.invoices[0] ? `/practice/earnings/invoice/${c.invoices[0]}` : `/practice/clients/${c.id}`} className={`flex items-center gap-3 py-3 ${i ? 'border-t border-subtle' : ''}`}>
                  <Avatar name={c.face} label={c.name} size="S" />
                  <span className="min-w-0 flex-1">
                    <span className="block t-body-strong text-primary">{c.name}</span>
                    <span className="block t-caption text-secondary">
                      {c.source === 'referral' ? 'Referral' : 'Platform'} · {c.plan}
                    </span>
                  </span>
                  <span className="flex flex-col items-end">
                    <span className="t-body-strong text-primary">{inr(c.net)}</span>
                  </span>
                  <Icon name="chevron-right" size={16} className="text-icon-secondary" />
                </Link>
              ))}
            </Card>
          ) : (
            byClient
          )
        ) : (
          content
        )}
      </div>

      {/* Desktop */}
      <div className="hidden flex-col gap-6 lg:flex">
        <div className="grid grid-cols-3 gap-4">
          {kpis.map((k) => (
            <div key={k.label} className={`flex flex-col gap-2.5 rounded-xl p-5 ${k.cls}`}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Overline tone={k.dark ? 'on-dark' : 'secondary'}>{k.label}</Overline>
                  {k.tooltip && <InfoTooltip label="About monthly average cost">{k.tooltip}</InfoTooltip>}
                </span>
                <Icon name={k.icon} size={18} className={k.dark ? 'text-icon-on-brand' : 'text-icon-primary'} />
              </div>
              <p className={`t-num-l ${k.dark ? 'text-on-brand' : 'text-primary'}`}>{k.value}</p>
              <p className={`t-caption ${k.dark ? 'text-on-brand-muted' : 'text-secondary'}`}>{k.cap}</p>
            </div>
          ))}
        </div>
        {tab !== 'Overview' && overview}
        <div className="flex items-center gap-4">
          <Segmented options={['Overview', 'By client', 'All invoices']} value={tab} onChange={setTab} className="w-[360px]" />
          <span className="flex-1" />
          <span className="t-caption text-tertiary">Subscription is billed separately from client payments.</span>
        </div>
        {tab === 'Overview' ? (
          <Card className="flex flex-col gap-3 p-5">
            <Overline>Payout</Overline>
            <p className="t-body text-primary">
              {inr(e.net)} {e.paidOut ? 'was paid' : 'will be paid'} to {e.bank ? `${e.bank.name} ••${e.bank.last4}` : 'your bank (add one in Settings)'} {e.paidOut ? 'on' : 'on'} {dateShort(e.payoutDate)}.
            </p>
            <Button size="M" variant="secondary" to="/practice/settings/payouts" className="w-fit">
              Payout settings
            </Button>
          </Card>
        ) : (
          content
        )}
      </div>
    </PracticeShell>
  );
}
