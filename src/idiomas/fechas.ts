/**
 * Pasa al otro idioma las fechas que el sitio ya escribió en español ("jue 24 de diciembre", "24 dic.
 * 2026"). Se trabaja sobre el texto, y no sobre la fecha, porque el formato lo decide cada pantalla.
 */
import type { IdiomaTraducido } from './idiomas.ts';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

type Ficha = { tipo: 'dia' | 'mes'; n: number; corto: boolean };
const FICHAS = new Map<string, Ficha>();
DIAS.forEach((d, n) => {
    const k = sinTildes(d);
    FICHAS.set(k, { tipo: 'dia', n, corto: false });
    FICHAS.set(k.slice(0, 3), { tipo: 'dia', n, corto: true });
});
MESES.forEach((m, n) => {
    FICHAS.set(m, { tipo: 'mes', n, corto: false });
    FICHAS.set(m.slice(0, 3), { tipo: 'mes', n, corto: true });
});
FICHAS.set('setiembre', { tipo: 'mes', n: 8, corto: false });
FICHAS.set('sept', { tipo: 'mes', n: 8, corto: true });

const NOMBRES = new Map<string, string>();
function nombre(idioma: IdiomaTraducido, f: Ficha): string {
    const k = `${idioma}${f.tipo}${f.n}${f.corto}`;
    let v = NOMBRES.get(k);
    if (v === undefined) {
        const largo = f.corto ? 'short' : 'long';
        // 4 de enero de 2026 = domingo.
        const fecha = f.tipo === 'dia' ? new Date(Date.UTC(2026, 0, 4 + f.n)) : new Date(Date.UTC(2026, f.n, 15));
        v = new Intl.DateTimeFormat(idioma === 'en' ? 'en-GB' : idioma === 'pt' ? 'pt-BR' : idioma, {
            [f.tipo === 'dia' ? 'weekday' : 'month']: largo,
            timeZone: 'UTC',
        }).format(fecha);
        if (f.corto) v = v.replace(/\.$/, '');
        if (f.corto && idioma === 'en') v = v.slice(0, 3);
        NOMBRES.set(k, v);
    }
    return v;
}

/** Copia las mayúsculas del original: "JUE" → "THU", "Jue" → "Thu", "jue" → "Thu" (el inglés siempre lleva). */
function comoEl(original: string, traducido: string, idioma: IdiomaTraducido): string {
    const letras = original.replace(/[^\p{L}]/gu, '');
    if (letras.length > 1 && letras === letras.toUpperCase()) return traducido.toUpperCase();
    if (idioma === 'en' || /^\p{Lu}/u.test(letras)) return traducido.charAt(0).toUpperCase() + traducido.slice(1);
    return traducido;
}

const PIEZA = /\p{L}+\.?|\d+|[^\p{L}\d]+/gu;

/** Fechas patrias que en Argentina son nombres de clubes: solas, sin día de la semana ni año, no se tocan. */
const PATRIAS = /^(1|1º|2|3|9|12|15|17|20|24|25) de (febrero|abril|mayo|junio|julio|agosto|octubre|diciembre)$/;

/** Devuelve la fecha en el otro idioma, o null si el texto no es una fecha y nada más. */
export function traducirFecha(texto: string, idioma: IdiomaTraducido): string | null {
    if (texto.length > 60) return null;
    const piezas = texto.match(PIEZA);
    if (!piezas) return null;
    if (/(de|DE) \p{Lu}/u.test(texto) && PATRIAS.test(texto.toLowerCase().trim())) return null;
    const claves = piezas.map((p) => (/^\p{L}/u.test(p) ? sinTildes(p.replace(/\.$/, '')) : null));
    let nombres = 0;
    let numeros = 0;
    for (let i = 0; i < piezas.length; i++) {
        const p = piezas[i];
        const s = claves[i];
        if (/^\d/.test(p)) { numeros++; continue; }
        if (s === null) { if (/[^\s,./:·•|–—()-]/.test(p)) return null; continue; }
        if (FICHAS.has(s)) { nombres++; continue; }
        if (!/^(de|del|a|al|las|h|hs)$/.test(s)) return null;
    }
    if (nombres === 0) return null;
    if (numeros === 0) {
        // Sin números, sólo un nombre entero y suelto. "Julio", "Abril" y "Domingo" también son personas.
        if (piezas.length !== 1 || FICHAS.get(claves[0] as string)?.corto || /^(Julio|Abril|Mayo|Domingo)$/.test(texto)) return null;
    }
    // "mar" es martes y es marzo: es el día si ya hay otro mes, o si abre la fecha ("mar 24/12").
    const hayOtroMes = claves.some((s) => s !== null && s !== 'mar' && FICHAS.get(s)?.tipo === 'mes');
    const ficha = (i: number): Ficha | undefined => {
        const s = claves[i];
        if (s === null) return undefined;
        if (s === 'mar' && (hayOtroMes || i === 0)) return { tipo: 'dia', n: 2, corto: true };
        return FICHAS.get(s);
    };

    const salida: string[] = [];
    piezas.forEach((p, i) => {
        const s = claves[i] ?? '';
        const f = ficha(i);
        if (f) {
            salida.push(comoEl(p, nombre(idioma, f), idioma));
            return;
        }
        if (/^(de|del)$/.test(s) && idioma !== 'pt') {
            // "24 de diciembre de 2026" → "24 December 2026": se va el "de" y el espacio que lo sigue.
            const despues = piezas[i + 1];
            if (despues && /^\s+$/.test(despues)) piezas[i + 1] = '';
            return;
        }
        if (s === 'del') { salida.push('de'); return; }
        if (/^(hs|h)$/.test(s)) { salida.push(idioma === 'en' ? '' : 'h'); return; }
        if (s === 'a' && claves[i + 2] === 'las') {
            salida.push({ en: 'at', pt: 'às', fr: 'à', it: 'alle' }[idioma]);
            piezas[i + 1] = '';
            piezas[i + 2] = '';
            return;
        }
        if (s === 'al' || s === 'a') { salida.push({ en: 'to', pt: 'a', fr: 'au', it: 'al' }[idioma]); return; }
        salida.push(p);
    });
    return salida.join('').replace(/ {2,}/g, ' ').trim();
}
