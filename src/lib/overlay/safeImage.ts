/** Una imagen que puede salir al aire: https, o una ruta del propio sitio. */
export function safeImageUrl(value: unknown): string | null {
  const raw = typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500) : '';
  if (!raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}
