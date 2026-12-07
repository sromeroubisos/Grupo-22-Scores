/**
 * FRANCIA (rugby XIII): el Super XIII desde ffr13.fr, la web de la Federacion
 * Francesa de Rugby a XIII (WordPress; robots.txt solo cierra `/wp-*`).
 *
 * Medido el 2026-12-07: `/competitions/elite1/` trae la temporada entera en un
 * JSON embebido (`var jsonContent = {<id de fecha>: [partidos]}`) con fecha,
 * hora, fecha de reprogramacion (`dt_report`), clubes y resultado, mas la tabla
 * oficial en `<table class="ranking">`. FlashScore lo publicaba como
 * "FRANCE: Elite 1".
 *
 * El JSON trae tambien datos de contacto de cada club: no se leen ni se guardan.
 * Solo salen de ahi los campos del partido.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, decodeHtml, escudoDe, intOf, parseClock, teamId, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

export const FFR13_URL = 'https://www.ffr13.fr/competitions/elite1/';
const SOURCE = 'ffr13';
const SLUG = 'super-xiii-francia';
const LOGOS = 'https://licences.ffr13.fr/uploads/';

/** Siglas que van en mayusculas; el resto, nombre propio. */
const SIGLAS = new Set(['XIII', 'RL', 'FC', 'SO', 'RC', 'AS', 'US', 'SC', 'XV']);
const MINUSCULAS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et']);

/** "LE XIII BAROUDEUR DE PIA" → "Le XIII Baroudeur de Pia"; "ST ESTEVE XIII CATALAN" → "St Esteve XIII Catalan". */
export function prettyFfr13Name(value: string): string {
    return decodeHtml(value).trim().replace(/\s+/g, ' ').split(' ').filter(Boolean).map((w, i) => {
        const up = w.toUpperCase();
        if (SIGLAS.has(up)) return up;
        const low = w.toLowerCase();
        if (i > 0 && MINUSCULAS.has(low)) return low;
        return low.replace(/(^|[-'])(\p{L})/gu, (_, sep, c) => sep + c.toUpperCase());
    }).join(' ');
}

/** El objeto JSON que empieza en `start`, respetando las cadenas. */
function jsonDesde(text: string, start: number): unknown {
    if (start < 0) return null;
    let nivel = 0;
    let enCadena = false;
    for (let i = start; i < text.length; i++) {
        const c = text[i];
        if (enCadena) {
            if (c === '\\') i++;
            else if (c === '"') enCadena = false;
            continue;
        }
        if (c === '"') enCadena = true;
        else if (c === '{' || c === '[') nivel++;
        else if (c === '}' || c === ']') {
            nivel--;
            if (nivel === 0) {
                try {
                    return JSON.parse(text.slice(start, i + 1));
                } catch {
                    return null;
                }
            }
        }
    }
    return null;
}

interface Ffr13Partido {
    id?: number;
    dt_rencontre?: string | null;
    time_rencontre?: string | null;
    dt_report?: string | null;
    lb_club_domicile?: string | null;
    lb_club_visiteur?: string | null;
    club_domicile_photo?: string | null;
    club_visiteur_photo?: string | null;
    resultat_domicile?: number | null;
    resultat_visiteur?: number | null;
    num_journee?: string | null;
    equipe_domicile?: { lb_equipe?: string | null } | null;
    equipe_visiteur?: { lb_equipe?: string | null } | null;
}

export interface Ffr13Parse {
    matches: OfficialMatch[];
    /** El nombre del equipo en la tabla ("GRIZZLIES - XIII LIMOUXIN") → el del club ("XIII Limouxin"). */
    names: Map<string, string>;
}

const logoDe = (foto: string | null | undefined) => (foto ? `${LOGOS}${encodeURIComponent(foto)}` : undefined);

export function parseFfr13Matches(html: string, league: WrLeagueDef, nowMs: number): Ffr13Parse {
    const names = new Map<string, string>();
    const marca = html.indexOf('var jsonContent');
    if (marca < 0) return { matches: [], names };
    const datos = jsonDesde(html, html.indexOf('{', marca)) as Record<string, Ffr13Partido[]> | null;
    const matches: OfficialMatch[] = [];
    for (const lista of Object.values(datos ?? {})) {
        for (const p of Array.isArray(lista) ? lista : []) {
            const dia = String(p.dt_report || p.dt_rencontre || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
            const local = prettyFfr13Name(p.lb_club_domicile ?? '');
            const visita = prettyFfr13Name(p.lb_club_visiteur ?? '');
            if (!p.id || !dia || !local || !visita) continue;
            if (p.equipe_domicile?.lb_equipe) names.set(p.equipe_domicile.lb_equipe.trim().toUpperCase(), local);
            if (p.equipe_visiteur?.lb_equipe) names.set(p.equipe_visiteur.lb_equipe.trim().toUpperCase(), visita);
            const hora = parseClock(p.time_rencontre) ?? [15, 0];
            const kickoff = zonedToUtcMs(+dia[1], +dia[2], +dia[3], hora[0], hora[1], 'Europe/Paris');
            const m = buildMatch(
                league, SOURCE, String(p.id), kickoff,
                { name: local, logo: logoDe(p.club_domicile_photo), score: intOf(p.resultat_domicile) },
                { name: visita, logo: logoDe(p.club_visiteur_photo), score: intOf(p.resultat_visiteur) },
                p.num_journee ? `Fecha ${p.num_journee}` : null, nowMs
            );
            if (m) matches.push(m);
        }
    }
    return { matches, names };
}

export function parseFfr13Table(html: string, names: ReadonlyMap<string, string>): OfficialTableRow[] {
    const tabla = html.match(/<table class="ranking">([\s\S]*?)<\/table>/)?.[1];
    if (!tabla) return [];
    const filas: OfficialTableRow[] = [];
    for (const tr of tabla.matchAll(/<tr class="rank-line">([\s\S]*?)<\/tr>/g)) {
        const celda = (c: string) => textOf(tr[1].match(new RegExp(`<td class="${c}">([\\s\\S]*?)</td>`))?.[1] ?? '');
        const n = (c: string) => intOf(celda(c)) ?? 0;
        const crudo = celda('team');
        const posicion = intOf(celda('rank'));
        if (!crudo || posicion === null) continue;
        const logo = decodeHtml(tr[1].match(/data-oi="([^"]+)"/)?.[1] ?? '');
        const nombre = names.get(crudo.toUpperCase()) ?? prettyFfr13Name(crudo);
        filas.push({
            position: posicion,
            name: nombre,
            logo: escudoDe(teamId(SOURCE, nombre), logo ? encodeURI(logo) : ''),
            played: n('played'), won: n('win'), drawn: n('draw'), lost: n('lost'),
            pointsFor: n('pp'), pointsAgainst: n('pc'),
            // El XIII da un solo punto bonus (PB): va como bonus ofensivo.
            tryBonus: n('bonus'), losingBonus: null, points: n('points'),
        });
    }
    return filas;
}

export async function fetchFranceXiii(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const html = await get(FFR13_URL);
    if (!/Super XIII/i.test(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '')) {
        throw new Error('la pagina no es la del Super XIII');
    }
    const { matches, names } = parseFfr13Matches(html, wrLeagueBySlug(SLUG)!, nowMs);
    const tabla = parseFfr13Table(html, names);
    return { matches, tables: tabla.length ? { [SLUG]: tabla } : {} };
}
