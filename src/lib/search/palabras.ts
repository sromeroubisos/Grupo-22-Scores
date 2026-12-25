/**
 * Buscar como escribe la gente: sin tildes, en cualquier orden y con palabras de más.
 *
 * "super 9 de cordoba" tiene que encontrar `Súper 9 "B"`, de la Unión Cordobesa de Rugby. La base
 * compara letra por letra, así que se le pide de más (con comodines donde puede haber tilde) y el
 * filtro fino se hace acá.
 */

const VACIAS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'the', 'of']);
const MAX_PALABRAS = 6;

/** Sin tildes, en minúsculas, y con los números aparte: "M19" y "m 19" son lo mismo. */
export function normalizar(texto: string | null | undefined): string {
    return (texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/([a-z])(\d)/g, '$1 $2')
        .replace(/(\d)([a-z])/g, '$1 $2')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/** Las palabras que cuentan. Si sólo hay palabras vacías ("la"), se usan igual. */
export function palabrasDe(busqueda: string): string[] {
    const todas = [...new Set(normalizar(busqueda).split(' ').filter(Boolean))];
    const utiles = todas.filter((p) => !VACIAS.has(p));
    return (utiles.length > 0 ? utiles : todas).slice(0, MAX_PALABRAS);
}

/**
 * Patrón para `ilike`: un comodín de una letra donde el original puede llevar tilde, eñe o diéresis.
 * La palabra ya viene sólo con letras y números, así que no puede romper el filtro.
 */
export function patron(palabra: string): string {
    const abierto = palabra.replace(/[aeioun]/g, '_');
    // "uai" quedaría en tres comodines y traería la tabla entera.
    return abierto.replace(/_/g, '').length >= 2 ? `%${abierto}%` : `%${palabra}%`;
}

/** Raíz para reconocer el gentilicio: cordoba → cordobesa, tucuman → tucumana, mendoza → mendocina. */
export function raiz(palabra: string): string {
    return palabra.length >= 5 ? palabra.slice(0, Math.max(4, palabra.length - 2)) : palabra;
}

function contiene(texto: string, palabra: string): boolean {
    // Un número tiene que ser ese número: el 9 no es el de 1992.
    return /^\d+$/.test(palabra) ? texto.split(' ').includes(palabra) : texto.includes(palabra);
}

export interface Candidato {
    /** Lo que se muestra. */
    titulo: string;
    /** Otros nombres del mismo: corto, dirección web. */
    otros?: ReadonlyArray<string | null | undefined>;
    /** De dónde es: unión, ciudad, provincia, país. */
    contexto?: ReadonlyArray<string | null | undefined>;
}

/**
 * Qué tan bien responde a la búsqueda (menos es mejor), o null si le falta alguna palabra.
 * 0 igual · 1 empieza así · 2 lo contiene seguido · 3 tiene todas las palabras · 4 alguna sale del lugar.
 */
export function puntaje(c: Candidato, busqueda: string, palabras: readonly string[]): number | null {
    const frase = normalizar(busqueda);
    const nombres = [c.titulo, ...(c.otros ?? [])].map(normalizar).filter(Boolean);
    if (nombres.some((n) => n === frase)) return 0;
    if (nombres.some((n) => n.startsWith(frase))) return 1;
    if (nombres.some((n) => ` ${n} `.includes(` ${frase}`))) return 2;
    const nombre = nombres.join(' ');
    const lugar = normalizar((c.contexto ?? []).filter(Boolean).join(' '));
    let usaLugar = false;
    for (const p of palabras) {
        if (contiene(nombre, p)) continue;
        if (!/^\d+$/.test(p) && lugar && contiene(lugar, raiz(p))) { usaLugar = true; continue; }
        return null;
    }
    // Sólo por el lugar no alcanza cuando hay varias palabras: algo del nombre tiene que coincidir.
    if (usaLugar && palabras.length > 1 && !palabras.some((p) => contiene(nombre, p))) return null;
    return usaLugar ? 4 : 3;
}

/** Filtro de listas ya cargadas: ¿alguno de estos textos responde a lo que se escribió? */
export function coincide(busqueda: string, ...campos: ReadonlyArray<string | null | undefined>): boolean {
    const palabras = palabrasDe(busqueda);
    if (palabras.length === 0) return true;
    const texto = normalizar(campos.filter(Boolean).join(' '));
    // Mientras se escribe un número ("1" camino a "10") alcanza con que empiece así.
    return palabras.every((p) => {
        if (/^\d+$/.test(p)) return texto.split(' ').some((t) => t.startsWith(p));
        // Las largas valen por su raíz: "cordoba" encuentra "cordobesa"; "femenino", "femenina".
        return texto.includes(p.length >= 7 ? raiz(p) : p);
    });
}

/**
 * ¿Es una división de un club ("… 7s", "… M15", "… Intermedia", "… \"B\"") y no el club? Quien escribe
 * "tala" busca al club: sus divisiones van después, salvo que la búsqueda las nombre.
 */
export function esDivision(titulo: string, busqueda: string): boolean {
    const marca = /(\b7s\b|\bm\d{1,2}\b|\b(?:pre)?intermedia\b|\bfemenino\b|\bcaballeros\b|\bdamas\b|\bhockey\b|"[^"]+")/i;
    return marca.test(titulo) && !marca.test(busqueda) && normalizar(titulo) !== normalizar(busqueda);
}
