/**
 * Qué es un archivo de fuente subido para los overlays (plan Premium).
 *
 * El servidor no confía en el nombre ni en el tipo que manda el navegador
 * (Windows suele mandar `application/octet-stream` para un .ttf): mira los
 * primeros bytes, que cada formato marca a su manera. Si no es una fuente, no
 * se guarda.
 *
 * Puro: lo usan la API de subida y su test.
 */

export type FontFormat = 'woff2' | 'woff' | 'ttf' | 'otf';

/** Tope de 4 MB: por debajo de los 4,5 MB con los que Vercel corta el pedido. */
export const MAX_FONT_BYTES = 4 * 1024 * 1024;

export const FONT_CONTENT_TYPE: Record<FontFormat, string> = {
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
  otf: 'font/otf',
};

/** El formato por la firma del archivo, o null si no es una fuente. */
export function sniffFontFormat(bytes: Uint8Array): FontFormat | null {
  if (bytes.length < 4) return null;
  const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (tag === 'wOF2') return 'woff2';
  if (tag === 'wOFF') return 'woff';
  if (tag === 'OTTO') return 'otf';
  // TrueType: versión 1.0 (00 01 00 00) o la marca de Apple 'true'.
  if ((bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0) || tag === 'true') return 'ttf';
  return null;
}

/** El nombre que se muestra: el del archivo sin extensión ni guiones. */
export function fontDisplayName(fileName: string): string {
  return fileName.replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[-_]+/g, ' ').trim().slice(0, 60) || 'Fuente propia';
}
