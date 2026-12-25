/**
 * Arma los archivos de cada idioma (`src/idiomas/textos/*.json`) desde la planilla única
 * `scripts/idiomas/textos.tsv`: una fila por texto, columnas es · en · pt · fr · it.
 *
 *   node scripts/idiomas/armar.mjs
 *
 * `{1}` es un hueco (un nombre); `{1n}`, un hueco que sólo acepta números. Frena si una fila está
 * mal, para que nunca se publique un texto roto.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const IDIOMAS = ['en', 'pt', 'fr', 'it'];
const huecos = (s) => [...s.matchAll(/\{(\d+)n?\}/g)].map((m) => m[1]).sort().join();

export function leer(archivo = path.join(AQUI, 'textos.tsv')) {
    const salida = Object.fromEntries(IDIOMAS.map((i) => [i, {}]));
    const errores = [];
    fs.readFileSync(archivo, 'utf8').split(/\r?\n/).forEach((l, i) => {
        if (!l.trim() || l.startsWith('# ')) return;
        const c = l.split('\t');
        if (c.length !== 5 || c.some((x) => !x.trim())) return void errores.push(`${i + 1}: tiene ${c.length} columnas o una vacía`);
        const [es, ...t] = c;
        if (es in salida.en) return void errores.push(`${i + 1}: "${es}" está repetido`);
        t.forEach((x, k) => {
            if (huecos(x) !== huecos(es)) errores.push(`${i + 1}: los huecos de ${IDIOMAS[k]} no coinciden en "${es}"`);
            salida[IDIOMAS[k]][es] = x;
        });
    });
    return { salida, errores };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const { salida, errores } = leer();
    if (errores.length) { console.error(errores.join('\n')); process.exit(1); }
    const destino = path.join(AQUI, '../../src/idiomas/textos');
    fs.mkdirSync(destino, { recursive: true });
    for (const i of IDIOMAS) fs.writeFileSync(path.join(destino, `${i}.json`), `${JSON.stringify(salida[i], null, 0).replace(/","/g, '",\n"')}\n`);
    console.log(Object.keys(salida.en).length, 'textos en', IDIOMAS.join(', '));
}
