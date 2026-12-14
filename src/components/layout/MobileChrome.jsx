import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon';
import { useUnread } from './useUnread';
import { usePracticeMe } from './usePracticeMe';

/*
 * Mobile chrome for the 393-wide client app and practice companion.
 *  - MobileTopBar: back control · centred title · optional action pill (e.g. "Filters").
 *  - BottomBar: fixed CTA bar (surface + border/subtle top), 52px primary buttons.
 *  - TabBar: persistent five-item bottom bar — dark plum pill, orange active highlight.
 * All of these are hidden from lg (desktop) up.
 */
export function MobileTopBar({ title, back = true, onBack, right, className = '' }) {
  const navigate = useNavigate();
  return (
    <div className={`sticky top-0 z-30 flex h-14 items-center bg-canvas/95 px-4 backdrop-blur lg:hidden ${className}`}>
      <div className="flex w-24 items-center">
        {back && (
          <button
            type="button"
            onClick={onBack || (() => navigate(-1))}
            aria-label="Back"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-subtle bg-surface text-icon-primary before:absolute before:-inset-0.5 before:content-['']"
          >
            <Icon name="chevron-left" size={20} />
          </button>
        )}
      </div>
      <h1 className="flex-1 truncate text-center t-title text-primary">{title}</h1>
      <div className="flex w-24 items-center justify-end">{right}</div>
    </div>
  );
}

/** Action pill used in the top bar's right slot ("Filters", "Save", "Next"…). */
export function TopBarAction({ children, onClick, to }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={onClick || (() => to && navigate(to))}
      className="flex h-10 items-center justify-center rounded-full border border-subtle bg-surface px-3.5 t-label text-primary"
    >
      {children}
    </button>
  );
}

export function BottomBar({ children, className = '' }) {
  const barRef = useRef(null);
  const [space, setSpace] = useState(160);
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => setSpace(Math.ceil(bar.getBoundingClientRect().height) + 8);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <div className="lg:hidden" style={{ height: space }} aria-hidden />
      <div ref={barRef} className={`fixed inset-x-0 bottom-0 z-30 flex flex-col items-stretch gap-2.5 border-t border-subtle bg-surface px-5 pt-4 pb-safe lg:hidden ${className}`}>
        {children}
      </div>
    </>
  );
}

const CLIENT_TABS = [
  { to: '/home', label: 'Home', icon: 'home' },
  { to: '/matches', label: 'Discover', icon: 'compass' },
  { to: '/sessions', label: 'Sessions', icon: 'calendar' },
  { to: '/messages', label: 'Messages', icon: 'message', unread: true },
  { to: '/me', label: 'Me', icon: 'user' },
];

const PRACTICE_TABS = [
  { to: '/practice/dashboard', label: 'Today', icon: 'home' },
  { to: '/practice/requests', label: 'Requests', icon: 'inbox', requests: true },
  { to: '/practice/calendar', label: 'Calendar', icon: 'calendar' },
  { to: '/practice/clients', label: 'Clients', icon: 'users' },
  { to: '/practice/earnings', label: 'Earnings', icon: 'wallet' },
];

export function TabBar({ variant = 'client' }) {
  const navRef = useRef(null);
  const [space, setSpace] = useState(112);
  const tabs = variant === 'practice' ? PRACTICE_TABS : CLIENT_TABS;
  const unread = useUnread();
  const pm = usePracticeMe(variant === 'practice');
  const pendingRequests = pm?.requestCount || 0;
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => setSpace(Math.ceil(nav.getBoundingClientRect().height) + 8);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <div className="lg:hidden" style={{ height: space }} aria-hidden />
      <nav ref={navRef} aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 px-4 pt-2 pb-safe lg:hidden">
        <div className="mx-auto flex h-15 max-w-md items-center justify-between gap-0.5 rounded-full bg-inverse p-1.5 shadow-e3" style={{ height: 60 }}>
          {tabs.map((t) => {
            const dot = (t.unread && unread > 0) || (t.requests && pendingRequests > 0);
            return (
              <NavLink
                key={t.label}
                to={t.to}
                end={t.to === '/home'}
                aria-label={t.label}
                className={({ isActive }) =>
                  `relative flex h-12 items-center justify-center gap-1.5 rounded-full transition-colors ${
                    isActive ? 'bg-accent px-3.5 text-primary' : 'min-w-11 px-2.5 text-icon-on-brand'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon name={t.icon} size={20} />
                    {isActive && <span className="t-label">{t.label}</span>}
                    {dot && !isActive && <span className="absolute right-2 top-2.5 h-2 w-2 rounded-full bg-accent" aria-label="New" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
}
