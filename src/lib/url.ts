/**
 * Site-internal URL helper. In production it returns paths unchanged.
 * In a static preview build (scripts/build-preview.mjs) every page carries
 * <html data-base="../"> so links become relative and point at index.html files.
 */
const base = (): string | undefined =>
  typeof document === 'undefined' ? undefined : document.documentElement.dataset.base;

export const isPreview = () => base() !== undefined;

export function u(path: string): string {
  const b = base();
  if (b === undefined || !path.startsWith('/')) return path;
  const i = path.search(/[?#]/);
  const p = (i < 0 ? path : path.slice(0, i)).slice(1);
  const rest = i < 0 ? '' : path.slice(i);
  return b + p + (p === '' || p.endsWith('/') ? 'index.html' : '') + rest;
}

/** Absolute URL for sharing / copying. */
export const absUrl = (path: string) => new URL(u(path), location.href).href;
