/**
 * Deja solo la inicial del nombre en los planteles: el juego nunca lleva el nombre de pila de nadie, ni en pantalla ni en los datos.
 *   node scripts/primera/iniciales.mjs
 * Se corre siempre después de `planteles-mundo.mjs`, `planteles-clubes.mjs` y `sra-valoraciones.mjs`. Esos tres cruzan a la gente
 * por nombre completo: para rehacerlos hay que correrlos en ese orden, con los nombres enteros, y pasar este al final.
 * Si dos personas distintas comparten inicial y apellido, la segunda lleva un número (`J2`). No se ve: `nameOf` usa la primera letra.
 */
import fs from 'node:fs';
const D = 'src/features/primera/data/', plain = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}]/gu, '');
const people = new Map(), count = new Map();
const short = (first, last) => {
    if (/^\p{L}\d*$/u.test(first)) return first;
    const i = [...first.trim()][0].toUpperCase(), who = plain(first + last), at = `${plain(i)} ${plain(last)}`;
    if (!people.has(who)) { const n = (count.get(at) ?? 0) + 1; count.set(at, n); people.set(who, n > 1 ? n : ''); }
    return i + people.get(who);
};
const QUOTED = /'([^']*\/[^']*)'/g, NAME = /(^|[;,:]) ?([^\/;,:]*\p{L}[^\/;,:]*)\/([^\/;,]+)/gu;
for (const [file, only] of [['sra2027.ts', /list\('/], ['squads.generated.ts', /^ {4}'/], ['squads.clubs.generated.ts', /^ {4}'/], ['model.ts', /^const PUMAS7/]]) {
    const src = fs.readFileSync(D + file, 'utf8'); let n = 0;
    const out = src.split('\n').map((row) => (only.test(row) ? row.replace(QUOTED, (_, t) => `'${t.replace(NAME, (x, sep, a, b) => { n++; return `${sep}${x[sep.length] === ' ' ? ' ' : ''}${short(a, b)}/${b}`; })}'`) : row)).join('\n');
    fs.writeFileSync(D + file, out); console.log(file, n);
}
