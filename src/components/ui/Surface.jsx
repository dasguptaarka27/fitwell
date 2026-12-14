/*
 * Surface primitives for weighted bento tiles.
 * Card    — surface/default + border/subtle, radius xl (28).
 * Tile    — pastel-filled bento tile; tone picks the fill.
 * Overline— small uppercase section label.
 */
const TILE_TONES = {
  surface: 'bg-surface border border-subtle',
  raised: 'bg-raised border border-subtle',
  inverse: 'bg-inverse text-on-brand',
  brand: 'bg-brand text-on-brand',
  'brand-subtle': 'bg-brand-subtle',
  'brand-muted': 'bg-brand-muted',
  accent: 'bg-accent',
  'accent-subtle': 'bg-accent-subtle',
  butter: 'bg-butter',
  lilac: 'bg-lilac',
  subtle: 'bg-subtle',
  'on-dark': 'bg-on-dark text-on-brand',
};

export function Card({ as: As = 'div', tone = 'surface', radius = 'rounded-xl', className = '', children, ...rest }) {
  return (
    <As className={`${TILE_TONES[tone]} ${radius} ${className}`} {...rest}>
      {children}
    </As>
  );
}

export function Overline({ tone = 'tertiary', className = '', children }) {
  const cls = {
    tertiary: 'text-tertiary',
    secondary: 'text-secondary',
    brand: 'text-brand',
    accent: 'text-accent',
    butter: 'text-butter',
    lilac: 'text-lilac',
    'on-dark': 'text-on-brand-muted',
    primary: 'text-primary',
  }[tone];
  return <p className={`t-overline ${cls} ${className}`}>{children}</p>;
}

/** Decorative blurred glow ellipse (glow/a, glow/b, glow/c). */
export function Glow({ tone = 'c', className = '', dark = true }) {
  const bg = { a: 'bg-glow-a', b: 'bg-glow-b', c: 'bg-glow-c' }[tone];
  return <span aria-hidden className={`glow ${bg} ${className}`} style={dark ? { opacity: 0.45 } : undefined} />;
}

/** Icon in a soft rounded square (40px), used in rows across the app. */
export function IconBox({ children, tone = 'brand-subtle', size = 'h-10 w-10', round = 'rounded-md' }) {
  return <span className={`flex shrink-0 items-center justify-center ${size} ${round} ${TILE_TONES[tone]}`}>{children}</span>;
}

/** Label / value row ("Session · Single · 50 min"). */
export function KeyValue({ k, v, kClass = 't-label text-secondary', vClass = 't-label text-primary', className = '' }) {
  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <span className={kClass}>{k}</span>
      <span className={`text-right ${vClass}`}>{v}</span>
    </div>
  );
}
