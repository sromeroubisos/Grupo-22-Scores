/*
 * LOS APELLIDOS DEL JUEGO: a cada jugador de los planteles le cambia una vocal del apellido (la regla está en
 * `data/apellidos.ts`). Se corre después de regenerar cualquier plantel. A un archivo que ya pasó no lo toca: lleva una marca.
 *
 *   npx tsx scripts/primera/jugadores.mts                        muestra cuántos cambiaría
 *   npx tsx scripts/primera/jugadores.mts --escribir             lo aplica
 *   npx tsx scripts/primera/jugadores.mts --complemento=<archivo> --de=<carpeta>
 *        le suma los nombres de verdad al complemento de los clubes. Salen de una copia de los planteles sin cambiar, que no
 *        va al repo ni al juego
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { limar } from '../../src/features/primera/data/apellidos.ts';

const DATA = fileURLToPath(new URL('../../src/features/primera/data/', import.meta.url)), MARCA = '/* Apellidos cambiados: scripts/primera/jugadores.mts */\n';
const arg = (k: string) => process.argv.find((q) => q.startsWith(`--${k}=`))?.slice(k.length + 3);
/** inicial/apellido/valoración, como está en los planteles. El que tiene el nombre entero es inventado: queda igual. */
const FILA = /((?:^|[,;:'"`] ?)\p{L}\d*\/)([^/,;"\n]+?)(?=\/\d{2}\/)/gmu;
type Como = (t: string, one: (last: string, head: string) => string) => string;
const filas: Como = (t, one) => t.replace(FILA, (_, h: string, l: string) => h + one(l, h));
const linea = (re: RegExp): Como => (t, one) => t.replace(re, (_, h: string, l: string, z: string) => h + one(l, h) + z);
const FILES: [string, Como][] = [
    ['squads.generated', filas], ['squads.clubs.generated', filas], ['squads.epoca.generated', filas], ['squads.past.generated', filas], ['squads.m20.generated', filas], ['sra2027', filas], ['legends', filas],
    ['top', linea(/((?:^|\||`)\p{Lu}\d? )([^|\r\n]+?)( [A-Z]{2} [A-Z]{3})(?=[|\r\n`])/gmu)],
    ['logros', linea(/(^[a-z][\w-]+\|\p{L}\d*\|)([^|\n]+)(\|(?:anio|try|gol)\|)/gmu)],
    ['origen', (t, one) => t.replace(/^( {4}'[\w-]+': ')([^\n]*)(',)$/gmu, (_, a: string, row: string, z: string) => a + row.replace(/(\p{L}\d*\/)([^,=]+)/gu, (_q, h: string, l: string) => h + one(l, h)) + z)],
    ['model', (t, one) => t.replace(/(const PUMAS7 = \[)([^\]]+)/, (_, a: string, l: string) => a + l.replace(/(\p{L}\/)([^']+)/gu, (_q, h: string, x: string) => h + one(x, h)))],
    ['squads', (t, one) => t.replace(/('\p{L}\/)([^']+)(': \d\d\b)/gu, (_, h: string, x: string, z: string) => h + one(x, h) + z)],
];
const suelto = (l: string) => l.replaceAll("\\'", "'"), out = arg('complemento');
if (out) {
    const de = arg('de'); if (!de) throw Error('Falta --de=<carpeta con los planteles sin cambiar>');
    const all = new Map<string, string>(), q = JSON.parse(readFileSync(out, 'utf8')), hockey = q.sport === 'hockey'; let choca = 0;
    // De hockey solo hay gente de verdad en las épocas. Un plantel de rugby tiene nueve puestos.
    for (const [f, como] of FILES) {
        const epoca = f.includes('epoca'); if (hockey && !epoca) continue;
        let t = readFileSync(join(de, `${f}.ts`), 'utf8'); if (t.startsWith(MARCA)) throw Error(`${f} ya está cambiado: de ahí no salen los nombres de antes.`);
        if (epoca) t = t.split('\n').filter((l) => (l.split(';').length >= 9) !== hockey).join('\n');
        como(t, (l, h) => {
            const first = /(\p{L}[^/| ]*)[/| ]$/u.exec(h)![1], was = suelto(l), now = limar(was); if (now === was || !/^\p{L}\d*$/u.test(first)) return l;
            const k = `${first}/${now}`, v = `${first[0]}/${was}`; if (all.has(k)) { if (all.get(k) !== v) choca++; } else all.set(k, v); return l;
        });
    }
    writeFileSync(out, JSON.stringify({ ...q, jugadores: Object.fromEntries([...all].sort(([a], [b]) => (a < b ? -1 : 1))) })); console.log('jugadores', all.size, 'chocan', choca);
} else for (const [f, como] of FILES) {
    const at = join(DATA, `${f}.ts`), t = readFileSync(at, 'utf8'); if (t.startsWith(MARCA)) { console.log(f, 'ya estaba'); continue; }
    let n = 0, igual = 0; const now = como(t, (l) => { const was = suelto(l), x = limar(was); n++; if (x === was) igual++; return l.includes("\\'") ? x.replaceAll("'", "\\'") : x; });
    console.log(f, n, 'sin cambiar', igual); if (process.argv.includes('--escribir')) writeFileSync(at, MARCA + now);
}
