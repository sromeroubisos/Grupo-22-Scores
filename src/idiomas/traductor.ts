/**
 * De un texto en español a otro idioma: exacto, por plantilla, fecha, país o por partes.
 * Lo que no conoce lo devuelve igual: un texto que falta se lee en español, nunca roto.
 */
import { traducirFecha } from './fechas.ts';
import type { IdiomaTraducido } from './idiomas.ts';

export type Textos = Readonly<Record<string, string>>;

interface Plantilla {
    re: RegExp;
    /** El pedazo fijo más largo: descarta la plantilla sin correr la expresión. */
    fijo: string;
    largo: number;
    huecos: string[];
    salida: string;
}

const HUECO = /\{(\d+)(n?)\}/g;
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
const NUMERO = '([-+]?\\d[\\d.,:/%\\u00a0-]*|\\d)';

const clave = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function armarPlantilla(es: string, salida: string): Plantilla | null {
    const huecos: string[] = [];
    let re = '^';
    let desde = 0;
    let fijo = '';
    let largo = 0;
    for (const m of es.matchAll(HUECO)) {
        const antes = es.slice(desde, m.index);
        re += escapar(antes);
        re += m[2] ? NUMERO : '(.+?)';
        huecos.push(m[1]);
        desde = m.index + m[0].length;
        if (antes.length > fijo.length) fijo = antes;
        largo += antes.length;
    }
    const cola = es.slice(desde);
    if (cola.length > fijo.length) fijo = cola;
    largo += cola.length;
    // Sin un pedazo fijo con letras agarraría cualquier cosa.
    if (!/\p{L}/u.test(fijo)) return null;
    return { re: new RegExp(`${re}${escapar(cola)}$`, 'u'), fijo: fijo.trim(), largo, huecos, salida };
}

export function crearTraductor(idioma: IdiomaTraducido, textos: Textos, extra: ReadonlyMap<string, string> = new Map()) {
    const exactos = new Map<string, string>(extra);
    const plantillas: Plantilla[] = [];
    for (const [es, t] of Object.entries(textos)) {
        if (/\{\d+n?\}/.test(es)) {
            const p = armarPlantilla(es, t);
            if (p) plantillas.push(p);
        } else exactos.set(es, t);
    }
    // La más específica primero: "Ganó {1} por {2} puntos" antes que "Ganó {1}".
    plantillas.sort((a, b) => b.largo - a.largo);

    // La misma palabra aparece escrita de varias formas ("Estadisticas", "ESTADÍSTICAS", "Ver tabla"):
    // se guarda una y se la reconoce en todas, copiando las mayúsculas de la que está en pantalla.
    const flexibles = new Map<string, string>();
    for (const [es, t] of exactos) {
        const k = clave(es);
        if (!flexibles.has(k)) flexibles.set(k, t);
    }

    const memoria = new Map<string, string | null>();

    function uno(s: string): string | null {
        const directo = palabra(s);
        if (directo !== null) return directo;
        // Las piezas "Torneos →", "· 3 votos", "Fase:" se guardan una vez, sin el adorno del borde.
        const borde = s.match(/^([^\p{L}\d¿(]*)([\s\S]*?)([^\p{L}\d?)%º.]*)$/u);
        if (borde && borde[2] && (borde[1] || borde[3])) {
            const centro = palabra(borde[2]);
            if (centro !== null) return borde[1] + centro + borde[3];
        }
        return null;
    }

    function palabra(s: string): string | null {
        const e = exactos.get(s);
        if (e !== undefined) return e;
        // Tres letras o menos ("SR", "Tem") son siglas: sólo si coinciden justo.
        if (s.length < 4) return null;
        const f = flexibles.get(clave(s));
        if (f === undefined) return null;
        const letras = s.replace(/[^\p{L}]/gu, '');
        if (letras === letras.toUpperCase()) return f.toUpperCase();
        if (/^\p{Ll}/u.test(letras)) return f.charAt(0).toLowerCase() + f.slice(1);
        return f.charAt(0).toUpperCase() + f.slice(1);
    }

    function buscar(s: string, nivel: number): string | null {
        const directo = uno(s);
        if (directo !== null) return directo;
        const fecha = traducirFecha(s, idioma);
        if (fecha !== null) return fecha;
        for (const p of plantillas) {
            if (!s.includes(p.fijo)) continue;
            const m = p.re.exec(s);
            if (!m) continue;
            return p.salida.replace(HUECO, (_, n: string) => {
                const v = m[p.huecos.indexOf(n) + 1] ?? '';
                return nivel < 2 ? (buscar(v, nivel + 1) ?? v) : v;
            });
        }
        for (const corte of [' · ', ' • ', ' | ', ' — ', ' – ', ': ', ' / ']) {
            if (!s.includes(corte)) continue;
            const partes = s.split(corte);
            const t = partes.map((x) => (nivel < 3 ? buscar(x, nivel + 1) : null));
            // Con dos puntos se pide que sepa el principio: "Árbitro: Juan Pérez" sí, "Juan: Local" no.
            if (corte === ': ' ? t[0] !== null : t.some((x) => x !== null)) return partes.map((x, i) => t[i] ?? x).join(corte);
        }
        if (nivel === 0 && s.length > 24) {
            const frases = s.split(/(?<=[.?…])\s+/);
            if (frases.length > 1) {
                const t = frases.map((x) => buscar(x, 1));
                // Media frase traducida se lee peor que entera en español.
                if (t.every((x) => x !== null)) return t.join(' ');
            }
        }
        return null;
    }

    /** Lo que sólo se entiende por el lugar: "Apertura" es un puesto en una ficha y un torneo en otra pantalla. */
    function porLugar(s: string, tipo: string): string | null {
        const partes = s.split(' · ');
        const t = partes.map((x) => exactos.get(`${tipo}:${x}`) ?? null);
        return t.some((x) => x !== null) ? partes.map((x, i) => t[i] ?? buscar(x, 1) ?? x).join(' · ') : null;
    }

    /** Traduce, o devuelve null si no lo conoce. `tipo` es el lugar donde está (`data-idioma-tipo`). */
    function conocido(texto: string, tipo = ''): string | null {
        const s = texto.replace(/\s+/g, ' ').trim();
        if (s.length < (tipo ? 1 : 2) || !/\p{L}/u.test(s)) return null;
        const k = `${tipo}\n${s}`;
        let r = memoria.get(k);
        if (r === undefined) {
            r = (tipo ? porLugar(s, tipo) : null) ?? (s.length < 2 ? null : buscar(s, 0));
            if (memoria.size > 6000) memoria.clear();
            memoria.set(k, r);
        }
        return r;
    }

    return {
        conocido,
        /** Conserva los espacios de los bordes: React parte las frases en pedazos que se tocan. */
        traducir(texto: string, tipo?: string): string {
            const r = conocido(texto, tipo);
            if (r === null) return texto;
            return (/^\s*/.exec(texto)?.[0] ?? '') + r + (/\s*$/.exec(texto)?.[0] ?? '');
        },
    };
}

export type Traductor = ReturnType<typeof crearTraductor>;
