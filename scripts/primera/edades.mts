/*
 * LAS EDADES: corrige las de los planteles. Se corre después de regenerarlos y de cambiar los apellidos.
 *
 *   npx tsx scripts/primera/edades.mts --datos=<edades.json>              muestra cuántas cambiaría
 *   npx tsx scripts/primera/edades.mts --datos=<edades.json> --escribir   las aplica
 *
 * `edades.json` es { club: { "inicial/apellido": edad } } con los apellidos sin cambiar, y no va al repo. Sale de cruzar los
 * planteles con las fechas de nacimiento de Wikidata (CC0), en febrero de 2027. De los clubes argentinos no hay fechas
 * publicadas: ahí la edad se inventa, repartida como en un plantel de verdad y no pareja entre los 20 y los 32.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { limar } from '../../src/features/primera/data/apellidos.ts';

const DATA = fileURLToPath(new URL('../../src/features/primera/data/', import.meta.url)), arg = (k: string) => process.argv.find((q) => q.startsWith(`--${k}=`))?.slice(k.length + 3);
const datos = JSON.parse(readFileSync(arg('datos')!, 'utf8')) as Record<string, Record<string, number>>, nuevas = new Map<string, number>();
for (const [club, l] of Object.entries(datos)) for (const [q, edad] of Object.entries(l)) { const i = q.indexOf('/'); nuevas.set(`${club}:${q.slice(0, i)}/${limar(q.slice(i + 1))}`, edad); }
const hash = (s: string) => { let h = 7; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
/** Cuántos hay de cada edad en una primera, desde los 20. */
const CURVA = [9, 11, 12, 12, 11, 10, 9, 8, 7, 5, 4, 3, 2.4, 1.6, 1, 0.6, 0.4], TODOS = CURVA.reduce((a, b) => a + b, 0);
/** Los de adelante duran más; los de más nivel están en la mitad de la carrera. `puesto`: 0 es el primer pilar. */
function inventada(clave: string, fila: number, lugar: number): number {
    let x = ((hash(`edad:${clave}`) % 10007) / 10007) * TODOS, i = 0; while (x > CURVA[i] && i < CURVA.length - 1) x -= CURVA[i++];
    return 20 + Math.max(0, Math.min(CURVA.length - 1, i + (fila < 2 ? 1 : fila > 6 ? -1 : 0) + (lugar === 0 && i < 3 ? 2 + (hash(`sube:${clave}`) % 5) : lugar > 2 && i > 9 ? -3 : 0)));
}
const LOCAL = /^a[rf]-/; let cambian = 0, reales = 0, promesas = 0; const edades = new Map<string, number>();
const filas = (club: string, row: string) => row.split(';').map((f, n) => f.split(',').map((q, lugar) => {
    const m = /^(\s*)([^/]+)\/([^/]+)\/(\d+)\/(\d+)(\/[^/]*)?(\/.*)?$/.exec(q); if (!m) return q;
    const [, pre, ini, last, v, was, tag = '', from = ''] = m, clave = `${club}:${ini}/${last}`, dicha = nuevas.get(clave), edad = dicha ?? (LOCAL.test(club) ? inventada(clave, n, lugar) : Number(was));
    if (dicha) reales++; if (edad !== Number(was)) cambian++; edades.set(clave, edad);
    // Una promesa de 28 no es una promesa.
    const t = tag.toLowerCase() === '/j' && edad > 23 ? (promesas++, from ? '/' : '') : tag; return `${pre}${ini}/${last}/${v}/${edad}${t}${from}`;
}).join(',')).join(';');
const poner = (file: string, how: (t: string) => string) => { const t = readFileSync(DATA + file, 'utf8'), o = how(t); if (o !== t && process.argv.includes('--escribir')) writeFileSync(DATA + file, o); };
for (const f of ['squads.generated.ts', 'squads.clubs.generated.ts']) poner(f, (t) => t.replace(/^( {4}'([\w-]+)': ')((?:\d+:)?)((?:[^'\\\n]|\\.)*)'/gm, (_, a: string, id: string, nivel: string, row: string) => `${a}${nivel}${filas(id, row)}'`));
poner('sra2027.ts', (t) => { const at = t.indexOf('SRA_SQUADS'); let club = ''; return t.slice(0, at) + t.slice(at).split('\n').map((l) => { club = /^ {4}'([\w-]+)': \{/.exec(l)?.[1] ?? club; return l.replace(/list\('([^']*)'\)/g, (_, row: string) => `list('${filas(club, row)}')`); }).join('\n'); });
// Los de los equipos de la temporada son los mismos: la misma edad que en su club.
poner('tots.ts', (t) => t.replace(/^((?:ar|af|club)-[\w-]+)\|([^|]+)\|([^|]+)\|([^|]+)\|(\d+)\|/gm, (all, club: string, ini: string, last: string, pos: string, was: string) => { const e = edades.get(`${club}:${ini}/${last}`); if (e && e !== Number(was)) cambian++; return e ? `${club}|${ini}|${last}|${pos}|${e}|` : all; }));
console.log(`${cambian} cambian, ${reales} con fecha publicada, ${promesas} dejan de ser promesa.`);
