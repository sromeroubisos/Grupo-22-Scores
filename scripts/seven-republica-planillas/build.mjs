// planillas.txt (planillas UAR del Seven de la República 2026, sacadas de bd.uar.com.ar) -> src/scripts/formaciones/2026-11-28-seven-republica-uar.json
// que carga src/scripts/ficha-partido-local.ts. Molde de scripts/clubes-campeones-m17/planillas/build.mjs con el largo
// del tiempo por partido (4.º campo de @@): el 2T viene en minutos relativos y se lleva a reloj corrido (`absoluto: true`).
// Solo se fija la ficha si es del MISMO club: con apellidos comunes, "única en toda la base" no alcanza.
//   node scripts/seven-republica-planillas/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const REPO = process.cwd();
const { createClient } = createRequire(path.join(REPO, 'package.json'))('@supabase/supabase-js');
for (const l of fs.readFileSync(path.join(REPO, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const aNombre = (s) => {
  const [ap, ...resto] = s.split(',');
  return resto.length ? `${resto.join(',').trim()} ${ap.trim()}` : ap.trim();
};
const clave = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
const TIPO = { try: 'try', con: 'conversion', pen: 'penalty_goal', ptry: 'penalty_try', yc: 'card_yellow', rc: 'card_red', inj: 'injury' };

/** Minuto de reloj corrido a partir de lo que dice la planilla (2T relativo, ET = entretiempo). */
function minutoAbsoluto(periodo, m, largo) {
  if (periodo === '1T') return m;
  if (periodo === 'ET') return largo;
  return m + largo;
}

// ------------------------------------------------------------------ parseo
const bloques = [];
let act = null;
for (const linea of fs.readFileSync(path.join(import.meta.dirname, 'planillas.txt'), 'utf8').split(/\r?\n/)) {
  if (linea.startsWith('@@')) {
    const [id, rotulo, arbitro, largo] = linea.slice(2).split('|');
    act = { id, rotulo, arbitro: arbitro || '', largo: Number(largo) || 40, L: { nombre: '', jug: [] }, V: { nombre: '', jug: [] }, ev: [] };
    bloques.push(act);
  } else if (/^[LV]\|/.test(linea)) {
    const [lado, nombre, lista] = linea.split('|');
    act[lado].nombre = nombre;
    act[lado].jug = lista.split(';').map((s) => s.trim()).filter(Boolean);
  } else if (linea.startsWith('E ') && act) {
    const m = linea.match(/^E ([LV]) (1T|2T|ET) (\d+) (\w+)(?: (.*))?$/);
    if (!m) throw new Error(`línea de evento inválida: ${linea}`);
    const [, lado, periodo, minuto, tipo, resto = ''] = m;
    const [jugador = '', detalle = ''] = resto.split(' | ');
    act.ev.push({ lado, periodo, minuto: Number(minuto), tipo, jugador: jugador.trim(), detalle: detalle.trim() });
  }
}

// ------------------------------------------------------------------ eventos
const armarEventos = (b) => {
  const salida = [];
  const usados = new Set();
  b.ev.forEach((e, i) => {
    if (usados.has(i)) return;
    const equipo = e.lado === 'L' ? 'local' : 'visitante';
    const minuto = minutoAbsoluto(e.periodo, e.minuto, b.largo);
    const periodo = e.periodo === '1T' ? '1T' : '2T';
    const base = { minuto, periodo, equipo, ...(periodo === '2T' ? { absoluto: true } : {}) };
    if (e.tipo === 'in' || e.tipo === 'out') {
      // Empareja con el siguiente cambio contrario del mismo lado/periodo/minuto.
      const contrario = e.tipo === 'in' ? 'out' : 'in';
      const j = b.ev.findIndex((x, k) => k > i && !usados.has(k) && x.tipo === contrario && x.lado === e.lado && x.periodo === e.periodo && x.minuto === e.minuto);
      if (j >= 0) usados.add(j);
      const entra = e.tipo === 'in' ? e.jugador : j >= 0 ? b.ev[j].jugador : '';
      const sale = e.tipo === 'out' ? e.jugador : j >= 0 ? b.ev[j].jugador : '';
      salida.push({ ...base, tipo: 'substitution', ...(sale ? { jugador: aNombre(sale) } : {}), ...(entra ? { detalle: `Entra: ${aNombre(entra)}` } : {}) });
      return;
    }
    salida.push({
      ...base, tipo: TIPO[e.tipo] ?? (() => { throw new Error(`tipo desconocido: ${e.tipo}`); })(),
      ...(e.jugador ? { jugador: aNombre(e.jugador) } : {}), ...(e.detalle ? { detalle: e.detalle } : {}),
    });
  });
  // Cronológico estable (1T, 2T): la planilla agrupa por lado, la ficha se lee de corrido.
  return salida.map((e, i) => ({ e, i })).sort((a, b) => (a.e.periodo === b.e.periodo ? a.e.minuto - b.e.minuto : a.e.periodo < b.e.periodo ? -1 : 1) || a.i - b.i).map(({ e }) => e);
};

// ------------------------------------------------------------------ fichas
const personas = [];
for (let d = 0; ; d += 1000) {
  const { data, error } = await db.from('people').select('id, club_id, full_name').order('id').range(d, d + 999);
  if (error) throw error;
  personas.push(...data.map((p) => ({ ...p, k: clave(p.full_name) })));
  if (data.length < 1000) break;
}
const { data: filas, error: eFilas } = await db.from('matches').select('id, home_club_id, away_club_id').in('id', bloques.map((b) => b.id));
if (eFilas) throw eFilas;
const clubs = Object.fromEntries(filas.map((f) => [f.id, f]));
for (const b of bloques) if (!clubs[b.id]) throw new Error(`partido inexistente: ${b.id} · ${b.rotulo}`);

let con = 0, sin = 0, amb = 0;
const armar = (b, c) => {
  const clubId = c === 'L' ? clubs[b.id].home_club_id : clubs[b.id].away_club_id;
  const jug = b[c].jug.map((n, i) => {
    const nombre = aNombre(n);
    const cand = personas.filter((p) => p.k === clave(nombre));
    const delClub = cand.filter((p) => p.club_id === clubId);
    const el = delClub.length === 1 ? delClub[0] : null;
    if (delClub.length > 1) { amb++; console.log('  ambigua:', nombre, delClub.length); }
    el ? con++ : sin++;
    return { numero: i + 1, nombre, puesto: '', ...(el ? { id: el.id } : {}) };
  });
  return { nombre: b[c].nombre, titulares: jug.slice(0, 7), suplentes: jug.slice(7) };
};

const partidos = bloques.map((b) => ({
  id: b.id, rotulo: b.rotulo, ...(b.arbitro ? { arbitro: b.arbitro } : {}),
  local: armar(b, 'L'), visitante: armar(b, 'V'), eventos: armarEventos(b),
}));
const salida = path.join(REPO, 'src/scripts/formaciones/2026-11-28-seven-republica-uar.json');
fs.writeFileSync(salida, JSON.stringify({ descripcion: 'Seven de la República 2026: planillas oficiales UAR (partidos de la Cordobesa, los únicos visibles con la cuenta de la Unión Cordobesa).', partidos }, null, 2));
console.log(`partidos ${partidos.length} · jugadores ${con + sin} · con ficha ${con} · sin ficha ${sin} · ambiguas ${amb}`);
