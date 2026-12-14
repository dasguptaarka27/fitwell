/** Logo/Fitwell — Dark (on light surfaces) and Light (on the plum sidebar / brand panels). */
export default function Logo({ tone = 'dark', className = '' }) {
  const light = tone === 'light';
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
        <circle cx="10" cy="15" r="10" className="fill-mark-a" />
        <circle
          cx="20"
          cy="15"
          r="10"
          className={light ? 'fill-mark-b-on-dark' : 'fill-mark-b'}
          opacity="0.9"
          style={{ mixBlendMode: 'multiply' }}
        />
      </svg>
      <span className={`t-h2 ${light ? 'text-on-brand' : 'text-primary'}`}>fitwell</span>
    </span>
  );
}
