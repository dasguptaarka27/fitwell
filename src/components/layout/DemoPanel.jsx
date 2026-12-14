import { useEffect, useState } from 'react';
import Icon from '../ui/Icon';
import Button from '../ui/Button';
import { Segmented } from '../ui/Controls';
import { Avatar } from '../ui/Media';
import { useDialog } from '../ui/Dialogs';
import { useToast } from '../ui/Toast';
import {
  api,
  NETWORK_MODES,
  getNetwork,
  setNetwork,
  onNetwork,
  resetDb,
  advanceClock,
  setClockOffset,
  clockOffset,
  getDb,
  now,
  DEMO_PASSWORD,
  isUpcoming,
} from '../../api';
import { useAuth } from '../../state/Auth';
import { HOUR, DAY, MIN, when } from '../../lib/dates';
import { useNavigate } from 'react-router-dom';

/*
 * Demo controls — not part of the product. Lets reviewers make the network
 * slow / flaky / offline (to see loading and error states), fast-forward the
 * clock (to open a video room or expire a request), switch demo accounts and
 * reset the data. Toggle with the "Demo" tab or Ctrl/⌘ + Shift + D.
 */
const ACCOUNTS = [
  { email: 'sana.kapoor@gmail.com', role: 'client', name: 'Sana K.', face: 'Sana', note: 'Client · 1 session done, 1 booked' },
  { email: 'neha@fitwell.demo', role: 'client', name: 'Neha T.', face: 'Neha', note: 'Client · custom package waiting' },
  { email: 'riya@calmpractice.in', role: 'practitioner', name: 'Riya A.', face: 'Riya', note: 'Psychologist · busy practice' },
  { email: 'meera@fitwell.demo', role: 'practitioner', name: 'Meera S.', face: 'Meera', note: 'Psychologist · new, no clients yet' },
];

export default function DemoPanel() {
  const [open, setOpen] = useState(false);
  const [net, setNet] = useState(getNetwork());
  const [offset, setOffset] = useState(clockOffset());
  const [dlg, openDialog] = useDialog();
  const toast = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => onNetwork(setNet), []);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const shift = (ms) => {
    advanceClock(ms);
    setOffset(clockOffset());
  };
  const jumpToNext = () => {
    const d = getDb();
    const mine = Object.values(d.sessions)
      .filter((s) => isUpcoming(s) && s.status === 'confirmed' && (s.clientId === user?.id || (user?.psychId && s.psychId === user.psychId)))
      .sort((a, b) => a.start - b.start)[0];
    if (!mine) {
      toast.info('No confirmed upcoming session for this account.');
      return;
    }
    const target = mine.start - 5 * MIN;
    if (target > now()) shift(target - now());
    toast.success(`Clock moved to 5 min before ${when(mine.start)}.`);
  };
  const signInAs = async (a) => {
    try {
      api.auth.signOut();
      await api.auth.signIn({ email: a.email, password: DEMO_PASSWORD, role: a.role });
      navigate(a.role === 'practitioner' ? '/practice/dashboard' : '/home');
      toast.success(`Signed in as ${a.name}`);
      setOpen(false);
    } catch (e) {
      toast.error(e);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="fixed right-0 top-[62%] z-[60] flex -translate-y-1/2 items-center gap-1 rounded-l-md bg-inverse py-2 pl-1.5 pr-1.5 t-label-s text-on-brand opacity-80 shadow-e2 hover:opacity-100 [writing-mode:vertical-rl]"
        title="Demo controls (Ctrl/⌘ + Shift + D)"
      >
        <Icon name="settings" size={14} className="rotate-90" />
        <span className="hidden lg:inline">Demo</span>
        {net !== 'normal' && <span className="h-2 w-2 rounded-full bg-accent" />}
      </button>
      {open && (
        <aside className="fixed inset-y-0 right-0 z-[65] flex w-[340px] max-w-[92vw] flex-col gap-5 overflow-y-auto bg-surface p-5 shadow-e3" aria-label="Demo controls">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <p className="t-overline text-accent">Demo only · not part of the product</p>
              <h2 className="t-h3 text-primary">Demo controls</h2>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close demo controls" className="flex h-9 w-9 items-center justify-center rounded-full bg-subtle text-icon-primary">
              <Icon name="x" size={16} />
            </button>
          </div>

          <section className="flex flex-col gap-2.5">
            <p className="t-label text-primary">Network</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(NETWORK_MODES).map(([k, m]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={net === k}
                  onClick={() => setNetwork(k)}
                  className={`rounded-md px-3 py-2.5 text-left t-label-s ${net === k ? 'bg-brand text-on-brand' : 'border border-subtle bg-surface text-primary hover:bg-brand-muted'}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="t-caption text-tertiary">Slow shows loading states; flaky and offline show error and retry states.</p>
          </section>

          <section className="flex flex-col gap-2.5">
            <p className="t-label text-primary">Clock</p>
            <p className="t-caption text-secondary">
              App time: <span className="text-primary">{when(now())}</span>
              {offset > 0 && ` · +${Math.round(offset / HOUR)} h`}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button size="M" variant="secondary" onClick={() => shift(HOUR)}>
                +1 h
              </Button>
              <Button size="M" variant="secondary" onClick={() => shift(DAY)}>
                +1 day
              </Button>
              <Button size="M" variant="secondary" onClick={() => shift(7 * DAY)}>
                +1 wk
              </Button>
            </div>
            <Button size="M" variant="secondary" iconLeft="video" onClick={jumpToNext} disabled={!user}>
              Jump to my next session
            </Button>
            {offset > 0 && (
              <Button
                size="M"
                variant="ghost"
                onClick={() => {
                  setClockOffset(0);
                  setOffset(0);
                }}
              >
                Back to real time
              </Button>
            )}
          </section>

          <section className="flex flex-col gap-2.5">
            <p className="t-label text-primary">Demo accounts</p>
            <p className="t-caption text-tertiary">Password for all: {DEMO_PASSWORD}</p>
            {ACCOUNTS.map((a) => (
              <button key={a.email} type="button" onClick={() => signInAs(a)} className={`flex items-center gap-3 rounded-md border p-2.5 text-left hover:bg-brand-muted ${user?.email === a.email ? 'border-brand' : 'border-subtle'}`}>
                <Avatar name={a.face} size="S" />
                <span className="min-w-0 flex-1">
                  <span className="block t-label text-primary">{a.name}</span>
                  <span className="block truncate t-caption text-tertiary">{a.note}</span>
                </span>
                {user?.email === a.email && <span className="t-label-s text-brand">Signed in</span>}
              </button>
            ))}
          </section>

          <section className="mt-auto flex flex-col gap-2">
            <Button
              size="M"
              variant="danger"
              iconLeft="repeat"
              onClick={() =>
                openDialog({
                  title: 'Reset all demo data?',
                  body: 'Every account, booking, message and setting goes back to the original sample data. You’ll be signed out.',
                  confirmLabel: 'Reset data',
                  tone: 'danger',
                  cancelLabel: 'Cancel',
                  onConfirm: async () => {
                    api.auth.signOut();
                    setClockOffset(0);
                    setOffset(0);
                    setNetwork('normal');
                    resetDb();
                    navigate('/');
                    toast.success('Demo data reset.');
                  },
                })
              }
            >
              Reset demo data
            </Button>
          </section>
          {dlg}
        </aside>
      )}
    </>
  );
}

/** Thin banner while the simulated network is offline. */
export function NetworkBanner() {
  const [net, setNet] = useState(getNetwork());
  useEffect(() => onNetwork(setNet), []);
  if (net !== 'offline' && net !== 'slow') return null;
  return (
    <div role="status" className={`sticky top-0 z-[55] flex items-center justify-center gap-2 px-4 py-2 t-label-s ${net === 'offline' ? 'bg-inverse text-on-brand' : 'bg-butter text-primary'}`}>
      <Icon name={net === 'offline' ? 'globe' : 'clock'} size={14} />
      {net === 'offline' ? 'You’re offline — changes won’t save until you’re back online.' : 'Slow connection — things may take a few seconds.'}
    </div>
  );
}
