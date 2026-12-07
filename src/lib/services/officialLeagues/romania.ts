/**
 * RUMANIA: rugbyromania.ro, la web de la federacion (WordPress; robots.txt
 * permite todo).
 *
 * Medido el 2026-12-07: "Program si rezultate" de la Liga de Rugby Kaufland es
 * una `table.frr` por fase con una fila por partido: fecha ("28.03.2026", a
 * veces con "ora 11:00"), estadio, "Local – Visitante", marcador "12-71" y el
 * numero de partido en `?im=`. La temporada es el ano calendario.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, intOf, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch,
} from './common.ts';

export const ROMANIA_URL = 'https://rugbyromania.ro/liga-nationala-de-rugby/liga-nationala-de-rugby-program-si-rezultate/';
const SOURCE = 'frr';
const SLUG = 'liga-rumania';

function rotuloDeFase(titulo: string): string | null {
    const t = titulo.trim();
    const etapa = t.match(/^ETAPA\s+(\d+)/i);
    if (etapa) return `Fecha ${etapa[1]}`;
    if (/semifinal/i.test(t)) return 'Semifinal';
    if (/baraj/i.test(t)) return 'Promoción';
    if (/finala|final/i.test(t)) return 'Final';
    return t ? t.charAt(0) + t.slice(1).toLowerCase() : null;
}

export function parseRomaniaMatches(html: string, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const salida: OfficialMatch[] = [];
    const marcas = [...html.matchAll(/<h3 class="titlu_etapa">([\s\S]*?)<\/h3>|<tr class="tr_cu_link" data-href="[^"]*im=(\d+)"[^>]*>([\s\S]*?)<\/tr>/g)];
    let ronda: string | null = null;
    for (const marca of marcas) {
        if (marca[1] !== undefined) {
            ronda = rotuloDeFase(textOf(marca[1]));
            continue;
        }
        const celdas = [...marca[3].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => textOf(c[1]));
        const fecha = celdas[0]?.match(/(\d{2})\.(\d{2})\.(\d{4})/);
        const hora = celdas[0]?.match(/ora\s+(\d{1,2})[:.](\d{2})/i);
        const equipos = celdas.find((c) => /\s[–-]\s/.test(c) && !/^\d/.test(c))?.split(/\s+[–-]\s+/);
        if (!fecha || !equipos || equipos.length !== 2) continue;
        const marcador = celdas.map((c) => c.match(/^(\d+)\s*-\s*(\d+)$/)).find(Boolean);
        const kickoff = zonedToUtcMs(+fecha[3], +fecha[2], +fecha[1], hora ? +hora[1] : 12, hora ? +hora[2] : 0, 'Europe/Bucharest');
        const m = buildMatch(
            league, SOURCE, marca[2], kickoff,
            { name: equipos[0].trim(), score: marcador ? intOf(marcador[1]) : null },
            { name: equipos[1].trim(), score: marcador ? intOf(marcador[2]) : null },
            ronda, nowMs
        );
        if (m) salida.push(m);
    }
    return salida;
}

export async function fetchRomania(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    return { matches: parseRomaniaMatches(await get(ROMANIA_URL), wrLeagueBySlug(SLUG)!, nowMs), tables: {} };
}
