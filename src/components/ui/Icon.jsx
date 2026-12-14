import { ICON_PATHS, FILLED_ICONS } from './icons';

/**
 * Icon — 24-unit grid, 1.75px stroke. Colour comes from `currentColor`, so pass an
 * `icon/*` token class (e.g. "text-icon-brand") or inherit from the parent text colour.
 */
export default function Icon({ name, size = 20, className = '', strokeWidth = 1.75, title }) {
  const paths = ICON_PATHS[name];
  if (!paths) return null;
  const filled = FILLED_ICONS.has(name);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {paths.map((d) => (
        <path
          key={d.slice(0, 24)}
          d={d}
          {...(filled
            ? { fill: 'currentColor' }
            : { stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' })}
        />
      ))}
    </svg>
  );
}
