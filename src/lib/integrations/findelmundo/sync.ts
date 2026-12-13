/**
 * Seguimiento en vivo del 39º Seven del Fin del Mundo: lee la planilla pública y lleva
 * marcadores, posiciones y cruces a los tres torneos (masculino, M17, femenino).
 *
 * Por cada pasada, y repitiendo hasta que no cambie nada (así un mismo turno encadena
 * cuartos → semis → final):
 *   1. Marcador: el partido P<nº> toma el resultado de la fila <nº> de la planilla, siempre
 *      que los dos equipos de la planilla sean los de la base (en cualquier orden). Si no
 *      coinciden NO se escribe y se avisa: la planilla del domingo tiene fórmulas que
 *      proyectan equipos antes de jugar y no hay que creerles.
 *   2. Tabla de zonas / Copa Estímulo recalculada si hubo resultados.
 *   3. "1º Zona A" etc.: advanceSeasonFromGroupLabels (cuando la zona termina).
 *   4. "Ganador/Perdedor P48": el club entra cuando ese partido está final y no empatado.
 * Idempotente. Solo escribe si `escribir`.
 */
import { createAdminClient } from '@/lib/supabase/admin';
import { advanceSeasonFromGroupLabels } from '@/lib/server/advanceFromGroupLabels';
import { recalculatePhaseStandingsScopes } from '@/lib/server/recalculateStandings';
import { SHEET_GIDS, sheetCsvUrl, TORNEOS, equipoDe, filasDeHoja, fixture, puntosDe, validar, type Rama } from './spec';

type Fila = Record<string, any>;

export interface ResumenFDM {
    torneos: Array<{ rama: Rama; id: string | null; resultados: number; avanzados: number; avisos: string[] }>;
    conResultado: number;
}

/** Baja las dos pestañas (sábado y domingo) y las junta: las filas tienen el mismo formato. */
export async function bajarCsv(): Promise<string> {
    const partes = await Promise.all(SHEET_GIDS.map(async (gid) => {
        const r = await fetch(sheetCsvUrl(gid), { cache: 'no-store', redirect: 'follow' });
        if (!r.ok) throw new Error(`La planilla (pestaña ${gid}) contestó ${r.status}`);
        return r.text();
    }));
    const t = partes.join('\n');
    if (!t.includes('SEVEN DEL FIN DEL MUNDO')) throw new Error('La planilla no trae el encabezado esperado (¿cambió el archivo o pide login?)');
    if (!/^\s*(4[0-9]|5[0-9]|6[0-8]),/m.test(t)) throw new Error('La pestaña del domingo no trae partidos (¿cambió el gid?)');
    return t;
}

const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const EN_JUEGO = ['live', 'playing', 'in_progress', 'half_time', 'halftime', 'paused'];

function ganadorDe(m: Fila | undefined): { winner: string; loser: string } | null {
    if (!m || m.status !== 'final' || !m.home_club_id || !m.away_club_id) return null;
    const h = num(m.score?.home), a = num(m.score?.away);
    let lado: 'home' | 'away' | null = m.score?.winner === 'home' || m.score?.winner === 'away' ? m.score.winner : null;
    if (!lado && h !== null && a !== null && h !== a) lado = h > a ? 'home' : 'away';
    if (!lado) return null;
    return lado === 'home' ? { winner: m.home_club_id, loser: m.away_club_id } : { winner: m.away_club_id, loser: m.home_club_id };
}

export async function sincronizar(opts: { csv?: string; escribir: boolean; log?: (l: string) => void }): Promise<ResumenFDM> {
    const log = opts.log ?? (() => {});
    const csv = opts.csv ?? (await bajarCsv());
    const hoja = filasDeHoja(csv);
    const specs = fixture(csv);
    validar(specs);
    const conResultado = [...hoja.values()].filter((f) => f.r1 !== null).length;
    log(`planilla: ${hoja.size} filas con equipos, ${conResultado} con resultado`);
    const sb = createAdminClient();
    const resumen: ResumenFDM = { torneos: [], conResultado };

    for (const t of TORNEOS) {
        const r = { rama: t.rama, id: null as string | null, resultados: 0, avanzados: 0, avisos: [] as string[] };
        resumen.torneos.push(r);
        const aviso = (s: string) => { r.avisos.push(s); log(`  ! ${s}`); };
        const { data: torneo } = await sb.from('tournaments').select('id, current_season_id').eq('slug', t.slug).maybeSingle();
        if (!torneo) { log(`${t.nombre}: todavía no está creado`); continue; }
        r.id = torneo.id as string;
        const season = torneo.current_season_id as string;
        log(`${t.nombre}  /tournaments/${torneo.id}`);
        const { data: fases } = await sb.from('tournament_phases').select('id, name, phase_type, order_index').eq('season_id', season);
        const { data: parts } = await sb.from('tournament_participants').select('id, club_id, season_entry_id').eq('season_id', season);
        const partDe = new Map<string, Fila>((parts ?? []).map((p: Fila) => [p.club_id as string, p]));
        const delTorneo = specs.filter((s) => s.rama === t.rama);

        for (let vuelta = 0; vuelta < 6; vuelta++) {
            let cambios = 0;
            const { data: ms } = await sb.from('matches').select('*').eq('season_id', season);
            const porCodigo = new Map<string, Fila>((ms ?? []).map((m: Fila) => [m.bracket_match_code as string, m]));
            const fasesConResultado = new Set<string>();

            // 1. marcadores
            for (const s of delTorneo) {
                const fila = hoja.get(s.nro);
                const m = porCodigo.get(`P${s.nro}`);
                if (!fila || fila.r1 === null || fila.r2 === null || !m) continue;
                if (EN_JUEGO.includes(String(m.status))) continue;
                if (!m.home_club_id || !m.away_club_id) { if (vuelta === 0) aviso(`P${s.nro}: la planilla ya tiene resultado y la base todavía no tiene los dos equipos`); continue; }
                const e1 = equipoDe(t.rama, fila.equipo1)?.id, e2 = equipoDe(t.rama, fila.equipo2)?.id;
                let hs: number, as: number;
                if (e1 === m.home_club_id && e2 === m.away_club_id) [hs, as] = [fila.r1, fila.r2];
                else if (e1 === m.away_club_id && e2 === m.home_club_id) [hs, as] = [fila.r2, fila.r1];
                else { if (vuelta === 0) aviso(`P${s.nro}: la planilla dice ${fila.equipo1} v ${fila.equipo2} (${fila.r1}-${fila.r2}) y la base tiene otros equipos; no se escribe, revisar`); continue; }
                if (m.status === 'final' && num(m.score?.home) === hs && num(m.score?.away) === as) continue;
                const [pl, pv] = puntosDe(hs, as);
                log(`  ✓ P${s.nro} ${fila.equipo1} ${fila.r1}-${fila.r2} ${fila.equipo2}`);
                if (opts.escribir) {
                    const { error } = await sb.from('matches').update({
                        status: 'final', score: { home: hs, away: as }, home_base_points: pl, away_base_points: pv,
                        home_bonus_points: 0, away_bonus_points: 0, points_autocalculated: true, updated_at: new Date().toISOString(),
                    }).eq('id', m.id);
                    if (error) throw new Error(`P${s.nro}: ${error.message}`);
                }
                Object.assign(m, { status: 'final', score: { home: hs, away: as } });
                fasesConResultado.add(m.phase_id);
                r.resultados += 1; cambios += 1;
            }
            if (!opts.escribir) break;

            // 2. tablas
            for (const f of fases ?? []) {
                if (f.phase_type !== 'group_stage' || !fasesConResultado.has(f.id)) continue;
                const rc = await recalculatePhaseStandingsScopes(torneo.id as string, f.id as string, 'general', season);
                if (!rc.ok) aviso(`la tabla de "${f.name}" no se pudo recalcular`);
            }

            // 3. puestos de zona → cruces
            const av = await advanceSeasonFromGroupLabels(sb, torneo.id as string, season, { force: true });
            if (!av.ok) aviso(`avance por puestos: ${av.error}`);
            cambios += av.changed; r.avanzados += av.changed;

            // 4. ganador / perdedor
            const { data: ms2 } = await sb.from('matches').select('*').eq('season_id', season);
            const cod = new Map<string, Fila>((ms2 ?? []).map((m: Fila) => [m.bracket_match_code as string, m]));
            for (const m of ms2 ?? []) {
                if (m.status !== 'scheduled') continue;
                const cambio: Fila = {};
                for (const lado of ['home', 'away'] as const) {
                    if (m[`${lado}_club_id`]) continue;
                    const o = m.participant_source?.[lado];
                    if (!o || (o.type !== 'winner' && o.type !== 'loser')) continue;
                    const g = ganadorDe(cod.get(o.ref));
                    const club = g ? (o.type === 'winner' ? g.winner : g.loser) : null;
                    if (!club) continue;
                    const p = partDe.get(club);
                    if (!p) { aviso(`${m.bracket_match_code}: ${club} no es participante`); continue; }
                    cambio[`${lado}_club_id`] = club;
                    cambio[`${lado}_season_entry_id`] = p.season_entry_id ?? null;
                }
                if (!Object.keys(cambio).length) continue;
                const home = cambio.home_club_id ?? m.home_club_id, away = cambio.away_club_id ?? m.away_club_id;
                if (home && away) cambio.is_visible = true;
                log(`  » ${m.bracket_match_code}: ${home ?? '?'} v ${away ?? '?'} (avance)`);
                const { error } = await sb.from('matches').update({ ...cambio, updated_at: new Date().toISOString() }).eq('id', m.id);
                if (error) throw new Error(`${m.bracket_match_code}: ${error.message}`);
                for (const club of [cambio.home_club_id, cambio.away_club_id]) {
                    const p = club ? partDe.get(club as string) : null;
                    if (!p || !m.phase_id) continue;
                    const { data: ya } = await sb.from('tournament_phase_participants').select('id').eq('phase_id', m.phase_id).eq('participant_id', p.id).limit(1);
                    if (ya?.length) continue;
                    await sb.from('tournament_phase_participants').insert([{
                        tournament_id: torneo.id, season_id: season, phase_id: m.phase_id, participant_id: p.id, status: 'active',
                        ...(m.group_id ? { group_id: m.group_id } : {}),
                    }]);
                }
                cambios += 1; r.avanzados += 1;
            }
            if (!cambios) break;
        }

        // fase activa = la primera que todavía tiene partidos sin jugar
        if (opts.escribir) {
            const { data: ms3 } = await sb.from('matches').select('phase_id, status').eq('season_id', season);
            const orden = [...(fases ?? [])].sort((a: Fila, b: Fila) => a.order_index - b.order_index);
            const activa = orden.find((f: Fila) => (ms3 ?? []).some((m: Fila) => m.phase_id === f.id && m.status !== 'final'));
            if (activa) {
                await sb.from('tournament_phases').update({ is_active: false }).eq('season_id', season).neq('id', activa.id);
                await sb.from('tournament_phases').update({ is_active: true }).eq('id', activa.id);
            }
        }
        log(`  ${r.resultados} resultado(s) · ${r.avanzados} cruce(s) avanzados`);
    }
    return resumen;
}
