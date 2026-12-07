/**
 * GEORGIA: el JSON detras de rugby.ge (`api.uilibrary.it.com/api/tournaments`),
 * la web de la Union Georgiana. Sin clave; el dominio no tiene robots.txt.
 *
 * Medido el 2026-12-07: un pedido trae los torneos activos con sus fechas,
 * partidos y la tabla oficial (con los bonus). Los nombres vienen en georgiano
 * (el campo en ingles esta vacio) y se transliteran con el sistema nacional;
 * las fechas no traen ano ("25/09", o "24-25/04" si el dia no esta fijado) y
 * los partidos sin jugar vienen 0-0 y sin hora. La hora es la de Tbilisi.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, intOf, parseClock, romanToInt, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

export const GEORGIA_URL = 'https://api.uilibrary.it.com/api/tournaments';
const SOURCE = 'gru';
const SLUG = 'didi-10';

const LETRAS: Record<string, string> = {
    'ა': 'a', 'ბ': 'b', 'გ': 'g', 'დ': 'd', 'ე': 'e', 'ვ': 'v', 'ზ': 'z', 'თ': 't', 'ი': 'i',
    'კ': 'k', 'ლ': 'l', 'მ': 'm', 'ნ': 'n', 'ო': 'o', 'პ': 'p', 'ჟ': 'zh', 'რ': 'r', 'ს': 's',
    'ტ': 't', 'უ': 'u', 'ფ': 'p', 'ქ': 'k', 'ღ': 'gh', 'ყ': 'q', 'შ': 'sh', 'ჩ': 'ch', 'ც': 'ts',
    'ძ': 'dz', 'წ': 'ts', 'ჭ': 'ch', 'ხ': 'kh', 'ჯ': 'j', 'ჰ': 'h',
};

/** "ხვამლი თბილისი" → "Khvamli Tbilisi". */
export function transliterateGeorgian(value: string): string {
    const latino = [...value.trim()].map((c) => LETRAS[c] ?? c).join('');
    return latino.split(/\s+/).filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | null => (v && typeof v === 'object' ? (v as Obj) : null);
const nombre = (v: unknown) => {
    const n = obj(obj(v)?.name);
    const ingles = String(n?.eng ?? '').trim();
    return ingles || transliterateGeorgian(String(n?.geo ?? ''));
};

function rotuloDeRonda(titulo: string): string | null {
    const fecha = titulo.match(/^([IVXLC]+)\s/);
    if (fecha) {
        const n = romanToInt(fecha[1]);
        if (n) return `Fecha ${n}`;
    }
    if (/^1\/2/.test(titulo)) return 'Semifinales';
    if (/^1\/4/.test(titulo)) return 'Cuartos de final';
    if (/ფინალ/.test(titulo)) return 'Final';
    return null;
}

export function findDidi10(json: unknown): Obj | null {
    const torneos = Array.isArray(json) ? json.map(obj) : [];
    return torneos.find((t) => /didi\s*10/i.test(String(obj(t?.title)?.eng ?? '')) || /დიდი 10/.test(String(obj(t?.title)?.geo ?? ''))) ?? null;
}

export function parseGeorgiaMatches(torneo: Obj, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const temporada = String(torneo.season ?? '').match(/^(\d{4})/);
    if (!temporada) return [];
    const inicio = +temporada[1];
    const salida: OfficialMatch[] = [];
    for (const r of Array.isArray(torneo.rounds) ? torneo.rounds : []) {
        const ronda = obj(r);
        const rotulo = rotuloDeRonda(String(obj(ronda?.title)?.geo ?? ''));
        for (const crudo of Array.isArray(ronda?.matches) ? ronda!.matches as unknown[] : []) {
            const p = obj(crudo);
            if (!p) continue;
            const local = nombre(p.host);
            const visita = nombre(p.guest);
            if (!local || !visita || local.startsWith('#') || visita.startsWith('#')) continue;
            const fecha = String(p.date ?? '').match(/(\d{1,2})\/(\d{1,2})\s*$/);
            if (!fecha) continue;
            const mes = +fecha[2];
            const anio = mes >= 7 ? inicio : inicio + 1;
            const dia = +String(p.date).match(/^(\d{1,2})/)![1];
            const hora = parseClock(String(p.time ?? '')) ?? [15, 0];
            const kickoff = zonedToUtcMs(anio, mes, dia, hora[0], hora[1], 'Asia/Tbilisi');
            const h = intOf(p.hostScore);
            const g = intOf(p.guestScore);
            // Sin jugar: 0-0. Un 0-0 real con hora y en el pasado no existe en el rugby de primera.
            const jugado = kickoff < nowMs && h !== null && g !== null && h + g > 0;
            const m = buildMatch(
                league, SOURCE, String(p.id ?? `${anio}${mes}${dia}-${local}-${visita}`), kickoff,
                { name: local, score: jugado ? h : null },
                { name: visita, score: jugado ? g : null },
                rotulo, nowMs
            );
            if (m) salida.push(m);
        }
    }
    return salida;
}

export function parseGeorgiaTable(torneo: Obj): OfficialTableRow[] {
    const filas = Array.isArray(torneo.standings) ? torneo.standings.map(obj).filter((f): f is Obj => !!f) : [];
    const n = (v: unknown) => intOf(v) ?? 0;
    return filas
        .map((f) => ({
            position: 0,
            name: nombre(f.team),
            logo: '',
            played: n(f.played), won: n(f.won), drawn: n(f.drawn), lost: n(f.lost),
            pointsFor: n(f.pointsFor), pointsAgainst: n(f.pointsAgainst),
            tryBonus: n(f.bonusPremium), losingBonus: n(f.bonusConsolation),
            points: n(f.totalPoints),
        }))
        .sort((a, b) => b.points - a.points || (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst))
        .map((f, i) => ({ ...f, position: i + 1 }));
}

export async function fetchGeorgia(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const torneo = findDidi10(JSON.parse(await get(GEORGIA_URL)));
    if (!torneo) throw new Error('el Didi 10 no esta entre los torneos activos');
    const tabla = parseGeorgiaTable(torneo);
    return { matches: parseGeorgiaMatches(torneo, wrLeagueBySlug(SLUG)!, nowMs), tables: tabla.length ? { [SLUG]: tabla } : {} };
}
