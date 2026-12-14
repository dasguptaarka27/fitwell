import { Link, NavLink } from 'react-router-dom';
import Logo from '../ui/Logo';
import Button from '../ui/Button';
import Menu from '../ui/Menu';
import { Avatar } from '../ui/Media';
import NotificationBell from './Notifications';
import { useAuth } from '../../state/Auth';
import { useUnread } from './useUnread';
import { displayName, faceOf } from '../../api';

/** Desktop top navigation for the client web app (signed-in) and the public welcome page. */
export default function TopNav({ variant = 'app', active }) {
  const { user, signOut } = useAuth();
  const signedInClient = user?.role === 'client';
  const unread = useUnread(variant === 'app' && signedInClient);
  const links =
    variant === 'public'
      ? [
          { label: 'How it works', to: '#how' },
          { label: 'For psychologists', to: '/for-psychologists' },
          { label: 'Pricing', to: '#pricing' },
        ]
      : [
          { label: 'Home', to: '/home' },
          { label: 'Discover', to: '/matches' },
          { label: 'Sessions', to: '/sessions' },
          { label: 'Messages', to: '/messages', badge: unread },
        ];
  return (
    <header className="hidden items-center gap-6 px-10 py-5 lg:flex">
      <Link to={signedInClient ? '/home' : '/'} aria-label="Fitwell home">
        <Logo />
      </Link>
      <div className="flex flex-1 justify-center">
        <nav aria-label="Main" className="flex items-center gap-1 rounded-full border border-subtle bg-surface p-1">
          {links.map((l) => {
            const base = 'relative rounded-full px-4 py-2 t-label transition-colors';
            if (l.to.startsWith('#')) {
              return (
                <a key={l.label} href={l.to} className={`${base} text-secondary hover:text-primary`}>
                  {l.label}
                </a>
              );
            }
            const forced = active ? active === l.label : undefined;
            return (
              <NavLink key={l.label} to={l.to} className={({ isActive }) => `${base} ${(forced ?? isActive) ? 'bg-brand text-on-brand' : 'text-secondary hover:text-primary'}`}>
                {l.label}
                {l.badge > 0 && <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 t-label-s text-primary">{l.badge}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>
      {variant === 'public' || !signedInClient ? (
        <div className="flex items-center gap-3">
          {user ? (
            <Button size="M" to={user.role === 'practitioner' ? '/practice/dashboard' : '/home'} icon="arrow-right">
              {user.role === 'practitioner' ? 'Go to my practice' : 'Go to my home'}
            </Button>
          ) : (
            <>
              <Button variant="secondary" size="M" to="/sign-in" state={{ mode: 'signin' }}>
                Sign in
              </Button>
              <Button size="M" to="/sign-in" state={{ mode: 'signup' }}>
                Get started
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <NotificationBell />
          <Menu
            label="Account menu"
            triggerClassName="rounded-full outline-offset-2"
            trigger={<Avatar name={faceOf(user)} label={displayName(user)} size="M" />}
            items={[
              { header: <><p className="t-body-strong text-primary">{displayName(user)}</p><p className="t-caption text-tertiary">{user.email || user.phone}</p></> },
              { divider: true },
              { label: 'Profile & settings', icon: 'user', to: '/me' },
              { label: 'Payments & receipts', icon: 'wallet', to: '/me/payments' },
              { label: 'Saved psychologists', icon: 'bookmark', to: '/me/saved' },
              { divider: true },
              { label: 'Sign out', icon: 'arrow-right', tone: 'danger', onClick: signOut },
            ]}
          />
        </div>
      )}
    </header>
  );
}
