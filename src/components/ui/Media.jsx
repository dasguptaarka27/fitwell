import { faceSrc, thumbSrc } from '../../assets/media';

const initials = (name = '') => (/^(data:|blob:|https?:)/.test(name || '') ? '' : (name || '?').slice(0, 1).toUpperCase());

/** Face/<Name> — real-photo portrait fill; falls back to initials on a tinted ground. */
export function Face({ name, className = '', rounded = 'rounded-full' }) {
  const src = faceSrc(name);
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-brand-subtle ${rounded} ${className}`}>
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className="t-display-l text-brand" aria-hidden>
          {initials(name)}
        </span>
      )}
    </span>
  );
}

const AVATAR = { S: 'h-8 w-8', M: 'h-11 w-11', L: 'h-16 w-16', XL: 'h-24 w-24' };
const AVATAR_TEXT = { S: 'text-[13px]', M: 'text-[17px]', L: 'text-[24px]', XL: 'text-[34px]' };

/** Avatar — circular sizes S 32 · M 44 · L 64 · XL 96. `ring` adds the 2px separator used in stacks. */
export function Avatar({ name, label, size = 'M', ring, className = '' }) {
  const src = faceSrc(name);
  const alt = label || (/^(data:|blob:|https?:)/.test(name || '') ? '' : name);
  const ringCls = ring === 'dark' ? 'border-2 border-inverse' : ring ? 'border-2 border-surface' : '';
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-subtle ${AVATAR[size]} ${ringCls} ${className}`}
      title={alt || undefined}
    >
      {src ? (
        <img src={src} alt={alt || ''} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className={`font-sans font-semibold text-brand ${AVATAR_TEXT[size]}`}>{initials(name)}</span>
      )}
    </span>
  );
}

/** Overlapping avatar row (e.g. hero tiles, compare tray). */
export function AvatarStack({ names, size = 'S', ring = true, overlap = '-ml-2.5', extra }) {
  return (
    <span className="flex items-center">
      {names.map((n, i) => (
        <Avatar key={`${n}-${i}`} name={n} size={size} ring={ring} className={i ? overlap : ''} />
      ))}
      {extra}
    </span>
  );
}

/** Thumb/<Name> — 16:9 video still. */
export function Thumb({ name, className = '' }) {
  const src = thumbSrc(name);
  return src ? (
    <img src={src} alt="" className={`h-full w-full object-cover ${className}`} loading="lazy" />
  ) : (
    <span className={`flex h-full w-full items-center justify-center bg-photo-tint ${className}`}>
      <span className="t-h1 text-on-brand opacity-80">{initials(name)}</span>
    </span>
  );
}
