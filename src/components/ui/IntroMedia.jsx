import { useEffect, useState } from 'react';
import Icon from './Icon';
import { Thumb } from './Media';

/** Fake playback clock so the prototype's play / pause states are visible without real media. */
function usePlayback(durationSec) {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      setT((x) => {
        if (x + 0.25 >= durationSec) {
          setPlaying(false);
          return 0;
        }
        return x + 0.25;
      });
    }, 250);
    return () => clearInterval(id);
  }, [playing, durationSec]);
  return { playing, toggle: () => setPlaying((p) => !p), progress: t / durationSec };
}

/**
 * Media/Intro · Video — 16:9 still with a glass "Video intro" chip, CC, a white play
 * button and caption over a bottom shade. Size "card" (≈353) or "hero" (520+).
 */
export function VideoIntro({ person, title, subtitle, duration = 60, size = 'card', className = '', onPlay }) {
  const { playing, toggle: rawToggle, progress } = usePlayback(duration);
  const toggle = () => {
    if (!playing) onPlay?.();
    rawToggle();
  };
  const hero = size === 'hero';
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-xl bg-photo-tint ${className}`}>
      <Thumb name={person} />
      <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
      <span className="absolute left-4 top-4 inline-flex h-7 items-center gap-1.5 rounded-full bg-glass py-1.5 pl-2 pr-3 t-label-s text-primary backdrop-blur">
        <Icon name="video" size={14} />
        Video intro
      </span>
      <span className="absolute right-4 top-4 rounded-xs bg-glass px-2 py-1 t-label-s text-primary backdrop-blur">CC</span>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${person}'s intro` : `Play ${person}'s intro`}
        className={`absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-icon-primary shadow-e3 transition-transform hover:scale-105 ${
          hero ? 'h-16 w-16' : 'h-14 w-14'
        }`}
      >
        <Icon name={playing ? 'pause' : 'play'} size={24} />
      </button>
      <div className="absolute inset-x-5 bottom-4 flex flex-col gap-0.5">
        <p className="t-title text-on-brand">{title}</p>
        {subtitle && <p className="t-caption text-on-brand-muted">{subtitle}</p>}
      </div>
      <span className="absolute bottom-0 left-0 h-[3px] bg-accent transition-[width]" style={{ width: `${Math.max(progress, playing ? 0.02 : 0.18) * 100}%` }} />
    </div>
  );
}

const BARS = [8, 14, 22, 12, 26, 16, 10, 20, 24, 9, 15, 7, 18, 11];

/** Media/Intro · Voice — 44px brand mic button, labels and a waveform that fills as it plays. */
export function VoiceNote({ title = 'Voice note · 0:45', subtitle = 'In her own words', duration = 45, compact = false, className = '' }) {
  const { playing, toggle, progress } = usePlayback(duration);
  const filled = playing ? Math.max(1, Math.round(progress * BARS.length)) : 5;
  return (
    <div className={`flex items-center gap-3.5 rounded-lg bg-brand-muted py-3 pl-3 pr-4 ${className}`}>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-icon-on-brand"
      >
        <Icon name={playing ? 'pause' : 'mic'} size={18} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="t-body-strong text-primary">{title}</p>
        <p className="t-caption text-secondary">{subtitle}</p>
      </div>
      <div className={`h-[26px] items-center gap-[3px] ${compact ? 'hidden' : 'flex'}`} aria-hidden>
        {BARS.map((h, i) => (
          <span key={i} className={`w-[3px] rounded-full ${i < filled ? 'bg-accent' : 'bg-strong'}`} style={{ height: h }} />
        ))}
      </div>
    </div>
  );
}

/** Small 72×44 thumbnail with a glass play glyph (cards, switch suggestions). */
export function ThumbMini({ person, className = 'h-11 w-[72px]' }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-sm bg-photo-tint ${className}`}>
      <Thumb name={person} />
      <span className="absolute left-1/2 top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-glass text-icon-primary">
        <Icon name="play" size={12} />
      </span>
    </span>
  );
}
