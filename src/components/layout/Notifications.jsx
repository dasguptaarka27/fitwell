import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon';
import Sheet from '../ui/Sheet';
import { Skeleton, ErrorState, EmptyState } from '../ui/States';
import { useToast } from '../ui/Toast';
import { api } from '../../api';
import { useQuery } from '../../lib/hooks';
import { ago } from '../../lib/dates';

const TYPE_ICON = {
  request: 'inbox',
  booked: 'calendar',
  confirmed: 'check',
  declined: 'x',
  expired: 'clock',
  cancelled: 'x',
  rescheduled: 'repeat',
  proposal: 'clock',
  message: 'message',
  checkin: 'heart',
  checkin_due: 'heart',
  moved_on: 'repeat',
  offer: 'sparkles',
  invoice: 'file',
  live: 'sparkles',
  reminder: 'bell',
  invite: 'users',
  security: 'lock',
  prep: 'edit',
  room: 'video',
};

function List({ q, onOpen, onAll }) {
  if (q.loading && !q.data) {
    return (
      <div className="flex flex-col gap-3 p-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (q.error && !q.data) return <ErrorState compact error={q.error} onRetry={q.reload} className="m-4 border-0" />;
  const items = q.data || [];
  if (!items.length) return <EmptyState icon="bell" title="You’re all caught up" body="Updates about bookings, messages and payments show up here." className="m-4" tone="subtle" />;
  const unread = items.filter((n) => !n.read).length;
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-4 pb-2 pt-1">
        <span className="t-label-s text-tertiary">{unread ? `${unread} unread` : 'All read'}</span>
        {unread > 0 && (
          <button type="button" onClick={onAll} className="t-label-s text-brand">
            Mark all as read
          </button>
        )}
      </div>
      <ul className="flex flex-col">
        {items.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => onOpen(n)}
              className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-brand-muted ${n.read ? '' : 'bg-brand-muted'}`}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${n.read ? 'bg-subtle text-icon-secondary' : 'bg-brand-subtle text-icon-brand'}`}>
                <Icon name={TYPE_ICON[n.type] || 'bell'} size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block t-label ${n.read ? 'text-secondary' : 'text-primary'}`}>{n.title}</span>
                {n.body && <span className="block truncate t-caption text-tertiary">{n.body}</span>}
                <span className="block t-caption text-tertiary">{ago(n.at)}</span>
              </span>
              {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Bell with unread badge. Desktop: anchored popover. Mobile: bottom sheet.
 * `tone="dark"` styles it for the practitioner's plum sidebar.
 */
export default function NotificationBell({ tone = 'light', className = '' }) {
  const [open, setOpen] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [popover, setPopover] = useState(null);
  const navigate = useNavigate();
  const toast = useToast();
  const q = useQuery(() => api.inbox.notifications(), []);
  const ref = useRef(null);
  const popoverRef = useRef(null);
  const unread = (q.data || []).filter((n) => !n.read).length;

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useLayoutEffect(() => {
    if (!open || !desktop) {
      setPopover(null);
      return undefined;
    }
    const updatePosition = () => {
      const rect = ref.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(380, window.innerWidth - 32);
      const left = Math.max(16, Math.min(tone === 'dark' ? rect.left : rect.right - width, window.innerWidth - width - 16));
      const top = Math.min(rect.bottom + 8, Math.max(16, window.innerHeight - 440));
      setPopover({ left, top, width, maxHeight: Math.max(180, window.innerHeight - top - 16) });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, desktop, tone]);

  useEffect(() => {
    if (!open || !desktop) return undefined;
    const onDoc = (e) => {
      const target = e.target;
      if (!ref.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, desktop]);

  const openItem = async (n) => {
    setOpen(false);
    try {
      if (!n.read) {
        await api.inbox.markRead({ id: n.id });
        await q.reload();
      }
    } catch (error) {
      toast.error(error);
      return;
    }
    if (n.link) navigate(n.link);
  };
  const markAll = async () => {
    try {
      await api.inbox.markAllRead();
      await q.reload();
      toast.success('All notifications marked as read.');
    } catch (error) {
      toast.error(error);
    }
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`relative flex h-10 w-10 items-center justify-center rounded-full border ${tone === 'dark' ? 'border-on-dark bg-on-dark text-icon-on-brand' : 'border-subtle bg-surface text-icon-primary'}`}
      >
        <Icon name="bell" size={18} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 t-label-s text-primary">{unread > 9 ? '9+' : unread}</span>
        )}
      </button>
      {open && desktop && popover && createPortal(
        <div
          ref={popoverRef}
          className="fixed z-[60] overflow-y-auto rounded-xl border border-subtle bg-surface pt-3 shadow-e3"
          style={{ left: popover.left, top: popover.top, width: popover.width, maxHeight: popover.maxHeight }}
        >
          <p className="px-4 pb-1 t-h3 text-primary">Notifications</p>
          <List q={q} onOpen={openItem} onAll={markAll} />
        </div>,
        document.body,
      )}
      {!desktop && (
        <Sheet open={open} onClose={() => setOpen(false)} title={<p className="t-h2 text-primary">Notifications</p>}>
          <div className="-mx-5">
            <List q={q} onOpen={openItem} onAll={markAll} />
          </div>
        </Sheet>
      )}
    </div>
  );
}
