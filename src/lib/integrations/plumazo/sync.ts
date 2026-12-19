/**
 * Seguimiento en vivo del Seven del Plumazo 2026: lee el feed público del sitio oficial y lleva
 * horarios, canchas, equipos de los cruces, marcadores y tablas a los tres torneos
 * (rugby, rugby XXL y hockey).
 *
 * Por cada pasada y torneo, para cada partido del feed (código P<nº> / H<nº>):
 *   1. Horario y cancha: si el feed los movió (reprogramado) y el partido no se jugó, se actualizan.
 *   2. Equipos: los cruces nacen con rótulo ("1º Zona 1", "Ganador P29"); cuando el feed ya trae
 *      el club real, entra. El feed es la fuente de verdad: él resuelve los desempates de zona.
 *   3. Marcador: solo cuando el feed lo publicó (`publicado`) y los dos clubes coinciden con los de
 *      la base. Si el feed no coincide con la base en un partido ya jugado, NO se pisa y se avisa.
 *      En un empate de copa, el ganador sale del feed (`ganador` / walkover) y viaja en `score.winner`.
 *   4. Tablas de zona recalculadas si hubo resultados, y fase activa = la primera con partidos sin jugar.
 * Idempotente. Solo escribe si `escribir`.
 */
import { createAdminClient } from '@/lib/supabase/admin';
import { recalculatePhaseStandingsScopes } from '@/lib/server/recalculateStandings';
import { TORNEOS, bajarFeed, codigoDe, delTorneo, equipoDe, iso, norm, puntosDe, type Feed, type PartidoFeed, type Rama } from './spec';

type Fila = Record<string, any>;

export interface ResumenPlumazo {
    torneos: Array<{ rama: Rama; id: string | null; resultados: number; equipos: number; horarios: number; avisos: string[] }>;
    publicados: number;
    actualizado?: string;
}

const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const EN_JUEGO = ['live', 'playing', 'in_progress', 'half_time', 'halftime', 'paused'];
const canchaDe = (p: PartidoFeed) => `${p.rama === 'Hockey' ? 'H' : 'R'}${p.cancha}`;

/** Lado ganador de un partido ya publicado: por marcador, o por el nombre que declara el feed si hay empate. */
function ladoGanador(p: PartidoFeed, ganadorFeed: string): 'home' | 'away' | null {
    if (p.resultado1 !== null && p.resultado2 !== null && p.resultado1 !== p.resultado2) return p.resultado1 > p.resultado2 ? 'home' : 'away';
    const g = norm(p.ganadorWalkover || ganadorFeed || p.ganador);
    if (!g) return null;
    return g === norm(p.equipo1) ? 'home' : g === norm(p.equipo2) ? 'away' : null;
}

/**
 * Un cruce nace con rótulos ("Ganador P 29", "Perdedor H43"). Devuelve el nombre del equipo que el
 * feed ya decidió para ese rótulo, o null si el partido de origen todavía no tiene ganador:
 * primero lo que declara el cruce de origen (`ganador`/`perdedor`) y, si no, el marcador publicado.
 */
export function resolverRotulo(def: (typeof TORNEOS)[number], feed: Feed, nombre: string | null | undefined): string | null {
    const m = /^(ganador|perdedor)\s+[ph]\s*(\d+)$/i.exec(String(nombre ?? '').trim());
    if (!m) return null;
    const quiereGanador = m[1].toLowerCase() === 'ganador';
    const mismo = (x: { numero: string | number; rama: string; competencia: string }) =>
        delTorneo(def, x) && String(x.numero).replace(/\D/g, '') === m[2];
    const cruce = feed.cruces.find(mismo);
    const declarado = quiereGanador ? cruce?.ganador : cruce?.perdedor;
    if (declarado) return declarado;
    const p = feed.partidos.find(mismo);
    if (!p || !p.publicado || p.resultado1 === null || p.resultado2 === null) return null;
    const lado = ladoGanador(p, cruce?.ganador ?? '');
    if (!lado) return null;
    const gana = lado === 'home' ? p.equipo1 : p.equipo2;
    const pierde = lado === 'home' ? p.equipo2 : p.equipo1;
    return quiereGanador ? gana : pierde;
}

export async function sincronizar(opts: { feed?: Feed; escribir: boolean; log?: (l: string) => void }): Promise<ResumenPlumazo> {
    const log = opts.log ?? (() => {});
    const feed = opts.feed ?? (await bajarFeed());
    const publicados = feed.partidos.filter((p) => p.publicado && p.resultado1 !== null && p.resultado2 !== null).length;
    log(`feed: ${feed.partidos.length} partidos, ${publicados} con resultado publicado (actualizado ${feed.actualizado ?? '?'})`);
    const sb = createAdminClient();
    const resumen: ResumenPlumazo = { torneos: [], publicados, actualizado: feed.actualizado };
    const ganadoresCruce = new Map<string, string>(feed.cruces.map((c) => [c.id, c.ganador]));

    for (const def of TORNEOS) {
        const r = { rama: def.rama, id: null as string | null, resultados: 0, equipos: 0, horarios: 0, avisos: [] as string[] };
        resumen.torneos.push(r);
        const aviso = (s: string) => { r.avisos.push(s); log(`  ! ${s}`); };
        const { data: torneo } = await sb.from('tournaments').select('id, current_season_id').eq('slug', def.slug).maybeSingle();
        if (!torneo) { log(`${def.nombre}: todavía no está creado`); continue; }
        r.id = torneo.id as string;
        const season = torneo.current_season_id as string;
        log(`${def.nombre}  /tournaments/${torneo.id}`);

        const { data: fases } = await sb.from('tournament_phases').select('id, name, phase_type, order_index').eq('season_id', season);
        const { data: parts } = await sb.from('tournament_participants').select('id, club_id, season_entry_id').eq('season_id', season);
        const partDe = new Map<string, Fila>((parts ?? []).map((p: Fila) => [p.club_id as string, p]));
        const { data: ms } = await sb.from('matches').select('*').eq('season_id', season);
        const porCodigo = new Map<string, Fila>((ms ?? []).map((m: Fila) => [m.bracket_match_code as string, m]));
        const fasesConResultado = new Set<string>();

        for (const p of feed.partidos.filter((x) => delTorneo(def, x))) {
            const code = codigoDe(def, p.numero);
            const m = porCodigo.get(code);
            if (!m) { aviso(`${code}: el feed trae un partido que la base no tiene`); continue; }
            if (EN_JUEGO.includes(String(m.status))) continue;
            const cambio: Fila = {};

            // 1. horario, cancha y estado de programación
            const dt = iso(p.fecha, p.hora);
            if (m.status !== 'final') {
                if (new Date(m.date_time).getTime() !== new Date(dt).getTime()) { cambio.date_time = dt; r.horarios += 1; log(`  ⏱ ${code} → ${p.fecha} ${p.hora}`); }
                if (m.pitch !== canchaDe(p)) cambio.pitch = canchaDe(p);
                const susp = p.estadoProgramacion === 'SUSPENDIDO' || p.estadoProgramacion === 'CANCELADO';
                if (susp && m.status !== 'suspended') { cambio.status = 'suspended'; cambio.notes = p.motivoPublico || p.estadoProgramacion; log(`  ⛔ ${code} ${p.estadoProgramacion.toLowerCase()}`); }
                if (!susp && m.status === 'suspended') { cambio.status = 'scheduled'; cambio.notes = null; }
            }

            // 2. equipos de los cruces (los de zona ya nacen completos)
            // "Ganador P 29" / "Perdedor H43": si el partido de origen ya se jugó, el cruce no espera
            // a que el sitio lo escriba, lo resuelve acá con el resultado del feed.
            const e1 = equipoDe(def.rama, p.equipo1) ?? equipoDe(def.rama, resolverRotulo(def, feed, p.equipo1));
            const e2 = equipoDe(def.rama, p.equipo2) ?? equipoDe(def.rama, resolverRotulo(def, feed, p.equipo2));
            const lados: Array<['home' | 'away', typeof e1]> = [['home', e1], ['away', e2]];
            for (const [lado, eq] of lados) {
                if (!eq) continue; // sigue siendo un rótulo ("Ganador P29")
                if (m[`${lado}_club_id`] === eq.club) continue;
                if (m.status === 'final') { aviso(`${code}: el feed dice ${eq.nombre} pero la base ya tiene el partido cerrado con otro club`); continue; }
                const part = partDe.get(eq.club);
                if (!part) { aviso(`${code}: ${eq.nombre} no es participante del torneo`); continue; }
                cambio[`${lado}_club_id`] = eq.club;
                cambio[`${lado}_season_entry_id`] = part.season_entry_id ?? null;
                r.equipos += 1;
            }
            const home = cambio.home_club_id ?? m.home_club_id, away = cambio.away_club_id ?? m.away_club_id;
            if (home && away && !m.is_visible) cambio.is_visible = true;

            // 3. marcador
            const a = num(p.resultado1), b = num(p.resultado2);
            if (p.publicado && a !== null && b !== null) {
                if (!home || !away) { aviso(`${code}: el feed ya tiene resultado y la base no tiene los dos equipos`); }
                else if (e1?.club !== home || e2?.club !== away) { aviso(`${code}: el feed dice ${p.equipo1} v ${p.equipo2} (${a}-${b}) y la base tiene otros clubes; no se escribe, revisar`); }
                else {
                    const lado = a === b ? ladoGanador(p, ganadoresCruce.get(p.id) ?? '') : null;
                    const score: Fila = { home: a, away: b, ...(lado ? { winner: lado } : {}) };
                    const igual = m.status === 'final' && num(m.score?.home) === a && num(m.score?.away) === b && (m.score?.winner ?? null) === (lado ?? null);
                    if (!igual) {
                        const [pl, pv] = puntosDe(a, b);
                        Object.assign(cambio, {
                            status: 'final', score, home_base_points: pl, away_base_points: pv, home_bonus_points: 0, away_bonus_points: 0,
                            points_autocalculated: true, ...(p.walkover ? { notes: p.motivoPublico || 'Walkover' } : {}),
                        });
                        log(`  ✓ ${code} ${p.equipo1} ${a}-${b} ${p.equipo2}${lado ? ` (gana ${lado === 'home' ? p.equipo1 : p.equipo2})` : ''}`);
                        fasesConResultado.add(m.phase_id);
                        r.resultados += 1;
                    }
                }
            }

            if (!Object.keys(cambio).length) continue;
            if (opts.escribir) {
                const { error } = await sb.from('matches').update({ ...cambio, updated_at: new Date().toISOString() }).eq('id', m.id);
                if (error) throw new Error(`${code}: ${error.message}`);
                // el club que entra a una fase de copas tiene que figurar en ella
                for (const club of [cambio.home_club_id, cambio.away_club_id]) {
                    const part = club ? partDe.get(club as string) : null;
                    if (!part || !m.phase_id) continue;
                    const { data: ya } = await sb.from('tournament_phase_participants').select('id').eq('phase_id', m.phase_id).eq('participant_id', part.id).limit(1);
                    if (ya?.length) continue;
                    await sb.from('tournament_phase_participants').insert([{
                        tournament_id: torneo.id, season_id: season, phase_id: m.phase_id, participant_id: part.id, status: 'active',
                        ...(m.group_id ? { group_id: m.group_id } : {}),
                    }]);
                }
            }
            Object.assign(m, cambio);
        }

        if (opts.escribir) {
            // 4. tablas de zona
            for (const f of fases ?? []) {
                if (f.phase_type !== 'group_stage' || !fasesConResultado.has(f.id)) continue;
                const rc = await recalculatePhaseStandingsScopes(torneo.id as string, f.id as string, 'general', season);
                if (!rc.ok) aviso(`la tabla de "${f.name}" no se pudo recalcular`);
            }
            // fase activa = la primera que todavía tiene partidos sin jugar
            const orden = [...(fases ?? [])].sort((x: Fila, y: Fila) => x.order_index - y.order_index);
            const todos = [...porCodigo.values()];
            const activa = orden.find((f: Fila) => todos.some((m: Fila) => m.phase_id === f.id && m.status !== 'final'));
            if (activa) {
                await sb.from('tournament_phases').update({ is_active: false }).eq('season_id', season).neq('id', activa.id);
                await sb.from('tournament_phases').update({ is_active: true }).eq('id', activa.id);
            }
        }
        log(`  ${r.resultados} resultado(s) · ${r.equipos} equipo(s) en cruces · ${r.horarios} horario(s)`);
    }
    return resumen;
}
