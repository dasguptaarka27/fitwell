/**
 * Tailwind theme = the Fitwell token layer.
 * Every colour resolves to a semantic CSS variable from src/tokens/tokens.css,
 * so switching mode (Mauve ↔ Sage) needs no component changes and no raw hex
 * values live in components.
 *
 * Naming is per property so classes read like the Figma roles:
 *   bg-canvas, bg-brand-subtle, text-secondary, border-subtle, text-icon-brand …
 */
const v = (name) => `var(--fw-color-${name})`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    screens: {
      sm: '480px',
      md: '768px',
      lg: '1024px', // desktop layouts (1440 frames) switch on here
      xl: '1280px',
    },
    // 4-pt spacing scale bound to the Figma "Spacing" collection (0–64) plus the
    // in-between values the frames use (6, 10, 14, 18, 28 …).
    spacing: {
      0: '0px', px: '1px', 0.5: '2px', 1: '4px', 1.5: '6px', 2: '8px', 2.5: '10px',
      3: '12px', 3.5: '14px', 4: '16px', 4.5: '18px', 5: '20px', 6: '24px', 7: '28px',
      8: '32px', 9: '36px', 10: '40px', 11: '44px', 12: '48px', 13: '52px', 14: '56px', 15: '60px',
      16: '64px', 18: '72px', 20: '80px', 24: '96px', 30: '120px',
    },
    borderRadius: {
      none: '0px',
      xs: '6px',
      sm: '10px',
      md: '14px',
      lg: '20px',
      xl: '28px',
      full: '999px',
    },
    boxShadow: {
      none: 'none',
      e1: 'var(--fw-elevation-1)',
      e2: 'var(--fw-elevation-2)',
      e3: 'var(--fw-elevation-3)',
    },
    fontFamily: {
      display: ['"Fraunces Variable"', 'Georgia', 'serif'],
      sans: ['"DM Sans Variable"', 'system-ui', 'sans-serif'],
    },
    extend: {
      backgroundColor: {
        canvas: v('bg-canvas'),
        subtle: v('bg-subtle'),
        brand: v('bg-brand'),
        'brand-hover': v('bg-brand-hover'),
        'brand-subtle': v('bg-brand-subtle'),
        'brand-muted': v('bg-brand-muted'),
        accent: v('bg-accent'),
        'accent-subtle': v('bg-accent-subtle'),
        'accent-muted': v('bg-accent-muted'),
        'accent-pressed': v('bg-accent-pressed'),
        butter: v('bg-butter'),
        lilac: v('bg-lilac'),
        'danger-subtle': v('bg-danger-subtle'),
        overlay: v('bg-overlay'),
        surface: v('surface-default'),
        raised: v('surface-raised'),
        inverse: v('surface-inverse'),
        glass: v('surface-glass'),
        'on-dark': v('surface-on-dark'),
        'panel-soft': v('panel-soft'),
        'panel-deep': v('panel-deep'),
        track: v('data-track'),
        platform: v('data-platform'),
        referral: v('data-referral'),
        'platform-on-dark': v('data-platform-on-dark'),
        'referral-on-dark': v('data-referral-on-dark'),
        'step-done': v('icon-step-done-on-dark'),
        'photo-tint': v('photo-tint'),
        strong: v('border-strong'),
        rule: v('border-default'),
        ink: v('text-primary'),
        'glow-a': v('glow-a'),
        'glow-b': v('glow-b'),
        'glow-c': v('glow-c'),
      },
      textColor: {
        primary: v('text-primary'),
        secondary: v('text-secondary'),
        tertiary: v('text-tertiary'),
        disabled: v('text-disabled'),
        'on-brand': v('text-on-brand'),
        'on-brand-muted': v('text-on-brand-muted'),
        brand: v('text-brand'),
        accent: v('text-accent'),
        butter: v('text-butter'),
        lilac: v('text-lilac'),
        danger: v('text-danger'),
        'accent-fill': v('bg-accent'),
        'icon-primary': v('icon-primary'),
        'icon-secondary': v('icon-secondary'),
        'icon-brand': v('icon-brand'),
        'icon-accent': v('icon-accent'),
        'icon-on-brand': v('icon-on-brand'),
      },
      borderColor: {
        DEFAULT: v('border-default'),
        subtle: v('border-subtle'),
        default: v('border-default'),
        strong: v('border-strong'),
        focus: v('border-focus'),
        brand: v('border-brand'),
        'on-dark': v('border-on-dark'),
        danger: v('text-danger'),
        accent: v('bg-accent'),
        surface: v('surface-default'),
        inverse: v('surface-inverse'),
      },
      ringColor: {
        focus: v('border-focus'),
      },
      fill: {
        'mark-a': v('logo-mark-a'),
        'mark-b': v('logo-mark-b'),
        'mark-b-on-dark': v('logo-mark-b-on-dark'),
      },
      maxWidth: {
        app: '1760px',
      },
    },
  },
  plugins: [],
};
