/*
 * LOS PLANTELES FEMENINOS DE CLUBES: de las listas publicadas por las ligas y los clubes a `data/squads.femeninos.generated.ts`.
 *
 *   npx tsx scripts/primera/planteles-femeninos.mjs <carpeta con *.txt y mapa.json> <pack con los nombres> <salida del complemento>
 *
 * Las listas y el complemento viven fuera del repo: acá solo queda el apellido con una vocal cambiada, como en los demás planteles.
 * La valoración es una estimación propia: sale del nivel del club, y adentro van primero las internacionales.
 */
import fs from 'node:fs';
import path from 'node:path';
import { limar } from '../../src/features/primera/data/apellidos.ts';
import { CLUBS } from '../../src/features/primera/data/model.ts';
import { RUGBY_ROWS } from '../../src/features/primera/data/clubs.generated.ts';

/** El nivel del catálogo, sin convertir: el de CLUBS ya sale de estos mismos planteles, y al regenerar se convertía dos veces. */
const NIVEL = new Map(RUGBY_ROWS.map((r) => { const q = r.split('|'); return [q[0], Number(q[7])]; }));

const [DIR, PACK, SALE] = process.argv.slice(2), mapa = JSON.parse(fs.readFileSync(path.join(DIR, 'mapa.json'), 'utf8')), antes = JSON.parse(fs.readFileSync(PACK, 'utf8')).jugadores;
const ORDER = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'], NEED = { PI: 2, HO: 1, SL: 2, TL: 3, MS: 1, AP: 1, CE: 2, WI: 2, FB: 1 }, CAP = { PI: 6, HO: 3, SL: 4, TL: 6, MS: 3, AP: 3, CE: 5, WI: 5, FB: 3 };
const POS = { pilar: 'PI', hooker: 'HO', segunda: 'SL', tercera: 'TL', ocho: 'TL', nueve: 'MS', diez: 'AP', centro: 'CE', wing: 'WI', fullback: 'FB' }, GRUPO = { forward: ['PI', 'HO', 'SL', 'TL'], back: ['MS', 'AP', 'CE', 'WI', 'FB'] };
const plain = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, ''), hash = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/** La que juega en una franquicia y en su provincia figura en la franquicia. */
const FRANQUICIA = ['nzf-blues', 'nzf-matatu', 'nzf-hurricanes-poua', 'nzf-chiefs-manawa'];
const PARTE = /^(?:de|del|della|di|da|dos|das|du|le|la|los|las|van|von|der|den|ter|te|st\.?|san|santa|el|al|y)$/i;
/** Nombre y apellido. Con una barra ya vienen separados; si no, el apellido arranca en la partícula, si hay una; con tres palabras o más en español son dos apellidos y va el primero. */
function partes(full, hispana) { if (full.includes('/')) { const [a, b] = full.split('/'); return [a.trim()[0].toUpperCase(), b.trim()]; } const w = full.trim().split(/\s+/); let i = w.findIndex((q, k) => k > 0 && PARTE.test(q)); if (i < 0) i = hispana && w.length > 3 ? 2 : hispana && w.length === 3 ? 1 : w.length - 1; let j = w.length; if (hispana) { j = i; while (j < w.length && PARTE.test(w[j])) j++; j++; } return [w[0][0].toUpperCase(), w.slice(i, j).join(' ')]; }
const clubs = new Map(), sobra = []; let at = null, hisp = false;
for (const f of fs.readdirSync(DIR).filter((q) => q.endsWith('.txt')).sort()) for (const line of fs.readFileSync(path.join(DIR, f), 'utf8').split(/\r?\n/)) {
    if (line.startsWith('#')) { const [t, c] = line.slice(1).split('|').map((q) => q.trim()), id = mapa[`${t}|${c}`]; if (!id) sobra.push(`${t}|${c}`); hisp = /^(ef|af|clf)-/.test(id ?? ''); at = id ? clubs.get(id) ?? clubs.set(id, []).get(id) : null; continue; }
    if (!at || !line.includes('|')) continue;
    const [name, pos, land, year] = line.split('|').map((q) => q.trim()); at.push({ name, pos: pos.toLowerCase(), land, year: Number(year) || 0, hisp });
}
const usadas = new Map(Object.entries(antes)), nuevas = {}, vistas = new Set(), out = [], dice = [];
for (const [id, l] of [...clubs].sort(([a], [b]) => FRANQUICIA.indexOf(b) - FRANQUICIA.indexOf(a) || (a < b ? -1 : 1))) {
    const club = CLUBS.rugby.find((c) => c.id === id); if (!club) throw Error(`no existe ${id}`);
    // Con menos de 18 no va nadie, una misma persona juega en un solo club y sin puesto publicado no se adivina.
    const gente = l.filter((p) => p.pos && !(p.year && 2026 - p.year < 18) && !vistas.has(plain(p.name)) && vistas.add(plain(p.name))), by = Object.fromEntries(ORDER.map((p) => [p, gente.filter((q) => POS[q.pos] === p)]));
    for (const p of gente) if (GRUPO[p.pos]) { const k = GRUPO[p.pos].slice().sort((a, b) => by[a].length / CAP[a] - by[b].length / CAP[b])[0]; by[k].push(p); } else if (!POS[p.pos]) throw Error(`${id}: puesto «${p.pos}»`);
    for (const p of ORDER) by[p] = by[p].map((q, i) => ({ ...q, v: (q.year ? 3 : 0) - i * 0.12 + (hash(id + q.name) % 5) * 0.4 })).sort((a, b) => b.v - a.v).slice(0, CAP[p]);
    const n = ORDER.reduce((s, p) => s + by[p].length, 0); if (n < 10) { dice.push(`${id}: solo ${n}, queda como estaba`); continue; }
    const first = ORDER.flatMap((p) => by[p].slice(0, NEED[p])), media = first.reduce((s, q) => s + q.v, 0) / first.length, L = NIVEL.get(id) ?? club.level;
    out.push(`    '${id}': '${L}:${ORDER.map((p) => by[p].map((q, i) => {
        const [ini, last] = partes(q.name, q.hisp), corto = limar(last), real = `${ini}/${last}`; let k = `${ini}/${corto}`; for (let j = 2; usadas.has(k) && (usadas.get(k) !== real || Object.hasOwn(nuevas, k)); j++) k = `${ini}${j}/${corto}`;
        usadas.set(k, real); nuevas[k] = real;
        const age = q.year ? 2026 - q.year : 21 + (hash(`edad${q.name}`) % 11), ovr = Math.round(L + q.v - media - (i < NEED[p] ? 0 : 3)), de = q.land && q.land !== mapa.pais?.[id.split('-')[0]] ? `/${q.land.replace('ZAF', 'RSA').replace('FJI', 'FIJ').replace('NLD', 'NED').replace('DEU', 'GER')}` : '';
        return `${k.replaceAll("'", "\\'")}/${ovr}/${age}${de ? `/${de}` : ''}`;
    }).join(',')).join(';')}',`);
    dice.push(`${id} ${n}`);
}
fs.writeFileSync('src/features/primera/data/squads.femeninos.generated.ts', `/* Apellidos cambiados: scripts/primera/jugadores.mts */
// ARCHIVO GENERADO por scripts/primera/planteles-femeninos.mjs — no editar a mano.
// Planteles publicados por las ligas y los clubes. Donde no se publica la edad es un relleno; las valoraciones son una estimación propia.
// El mismo orden que \`squads.clubs.generated.ts\`.
export const FEM_SQUADS: Record<string, string> = {
${out.join('\n')}
};
`.replace(/\n/g, '\r\n'));
fs.writeFileSync(SALE, JSON.stringify(nuevas)); console.log(dice.join(' · ')); console.log('clubes', out.length, 'jugadoras', Object.keys(nuevas).length, 'KB', Math.round(out.join('').length / 1024), 'sin club en el juego:', sobra.join(' ; '));
