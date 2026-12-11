/**
 * Alta de la votación del XV Ideal 2026 del Regional Pampeano y del Patagónico:
 * una votación por región, 15 camisetas, candidatos por puesto ordenados por
 * Índice S22 ponderado por instancia (campeón ×1,2, finalista ×1,15,
 * semifinalista ×1,07) y con sus PJ y puntos de la temporada. Mismo molde que
 * scripts/xv-ideal/argentino-juvenil-m17-2026.mjs.
 *
 *   node scripts/xv-ideal/regional-pampeano-patagonico-2026.mjs --plan
 *   node scripts/xv-ideal/regional-pampeano-patagonico-2026.mjs --execute
 *   node scripts/xv-ideal/regional-pampeano-patagonico-2026.mjs --execute --cerrar   (cierra las dos)
 *
 * Datos: g22scores sin los partidos duplicados (19 del Regional Pampeano y 2 de
 * la Copa Oro URS), mínimo 4 partidos (320 minutos) en el puesto.
 *
 * Los puestos que van de a dos (4-5, 6-7, 11-14, 12-13) tenían una sola lista de
 * cinco: se repartió alternando el orden del índice (1º, 3º y 5º a la primera
 * camiseta; 2º y 4º a la segunda), así cada camiseta tiene candidatos propios y
 * nadie puede votar al mismo jugador dos veces en el par.
 *
 * Idempotente: si la votación de una región ya existe (mismo group_key + name) se
 * le actualizan los candidatos SIN tocar los votos (ids = camiseta + nombre).
 * La lista de abajo es el CANON.
 */
import fs from 'node:fs';
import path from 'node:path';

const GROUP_KEY = 'regional-pampeano-patagonico-2026';
const TITLE = 'XV Ideal del Pampeano y el Patagónico 2026';
/** Cierre de las dos votaciones (hora de Argentina). Pasada esta hora el servidor rechaza votos. */
const CIERRE = '2026-12-17T11:00:00-03:00';

/** slug = torneo al que se vincula la votación; null = sin vínculo (el Patagónico junta varios). */
const ZONAS = [
  { header: 'PAMPEANO', name: 'Pampeano', slug: null, position: 0 },
  { header: 'PATAGONICO', name: 'Patagónico', slug: null, position: 1 },
];

/** Escudo de cada club (archivo en public/clubs). */
const ESCUDOS = {
  'Sportiva': 'sb-sociedad-sportiva-de-bahia-blanca', 'Universitario MdP': 'universitario-de-mar-del-plata',
  'IPR Sporting': 'ipr-sporting', 'Mar del Plata Club': 'sb-mar-del-plata-club', 'Comercial': 'sb-comercial-r-c',
  'San Ignacio': 'sb-san-ignacio-r-c',
  'Calafate': 'sb-calafate-r-c', 'Chenque': 'sb-chenque-r-c', 'Patoruzú': 'sb-patoruzu-r-c', 'Comodoro': 'sb-comodoro-r-c',
  'Deportivo Portugués': 'sb-deportivo-portugues', 'Trelew': 'sb-trelew-r-c', 'Marabunta': 'sb-marabunta-r-c',
  'Neuquén': 'sb-neuquen-r-c', 'Roca': 'sb-roca-r-c', 'Coihues': 'coihues-r-c',
};

const LISTAS = `
PAMPEANO
1 · Pilar izquierdo
* Iñaki Azcoitia (Sportiva) · 24 PJ · 5 pts
* Luca Amalfitani (IPR Sporting) · 21 PJ · 10 pts
* Juan Cruz Parra Videla (Universitario MdP) · 18 PJ · 5 pts
* Tomás Sestelo Cangelli (Mar del Plata Club) · 16 PJ · 15 pts
* Franco Picasso (Comercial) · 21 PJ · 5 pts
2 · Hooker
* Santiago Bancora (Sportiva) · 19 PJ · 10 pts
* Benjamín Victoria (Universitario MdP) · 18 PJ · 10 pts
* Sebastián Hernando (Mar del Plata Club) · 17 PJ · 40 pts
* Facundo Vázquez Irrazábal (Comercial) · 11 PJ · 35 pts
* Mateo Arambarri (Mar del Plata Club) · 11 PJ · 20 pts
3 · Pilar derecho
* Benjamín Duarte Méndez (Universitario MdP) · 15 PJ · 40 pts
* Ignacio Lance (Sportiva) · 22 PJ · 0 pts
* Iván Ballesteros (IPR Sporting) · 21 PJ · 0 pts
* Franco Bombini (Mar del Plata Club) · 15 PJ · 25 pts
* Valentino Di Filippo (Comercial) · 14 PJ · 10 pts
4 · Segunda línea
* Francisco Cantalejos (Sportiva) · 26 PJ · 80 pts
* Pedro Cedarry (IPR Sporting) · 21 PJ · 20 pts
* Leandro Ahrndt (Mar del Plata Club) · 23 PJ · 15 pts
5 · Segunda línea
* Juan Bautista Victoria (Universitario MdP) · 15 PJ · 30 pts
* Federico Stein (Sportiva) · 26 PJ · 0 pts
6 · Ala
* Francisco Cantalejos (Sportiva) · 26 PJ · 80 pts
* Felipe Inchausti (Sportiva) · 22 PJ · 30 pts
* Francisco Santos (Comercial) · 21 PJ · 15 pts
7 · Ala
* Francisco Barreca (Universitario MdP) · 21 PJ · 75 pts
* Thiago Loiacono (Sportiva) · 19 PJ · 15 pts
8 · Octavo
* Francisco Barreca (Universitario MdP) · 21 PJ · 75 pts
* Ignacio Castañón (IPR Sporting) · 24 PJ · 80 pts
* Joaquín José Rojas (Mar del Plata Club) · 16 PJ · 85 pts
* Gonzalo Pfister (Universitario MdP) · 18 PJ · 55 pts
* Tomás Inchausti (Sportiva) · 16 PJ · 45 pts
9 · Medio scrum
* Rafael Larrañaga (Sportiva) · 28 PJ · 48 pts
* Felipe Jeckeln (Comercial) · 19 PJ · 42 pts
* Felipe Fortte (San Ignacio) · 14 PJ · 57 pts
* Ignacio Fuscaldo (IPR Sporting) · 13 PJ · 25 pts
* José Arregui (Universitario MdP) · 13 PJ · 20 pts
10 · Apertura
* Benito Soler Villén (Universitario MdP) · 22 PJ · 260 pts
* Renato Abad (IPR Sporting) · 23 PJ · 288 pts
* Mateo Kohler (Sportiva) · 21 PJ · 191 pts
* Tomás Bermúdez Caneparis (Sportiva) · 24 PJ · 89 pts
* Felipe Charles (IPR Sporting) · 18 PJ · 79 pts
11 · Wing izquierdo
* Felipe Serrat (Sportiva) · 23 PJ · 164 pts
* Lautaro García (San Ignacio) · 19 PJ · 142 pts
* Franco Rodríguez Reinoso (Universitario MdP) · 20 PJ · 60 pts
12 · Primer centro
* Renato Abad (IPR Sporting) · 23 PJ · 288 pts
* Tomás Bermúdez Caneparis (Sportiva) · 24 PJ · 89 pts
* Franco Rodríguez Reinoso (Universitario MdP) · 20 PJ · 60 pts
13 · Segundo centro
* Pedro Zorzano (Sportiva) · 27 PJ · 110 pts
* Gonzalo Recalde (Mar del Plata Club) · 20 PJ · 107 pts
14 · Wing derecho
* Alan Martínez (Sportiva) · 28 PJ · 85 pts
* Juan Ignacio Kaspin (Comercial) · 19 PJ · 100 pts
15 · Fullback
* Patricio Cantalejos (Sportiva) · 22 PJ · 99 pts
* Pedro Hernández Coste (Mar del Plata Club) · 19 PJ · 169 pts
* Lautaro García (San Ignacio) · 19 PJ · 142 pts
* Gonzalo Jáuregui (Comercial) · 18 PJ · 114 pts
* Juan Ignacio Kaspin (Comercial) · 19 PJ · 100 pts

PATAGONICO
1 · Pilar izquierdo
* Denis Roldán (Patoruzú) · 7 PJ · 5 pts
* Pablo Vergara (Comodoro) · 6 PJ · 10 pts
* Luciano Ordiz (Deportivo Portugués) · 6 PJ · 10 pts
* Walter Tahata (Calafate) · 8 PJ · 10 pts
* Emiliano Pilquimán (Trelew) · 8 PJ · 0 pts
2 · Hooker
* Maximiliano Bravo (Calafate) · 10 PJ · 20 pts
* Matías Barrera (Patoruzú) · 10 PJ · 15 pts
* Diego Pedraza (Comodoro) · 9 PJ · 25 pts
* Juan Manuel Bahamonde (Chenque) · 8 PJ · 15 pts
* Lautaro Balboa (Marabunta) · 4 PJ · 20 pts
3 · Pilar derecho
* Alexis Uvieda (Calafate) · 9 PJ · 20 pts
* Lucas Pereyra Zanelli (Neuquén) · 7 PJ · 15 pts
* Gonzalo Ramos (Patoruzú) · 10 PJ · 0 pts
* Matías Cárdenas (Deportivo Portugués) · 7 PJ · 15 pts
* Miguel Fernández (Marabunta) · 6 PJ · 5 pts
4 · Segunda línea
* Eduardo Páez Godoy (Calafate) · 17 PJ · 25 pts
* Víctor Apraiz (Patoruzú) · 10 PJ · 10 pts
* Kevin Colman (Calafate) · 4 PJ · 10 pts
5 · Segunda línea
* Juan Pablo Montoya (Calafate) · 10 PJ · 5 pts
* Juan Espíndola (Comodoro) · 9 PJ · 5 pts
6 · Ala
* Juan Francisco Moretti Villafañe (Calafate) · 10 PJ · 30 pts
* Agustín Dumrauf (Comodoro) · 8 PJ · 15 pts
* Tomás Murillo Del Prado (Patoruzú) · 10 PJ · 10 pts
7 · Ala
* Lautaro Cerda (Neuquén) · 7 PJ · 30 pts
* David Delia (Chenque) · 10 PJ · 20 pts
8 · Octavo
* Julián Traba Olsonoski (Comodoro) · 8 PJ · 30 pts
* Camilo Barroso (Neuquén) · 8 PJ · 20 pts
* Feliciano Ávila Escudero (Patoruzú) · 9 PJ · 10 pts
* Lisandro Reiss (Chenque) · 7 PJ · 17 pts
* Joaquín Piedrabuena (Calafate) · 10 PJ · 10 pts
9 · Medio scrum
* Lucas De La Paz (Calafate) · 11 PJ · 184 pts
* Rodrigo Natalini (Roca) · 8 PJ · 55 pts
* Facundo Nogueira (Marabunta) · 6 PJ · 34 pts
* Julián Ortiz Imaz (Patoruzú) · 9 PJ · 15 pts
* Juan Dobrzyniecki (Neuquén) · 7 PJ · 15 pts
10 · Apertura
* Javier Cardoso (Patoruzú) · 10 PJ · 128 pts
* Felipe Jiménez Antelo (Comodoro) · 6 PJ · 34 pts
* Juan Martín Páez (Calafate) · 9 PJ · 15 pts
* Agustín Lanfranco (Coihues) · 5 PJ · 20 pts
* Gustavo Giménez (Comodoro) · 10 PJ · 3 pts
11 · Wing izquierdo
* Maximiliano Ortega (Chenque) · 10 PJ · 85 pts
* Félix Copello (Marabunta) · 7 PJ · 41 pts
* Mateo Quintero (Calafate) · 8 PJ · 20 pts
12 · Primer centro
* Facundo Camusso (Comodoro) · 9 PJ · 96 pts
* Eduardo Páez Godoy (Calafate) · 17 PJ · 25 pts
* Tomás León (Chenque) · 9 PJ · 30 pts
13 · Segundo centro
* Francisco Sánchez (Trelew) · 8 PJ · 101 pts
* Manuel Lanús Coto (Patoruzú) · 10 PJ · 40 pts
14 · Wing derecho
* Ricardo Mayorga (Calafate) · 11 PJ · 25 pts
* Laureano Villar (Trelew) · 9 PJ · 35 pts
15 · Fullback
* Maximiliano Ortega (Chenque) · 10 PJ · 85 pts
* Manuel Lanús Coto (Patoruzú) · 10 PJ · 40 pts
* Juan Manuel Bladilo (Calafate) · 11 PJ · 20 pts
* Leo Cabella (Marabunta) · 5 PJ · 34 pts
* Ángelo Barchetta Thomas (Trelew) · 9 PJ · 31 pts
`;

const slugify = (v) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** El texto pegado → { [header de zona]: slots[] }. Corta si una línea no se entiende. */
export function parsear(texto) {
  const porZona = {};
  let slots = null;
  let slot = null;
  for (const [i, bruta] of texto.split(/\r?\n/).entries()) {
    const linea = bruta.trim();
    if (!linea) continue;
    if (ZONAS.some((z) => z.header === linea)) { slots = porZona[linea] = []; slot = null; continue; }
    const camiseta = linea.match(/^(\d+) · (.+)$/);
    if (camiseta && slots) { slot = { jersey: Number(camiseta[1]), label: camiseta[2], candidates: [] }; slots.push(slot); continue; }
    const jugador = linea.match(/^\* (.+) \((.+)\) · (\d+) PJ · (\d+) pts$/);
    if (jugador && slot) {
      if (!ESCUDOS[jugador[2]]) throw new Error(`Línea ${i + 1}: no hay escudo para "${jugador[2]}"`);
      slot.candidates.push({ id: `${slot.jersey}-${slugify(jugador[1])}`, name: jugador[1], team: jugador[2], logo: `/clubs/${ESCUDOS[jugador[2]]}.png`, pj: Number(jugador[3]), points: Number(jugador[4]) });
      continue;
    }
    throw new Error(`Línea ${i + 1} no entendida: "${linea}"`);
  }
  return porZona;
}

const modo = process.argv.includes('--execute') ? 'execute' : process.argv.includes('--plan') ? 'plan' : null;
if (!modo) { console.error('usá --plan o --execute'); process.exit(2); }
const cerrar = process.argv.includes('--cerrar');

const porZona = parsear(LISTAS);
for (const zona of ZONAS) {
  const slots = porZona[zona.header] ?? [];
  const jugadores = slots.reduce((n, s) => n + s.candidates.length, 0);
  const sinCamiseta = Array.from({ length: 15 }, (_, k) => k + 1).filter((j) => !slots.some((s) => s.jersey === j));
  console.log(`${zona.name}: ${slots.length} camisetas, ${jugadores} candidatos${sinCamiseta.length ? ` — faltan ${sinCamiseta.join(', ')}` : ''}`);
  const ids = slots.flatMap((s) => s.candidates.map((c) => c.id));
  if (new Set(ids).size !== ids.length) throw new Error(`${zona.name}: ids de candidato repetidos`);
  if (slots.length !== 15) throw new Error(`${zona.name}: tienen que ser 15 camisetas`);
}
if (modo === 'plan') process.exit(0);

const REPO = process.cwd();
const env = { ...process.env };
for (const l of fs.readFileSync(path.join(REPO, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !env[m[1]]) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}
const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_BASE || !KEY) { console.error('Faltan credenciales en .env.local'); process.exit(1); }
const H = { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' };

async function api(metodo, recurso, cuerpo, extra = {}) {
  const res = await fetch(encodeURI(`${URL_BASE}/rest/v1/${recurso}`), {
    method: metodo, headers: { ...H, ...extra }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const texto = await res.text();
  if (!res.ok) throw new Error(`${metodo} ${recurso}: ${res.status} ${texto.slice(0, 300)}`);
  return texto ? JSON.parse(texto) : null;
}

for (const zona of ZONAS) {
  const slots = porZona[zona.header];
  let tournamentId = null;
  if (zona.slug) try {
    const torneo = await api('GET', `tournaments?slug=eq.${zona.slug}&select=id`);
    tournamentId = torneo?.[0]?.id ?? null;
  } catch (e) { console.warn(`  (sin vínculo al torneo: ${e.message})`); }
  if (zona.slug && !tournamentId) console.warn(`  ${zona.name}: no encontré el torneo ${zona.slug}; queda sin vínculo.`);

  const existentes = await api('GET', `xv_ideal_polls?group_key=eq.${GROUP_KEY}&name=eq.${zona.name}&select=id`);   // api() ya codifica la URL entera: no codificar dos veces
  const campos = { tournament_id: tournamentId, title: TITLE, position: zona.position, slots, closes_at: new Date(CIERRE).toISOString(), ...(cerrar ? { status: 'closed' } : {}) };
  if (existentes?.length) {
    await api('PATCH', `xv_ideal_polls?id=eq.${existentes[0].id}`, campos);
    console.log(`  ${zona.name}: actualizada (${existentes[0].id})${cerrar ? ' y cerrada' : ''}`);
  } else {
    const [fila] = await api('POST', 'xv_ideal_polls', { group_key: GROUP_KEY, name: zona.name, status: 'open', ...campos }, { prefer: 'return=representation' });
    console.log(`  ${zona.name}: creada (${fila.id})`);
  }
}
console.log(`Listo: /xv-ideal/${GROUP_KEY}`);
