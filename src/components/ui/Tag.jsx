/** Tag — warm pastel chips (non-interactive). Tones from the Figma "Tag" set. */
const TONES = {
  neutral: 'bg-subtle text-secondary',
  brand: 'bg-brand-subtle text-brand',
  accent: 'bg-accent-subtle text-accent',
  butter: 'bg-butter text-butter',
  lilac: 'bg-lilac text-lilac',
  dark: 'bg-brand text-on-brand',
};

export default function Tag({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-full px-2.5 t-label-s ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Maps a session mode to the tag tone used across screens. */
export const modeTone = (mode) => (mode === 'In-person' ? 'accent' : mode === 'Both' ? 'lilac' : 'lilac');
