/**
 * Global Youth Sevens Auckland 2026 (18-20/12/2026): alta de DOS torneos (U18 masculino y U18
 * femenino) desde la página oficial de la edición, y seguimiento en vivo.
 *
 *   npx tsx src/scripts/global-youth-sevens-auckland-2026.ts                  # dry-run del alta
 *   npx tsx src/scripts/global-youth-sevens-auckland-2026.ts --apply          # crea clubes, torneos, partidos y carga lo jugado
 *   npx tsx src/scripts/global-youth-sevens-auckland-2026.ts --apply --publicar
 *   npx tsx src/scripts/global-youth-sevens-auckland-2026.ts --logo           # regenera y sube el logo del torneo (--plan = solo prueba local)
 *   npx tsx src/scripts/global-youth-sevens-auckland-2026.ts --vivo           # una pasada de seguimiento (--plan = sin escribir)
 *   npx tsx src/scripts/global-youth-sevens-auckland-2026.ts --vivo --cada=60 # en bucle, cada 60 s
 *
 * Retomable: no duplica clubes, torneos, participantes ni partidos. Nace en draft.
 * Los escudos REALES de la fuente se bajan y se suben a Storage; los equipos que traen el
 * placeholder del sitio reciben un escudo genérico con sus iniciales (como en el Plumazo).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(process.cwd(), '.env.local') });

const APPLY = process.argv.includes('--apply');
const PUBLICAR = process.argv.includes('--publicar');
const VIVO = process.argv.includes('--vivo');
const PLAN = process.argv.includes('--plan');
const LOGO = process.argv.includes('--logo');
const CADA = Number(process.argv.find((a) => a.startsWith('--cada='))?.split('=')[1] ?? 0);

const MODELO_RUGBY = '65d4ace6-5df3-49cd-a59f-32a40777395e'; // Córdoba 7 (seven, 2/1/0)
const BUCKET = 'club-assets';
const AZUL = '#7B0FBF', CELESTE = '#3F63B8'; // morado y azul del logo GY7+

const TIEBREAKERS = [
    { order: 'desc', metric: 'points', enabled: true, priority: 1 },
    { order: 'desc', metric: 'headToHead', enabled: true, priority: 2 },
    { order: 'desc', metric: 'pointsDiff', enabled: true, priority: 3 },
    { order: 'desc', metric: 'pointsFor', enabled: true, priority: 4 },
];
const COLORES_ZONA = ['#00a365', '#3b82f6', '#f97316', '#a855f7', '#ec4899', '#14b8a6', '#eab308', '#ef4444', '#0ea5e9', '#84cc16', '#f43f5e'];

/* ── Imágenes ─────────────────────────────────────────────────────────────── */

const iniciales = (nombre: string) => {
    const palabras = nombre.replace(/[()]/g, '').split(/\s+/).filter((w) => w && !/^(of|ki|de|u\d\d|the|and|&)$/i.test(w));
    const letras = palabras.map((w) => w[0].toUpperCase()).join('');
    return (letras.length >= 2 ? letras : nombre.slice(0, 2).toUpperCase()).slice(0, 3);
};

/** Escudo genérico (public/clubs/escudo-generico.png) con las iniciales del equipo en blanco. */
async function escudoGenerado(sharp: any, texto: string): Promise<Buffer> {
    const size = texto.length > 2 ? 110 : 150;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><text x="256" y="${245 + size * 0.35}" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${size}" fill="#ffffff" text-anchor="middle">${texto.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`;
    return sharp(fs.readFileSync('public/clubs/escudo-generico.png')).composite([{ input: Buffer.from(svg) }]).png({ palette: true, quality: 90 }).toBuffer();
}

/** Escudo real del sitio: se baja y se normaliza a 400 px con el fondo transparente. */
async function escudoBajado(sharp: any, url: string): Promise<Buffer> {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`No pude bajar ${url}: ${res.status}`);
    return sharp(Buffer.from(await res.arrayBuffer())).resize(400, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
}

/** Logo del torneo: el logo oficial de GY7 sobre una placa blanca cuadrada. */
async function logoTorneo(sharp: any): Promise<Buffer> {
    const { LOGO_TORNEO_URL } = await import('@/lib/integrations/gy7/spec');
    const res = await fetch(LOGO_TORNEO_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`No pude bajar el logo del torneo: ${res.status}`);
    const logo = await sharp(Buffer.from(await res.arrayBuffer())).resize({ width: 420 }).png().toBuffer();
    const fondo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="96" fill="#ffffff"/></svg>`);
    return sharp(fondo).composite([{ input: logo, gravity: 'center' }]).png().toBuffer();
}

async function subir(sb: any, ruta: string, png: Buffer): Promise<string> {
    const { error } = await sb.storage.from(BUCKET).upload(ruta, png, { contentType: 'image/png', upsert: true });
    if (error) throw new Error(`Subida ${ruta}: ${error.message}`);
    return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl as string;
}

async function subirLogo(sb: any, sharp: any): Promise<string> {
    const png = await logoTorneo(sharp);
    if (PLAN) { fs.mkdirSync('C:/tmp/gy7', { recursive: true }); fs.writeFileSync('C:/tmp/gy7/logo-torneo.png', png); console.log('logo de prueba en C:/tmp/gy7/logo-torneo.png (no se subió)'); return ''; }
    return subir(sb, `torneos/gy7-auckland-2026/${createHash('sha256').update(png).digest('hex').slice(0, 16)}.png`, png);
}

/* ── Alta ─────────────────────────────────────────────────────────────────── */

async function alta() {
    const spec = await import('@/lib/integrations/gy7/spec');
    const { sincronizar } = await import('@/lib/integrations/gy7/sync');
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const sharp: any = (await import('sharp')).default;
    const sb = createAdminClient();

    const fuente = await spec.bajarFuente();
    const equipos = spec.equiposDe(fuente);
    console.log(`Fuente: ${fuente.partidos.length} partidos, ${fuente.zonas.length} zonas, ${equipos.size} equipos (${[...equipos.values()].filter((e) => e.escudo).length} con escudo real)`);

    // todo equipo de un partido tiene que estar en alguna zona (si no, no tendría grupo)
    for (const def of spec.TORNEOS) {
        const enZona = new Set(fuente.zonas.filter((z) => z.rama === def.rama).flatMap((z) => z.equipos.map(spec.norm)));
        const sin = [...new Set(fuente.partidos.filter((p) => p.rama === def.rama).flatMap((p) => [p.local.nombre, p.visita.nombre]))].filter((n) => !enZona.has(spec.norm(n)));
        if (sin.length) throw new Error(`${def.nombre}: equipos con partido pero sin zona: ${sin.join(', ')}`);
    }

    const ids = [...equipos.values()].map((e) => e.id);
    const { data: clubsDb } = await sb.from('clubs').select('id, name, logo_url').in('id', ids);
    const hay = new Map<string, any>((clubsDb ?? []).map((c: any) => [c.id as string, c]));

    console.log('\nClubes:');
    for (const e of [...equipos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre))) {
        const estado = hay.has(e.id) ? 'ya creado' : e.escudo ? 'se crea · escudo REAL' : 'se crea · escudo generado';
        console.log(`  ${[...e.ramas].map((r) => (r === 'boys' ? 'M' : 'F')).join('').padEnd(2)} ${e.nombre.padEnd(42)} ${e.id.padEnd(48)} ${(e.pais ?? '-').padEnd(15)} ${estado}`);
    }
    if (!APPLY) { console.log('\nDry-run: no se escribió nada. Repetí con --apply.'); return; }

    for (const e of equipos.values()) {
        if (hay.has(e.id)) continue;
        const png = e.escudo ? await escudoBajado(sharp, e.escudo) : await escudoGenerado(sharp, iniciales(e.nombre));
        const logo = await subir(sb, `logos/${e.id}/${createHash('sha256').update(png).digest('hex').slice(0, 16)}.png`, png);
        const { error } = await sb.from('clubs').insert([{
            id: e.id, slug: e.id, name: e.nombre, short_name: e.nombre, country: e.pais, city: null, logo_url: logo,
            is_visible: true, entity_type: 'club', sport: 'rugby', status: 'active', visibility: 'visible', categories: [], claim_status: 'own',
        }]);
        if (error) throw new Error(`Club ${e.id}: ${error.message}`);
        console.log(`  + ${e.id}`);
    }

    // ── logo del torneo ───────────────────────────────────────────────────────
    const logoUrl = await subirLogo(sb, sharp);
    console.log(`\nLogo del torneo: ${logoUrl}`);

    // ── torneos ───────────────────────────────────────────────────────────────
    const { data: modR } = await sb.from('tournaments').select('*').eq('id', MODELO_RUGBY).single();
    if (modR?.ruleset?.rugbyModality !== 'sevens') throw new Error('El modelo de rugby no es un seven.');
    const { data: modFase } = await sb.from('tournament_phases').select('settings').eq('tournament_id', MODELO_RUGBY).eq('phase_type', 'group_stage').limit(1).single();

    type T = { id: string; season: string };
    async function torneo(def: (typeof spec.TORNEOS)[number]): Promise<T> {
        const { data: ya } = await sb.from('tournaments').select('id, current_season_id').eq('slug', def.slug).limit(1);
        if (ya?.[0]) {
            const { data: s } = await sb.from('tournament_seasons').select('id, settings').eq('id', ya[0].current_season_id).single();
            if ((s?.settings as { source?: string } | null)?.source !== spec.ORIGEN) throw new Error(`El slug ${def.slug} existe y no lo creó este script.`);
            await sb.from('tournaments').update({ logo_url: logoUrl, primary_color: AZUL, secondary_color: CELESTE }).eq('id', ya[0].id);
            console.log(`= ${def.nombre} ${ya[0].id}`);
            return { id: ya[0].id as string, season: s!.id as string };
        }
        const id = randomUUID(), season = randomUUID();
        const { error: e1 } = await sb.from('tournaments').insert([{
            id, union_id: null, season_id: '2026', name: def.nombre, original_name: def.nombre, display_name: def.nombre, slug: def.slug,
            status: 'draft', is_active: false, is_visible: true, category: 'Seven', age_grade: 'M18', region: 'Oceanía', gender: def.gender,
            country: 'Internacional', country_id: 'international', country_name: 'Internacional',
            sport: modR.sport, sport_id: modR.sport_id, sport_name: modR.sport_name,
            format: 'league', ruleset: modR.ruleset, ruleset_version: modR.ruleset_version, review_status: 'approved', current_season_id: null,
            logo_url: logoUrl, primary_color: AZUL, secondary_color: CELESTE,
        }]);
        if (e1) throw new Error(`Torneo ${def.nombre}: ${e1.message}`);
        const { error: e2 } = await sb.from('tournament_seasons').insert([{
            id: season, tournament_id: id, legacy_tournament_id: id, season_code: '2026', name: `${def.nombre} 2026`, display_name: `${def.nombre} 2026`,
            status: 'active', is_active: true, format: 'league', ruleset: modR.ruleset, start_date: spec.DIA_INICIO, end_date: spec.DIA_FIN,
            settings: { source: spec.ORIGEN, sede: spec.SEDE, fuente: 'Página oficial globalyouthsevens.rugby', autoAdvanceFromLabels: false },
        }]);
        if (e2) throw new Error(`Temporada ${def.nombre}: ${e2.message}`);
        const { error: e3 } = await sb.from('tournaments').update({ current_season_id: season }).eq('id', id);
        if (e3) throw new Error(`current_season_id: ${e3.message}`);
        console.log(`+ ${def.nombre} ${id}`);
        return { id, season };
    }

    async function fase(t: T, base: Record<string, any>, nombre: string, tipo: 'group_stage' | 'playoff', orden: number, activa: boolean, grupos: string[], extra: Record<string, unknown>) {
        const { data: ya } = await sb.from('tournament_phases').select('id').eq('season_id', t.season).eq('name', nombre).limit(1);
        let id = ya?.[0]?.id as string | undefined;
        if (!id) {
            id = randomUUID();
            const groupIds = grupos.map(() => randomUUID());
            const { error } = await sb.from('tournament_phases').insert([{
                id, tournament_id: t.id, season_id: t.season, name: nombre, phase_type: tipo, order_index: orden, is_active: activa,
                settings: {
                    ...base, source: spec.ORIGEN, legs: 1, advanceCount: 0,
                    pointsSystem: { ...(base.pointsSystem ?? {}), ...spec.PUNTOS }, tiebreakers: TIEBREAKERS,
                    ...(grupos.length ? {
                        groupTags: grupos, group_names: grupos,
                        groupLabels: grupos.map((g, i) => ({ id: groupIds[i], name: g, color: COLORES_ZONA[i] ?? '#64748b', colorMode: 'manual', autoColorIndex: i })),
                    } : {}),
                    ...extra,
                },
            }]);
            if (error) throw new Error(`Fase ${nombre}: ${error.message}`);
            for (const [i, g] of grupos.entries()) {
                const { error: eg } = await sb.from('tournament_groups').insert([{ id: groupIds[i], phase_id: id, name: g, order_index: i + 1, season_id: t.season }]);
                if (eg) throw new Error(`Grupo ${g}: ${eg.message}`);
            }
            console.log(`  + fase ${nombre}`);
        }
        const { data: gs } = await sb.from('tournament_groups').select('id, name').eq('phase_id', id);
        return { id: id as string, gid: new Map<string, string>((gs ?? []).map((g: any) => [g.name as string, g.id as string])) };
    }

    for (const def of spec.TORNEOS) {
        const T = await torneo(def);
        const partidos = fuente.partidos.filter((p) => p.rama === def.rama);
        const zonas = fuente.zonas.filter((z) => z.rama === def.rama).sort((a, b) => a.grupo.localeCompare(b.grupo));
        const nombresZona = zonas.map((z) => `Grupo ${z.grupo}`);
        const finales = partidos.filter((p) => p.instancia.tipo !== 'grupo');
        const total = zonas.flatMap((z) => z.equipos).length;

        const fG = await fase(T, modFase?.settings ?? {}, 'Fase de grupos', 'group_stage', 1, true, nombresZona, { teamsCount: total });
        const fF = await fase(T, {}, 'Fase final', 'playoff', 2, false, [], {
            teamsCount: total, phaseMode: 'playoff', bracketMode: 'manual',
            playoffStages: [{ id: 'playoff_stage_1', name: 'Fase final', matchCount: finales.length, orderIndex: 1 }],
        });

        // rondas de la fase final (siembra, copas, plata, bowl…)
        const { data: rondasDb } = await sb.from('tournament_rounds').select('id, name').eq('phase_id', fF.id);
        const ronda = new Map<string, string>((rondasDb ?? []).map((r: any) => [r.name as string, r.id as string]));
        for (const [i, nombre] of spec.rondasDe(partidos, def.rama).entries()) {
            if (ronda.has(nombre)) continue;
            const fechas = finales.filter((p) => spec.rondaNombre(p.instancia) === nombre).map((p) => p.fecha).sort();
            const id = randomUUID();
            const { error } = await sb.from('tournament_rounds').insert([{ id, phase_id: fF.id, season_id: T.season, name: nombre, order_index: i + 1, start_date: fechas[0], end_date: fechas[fechas.length - 1], is_completed: false, notes: spec.ORIGEN }]);
            if (error) throw new Error(`Ronda ${nombre}: ${error.message}`);
            ronda.set(nombre, id);
        }

        // participantes: las tres tablas + asignación a las dos fases
        const { data: yaPart } = await sb.from('tournament_participants').select('id, club_id, season_entry_id').eq('season_id', T.season);
        const part = new Map<string, { pid: string; entry: string }>((yaPart ?? []).map((p: any) => [p.club_id as string, { pid: p.id as string, entry: p.season_entry_id as string }]));
        for (const z of zonas) {
            const gid = fG.gid.get(`Grupo ${z.grupo}`)!;
            for (const nombreFuente of z.equipos) {
                const e = equipos.get(spec.norm(nombreFuente))!;
                if (!part.has(e.id)) {
                    const pid = randomUUID(), entry = randomUUID();
                    const { error: e1 } = await sb.from('tournament_participants').insert([{ id: pid, tournament_id: T.id, season_id: T.season, club_id: e.id, group_id: gid, name: e.nombre, short_code: e.nombre.slice(0, 12), type: 'club', status: 'active', season_entry_id: null }]);
                    if (e1) throw new Error(`Participante ${e.id}: ${e1.message}`);
                    const { error: e2 } = await sb.from('team_season_entries').insert([{ id: entry, season_id: T.season, tournament_id: T.id, club_id: e.id, team_id: null, group_id: gid, source_participant_id: pid, status: 'active', settings: { source: spec.ORIGEN, participant_type: 'club' } }]);
                    if (e2) throw new Error(`Entrada ${e.id}: ${e2.message}`);
                    const { error: e3 } = await sb.from('tournament_participants').update({ season_entry_id: entry }).eq('id', pid);
                    if (e3) throw new Error(`Enganche ${e.id}: ${e3.message}`);
                    part.set(e.id, { pid, entry });
                }
                for (const [faseId, grupoId] of [[fG.id, gid], [fF.id, null]] as const) {
                    const { data: asig } = await sb.from('tournament_phase_participants').select('id').eq('phase_id', faseId).eq('participant_id', part.get(e.id)!.pid).limit(1);
                    if (asig?.length) continue;
                    const { error } = await sb.from('tournament_phase_participants').insert([{ tournament_id: T.id, season_id: T.season, phase_id: faseId, participant_id: part.get(e.id)!.pid, status: 'active', ...(grupoId ? { group_id: grupoId } : {}) }]);
                    if (error) throw new Error(`Asignación ${e.id}: ${error.message}`);
                }
            }
        }

        // partidos
        const { data: yaM } = await sb.from('matches').select('bracket_match_code').eq('season_id', T.season);
        const yaHay = new Set((yaM ?? []).map((m: any) => m.bracket_match_code as string));
        const filas: Record<string, any>[] = [];
        for (const p of partidos) {
            const code = spec.codigoDe(def.rama, p.numero);
            if (yaHay.has(code)) continue;
            const e1 = equipos.get(spec.norm(p.local.nombre))!, e2 = equipos.get(spec.norm(p.visita.nombre))!;
            const esGrupo = p.instancia.tipo === 'grupo';
            const nombreRonda = spec.rondaNombre(p.instancia);
            filas.push({
                id: randomUUID(), tournament_id: T.id, season_id: T.season, phase_id: esGrupo ? fG.id : fF.id,
                group_id: esGrupo ? fG.gid.get(`Grupo ${(p.instancia as { grupo: string }).grupo}`) ?? null : null,
                round_uuid: esGrupo ? null : ronda.get(nombreRonda) ?? null, round_label: nombreRonda,
                bracket_match_code: code, date_time: p.fecha, pitch: p.cancha, venue: spec.SEDE,
                status: 'scheduled', sport_id: 'rugby', sport: 'rugby', review_status: 'approved', auto_scheduled: false,
                home_club_id: e1.id, away_club_id: e2.id,
                home_season_entry_id: part.get(e1.id)!.entry, away_season_entry_id: part.get(e2.id)!.entry,
                is_visible: true,
                home_base_points: 0, away_base_points: 0, home_bonus_points: 0, away_bonus_points: 0, points_autocalculated: true,
                live_enabled: false, lineups: { home: [], away: [] }, events: [],
            });
        }
        for (let i = 0; i < filas.length; i += 100) {
            const { error } = await sb.from('matches').insert(filas.slice(i, i + 100));
            if (error) throw new Error(`Partidos ${def.nombre}: ${error.message}`);
        }
        console.log(`  ${def.nombre}: ${filas.length} partidos nuevos (${partidos.length} en total)`);

        if (PUBLICAR) {
            const { error } = await sb.from('tournaments').update({ status: 'published', is_active: true }).eq('id', T.id);
            if (error) throw new Error(`Publicar: ${error.message}`);
            console.log('  publicado');
        }
    }
    if (!PUBLICAR) console.log('\nQuedan en draft. Repetí con --apply --publicar.');

    console.log('\nCargando lo jugado…');
    await sincronizar({ fuente, escribir: true, log: (l) => console.log(l) });
}

/* ── Seguimiento ──────────────────────────────────────────────────────────── */

async function vivo() {
    const { sincronizar } = await import('@/lib/integrations/gy7/sync');
    const pasada = async () => {
        console.log(`\n[${new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}]`);
        try { await sincronizar({ escribir: !PLAN, log: (l) => console.log(l) }); }
        catch (e) { console.error('Falló la pasada:', e instanceof Error ? e.message : e); }
    };
    await pasada();
    if (CADA > 0) while (true) { await new Promise((r) => setTimeout(r, CADA * 1000)); await pasada(); }
}

async function soloLogo() {
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const sharp: any = (await import('sharp')).default;
    const sb = createAdminClient();
    const url = await subirLogo(sb, sharp);
    console.log(url);
    if (PLAN) return;
    const spec = await import('@/lib/integrations/gy7/spec');
    for (const def of spec.TORNEOS) {
        const { error } = await sb.from('tournaments').update({ logo_url: url, primary_color: AZUL, secondary_color: CELESTE }).eq('slug', def.slug);
        console.log(error ? `✗ ${def.slug}: ${error.message}` : `✓ ${def.slug}`);
    }
}

(LOGO ? soloLogo() : VIVO ? vivo() : alta()).catch((e) => { console.error(e); process.exit(1); });
