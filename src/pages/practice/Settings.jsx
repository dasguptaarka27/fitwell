import { useEffect, useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Toggle } from '../../components/ui/Controls';
import { Card, Overline } from '../../components/ui/Surface';
import { FormError, Alert, PageSkeleton, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { PracticeShell, PageHeader } from '../../components/layout/Shells';
import { MobileTopBar } from '../../components/layout/MobileChrome';
import { NotificationSettings, SecuritySettings, PrivacySettings, HelpSection } from '../client/Me';
import { api } from '../../api';
import { useAuth } from '../../state/Auth';
import { fieldError, useMutation, useQuery } from '../../lib/hooks';

const SECTIONS = [
  ['account', 'user', 'Account'],
  ['listing', 'eye', 'Listing & bookings'],
  ['payouts', 'wallet', 'Payouts'],
  ['notifications', 'bell', 'Notifications'],
  ['security', 'lock', 'Sign-in & security'],
  ['privacy', 'file', 'Data & account'],
  ['help', 'info', 'Help'],
];

function Account() {
  const { user } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ first: user.first, last: user.last, email: user.email || '', phone: user.phone || '' });
  const m = useMutation(() => api.auth.updateAccount(f));
  const dirty = f.first !== user.first || f.last !== user.last || f.email !== (user.email || '') || f.phone !== (user.phone || '');
  const fe = (k) => fieldError(m.error, k);
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <Input label="First name" value={f.first} onChange={(v) => setF((x) => ({ ...x, first: v }))} status={fe('first') ? 'error' : 'default'} hint={fe('first')} />
        <Input label="Last name" value={f.last} onChange={(v) => setF((x) => ({ ...x, last: v }))} />
        <Input label="Work email" type="email" value={f.email} onChange={(v) => setF((x) => ({ ...x, email: v }))} status={fe('email') ? 'error' : 'default'} hint={fe('email') || 'Used for sign-in and invoices.'} />
        <Input label="Mobile" type="tel" value={f.phone} onChange={(v) => setF((x) => ({ ...x, phone: v }))} status={fe('phone') ? 'error' : 'default'} hint={fe('phone') || 'Shared with clients only if you allow it, after an in-person booking.'} />
      </div>
      <p className="t-caption text-tertiary">Your photo and practice details are edited separately in About you and Public profile.</p>
      <FormError error={m.error && !['first', 'email', 'phone'].includes(m.error.field) ? m.error : null} />
      <div className="flex gap-2.5">
        <Button
          size="M"
          disabled={!dirty}
          loading={m.loading}
          onClick={async () => {
            try {
              await m.run();
              toast.success('Account updated.');
            } catch {
              /* shown */
            }
          }}
        >
          Save changes
        </Button>
        <Button size="M" variant="secondary" to="/practice/about-you">
          Edit about you
        </Button>
      </div>
    </Card>
  );
}

function Listing() {
  const q = useQuery(() => api.practice.me(), []);
  const toast = useToast();
  const pause = useMutation((paused) => api.practice.setPaused({ paused }));
  const sync = useMutation((on) => api.practice.setCalendarSync({ on }));
  const p = q.data;
  if (!p) return q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={2} cols="" />;
  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="t-body-strong text-primary">Accept new clients</p>
            <p className="t-caption text-tertiary">{p.intake.paused ? 'Paused — only existing clients can book.' : 'You appear in matches and new clients can request you.'}</p>
          </div>
          <span className={pause.loading ? 'pointer-events-none opacity-50' : ''}>
            <Toggle
              checked={!p.intake.paused}
              onChange={async (v) => {
                try {
                  await pause.run(!v);
                  toast.success(v ? 'You’re taking new clients again.' : 'New bookings paused.');
                } catch (e) {
                  toast.error(e);
                }
              }}
              label="Accept new clients"
            />
          </span>
        </div>
        <div className="flex items-center gap-3 border-t border-subtle pt-4">
          <div className="flex-1">
            <p className="t-body-strong text-primary">Google Calendar</p>
            <p className="t-caption text-tertiary">{p.gcal ? `Connected as ${p.gcal.email}. Busy times stay hidden from clients.` : 'Connect so your personal busy times block slots automatically.'}</p>
          </div>
          <Button
            size="M"
            variant={p.gcal ? 'ghost' : 'secondary'}
            loading={sync.loading}
            onClick={async () => {
              try {
                await sync.run(!p.gcal);
                toast.success(p.gcal ? 'Google Calendar disconnected.' : 'Google Calendar connected.');
              } catch (e) {
                toast.error(e);
              }
            }}
          >
            {p.gcal ? 'Disconnect' : 'Connect'}
          </Button>
        </div>
      </Card>
      <Card className="flex flex-col gap-2 p-5">
        <Overline>Edit what clients see</Overline>
        {[
          ['Public profile', '/practice/profile/edit'],
          ['Pricing & plans', '/practice/onboarding/pricing'],
          ['Availability & intake limits', '/practice/onboarding/availability'],
          ['Credentials', '/practice/onboarding/credentials'],
        ].map(([l, to]) => (
          <Button key={l} variant="ghost" size="M" to={to} className="!justify-start" icon="chevron-right">
            {l}
          </Button>
        ))}
      </Card>
    </div>
  );
}

function Payouts() {
  const q = useQuery(() => api.practice.me(), []);
  const toast = useToast();
  const [f, setF] = useState({ holder: '', account: '', ifsc: '' });
  const [editing, setEditing] = useState(false);
  const m = useMutation(() => api.practice.setBank(f));
  const p = q.data;
  useEffect(() => {
    if (p && !p.bank) setEditing(true);
  }, [p?.bank]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={1} cols="" />;
  const fe = (k) => fieldError(m.error, k);
  return (
    <div className="flex flex-col gap-5">
      {p.bank && !editing && (
        <Card className="flex items-center gap-3 p-5">
          <Icon name="wallet" size={20} className="text-icon-brand" />
          <div className="flex-1">
            <p className="t-body-strong text-primary">
              {p.bank.name} ••{p.bank.last4}
            </p>
            <p className="t-caption text-tertiary">{p.bank.holder} · paid out monthly, on the last day</p>
          </div>
          <Button size="M" variant="secondary" onClick={() => setEditing(true)}>
            Change
          </Button>
        </Card>
      )}
      {editing && (
        <Card className="flex flex-col gap-4 p-5">
          <Overline>{p.bank ? 'Change bank account' : 'Add a bank account'}</Overline>
          <Input label="Account holder" value={f.holder} onChange={(v) => setF((x) => ({ ...x, holder: v }))} status={fe('holder') ? 'error' : 'default'} hint={fe('holder')} />
          <Input label="Account number" inputMode="numeric" value={f.account} onChange={(v) => setF((x) => ({ ...x, account: v.replace(/\D/g, '') }))} status={fe('account') ? 'error' : 'default'} hint={fe('account')} />
          <Input label="IFSC" value={f.ifsc} onChange={(v) => setF((x) => ({ ...x, ifsc: v.toUpperCase() }))} placeholder="HDFC0001234" status={fe('ifsc') ? 'error' : 'default'} hint={fe('ifsc')} />
          <FormError error={m.error && !m.error.field ? m.error : null} />
          <div className="flex gap-2.5">
            <Button
              size="M"
              loading={m.loading}
              onClick={async () => {
                try {
                  await m.run();
                  setEditing(false);
                  setF({ holder: '', account: '', ifsc: '' });
                  toast.success('Bank account saved. We’ll send a ₹1 test deposit.');
                } catch {
                  /* shown */
                }
              }}
            >
              Save bank account
            </Button>
            {p.bank && (
              <Button size="M" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
          </div>
        </Card>
      )}
      <Alert tone="info">Payouts happen on the last day of each month for payments captured that month, minus payment processing. Your subscription is billed separately; no commission is deducted from client sessions.</Alert>
      <Button size="M" variant="secondary" to="/practice/earnings" className="w-fit">
        See earnings
      </Button>
    </div>
  );
}

const VIEW = { account: Account, listing: Listing, payouts: Payouts, notifications: NotificationSettings, security: SecuritySettings, privacy: PrivacySettings, help: HelpSection };

export default function PracticeSettings() {
  const { section = 'account' } = useParams();
  const navigate = useNavigate();
  const View = VIEW[section] || Account;
  const title = SECTIONS.find(([k]) => k === section)?.[2] || 'Account';
  return (
    <PracticeShell mobileTopBar={<MobileTopBar title="Settings" onBack={() => navigate('/practice/dashboard')} />}>
      <PageHeader className="hidden lg:flex" title="Settings" subtitle="Your account, listing, payouts and security." />
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:hidden">
        {SECTIONS.map(([k, , l]) => (
          <NavLink key={k} to={`/practice/settings/${k}`} className={({ isActive }) => `shrink-0 rounded-full px-3.5 py-2 t-label ${isActive || (k === 'account' && section === 'account') ? 'bg-brand text-on-brand' : 'border border-default bg-surface text-primary'}`}>
            {l}
          </NavLink>
        ))}
      </div>
      <div className="flex gap-8">
        <nav aria-label="Settings sections" className="hidden w-60 shrink-0 flex-col gap-1 lg:flex">
          {SECTIONS.map(([k, icon, l]) => (
            <NavLink key={k} to={`/practice/settings/${k}`} className={({ isActive }) => `flex h-10 items-center gap-2.5 rounded-md px-3 t-label ${isActive || (k === 'account' && section === 'account') ? 'border border-subtle bg-surface text-primary' : 'text-secondary hover:text-primary'}`}>
              <Icon name={icon} size={18} />
              {l}
            </NavLink>
          ))}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <h2 className="t-h2 text-primary">{title}</h2>
          <View />
        </div>
      </div>
    </PracticeShell>
  );
}
