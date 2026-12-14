import { useState } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Sheet from '../../components/ui/Sheet';
import { Toggle } from '../../components/ui/Controls';
import { Avatar } from '../../components/ui/Media';
import { Card, Overline } from '../../components/ui/Surface';
import { SkeletonCard, ErrorState, EmptyState, FormError, Alert } from '../../components/ui/States';
import { ConfirmDialog, useDialog } from '../../components/ui/Dialogs';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, TabBar } from '../../components/layout/MobileChrome';
import { PasswordInput, StrengthMeter } from '../auth/AuthParts';
import { ReceiptRows } from './Sessions';
import { api, inr, displayName, faceOf } from '../../api';
import { useAuth } from '../../state/Auth';
import { useApp } from '../../state/AppState';
import { fieldError, useCopy, useMutation, useQuery } from '../../lib/hooks';
import { monShort, dateLong } from '../../lib/dates';

const SECTIONS = [
  ['profile', 'user', 'Profile'],
  ['preferences', 'rupee', 'Budget & preferences'],
  ['payments', 'wallet', 'Payments & receipts'],
  ['saved', 'bookmark', 'Saved'],
  ['notifications', 'bell', 'Notifications'],
  ['security', 'lock', 'Sign-in & security'],
  ['privacy', 'eye', 'Privacy & data'],
  ['help', 'info', 'Help & support'],
];

function Tiles() {
  const { filters } = useApp();
  const { user } = useAuth();
  const c = user.client;
  const tiles = [
    { over: 'Budget per session', icon: 'edit', value: `${inr(filters.budget[0])} – ${filters.budget[1] >= 2500 ? '2,500+' : filters.budget[1].toLocaleString('en-IN')}`, cap: 'Used to sort matches', bg: 'bg-brand-muted', to: '/intake' },
    { over: 'How you meet', icon: 'edit', value: filters.meet === 'Either' ? 'Online or in-person' : filters.meet, cap: c.location ? `Within ${c.radiusKm} km of ${c.location.split(',')[0]}` : 'Add your area for in-person', bg: 'bg-accent-subtle', to: '/intake' },
    { over: 'Payment', icon: 'wallet', value: c.defaultPay === 'card' && c.cards[0] ? `${c.cards[0].brand} ••${c.cards[0].last4}` : c.upi ? `UPI · ${c.upi}` : 'Not set up', cap: `${c.cards.length} card${c.cards.length === 1 ? '' : 's'} saved${c.credit ? ` · ${inr(c.credit)} credit` : ''}`, bg: 'bg-lilac', to: '/me/payments' },
    { over: 'Preferences', icon: 'settings', value: filters.feel.join(', ') || 'Any feel', cap: [filters.gender.join(', '), filters.languages.join(', ')].filter(Boolean).join(' · ') || 'No other preferences', bg: 'bg-butter', to: '/intake' },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {tiles.map((t) => (
        <Link key={t.over} to={t.to} className={`flex flex-col gap-1.5 rounded-xl p-4 text-left ${t.bg}`}>
          <span className="flex items-center justify-between">
            <span className="t-overline text-secondary">{t.over}</span>
            <Icon name={t.icon} size={16} className="text-icon-secondary" />
          </span>
          <span className="t-title text-primary">{t.value}</span>
          <span className="t-caption text-tertiary">{t.cap}</span>
        </Link>
      ))}
    </div>
  );
}

function Saved({ compact }) {
  const q = useQuery(() => api.client.saved(), []);
  const toast = useToast();
  const remove = useMutation((id) => api.client.toggleSaved(id));
  return (
    <Card className="flex flex-col gap-3.5 p-5">
      <div className="flex items-center">
        <Overline className="flex-1">Saved psychologists</Overline>
        {compact && (
          <Link to="/me/saved" className="t-label-s text-brand">
            See all
          </Link>
        )}
      </div>
      {q.loading && !q.data ? (
        <SkeletonCard lines={1} className="border-0 p-0" />
      ) : q.error && !q.data ? (
        <ErrorState compact error={q.error} onRetry={q.reload} className="border-0 p-0" />
      ) : !q.data.length ? (
        <p className="t-body text-tertiary">Tap Save on a profile to keep it here.</p>
      ) : (
        (compact ? q.data.slice(0, 3) : q.data).map((p) => (
          <div key={p.id} className="flex items-center gap-3">
            <Link to={`/psychologist/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={p.face} label={p.name} size="M" />
              <span className="min-w-0">
                <span className="block t-label text-primary">{p.name}</span>
                <span className="block t-caption text-tertiary">
                  {p.role} · {inr(p.price)}/session · next {p.nextOpen}
                </span>
              </span>
            </Link>
            {!compact && (
              <Button size="M" variant="secondary" to={`/book/${p.id}`}>
                Book
              </Button>
            )}
            <button
              type="button"
              aria-label={`Remove ${p.name} from saved`}
              disabled={remove.loading}
              onClick={async () => {
                try {
                  await remove.run(p.id);
                  toast.success(`${p.first} removed from saved.`, { action: { label: 'Undo', onClick: () => api.client.toggleSaved(p.id).catch(() => {}) } });
                } catch (e) {
                  toast.error(e);
                }
              }}
              className="p-2 text-icon-brand disabled:opacity-40"
            >
              <Icon name="bookmark" size={18} />
            </button>
          </div>
        ))
      )}
    </Card>
  );
}

function SectionLinks() {
  return (
    <Card className="px-5 py-1">
      {SECTIONS.filter(([k]) => k !== 'profile').map(([key, icon, title], i) => (
        <Link key={key} to={`/me/${key}`} className={`flex w-full items-center gap-3 py-3.5 text-left ${i ? 'border-t border-subtle' : ''}`}>
          <Icon name={icon} size={20} className="text-icon-brand" />
          <span className="min-w-0 flex-1 t-label text-primary">{title}</span>
          <Icon name="chevron-right" size={18} className="text-icon-secondary" />
        </Link>
      ))}
    </Card>
  );
}

function ProfileHead({ big }) {
  const { user } = useAuth();
  return (
    <div className="flex items-center gap-4">
      <Avatar name={faceOf(user)} label={displayName(user)} size={big ? 'XL' : 'L'} />
      <div className="min-w-0 flex-1">
        <p className={big ? 't-h1 text-primary' : 't-h2 text-primary'}>{displayName(user)}</p>
        <p className="t-caption text-tertiary">
          {[user.phone, user.email].filter(Boolean).join(' · ')} · member since {monShort(user.createdAt)} {new Date(user.createdAt).getFullYear()}
        </p>
      </div>
      <Button variant="secondary" size="M" to="/me/profile/edit">
        Edit
      </Button>
    </div>
  );
}

/* ── Sections ───────────────────────────────────────────────────────────── */
function AddCardSheet({ open, onClose }) {
  const [f, setF] = useState({ number: '', exp: '', cvv: '' });
  const toast = useToast();
  const m = useMutation(() => api.client.addCard(f));
  return (
    <Sheet
      open={open}
      onClose={() => !m.loading && onClose()}
      width="lg:w-[460px]"
      title={<p className="t-h2 text-primary">Add a card</p>}
      footer={
        <Button
          full
          loading={m.loading}
          loadingText="Verifying card…"
          onClick={async () => {
            try {
              await m.run();
              toast.success('Card saved.');
              setF({ number: '', exp: '', cvv: '' });
              onClose();
            } catch {
              /* shown */
            }
          }}
        >
          Save card
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Input label="Card number" inputMode="numeric" value={f.number} onChange={(v) => setF((x) => ({ ...x, number: v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim() }))} placeholder="4242 4242 4242 4242" status={fieldError(m.error, 'number') ? 'error' : 'default'} hint={fieldError(m.error, 'number')} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Expiry" placeholder="MM/YY" value={f.exp} onChange={(v) => { const d = v.replace(/\D/g, '').slice(0, 4); setF((x) => ({ ...x, exp: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d })); }} status={fieldError(m.error, 'exp') ? 'error' : 'default'} hint={fieldError(m.error, 'exp')} />
          <Input label="CVV" type="password" inputMode="numeric" value={f.cvv} onChange={(v) => setF((x) => ({ ...x, cvv: v.replace(/\D/g, '').slice(0, 4) }))} status={fieldError(m.error, 'cvv') ? 'error' : 'default'} hint={fieldError(m.error, 'cvv')} />
        </div>
        <FormError error={m.error && !['number', 'exp', 'cvv'].includes(m.error.field) ? m.error : null} />
        <p className="t-caption text-tertiary">We save only the brand, last four digits and expiry. Test card 4000 0000 0000 0002 is declined.</p>
      </div>
    </Sheet>
  );
}

function Payments() {
  const { user } = useAuth();
  const c = user.client;
  const toast = useToast();
  const [upi, setUpi] = useState(c.upi || '');
  const [adding, setAdding] = useState(false);
  const [dlg, openDialog] = useDialog();
  const saveUpi = useMutation(() => api.client.setUpi({ upiId: upi }));
  const setDefault = useMutation((method) => api.client.setDefaultPay({ method }));
  const rq = useQuery(() => api.client.receipts(), []);
  return (
    <div className="flex flex-col gap-5">
      {c.credit > 0 && <Alert tone="success" title={`${inr(c.credit)} Fitwell credit`}>Applied automatically to your next booking.</Alert>}
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center">
          <Overline className="flex-1">UPI</Overline>
          {c.defaultPay === 'upi' ? <span className="t-label-s text-brand">Default</span> : c.upi && <button type="button" className="t-label-s text-brand" onClick={() => setDefault.run('upi').then(() => toast.success('UPI is now your default.')).catch(toast.error)}>Make default</button>}
        </div>
        <div className="flex items-end gap-2.5">
          <Input className="flex-1" label="UPI ID" value={upi} onChange={(v) => setUpi(v.trim())} placeholder="name@okbank" status={fieldError(saveUpi.error, 'upi') ? 'error' : 'default'} hint={fieldError(saveUpi.error, 'upi')} />
          <Button
            size="M"
            className="mb-1.5"
            variant="secondary"
            disabled={upi === (c.upi || '')}
            loading={saveUpi.loading}
            onClick={async () => {
              try {
                await saveUpi.run();
                toast.success(upi ? 'UPI ID saved.' : 'UPI ID removed.');
              } catch {
                /* shown */
              }
            }}
          >
            Save
          </Button>
        </div>
        <FormError error={saveUpi.error && !saveUpi.error.field ? saveUpi.error : null} />
      </Card>
      <Card className="flex flex-col gap-3 p-5">
        <div className="flex items-center">
          <Overline className="flex-1">Cards</Overline>
          <button type="button" className="t-label-s text-brand" onClick={() => setAdding(true)}>
            + Add card
          </button>
        </div>
        {!c.cards.length && <p className="t-body text-tertiary">No saved cards.</p>}
        {c.cards.map((k) => (
          <div key={k.id} className="flex items-center gap-3 rounded-md border border-subtle p-3">
            <Icon name="wallet" size={18} className="text-icon-brand" />
            <span className="flex-1 t-label text-primary">
              {k.brand} ending {k.last4} · exp {k.exp}
            </span>
            {c.defaultPay === 'card' && c.cards[0].id === k.id ? <span className="t-label-s text-brand">Default</span> : <button type="button" className="t-label-s text-brand" onClick={() => setDefault.run('card').then(() => toast.success('Cards are now your default.')).catch(toast.error)}>Default</button>}
            <button
              type="button"
              className="t-label-s text-danger"
              onClick={() =>
                openDialog({
                  title: `Remove ${k.brand} ending ${k.last4}?`,
                  body: 'You can add it again anytime.',
                  confirmLabel: 'Remove card',
                  tone: 'danger',
                  onConfirm: async () => {
                    await api.client.removeCard({ id: k.id });
                    toast.success('Card removed.');
                  },
                })
              }
            >
              Remove
            </button>
          </div>
        ))}
      </Card>
      <Card className="px-5 py-2">
        <Overline className="py-3">Receipts</Overline>
        {rq.loading && !rq.data ? <SkeletonCard lines={2} className="border-0 p-0" /> : rq.error && !rq.data ? <ErrorState compact error={rq.error} onRetry={rq.reload} className="border-0" /> : <ReceiptRows receipts={rq.data} />}
      </Card>
      <AddCardSheet open={adding} onClose={() => setAdding(false)} />
      {dlg}
    </div>
  );
}

const NOTIFY = [
  ['reminders', 'Session reminders', '1 day before each session'],
  ['push', 'App notifications', 'Bookings, messages and receipts'],
  ['sms', 'SMS', 'Confirmations and changes only'],
  ['email', 'Email', 'Receipts and confirmations'],
  ['marketing', 'Tips & product news', 'Occasional — never shared'],
];

export function NotificationSettings() {
  const { user } = useAuth();
  const toast = useToast();
  const [pending, setPending] = useState(null);
  const n = user.settings.notify;
  const set = async (k, v) => {
    setPending(k);
    try {
      await api.auth.updateSettings({ notify: { [k]: v } });
      toast.success(`${NOTIFY.find((x) => x[0] === k)[1]} ${v ? 'on' : 'off'}.`);
    } catch (e) {
      toast.error(e);
    } finally {
      setPending(null);
    }
  };
  return (
    <Card className="px-5 py-1">
      {NOTIFY.filter(([k]) => user.role === 'client' || k !== 'reminders').map(([k, title, sub], i) => (
        <div key={k} className={`flex items-center gap-3 py-3.5 ${i ? 'border-t border-subtle' : ''}`}>
          <div className="min-w-0 flex-1">
            <p className="t-label text-primary">{title}</p>
            <p className="t-caption text-tertiary">{sub}</p>
          </div>
          <span className={pending === k ? 'pointer-events-none opacity-50' : ''}>
            <Toggle checked={!!n[k]} onChange={(v) => set(k, v)} label={title} />
          </span>
        </div>
      ))}
    </Card>
  );
}

export function SecuritySettings() {
  const { user, signOut } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [mismatch, setMismatch] = useState(false);
  const m = useMutation(() => api.auth.changePassword({ current: f.current, next: f.next }));
  const link = useMutation((provider) => api.auth.linkProvider({ provider }));
  const unlink = useMutation((provider) => api.auth.unlinkProvider({ provider }));
  const hasPw = user.password !== null && user.password !== undefined;
  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4 p-5">
        <Overline>{hasPw ? 'Change password' : 'Set a password'}</Overline>
        {!hasPw && <p className="t-caption text-secondary">You sign in with {user.providers.join(' or ') || 'your phone'}. Add a password to sign in with email too.</p>}
        <form
          className="flex flex-col gap-3"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            setMismatch(false);
            if (f.next !== f.confirm) return setMismatch(true);
            try {
              await m.run();
              setF({ current: '', next: '', confirm: '' });
              toast.success('Password updated.');
            } catch {
              /* shown */
            }
            return undefined;
          }}
        >
          {hasPw && <PasswordInput label="Current password" value={f.current} onChange={(v) => setF((x) => ({ ...x, current: v }))} error={fieldError(m.error, 'current')} />}
          <PasswordInput label="New password" value={f.next} onChange={(v) => setF((x) => ({ ...x, next: v }))} autoComplete="new-password" error={fieldError(m.error, 'next')} hint="At least 8 characters, with a letter and a number." />
          <StrengthMeter value={f.next} />
          <PasswordInput label="Confirm new password" value={f.confirm} onChange={(v) => setF((x) => ({ ...x, confirm: v }))} autoComplete="new-password" error={mismatch ? 'Passwords don’t match.' : undefined} />
          <FormError error={m.error && !['current', 'next'].includes(m.error.field) ? m.error : null} />
          <Button type="submit" size="M" className="w-fit" loading={m.loading} disabled={!f.next}>
            {hasPw ? 'Update password' : 'Set password'}
          </Button>
        </form>
      </Card>
      <Card className="flex flex-col gap-3 p-5">
        <Overline>Sign-in methods</Overline>
        {[
          ['phone', 'Mobile number', user.phone || 'Not added', null],
          ['message', 'Email & password', user.email ? `${user.email}${hasPw ? '' : ' · no password yet'}` : 'Not added', null],
          ['globe', 'Google', user.providers.includes('google') ? 'Connected' : 'Not connected', 'google'],
          ['user', 'Apple', user.providers.includes('apple') ? 'Connected' : 'Not connected', 'apple'],
        ].map(([icon, title, sub, prov]) => (
          <div key={title} className="flex items-center gap-3 rounded-md border border-subtle p-3">
            <Icon name={icon} size={18} className="text-icon-brand" />
            <span className="min-w-0 flex-1">
              <span className="block t-label text-primary">{title}</span>
              <span className="block truncate t-caption text-tertiary">{sub}</span>
            </span>
            {prov && (
              <Button
                size="M"
                variant={user.providers.includes(prov) ? 'ghost' : 'secondary'}
                onClick={async () => {
                  try {
                    if (user.providers.includes(prov)) {
                      await unlink.run(prov);
                      toast.success(`${title} disconnected.`);
                    } else {
                      await link.run(prov);
                      toast.success(`${title} connected.`);
                    }
                  } catch (e) {
                    toast.error(e);
                  }
                }}
              >
                {user.providers.includes(prov) ? 'Disconnect' : 'Connect'}
              </Button>
            )}
          </div>
        ))}
      </Card>
      <Button variant="secondary" iconLeft="arrow-right" onClick={signOut} className="w-fit">
        Sign out
      </Button>
    </div>
  );
}

export function PrivacySettings() {
  const { user } = useAuth();
  const [exp, setExp] = useState(null);
  const [del, setDel] = useState(false);
  const [state, copy] = useCopy();
  const navigate = useNavigate();
  const toast = useToast();
  const m = useMutation(() => (user.role === 'client' ? api.client.exportData() : api.practice.me()));
  const text = exp ? JSON.stringify(exp, null, 2) : '';
  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-3 p-5">
        <Overline>Your data</Overline>
        <p className="t-body text-secondary">{user.role === 'client' ? 'Download everything Fitwell holds about you: profile, sessions, payments, check-ins and messages. Private session notes belong to your psychologist and aren’t included.' : 'Download your practice profile and settings.'}</p>
        <Button
          size="M"
          variant="secondary"
          iconLeft="download"
          className="w-fit"
          loading={m.loading}
          loadingText="Preparing…"
          onClick={async () => {
            try {
              setExp(await m.run());
            } catch (e) {
              toast.error(e);
            }
          }}
        >
          Export my data
        </Button>
      </Card>
      <Card className="flex flex-col gap-3 border-danger p-5">
        <Overline>Delete account</Overline>
        <p className="t-body text-secondary">
          {user.role === 'client' ? 'Upcoming sessions are cancelled and refunded in full, then your account is closed. Receipts are kept for 8 years as required by tax law.' : 'Your profile is removed from matches and upcoming sessions are cancelled with full refunds to clients.'}
        </p>
        <Button size="M" variant="danger" className="w-fit" onClick={() => setDel(true)}>
          Delete my account
        </Button>
      </Card>
      <Sheet
        open={!!exp}
        onClose={() => setExp(null)}
        title={<p className="t-h2 text-primary">Your data export</p>}
        footer={
          <div className="flex flex-col gap-2.5 lg:flex-row lg:justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                try {
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
                  a.download = 'fitwell-data.json';
                  a.click();
                  toast.success('Download started.');
                } catch {
                  toast.error('Downloads are blocked here — copy the text instead.');
                }
              }}
            >
              Download .json
            </Button>
            <Button onClick={() => copy(text)}>{state === 'copied' ? 'Copied' : state === 'failed' ? 'Couldn’t copy' : 'Copy to clipboard'}</Button>
          </div>
        }
      >
        <pre className="max-h-[50vh] overflow-auto rounded-md bg-subtle p-3 text-[12px] leading-5 text-secondary">{text}</pre>
      </Sheet>
      <ConfirmDialog
        open={del}
        onClose={() => setDel(false)}
        title="Delete your account?"
        body="This can’t be undone. You’ll be signed out straight away."
        typeToConfirm="DELETE"
        confirmLabel="Delete account"
        tone="danger"
        cancelLabel="Cancel"
        onConfirm={async () => {
          await api.auth.deleteAccount({ confirm: 'DELETE' });
          navigate(user.role === 'practitioner' ? '/practice' : '/', { replace: true });
          toast.success('Your account was deleted.');
        }}
      />
    </div>
  );
}

const FAQ = [
  ['How does cancelling work?', 'Cancel or reschedule free up to 24 hours before (or your psychologist’s own window). Later than that, their late-cancellation fee applies.'],
  ['When am I charged?', 'We hold the payment when you request and charge it only once your psychologist confirms. If they can’t, the hold is released in full.'],
  ['Who sees my answers?', 'Your psychologist sees your first name and what you chose to share in the request. Fit check-ins are anonymous unless you choose to share your name.'],
];
export function HelpSection() {
  return (
    <div className="flex flex-col gap-4">
      {FAQ.map(([q, a]) => (
        <details key={q} className="group rounded-lg border border-subtle bg-surface p-4">
          <summary className="flex cursor-pointer list-none items-center gap-3 t-label text-primary">
            <span className="flex-1">{q}</span>
            <Icon name="chevron-down" size={16} className="text-icon-secondary transition-transform group-open:rotate-180" />
          </summary>
          <p className="pt-2 t-body text-secondary">{a}</p>
        </details>
      ))}
      <Card className="flex flex-col gap-3 p-5">
        <Overline>Talk to a human</Overline>
        <p className="t-body text-secondary">Mon–Sat, 9 AM – 8 PM IST. We usually reply within an hour.</p>
        <Button size="M" variant="secondary" iconLeft="message" href="mailto:care@fitwell.in" className="w-fit">
          Email care@fitwell.in
        </Button>
      </Card>
      <Alert tone="warning" title="In crisis?">
        Fitwell isn’t an emergency service. In India, call 112 for emergencies or Tele-MANAS on 14416 (free, 24×7).
      </Alert>
    </div>
  );
}

function Profile() {
  const { user } = useAuth();
  const c = user.client;
  const rows = [
    ['Name', `${user.first} ${user.last}`.trim()],
    ['Date of birth', c.dob ? dateLong(new Date(c.dob).getTime()) : 'Not added'],
    ['City', c.city || 'Not added'],
    ['Pronouns', c.pronouns],
    ['Email', user.email || 'Not added'],
    ['Mobile', user.phone || 'Not added'],
  ];
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-center gap-3 border-b border-subtle pb-4">
        <Avatar name={faceOf(user)} label={displayName(user)} size="L" />
        <div className="min-w-0">
          <p className="t-body-strong text-primary">{displayName(user)}</p>
          <p className="t-caption text-tertiary">Your Fitwell profile</p>
        </div>
      </div>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-subtle pb-3 last:border-0 last:pb-0">
          <span className="t-label text-secondary">{k}</span>
          <span className="text-right t-label text-primary">{v}</span>
        </div>
      ))}
      <Button variant="secondary" size="M" to="/me/profile/edit" className="w-fit">
        Edit details
      </Button>
    </Card>
  );
}

function Preferences() {
  return (
    <div className="flex flex-col gap-4">
      <Tiles />
      <Button variant="secondary" size="M" to="/intake" className="w-fit" iconLeft="edit">
        Edit my answers
      </Button>
    </div>
  );
}

const SECTION_VIEW = {
  profile: Profile,
  preferences: Preferences,
  payments: Payments,
  saved: () => <Saved />,
  notifications: NotificationSettings,
  security: SecuritySettings,
  privacy: PrivacySettings,
  help: HelpSection,
};

/** C10 Me — profile, preference tiles, saved psychologists and settings (each row opens a real section). */
export default function Me() {
  const { section } = useParams();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const View = section && SECTION_VIEW[section];
  const title = section && SECTIONS.find(([k]) => k === section)?.[2];

  return (
    <ClientShell active="Home">
      {/* Mobile */}
      {View ? (
        <>
          <MobileTopBar title={title} onBack={() => navigate('/me')} />
          <main className="flex flex-col gap-5 px-5 pb-8 pt-2 lg:hidden">
            <View />
          </main>
        </>
      ) : (
        <main className="flex flex-col gap-5 px-5 pb-8 pt-4 lg:hidden">
          <h1 className="t-h1 text-primary">Me</h1>
          <ProfileHead />
          <Tiles />
          <Saved compact />
          <SectionLinks />
          <button type="button" onClick={signOut} className="w-fit py-2 t-label text-danger">
            Sign out
          </button>
        </main>
      )}
      <TabBar />

      {/* Desktop */}
      <main className="mx-auto hidden max-w-app gap-8 px-12 pb-12 pt-6 lg:flex">
        <nav aria-label="Settings" className="flex w-60 shrink-0 flex-col gap-1">
          {SECTIONS.map(([key, icon, label]) => (
            <NavLink
              key={key}
              to={key === 'profile' ? '/me' : `/me/${key}`}
              end
              className={({ isActive }) => `flex h-10 items-center gap-2.5 rounded-md px-3 t-label ${isActive || (key === 'profile' && section === 'profile') ? 'border border-subtle bg-surface text-primary' : 'text-secondary hover:text-primary'}`}
            >
              <Icon name={icon} size={18} />
              {label}
            </NavLink>
          ))}
          <button type="button" onClick={signOut} className="mt-3 flex h-10 items-center gap-2.5 rounded-md px-3 t-label text-danger">
            <Icon name="arrow-right" size={18} />
            Sign out
          </button>
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {View && section !== 'profile' ? (
            <>
              <h1 className="t-h1 text-primary">{title}</h1>
              <View />
            </>
          ) : (
            <>
              <ProfileHead big />
              <Tiles />
              <div className="grid grid-cols-2 gap-6">
                <Saved compact />
                <Profile />
              </div>
            </>
          )}
        </div>
      </main>
    </ClientShell>
  );
}
