import { Link } from 'react-router-dom';
import Icon from './Icon';

function Spinner({ size }) {
  return <span aria-hidden className="inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent" style={{ width: size, height: size }} />;
}

/*
 * Button — variants from the Figma "Button" set.
 *   Primary   bg/brand  → hover bg/brand-hover → pressed surface/inverse
 *   Secondary surface + border/default → hover bg/brand-muted + border/strong → pressed bg/subtle
 *   Accent    bg/accent-muted → hover/pressed bg/accent-pressed (orange = attention only)
 *   Ghost     transparent → hover bg/brand-muted → pressed bg/brand-subtle
 * Sizes: L = 52px (primary CTAs), M = 40px inside a 44px hit area.
 * Disabled = 40% opacity.
 */
const VARIANTS = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover active:bg-inverse',
  secondary:
    'bg-surface text-primary border border-default hover:bg-brand-muted hover:border-strong active:bg-subtle active:border-default',
  accent: 'bg-accent-muted text-accent hover:bg-accent-pressed active:bg-accent-pressed',
  ghost: 'bg-transparent text-brand hover:bg-brand-muted active:bg-brand-subtle',
  // On dark surfaces (brand panels, inverse tiles)
  'on-dark': 'bg-on-dark text-on-brand border border-on-dark hover:bg-brand-hover',
  // Destructive confirmations (cancel session, delete account)
  danger: 'bg-surface text-danger border border-danger hover:bg-danger-subtle active:bg-danger-subtle',
};

const SIZES = {
  L: 'h-13 px-6 gap-2',
  M: 'h-10 px-4 gap-2 [&]:relative after:absolute after:-inset-y-0.5 after:inset-x-0 after:content-[""]',
};

export default function Button({
  variant = 'primary',
  size = 'L',
  icon,
  iconLeft,
  to,
  href,
  full = false,
  disabled = false,
  loading = false,
  loadingText,
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  const cls = [
    'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full t-body-strong transition-colors select-none',
    VARIANTS[variant],
    SIZES[size],
    full ? 'w-full' : '',
    disabled ? 'pointer-events-none opacity-40' : '',
    loading ? 'pointer-events-none' : '',
    className,
  ].join(' ');
  const iconSize = size === 'L' ? 20 : 18;
  const content = loading ? (
    <>
      <Spinner size={iconSize - 2} />
      {loadingText || children}
    </>
  ) : (
    <>
      {iconLeft && <Icon name={iconLeft} size={iconSize} />}
      {children}
      {icon && <Icon name={icon} size={iconSize} />}
    </>
  );
  if (to && !disabled) {
    return (
      <Link to={to} className={cls} {...rest}>
        {content}
      </Link>
    );
  }
  if (href && !disabled) {
    return (
      <a href={href} className={cls} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-disabled={disabled || undefined} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
}
