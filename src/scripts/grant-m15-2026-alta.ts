/**
 * Torneo Alexander Grant M15 2026 (Old Resian, 21 y 22/11): carga el torneo YA EXISTENTE
 * (slug torneo-alexander-grant-m15) con zonas, copas, Desafio y los 67 resultados finales.
 *
 *   npx tsx src/scripts/grant-m15-2026-alta.ts             # dry-run
 *   npx tsx src/scripts/grant-m15-2026-alta.ts --apply
 *
 * Fuente: pantallas publicas del torneo (leidas el 23/11/2026) -> resultados/grant-m15-2026.json.
 * Estructura: Campeonato = 6 zonas de 3 (Zona 1..6) -> Copa Oro / Plata / Bronce (2 grupos de 3
 * + final, 3/4 y 5/6) ; Desafio = todos contra todos de 7 equipos. Puntos 2/1/0 (reglamento del torneo).
 * Cada equipo es un club derivado M15; si el club tiene mas de un equipo van "A","B","C".
 * Retomable: relee que hay y descuenta.
 */
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(process.cwd(), '.env.local') });
const APPLY = process.argv.includes('--apply');
const TORNEO_ID = '32efdae8-3d84-4882-9a6c-fd5a8343d4c5';
const ORIGEN = 'grant-m15-2026-alta';
const LOGO = '/competiciones/torneo-alexander-grant-m15.png';
const PTS = { win: 2, draw: 1, loss: 0 };

/** nombre en la fuente (sin el numero de equipo) -> club base y, si ya existe, el id M15 */
const BASES: Record<string, { base: string; nombre: string; existentes?: Record<string, string> }> = {
    'Marabunta Rugby Club': { base: 'marabunta-r-c', nombre: 'Marabunta R.C.' },
    'Champagnat': { base: 'club-champagnat', nombre: 'Club Champagnat' },
    'Club Atlético del Rosario': { base: 'atletico-del-rosario', nombre: 'Atlético del Rosario', existentes: { '1': 'atletico-del-rosario-m15' } },
    'Córdoba Athletic': { base: 'cordoba-athletic-club', nombre: 'Córdoba Athletic Club', existentes: { '1': 'cordoba-athletic-club-m15-a', '2': 'cordoba-athletic-club-m15-b' } },
    'Gimnasia y Esgrima Ituzaingó': { base: 'gimnasia-y-esgrima-de-ituzaingo', nombre: 'Gimnasia y Esgrima de Ituzaingó', existentes: { '': 'g-y-e-de-ituzaingo-m15' } },
    'Gimnasia y Esgrima Ros.': { base: 'gimnasia-y-esgrima-de-rosario', nombre: 'Gimnasia y Esgrima de Rosario' },
    'Logaritmo Rosario': { base: 'logaritmo-rugby-club', nombre: 'Logaritmo Rugby Club' },
    'Lomas Athletic': { base: 'lomas-athletic', nombre: 'Lomas Athletic', existentes: { '1': 'lomas-athletic-m15-a' } },
    'Los Cardos Tandil': { base: 'los-cardos-r-c', nombre: 'Los Cardos R.C.' },
    'Los Charabones (San Fco)': { base: 'san-francisco-r-c', nombre: 'San Francisco R.C.', existentes: { '': 'san-francisco-r-c-m15' } },
    'Los Molinos RC (Pilar)': { base: 'los-molinos', nombre: 'Los Molinos', existentes: { '1': 'los-molinos-m15' } },
    'Los Tordos Mendoza': { base: 'los-tordos-rugby-club', nombre: 'Los Tordos Rugby Club', existentes: { '1': 'los-tordos-rugby-club-m15' } },
    'Montevideo Cricket Club': { base: 'montevideo-c-c', nombre: 'Montevideo C.C.' },
    'Old Resian Club': { base: 'old-resian-club', nombre: 'Old Resian Club', existentes: { '1': 'old-resian-club-m15' } },
    'Regatas Bella Vista': { base: 'regatas-de-bella-vista', nombre: 'Regatas de Bella Vista', existentes: { '1': 'regatas-de-bella-vista-m15-a' } },
    'Universitario de Rosario': { base: 'universitario-de-rosario', nombre: 'Universitario de Rosario', existentes: { '': 'universitario-de-rosario-m15' } },
    'Caranchos RC': { base: 'los-caranchos', nombre: 'Los Caranchos', existentes: { '': 'los-caranchos-m15' } },
};
/** clubes con mas de un equipo en el torneo: sus equipos llevan letra */
const MULTI = new Set(['Club Atlético del Rosario', 'Córdoba Athletic', 'Lomas Athletic', 'Los Molinos RC (Pilar)', 'Los Tordos Mendoza', 'Old Resian Club', 'Regatas Bella Vista']);
const LETRA: Record<string, string> = { '1': 'A', '2': 'B', '3': 'C' };

function parseEquipo(raw: string): { club: string; nro: string } {
    const m = raw.match(/^(.*?)(?: ([123]))?$/);
    return { club: m![1], nro: m![2] ?? '' };
}

const ZONAS: Record<string, string[]> = {
    Z1: ['Regatas Bella Vista 1', 'Logaritmo Rosario', 'Los Molinos RC (Pilar) 1'],
    Z2: ['Montevideo Cricket Club', 'Los Tordos Mendoza 1', 'Gimnasia y Esgrima Ros.'],
    Z3: ['Córdoba Athletic 1', 'Caranchos RC', 'Regatas Bella Vista 2'],
    Z4: ['Lomas Athletic 1', 'Córdoba Athletic 2', 'Universitario de Rosario'],
    Z5: ['Old Resian Club 1', 'Champagnat', 'Marabunta Rugby Club'],
    Z6: ['Club Atlético del Rosario 1', 'Los Cardos Tandil', 'Lomas Athletic 2'],
};
const COPAS: Record<string, { nombre: string; grupos: Record<string, string[]> }> = {
    ORO: { nombre: 'Copa Oro', grupos: { A: ['Regatas Bella Vista 1', 'Old Resian Club 1', 'Lomas Athletic 1'], B: ['Club Atlético del Rosario 1', 'Córdoba Athletic 1', 'Montevideo Cricket Club'] } },
    PLATA: { nombre: 'Copa Plata', grupos: { A: ['Champagnat', 'Córdoba Athletic 2', 'Logaritmo Rosario'], B: ['Caranchos RC', 'Los Tordos Mendoza 1', 'Los Cardos Tandil'] } },
    BRONCE: { nombre: 'Copa Bronce', grupos: { A: ['Universitario de Rosario', 'Marabunta Rugby Club', 'Los Molinos RC (Pilar) 1'], B: ['Gimnasia y Esgrima Ros.', 'Regatas Bella Vista 2', 'Lomas Athletic 2'] } },
};
const DESAFIO = ['Club Atlético del Rosario 2', 'Los Tordos Mendoza 2', 'Los Charabones (San Fco)', 'Gimnasia y Esgrima Ituzaingó', 'Old Resian Club 2', 'Los Molinos RC (Pilar) 2', 'Regatas Bella Vista 3'];
const PUESTO: Record<string, string> = { F: 'Final', '34': '3° y 4° puesto', '56': '5° y 6° puesto' };

type Partido = [string, string, number, string, string, number, number, string];
const datos = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/scripts/resultados/grant-m15-2026.json'), 'utf8')) as { partidos: Partido[] };
const PARTIDOS = datos.partidos;
const iso = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`).toISOString();
function puntos(h: number, a: number) {
    const g = h > a ? 'home' : h < a ? 'away' : null;
    return {
        home_base_points: g === null ? PTS.draw : g === 'home' ? PTS.win : PTS.loss,
        away_base_points: g === null ? PTS.draw : g === 'away' ? PTS.win : PTS.loss,
        home_bonus_points: 0, away_bonus_points: 0, points_autocalculated: true,
    };
}

function validar() {
    const equipos = new Set<string>();
    Object.values(ZONAS).flat().forEach((e) => equipos.add(e));
    DESAFIO.forEach((e) => equipos.add(e));
    for (const e of equipos) if (!BASES[parseEquipo(e).club]) throw new Error(`Club sin base: ${e}`);
    for (const p of PARTIDOS) for (const e of [p[4], p[7]]) if (!equipos.has(e)) throw new Error(`Equipo desconocido en partido: ${e}`);
    const zona = (e: string) => Object.entries(ZONAS).find(([, l]) => l.includes(e))?.[0];
    for (const p of PARTIDOS.filter((x) => /^Z\d$/.test(x[3]))) {
        if (zona(p[4]) !== p[3] || zona(p[7]) !== p[3]) throw new Error(`Cruce fuera de zona: ${p[4]} vs ${p[7]}`);
    }
    for (const [z, l] of Object.entries(ZONAS)) if (PARTIDOS.filter((x) => x[3] === z).length !== 3 || l.length !== 3) throw new Error(`${z} incompleta`);
    for (const p of PARTIDOS.filter((x) => x[3] === 'DES')) if (!DESAFIO.includes(p[4]) || !DESAFIO.includes(p[7])) throw new Error('Desafio fuera de lista');
    if (PARTIDOS.filter((x) => x[3] === 'DES').length !== 21) throw new Error('El Desafio deberia tener 21 partidos');
    console.log(`Validado: ${equipos.size} equipos · ${PARTIDOS.length} partidos`);
}

async function main() {
    validar();
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const supabase = createAdminClient();

    const { data: tor } = await supabase.from('tournaments').select('id, slug, current_season_id').eq('id', TORNEO_ID).single();
    if (!tor) throw new Error('No existe el torneo Grant.');
    const seasonId = tor.current_season_id as string;

    // ── equipos -> club M15 (existente o a crear) ───────────────────────────
    const todos = [...new Set([...Object.values(ZONAS).flat(), ...DESAFIO])].sort();
    const ids = Object.values(BASES).flatMap((b) => [b.base, ...Object.values(b.existentes ?? {})]);
    const { data: filas } = await supabase.from('clubs').select('*').in('id', ids);
    const porId = new Map<string, Record<string, unknown>>((filas ?? []).map((c) => [c.id as string, c as Record<string, unknown>]));
    const faltanBase = Object.values(BASES).filter((b) => !porId.has(b.base));
    if (faltanBase.length) console.log('Sin club base (se crea):', faltanBase.map((b) => b.base).join(', '));

    const plan = new Map<string, { id: string; nombre: string }>();
    for (const e of todos) {
        const { club, nro } = parseEquipo(e);
        const b = BASES[club];
        const letra = MULTI.has(club) ? LETRA[nro] : '';
        const nombre = `${b.nombre} M15${letra ? ` "${letra}"` : ''}`;
        const ex = b.existentes?.[MULTI.has(club) ? nro : ''];
        const slug = `${b.base}-m15${letra ? `-${letra.toLowerCase()}` : ''}`;
        plan.set(e, { id: ex && porId.has(ex) ? ex : slug, nombre });
    }
    const { data: yaClubes } = await supabase.from('clubs').select('id').in('id', [...plan.values()].map((p) => p.id));
    const existen = new Set((yaClubes ?? []).map((c) => c.id as string));
    console.log('\nEquipo → club M15:');
    for (const e of todos) { const p = plan.get(e)!; console.log(`  ${e.padEnd(34)} ${p.id.padEnd(42)} ${existen.has(p.id) ? 'existe' : 'SE CREA'}`); }

    const { count: previos } = await supabase.from('matches').select('id', { count: 'exact', head: true }).eq('tournament_id', TORNEO_ID);
    console.log(`\nPartidos actuales del torneo: ${previos} (los de prueba se reemplazan por ${PARTIDOS.length})`);
    if (!APPLY) { console.log('\nDry-run: no se escribió nada. Repetí con --apply.'); return; }

    // ── crear los clubes derivados que falten ───────────────────────────────
    const { data: molde } = await supabase.from('clubs').select('*').eq('id', 'los-caranchos-m15').single();
    if (!molde) throw new Error('No encuentro el club molde.');
    for (const e of todos) {
        const p = plan.get(e)!;
        if (existen.has(p.id)) continue;
        const b = BASES[parseEquipo(e).club];
        let base = porId.get(b.base);
        if (!base) {
            const row = { ...molde, id: b.base, slug: b.base, name: b.nombre, short_name: b.nombre, category: null, logo_url: null, created_at: undefined, updated_at: undefined };
            const { error } = await supabase.from('clubs').insert([row]);
            if (error) throw new Error(`Club base ${b.base}: ${error.message}`);
            base = row as Record<string, unknown>;
            porId.set(b.base, base);
            console.log(`+ club base ${b.base}`);
        }
        const row = {
            ...molde, id: p.id, slug: p.id, name: p.nombre, short_name: (base.short_name as string) || b.nombre,
            city: base.city ?? null, region: base.region ?? null, country: base.country ?? 'ARG',
            union_id: base.union_id ?? molde.union_id, logo_url: base.logo_url ?? null,
            primary_color: base.primary_color ?? null, category: 'M15', created_at: undefined, updated_at: undefined,
        };
        const { error } = await supabase.from('clubs').insert([row]);
        if (error) throw new Error(`Club ${p.id}: ${error.message}`);
        const { error: eLink } = await supabase.from('club_derivatives').insert([{ base_club_id: b.base, derived_club_id: p.id, derivative_type: 'divisions' }]);
        if (eLink) throw new Error(`Vínculo ${p.id}: ${eLink.message}`);
        existen.add(p.id);
        console.log(`+ club ${p.id} (${p.nombre})`);
    }
    const clubDe = (e: string) => plan.get(e)!.id;

    // ── logo y datos del torneo ─────────────────────────────────────────────
    const { error: eLogo } = await supabase.from('tournaments').update({ logo_url: LOGO, age_grade: 'M15' }).eq('id', TORNEO_ID);
    if (eLogo) throw new Error(`Logo: ${eLogo.message}`);
    await supabase.from('tournament_seasons').update({ start_date: '2026-11-21', end_date: '2026-11-22', settings: { source: ORIGEN, sede: 'Old Resian Club, Rosario', edicion: 13 } }).eq('id', seasonId);

    // ── fases ───────────────────────────────────────────────────────────────
    const tiebreakers = [
        { order: 1, metric: 'points_table', enabled: true, priority: 1 },
        { order: 2, metric: 'head_to_head', enabled: true, priority: 2 },
        { order: 3, metric: 'points_diff', enabled: true, priority: 3 },
        { order: 4, metric: 'tries', enabled: true, priority: 4 },
    ];
    const settingsFase = (teamsCount: number) => ({ source: ORIGEN, legs: 1, teamsCount, advanceCount: 0, pointsSystem: { win: PTS.win, draw: PTS.draw, loss: PTS.loss, allowBonusPoints: false }, tiebreakers, standings: { mode: 'automatic', editable: true } });
    const { data: fasesYa } = await supabase.from('tournament_phases').select('id, name, order_index').eq('season_id', seasonId).order('order_index');
    const faseId = new Map<string, string>();
    const defFases = [
        { k: 'ZONAS', nombre: 'Campeonato · Zonas', tipo: 'group_stage', orden: 1, n: 18 },
        { k: 'ORO', nombre: 'Copa Oro', tipo: 'group_stage', orden: 2, n: 6 },
        { k: 'PLATA', nombre: 'Copa Plata', tipo: 'group_stage', orden: 3, n: 6 },
        { k: 'BRONCE', nombre: 'Copa Bronce', tipo: 'group_stage', orden: 4, n: 6 },
        { k: 'DESAFIO', nombre: 'Desafío', tipo: 'league', orden: 5, n: 7 },
    ];
    // solo puede haber UNA fase activa por temporada (tournament_phases_one_active_idx)
    await supabase.from('tournament_phases').update({ is_active: false }).eq('season_id', seasonId);
    for (const f of defFases) {
        const ex =(fasesYa ?? []).find((x) => x.name === f.nombre) ?? (f.k === 'ZONAS' ? (fasesYa ?? []).find((x) => x.order_index === 1) : undefined);
        if (ex) {
            await supabase.from('tournament_phases').update({ name: f.nombre, phase_type: f.tipo, order_index: f.orden, is_active: f.k === 'ORO', settings: settingsFase(f.n) }).eq('id', ex.id);
            faseId.set(f.k, ex.id as string); continue;
        }
        const id = randomUUID();
        const { error } = await supabase.from('tournament_phases').insert([{ id, tournament_id: TORNEO_ID, season_id: seasonId, name: f.nombre, phase_type: f.tipo, order_index: f.orden, is_active: f.k === 'ORO', settings: settingsFase(f.n) }]);
        if (error) throw new Error(`Fase ${f.nombre}: ${error.message}`);
        faseId.set(f.k, id);
    }
    console.log('fases:', [...faseId.keys()].join(', '));

    // ── grupos ──────────────────────────────────────────────────────────────
    const grupoId = new Map<string, string>();
    const asegurarGrupo = async (fase: string, nombre: string, orden: number) => {
        const { data: g } = await supabase.from('tournament_groups').select('id').eq('phase_id', fase).eq('name', nombre).limit(1);
        if (g?.length) return g[0].id as string;
        const id = randomUUID();
        const { error } = await supabase.from('tournament_groups').insert([{ id, phase_id: fase, name: nombre, order_index: orden, season_id: seasonId }]);
        if (error) throw new Error(`Grupo ${nombre}: ${error.message}`);
        return id;
    };
    for (const [i, z] of Object.keys(ZONAS).entries()) grupoId.set(z, await asegurarGrupo(faseId.get('ZONAS')!, `Zona ${i + 1}`, i + 1));
    for (const [k, c] of Object.entries(COPAS)) for (const [i, g] of Object.keys(c.grupos).entries()) grupoId.set(`${k}-${g}`, await asegurarGrupo(faseId.get(k)!, `Grupo ${g}`, i + 1));

    // ── participantes (tres tablas) + fases ─────────────────────────────────
    const { data: pYa } = await supabase.from('tournament_participants').select('id, club_id').eq('tournament_id', TORNEO_ID);
    const partId = new Map<string, string>((pYa ?? []).map((p) => [p.club_id as string, p.id as string]));
    const grupoZona = new Map<string, string>();
    for (const [z, l] of Object.entries(ZONAS)) l.forEach((e) => grupoZona.set(e, grupoId.get(z)!));
    for (const e of todos) {
        const clubId = clubDe(e);
        const gid = grupoZona.get(e) ?? null;
        if (partId.has(clubId)) { await supabase.from('tournament_participants').update({ group_id: gid }).eq('id', partId.get(clubId)!); continue; }
        const pid = randomUUID(), entryId = randomUUID();
        const { error: e1 } = await supabase.from('tournament_participants').insert([{ id: pid, tournament_id: TORNEO_ID, season_id: seasonId, club_id: clubId, group_id: gid, name: plan.get(e)!.nombre, short_code: e, type: 'club', status: 'active', season_entry_id: null }]);
        if (e1) throw new Error(`Participante ${clubId}: ${e1.message}`);
        const { error: e2 } = await supabase.from('team_season_entries').insert([{ id: entryId, season_id: seasonId, tournament_id: TORNEO_ID, club_id: clubId, team_id: null, group_id: gid, source_participant_id: pid, status: 'active', settings: { source: ORIGEN, participant_type: 'club' } }]);
        if (e2) throw new Error(`Entrada ${clubId}: ${e2.message}`);
        const { error: e3 } = await supabase.from('tournament_participants').update({ season_entry_id: entryId }).eq('id', pid);
        if (e3) throw new Error(`Enganche ${clubId}: ${e3.message}`);
        partId.set(clubId, pid);
    }
    const { data: aYa } = await supabase.from('tournament_phase_participants').select('id, phase_id, participant_id').eq('season_id', seasonId);
    const asig = new Map((aYa ?? []).map((a) => [`${a.phase_id}|${a.participant_id}`, a.id as string]));
    const asignar = async (fase: string, e: string, gid?: string) => {
        const key = `${fase}|${partId.get(clubDe(e))}`;
        if (asig.has(key)) { await supabase.from('tournament_phase_participants').update({ group_id: gid ?? null }).eq('id', asig.get(key)!); return; }
        const { error } = await supabase.from('tournament_phase_participants').insert([{ tournament_id: TORNEO_ID, season_id: seasonId, phase_id: fase, participant_id: partId.get(clubDe(e)), status: 'active', ...(gid ? { group_id: gid } : {}) }]);
        if (error) throw new Error(`Asignación ${e}: ${error.message}`);
    };
    for (const [z, l] of Object.entries(ZONAS)) for (const e of l) await asignar(faseId.get('ZONAS')!, e, grupoId.get(z));
    for (const [k, c] of Object.entries(COPAS)) for (const [g, l] of Object.entries(c.grupos)) for (const e of l) await asignar(faseId.get(k)!, e, grupoId.get(`${k}-${g}`));
    for (const e of DESAFIO) await asignar(faseId.get('DESAFIO')!, e);
    console.log(`participantes: ${partId.size}`);

    // ── partidos: se borran los de prueba del 19/11 (sin resultado) y se cargan los reales ──
    const { data: mYa } = await supabase.from('matches').select('id, external_id, status').eq('tournament_id', TORNEO_ID);
    const propios = new Set((mYa ?? []).filter((m) => String(m.external_id ?? '').startsWith(ORIGEN)).map((m) => m.external_id as string));
    const viejos = (mYa ?? []).filter((m) => !String(m.external_id ?? '').startsWith(ORIGEN));
    if (viejos.some((m) => m.status === 'final')) throw new Error('Hay partidos finales ajenos al script: no se borran.');
    if (viejos.length) {
        const { error } = await supabase.from('matches').delete().in('id', viejos.map((m) => m.id as string));
        if (error) throw new Error(`Borrar partidos de prueba: ${error.message}`);
        console.log(`- ${viejos.length} partidos de prueba sin resultado reemplazados`);
    }
    let nuevos = 0;
    for (const [i, [dia, hora, cancha, etapa, h, hs, as, a]] of PARTIDOS.entries()) {
        const ext = `${ORIGEN}:${String(i + 1).padStart(2, '0')}`;
        if (propios.has(ext)) continue;
        let fase: string, ronda: string, gid: string | undefined, liga = true;
        const z = /^Z(\d)$/.exec(etapa);
        const copa = /^(ORO|PLATA|BRONCE)-(A|B|F|34|56)$/.exec(etapa);
        if (z) { fase = faseId.get('ZONAS')!; ronda = `Zona ${z[1]}`; gid = grupoId.get(etapa); }
        else if (copa && (copa[2] === 'A' || copa[2] === 'B')) { fase = faseId.get(copa[1])!; ronda = `${COPAS[copa[1]].nombre} · Grupo ${copa[2]}`; gid = grupoId.get(`${copa[1]}-${copa[2]}`); }
        else if (copa) { fase = faseId.get(copa[1])!; ronda = `${COPAS[copa[1]].nombre} · ${PUESTO[copa[2]]}`; liga = false; }
        else { fase = faseId.get('DESAFIO')!; ronda = 'Desafío'; }
        const { error } = await supabase.from('matches').insert([{
            id: randomUUID(), tournament_id: TORNEO_ID, season_id: seasonId, phase_id: fase, ...(gid ? { group_id: gid } : {}),
            home_club_id: clubDe(h), away_club_id: clubDe(a), date_time: iso(dia, hora), round_label: ronda,
            venue: `Old Resian Club · Cancha ${cancha}`, status: 'final', score: { home: hs, away: as },
            sport: 'rugby', sport_id: 'rugby', is_visible: true, review_status: 'approved', external_id: ext, ...(liga ? puntos(hs, as) : {}),
        }]);
        if (error) throw new Error(`Partido ${ext} (${h} vs ${a}): ${error.message}`);
        nuevos += 1;
    }
    console.log(`partidos nuevos: ${nuevos}`);

    // ── campeones ───────────────────────────────────────────────────────────
    const { data: temp } = await supabase.from('tournament_seasons').select('settings').eq('id', seasonId).single();
    await supabase.from('tournament_seasons').update({
        champion_club_id: clubDe('Regatas Bella Vista 1'),
        settings: { ...((temp?.settings as Record<string, unknown>) ?? {}), champion_source: ORIGEN, copas: { oro: clubDe('Regatas Bella Vista 1'), plata: clubDe('Caranchos RC'), bronce: clubDe('Universitario de Rosario'), desafio: clubDe('Club Atlético del Rosario 2') } },
    }).eq('id', seasonId);

    // ── tablas ──────────────────────────────────────────────────────────────
    const { recalculatePhaseStandingsScopes } = await import('@/lib/server/recalculateStandings');
    for (const k of ['ZONAS', 'ORO', 'PLATA', 'BRONCE', 'DESAFIO']) {
        const r = await recalculatePhaseStandingsScopes(TORNEO_ID, faseId.get(k)!, 'general', seasonId);
        console.log(`tabla ${k}:`, JSON.stringify(r)?.slice(0, 120));
    }
    console.log('Listo. torneoId', TORNEO_ID, 'seasonId', seasonId);
}

main().catch((e) => { console.error(e); process.exit(1); });
