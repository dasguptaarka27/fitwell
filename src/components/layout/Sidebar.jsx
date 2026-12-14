import { NavLink, Link } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import Menu from '../ui/Menu';
import { Avatar } from '../ui/Media';
import NotificationBell from './Notifications';
import { useAuth } from '../../state/Auth';
import { usePracticeMe } from './usePracticeMe';
import { useUnread } from './useUnread';

/*
 * Sidebar/App — dark plum (surface/inverse) desktop navigation for the practice tool.
 * Primary items, the Practice Setup section, an active-client source summary and
 * the practitioner profile in the footer (kebab → profile editing, settings, sign out).
 */
const SETUP = [
  { to: '/practice/profile/edit', label: 'Public profile', icon: 'user' },
  { to: '/practice/onboarding/pricing', label: 'Pricing & plans', icon: 'rupee' },
  { to: '/practice/onboarding/fee-plan', label: 'Platform subscription', icon: 'chart' },
  { to: '/practice/onboarding/availability', label: 'Availability', icon: 'clock' },
  { to: '/practice/onboarding/credentials', label: 'Credentials', icon: 'shield-check' },
  { to: '/practice/settings', label: 'Settings', icon: 'settings' },
];

function NavItem({ to, label, icon, badge }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `flex h-10 items-center gap-3 rounded-md px-3 t-label transition-colors ${isActive ? 'bg-accent text-primary' : 'text-on-brand hover:bg-on-dark'}`}
    >
      <Icon name={icon} size={20} />
      <span className="flex-1">{label}</span>
      {badge ? <span className="flex h-5 min-w-6 items-center justify-center rounded-full bg-accent px-2 t-label-s text-primary">{badge}</span> : null}
    </NavLink>
  );
}

export function PracticeAccountMenu({ placement = 'top', align = 'left', trigger, triggerClassName }) {
  const { signOut } = useAuth();
  const pm = usePracticeMe();
  return (
    <Menu
      label="Account menu"
      placement={placement}
      align={align}
      trigger={trigger}
      triggerClassName={triggerClassName}
      portal
      items={[
        pm && { header: <><p className="t-body-strong text-primary">{pm.name}</p><p className="t-caption text-tertiary">{pm.user?.email}</p></> },
        pm && { divider: true },
        { label: pm?.status === 'live' ? 'View my public profile' : 'Preview my profile', icon: 'eye', to: pm ? `/psychologist/${pm.id}` : '/practice/dashboard' },
        { label: 'Edit public profile', icon: 'edit', to: '/practice/profile/edit' },
        { label: 'Messages', icon: 'message', to: '/practice/messages' },
        { label: 'Settings', icon: 'settings', to: '/practice/settings' },
        { divider: true },
        { label: 'Sign out', icon: 'arrow-right', tone: 'danger', onClick: signOut },
      ]}
    />
  );
}

export function SidebarApp() {
  const pm = usePracticeMe();
  const unread = useUnread();
  const ac = pm?.activeClients;
  const primary = [
    { to: '/practice/dashboard', label: 'Dashboard', icon: 'home' },
    { to: '/practice/requests', label: 'Client requests', icon: 'inbox', badge: pm?.requestCount },
    { to: '/practice/calendar', label: 'Calendar', icon: 'calendar' },
    { to: '/practice/clients', label: 'Clients', icon: 'users' },
    { to: '/practice/messages', label: 'Messages', icon: 'message', badge: unread },
    { to: '/practice/earnings', label: 'Earnings', icon: 'wallet' },
  ];
  return (
    <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col gap-1 overflow-y-auto bg-inverse px-4 pb-5 pt-7 lg:flex">
      <div className="mb-6 flex items-center gap-2 px-1">
        <Link to="/practice/dashboard" className="flex-1" aria-label="Fitwell practice home">
          <Logo tone="light" />
        </Link>
        <NotificationBell tone="dark" />
      </div>
      {primary.map((i) => (
        <NavItem key={i.label} {...i} />
      ))}
      <p className="mb-1.5 mt-5 px-3 t-overline text-on-brand-muted">Practice setup</p>
      {SETUP.map((i) => (
        <NavItem key={i.label} {...i} />
      ))}
      <div className="flex-1" />
      {pm?.status !== 'live' && pm && (
        <Link to="/practice/live" className="mb-2 flex flex-col gap-1 rounded-lg bg-accent p-3.5">
          <span className="t-overline text-primary">{pm.status === 'review' ? 'In review' : 'Not live yet'}</span>
          <span className="t-caption text-primary">{pm.status === 'review' ? 'We’re checking your profile.' : 'Finish setup to appear in matches.'}</span>
        </Link>
      )}
      {ac && ac.total > 0 && (
        <div className="flex flex-col gap-2.5 rounded-lg bg-on-dark p-3.5">
          <p className="t-overline text-on-brand-muted">
            {ac.month} · {ac.total} active clients
          </p>
          <div className="flex h-1.5 gap-[3px]">
            {ac.platform > 0 && <span className="rounded-full bg-platform-on-dark" style={{ flex: ac.platform }} />}
            {ac.referral > 0 && <span className="rounded-full bg-referral-on-dark" style={{ flex: ac.referral }} />}
          </div>
          <p className="t-caption text-on-brand">
            {ac.platform} via Fitwell · {ac.referral} your referrals
          </p>
        </div>
      )}
      <div className="flex items-center gap-2.5 px-1 pt-3">
        <Avatar name={pm?.public?.face || pm?.first || '?'} label={pm?.name} size="S" />
        <div className="min-w-0 flex-1">
          <p className="truncate t-label text-on-brand">{pm?.name || '…'}</p>
          <p className="truncate t-caption text-on-brand-muted">{pm?.role}</p>
        </div>
        <PracticeAccountMenu triggerClassName="flex h-9 w-9 items-center justify-center rounded-full text-icon-on-brand hover:bg-on-dark" />
      </div>
    </aside>
  );
}

/*
 * Sidebar/Onboarding — five-step progress states. Steps are Done (check on
 * step-done mauve), In progress (orange dot) or upcoming (outlined number).
 */
const STEP_META = [
  { key: 'credentials', label: 'Credentials', path: '/practice/onboarding/credentials', time: 3 },
  { key: 'identity', label: 'Identity profile', path: '/practice/onboarding/identity', time: 10 },
  { key: 'pricing', label: 'Pricing & plans', path: '/practice/onboarding/pricing', time: 2 },
  { key: 'fee', label: 'Platform subscription', path: '/practice/onboarding/fee-plan', time: 2 },
  { key: 'availability', label: 'Availability', path: '/practice/onboarding/availability', time: 2 },
];
export const ONBOARDING_STEPS = STEP_META;

export function SidebarOnboarding({ current }) {
  const pm = usePracticeMe();
  const done = (pm?.steps || []).filter((s) => s.done).map((s) => s.key);
  const pct = Math.round((done.length / STEP_META.length) * 100);
  const minutesLeft = STEP_META.filter((s) => !done.includes(s.key)).reduce((m, s) => m + s.time, 0);
  return (
    <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col gap-1.5 bg-inverse px-5 pb-5 pt-7 lg:flex">
      <Link to="/practice/dashboard" className="mb-7" aria-label="Fitwell for psychologists">
        <Logo tone="light" />
      </Link>
      <p className="mb-2 t-overline text-on-brand-muted">Set up your practice</p>
      <ol className="flex flex-col gap-1.5">
        {STEP_META.map((s, i) => {
          const isDone = done.includes(s.key) && s.key !== current;
          const active = s.key === current;
          return (
            <li key={s.key}>
              <Link to={s.path} className={`flex items-center gap-3 rounded-md p-2.5 ${active ? 'bg-on-dark' : 'hover:bg-on-dark'}`} aria-current={active ? 'step' : undefined}>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full t-label-s ${
                    isDone ? 'bg-step-done text-inverse' : active ? 'bg-accent text-primary' : 'border-[1.5px] border-on-dark text-on-brand-muted'
                  }`}
                >
                  {isDone ? <Icon name="check" size={14} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block t-label ${isDone || active ? 'text-on-brand' : 'text-on-brand-muted'}`}>{s.label}</span>
                  <span className={`block t-caption ${active ? 'text-accent-fill' : 'text-on-brand-muted'}`}>{isDone ? 'Done' : active ? 'In progress' : `~${s.time} min`}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="flex-1" />
      <div className="flex flex-col gap-2.5 rounded-lg bg-on-dark p-4">
        <p className="t-label-s text-on-brand">
          {pct}% set up{minutesLeft ? ` · ~${minutesLeft} min left` : ' · ready to publish'}
        </p>
        <div className="h-1.5 rounded-full bg-on-dark">
          <div className="h-1.5 rounded-full bg-accent transition-[width]" style={{ width: `${Math.max(pct, 4)}%` }} />
        </div>
      </div>
      <div className="flex items-center gap-2.5 pt-2">
        <Avatar name={pm?.public?.face || pm?.first || '?'} label={pm?.name} size="S" />
        <p className="min-w-0 flex-1 truncate t-label text-on-brand">{pm?.name || '…'}</p>
        <PracticeAccountMenu triggerClassName="flex h-9 w-9 items-center justify-center rounded-full text-icon-on-brand hover:bg-on-dark" />
      </div>
    </aside>
  );
}
