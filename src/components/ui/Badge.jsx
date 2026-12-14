import Icon from './Icon';

/*
 * Honest verification labels: "Verified" always states how/when elsewhere on the
 * screen; anything unchecked is "Self-reported"; in-flight checks are "Pending".
 */
const VERIFY = {
  verified: { cls: 'bg-brand-subtle text-brand', icon: 'shield-check', label: 'Verified' },
  pending: { cls: 'bg-butter text-butter', icon: 'clock', label: 'Pending review' },
  'self-reported': { cls: 'bg-subtle text-secondary', icon: 'info', label: 'Self-reported' },
};

export function VerifyBadge({ type = 'verified', children, className = '' }) {
  const t = VERIFY[type];
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full py-1 pl-2 pr-2.5 t-label-s ${t.cls} ${className}`}>
      <Icon name={t.icon} size={14} />
      {children || t.label}
    </span>
  );
}

const SOURCE = {
  platform: { cls: 'bg-brand-subtle text-brand', dot: 'bg-platform', label: 'Platform' },
  referral: { cls: 'bg-accent-subtle text-accent', dot: 'bg-referral', label: 'Your referral' },
  open: { cls: 'bg-surface text-secondary border border-strong', dot: 'bg-strong', label: 'Open slot' },
  blocked: { cls: 'bg-subtle text-tertiary', dot: 'bg-strong', label: 'Blocked' },
};

export function SourceBadge({ type = 'platform', children, className = '' }) {
  const t = SOURCE[type];
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full py-1 pl-2 pr-2.5 t-label-s ${t.cls} ${className}`}>
      <span className={`h-2 w-2 rounded-full ${t.dot}`} />
      {children || t.label}
    </span>
  );
}

/** Small count badge (e.g. "2" selected in a filter group, sidebar request count). */
export function CountBadge({ children, tone = 'brand' }) {
  const cls = tone === 'accent' ? 'bg-accent text-primary' : 'bg-brand text-on-brand';
  return <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-2 t-label-s ${cls}`}>{children}</span>;
}
