import Icon from './Icon';
import Button from './Button';

/*
 * Loading, error, empty and alert states — drawn from the same tokens as the
 * rest of the system (subtle fills, brand for success, danger for errors,
 * butter for warnings).
 */

export function Spinner({ size = 18, className = '' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/** Shimmer block. Compose these to mirror the layout that's loading. */
export function Skeleton({ className = '' }) {
  return <span aria-hidden className={`block animate-pulse rounded-md bg-subtle ${className}`} />;
}

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`flex flex-col gap-3 rounded-xl border border-subtle bg-surface p-5 ${className}`} aria-busy="true" aria-label="Loading">
      <div className="flex items-center gap-3">
        <Skeleton className="h-11 w-11 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
      </div>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3 ${i === lines - 1 ? 'w-1/2' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Page-level skeleton: header + a grid of cards. */
export function PageSkeleton({ cards = 4, cols = 'lg:grid-cols-2' }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className={`grid gap-4 ${cols}`}>
        {Array.from({ length: cards }, (_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

const offline = (e) => e?.code === 'offline';

/** Full error card with retry. */
export function ErrorState({ error, onRetry, title, className = '', compact = false }) {
  const isOffline = offline(error);
  return (
    <div role="alert" className={`flex flex-col items-center gap-3 rounded-xl border border-subtle bg-surface text-center ${compact ? 'p-5' : 'p-8'} ${className}`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-subtle text-danger">
        <Icon name={isOffline ? 'globe' : 'info'} size={22} />
      </span>
      <p className="t-title text-primary">{title || (isOffline ? 'You’re offline' : error?.code === 'not_found' ? 'Not found' : 'Couldn’t load this')}</p>
      <p className="max-w-md t-body text-secondary">{error?.message || 'Something went wrong. Please try again.'}</p>
      {onRetry && error?.code !== 'not_found' && (
        <Button variant="secondary" size="M" iconLeft="repeat" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon = 'sparkles', title, body, action, className = '', tone = 'surface' }) {
  return (
    <div className={`flex flex-col items-center gap-3 rounded-xl p-8 text-center ${tone === 'surface' ? 'border border-dashed border-strong bg-surface' : 'bg-subtle'} ${className}`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-subtle text-icon-brand">
        <Icon name={icon} size={22} />
      </span>
      <p className="t-title text-primary">{title}</p>
      {body && <p className="max-w-md t-body text-secondary">{body}</p>}
      {action}
    </div>
  );
}

/** Inline banner — success · error · warning · info. */
export function Alert({ tone = 'info', title, children, action, className = '', onDismiss }) {
  const t = {
    error: { box: 'bg-danger-subtle', fg: 'text-danger', icon: 'info', role: 'alert' },
    success: { box: 'bg-brand-subtle', fg: 'text-brand', icon: 'check', role: 'status' },
    warning: { box: 'bg-butter', fg: 'text-primary', icon: 'clock', role: 'status' },
    info: { box: 'bg-brand-muted', fg: 'text-primary', icon: 'info', role: 'status' },
  }[tone];
  return (
    <div role={t.role} className={`flex items-start gap-3 rounded-lg p-3.5 ${t.box} ${className}`}>
      <Icon name={t.icon} size={18} className={`mt-0.5 shrink-0 ${t.fg}`} />
      <div className="min-w-0 flex-1">
        {title && <p className={`t-body-strong ${tone === 'error' ? 'text-danger' : 'text-primary'}`}>{title}</p>}
        {children && <div className={`t-caption ${tone === 'error' ? 'text-danger' : 'text-secondary'}`}>{children}</div>}
      </div>
      {action}
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="-m-1 p-1 text-icon-secondary">
          <Icon name="x" size={14} />
        </button>
      )}
    </div>
  );
}

/** Form-level error from a failed mutation. */
export function FormError({ error, className = '' }) {
  if (!error) return null;
  return (
    <Alert tone="error" className={className} title={error.code === 'offline' ? 'You’re offline' : undefined}>
      {error.message}
    </Alert>
  );
}

/** Render loading / error / data for a useQuery result. */
export function Query({ q, skeleton, children, errorTitle, empty }) {
  if (q.loading && q.data === undefined) return skeleton || <PageSkeleton />;
  if (q.error && q.data === undefined) return <ErrorState error={q.error} onRetry={q.reload} title={errorTitle} />;
  if (empty && empty.when?.(q.data)) return empty.render;
  return children(q.data);
}
