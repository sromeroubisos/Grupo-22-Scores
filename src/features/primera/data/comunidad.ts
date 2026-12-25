/* La Comunidad: las reglas de lo que se publica, iguales en la pantalla y en el servidor. Puro. */
import type { Cuenta } from './base.ts';
import type { Sport } from './model.ts';

export type Tipo = 'base' | 'logos';
export type Estado = 'subiendo' | 'revision' | 'publicado' | 'rechazado';
/** Cuánto puede pesar lo que se publica, y cuántas de cada tipo tiene a la vez una persona. El depósito deja hasta 100 MB por
 *  pack, pero el límite general de Supabase corta en 50: subirlo acá recién cuando se suba allá. */
export const PESO: Record<Tipo, number> = { base: 1.2e6, logos: 50e6 }, CUPO: Record<Tipo, number> = { base: 10, logos: 3 }, POR_DIA = 12;
/** Con cuántos avisos de cuentas distintas deja de verse hasta que se revise. */
export const AVISOS = 3;
export const MIME: Record<Tipo, string> = { base: 'application/json', logos: 'application/zip' };
export const archivoDe = (id: string, tipo: Tipo) => `${id}.${tipo === 'base' ? 'json' : 'zip'}`;

export interface Publicacion { id: string; tipo: Tipo; /** Null: logos de los dos deportes. */ sport: Sport | null; titulo: string; autor: string; cuenta: Cuenta; peso: number; bajadas: number; /** Las propias. */ estado?: Estado; porque?: string | null }

/** El título: letras, números y la puntuación común, de 3 a 40. */
export const titulo = (v: unknown): string | null => { if (typeof v !== 'string') return null; const t = v.normalize('NFC').trim().replace(/\s+/g, ' '); return t.length >= 3 && t.length <= 40 && /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,:;'’"“”&+/()ºª°#_-]*$/u.test(t) ? t : null; };
