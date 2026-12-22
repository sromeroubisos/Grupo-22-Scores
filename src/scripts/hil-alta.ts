/**
 * Alta de la Hockey India League 2027 (masculina y femenina), que después
 * mantiene `/api/cron/hil-sync`.
 *
 *   npx tsx src/scripts/hil-alta.ts              muestra qué haría
 *   npx tsx src/scripts/hil-alta.ts --execute [--logo-liga=archivo]
 *
 * Crea los clubes con su escudo (el PNG que dejó `scripts/escudos/variantes.mjs
 * --carpeta HOCKEY/HIL` en `public/clubs`, subido a Storage para que se vea sin
 * esperar un deploy), el alias de cada equipo (`club_external_ids`, provider
 * `hil`), los dos torneos con temporada, fase regular, playoffs y participantes
 * en sus TRES tablas, y corre la primera sincronización. Es idempotente: lo que
 * ya está se saltea. Deja `scripts/hil/rollback.sql`.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import sharp from 'sharp';

import { buildTournamentExternalId, EQUIPO_A_DEFINIR, esLlave, fetchFixtures, HIL_PROVIDER, nombreDeLlave, rondaDeLlave, RONDAS_LLAVES } from '../lib/integrations/hil/hil.ts';
import { sincronizarHil } from '../lib/integrations/hil/sync.ts';

const REPO = process.cwd();
dotenv.config({ path: path.join(REPO, '.env.local'), quiet: true });
const EJECUTAR = process.argv.includes('--execute');
const LOGO_LIGA = process.argv.find((a) => a.startsWith('--logo-liga='))?.slice('--logo-liga='.length);
const SPORT = 'field-hockey';
const ORIGEN = 'hil-alta';
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

/** id del equipo en la liga → club. El 1092 lo administra la liga: "HIL GC" en 2025-26, "Ranchi (HIL)" en 2026-27. */
const CLUBES: Record<number, { id: string; name: string; short: string; city: string | null; color: string }> = {
  1048: { id: 'vedanta-kalinga-lancers', name: 'Vedanta Kalinga Lancers', short: 'Kalinga Lancers', city: null, color: '#ef7920' },
  1049: { id: 'hyderabad-toofans', name: 'Hyderabad Toofans', short: 'Toofans', city: 'Hyderabad', color: '#3d2164' },
  1050: { id: 'apl-pipers', name: 'APL Pipers', short: 'Pipers', city: null, color: '#ff9400' },
  1051: { id: 'jsw-soorma', name: 'JSW Soorma', short: 'Soorma', city: null, color: '#07223d' },
  1092: { id: 'ranchi-hil', name: 'Ranchi (HIL)', short: 'Ranchi', city: 'Ranchi', color: '#266eb6' },
  1144: { id: 'tamil-nadu-strikers', name: 'Tamil Nadu Strikers', short: 'TN Strikers', city: null, color: '#174777' },
};
const TORNEOS = [
  { hil: 1309, nombre: 'Hockey India League 2027 - Caballeros', slug: 'hockey-india-league-2027-caballeros', gender: 'masculino' },
  { hil: 1310, nombre: 'Hockey India League 2027 - Damas', slug: 'hockey-india-league-2027-damas', gender: 'femenino' },
];

/** La liga desempata por diferencia de gol antes que por el partido entre ellos (visto en la tabla 2025-26). */
const DESEMPATES = ['points', 'pointsDiff', 'pointsFor', 'headToHead'].map((metric, i) => ({ metric, order: 'desc', enabled: true, priority: i + 1 }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fila = Record<string, any>;
async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>, que: string): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(`${que}: ${error.message}`);
  return data as NonNullable<T>;
}
const insertar = (tabla: string, filas: Fila[]) => ok(db.from(tabla).insert(filas), `alta en ${tabla}`);

async function subir(bucket: string, carpeta: string, bytes: Buffer): Promise<string> {
  const ruta = `${carpeta}/${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.png`;
  await ok(db.storage.from(bucket).upload(ruta, bytes, { contentType: 'image/png', upsert: true, cacheControl: '31536000' }), `subir ${ruta}`);
  return db.storage.from(bucket).getPublicUrl(ruta).data.publicUrl;
}

function guardarRollback(sentencias: string[]) {
  const destino = path.join(REPO, 'scripts', 'hil', 'rollback.sql');
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, ['-- Deshace el alta de la Hockey India League 2027.', 'BEGIN;', ...sentencias, 'COMMIT;', ''].join('\n'));
}

async function main() {
  const fuente = await fetchFixtures();
  if (!fuente.ok) throw new Error(`la liga no contestó (${fuente.status})`);
  const ahora = new Date().toISOString();
  const ids = Object.values(CLUBES).map((c) => c.id);
  const enBase = new Set((await ok(db.from('clubs').select('id').in('id', ids), 'clubes')).map((c) => c.id));
  const alias = new Map((await ok(db.from('club_external_ids').select('external_id, club_id').eq('provider', HIL_PROVIDER), 'alias')).map((a) => [a.external_id, a.club_id]));
  const rollback: string[] = [];

  for (const [hil, c] of Object.entries(CLUBES)) {
    const escudo = path.join(REPO, 'public', 'clubs', `${c.id}.png`);
    if (!fs.existsSync(escudo)) throw new Error(`falta ${escudo}`);
    console.log(`${enBase.has(c.id) ? '·' : '+'} club ${c.id} · ${alias.has(hil) ? 'alias ok' : `+ alias ${hil}`}`);
    if (!EJECUTAR) continue;
    if (!enBase.has(c.id)) {
      const logo = await subir('club-assets', `logos/${c.id}`, fs.readFileSync(escudo));
      await insertar('clubs', [{
        id: c.id, slug: c.id, name: c.name, short_name: c.short, city: c.city, country: 'India', region: null, union_id: null,
        logo_url: logo, primary_color: c.color, sport: SPORT, sport_id: SPORT, entity_type: 'club', categories: [],
        status: 'active', visibility: 'visible', is_visible: true, created_at: ahora, updated_at: ahora,
      }]);
      rollback.push(`DELETE FROM public.clubs WHERE id = '${c.id}';`);
    }
    if (!alias.has(hil)) {
      await insertar('club_external_ids', [{ provider: HIL_PROVIDER, external_id: hil, club_id: c.id, confidence: 'exacto', created_at: ahora }]);
      rollback.unshift(`DELETE FROM public.club_external_ids WHERE provider = '${HIL_PROVIDER}' AND external_id = '${hil}';`);
    }
  }

  // Las reglas de partido (eventos, tarjetas) son las de cualquier torneo de hockey ya cargado.
  const molde = await ok(db.from('tournaments').select('id, ruleset, ruleset_version').eq('external_id', 'ahl:clausura-litoral-a').single(), 'torneo molde') as Fila;
  const faseMolde = await ok(db.from('tournament_phases').select('settings').eq('tournament_id', molde.id).eq('phase_type', 'league').limit(1).single(), 'fase molde') as Fila;
  const ruleset = { ...molde.ruleset, tiebreakers: DESEMPATES };
  let logoLiga: string | null = null;

  for (const t of TORNEOS) {
    const partidos = fuente.fixtures.filter((p) => p.tournament_id === t.hil);
    const regular = partidos.filter((p) => !esLlave(p));
    const equipos = [...new Set(regular.flatMap((p) => [p.team1_id, p.team2_id]))].filter((x) => x !== EQUIPO_A_DEFINIR).sort((a, b) => a - b);
    const sinClub = equipos.filter((e) => !CLUBES[e]);
    if (!regular.length || sinClub.length) throw new Error(`${t.nombre}: ${sinClub.length ? `equipos sin club ${sinClub.join(', ')}` : 'sin partidos'}`);
    const ya = await ok(db.from('tournaments').select('id').eq('external_id', buildTournamentExternalId(t.hil)), 'torneo');
    console.log(`${ya.length ? '·' : '+'} ${t.nombre}: ${regular.length} de fase regular, ${partidos.length - regular.length} de llaves · ${equipos.map((e) => CLUBES[e].name).join(', ')}`);
    if (!EJECUTAR || ya.length) continue;

    if (LOGO_LIGA && !logoLiga) {
      logoLiga = await subir('tournaments', 'logos/hockey-india-league', await sharp(LOGO_LIGA).png().toBuffer());
    }
    const [torneo, temporada, liga, llaves] = Array.from({ length: 4 }, () => crypto.randomUUID());
    const dias = partidos.map((p) => p.date).sort();
    rollback.unshift(
      ...['tournament_standings', 'matches', 'tournament_phase_participants'].map((x) => `DELETE FROM public.${x} WHERE tournament_id = '${torneo}';`),
      `DELETE FROM public.tournament_rounds WHERE phase_id = '${llaves}';`,
      `UPDATE public.tournament_participants SET season_entry_id = NULL WHERE tournament_id = '${torneo}';`,
      ...['team_season_entries', 'tournament_participants', 'tournament_phases'].map((x) => `DELETE FROM public.${x} WHERE tournament_id = '${torneo}';`),
      `UPDATE public.tournaments SET current_season_id = NULL WHERE id = '${torneo}';`,
      `DELETE FROM public.tournament_seasons WHERE tournament_id = '${torneo}';`,
      `DELETE FROM public.tournaments WHERE id = '${torneo}';`,
    );
    // Antes de escribir: si el alta se corta a la mitad, ya se sabe cómo deshacerla.
    guardarRollback(rollback);

    await insertar('tournaments', [{
      id: torneo, union_id: null, season_id: '2027', name: t.nombre, original_name: partidos[0].tournament_name, slug: t.slug,
      status: 'published', review_status: 'approved', age_grade: 'Mayores', gender: t.gender, region: 'India', country: 'India',
      country_id: 'india', country_name: 'India', format: 'league', is_visible: true, is_active: true, logo_url: logoLiga,
      ruleset, ruleset_version: molde.ruleset_version, sport_id: SPORT, sport: SPORT, sport_name: 'Field Hockey',
      external_id: buildTournamentExternalId(t.hil), priority: 0, sponsors: [], social_links: {}, display_order: 0,
      is_popular: false, is_api_managed: false, created_at: ahora, updated_at: ahora,
    }]);
    await insertar('tournament_seasons', [{
      id: temporada, tournament_id: torneo, legacy_tournament_id: torneo, season_code: '2027', name: t.nombre, display_name: t.nombre,
      slug: t.slug, status: 'active', is_active: true, start_date: dias[0], end_date: dias.at(-1), format: 'league', ruleset,
      settings: { source: ORIGEN }, created_at: ahora, updated_at: ahora,
    }]);
    await ok(db.from('tournaments').update({ current_season_id: temporada }).eq('id', torneo), 'temporada vigente');
    const settings = { ...faseMolde.settings, teamsCount: equipos.length, tiebreakers: DESEMPATES, tiebreakersScope: 'overall', source: ORIGEN };
    await insertar('tournament_phases', [
      { id: liga, name: 'Fase Regular', phase_type: 'league', order_index: 1, is_active: true },
      // Con una sola final van 2 equipos: con 4, el cuadro completa una semifinal que no se juega.
      { id: llaves, name: 'Playoffs', phase_type: 'playoff', order_index: 2, is_active: false, settings: { ...settings, teamsCount: partidos.length - regular.length === 1 ? 2 : equipos.length } },
    ].map((f) => ({ settings, ...f, tournament_id: torneo, season_id: temporada, created_at: ahora, updated_at: ahora })));
    for (const e of equipos) {
      const [participante, ficha] = [crypto.randomUUID(), crypto.randomUUID()];
      const c = CLUBES[e];
      await insertar('tournament_participants', [{ id: participante, tournament_id: torneo, season_id: temporada, club_id: c.id, name: c.name, type: 'club', status: 'active' }]);
      await insertar('team_season_entries', [{ id: ficha, season_id: temporada, tournament_id: torneo, club_id: c.id, team_id: null, source_participant_id: participante, status: 'active', settings: { source: ORIGEN } }]);
      await ok(db.from('tournament_participants').update({ season_entry_id: ficha }).eq('id', participante), 'ficha de temporada');
      await insertar('tournament_phase_participants', [{ id: crypto.randomUUID(), tournament_id: torneo, season_id: temporada, phase_id: liga, participant_id: participante, group_id: null, status: 'active' }]);
    }
    console.log(`    /tournaments/${torneo}`);
  }
  if (rollback.length) guardarRollback(rollback);

  // Las columnas del cuadro. Van aparte para completar también un torneo que ya estaba.
  for (const t of TORNEOS) {
    const cruces = fuente.fixtures.filter((p) => p.tournament_id === t.hil && esLlave(p));
    const nombres = RONDAS_LLAVES.filter((r) => cruces.some((p) => rondaDeLlave(nombreDeLlave(p)) === r));
    const [torneo] = await ok(db.from('tournaments').select('id, current_season_id').eq('external_id', buildTournamentExternalId(t.hil)), 'torneo') as Fila[];
    if (!torneo) { console.log(`+ cuadro ${t.gender}: ${nombres.join(' · ')}`); continue; }
    const fase = await ok(db.from('tournament_phases').select('id').eq('tournament_id', torneo.id).eq('phase_type', 'playoff').single(), 'playoffs') as Fila;
    const hay = new Set((await ok(db.from('tournament_rounds').select('name').eq('phase_id', fase.id), 'rondas')).map((r) => r.name));
    const nuevas = nombres.filter((n) => !hay.has(n));
    console.log(`${nuevas.length ? '+' : '·'} cuadro ${t.gender}: ${nombres.join(' · ')}`);
    if (!EJECUTAR || !nuevas.length) continue;
    await insertar('tournament_rounds', nuevas.map((name) => {
      const dias = cruces.filter((p) => rondaDeLlave(nombreDeLlave(p)) === name).map((p) => p.date).sort();
      return {
        id: crypto.randomUUID(), phase_id: fase.id, season_id: torneo.current_season_id, name, order_index: RONDAS_LLAVES.indexOf(name) + 1,
        start_date: dias[0], end_date: dias.at(-1), is_completed: false, created_at: ahora, updated_at: ahora,
      };
    }));
  }
  if (!EJECUTAR) { console.log('\nPLAN: no se escribió nada.'); return; }

  const { recalculatePhaseStandingsScopes } = await import('../lib/server/recalculateStandings.ts');
  const r = await sincronizarHil({
    supabase: db,
    enSeco: false,
    recalcular: async (torneo, fase) => (await recalculatePhaseStandingsScopes(torneo, fase, 'general')).ok,
    // `invalidateMatchesFeedCaches` es server-only: acá se vacía el snapshot del deporte.
    invalidar: async () => {
      for (const tabla of ['matches_feed_cache', 'tournaments_feed_cache']) await ok(db.from(tabla).delete().eq('sport', SPORT), tabla);
    },
  });
  for (const t of r.torneos) console.log(`${t.nombre}: creados ${t.creados}, actualizados ${t.actualizados}, sin cambios ${t.plan.sinCambios}`);
  if (r.errors.length) throw new Error(r.errors.join(' | '));
}

main().then(() => process.exit(0), (e) => { console.error('\nFALLÓ:', e.message ?? e); process.exit(1); });
