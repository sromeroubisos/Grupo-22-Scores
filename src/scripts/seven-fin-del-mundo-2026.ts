/**
 * 39º Seven del Fin del Mundo 2026 (Ushuaia, 12 y 13/12): alta de TRES torneos de rugby 7
 * (masculino, M17, femenino) desde la planilla oficial, y seguimiento en vivo.
 *
 *   npx tsx src/scripts/seven-fin-del-mundo-2026.ts                 # dry-run del alta
 *   npx tsx src/scripts/seven-fin-del-mundo-2026.ts --apply         # crea clubes, torneos, partidos y carga el sábado
 *   npx tsx src/scripts/seven-fin-del-mundo-2026.ts --apply --publicar
 *   npx tsx src/scripts/seven-fin-del-mundo-2026.ts --vivo          # una pasada de seguimiento (--plan = sin escribir)
 *   npx tsx src/scripts/seven-fin-del-mundo-2026.ts --vivo --cada=120   # en bucle, cada 120 s
 *
 * Retomable: no duplica clubes, torneos, participantes ni partidos. Nace en draft.
 * Los cruces del domingo nacen SIN clubes, ocultos, con su rótulo ("1º Zona A", "Ganador P48")
 * y `participant_source`; los completa `sincronizar` (src/lib/integrations/findelmundo/sync.ts).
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
const ESCUDOS = process.argv.includes('--escudos');
const CADA = Number(process.argv.find((a) => a.startsWith('--cada='))?.split('=')[1] ?? 0);

const MODELO = '65d4ace6-5df3-49cd-a59f-32a40777395e'; // Córdoba 7 (seven, plantel fijo)
const BUCKET = 'club-assets';

const TIEBREAKERS = [
    { order: 'desc', metric: 'points', enabled: true, priority: 1 },
    { order: 'desc', metric: 'headToHead', enabled: true, priority: 2 },
    { order: 'desc', metric: 'pointsFor', enabled: true, priority: 3 },
    { order: 'desc', metric: 'pointsDiff', enabled: true, priority: 4 },
];
const COLORES_ZONA = ['#00a365', '#3b82f6', '#f97316', '#a855f7'];

const iso = (dia: string, hora: string) => new Date(`${dia}T${hora.padStart(5, '0')}:00-03:00`).toISOString();

/* ── Escudos ──────────────────────────────────────────────────────────────── */

async function escudoConLetra(sharp: any, archivo: string, letra: string): Promise<Buffer> {
    const badge = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><circle cx="410" cy="410" r="92" fill="#0f172a" stroke="#ffffff" stroke-width="12"/><text x="410" y="452" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="124" fill="#ffffff" text-anchor="middle">${letra}</text></svg>`;
    return sharp(fs.readFileSync(archivo))
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .composite([{ input: Buffer.from(badge) }])
        .png({ palette: true, quality: 90 })
        .toBuffer();
}

/** Escudo genérico (public/clubs/escudo-generico.png) con el nombre del equipo en blanco. */
async function escudoGenerado(sharp: any, nombre: string): Promise<Buffer> {
    const palabras = nombre.toUpperCase().split(/\s+/);
    // reparte en hasta 3 renglones lo más parejos posible
    let lineas = [palabras.join(' ')];
    if (palabras.length > 1) {
        let mejor = Infinity;
        const cortes = (n: number, desde: number, acc: string[]): void => {
            if (n === 1) {
                const l = [...acc, palabras.slice(desde).join(' ')];
                const peor = Math.max(...l.map((x) => x.length));
                if (peor + l.length * 0.5 < mejor) { mejor = peor + l.length * 0.5; lineas = l; }
                return;
            }
            for (let i = desde + 1; i <= palabras.length - (n - 1); i++) cortes(n - 1, i, [...acc, palabras.slice(desde, i).join(' ')]);
        };
        for (let n = 1; n <= Math.min(3, palabras.length); n++) cortes(n, 0, []);
    }
    const largo = Math.max(...lineas.map((l) => l.length));
    const size = Math.min(96, Math.floor(290 / (largo * 0.78)));
    const alto = size * 1.12;
    const y0 = 245 - ((lineas.length - 1) * alto) / 2 + size * 0.35;
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const texto = lineas.map((l, i) => `<text x="256" y="${(y0 + i * alto).toFixed(0)}" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${size}" fill="#ffffff" text-anchor="middle">${esc(l)}</text>`).join('');
    return sharp(fs.readFileSync('public/clubs/escudo-generico.png'))
        .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${texto}</svg>`) }])
        .png({ palette: true, quality: 90 })
        .toBuffer();
}

/* ── Alta ─────────────────────────────────────────────────────────────────── */

async function alta() {
    const spec = await import('@/lib/integrations/findelmundo/spec');
    const { sincronizar, bajarCsv } = await import('@/lib/integrations/findelmundo/sync');
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const sharp: any = (await import('sharp')).default;
    const sb = createAdminClient();

    const csv = await bajarCsv();
    const specs = spec.fixture(csv);
    spec.validar(specs);
    console.log(`Fixture validado: ${specs.length} partidos (${specs.filter((s) => s.dia === spec.DIA1).length} del sábado + ${specs.filter((s) => s.dia === spec.DIA2).length} del domingo)`);

    // ── clubes ────────────────────────────────────────────────────────────────
    const bases = [...new Set(spec.EQUIPOS.map((e) => e.base).filter(Boolean))] as string[];
    const { data: basesDb } = await sb.from('clubs').select('*').in('id', bases);
    const baseDb = new Map<string, any>((basesDb ?? []).map((b: any) => [b.id as string, b]));
    const faltan = bases.filter((b) => !baseDb.has(b));
    if (faltan.length) throw new Error(`No existen los clubes base: ${faltan.join(', ')}`);
    const { data: ya } = await sb.from('clubs').select('id, name').in('id', spec.EQUIPOS.map((e) => e.id));
    const existen = new Map<string, string>((ya ?? []).map((c: any) => [c.id as string, c.name as string]));

    console.log('\nClubes:');
    for (const e of spec.EQUIPOS) {
        const estado = existen.has(e.id) ? `existe (${existen.get(e.id)})` : e.letra ? 'se crea · escudo del club + letra' : e.iniciales ? 'se crea · escudo generado' : 'se crea · escudo del club base';
        console.log(`  ${e.rama.padEnd(5)} ${e.nombre.padEnd(48)} ${e.id}  ${estado}`);
    }
    if (!APPLY) { console.log('\nDry-run: no se escribió nada. Repetí con --apply.'); return; }

    for (const e of spec.EQUIPOS) {
        if (existen.has(e.id)) continue;
        const b = e.base ? baseDb.get(e.base) : null;
        let logo: string | null = b?.logo_url ?? null;
        let png: Buffer | null = null;
        if (e.letra && e.base) png = await escudoConLetra(sharp, spec.BASES_LOGO[e.base], e.letra);
        else if (e.iniciales) png = await escudoGenerado(sharp, e.corto);
        if (png) {
            const ruta = `logos/${e.id}/${createHash('sha256').update(png).digest('hex').slice(0, 16)}.png`;
            const { error } = await sb.storage.from(BUCKET).upload(ruta, png, { contentType: 'image/png', upsert: true });
            if (error) throw new Error(`Escudo ${e.id}: ${error.message}`);
            logo = sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
        }
        const { error } = await sb.from('clubs').insert([{
            id: e.id, slug: e.id, name: e.nombre, short_name: e.corto, country: 'ARG', city: 'Ushuaia',
            logo_url: logo, is_visible: true, entity_type: 'club', sport: 'rugby',
            status: 'active', visibility: 'visible', categories: [], claim_status: 'own',
        }]);
        if (error) throw new Error(`Club ${e.id}: ${error.message}`);
        if (e.base) {
            const { error: el } = await sb.from('club_derivatives').insert([{ base_club_id: e.base, derived_club_id: e.id, derivative_type: 'family' }]);
            if (el) throw new Error(`Vínculo ${e.id}: ${el.message}`);
        }
        console.log(`  + ${e.id}`);
    }

    // ── torneos ───────────────────────────────────────────────────────────────
    const { data: mod } = await sb.from('tournaments').select('*').eq('id', MODELO).single();
    if (mod?.ruleset?.rugbyModality !== 'sevens') throw new Error('El modelo no es un seven.');
    const { data: modFase } = await sb.from('tournament_phases').select('settings').eq('tournament_id', MODELO).eq('phase_type', 'group_stage').limit(1).single();

    type T = { id: string; season: string };
    async function torneo(t: (typeof spec.TORNEOS)[number]): Promise<T> {
        const { data: ya } = await sb.from('tournaments').select('id, current_season_id').eq('slug', t.slug).limit(1);
        if (ya?.[0]) {
            const { data: s } = await sb.from('tournament_seasons').select('id, settings').eq('id', ya[0].current_season_id).single();
            if ((s?.settings as { source?: string } | null)?.source !== spec.ORIGEN) throw new Error(`El slug ${t.slug} existe y no lo creó este script.`);
            console.log(`= ${t.nombre} ${ya[0].id}`);
            return { id: ya[0].id as string, season: s!.id as string };
        }
        const id = randomUUID(), season = randomUUID();
        const { error: e1 } = await sb.from('tournaments').insert([{
            id, union_id: spec.UNION_TDF, season_id: '2026', name: t.nombre, original_name: t.nombre, display_name: t.nombre, slug: t.slug,
            status: 'draft', is_active: false, is_visible: true, category: t.category, age_grade: t.ageGrade, region: 'Tierra del Fuego', gender: t.genero,
            country: mod.country, country_id: mod.country_id, country_name: mod.country_name,
            sport: mod.sport, sport_id: mod.sport_id, sport_name: mod.sport_name,
            format: 'league', ruleset: mod.ruleset, ruleset_version: mod.ruleset_version, review_status: 'approved', current_season_id: null,
        }]);
        if (e1) throw new Error(`Torneo ${t.nombre}: ${e1.message}`);
        const { error: e2 } = await sb.from('tournament_seasons').insert([{
            id: season, tournament_id: id, legacy_tournament_id: id, season_code: '2026', name: `${t.nombre} 2026`, display_name: `${t.nombre} 2026`,
            status: 'active', is_active: true, format: 'league', ruleset: mod.ruleset, start_date: spec.DIA1, end_date: spec.DIA2,
            settings: { source: spec.ORIGEN, sede: spec.SEDE, fuente: 'Planilla oficial 39º Seven del Fin del Mundo', autoAdvanceFromLabels: true },
        }]);
        if (e2) throw new Error(`Temporada ${t.nombre}: ${e2.message}`);
        const { error: e3 } = await sb.from('tournaments').update({ current_season_id: season }).eq('id', id);
        if (e3) throw new Error(`current_season_id: ${e3.message}`);
        console.log(`+ ${t.nombre} ${id}`);
        return { id, season };
    }

    async function fase(t: T, nombre: string, tipo: 'group_stage' | 'playoff', orden: number, activa: boolean, grupos: string[], extra: Record<string, unknown>) {
        const { data: ya } = await sb.from('tournament_phases').select('id').eq('season_id', t.season).eq('name', nombre).limit(1);
        let id = ya?.[0]?.id as string | undefined;
        if (!id) {
            id = randomUUID();
            const groupIds = grupos.map(() => randomUUID());
            const base = (tipo === 'group_stage' ? { ...(modFase?.settings ?? {}) } : {}) as Record<string, any>;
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
        const partidos = specs.filter((s) => s.rama === def.rama);
        const copas = partidos.filter((s) => s.fase === 'copas');
        const hayEstimulo = partidos.some((s) => s.fase === 'estimulo');
        const equipos = spec.EQUIPOS.filter((e) => e.rama === def.rama);

        const fZ = await fase(T, 'Fase de zonas', 'group_stage', 1, true, def.zonas, { teamsCount: equipos.length });
        const fC = await fase(T, 'Copas', 'playoff', 2, false, [], {
            teamsCount: def.rama === 'masc' ? 12 : equipos.length, phaseMode: 'playoff', bracketMode: 'manual',
            // Femenino = una sola copa: la página asigna las etapas por posición, así que tienen que ser las de
            // verdad (Semifinales 2, Final 1; el tercer puesto sale de las rondas). Con una etapa "Copas" de 4
            // partidos le inventaba 3 cuadros vacíos a la Final. Masc y M17 tienen varias copas: ahí no se usa.
            playoffStages: def.rama === 'fem'
                ? [{ id: 'playoff_stage_1', name: 'Semifinales', matchCount: 2, orderIndex: 1 }, { id: 'playoff_stage_2', name: 'Final', matchCount: 1, orderIndex: 2 }]
                : [{ id: 'playoff_stage_1', name: 'Copas', matchCount: copas.length, orderIndex: 1 }],
        });
        const fE = hayEstimulo ? await fase(T, 'Copa Estímulo', 'group_stage', 3, false, ['Copa Estímulo'], { teamsCount: 3 }) : null;

        // rondas de las copas (una por copa e instancia)
        const { data: rondasDb } = await sb.from('tournament_rounds').select('id, name').eq('phase_id', fC.id);
        const ronda = new Map<string, string>((rondasDb ?? []).map((r: any) => [r.name as string, r.id as string]));
        for (const [i, nombre] of spec.RONDAS[def.rama].entries()) {
            if (ronda.has(nombre)) continue;
            const id = randomUUID();
            const { error } = await sb.from('tournament_rounds').insert([{ id, phase_id: fC.id, season_id: T.season, name: nombre, order_index: i + 1, start_date: iso(spec.DIA2, '11:00'), end_date: iso(spec.DIA2, '19:00'), is_completed: false, notes: spec.ORIGEN }]);
            if (error) throw new Error(`Ronda ${nombre}: ${error.message}`);
            ronda.set(nombre, id);
        }

        // zona de cada equipo = la de su primer partido del sábado
        const zonaDe = new Map<string, string>();
        for (const p of partidos.filter((s) => s.fase === 'zonas')) { zonaDe.set(p.home!.id, p.grupo!); zonaDe.set(p.away!.id, p.grupo!); }

        // participantes: las tres tablas + asignación a la fase de zonas
        const { data: yaPart } = await sb.from('tournament_participants').select('id, club_id, season_entry_id').eq('season_id', T.season);
        const part = new Map<string, { pid: string; entry: string }>((yaPart ?? []).map((p: any) => [p.club_id as string, { pid: p.id as string, entry: p.season_entry_id as string }]));
        for (const e of equipos) {
            const zona = zonaDe.get(e.id);
            if (!zona) throw new Error(`${e.nombre} no juega ninguna zona`);
            const gid = fZ.gid.get(zona)!;
            if (!part.has(e.id)) {
                const pid = randomUUID(), entry = randomUUID();
                const { error: e1 } = await sb.from('tournament_participants').insert([{ id: pid, tournament_id: T.id, season_id: T.season, club_id: e.id, group_id: gid, name: e.nombre, short_code: e.corto, type: 'club', status: 'active', season_entry_id: null }]);
                if (e1) throw new Error(`Participante ${e.id}: ${e1.message}`);
                const { error: e2 } = await sb.from('team_season_entries').insert([{ id: entry, season_id: T.season, tournament_id: T.id, club_id: e.id, team_id: null, group_id: gid, source_participant_id: pid, status: 'active', settings: { source: spec.ORIGEN, participant_type: 'club' } }]);
                if (e2) throw new Error(`Entrada ${e.id}: ${e2.message}`);
                const { error: e3 } = await sb.from('tournament_participants').update({ season_entry_id: entry }).eq('id', pid);
                if (e3) throw new Error(`Enganche ${e.id}: ${e3.message}`);
                part.set(e.id, { pid, entry });
            }
            const { data: asig } = await sb.from('tournament_phase_participants').select('id').eq('phase_id', fZ.id).eq('participant_id', part.get(e.id)!.pid).limit(1);
            if (!asig?.length) {
                const { error } = await sb.from('tournament_phase_participants').insert([{ tournament_id: T.id, season_id: T.season, phase_id: fZ.id, participant_id: part.get(e.id)!.pid, status: 'active', group_id: gid }]);
                if (error) throw new Error(`Asignación ${e.id}: ${error.message}`);
            }
        }

        // partidos
        const { data: yaM } = await sb.from('matches').select('bracket_match_code').eq('season_id', T.season);
        const hay = new Set((yaM ?? []).map((m: any) => m.bracket_match_code as string));
        const filas: Record<string, any>[] = [];
        for (const p of partidos) {
            if (hay.has(`P${p.nro}`)) continue;
            const f = p.fase === 'zonas' ? fZ : p.fase === 'estimulo' ? fE! : fC;
            filas.push({
                id: randomUUID(), tournament_id: T.id, season_id: T.season, phase_id: f.id,
                group_id: p.grupo ? f.gid.get(p.grupo) ?? null : null,
                round_uuid: p.fase === 'copas' ? ronda.get(p.ronda) : null, round_label: p.ronda,
                bracket_match_code: `P${p.nro}`, date_time: iso(p.dia, p.hora), pitch: p.cancha, venue: spec.SEDE,
                status: 'scheduled', sport_id: 'rugby', sport: 'rugby', review_status: 'approved', auto_scheduled: false,
                home_club_id: p.home?.id ?? null, away_club_id: p.away?.id ?? null,
                home_season_entry_id: p.home ? part.get(p.home.id)!.entry : null, away_season_entry_id: p.away ? part.get(p.away.id)!.entry : null,
                is_visible: Boolean(p.home && p.away),
                home_source_label: p.hs ? spec.etiqueta(p.hs) : null, away_source_label: p.as ? spec.etiqueta(p.as) : null,
                participant_source: p.hs && p.as ? { home: p.hs, away: p.as } : null,
                referee: p.arbitro ?? null,
                home_base_points: 0, away_base_points: 0, home_bonus_points: 0, away_bonus_points: 0, points_autocalculated: true,
                live_enabled: false, lineups: { home: [], away: [] }, events: [],
            });
        }
        if (filas.length) {
            const { error } = await sb.from('matches').insert(filas);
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

    console.log('\nCargando resultados del sábado…');
    await sincronizar({ csv, escribir: true, log: (l) => console.log(l) });
}

/* ── Seguimiento ──────────────────────────────────────────────────────────── */

async function vivo() {
    const { sincronizar } = await import('@/lib/integrations/findelmundo/sync');
    const pasada = async () => {
        console.log(`\n[${new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Ushuaia' })}]`);
        try { await sincronizar({ escribir: !PLAN, log: (l) => console.log(l) }); }
        catch (e) { console.error('Falló la pasada:', e instanceof Error ? e.message : e); }
    };
    await pasada();
    if (CADA > 0) while (true) { await new Promise((r) => setTimeout(r, CADA * 1000)); await pasada(); }
}

/** Escudos oficiales que el usuario tiene en su carpeta de Recursos: ganan al generado. */
const RECURSOS = 'C:/Users/srome/OneDrive/Documentos/________S22/Recursos';
const SOBRE_DISCO = ['choique']; // logos con negro: van sobre un disco blanco
const ESCUDOS_REALES: Record<string, string> = {
    // Choiques 7: el que mandó el usuario, ya sin el fondo verde (croma).
    'choique-7s': 'C:/tmp/fdm/choique-real.png',
    'umag-m17-7s': `${RECURSOS}/ARGENTINA/1080x1080/Patagonia/SANTA CRUZ/UMAG.png`,
    'umag-femenino-7s': `${RECURSOS}/ARGENTINA/1080x1080/Patagonia/SANTA CRUZ/UMAG.png`,
    // Barbarians del Fin del Mundo (femenino): el oficial, recortado de la captura del Instagram (disco rojo).
    'barbarians-ushuaia-femenino-7s': 'C:/tmp/fdm/barbarians-real.png',
};

/** Regenera el escudo de los equipos sin escudo propio (clubes ya creados) y actualiza clubs.logo_url. */
async function escudos() {
    const spec = await import('@/lib/integrations/findelmundo/spec');
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const sharp: any = (await import('sharp')).default;
    const sb = createAdminClient();
    for (const e of spec.EQUIPOS.filter((x) => x.iniciales)) {
        const real = ESCUDOS_REALES[e.id];
        const png = real && fs.existsSync(real)
            ? await (async () => {
                const logo = await sharp(real).trim().resize(380, 380, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
                // El de Barbarians es negro sobre transparente: se pierde en el tema oscuro. Va sobre un disco blanco.
                if (!SOBRE_DISCO.some((p) => e.id.startsWith(p))) return sharp(real).trim().resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
                const disco = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><circle cx="256" cy="256" r="250" fill="#ffffff"/></svg>');
                return sharp(disco).composite([{ input: logo, gravity: 'center' }]).png().toBuffer();
            })()
            : await escudoGenerado(sharp, e.corto);
        const ruta = `logos/${e.id}/${createHash('sha256').update(png).digest('hex').slice(0, 16)}.png`;
        if (PLAN) { fs.mkdirSync('C:/tmp/fdm/escudos', { recursive: true }); fs.writeFileSync(`C:/tmp/fdm/escudos/${e.id}.png`, png); console.log('plan', e.id); continue; }
        const { error } = await sb.storage.from(BUCKET).upload(ruta, png, { contentType: 'image/png', upsert: true });
        if (error) throw new Error(`Escudo ${e.id}: ${error.message}`);
        const url = sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
        const { error: eu } = await sb.from('clubs').update({ logo_url: url }).eq('id', e.id);
        if (eu) throw new Error(`Club ${e.id}: ${eu.message}`);
        console.log('✓', e.id);
    }
}

(ESCUDOS ? escudos() : VIVO ? vivo() : alta()).catch((e) => { console.error(e); process.exit(1); });
