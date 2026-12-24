/**
 * Las valoraciones del Super Rugby Américas, a partir de lo que hizo cada uno en la temporada 2026.
 *   node scripts/primera/sra-valoraciones.mjs
 * Lee `scripts/super-rugby-americas-2026/fuente/sra-datos.json` y los planteles de `sra2027.ts`, y reescribe los planteles
 * con valoración y edad. No toca la base. Ojo: los nombres del archivo ya pasaron por `iniciales.mjs`, y este busca por el nombre
 * entero: antes de correrlo hay que volver a ponerlos. Si cambia un plantel, se edita ahí (Nombre/Apellido alcanza) y se corre de nuevo.
 */
import fs from 'node:fs';
const FILE = 'src/features/primera/data/sra2027.ts', src = fs.readFileSync(FILE, 'utf8'), d = JSON.parse(fs.readFileSync('scripts/super-rugby-americas-2026/fuente/sra-datos.json', 'utf8'));
const f = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean);
const set = (t) => new Set(t.split(',').map((q) => f(q).join(' ')));
/** Entre 67 y 75: por encima del mejor club argentino (66). El orden sale de hasta dónde llegó cada uno en 2026: campeón, finalista, semifinalistas y el resto. Selknam sube por su base de la selección. */
const LEVEL = { 'club-pampas': 75, 'club-dogos-xv': 73, 'club-tarucas': 72, 'club-capibaras-xv': 72, 'club-selknam': 72, 'club-penarol-rugby': 69, 'club-yacare-xv': 67 };
/** De la selección mayor, o de los seleccionados XV de agosto de 2026. */
const SEL = set('Augusto Böhme,Iñaki Gurruchaga,Salvador Lues,Javier Carrasco,Santiago Pedrero,Clemente Saavedra,Domingo Saavedra,Alfonso Escobar,Martín Sigren,Marcelo Torrealba,Lucas Berti,Rodrigo Fernández,Matías Garafulic,Cristóbal Game,Luca Strabucchi,Norman Aguayo,Emilio Shea,Bruno Sáez,Ernesto Tchimino,Raimundo Martínez,Tomás Salas,Manuel Ardao,Manuel Diana,Lucas Bianchi,Felipe Aliaga,Mateo Perillo,Alfonso Perillo,Justo Ferrario,Joaquín Myszka,Ignacio Facciolo,Juan Manuel Alonso,Mateo Sanguinetti,Reinaldo Piussi,Joaquín Suárez Soto,Manuel Ponte,Pedro Suárez,Matías Benítez,Jordi Chávez,Luis Quinteros,Francisco Bareiro,Ariel Núñez,Juan Daniel González,Ramiro Amarilla,Arturo López,Diego Correa,Enzo Avaca,Francisco Sluga,Ignacio Gandini,Juan Pedro Bernasconi,Alejo Sugasti,Ignacio Dogliani,Franco Rossetto,Pedro Coll,Simón Pfister,Juan Greising Revol,Nicolás Revol Pitt,Rodrigo Fernández Criado,Thiago Sbrocco,Nicolás Viola,Luciano Avaca,Joaquín Domínguez');
/** Con recorrido en Los Pumas o afuera: no se los puede medir solo por los minutos de 2026. */
const KNOWN = { 'Santiago Cordero': [7.5, 33], 'Matías Orlando': [7.5, 35], 'Lautaro Bazán Vélez': [7.5, 30], 'Matías Osadczuk': [6.5, 29], 'Nicolás D’Amorim': [5.5, 28], 'Eliseo Morales': [5, 27] };
/** Con ficha en el M20 argentino: nacimiento de la base. La edad es al empezar el torneo 2027. */
const YOUNG = { 'Bautista Benavides': 19, 'Federico Torre': 18, 'Bautista Quiroga Miguens': 20, 'Benjamín Ledesma Arocena': 21, 'Jerónimo Sorondo': 20, 'Laureano Valle': 20, 'Federico Serpa': 20 };
/** Puestos a mano: valoración y, si es una joya, la marca `J`. Mandan sobre la cuenta. */
const FIXED = { 'Matías Osadczuk': [81], 'Enzo Avaca': [76, 'J'], 'Giuliano Avaca': [75, 'J'], 'Luciano Avaca': [73, 'J'], /* En la lista de Los Pumas de octubre de 2026. */ 'Mateo Soler': [80], 'Faustino Sánchez Valarolo': [80] };
const NEED = { PI: 2, HO: 1, SL: 2, TL: 3, MS: 1, AP: 1, CE: 2, WI: 2, FB: 1 };
const all = d.jugadores.map((j) => ({ ...j, t: f(j.jugador) }));
const find = (club, first, last) => { // la fuente escribe «Ehtan»
    if (first === 'Ethan') first = 'Ehtan';
    const a = f(first), b = f(last), hit = all.filter((j) => a.some((w) => j.t.includes(w)) && b.every((w) => j.t.includes(w)));
    return hit.find((j) => f(j.equipo).some((w) => club.includes(w))) ?? (hit.length === 1 ? hit[0] : undefined);
};
/** Siempre la misma edad para el mismo nombre. */
const spread = (s, from, to) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return from + (h % (to - from + 1)); };
const out = src.replace(/^ {4}'(club-[\w-]+)': \{\n((?: {8}(?:PI|HO|SL|TL|MS|AP|CE|WI|FB): list\('[^']*'\),\n)+) {4}\},/gm, (_, club, body) => {
    const rows = body.trim().split('\n').map((l) => { const [, pos, t] = /(\w\w): list\('([^']*)'\)/.exec(l); return [pos, t.split(',').map((q) => {
        const [first, last] = q.trim().split('/'), n = `${first} ${last}`, id = f(n).join(' '), j = find(club, first, last), min = j?.min ?? 0, kick = j ? j.puntos - j.tries * 5 : 0, known = KNOWN[n], back = 'MSAPCEWIFB'.includes(pos);
        let v = 5 * Math.sqrt(Math.min(1, min / 1000)) + Math.min(2, (j?.tries ?? 0) / (back ? 5 : 4)) + Math.min(1.5, kick / 50) + (SEL.has(id) ? 1.8 : 0) + (YOUNG[n] ? 2.5 : 0);
        if (known) v = Math.max(v, known[0]);
        const age = known?.[1] ?? YOUNG[n] ?? (min > 600 ? spread(n, 23, 29) : min > 150 ? spread(n, 21, 27) : SEL.has(id) ? spread(n, 24, 30) : spread(n, 19, 22));
        return { first, last, v, age, fix: FIXED[n]?.[0], tag: FIXED[n]?.[1] ?? ( YOUNG[n] ? 'j' : kick >= 30 ? 'k' : back && (j?.tries ?? 0) >= 7 ? 't' : '') };
    }).sort((a, b) => b.v - a.v)]; });
    const top = rows.flatMap(([pos, l]) => l.slice(0, NEED[pos])), mean = top.reduce((s, p) => s + p.v, 0) / top.length;
    return `    '${club}': {\n${rows.map(([pos, l]) => `        ${pos}: list('${l.map((p) => [p.first, p.last, p.fix ?? Math.round(LEVEL[club] + (p.v - mean) * 1.1), p.age, ...(p.tag ? [p.tag] : [])].join('/')).join(', ')}'),\n`).join('')}    },`;
}).replace(/export const SRA_LEVELS[^\n]*\n/, `export const SRA_LEVELS: Record<string, number> = ${JSON.stringify(LEVEL).replace(/"/g, "'").replace(/:/g, ': ').replace(/,/g, ', ').replace('{', '{ ').replace('}', ' }')};\n`);
fs.writeFileSync(FILE, out);
