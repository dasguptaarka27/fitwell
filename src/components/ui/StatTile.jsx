import Icon from './Icon';

/*
 * Tile/Stat — six KPI variants with specified fills:
 * Light (surface + border) · Brand (brand-subtle) · Dark (surface/inverse) ·
 * Accent (accent-subtle) · Butter · Lilac.
 */
const TONES = {
  light: { box: 'bg-surface border border-subtle', over: 'text-secondary', num: 'text-primary', cap: 'text-tertiary' },
  brand: { box: 'bg-brand-subtle', over: 'text-secondary', num: 'text-primary', cap: 'text-tertiary' },
  dark: { box: 'bg-inverse', over: 'text-on-brand-muted', num: 'text-on-brand', cap: 'text-on-brand-muted' },
  accent: { box: 'bg-accent-subtle', over: 'text-secondary', num: 'text-primary', cap: 'text-tertiary' },
  butter: { box: 'bg-butter', over: 'text-secondary', num: 'text-primary', cap: 'text-tertiary' },
  lilac: { box: 'bg-lilac', over: 'text-secondary', num: 'text-primary', cap: 'text-tertiary' },
};

export default function StatTile({ tone = 'light', label, value, caption, icon, compact = false, className = '' }) {
  const t = TONES[tone];
  return (
    <div className={`flex min-w-0 flex-col gap-3 rounded-lg p-5 ${t.box} ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className={`t-overline ${t.over}`}>{label}</p>
        {icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-glass ${tone === 'dark' ? 'text-icon-on-brand' : 'text-icon-primary'}`}>
            <Icon name={icon} size={16} />
          </span>
        )}
      </div>
      <p className={`${compact ? 't-num-l' : 't-num-xl'} mt-2 ${t.num}`}>{value}</p>
      {caption && <p className={`t-caption ${t.cap}`}>{caption}</p>}
    </div>
  );
}
