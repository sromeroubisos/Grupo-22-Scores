/**
 * RAN Sevens 2026 masculino (Rugby Americas North), Port of Spain, 27-29/11/2026.
 * Dos torneos: Tier 1 y Tier 2 (6 selecciones cada uno, todos contra todos + final,
 * 3.er y 5.º puesto). Todo jugado.
 *
 *   npx tsx src/scripts/ran7s-2026-alta.ts                     # dry-run
 *   npx tsx src/scripts/ran7s-2026-alta.ts --apply --publicar
 *   npx tsx src/scripts/ran7s-2026-alta.ts --escudos           # tras el deploy de las banderas
 *
 * Fuente: PlayON (https://playon-rugby.pages.dev), el sistema de planillas del torneo:
 * api_state con token de fan. Los marcadores salen de sumar los eventos (try 5,
 * conversión 2, try penal 7) y coinciden con la tabla oficial (3 victoria, 2 empate,
 * 1 derrota). Hora del torneo: Etc/GMT+4 (UTC-4, Trinidad).
 */
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(process.cwd(), '.env.local') });

const APPLY = process.argv.includes('--apply');
const PUBLICAR = process.argv.includes('--publicar');
const ESCUDOS = process.argv.includes('--escudos');

const MODELO = 'd1e5bc34-89e7-4211-866f-0cc8393bdef9'; // Seven de la República - Campeonato
const UNION_WR = 'a2b73419-9c85-4d39-82fe-9b04b87b2500'; // World Rugby
const ORIGEN = 'ran7s-2026-alta';
const VENUE = 'Hasely Crawford Stadium · Port of Spain';

type Sel = { id: string; nombre: string; corto: string; pais: string; logo: string | null };
const SEL: Record<string, Sel> = {
    BAR: { id: 'barbados-7s', nombre: 'Barbados 7s', corto: 'Barbados', pais: 'Barbados', logo: '/logos/selecciones/barbados.png' },
    TTO: { id: 'trinidad-y-tobago-7s', nombre: 'Trinidad y Tobago 7s', corto: 'Trinidad y Tobago', pais: 'Trinidad y Tobago', logo: '/logos/selecciones/trinidad-and-tobago.png' },
    BER: { id: 'bermuda-7s', nombre: 'Bermudas 7s', corto: 'Bermudas', pais: 'Bermudas', logo: '/logos/selecciones/bermuda.png' },
    MEX: { id: 'mexico-7s', nombre: 'México 7s', corto: 'México', pais: 'México', logo: '/logos/selecciones/mexico.png' },
    GUY: { id: 'guyana-7s', nombre: 'Guyana 7s', corto: 'Guyana', pais: 'Guyana', logo: '/logos/selecciones/guyana.png' },
    JAM: { id: 'jamaica-7s', nombre: 'Jamaica 7s', corto: 'Jamaica', pais: 'Jamaica', logo: '/logos/selecciones/jamaica.png' },
    BAH: { id: 'bahamas-7s', nombre: 'Bahamas 7s', corto: 'Bahamas', pais: 'Bahamas', logo: '/logos/selecciones/bahamas.png' },
    TCA: { id: 'turks-and-caicos-7s', nombre: 'Islas Turcas y Caicos 7s', corto: 'Turcas y Caicos', pais: 'Islas Turcas y Caicos', logo: '/logos/selecciones/turks-and-caicos.png' },
    VGB: { id: 'british-virgin-islands-7s', nombre: 'Islas Vírgenes Británicas 7s', corto: 'Islas Vírgenes Británicas', pais: 'Islas Vírgenes Británicas', logo: '/logos/selecciones/british-virgin-islands.png' },
    VIN: { id: 'saint-vincent-7s', nombre: 'San Vicente y las Granadinas 7s', corto: 'San Vicente y las Granadinas', pais: 'San Vicente y las Granadinas', logo: '/logos/selecciones/saint-vincent.png' },
    CUW: { id: 'curacao-7s', nombre: 'Curazao 7s', corto: 'Curazao', pais: 'Curazao', logo: '/logos/selecciones/curacao.png' },
    LCA: { id: 'saint-lucia-7s', nombre: 'Santa Lucía 7s', corto: 'Santa Lucía', pais: 'Santa Lucía', logo: '/logos/selecciones/saint-lucia.png' },
};

// [n.º, etapa, hora local (UTC-4), local, tantos, tantos, visitante]
type M = [number, 'POOL' | 'PO' | 'FINAL', string, string, number, number, string];
type Rama = { tier: 1 | 2; equipos: string[]; partidos: M[] };
const RAMAS: Rama[] = [
    {
        tier: 1, equipos: ['MEX', 'GUY', 'JAM', 'BAR', 'TTO', 'BER'], partidos: [
            [1, 'POOL', '2026-11-28T10:42', 'BAR', 14, 12, 'TTO'],
            [2, 'POOL', '2026-11-28T11:04', 'BER', 0, 24, 'MEX'],
            [3, 'POOL', '2026-11-28T11:26', 'GUY', 24, 17, 'JAM'],
            [4, 'POOL', '2026-11-28T14:20', 'BAR', 14, 17, 'MEX'],
            [5, 'POOL', '2026-11-28T14:42', 'TTO', 0, 19, 'JAM'],
            [6, 'POOL', '2026-11-28T15:04', 'BER', 19, 35, 'GUY'],
            [7, 'POOL', '2026-11-28T17:58', 'BAR', 12, 19, 'JAM'],
            [8, 'POOL', '2026-11-28T18:20', 'MEX', 28, 0, 'GUY'],
            [9, 'POOL', '2026-11-28T18:42', 'TTO', 24, 14, 'BER'],
            [10, 'POOL', '2026-11-29T10:42', 'BAR', 17, 19, 'GUY'],
            [11, 'POOL', '2026-11-29T11:04', 'JAM', 47, 5, 'BER'],
            [12, 'POOL', '2026-11-29T11:26', 'MEX', 19, 7, 'TTO'],
            [13, 'POOL', '2026-11-29T14:20', 'BAR', 14, 26, 'BER'],
            [14, 'POOL', '2026-11-29T14:42', 'GUY', 26, 7, 'TTO'],
            [15, 'POOL', '2026-11-29T15:04', 'JAM', 0, 7, 'MEX'],
            [16, 'PO', '2026-11-29T17:14', 'TTO', 22, 7, 'BER'],
            [17, 'PO', '2026-11-29T17:58', 'JAM', 19, 5, 'BAR'],
            [18, 'FINAL', '2026-11-29T18:42', 'MEX', 21, 7, 'GUY'],
        ],
    },
    {
        tier: 2, equipos: ['VGB', 'BAH','TCA', 'LCA', 'CUW', 'VIN'], partidos: [
            [1, 'POOL', '2026-11-28T08:30', 'BAH', 10, 7, 'TCA'],
            [2, 'POOL', '2026-11-28T08:52', 'VGB', 12, 7, 'VIN'],
            [3, 'POOL', '2026-11-28T09:14', 'CUW', 10, 15, 'LCA'],
            [4, 'POOL', '2026-11-28T12:08', 'BAH', 29, 5, 'VIN'],
            [5, 'POOL', '2026-11-28T12:30', 'TCA', 33, 0, 'LCA'],
            [6, 'POOL', '2026-11-28T12:52', 'VGB', 12, 5, 'CUW'],
            [7, 'POOL', '2026-11-28T15:46', 'BAH', 12, 7, 'LCA'],
            [8, 'POOL', '2026-11-28T16:08', 'VIN', 14, 31, 'CUW'],
            [9, 'POOL', '2026-11-28T16:30', 'TCA', 5, 17, 'VGB'],
            [10, 'POOL', '2026-11-29T08:30', 'BAH', 28, 5, 'CUW'],
            [11, 'POOL', '2026-11-29T08:52', 'LCA', 15, 0, 'VGB'],
            [12, 'POOL', '2026-11-29T09:14', 'VIN', 0, 36, 'TCA'],
            [13, 'POOL', '2026-11-29T12:08', 'BAH', 12, 14, 'VGB'],
            [14, 'POOL', '2026-11-29T12:30', 'CUW', 0, 21, 'TCA'],
            [15, 'POOL', '2026-11-29T12:52', 'LCA', 15, 5, 'VIN'],
            [16, 'PO', '2026-11-29T15:46', 'CUW', 31, 19, 'VIN'],
            [17, 'PO', '2026-11-29T16:08', 'TCA', 7, 5, 'LCA'],
            [18, 'FINAL', '2026-11-29T16:30', 'VGB', 5, 31, 'BAH'],
        ],
    },
];

// Definición: n.º 18 = final (1.º-2.º), 17 = 3.er puesto (3.º-4.º), 16 = 5.º puesto (5.º-6.º).
const DEF: Record<number, { ronda: string; code: string; hl: string; al: string; cruce: [number, number] }> = {
    16: { ronda: '5.º puesto', code: 'P5', hl: '5.º de la fase de grupos', al: '6.º de la fase de grupos', cruce: [4, 5] },
    17: { ronda: '3.er puesto', code: 'P3', hl: '3.º de la fase de grupos', al: '4.º de la fase de grupos', cruce: [2, 3] },
    18: { ronda: 'Final', code: 'FINAL', hl: '1.º de la fase de grupos', al: '2.º de la fase de grupos', cruce: [0, 1] },
};
const RONDAS = ['5.º puesto', '3.er puesto', 'Final'];

const iso = (local: string) => new Date(`${local}:00-04:00`).toISOString();
const PUNTOS = { win: 3, draw: 2, loss: 1, allowBonusPoints: false };
const TIEBREAKERS = [
    { order: 'desc', metric: 'points', enabled: true, priority: 1 },
    { order: 'desc', metric: 'headToHead', enabled: true, priority: 2 },
    { order: 'desc', metric: 'pointsDiff', enabled: true, priority: 3 },
    { order: 'desc', metric: 'pointsFor', enabled: true, priority: 4 },
];

/** Tabla 3/2/1 con desempate por cruce directo: tiene que dar el orden de la definición. */
function validar(r: Rama) {
    const pool = r.partidos.filter((p) => p[1] === 'POOL');
    const pares = new Set(pool.map((p) => [p[3], p[6]].sort().join('-')));
    if (pool.length !== 15 || pares.size !== 15) throw new Error(`Tier ${r.tier}: no es todos contra todos`);
    const pts = new Map<string, number>(r.equipos.map((e) => [e, 0]));
    for (const [, , , h, hs, as, a] of pool) {
        pts.set(h, pts.get(h)! + (hs > as ? 3 : hs === as ? 2 : 1));
        pts.set(a, pts.get(a)! + (as > hs ? 3 : hs === as ? 2 : 1));
    }
    const cruce = (x: string, y: string) => pool.find((p) => (p[3] === x && p[6] === y) || (p[3] === y && p[6] === x))!;
    const orden = [...r.equipos].sort((x, y) => {
        const d = pts.get(y)! - pts.get(x)!;
        if (d) return d;
        const m = cruce(x, y);
        return (m[4] > m[5] ? m[3] : m[6]) === x ? -1 : 1;
    });
    if (orden.join() !== r.equipos.join()) throw new Error(`Tier ${r.tier}: la tabla da ${orden.join()} y se declaró ${r.equipos.join()}`);
    for (const p of r.partidos.filter((x) => x[1] !== 'POOL')) {
        const [i, j] = DEF[p[0]].cruce;
        if (orden[i] !== p[3] || orden[j] !== p[6]) throw new Error(`Tier ${r.tier}: el n.º ${p[0]} no cruza ${i + 1}.º-${j + 1}.º`);
    }
    return orden.map((e) => `${e} ${pts.get(e)}`).join(' · ');
}

async function main() {
    for (const r of RAMAS) console.log(`Tier ${r.tier}: ${validar(r)}`);

    const { createAdminClient } = await import('@/lib/supabase/admin');
    const sb = createAdminClient();

    if (ESCUDOS) {
        for (const s of Object.values(SEL)) {
            if (!s.logo) continue;
            const { error } = await sb.from('clubs').update({ logo_url: s.logo }).eq('id', s.id).is('logo_url', null);
            if (error) throw new Error(`${s.id}: ${error.message}`);
            console.log(`  escudo ${s.id} -> ${s.logo}`);
        }
        return;
    }

    const { data: mod } = await sb.from('tournaments').select('*').eq('id', MODELO).single();
    if (mod?.ruleset?.rugbyModality !== 'sevens') throw new Error('El modelo no es un seven.');
    const ruleset = { ...mod.ruleset, standings: { bonus_rules: [], points_base: { win: 3, draw: 2, loss: 1 } }, tiebreakers: { order: ['points', 'head_to_head', 'diff', 'points_for'] } };

    // ── selecciones ────────────────────────────────────────────────────────
    const ids = Object.values(SEL).map((s) => s.id);
    const { data: ya } = await sb.from('clubs').select('id, name').in('id', ids);
    const existe = new Map<string, string>((ya ?? []).map((c: any) => [c.id, c.name]));
    for (const [k, s] of Object.entries(SEL)) {
        const n = existe.get(s.id);
        if (n && n !== s.nombre) throw new Error(`${k}: el id ${s.id} ya existe como "${n}"`);
        console.log(`  ${k} ${s.nombre.padEnd(34)} ${n ? '= existe' : '+ se crea'} ${s.id}`);
    }
    if (!APPLY) { console.log('\nDry-run: no se escribió nada. Repetí con --apply.'); return; }
    for (const s of Object.values(SEL)) {
        if (existe.has(s.id)) continue;
        // El escudo se asigna DESPUÉS del deploy de la bandera (--escudos): una ruta que
        // todavía no existe se cachea rota.
        const { error } = await sb.from('clubs').insert([{
            id: s.id, slug: s.id, name: s.nombre, short_name: s.corto, country: s.pais, city: null,
            logo_url: null, is_visible: true, entity_type: 'club', sport: 'rugby',
            status: 'active', visibility: 'visible', categories: [], claim_status: 'own',
        }]);
        if (error) throw new Error(`${s.nombre}: ${error.message}`);
        console.log(`  + ${s.id}`);
    }

    for (const r of RAMAS) {
        const nombre = `RAN Sevens Tier ${r.tier} - Masculino`;
        const slug = `ran-sevens-2026-tier-${r.tier}-masculino`;
        let tid: string, season: string;
        const { data: t0 } = await sb.from('tournaments').select('id, current_season_id').eq('slug', slug).limit(1);
        if (t0?.[0]) {
            const { data: s } = await sb.from('tournament_seasons').select('id, settings').eq('id', t0[0].current_season_id).single();
            if ((s?.settings as { source?: string } | null)?.source !== ORIGEN) throw new Error(`El slug ${slug} existe y no lo creó este script.`);
            tid = t0[0].id as string; season = s!.id as string;
            console.log(`= ${nombre} ${tid}`);
        } else {
            tid = randomUUID(); season = randomUUID();
            const { error: e1 } = await sb.from('tournaments').insert([{
                id: tid, union_id: UNION_WR, season_id: '2026', name: nombre, original_name: `2026 RAN 7s · Men's T${r.tier}`, display_name: nombre, slug,
                status: 'draft', is_active: false, is_visible: true, category: 'Seven', age_grade: 'Mayores', region: 'Internacional', gender: 'masculino',
                country: 'Internacional', country_id: 'international', country_name: 'Internacional',
                sport: mod.sport, sport_id: mod.sport_id, sport_name: mod.sport_name, logo_url: null,
                format: 'groups', ruleset, ruleset_version: mod.ruleset_version, review_status: 'approved', current_season_id: null,
            }]);
            if (e1) throw new Error(`Torneo: ${e1.message}`);
            const { error: e2 } = await sb.from('tournament_seasons').insert([{
                id: season, tournament_id: tid, legacy_tournament_id: tid, season_code: '2026', name: `${nombre} 2026`, display_name: `${nombre} 2026`,
                status: 'active', is_active: true, format: 'groups', ruleset, start_date: '2026-11-28', end_date: '2026-11-29',
                settings: { source: ORIGEN, fuente: 'PlayON (playon-rugby.pages.dev)', sede: VENUE },
            }]);
            if (e2) throw new Error(`Temporada: ${e2.message}`);
            const { error: e3 } = await sb.from('tournaments').update({ current_season_id: season }).eq('id', tid);
            if (e3) throw new Error(`current_season_id: ${e3.message}`);
            console.log(`+ ${nombre} ${tid}`);
        }

        async function fase(nm: string, orden: number, grupos: string[], extra: Record<string, unknown>, tipo: 'group_stage' | 'playoff', activa: boolean) {
            const { data: f0 } = await sb.from('tournament_phases').select('id').eq('season_id', season).eq('name', nm).limit(1);
            let id = f0?.[0]?.id as string | undefined;
            if (!id) {
                id = randomUUID();
                const groupIds = grupos.map(() => randomUUID());
                const { error } = await sb.from('tournament_phases').insert([{
                    id, tournament_id: tid, season_id: season, name: nm, phase_type: tipo, order_index: orden, is_active: activa,
                    settings: {
                        source: ORIGEN, legs: 1, advanceCount: 0, standings: { mode: 'automatic', editable: true },
                        matchFormat: { type: 'single_match', label: 'Partido Único' }, pointsSystem: PUNTOS, tiebreakers: TIEBREAKERS,
                        // Como PlayON: dos empatados se separan por el cruce; tres o más que siguen
                        // iguales en el mini-torneo, por la diferencia GENERAL, no la del mini-torneo.
                        tiebreakersScope: 'overall',
                        groupTags: grupos, group_names: grupos,
                        groupLabels: grupos.map((g, i) => ({ id: groupIds[i], name: g, color: '#1d4ed8', colorMode: 'manual', autoColorIndex: i })),
                        ...extra,
                    },
                }]);
                if (error) throw new Error(`Fase ${nm}: ${error.message}`);
                for (const [i, g] of grupos.entries()) {
                    const { error: eg } = await sb.from('tournament_groups').insert([{ id: groupIds[i], phase_id: id, name: g, order_index: i + 1, season_id: season }]);
                    if (eg) throw new Error(`Grupo ${g}: ${eg.message}`);
                }
                console.log(`  + fase ${nm}`);
            }
            const { data: gs } = await sb.from('tournament_groups').select('id, name').eq('phase_id', id);
            return { id: id as string, gid: new Map<string, string>((gs ?? []).map((g) => [g.name as string, g.id as string])) };
        }

        const grupo = `Tier ${r.tier}`;
        const fG = await fase('Fase de grupos', 1, [grupo], { teamsCount: 6 }, 'group_stage', false);
        const fP = await fase('Definición', 2, [], {
            teamsCount: 6, phaseMode: 'playoff', bracketMode: 'manual', playoffThirdPlace: false,
            playoffStages: RONDAS.map((n, i) => ({ id: `playoff_stage_${i + 1}`, name: n, matchCount: 1, orderIndex: i + 1 })),
        }, 'playoff', true);
        const gid = fG.gid.get(grupo)!;

        const { data: pya } = await sb.from('tournament_participants').select('id, club_id, season_entry_id').eq('season_id', season);
        const part = new Map<string, { pid: string; entry: string }>();
        for (const p of pya ?? []) part.set(p.club_id as string, { pid: p.id as string, entry: p.season_entry_id as string });
        for (const k of r.equipos) {
            const club = SEL[k].id;
            if (!part.has(club)) {
                const pid = randomUUID(), entry = randomUUID();
                const { error: e1 } = await sb.from('tournament_participants').insert([{ id: pid, tournament_id: tid, season_id: season, club_id: club, group_id: gid, name: SEL[k].corto, short_code: k, type: 'club', status: 'active', season_entry_id: null }]);
                if (e1) throw new Error(`Participante ${k}: ${e1.message}`);
                const { error: e2 } = await sb.from('team_season_entries').insert([{ id: entry, season_id: season, tournament_id: tid, club_id: club, team_id: null, group_id: gid, source_participant_id: pid, status: 'active', settings: { source: ORIGEN, participant_type: 'club' } }]);
                if (e2) throw new Error(`Entrada ${k}: ${e2.message}`);
                const { error: e3 } = await sb.from('tournament_participants').update({ season_entry_id: entry }).eq('id', pid);
                if (e3) throw new Error(`Enganche ${k}: ${e3.message}`);
                part.set(club, { pid, entry });
            }
            for (const [f, g] of [[fG.id, gid], [fP.id, null]] as const) {
                const { data: asig } = await sb.from('tournament_phase_participants').select('id').eq('phase_id', f).eq('participant_id', part.get(club)!.pid).limit(1);
                if (!asig?.length) {
                    const { error } = await sb.from('tournament_phase_participants').insert([{ tournament_id: tid, season_id: season, phase_id: f, participant_id: part.get(club)!.pid, status: 'active', group_id: g }]);
                    if (error) throw new Error(`Asignación ${k}: ${error.message}`);
                }
            }
        }

        const rondaId = new Map<string, string>();
        for (const [i, n] of RONDAS.entries()) {
            const { data: r0 } = await sb.from('tournament_rounds').select('id').eq('phase_id', fP.id).eq('name', n).limit(1);
            let id = r0?.[0]?.id as string | undefined;
            if (!id) {
                id = randomUUID();
                const { error } = await sb.from('tournament_rounds').insert([{ id, phase_id: fP.id, season_id: season, name: n, order_index: i + 1, is_completed: true, notes: 'ran7s-definicion' }]);
                if (error) throw new Error(`Ronda ${n}: ${error.message}`);
            }
            rondaId.set(n, id);
        }

        const cuenta: Record<string, number> = {};
        for (const [no, etapa, hora, h, hs, as, a] of r.partidos) {
            const home = SEL[h].id, away = SEL[a].id;
            const def = etapa === 'POOL' ? null : DEF[no];
            const row = {
                date_time: iso(hora), round_label: def ? def.ronda : `Fecha ${Math.ceil(no / 3)}`, phase_id: def ? fP.id : fG.id, group_id: def ? null : gid,
                ...(def ? { round_uuid: rondaId.get(def.ronda) } : {}),
                home_club_id: home, home_season_entry_id: part.get(home)!.entry,
                away_club_id: away, away_season_entry_id: part.get(away)!.entry,
                home_source_label: def?.hl ?? null, away_source_label: def?.al ?? null, venue: VENUE,
                status: 'final', score: { home: hs, away: as },
            };
            const code = def ? def.code : `M${no}`;
            const { data: m0 } = await sb.from('matches').select('id').eq('season_id', season).eq('bracket_match_code', code).limit(1);
            if (m0?.[0]) {
                const { error } = await sb.from('matches').update(row).eq('id', m0[0].id);
                if (error) throw new Error(`${code}: ${error.message}`);
                cuenta.actualizado = (cuenta.actualizado ?? 0) + 1;
            } else {
                const { error } = await sb.from('matches').insert([{
                    id: randomUUID(), tournament_id: tid, season_id: season, bracket_match_code: code, external_id: `playon-ran7s-2026-t${r.tier}:${no}`,
                    is_visible: true, review_status: 'approved', auto_scheduled: false, ...row,
                }]);
                if (error) throw new Error(`${code}: ${error.message}`);
                cuenta.nuevo = (cuenta.nuevo ?? 0) + 1;
            }
        }
        console.log('  partidos:', JSON.stringify(cuenta));

        const { recalculatePhaseStandingsScopes } = await import('@/lib/server/recalculateStandings');
        await recalculatePhaseStandingsScopes(tid, fG.id, 'general', season);

        if (PUBLICAR) {
            const { error } = await sb.from('tournaments').update({ status: 'published', is_active: true }).eq('id', tid);
            if (error) throw new Error(`Publicar: ${error.message}`);
            console.log('  publicado');
        }
        console.log(`  /tournaments/${tid}`);
    }
}

main().catch((e) => { console.error(e); process.exit(1); });
