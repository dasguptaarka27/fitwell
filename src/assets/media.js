/*
 * One shared source for all people imagery.
 *   src/assets/portraits/<name>.jpg   → Face/<Name>   (avatars, photo tiles)
 *   src/assets/thumbnails/<name>.jpg  → Thumb/<Name>  (16:9 video-intro stills)
 * The bundled files are exports of the Figma Face/<Name> and Thumb/<Name> components.
 * Swap a file once and every avatar, card and intro player updates.
 * A missing file falls back to tinted initials (or the person's portrait for thumbnails).
 */
const portraits = import.meta.glob('./portraits/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });
const thumbnails = import.meta.glob('./thumbnails/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });

const byName = (files) =>
  Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.split('/').pop().replace(/\.\w+$/, '').toLowerCase(), url]),
  );

const FACES = byName(portraits);
const THUMBS = byName(thumbnails);

export const faceSrc = (name = '') => (name && /^(data:|blob:|https?:)/.test(name) ? name : FACES[(name || '').toLowerCase()] || null);
/** Thumbnails fall back to the same person's portrait so intro players and avatars stay in sync. */
export const thumbSrc = (name = '') => (name && /^(data:|blob:|https?:)/.test(name) ? name : THUMBS[(name || '').toLowerCase()] || FACES[(name || '').toLowerCase()] || null);
