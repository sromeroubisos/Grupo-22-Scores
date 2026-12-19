/**
 * Seven del Plumazo 2026 (Paraná, 19/12/2026): alta de TRES torneos (rugby, rugby XXL, hockey)
 * desde el feed público del sitio oficial, y seguimiento en vivo.
 *
 *   npx tsx src/scripts/seven-del-plumazo-2026.ts                  # dry-run del alta
 *   npx tsx src/scripts/seven-del-plumazo-2026.ts --apply          # crea clubes, torneos, partidos y carga lo jugado
 *   npx tsx src/scripts/seven-del-plumazo-2026.ts --apply --publicar
 *   npx tsx src/scripts/seven-del-plumazo-2026.ts --logo           # regenera y sube el logo del torneo (--plan = solo prueba local)
 *   npx tsx src/scripts/seven-del-plumazo-2026.ts --etiquetas      # bandas de clasificación por posición
 *   npx tsx src/scripts/seven-del-plumazo-2026.ts --vivo           # una pasada de seguimiento (--plan = sin escribir)
 *   npx tsx src/scripts/seven-del-plumazo-2026.ts --vivo --cada=60 # en bucle, cada 60 s
 *
 * Retomable: no duplica clubes, torneos, participantes ni partidos. Nace en draft.
 * Los cruces nacen con su rótulo ("1º Zona 1", "Ganador P29"), ocultos hasta que el feed trae los
 * dos clubes; los completa `sincronizar` (src/lib/integrations/plumazo/sync.ts).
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
const ETIQUETAS = process.argv.includes('--etiquetas');
const CADA = Number(process.argv.find((a) => a.startsWith('--cada='))?.split('=')[1] ?? 0);

const MODELO_RUGBY = '65d4ace6-5df3-49cd-a59f-32a40777395e'; // Córdoba 7 (seven, plantel fijo)
const MODELO_HOCKEY = 'c9202ef2-8a5d-4b66-bd83-842d731f7bc4'; // hockey de campo, 3/1/0
const BUCKET = 'club-assets';
const ROSA_FUERTE = '#F097BB', NEGRO = '#1C1C1C';

const TIEBREAKERS = [
    { order: 'desc', metric: 'points', enabled: true, priority: 1 },
    { order: 'desc', metric: 'headToHead', enabled: true, priority: 2 },
    { order: 'desc', metric: 'pointsDiff', enabled: true, priority: 3 },
    { order: 'desc', metric: 'pointsFor', enabled: true, priority: 4 },
];
const COLORES_ZONA = ['#00a365', '#3b82f6', '#f97316', '#a855f7', '#ec4899', '#14b8a6', '#eab308', '#ef4444'];

/* ── Imágenes ─────────────────────────────────────────────────────────────── */

/** Escudo genérico (public/clubs/escudo-generico.png) con las iniciales del equipo en blanco. */
async function escudoGenerado(sharp: any, texto: string): Promise<Buffer> {
    const size = texto.length > 2 ? 110 : 150;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><text x="256" y="${245 + size * 0.35}" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${size}" fill="#ffffff" text-anchor="middle">${texto.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`;
    return sharp(fs.readFileSync('public/clubs/escudo-generico.png')).composite([{ input: Buffer.from(svg) }]).png({ palette: true, quality: 90 }).toBuffer();
}

/** Logo del torneo: el wordmark del Plumazo (SVG del sitio oficial, apilado) en blanco sobre el rosa de la marca. */
async function logoTorneo(sharp: any): Promise<Buffer> {
    const { HOME_URL } = await import('@/lib/integrations/plumazo/spec');
    const html = await (await fetch(HOME_URL, { cache: 'no-store' })).text();
    const m = /id="introLogo"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/.exec(html);
    if (!m) throw new Error('No encontré el logo (#introLogo) en la home del Plumazo: ¿cambió el sitio?');
    const vb = /viewBox="([^"]+)"/.exec(m[1])![1].split(/\s+/).map(Number);
    const alto = 400, ancho = Math.round((alto * vb[2]) / vb[3]);
    const svgLogo = m[1].replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" fill="#ffffff" width="${ancho}" height="${alto}"`);
    const fondo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="96" fill="${ROSA_FUERTE}"/></svg>`);
    const logo = await sharp(Buffer.from(svgLogo)).resize({ height: alto }).png().toBuffer();
    return sharp(fondo).composite([{ input: logo, gravity: 'center' }]).png().toBuffer();
}

async function subir(sb: any, ruta: string, png: Buffer): Promise<string> {
    const { error } = await sb.storage.from(BUCKET).upload(ruta, png, { contentType: 'image/png', upsert: true });
    if (error) throw new Error(`Subida ${ruta}: ${error.message}`);
    return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl as string;
}

async function subirLogo(sb: any, sharp: any): Promise<string> {
    const png = await logoTorneo(sharp);
    if (PLAN) { fs.mkdirSync('C:/tmp/plumazo', { recursive: true }); fs.writeFileSync('C:/tmp/plumazo/logo-torneo.png', png); console.log('logo de prueba en C:/tmp/plumazo/logo-torneo.png (no se subió)'); return ''; }
    return subir(sb, `torneos/seven-del-plumazo-2026/${createHash('sha256').update(png).digest('hex').slice(0, 16)}.png`, png);
}

/* ── Alta ─────────────────────────────────────────────────────────────────── */

async function alta() {
    const spec = await import('@/lib/integrations/plumazo/spec');
    const { sincronizar } = await import('@/lib/integrations/plumazo/sync');
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const sharp: any = (await import('sharp')).default;
    const sb = createAdminClient();

    const feed = await spec.bajarFeed();
    console.log(`Feed: ${feed.partidos.length} partidos, ${feed.zonas.length} zonas, ${feed.cruces.length} cruces (modo ${feed.modo}, actualizado ${feed.actualizado})`);

    // ── clubes ────────────────────────────────────────────────────────────────
    const ids = [...new Set(spec.EQUIPOS.flatMap((e) => [e.club, e.base].filter(Boolean) as string[]))];
    const { data: clubsDb } = await sb.from('clubs').select('id, name, short_name, logo_url, city, sport').in('id', ids);
    const club = new Map<string, any>((clubsDb ?? []).map((c: any) => [c.id as string, c]));
    const faltan = spec.EQUIPOS.filter((e) => !e.crear && !club.has(e.club)).map((e) => e.club);
    const faltanBases = spec.EQUIPOS.filter((e) => e.base && !club.has(e.base)).map((e) => e.base!);
    if (faltan.length || faltanBases.length) throw new Error(`No existen los clubes: ${[...faltan, ...faltanBases].join(', ')}`);

    // todo equipo del feed tiene que estar en la lista (si no, el sync lo trataría como un rótulo)
    for (const def of spec.TORNEOS) {
        const nombres = new Set(feed.zonas.filter((z) => z.rama === def.feedRama && z.competencia === def.feedCompetencia).flatMap((z) => z.puestos.map((p) => p.equipo)));
        const sin = [...nombres].filter((n) => !spec.equipoDe(def.rama, n));
        if (sin.length) throw new Error(`${def.nombre}: equipos del feed sin mapear: ${sin.join(', ')}`);
    }

    console.log('\nClubes:');
    for (const e of spec.EQUIPOS) {
        const hay = club.has(e.club);
        const estado = !e.crear ? `existe → ${club.get(e.club).name}${club.get(e.club).logo_url ? '' : ' (sin escudo)'}` : hay ? 'ya creado' : e.base ? `se crea · escudo de ${e.base}` : 'se crea · escudo generado';
        console.log(`  ${e.rama.padEnd(6)} ${e.nombre.padEnd(24)} ${e.club.padEnd(46)} ${estado}`);
    }
    if (!APPLY) { console.log('\nDry-run: no se escribió nada. Repetí con --apply.'); return; }

    for (const e of spec.EQUIPOS) {
        if (!e.crear || club.has(e.club)) continue;
        const b = e.base ? club.get(e.base) : null;
        const logo = b ? (b.logo_url as string | null) : await subir(sb, `logos/${e.club}/${createHash('sha256').update(e.iniciales ?? e.nombre).digest('hex').slice(0, 16)}.png`, await escudoGenerado(sharp, e.iniciales ?? e.nombre.slice(0, 2).toUpperCase()));
        const row = {
            id: e.club, slug: e.club, name: e.nombreClub ?? (b && e.sufijo ? `${b.name} ${e.sufijo}` : e.nombre), short_name: b && e.sufijo ? (b.short_name ?? b.name) : e.nombre, country: 'ARG', city: b?.city ?? null,
            logo_url: logo, is_visible: true, entity_type: 'club', sport: e.rama === 'hockey' ? 'field-hockey' : 'rugby',
            status: 'active', visibility: 'visible', categories: [], claim_status: 'own',
        };
        const { error } = await sb.from('clubs').insert([row]);
        if (error) throw new Error(`Club ${e.club}: ${error.message}`);
        if (e.base) {
            const { error: el } = await sb.from('club_derivatives').insert([{ base_club_id: e.base, derived_club_id: e.club, derivative_type: 'family' }]);
            if (el) throw new Error(`Vínculo ${e.club}: ${el.message}`);
        }
        club.set(e.club, row);
        console.log(`  + ${e.club}`);
    }

    // ── logo del torneo ───────────────────────────────────────────────────────
    const logoUrl = await subirLogo(sb, sharp);
    console.log(`\nLogo del torneo: ${logoUrl}`);

    // ── torneos ───────────────────────────────────────────────────────────────
    const { data: modR } = await sb.from('tournaments').select('*').eq('id', MODELO_RUGBY).single();
    if (modR?.ruleset?.rugbyModality !== 'sevens') throw new Error('El modelo de rugby no es un seven.');
    const { data: modH } = await sb.from('tournaments').select('*').eq('id', MODELO_HOCKEY).single();
    if (!modH) throw new Error('No encontré el torneo modelo de hockey.');
    const { data: modFaseR } = await sb.from('tournament_phases').select('settings').eq('tournament_id', MODELO_RUGBY).eq('phase_type', 'group_stage').limit(1).single();
    const { data: modFaseH } = await sb.from('tournament_phases').select('settings').eq('tournament_id', MODELO_HOCKEY).limit(1).single();

    type T = { id: string; season: string };
    async function torneo(def: (typeof spec.TORNEOS)[number], mod: any): Promise<T> {
        const { data: ya } = await sb.from('tournaments').select('id, current_season_id').eq('slug', def.slug).limit(1);
        if (ya?.[0]) {
            const { data: s } = await sb.from('tournament_seasons').select('id, settings').eq('id', ya[0].current_season_id).single();
            if ((s?.settings as { source?: string } | null)?.source !== spec.ORIGEN) throw new Error(`El slug ${def.slug} existe y no lo creó este script.`);
            await sb.from('tournaments').update({ logo_url: logoUrl, primary_color: ROSA_FUERTE, secondary_color: NEGRO }).eq('id', ya[0].id);
            console.log(`= ${def.nombre} ${ya[0].id}`);
            return { id: ya[0].id as string, season: s!.id as string };
        }
        const id = randomUUID(), season = randomUUID();
        const { error: e1 } = await sb.from('tournaments').insert([{
            id, union_id: def.sport === 'rugby' ? spec.UNION_ER : null, season_id: '2026', name: def.nombre, original_name: def.nombre, display_name: def.nombre, slug: def.slug,
            status: 'draft', is_active: false, is_visible: true, category: def.category, age_grade: def.ageGrade, region: 'Entre Ríos',
            gender: def.sport === 'rugby' ? 'masculino' : null,
            country: mod.country, country_id: mod.country_id, country_name: mod.country_name,
            sport: mod.sport, sport_id: mod.sport_id, sport_name: mod.sport_name,
            format: 'league', ruleset: mod.ruleset, ruleset_version: mod.ruleset_version, review_status: 'approved', current_season_id: null,
            logo_url: logoUrl, primary_color: ROSA_FUERTE, secondary_color: NEGRO,
        }]);
        if (e1) throw new Error(`Torneo ${def.nombre}: ${e1.message}`);
        const { error: e2 } = await sb.from('tournament_seasons').insert([{
            id: season, tournament_id: id, legacy_tournament_id: id, season_code: '2026', name: `${def.nombre} 2026`, display_name: `${def.nombre} 2026`,
            status: 'active', is_active: true, format: 'league', ruleset: mod.ruleset, start_date: spec.DIA, end_date: spec.DIA,
            settings: { source: spec.ORIGEN, sede: spec.SEDE, fuente: 'Feed oficial sevendelplumazo.ar', autoAdvanceFromLabels: false },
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
        const hockey = def.sport === 'field-hockey';
        const T = await torneo(def, hockey ? modH : modR);
        const partidos = feed.partidos.filter((p) => spec.delTorneo(def, p));
        const zonasFeed = feed.zonas.filter((z) => z.rama === def.feedRama && z.competencia === def.feedCompetencia);
        const equipos = spec.EQUIPOS.filter((e) => e.rama === def.rama);
        const nombresZona = zonasFeed.map((z) => def.zonaNombre(z.zona)).sort();
        const cruces = new Map(feed.cruces.map((c) => [c.id, c]));

        const fZ = await fase(T, (hockey ? modFaseH : modFaseR)?.settings ?? {}, 'Fase de zonas', 'group_stage', 1, true, nombresZona, { teamsCount: equipos.length });
        const copas = partidos.filter((p) => spec.leerInstancia(p.instancia)?.tipo === 'copa');
        const fC = await fase(T, {}, 'Copas', 'playoff', 2, false, [], {
            teamsCount: equipos.length, phaseMode: 'playoff', bracketMode: 'manual',
            playoffStages: [{ id: 'playoff_stage_1', name: 'Copas', matchCount: copas.length, orderIndex: 1 }],
        });

        // rondas de las copas (una por copa y etapa)
        const { data: rondasDb } = await sb.from('tournament_rounds').select('id, name').eq('phase_id', fC.id);
        const ronda = new Map<string, string>((rondasDb ?? []).map((r: any) => [r.name as string, r.id as string]));
        for (const [i, nombre] of spec.rondasDe(def, partidos).entries()) {
            if (ronda.has(nombre)) continue;
            const id = randomUUID();
            const { error } = await sb.from('tournament_rounds').insert([{ id, phase_id: fC.id, season_id: T.season, name: nombre, order_index: i + 1, start_date: spec.iso(spec.DIA, '14:00'), end_date: spec.iso(spec.DIA, '19:00'), is_completed: false, notes: spec.ORIGEN }]);
            if (error) throw new Error(`Ronda ${nombre}: ${error.message}`);
            ronda.set(nombre, id);
        }

        // zona de cada equipo = la que dice el feed
        const zonaDe = new Map<string, string>();
        for (const z of zonasFeed) for (const pu of z.puestos) zonaDe.set(spec.equipoDe(def.rama, pu.equipo)!.club, def.zonaNombre(z.zona));

        // participantes: las tres tablas + asignación a la fase de zonas
        const { data: yaPart } = await sb.from('tournament_participants').select('id, club_id, season_entry_id').eq('season_id', T.season);
        const part = new Map<string, { pid: string; entry: string }>((yaPart ?? []).map((p: any) => [p.club_id as string, { pid: p.id as string, entry: p.season_entry_id as string }]));
        for (const e of equipos) {
            const zona = zonaDe.get(e.club);
            if (!zona) throw new Error(`${e.nombre} no figura en ninguna zona del feed`);
            const gid = fZ.gid.get(zona)!;
            if (!part.has(e.club)) {
                const pid = randomUUID(), entry = randomUUID();
                const { error: e1 } = await sb.from('tournament_participants').insert([{ id: pid, tournament_id: T.id, season_id: T.season, club_id: e.club, group_id: gid, name: e.nombre, short_code: e.nombre.slice(0, 12), type: 'club', status: 'active', season_entry_id: null }]);
                if (e1) throw new Error(`Participante ${e.club}: ${e1.message}`);
                const { error: e2 } = await sb.from('team_season_entries').insert([{ id: entry, season_id: T.season, tournament_id: T.id, club_id: e.club, team_id: null, group_id: gid, source_participant_id: pid, status: 'active', settings: { source: spec.ORIGEN, participant_type: 'club' } }]);
                if (e2) throw new Error(`Entrada ${e.club}: ${e2.message}`);
                const { error: e3 } = await sb.from('tournament_participants').update({ season_entry_id: entry }).eq('id', pid);
                if (e3) throw new Error(`Enganche ${e.club}: ${e3.message}`);
                part.set(e.club, { pid, entry });
            }
            const { data: asig } = await sb.from('tournament_phase_participants').select('id').eq('phase_id', fZ.id).eq('participant_id', part.get(e.club)!.pid).limit(1);
            if (!asig?.length) {
                const { error } = await sb.from('tournament_phase_participants').insert([{ tournament_id: T.id, season_id: T.season, phase_id: fZ.id, participant_id: part.get(e.club)!.pid, status: 'active', group_id: gid }]);
                if (error) throw new Error(`Asignación ${e.club}: ${error.message}`);
            }
        }

        // partidos
        const { data: yaM } = await sb.from('matches').select('bracket_match_code').eq('season_id', T.season);
        const hay = new Set((yaM ?? []).map((m: any) => m.bracket_match_code as string));
        const filas: Record<string, any>[] = [];
        for (const p of partidos) {
            const code = spec.codigoDe(def, p.numero);
            if (hay.has(code)) continue;
            const inst = spec.leerInstancia(p.instancia);
            if (!inst) throw new Error(`${code}: instancia desconocida "${p.instancia}"`);
            const f = inst.tipo === 'zona' ? fZ : fC;
            const e1 = spec.equipoDe(def.rama, p.equipo1), e2 = spec.equipoDe(def.rama, p.equipo2);
            const c = cruces.get(p.id);
            const nombreRonda = inst.tipo === 'copa' ? spec.rondaNombre(def.rama, inst.copa, inst.etapa) : null;
            filas.push({
                id: randomUUID(), tournament_id: T.id, season_id: T.season, phase_id: f.id,
                group_id: inst.tipo === 'zona' ? f.gid.get(def.zonaNombre(inst.zona)) ?? null : null,
                round_uuid: nombreRonda ? ronda.get(nombreRonda) : null, round_label: nombreRonda ?? def.zonaNombre(inst.tipo === 'zona' ? inst.zona : ''),
                bracket_match_code: code, date_time: spec.iso(p.fecha, p.hora), pitch: `${p.rama === 'Hockey' ? 'H' : 'R'}${p.cancha}`, venue: spec.SEDE,
                status: 'scheduled', sport_id: def.sport, sport: def.sport, review_status: 'approved', auto_scheduled: false,
                home_club_id: e1?.club ?? null, away_club_id: e2?.club ?? null,
                home_season_entry_id: e1 ? part.get(e1.club)!.entry : null, away_season_entry_id: e2 ? part.get(e2.club)!.entry : null,
                is_visible: Boolean(e1 && e2),
                home_source_label: c ? spec.etiqueta(c.puesto1) : null, away_source_label: c ? spec.etiqueta(c.puesto2) : null,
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

    console.log('\nCargando lo jugado…');
    await sincronizar({ feed, escribir: true, log: (l) => console.log(l) });
}

/* ── Etiquetas de clasificación (banda de color por posición) ─────────────── */

async function etiquetas() {
    const spec = await import('@/lib/integrations/plumazo/spec');
    const { createAdminClient } = await import('@/lib/supabase/admin');
    const sb = createAdminClient();
    const ORO = '#f59e0b', PLATA = '#94a3b8', BRONCE = '#b45309';
    for (const def of spec.TORNEOS) {
        const { data: t } = await sb.from('tournaments').select('id, current_season_id').eq('slug', def.slug).maybeSingle();
        if (!t) { console.log(`${def.nombre}: no existe`); continue; }
        const { data: fase } = await sb.from('tournament_phases').select('id, settings').eq('season_id', t.current_season_id).eq('name', 'Fase de zonas').single();
        const defs = def.rama === 'hockey'
            ? [{ pos: 1, nombre: 'Copa Oro', color: ORO }, { pos: 2, nombre: 'Copa Plata', color: PLATA }]
            : [{ pos: 1, nombre: 'Copa de Oro', color: ORO }, { pos: 2, nombre: 'Copa de Plata', color: PLATA }, { pos: 3, nombre: 'Copa de Bronce', color: BRONCE }];
        const { data: yaT } = await sb.from('team_labels').select('id').eq('phase_id', fase!.id).limit(1);
        if (yaT?.length) { console.log(`= ${def.nombre}: ya tiene etiquetas`); continue; }
        const labels: any[] = [];
        for (const d of defs) {
            const id = randomUUID();
            const { error } = await sb.from('ui_labels').insert([{ id, name: d.nombre, color: d.color, scope: 'standings' }]);
            if (error) throw new Error(`ui_label ${d.nombre}: ${error.message}`);
            const { error: e2 } = await sb.from('team_labels').insert([{ label_id: id, tournament_id: t.id, phase_id: fase!.id, group_id: null, club_id: null, position: d.pos }]);
            if (e2) throw new Error(`team_label ${d.nombre}: ${e2.message}`);
            labels.push({ id, name: d.nombre, color: d.color, colorMode: 'manual' });
        }
        const settings = { ...(fase!.settings as Record<string, any>) };
        settings.groupLabels = [...(settings.groupLabels ?? []), ...labels];
        await sb.from('tournament_phases').update({ settings }).eq('id', fase!.id);
        console.log(`✓ ${def.nombre}: ${defs.map((d) => d.nombre).join(', ')}`);
    }
}

/* ── Seguimiento ──────────────────────────────────────────────────────────── */

async function vivo() {
    const { sincronizar } = await import('@/lib/integrations/plumazo/sync');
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
    const spec = await import('@/lib/integrations/plumazo/spec');
    for (const def of spec.TORNEOS) {
        const { error } = await sb.from('tournaments').update({ logo_url: url, primary_color: ROSA_FUERTE, secondary_color: NEGRO }).eq('slug', def.slug);
        console.log(error ? `✗ ${def.slug}: ${error.message}` : `✓ ${def.slug}`);
    }
}

(LOGO ? soloLogo() : ETIQUETAS ? etiquetas() : VIVO ? vivo() : alta()).catch((e) => { console.error(e); process.exit(1); });
