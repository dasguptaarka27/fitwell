import { useParams } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Logo from '../../components/ui/Logo';
import { Overline } from '../../components/ui/Surface';
import { PageSkeleton, ErrorState, Alert } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { api, inr } from '../../api';
import { useQuery } from '../../lib/hooks';
import { dateLong } from '../../lib/dates';

export const STATUS_TAG = {
  paid: ['Paid', 'brand'],
  held: ['Held · not charged', 'butter'],
  released: ['Hold released', 'neutral'],
  refunded: ['Refunded', 'neutral'],
  partially_refunded: ['Part refunded', 'butter'],
};

/** Print the receipt / invoice. Some embedded hosts block printing; we say so. */
export function usePrint() {
  const toast = useToast();
  return () => {
    try {
      window.print();
    } catch {
      toast.error('Printing is blocked here. Open Fitwell in its own tab to save a PDF.');
    }
  };
}

/** A client’s receipt — the same document the practitioner issues, minus their private statement. */
export default function Receipt() {
  const { id } = useParams();
  const q = useQuery(() => api.inbox.receipt(id), [id]);
  const print = usePrint();
  const r = q.data;
  if (!r) {
    return (
      <ClientShell active="Sessions">
        <MobileTopBar title="Receipt" />
        <main className="mx-auto max-w-[880px] px-5 py-6">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={1} cols="" />}</main>
      </ClientShell>
    );
  }
  const [label, tone] = STATUS_TAG[r.status] || [r.status, 'neutral'];
  const gross = r.line.amount;
  return (
    <ClientShell active="Sessions">
      <MobileTopBar title="Receipt" />
      <main className="mx-auto flex max-w-[880px] flex-col gap-5 px-5 pb-8 pt-3 lg:pt-8">
        {r.held && <Alert tone="warning" title="Not charged yet">This amount is on hold until your psychologist confirms. If they can’t, it’s released in full.</Alert>}
        {r.released && <Alert tone="info" title="Hold released">Nothing was charged for this request.</Alert>}
        <article className="flex flex-col gap-6 rounded-lg border border-subtle bg-raised p-5 shadow-e2 lg:p-10">
          <div className="flex gap-4">
            <div className="flex flex-1 flex-col gap-1.5">
              <Logo />
              <p className="t-caption text-tertiary">Issued via Fitwell on behalf of the practitioner</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Overline tone="brand">{r.no ? 'Receipt' : 'Payment'}</Overline>
              <p className="t-title text-primary">{r.no || r.ref}</p>
              <Tag tone={tone}>{label}</Tag>
            </div>
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="flex flex-col gap-1">
              <Overline>From</Overline>
              <p className="t-body-strong text-primary">
                {r.practitioner.fullName || r.practitioner.name} · {r.practitioner.role}
              </p>
              {r.practitioner.clinic && <p className="t-caption text-secondary">{r.practitioner.clinic.name}</p>}
            </div>
            <div className="flex flex-col gap-1">
              <Overline>To</Overline>
              <p className="t-body-strong text-primary">{r.client.full || r.client.name}</p>
              {r.client.city && <p className="t-caption text-secondary">{r.client.city}</p>}
            </div>
            <div className="flex flex-col gap-1">
              <Overline>Details</Overline>
              <p className="t-body-strong text-primary">{dateLong(r.at)}</p>
              {r.booking && <p className="t-caption text-secondary">Booking {r.booking}</p>}
              <p className="t-caption text-secondary">
                {r.method} · ref {r.ref}
              </p>
            </div>
          </div>
          <div className="flex gap-3 border-t border-subtle pt-4">
            <div className="flex-1">
              <p className="t-body-strong text-primary">{r.line.title} × 1</p>
              <p className="t-caption text-secondary">{r.line.meta}</p>
            </div>
            <span className="t-body-strong text-primary">{inr(gross)}</span>
          </div>
          <div className="flex flex-col gap-1.5 lg:items-end">
            {[
              ['Subtotal', inr(gross)],
              r.creditUsed ? ['Fitwell credit', `– ${inr(r.creditUsed)}`] : null,
              ['GST (healthcare service)', 'Exempt'],
              r.refunded ? ['Refunded', `– ${inr(r.refunded)}`] : null,
              [r.held ? 'On hold' : 'Total paid', inr(r.total), true],
            ]
              .filter(Boolean)
              .map(([k, v, strong]) => (
                <div key={k} className="flex w-full justify-between gap-8 lg:w-[326px]">
                  <span className={strong ? 't-body-strong text-primary' : 't-body text-secondary'}>{k}</span>
                  <span className={strong ? 't-title text-brand' : 't-body text-primary'}>{v}</span>
                </div>
              ))}
          </div>
          <p className="t-caption text-tertiary">Questions about this receipt? Message your psychologist in Fitwell.</p>
        </article>
        <div className="hidden gap-3 lg:flex">
          <Button iconLeft="download" onClick={print}>
            Print / save as PDF
          </Button>
          <Button variant="secondary" to="/sessions?tab=Receipts">
            All receipts
          </Button>
        </div>
      </main>
      <BottomBar>
        <Button full iconLeft="download" onClick={print}>
          Print / save as PDF
        </Button>
      </BottomBar>
    </ClientShell>
  );
}
