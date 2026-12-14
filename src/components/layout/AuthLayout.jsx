import { Link } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import { Face, Thumb } from '../ui/Media';
import { Glow } from '../ui/Surface';

/** Desktop brand panel for client auth (C0b, C0c): real faces, a research quote and three promises. */
export function ClientBrandPanel() {
  const faces = [
    ['Riya', 'bg-brand-subtle'],
    ['Kavya', 'bg-accent-subtle'],
    ['Farhan', 'bg-lilac'],
    ['Nandini', 'bg-butter'],
  ];
  return (
    <aside className="relative hidden w-[640px] shrink-0 flex-col gap-7 overflow-hidden bg-inverse p-14 lg:flex">
      <Glow tone="c" className="-top-44 left-[280px] h-[560px] w-[560px]" />
      <Link to="/" className="relative" aria-label="Fitwell home">
        <Logo tone="light" />
      </Link>
      <figure className="relative flex flex-col gap-3">
        <blockquote className="t-quote-l text-on-brand">“I want to sense how close I can feel to someone — before I book, not after.”</blockquote>
        <figcaption className="t-label text-on-brand-muted">— What clients told us in research</figcaption>
      </figure>
      <div className="relative flex gap-3">
        {faces.map(([n, tint]) => (
          <Face key={n} name={n} rounded="rounded-lg" className={`h-30 w-30 ${tint}`} />
        ))}
      </div>
      <div className="relative grid grid-cols-3 gap-3">
        {[
          ['video', 'Watch them first'],
          ['shield-check', 'Verified, itemised'],
          ['repeat', 'Switch anytime'],
        ].map(([icon, label]) => (
          <div key={label} className="flex flex-col gap-2.5 rounded-lg bg-on-dark p-4 text-on-brand">
            <Icon name={icon} size={20} />
            <span className="t-label">{label}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}

const PRACTICE_TILES = [
  { over: 'Your price', value: 'Per session', cap: 'you set it — packages optional', cls: 'bg-accent', dark: false },
  { over: 'Session commission', value: '0%', cap: 'on every client, always', cls: 'bg-on-dark', dark: true },
  { over: 'Billing options', value: 'From ₹300', cap: 'monthly, quarterly or yearly', cls: 'bg-on-dark', dark: true },
  { over: 'Profile setup', value: '~15 min', cap: 'Video intro, edit anytime', cls: 'bg-panel-soft', dark: false },
];

export function PracticeValueTiles({ compact = false }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 lg:gap-3.5">
      {PRACTICE_TILES.map((t) => (
        <div key={t.over} className={`flex flex-col gap-1.5 rounded-xl p-5 ${t.cls}`}>
          <p className={`t-overline ${t.dark ? 'text-on-brand-muted' : 'text-secondary'}`}>{t.over}</p>
          <p className={`${compact ? 't-num-m' : 't-num-l'} ${t.dark ? 'text-on-brand' : 'text-primary'}`}>{t.value}</p>
          <p className={`t-caption ${t.dark ? 'text-on-brand-muted' : 'text-secondary'}`}>{t.cap}</p>
        </div>
      ))}
    </div>
  );
}

export function PracticeStills({ className = '' }) {
  return (
    <div className={`grid grid-cols-3 gap-2.5 ${className}`}>
      {['Riya', 'Farhan', 'Nandini'].map((n) => (
        <span key={n} className="relative aspect-[205/127] overflow-hidden rounded-lg bg-photo-tint">
          <Thumb name={n} />
          <span className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-glass text-icon-primary">
            <Icon name="play" size={12} />
          </span>
        </span>
      ))}
    </div>
  );
}

/** Desktop brand panel for practitioner sign-up (P0, P0b). */
export function PracticeBrandPanel() {
  return (
    <aside className="relative hidden w-[760px] shrink-0 flex-col gap-6 overflow-hidden bg-inverse p-14 lg:flex">
      <Glow tone="c" className="-top-48 left-[420px] h-[560px] w-[560px]" />
      <Link to="/practice" className="relative" aria-label="Fitwell for psychologists">
        <Logo tone="light" />
      </Link>
      <div className="flex-1" />
      <p className="relative t-overline text-on-brand-muted">Fitwell for psychologists</p>
      <h1 className="relative t-display-l text-on-brand">Clients beyond referrals — on your price and your identity.</h1>
      <PracticeStills className="relative" />
      <p className="relative t-body text-on-brand-muted">A one-minute video intro replaces the content treadmill. Clients meet you before they book.</p>
      <div className="relative">
        <PracticeValueTiles />
      </div>
    </aside>
  );
}

/** Split layout: brand panel left (desktop only), centred form right. */
export function AuthSplit({ panel, children, formWidth = 'lg:w-[480px]', card = true }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      {panel}
      <div className="flex min-w-0 flex-1 justify-center lg:items-center lg:px-10 lg:py-12">
        <div
          className={`flex w-full flex-col gap-6 ${formWidth} ${
            card ? 'lg:rounded-xl lg:border lg:border-subtle lg:bg-surface lg:p-10 lg:shadow-e2' : ''
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
