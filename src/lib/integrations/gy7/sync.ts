/**
 * Seguimiento del Global Youth Sevens Auckland 2026: lee la página oficial de la edición y lleva
 * horarios, canchas, marcadores en vivo y finales a los dos torneos (U18 masculino y femenino).
 *
 * Por cada pasada y torneo, para cada partido de la fuente (código B<nº> / G<nº>):
 *   1. Horario y cancha: si la fuente los movió y el partido no cerró, se actualizan.
 *   2. Marcador: `Live` → status `live` con el parcial; resultado → `final`. Solo si los dos clubes
 *      de la fuente coinciden con los de la base (si no, NO se pisa y se avisa).
 *   3. Tablas de zona recalculadas si hubo resultados nuevos.
 * Idempotente. Solo escribe si `escribir`.
 */
import { createAdminClient } from '@/lib/supabase/admin';
import { recalculatePhaseStandingsScopes } from '@/lib/server/recalculateStandings';
import { TORNEOS, bajarFuente, clubIdDe, codigoDe, nombreLindo, puntosDe, type Fuente } from './spec';

type Fila = Record<string, any>;

export interface ResumenGy7 {
    torneos: Array<{ rama: string; id: string | null; resultados: number; envivo: number; horarios: number; avisos: string[] }>;
    partidos: number;
    enVivo: number;
}

const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);

export async function sincronizar(opts: { fuente?: Fuente; escribir: boolean; log?: (l: string) => void }): Promise<ResumenGy7> {
    const log = opts.log ?? (() => {});
    const fuente = opts.fuente ?? (await bajarFuente());
    const enVivo = fuente.partidos.filter((p) => p.estado === 'live').length;
    log(`fuente: ${fuente.partidos.length} partidos (${fuente.partidos.filter((p) => p.estado === 'final').length} cerrados, ${enVivo} en vivo)`);
    const sb = createAdminClient();
    const resumen: ResumenGy7 = { torneos: [], partidos: fuente.partidos.length, enVivo };

    for (const def of TORNEOS) {
        const r = { rama: def.rama, id: null as string | null, resultados: 0, envivo: 0, horarios: 0, avisos: [] as string[] };
        resumen.torneos.push(r);
        const aviso = (s: string) => { r.avisos.push(s); log(`  ! ${s}`); };
        const { data: torneo } = await sb.from('tournaments').select('id, current_season_id').eq('slug', def.slug).maybeSingle();
        if (!torneo) { log(`${def.nombre}: todavía no está creado`); continue; }
        r.id = torneo.id as string;
        const season = torneo.current_season_id as string;
        log(`${def.nombre}  /tournaments/${torneo.id}`);

        const { data: fases } = await sb.from('tournament_phases').select('id, name, phase_type, order_index').eq('season_id', season);
        const { data: ms } = await sb.from('matches').select('*').eq('season_id', season);
        const porCodigo = new Map<string, Fila>((ms ?? []).map((m: Fila) => [m.bracket_match_code as string, m]));
        const fasesConResultado = new Set<string>();

        for (const p of fuente.partidos.filter((x) => x.rama === def.rama)) {
            const code = codigoDe(def.rama, p.numero);
            const m = porCodigo.get(code);
            if (!m) { aviso(`${code}: la fuente trae un partido que la base no tiene`); continue; }
            const cambio: Fila = {};

            // 1. horario y cancha
            if (m.status !== 'final') {
                if (new Date(m.date_time).getTime() !== new Date(p.fecha).getTime()) { cambio.date_time = p.fecha; r.horarios += 1; log(`  ⏱ ${code} → ${p.fecha}`); }
                if (m.pitch !== p.cancha) cambio.pitch = p.cancha;
            }

            // 2. marcador: los clubes de la fuente tienen que ser los de la base
            if (p.marcador && p.estado !== 'scheduled') {
                const [a, b] = p.marcador;
                const local = clubIdDe(nombreLindo(p.local.nombre)), visita = clubIdDe(nombreLindo(p.visita.nombre));
                if (m.home_club_id !== local || m.away_club_id !== visita) {
                    aviso(`${code}: la fuente dice ${p.local.nombre} v ${p.visita.nombre} (${a}-${b}) y la base tiene otros clubes; no se escribe, revisar`);
                } else if (p.estado === 'final') {
                    const igual = m.status === 'final' && num(m.score?.home) === a && num(m.score?.away) === b;
                    if (!igual) {
                        const [pl, pv] = puntosDe(a, b);
                        Object.assign(cambio, {
                            status: 'final', score: { home: a, away: b }, home_base_points: pl, away_base_points: pv,
                            home_bonus_points: 0, away_bonus_points: 0, points_autocalculated: true,
                        });
                        log(`  ✓ ${code} ${p.local.nombre} ${a}-${b} ${p.visita.nombre}`);
                        fasesConResultado.add(m.phase_id);
                        r.resultados += 1;
                    }
                } else if (m.status !== 'final') {
                    const igual = m.status === 'live' && num(m.score?.home) === a && num(m.score?.away) === b;
                    if (!igual) {
                        Object.assign(cambio, { status: 'live', score: { home: a, away: b } });
                        log(`  ● ${code} EN VIVO ${p.local.nombre} ${a}-${b} ${p.visita.nombre}`);
                        r.envivo += 1;
                    }
                }
            }

            if (!Object.keys(cambio).length) continue;
            if (opts.escribir) {
                const { error } = await sb.from('matches').update({ ...cambio, updated_at: new Date().toISOString() }).eq('id', m.id);
                if (error) throw new Error(`${code}: ${error.message}`);
            }
            Object.assign(m, cambio);
        }

        if (opts.escribir) {
            // 3. tablas de zona
            for (const f of fases ?? []) {
                if (f.phase_type !== 'group_stage' || !fasesConResultado.has(f.id)) continue;
                const rc = await recalculatePhaseStandingsScopes(torneo.id as string, f.id as string, 'general', season);
                if (!rc.ok) aviso(`la tabla de "${f.name}" no se pudo recalcular`);
            }
            // fase activa = la primera que todavía tiene partidos sin cerrar
            const orden = [...(fases ?? [])].sort((x: Fila, y: Fila) => x.order_index - y.order_index);
            const todos = [...porCodigo.values()];
            const activa = orden.find((f: Fila) => todos.some((m: Fila) => m.phase_id === f.id && m.status !== 'final'));
            if (activa) {
                await sb.from('tournament_phases').update({ is_active: false }).eq('season_id', season).neq('id', activa.id);
                await sb.from('tournament_phases').update({ is_active: true }).eq('id', activa.id);
            }
        }
        log(`  ${r.resultados} resultado(s) · ${r.envivo} en vivo · ${r.horarios} horario(s)`);
    }
    return resumen;
}
