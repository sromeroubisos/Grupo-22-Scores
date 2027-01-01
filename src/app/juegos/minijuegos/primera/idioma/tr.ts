/*
 * EL IDIOMA ES PRESENTACIÓN. El motor, la temporada y las partidas guardadas escriben siempre en español, que es el
 * idioma del dato: una partida se puede leer en todos y cambiar de idioma no invalida nada. La traducción se
 * resuelve recién al dibujar: `jsx-runtime.ts` pasa por acá cada texto que va a la pantalla.
 *
 * Cada diccionario (`en.ts`, `fr.ts`…) va del texto en español al otro. `{0}` y `{j}` son lo que cambia ("Ventaja para
 * {0}"), `{0#}` solo acepta un número y, del otro lado, `{0o}` lo escribe como puesto (1st). Lo que falte se ve en
 * español, nunca se rompe. `idioma.test.ts` avisa si alguien suma un texto sin traducir.
 */
import { detectar as delSitio, leerGuardado } from '../../../../../idiomas/idiomas.ts';
import { IDIOMAS, LENGUAS, type Diccionario, type Idioma } from './lenguas.ts';
export type { Diccionario, Idioma };

const KEY = 'g22-primera-idioma', WORTH = /\p{L}|º|\d\.\d{3}/u, HOLE = /\{(\w+?)(#?)\}/g;
interface Form { re: RegExp; to: string; names: string[]; size: number }
let now: Idioma = 'es', sabe: Idioma = 'es', L = LENGUAS.es, exact = new Map<string, string>(), loud = new Map<string, string>(), forms: Form[] = [];
const memo = new Map<string, string>();

export const idioma = () => now;
/** `propios`: los nombres de clubes y torneos, que quedan como son ("Tiro Federal de Salta"), salvo que el diccionario tenga uno. */
export function usar(lang: Idioma, dic: Diccionario | null, propios: Iterable<string> = []) {
    now = lang; L = LENGUAS[lang]; if (!dic || sabe === lang) return;
    aprender(dic); sabe = lang; dejar(propios);
}
const dejar = (l: Iterable<string>) => { for (const n of l) if (!exact.has(n) && !/^División \d/.test(n)) exact.set(n, n); };
/** Los clubes cambiaron de nombre con el juego abierto: los nuevos también quedan como son. */
export const sumarPropios = (l: Iterable<string>) => { if (sabe === 'es') return; memo.clear(); dejar(l); };

/** Con qué se separan los miles en el idioma de la pantalla. */
export const milesDe = () => L.miles;
const up = (t: string) => t[0].toUpperCase() + t.slice(1), low = (t: string) => (L.minuscula ? t[0].toLowerCase() + t.slice(1) : t);

function aprender(dic: Diccionario) {
    exact = new Map(); loud = new Map(); forms = []; memo.clear();
    for (const [es, en] of Object.entries(dic)) {
        if (!/\{\w+#?\}/.test(es)) { exact.set(es, en); if (es.length > 3) loud.set(es.toUpperCase(), en.toUpperCase()); continue; }
        const names: string[] = []; let re = '^', at = 0;
        for (const m of es.matchAll(HOLE)) { re += es.slice(at, m.index).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (m[2] ? '([\\d.]+)' : '(.*?)'); names.push(m[1]); at = m.index + m[0].length; }
        forms.push({ re: new RegExp(`${re}${es.slice(at).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'su'), to: en, names, size: es.replace(HOLE, '').length });
    }
    // La forma más específica manda: "Ventaja para {0}. Penal" antes que "Ventaja para {0}".
    forms.sort((a, b) => b.size - a.size);
}

/** Donde termina una oración. "A. Dupont" es un nombre, no un final. */
const STOP = /(?<=[\p{L}\d)%]{2}[.?]|\d[.?]|\)[.?]) (?=[\p{Lu}¿\d−])/u;
/** Entera, o con lo que cambia en el medio. */
function whole(t: string): string | null {
    if (!t) return null;
    const hit = exact.get(t); if (hit !== undefined) return hit;
    const pos = /^(\d+)\.?º$/.exec(t); if (pos) return L.puesto(Number(pos[1]));
    if (/^−?\d{1,3}(\.\d{3})+$/.test(t)) return t.replace(/\./g, L.miles);
    // Lo mismo en minúscula al medio de una frase, o todo en mayúsculas.
    if (t.length > 2) {
        const a = exact.get(up(t)); if (a !== undefined) return low(a);
        const b = exact.get(t[0].toLowerCase() + t.slice(1)); if (b !== undefined) return up(b);
    }
    const cry = loud.get(t); if (cry !== undefined) return cry;
    for (const f of forms) {
        const m = f.re.exec(t); if (!m || m.slice(1).some((q) => STOP.test(q) || q.includes(' · ') || q.startsWith('. '))) continue;
        const args: Record<string, string> = {}; f.names.forEach((n, i) => { args[n] = tr(m[i + 1]); });
        return f.to.replace(/\{(\w+?)(o?)\}/g, (_, n: string, o: string) => { const v = args[n] ?? args[n + o] ?? ''; return o && /^\d+$/.test(v) ? L.puesto(Number(v)) : v; });
    }
    return null;
}
/** La puntuación del final, como va en el idioma. */
const cerrar = (t: string) => { const end = t.slice(-1), to = L.cierre[end]; return to ? t.slice(0, -1) + to : t; };
/** Un texto armado de a pedazos: por oraciones, después por partes. */
const CUTS = [STOP, / · /u, /(?<=:) /u, /(?<=,) /u];
function pieces(t: string, from = 0): string | null {
    for (let i = from; i < CUTS.length; i++) {
        const l = t.split(CUTS[i]); if (l.length < 2) continue;
        let some = false;
        const out = l.map((q) => { const r = part(q) ?? pieces(q, i + 1); if (r === null) return cerrar(q); some = true; return r; });
        if (some) return out.join(i === 1 ? ' · ' : L.junta);
    }
    return null;
}
/** Con su punto, su coma o sus dos puntos al final, o sin ellos. */
function part(t: string): string | null {
    const r = whole(t), end = /[.:,]$/.exec(t)?.[0]; if (r !== null || !end) return r;
    const s = whole(t.slice(0, -1)); return s === null ? null : /[.:,?。：，、？]$/.test(s) ? s : s + (L.cierre[end] ?? end);
}

/** Los torneos a los que se les cambió el nombre en la carrera abierta. Es presentación, como el idioma: el motor los sigue llamando igual. */
let apodos: RegExp | null = null, apodo = new Map<string, string>(), puestos = '';
/** `enteros`: los nombres de todos los torneos, para no tocar uno que tiene adentro el nombre de otro ("Copa del Mundial de Clubes"). */
export function renombrar(l: Record<string, string> = {}, enteros: () => Iterable<string> = () => []) {
    const key = JSON.stringify(l); if (key === puestos) return;
    puestos = key; memo.clear(); apodo = new Map(Object.entries(l)); if (!apodo.size) { apodos = null; return; }
    const de = [...apodo.keys()], all = [...new Set([...de, ...[...enteros()].filter((t) => de.some((q) => t.includes(q)))])].sort((a, b) => b.length - a.length);
    apodos = new RegExp(`(?<![\\p{L}\\d])(?:${all.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'gu');
}
export const hayApodos = () => !!apodos;
const llamado = (t: string) => (apodos ? t.replace(apodos, (q) => apodo.get(q) ?? q) : t);

/** Un texto entero del diccionario, o nada. Para lo que llega partido y conviene leer junto. */
export function junto(crudo: string): string | null {
    const text = llamado(crudo), t = text.trim(); if (now === 'es' || !WORTH.test(t)) return null;
    // Entero, o por oraciones si están todas: "A y B" con un nombre en el medio llega cortado en pedazos.
    const l = t.split(STOP).map(part), r = part(t) ?? (l.length > 1 && l.every((q) => q !== null) ? l.join(L.junta) : null); return r === null ? null : text.replace(t, () => r);
}
/** Un texto en el idioma de la pantalla. */
export function tr(crudo: string): string {
    const text = llamado(crudo); if (now === 'es' || !WORTH.test(text)) return text;
    const old = memo.get(text); if (old !== undefined) return old;
    // Lo que sigue a un nombre suelto llega con el punto adelante (" · Segunda línea · 21 años"): no es parte del texto, salvo que el diccionario lo tenga así.
    const e = text.trim(), t = e.startsWith('· ') && !exact.has(e) && !forms.some((f) => f.re.source.startsWith('^· ') && f.re.test(e)) ? e.slice(2) : e, r = part(t) ?? pieces(t), out = r === null ? text : text.replace(t, () => r);
    if (memo.size > 6000) memo.clear();
    memo.set(text, out); return out;
}

/** Para quien no eligió: en un país de habla hispana, español, como el sitio; si no, el primero de los de su navegador que el juego hable. */
export function deNavegador(langs: readonly string[], zona: string | null): Idioma {
    if (zona && delSitio({ idiomas: ['en'], zona, agente: '' }) === 'es') return 'es';
    for (const q of langs) { const l = /^(de-ch|gsw)/i.test(q) ? 'de-CH' : q.slice(0, 2).toLowerCase(); if (IDIOMAS.includes(l as Idioma)) return l as Idioma; }
    return 'en';
}
/** El que eligió en el juego, el que eligió en el sitio o el que le corresponde. */
export function detectar(): Idioma {
    try { const v = localStorage.getItem(KEY); if (IDIOMAS.includes(v as Idioma)) return v as Idioma; } catch { /* sin acceso: decide el navegador */ }
    let zona: string | null = null; try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? null; } catch { /* sin zona: decide el idioma */ }
    return leerGuardado() ?? deNavegador(navigator.languages ?? [navigator.language], zona);
}
export const elegir = (lang: Idioma) => { try { localStorage.setItem(KEY, lang); } catch { /* sin acceso: vale hasta cerrar */ } };
