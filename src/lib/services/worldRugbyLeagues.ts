/**
 * LIGAS DE CLUBES DESDE LA API DE WORLD RUGBY (2026-12-06).
 *
 * FlashScore se deja de pagar. Para varias ligas que solo venian de ahi, la API
 * publica de World Rugby (Pulselive, la misma que ya usan el U20 Challenger y el
 * circuito SVNS) publica el calendario y los resultados: Serie A Elite y Coppa
 * Italia, el Championship ingles, la Premiership Cup, el Heartland neozelandes,
 * el Super Rugby AUS y otras. Es la fuente oficial del rugby mundial, sin clave.
 *
 * ── LO QUE LA FUENTE TRAE Y LO QUE NO ───────────────────────────────────────
 * Medido el 2026-12-06 sobre 19 eventos: fecha, hora, sede, equipos y marcador,
 * completos (Serie A Elite: 20 de 20 jugados con resultado). Lo que NO trae en
 * las ligas de clubes: tabla oficial (`/standings` vuelve con `tables: []`),
 * fecha o ronda (`eventPhase: null`) y, salvo la Farah Palmer Cup, cronologia —
 * o sea, los tries. Sin tries no hay bonus ofensivo: la tabla que se arma aca es
 * CALCULADA (4 el triunfo, 2 el empate, 1 por perder por 7 o menos) y lo dice.
 *
 * ── POR QUE UN REGISTRO Y NO LOS IDS ────────────────────────────────────────
 * World Rugby abre un evento nuevo por temporada ("Serie A Elite 2027"), con id
 * nuevo. El registro empareja por el ROTULO, asi que la temporada que viene
 * entra sola, sin tocar codigo.
 */

import type { MatchStatus } from '@/types/match';
import { WR_MATCH_ID_PREFIX, classifyWrStatus, wrPhaseLabel } from './worldRugbyEventParser.ts';
import { RUGBYPASS_ZONE_COLORS, type RugbyPassZoneKind } from './rugbyPassCatalog.ts';

export const WR_LEAGUE_TOURNAMENT_PREFIX = 'wr-liga-';
export const WR_LEAGUE_LOGO = '/competiciones/world-rugby.png';

export interface WrLeagueDef {
    /** El torneo en la BBC, que completa lo que World Rugby deja sin cerrar (`bbcRugbyResults.ts`). */
    bbcTournament?: string;
    /** Va en `wr-liga-<slug>`, que es la URL del torneo. */
    slug: string;
    name: string;
    /** `country_name` de la cache, en castellano. */
    country: string;
    /**
     * El rotulo del evento en World Rugby, sin el ano. `null` para las ligas
     * que NO salen de World Rugby sino de la web oficial de su federacion
     * (`officialLeagues/`, cron `ligas-oficiales-sync`): usan el mismo
     * registro para heredar la ficha de torneo, la tabla y el apagado de la
     * copia de FlashScore.
     */
    label: RegExp | null;
    /** De donde salen los datos, si no es World Rugby. Va en la nota de la tabla. */
    source?: { name: string; url: string };
    /**
     * Logo del torneo, siempre local (`public/competiciones/`, originales y variantes
     * en Recursos/COMPETICIONES): el propio (`liga-<slug>.png`) o, si la liga no
     * tiene, el de su federacion (`fed-*.png`).
     */
    logo?: string;
    /** Mes (1-12) en que arranca la temporada. 1 = ano calendario. */
    seasonStartMonth: number;
    /**
     * Como la publica FlashScore, normalizado (`normalizeLeagueKey`): sirve
     * para apagar la copia vieja mientras FlashScore siga pagado. Va con el pais
     * adelante, que es como llega ("ITALY: Serie A Elite"), y por eso no se
     * confunde con una liga homonima de otro pais.
     */
    flashScoreNames: readonly string[];
    /**
     * Las zonas de la tabla (la banda de color por puesto), segun el reglamento
     * de la temporada en curso. Ninguna federacion las publica en su tabla: salen
     * de su reglamento o de la prensa, con la fuente al lado. Sin reglamento
     * confirmado, no van: pintar mal un descenso es peor que no pintar nada.
     */
    zones?: readonly WrLeagueZone[];
    /**
     * Sin tabla: un torneo de seven de un fin de semana (zonas y cuadro de copa)
     * no tiene una tabla general, y la calculada de 4/2/1 seria una mentira con
     * los puntos de otro deporte.
     */
    noTable?: boolean;
    /**
     * Cuantos dias hacia atras se busca la ultima edicion, si no se juega todos
     * los anos. La ventana comun (400 dias) deja afuera a la Africa Cup 2025, que
     * fue la clasificacion al Mundial y no tiene edicion 2026: sin esto la
     * competicion desaparece entre ediciones aunque su ultimo torneo sea oficial.
     */
    lookbackDays?: number;
}

export interface WrLeagueZone {
    /** Como se lee en la leyenda, en castellano. */
    name: string;
    /** El color, con el vocabulario de las zonas de RugbyPass. */
    kind: RugbyPassZoneKind;
    /** Puestos, inclusive y en base 1. `'last'` = el ultimo de la tabla, sea cual sea su tamano. */
    from: number | 'last';
    to: number | 'last';
    /** Solo en estos grupos (`Grupo 1`…). Sin `groups`, vale en todos. */
    groups?: readonly string[];
}

/** El `group_id` que llevan la fila y su etiqueta: un torneo externo no tiene grupos en la base. */
export function wrLeagueGroupKey(tournamentId: string, group: string): string {
    return `${tournamentId}:${group}`;
}

/**
 * Las etiquetas de zona de una liga, en la forma que lee `resolveStandingsRowLabel`
 * (una asignacion por puesto y por grupo). Se miden sobre cada grupo por separado:
 * la Serie A femenina tiene grupos de 4, 5 y 6, y "el ultimo" es otro puesto en cada uno.
 */
export function wrLeagueZoneLabels(
    league: Pick<WrLeagueDef, 'slug' | 'zones'>,
    tournamentId: string,
    groups: readonly { name: string; size: number }[],
): Record<string, unknown>[] {
    const salida: Record<string, unknown>[] = [];
    for (const grupo of groups) {
        for (const zona of league.zones ?? []) {
            if (zona.groups && !zona.groups.includes(grupo.name)) continue;
            const desde = zona.from === 'last' ? grupo.size : zona.from;
            const hasta = Math.min(zona.to === 'last' ? grupo.size : zona.to, grupo.size);
            const labelId = `wr-zone-${league.slug}-${zona.kind}-${zona.name}`;
            for (let pos = Math.max(desde, 1); pos <= hasta; pos++) {
                salida.push({
                    id: `${labelId}-${grupo.name}-${pos}`,
                    label_id: labelId,
                    club_id: null,
                    position: pos,
                    tournament_id: tournamentId,
                    phase_id: null,
                    group_id: wrLeagueGroupKey(tournamentId, grupo.name),
                    created_at: null,
                    label: { id: labelId, name: zona.name, color: RUGBYPASS_ZONE_COLORS[zona.kind], scope: 'standings' },
                });
            }
        }
    }
    return salida;
}

export const WR_LEAGUES: readonly WrLeagueDef[] = [
    {
        slug: 'serie-a-elite',
        zones: [{ name: 'Semifinales', kind: 'primary', from: 1, to: 4 }, { name: 'Descenso', kind: 'relegation', from: 'last', to: 'last' }],
        name: 'Serie A Elite',
        country: 'Italia',
        logo: '/competiciones/liga-serie-a-elite.png',
        // Desde el 07/12 sale de la FIR (officialLeagues/italy.ts): World Rugby
        // la carga con atraso y sin fixture.
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: ['italy serie a elite'],
    },
    {
        slug: 'coppa-italia',
        zones: [{ name: 'Semifinales', kind: 'primary', from: 1, to: 2 }],
        name: 'Coppa Italia',
        country: 'Italia',
        logo: '/competiciones/liga-coppa-italia.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: ['italy coppa italia'],
    },
    // El resto de las categorias de clubes de la FIR (officialLeagues/italy.ts).
    {
        slug: 'supercoppa-italia',
        name: 'Supercoppa Italiana',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-a1-italia',
        zones: [{ name: 'Semifinales de ascenso', kind: 'primary', from: 1, to: 3, groups: ['Grupo 1'] }, { name: 'Pasa al Gruppo 2', kind: 'relegation', from: 11, to: 12, groups: ['Grupo 1'] }, { name: 'Cuartos de final', kind: 'secondary', from: 1, to: 1, groups: ['Grupo 2', 'Grupo 3', 'Grupo 4'] }, { name: 'Descenso a Serie B', kind: 'relegation', from: 11, to: 12, groups: ['Grupo 2', 'Grupo 3', 'Grupo 4'] }],
        name: 'Serie A1',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-b-italia',
        zones: [{ name: 'Ascenso', kind: 'primary', from: 1, to: 1 }, { name: 'Descenso', kind: 'relegation', from: 'last', to: 'last' }],
        name: 'Serie B',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-a-elite-femenina',
        zones: [{ name: 'Semifinales', kind: 'primary', from: 1, to: 4 }, { name: 'Descenso', kind: 'relegation', from: 'last', to: 'last' }],
        name: 'Serie A Elite Femenina',
        country: 'Italia',
        logo: '/competiciones/liga-serie-a-elite-femenina.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-a-femenina-italia',
        zones: [{ name: 'Final', kind: 'primary', from: 1, to: 1, groups: ['Grupo 1'] }, { name: 'Pasa a grupo territorial', kind: 'relegation', from: 'last', to: 'last', groups: ['Grupo 1'] }, { name: 'Cuartos de final', kind: 'secondary', from: 1, to: 2, groups: ['Grupo 2', 'Grupo 3', 'Grupo 4'] }],
        name: 'Serie A Femenina',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'coppa-conference-femenina',
        name: 'Coppa Conference Femenina',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'under-18-italia',
        zones: [{ name: 'Cuartos de final', kind: 'primary', from: 1, to: 2 }, { name: 'Barrage por la plaza 2027/28', kind: 'playoff', from: 6, to: 'last' }],
        name: 'Campeonato Under 18',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'english-championship',
        zones: [{ name: 'Semifinales', kind: 'primary', from: 1, to: 2 }, { name: 'Cuartos de final', kind: 'secondary', from: 3, to: 6 }, { name: 'Promoción', kind: 'playoff', from: 12, to: 13 }, { name: 'Descenso', kind: 'relegation', from: 14, to: 14 }],
        name: 'Championship',
        country: 'Inglaterra',
        logo: '/competiciones/liga-english-championship.png',
        label: /^English Championship \d{4}$/i,
        bbcTournament: 'the-english-championship',
        seasonStartMonth: 8,
        flashScoreNames: ['england championship rugby', 'england championship'],
    },
    {
        slug: 'premiership-rugby-cup',
        name: 'Premiership Rugby Cup',
        country: 'Inglaterra',
        logo: '/competiciones/liga-premiership-rugby-cup.png',
        label: /^Premiership Rugby Cup \d{4}$/i,
        seasonStartMonth: 8,
        flashScoreNames: ['england premiership rugby cup'],
    },
    {
        slug: 'pwr-cup',
        name: 'PWR Cup',
        country: 'Inglaterra',
        logo: '/competiciones/liga-pwr-cup.png',
        label: /^PWR Cup \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    {
        slug: 'heartland-championship',
        zones: [{ name: 'Meads Cup', kind: 'primary', from: 1, to: 4 }, { name: 'Lochore Cup', kind: 'secondary', from: 5, to: 8 }],
        name: 'Heartland Championship',
        country: 'Nueva Zelanda',
        logo: '/competiciones/liga-heartland-championship.png',
        label: /^Heartland Championship \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: ['new zealand heartland championships', 'new zealand heartland championship'],
    },
    {
        slug: 'farah-palmer-cup',
        name: 'Farah Palmer Cup',
        country: 'Nueva Zelanda',
        logo: '/competiciones/liga-farah-palmer-cup.png',
        label: /^Farah Palmer Cup \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: ['new zealand farah palmer cup women'],
    },
    {
        slug: 'super-rugby-aus',
        zones: [{ name: 'Final', kind: 'primary', from: 1, to: 2 }],
        name: 'Super Rugby AUS',
        country: 'Australia',
        logo: '/competiciones/liga-super-rugby-aus.png',
        label: /^Super Rugby Aus \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: ['australia super rugby aus'],
    },
    {
        slug: 'celtic-challenge',
        zones: [{ name: 'Semifinales', kind: 'primary', from: 1, to: 4 }],
        name: 'Celtic Challenge',
        country: 'Internacional',
        logo: '/competiciones/liga-celtic-challenge.png',
        label: /^Celtic Challenge \d{4}$/i,
        seasonStartMonth: 8,
        flashScoreNames: ['europe celtic challenge women'],
    },
    {
        slug: 'japan-league-2',
        name: 'Japan Rugby League Two',
        country: 'Japón',
        logo: '/competiciones/liga-japan-league-2.png',
        label: /^Japan League 2 \d{4}$/i,
        seasonStartMonth: 12,
        flashScoreNames: ['japan league one division 2'],
    },
    // ── Rugby Africa y Asia Rugby (2026-12-07) ──
    // Torneos de selecciones: la bandera de cada pais la pone
    // `getNationalTeamFlag` por el nombre (las juveniles no llevan, ver la regla
    // de las banderas). World Rugby es la unica fuente con marcador de todos.
    {
        slug: 'rugby-africa-cup',
        name: 'Rugby Africa Cup',
        country: 'África',
        logo: '/competiciones/fed-rugby-africa.png',
        label: /^Rugby Africa Cup \d{4}$/i,
        seasonStartMonth: 1,
        lookbackDays: 800,
        flashScoreNames: [],
    },
    {
        slug: 'rugby-africa-cup-zona-b',
        name: 'Rugby Africa Cup · Zona B',
        country: 'África',
        logo: '/competiciones/fed-rugby-africa.png',
        label: /^(?:UFOAR )?Rugby Africa Cup Zone B(?: Men'?s)? \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    {
        slug: 'rugby-africa-womens-cup',
        name: "Rugby Africa Women's Cup",
        country: 'África',
        logo: '/competiciones/fed-rugby-africa.png',
        // La primera division: en 2025 sin apellido, desde 2026 "Performance Division".
        label: /^Rugby Africa Wom[ae]n'?s Cup(?: Performance Division)? \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    {
        slug: 'rugby-africa-womens-cup-d1',
        name: "Rugby Africa Women's Cup · División 1",
        country: 'África',
        logo: '/competiciones/fed-rugby-africa.png',
        label: /^Rugby Africa Wom[ae]n'?s Cup Division 1 \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    {
        slug: 'africa-womens-sevens',
        name: "Africa Women's Sevens",
        country: 'África',
        logo: '/competiciones/fed-rugby-africa.png',
        label: /^(?:Rugby )?Africa Wom[ae]n'?s (?:7'?s|Sevens) \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
        noTable: true,
    },
    {
        slug: 'barthes-trophy',
        name: 'Trofeo Barthés M20',
        country: 'África',
        logo: '/competiciones/fed-rugby-africa.png',
        label: /^U20 Barth[eé]s Trophy \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    {
        slug: 'asia-rugby-championship',
        name: 'Asia Rugby Championship',
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        // "Emirates" es el sponsor y entra y sale del rotulo segun el ano; el
        // repechaje con el campeon de la Division 1 ("... 2025 Play-Off") es
        // parte del mismo torneo.
        label: /^Asia Rugby (Emirates )?Men'?s Championship \d{4}( Play-?Off)?$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    {
        slug: 'asia-rugby-womens-championship',
        name: "Asia Rugby Women's Championship",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: /^Asia Rugby (Emirates )?Wom[ae]n'?s Championship \d{4}( Play-?Off)?$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    // Las divisiones del XV (2026-12-09): World Rugby rotula la Division 1
    // "Asia Rugby Emirates Mens Division 1 2026" (sin apostrofo). Son cuatro
    // selecciones a semifinal y final en una semana: sin tabla. Las divisiones
    // 2 y 3 y las femeninas entran solas el dia que World Rugby las publique.
    {
        slug: 'asia-rugby-division-1',
        name: 'Asia Rugby Division 1',
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        // Desde 2026-12-11 sale de macoocoo (`officialLeagues/asiaRugby.ts`):
        // World Rugby cargaba el marcador horas tarde y la hora vieja de la final.
        label: null,
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        seasonStartMonth: 1,
        flashScoreNames: [],
        noTable: true,
    },
    {
        slug: 'asia-rugby-division-2',
        name: 'Asia Rugby Division 2',
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: /^Asia Rugby (Emirates )?Men'?s Division 2 \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
        noTable: true,
    },
    {
        slug: 'asia-rugby-division-3',
        name: 'Asia Rugby Division 3',
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: /^Asia Rugby (Emirates )?Men'?s Division 3 \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
        noTable: true,
    },
    {
        slug: 'asia-rugby-womens-division-1',
        name: "Asia Rugby Women's Division 1",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: /^Asia Rugby (Emirates )?Wom[ae]n'?s Division 1 \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
        noTable: true,
    },
    // El M19 del XV (Colombo, 11 al 19 de diciembre de 2026, tres selecciones
    // todos contra todos). World Rugby no lo publica.
    {
        slug: 'asia-rugby-u19',
        name: 'Asia Rugby M19',
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        // Sale de macoocoo (`officialLeagues/asiaRugby.ts`), id 2601 en 2026.
        label: null,
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    // ── Desde la web oficial de cada federacion (`ligas-oficiales-sync`) ──
    {
        slug: 'super-rygbi-cymru',
        zones: [{ name: 'Cuartos de final', kind: 'primary', from: 1, to: 6 }, { name: 'Wildcard', kind: 'secondary', from: 7, to: 10 }],
        name: 'Super Rygbi Cymru',
        country: 'Gales',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['wales super rygbi cymru'],
        source: { name: 'la WRU', url: 'https://www.wru.wales/' },
        logo: '/competiciones/liga-super-rygbi-cymru.png',
    },
    {
        slug: 'admiral-national-league',
        name: 'Admiral National League',
        country: 'Gales',
        logo: '/competiciones/fed-wru.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['wales premiership'],
        source: { name: 'la WRU', url: 'https://www.wru.wales/' },
    },
    {
        slug: 'premiership-escocia',
        zones: [{ name: 'Semifinales', kind: 'primary', from: 1, to: 4 }, { name: 'Descenso', kind: 'relegation', from: 'last', to: 'last' }],
        name: 'Arnold Clark Premiership',
        country: 'Escocia',
        logo: '/competiciones/fed-scottish-rugby.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['scotland premiership'],
        source: { name: 'Scottish Rugby', url: 'https://fixtures.scottishrugby.org/club-rugby' },
    },
    {
        slug: 'bundesliga-alemania',
        name: '1. Bundesliga',
        country: 'Alemania',
        logo: '/competiciones/liga-bundesliga-alemania.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['germany 1 bundesliga'],
        source: { name: 'Rugby Deutschland', url: 'https://www.rugbydeutschland.org/' },
    },
    {
        slug: 'liga-rumania',
        name: 'Liga de Rugby Kaufland',
        country: 'Rumania',
        logo: '/competiciones/liga-liga-rumania.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: ['romania liga nationala', 'romania superliga'],
        source: { name: 'la Federacion Rumana', url: 'https://rugbyromania.ro/' },
    },
    {
        slug: 'didi-10',
        name: 'Didi 10',
        country: 'Georgia',
        logo: '/competiciones/liga-didi-10.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['georgia didi 10'],
        source: { name: 'la Union Georgiana', url: 'https://rugby.ge/' },
    },
    {
        slug: 'ereklasse',
        name: 'Ereklasse',
        country: 'Países Bajos',
        logo: '/competiciones/fed-rugby-nederland.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['netherlands ereklasse'],
        source: { name: 'Rugby Nederland', url: 'https://rugby.nl/competitie/' },
    },
    {
        slug: 'd1-belgica',
        zones: [{ name: 'Semifinales', kind: 'primary', from: 1, to: 2 }, { name: 'Play-off', kind: 'secondary', from: 3, to: 6 }, { name: 'Promoción', kind: 'playoff', from: 8, to: 8 }, { name: 'Descenso', kind: 'relegation', from: 9, to: 10 }],
        name: 'Division 1',
        country: 'Bélgica',
        logo: '/competiciones/liga-d1-belgica.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['belgium elite league', 'belgium division 1', 'belgium d1'],
        source: { name: 'Belgium Rugby', url: 'https://www.rugby.be/competitions/' },
    },
    {
        slug: 'extraliga-chequia',
        name: 'Extraliga',
        country: 'Chequia',
        logo: '/competiciones/liga-extraliga-chequia.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: ['czech republic extraliga', 'czechia extraliga'],
        source: { name: 'la Union Checa', url: 'https://www.rugbyunion.cz/souteze' },
    },
    // Francia: la FFR (monclubhouse.ffr.fr) y la FFR XIII (ffr13.fr). Polonia: la PZR.
    {
        slug: 'nationale-francia',
        name: 'Nationale',
        country: 'Francia',
        logo: '/competiciones/fed-ffr.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['france nationale'],
        source: { name: 'la FFR', url: 'https://monclubhouse.ffr.fr/nationales/nationale/calendrier-resultats' },
    },
    {
        slug: 'nationale-2-francia',
        name: 'Nationale 2',
        country: 'Francia',
        logo: '/competiciones/fed-ffr.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['france nationale 2'],
        source: { name: 'la FFR', url: 'https://monclubhouse.ffr.fr/nationales/nationale-2/calendrier-resultats' },
    },
    {
        slug: 'elite-1-femenina-francia',
        name: 'Élite 1 Féminine',
        country: 'Francia',
        logo: '/competiciones/fed-ffr.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['france elite 1 women'],
        source: { name: 'la FFR', url: 'https://monclubhouse.ffr.fr/nationales/elite-1-feminine/calendrier-resultats' },
    },
    {
        slug: 'super-xiii-francia',
        name: 'Super XIII',
        country: 'Francia',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['france elite 1'],
        source: { name: 'la FFR XIII', url: 'https://www.ffr13.fr/competitions/elite1/' },
    },
    {
        slug: 'ekstraliga-polonia',
        name: 'Ekstraliga',
        country: 'Polonia',
        logo: '/competiciones/fed-pzr.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['poland ekstraliga'],
        source: { name: 'la PZR', url: 'https://polskie.rugby/' },
    },
    // Seven de Asia Rugby (macoocoo) y de Rugby Africa (rugbyafrica.org): World
    // Rugby no los publica. Ver officialLeagues/asiaRugby.ts y rugbyAfrica.ts.
    {
        slug: 'asia-sevens-series-masculino',
        name: "Asia Rugby Men's Sevens Series",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'asia-sevens-series-femenino',
        name: "Asia Rugby Women's Sevens Series",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'asia-sevens-trophy-masculino',
        name: "Asia Rugby Men's Sevens Trophy",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'asia-sevens-trophy-femenino',
        name: "Asia Rugby Women's Sevens Trophy",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'asia-sevens-m18-masculino',
        name: "Asia Rugby U18 Boys Sevens",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'asia-sevens-m18-femenino',
        name: "Asia Rugby U18 Girls Sevens",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'asia-sevens-m20-masculino',
        name: "Asia Rugby U20 Men's Sevens",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'asia-sevens-m20-femenino',
        name: "Asia Rugby U20 Women's Sevens",
        country: 'Asia',
        logo: '/competiciones/fed-asia-rugby.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Asia Rugby', url: 'https://www.asiarugby.com/' },
        noTable: true,
    },
    {
        slug: 'africa-mens-sevens',
        name: "Africa Men's Sevens",
        country: 'África',
        logo: '/competiciones/fed-rugby-africa.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: [],
        source: { name: 'Rugby Africa', url: 'https://rugbyafrica.org/mens-sevens' },
        noTable: true,
    },
] as const;

export function wrLeagueTournamentId(slug: string): string {
    return `${WR_LEAGUE_TOURNAMENT_PREFIX}${slug}`;
}

export function wrLeagueBySlug(slug: string): WrLeagueDef | null {
    return WR_LEAGUES.find((l) => l.slug === slug) ?? null;
}

/** `serie-a-elite` de `wr-liga-serie-a-elite`; `null` si no es una liga registrada. */
export function parseWrLeagueTournamentId(value: unknown): WrLeagueDef | null {
    const texto = String(value ?? '').trim().toLowerCase();
    if (!texto.startsWith(WR_LEAGUE_TOURNAMENT_PREFIX)) return null;
    return wrLeagueBySlug(texto.slice(WR_LEAGUE_TOURNAMENT_PREFIX.length));
}

/** La liga de un evento de World Rugby, por su rotulo. */
export function wrLeagueOfEventLabel(label: unknown): WrLeagueDef | null {
    const texto = String(label ?? '').trim();
    return WR_LEAGUES.find((l) => l.label?.test(texto)) ?? null;
}

/** Minusculas, sin acentos ni puntuacion: "ITALY: Serie A Elite" → "italy serie a elite". */
export function normalizeLeagueKey(value: unknown): string {
    return String(value ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/** Temporada de una fecha: "2026" o "2026-27", igual que RugbyPass. */
export function wrLeagueSeasonOf(league: WrLeagueDef, iso: string): string | null {
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return null;
    const anio = fecha.getUTCFullYear();
    const mes = fecha.getUTCMonth() + 1;
    const inicio = league.seasonStartMonth;
    const anioInicio = mes >= inicio ? anio : anio - 1;
    if (inicio === 1) return String(anioInicio);
    return `${anioInicio}-${String((anioInicio + 1) % 100).padStart(2, '0')}`;
}

// --------------------------------------------------------------------------
// Partidos
// --------------------------------------------------------------------------

export interface WrLeagueMatch {
    id: string;
    tournamentId: string;
    tournamentName: string;
    country: string;
    kickoffIso: string;
    status: MatchStatus;
    home: { id: string; name: string; score: number | null };
    away: { id: string; name: string; score: number | null };
    venue: string | null;
    /**
     * La fase en castellano ("Semifinal", "Tercer puesto", "Final"), de
     * `eventPhase`. Con ella la ficha arma el cuadro en vez de una lista suelta.
     * `null` en las ligas, que llegan sin fase.
     */
    roundLabel: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function obj(value: unknown): Record<string, unknown> | null {
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function num(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    return null;
}

/** Un lugar del cuadro sin dueno ("Winner SF1", "TBC") no es un equipo. */
function esPlaceholder(nombre: string): boolean {
    return !nombre || /^(tbc|tba|tbd)$/i.test(nombre) || /^(winner|loser)\b/i.test(nombre) || /^\d+(st|nd|rd|th)\b/i.test(nombre);
}

export function wrLeagueTeamId(rawId: unknown, name: string): string {
    const crudo = String(rawId ?? '').trim();
    // "0" es la forma en que la fuente dice "sin id" (ver `parseWrLeagueSchedule`).
    const id = crudo === '0' ? '' : crudo;
    return `wr-team-${id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

/**
 * La fase del partido, solo si es de eliminacion. La Division 1 de Asia llega
 * con "Semi-Finals", "3rd Place Play-Off" y "Final"; el resto de las fases
 * (grupos, "Round 3") no se rotula: en una liga la ronda no dice nada que la
 * fecha no diga, y un rotulo suelto partiria la lista de partidos.
 */
export function wrLeagueRoundLabel(phase: unknown): string | null {
    const raw = typeof phase === 'string' ? phase.trim() : '';
    if (!raw) return null;
    const label = wrPhaseLabel(raw);
    // Como lo escriben el resto de los torneos de Asia (macoocoo) y el cuadro.
    if (label === 'Por el 3.º puesto') return 'Tercer puesto';
    if (/^(Final|Semifinal|Cuartos de final|Por el \d+\.º puesto|Semifinal por el \d+\.º puesto)$/.test(label)) return label;
    return null;
}

/**
 * Los partidos de un `/event/{id}/schedule`. Se descartan los que no tienen los
 * dos equipos definidos o no tienen hora: la cache exige las dos cosas.
 */
export function parseWrLeagueSchedule(json: unknown, league: WrLeagueDef, nowMs: number): WrLeagueMatch[] {
    const root = obj(json);
    const crudos = Array.isArray(root?.matches) ? (root.matches as unknown[]) : [];
    const salida: WrLeagueMatch[] = [];

    // ── EL EQUIPO SIN ID ────────────────────────────────────────────────────
    // En los torneos de selecciones World Rugby carga algunos partidos con el
    // equipo en `id: "0"` y sin sigla — y a veces con otro nombre: el Asia Rugby
    // Championship 2025 tiene "UAE" (id 0) y "United Arab Emirates" (id 3223,
    // sigla UAE). Con el 0 de id, todos esos equipos serian UNO en la tabla.
    // Se resuelve contra los que si tienen id en el mismo calendario, por
    // nombre o por sigla; si no aparece, el id sale del nombre.
    const conocidos = new Map<string, { id: string; name: string }>();
    for (const crudo of crudos) {
        for (const e of Array.isArray(obj(crudo)?.teams) ? (obj(crudo)!.teams as unknown[]).map(obj) : []) {
            const id = String(e?.id ?? '').trim();
            const name = String(e?.name ?? '').trim();
            if (!id || id === '0' || !name) continue;
            for (const clave of [name, String(e?.abbreviation ?? '').trim()]) {
                if (clave && !conocidos.has(clave.toLowerCase())) conocidos.set(clave.toLowerCase(), { id, name });
            }
        }
    }
    const resolver = (e: Record<string, unknown> | null, nombre: string): { id: string; name: string } => {
        const id = String(e?.id ?? '').trim();
        if (id && id !== '0') return { id: wrLeagueTeamId(id, nombre), name: nombre };
        const visto = conocidos.get(nombre.toLowerCase());
        return visto ? { id: wrLeagueTeamId(visto.id, visto.name), name: visto.name } : { id: wrLeagueTeamId(null, nombre), name: nombre };
    };

    for (const crudo of crudos) {
        const m = obj(crudo);
        if (!m) continue;
        const matchId = String(m.matchId ?? '').toLowerCase();
        if (!UUID_RE.test(matchId)) continue;

        const kickoffMs = num(obj(m.time)?.millis);
        if (kickoffMs === null) continue;

        const equipos = Array.isArray(m.teams) ? (m.teams as unknown[]).map(obj) : [];
        const nombres = equipos.map((e) => String(e?.name ?? '').trim());
        if (nombres.length < 2 || esPlaceholder(nombres[0]) || esPlaceholder(nombres[1])) continue;

        const status = classifyWrStatus(String(m.status ?? ''), kickoffMs, nowMs);
        const jugado = status === 'final' || status === 'live';
        const marcador = Array.isArray(m.scores) ? (m.scores as unknown[]) : [];
        const venue = obj(m.venue);

        salida.push({
            id: `${WR_MATCH_ID_PREFIX}${matchId}`,
            tournamentId: wrLeagueTournamentId(league.slug),
            tournamentName: league.name,
            country: league.country,
            kickoffIso: new Date(kickoffMs).toISOString(),
            status,
            home: { ...resolver(equipos[0], nombres[0]), score: jugado ? num(marcador[0]) ?? 0 : null },
            away: { ...resolver(equipos[1], nombres[1]), score: jugado ? num(marcador[1]) ?? 0 : null },
            venue: [String(venue?.name ?? '').trim(), String(venue?.city ?? '').trim()].filter(Boolean).join(', ') || null,
            roundLabel: wrLeagueRoundLabel(m.eventPhase),
        });
    }
    return salida;
}

// --------------------------------------------------------------------------
// La copia de FlashScore
// --------------------------------------------------------------------------

/**
 * La liga registrada de la que esta fila es COPIA de FlashScore, o `null`.
 *
 * Se compara el nombre entero tal como llega ("ITALY: Serie A Elite"), con el
 * pais adelante: "Championship" a secas es tambien una liga de futbol y la de
 * Gales. Nunca matchea una fila de World Rugby (`wr-`).
 */
export function flashScoreCopyOf(match: {
    id?: unknown;
    tournamentName?: unknown;
    countryName?: unknown;
    tournament?: { name?: unknown; country?: unknown } | null;
}): WrLeagueDef | null {
    const propio = String(match.id ?? '').toLowerCase();
    if (propio.startsWith('wr-') || propio.startsWith('liga-')) return null;
    const nombre = String(match.tournamentName ?? match.tournament?.name ?? '');
    const pais = String(match.countryName ?? match.tournament?.country ?? '');
    const candidatos = new Set([
        normalizeLeagueKey(nombre),
        normalizeLeagueKey(`${pais} ${nombre.split(':').pop() ?? ''}`),
    ]);
    for (const league of WR_LEAGUES) {
        if (league.flashScoreNames.some((n) => candidatos.has(n))) return league;
    }
    return null;
}

/** Las ligas que traen al menos un partido de World Rugby en esta tanda. */
export function wrLeaguesPresent(matches: readonly { tournamentId?: unknown; tournament?: { id?: unknown } | null }[]): Set<string> {
    const presentes = new Set<string>();
    for (const m of matches) {
        const league = parseWrLeagueTournamentId(m.tournamentId ?? m.tournament?.id);
        if (league) presentes.add(league.slug);
    }
    return presentes;
}

// --------------------------------------------------------------------------
// Tabla calculada
// --------------------------------------------------------------------------

export interface WrLeagueTableRow {
    teamId: string;
    name: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    pointsFor: number;
    pointsAgainst: number;
    diff: number;
    losingBonus: number;
    points: number;
}

/**
 * 4 el triunfo, 2 el empate, 1 por perder por 7 o menos. Sin bonus ofensivo:
 * la fuente no publica los tries (ver el encabezado), y la pantalla lo avisa.
 * Desempate: puntos, diferencia, tantos a favor, nombre.
 */
export function computeWrLeagueTable(
    matches: readonly { status: string; home_team: { id?: string; name?: string } | null; away_team: { id?: string; name?: string } | null; score: { home: number | null; away: number | null } | null }[]
): WrLeagueTableRow[] {
    const filas = new Map<string, WrLeagueTableRow>();
    const fila = (id: string, name: string) => {
        let f = filas.get(id);
        if (!f) {
            f = { teamId: id, name, played: 0, won: 0, drawn: 0, lost: 0, pointsFor: 0, pointsAgainst: 0, diff: 0, losingBonus: 0, points: 0 };
            filas.set(id, f);
        }
        return f;
    };

    for (const m of matches) {
        if (m.status !== 'final') continue;
        const h = m.score?.home;
        const a = m.score?.away;
        if (typeof h !== 'number' || typeof a !== 'number') continue;
        const local = fila(String(m.home_team?.id ?? m.home_team?.name ?? ''), String(m.home_team?.name ?? ''));
        const visita = fila(String(m.away_team?.id ?? m.away_team?.name ?? ''), String(m.away_team?.name ?? ''));
        for (const [yo, pf, pc] of [[local, h, a], [visita, a, h]] as const) {
            yo.played += 1;
            yo.pointsFor += pf;
            yo.pointsAgainst += pc;
            if (pf > pc) { yo.won += 1; yo.points += 4; }
            else if (pf === pc) { yo.drawn += 1; yo.points += 2; }
            else {
                yo.lost += 1;
                if (pc - pf <= 7) { yo.losingBonus += 1; yo.points += 1; }
            }
        }
    }

    return [...filas.values()]
        .map((f) => ({ ...f, diff: f.pointsFor - f.pointsAgainst }))
        .sort((x, y) => y.points - x.points || y.diff - x.diff || y.pointsFor - x.pointsFor || x.name.localeCompare(y.name));
}

/** La nota de la tabla calculada, con la fuente de la liga. */
export function wrLeagueTableNote(league: WrLeagueDef): string {
    if (!league.source) return WR_LEAGUE_TABLE_NOTE;
    return `Tabla calculada con los resultados que publica ${league.source.name}: 4 por triunfo, 2 por empate y 1 por perder por 7 o menos. No incluye el bonus ofensivo porque la fuente no publica los tries.`;
}

export const WR_LEAGUE_TABLE_NOTE =
    'Tabla calculada con los resultados de World Rugby: 4 por triunfo, 2 por empate y 1 por perder por 7 o menos. No incluye el bonus ofensivo porque la fuente no publica los tries.';
