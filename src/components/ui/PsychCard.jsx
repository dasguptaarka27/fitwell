import Icon from './Icon';
import Tag from './Tag';
import { Avatar } from './Media';
import { Checkbox } from './Controls';
import { ThumbMini } from './IntroMedia';
import { inr } from '../../data/placeholder';

/*
 * Card/Psych — profile card with honest per-session headline pricing, tags,
 * online/in-person + language line, next opening and the intro row.
 * States: default · hover (border/strong + E3) · pressed (brand-muted) ·
 *         selectable (comparison checkbox) · selected (2px brand border).
 */
export default function PsychCard({ p, mode = 'default', selected = false, onClick, className = '' }) {
  const selectable = mode === 'select';
  const pack = p.packs?.[0];
  const border = selectable
    ? selected
      ? 'border-2 border-brand'
      : 'border-2 border-transparent'
    : 'border border-subtle hover:border-strong hover:shadow-e3 active:bg-brand-muted active:border-brand';
  return (
    <article
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={selectable ? selected : undefined}
      onClick={onClick}
      onKeyDown={(e) => onClick && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())}
      className={`flex cursor-pointer flex-col gap-4 rounded-xl bg-surface p-5 text-left shadow-e1 transition-[box-shadow,border-color,background-color] ${border} ${className}`}
    >
      <header className="flex items-center gap-3.5">
        <Avatar name={p.face} size="L" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="t-title text-primary">{p.name}</h3>
            {p.licenceVerified !== false && <Icon name="shield-check" size={16} className="text-icon-brand" title="Licence verified" />}
          </div>
          <p className="t-caption text-secondary">
            {p.role} · {p.years} yrs
          </p>
          <p className="t-caption text-tertiary">
            {p.modes.join(' · ')} · {p.languages.join(', ')}
          </p>
        </div>
        {selectable && <Checkbox checked={selected} />}
      </header>
      <p className="t-quote text-primary">“{p.quote || '…'}”</p>
      <div className="flex flex-wrap gap-1.5">
        {p.tags.map((t) => (
          <Tag key={t.label} tone={t.tone}>
            {t.label}
          </Tag>
        ))}
      </div>
      <hr className="border-subtle" />
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-1">
            <span className="t-num-m text-primary">{inr(p.price)}</span>
            <span className="t-caption text-tertiary">/ session</span>
          </p>
          <p className="t-caption text-brand">
            {pack ? `${pack.sessions}-session pack ${inr(pack.total)} · ${inr(pack.each)} each` : 'Single sessions only'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <p className="t-overline text-tertiary">Next open</p>
          <p className="t-label text-primary">{p.nextOpen}</p>
        </div>
      </div>
      {p.video ? (
        <div className="mt-auto flex items-center gap-3 rounded-lg bg-brand-muted p-1.5 pr-3">
          <ThumbMini person={p.face} />
          <div className="min-w-0 flex-1">
            <p className="t-label text-primary">Video intro · {p.video}</p>
            <p className="t-caption text-secondary">{p.voice ? `+ voice note · ${p.voice}` : 'Captions on'}</p>
          </div>
          <Icon name={p.voice ? 'mic' : 'video'} size={16} className="text-icon-brand" />
        </div>
      ) : (
        <div className="mt-auto flex items-center gap-3 rounded-lg bg-subtle p-3">
          <Icon name="video" size={16} className="text-icon-secondary" />
          <p className="t-caption text-secondary">Video intro coming soon</p>
        </div>
      )}
    </article>
  );
}
