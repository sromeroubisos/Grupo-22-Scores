'use client';

import { useState, useEffect, useMemo, useRef, useCallback, memo, Fragment, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { Trophy, ChevronRight, ChevronLeft, ChevronDown, Star } from 'lucide-react';
import Link from 'next/link';
import styles from './page.module.css';
import LeagueDrilldown, { type DrillCountry } from '@/components/LeagueDrilldown';
import { agruparPorRegion, seccionesDeRegion, type UnionConRegion } from '@/lib/leagueRegions';
import { completarConFilasLocales } from '@/lib/leagueFamilies';
import { gruposPorTipo } from '@/lib/leagueSections';
import { etiquetaDeTemporada } from '@/lib/tournamentSeasonFilter';
import { resolverEstado } from '@/lib/utils/matchState';
import InstallAppButton from '@/components/InstallAppButton';
import { useSport } from '@/context/SportContext';
import { getTournamentsBySport, getInternationalTournamentsBySport, getTournamentById } from '@/lib/data/tournaments/index';
import { buildEspnFootballTournaments, getEspnFootballInternationalTournaments } from '@/lib/data/tournaments/espnFootballCatalog';
import { findCountryRecord, getCountryById, resolveCountryId } from '@/lib/data/countries';
import { newsPath } from '@/lib/news/newsUrl';
import type { SportId, Tournament } from '@/lib/types'; // Keep this for existing tournament logic
import TournamentSeasonTag from '@/components/TournamentSeasonTag';
import CountryFlag from '@/components/CountryFlag';
import { useFavorites } from '@/hooks/useFavorites';
import { useMatchesStore } from '@/hooks/useMatchesStore';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { loadManualTournaments } from '@/lib/catalog/manualTournaments';
import { earlyFetch, sharedJson } from '@/lib/home/earlyFetch';
import { getSportById } from '@/lib/data/sports';
import { FAVORITES_ENABLED } from '@/lib/favorites/config';
import ClubsPromoCard from '@/components/clubs-promo/ClubsPromoCard';
import AwardsAcceso from '@/components/awards/AwardsAcceso';
import XvIdealAcceso from '@/components/xvIdeal/XvIdealAcceso';
import TickerTitulares from '@/components/ticker/TickerTitulares';
import SantaFe2026Acceso from '@/components/odesur/SantaFe2026Acceso';
import TennisMatchList from '@/components/tennis/TennisMatchList';
import TennisTournamentList from '@/components/tennis/TennisTournamentList';
import { toLocalMatch, generateLocalDateKeys } from '@/lib/timezone';
import { AUDIENCE_LABELS, INTERNATIONAL_YOUTH_RUGBY_PATTERNS, isDualAudienceTournament, matchesTournamentAudience, resolveTournamentAudience, type TournamentAudience } from '@/lib/utils/tournamentAudience';
import { compareTournamentsByPriority, getTournamentPriority } from '@/lib/utils/tournamentOrdering';
import { readCachedLeagueCatalog, writeCachedLeagueCatalog } from '@/lib/utils/leagueCatalogStorage';
import { resolveTeamLogo } from '@/lib/utils/teamLogoOverrides';
import { getMatchPenaltyScore, hasMatchPenaltyShootout, getMatchWinnerByScore } from '@/lib/matchUtils';

/**
 * Después de qué bloque del feed entra la tarjeta de clubes (índice, base cero).
 * Uno = después del segundo. Lo suficientemente arriba como para que se vea sin
 * scrollear medio teléfono, lo suficientemente abajo como para que el hincha ya
 * haya encontrado el resultado que vino a buscar.
 */
const PROMO_DESPUES_DEL_BLOQUE = 1;

// Individual sports use player faces instead of team shields
const INDIVIDUAL_SPORTS = new Set([
  'tennis', 'boxing', 'mma', 'darts', 'snooker', 'golf',
  'cycling', 'horse-racing', 'table-tennis', 'badminton',
  'motorsport', 'esports'
]);

type TournamentCountryGroup = {
  countryName: string;
  flagEmoji: string;
  tournaments: Tournament[];
  externalCountryId?: string | null;
  externalCountryIds?: string[];
  tournamentCount?: number | null;
  loading?: boolean;
  loaded?: boolean;
  error?: string | null;
};

type RugbyPublicCountrySummary = {
  id: string;
  external_country_id: string;
  external_country_ids?: string[] | null;
  name: string;
  flag?: string | null;
  tournament_count?: number | null;
  type: 'country';
};

type RugbyCountryGroupState = {
  externalCountryId: string;
  externalCountryIds: string[];
  countryName: string;
  flagEmoji: string;
  tournaments: Tournament[];
  tournamentCount?: number | null;
  loading: boolean;
  loaded: boolean;
  error: string | null;
};

// Group tournaments by country helper
function groupTournamentsByCountry(tournaments: Tournament[]) {
  const groups: Record<string, TournamentCountryGroup> = {};

  tournaments.forEach(tournament => {
    const safeCountryId = tournament.countryId || 'international';
    const country = getCountryById(safeCountryId);
    const countryName = country?.name || safeCountryId;
    const flagEmoji = country?.flagEmoji || '';

    if (!groups[safeCountryId]) {
      groups[safeCountryId] = { countryName, flagEmoji, tournaments: [] };
    }
    groups[safeCountryId].tournaments.push(tournament);
  });

  // Sort tournaments within each group by priority
  Object.values(groups).forEach(group => {
    group.tournaments.sort(compareTournamentsByPriority);
  });

  return groups;
}

function cleanLeagueName(name: string, country?: string | null): string {
  if (!name || !country) return name || '';
  const prefix = country.toUpperCase() + ':';
  if (name.toUpperCase().trimStart().startsWith(prefix)) {
    return name.slice(name.indexOf(':') + 1).trim();
  }
  return name;
}

const NEUTRAL_LEAGUE_CARD_STYLES: Array<CSSProperties & Record<string, string>> = [
  {
    '--league-surface-dark': 'rgba(29, 29, 32, 0.96)',
    '--league-surface-light': 'rgba(128, 128, 136, 0.14)',
    '--league-border': 'rgba(166, 166, 176, 0.18)',
    '--league-divider': 'rgba(196, 196, 204, 0.1)',
  },
  {
    '--league-surface-dark': 'rgba(19, 19, 22, 0.98)',
    '--league-surface-light': 'rgba(96, 96, 104, 0.1)',
    '--league-border': 'rgba(122, 122, 130, 0.16)',
    '--league-divider': 'rgba(170, 170, 178, 0.08)',
  },
];

function getLeagueColorStyle(cardIndex: number): CSSProperties {
  return NEUTRAL_LEAGUE_CARD_STYLES[Math.abs(cardIndex) % NEUTRAL_LEAGUE_CARD_STYLES.length];
}

function normalizeTournamentLookupKey(value: string | null | undefined): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formatMatchRoundLabel(roundId: unknown): string {
  const normalized = String(roundId ?? '').trim();
  if (!normalized) return 'General';
  if (/^f\d+$/i.test(normalized)) {
    return normalized.replace(/^f/i, 'Fecha ');
  }
  return normalized;
}

const FAVORITE_TEAMS_SECTION_ID = '__favorite-teams__';

/* La columna de la hora mide 45px: la etiqueta larga (POSTERGADO) no entra.
   La corta va en la fila y la completa queda en el title. */
const ETIQUETA_CORTA_SUSPENDIDO: Record<string, string> = {
  POSTERGADO: 'POST',
  CANCELADO: 'CANC',
  SUSPENDIDO: 'SUSP',
  ABANDONADO: 'AB',
  'W.O.': 'W.O.',
};

function etiquetaCortaDeSuspendido(etiqueta?: string) {
  const larga = String(etiqueta || 'SUSPENDIDO').toUpperCase();
  return ETIQUETA_CORTA_SUSPENDIDO[larga] || 'SUSP';
}

function getTournamentCountryName(tournament: { country?: unknown } | null | undefined): string {
  return typeof tournament?.country === 'string' && tournament.country.trim()
    ? tournament.country
    : 'Internacional';
}

/**
 * Los torneos que en rugby se consideran "los importantes" para el feed, en
 * orden de relevancia. La prioridad que trae cada torneo vale sólo dentro de su
 * país (la Premiership de Escocia y la CRAA D1 de Estados Unidos también tienen
 * 100), así que no sirve para decidir qué va arriba en una lista mundial: esto
 * es una lista explícita. Se compara contra el nombre sin país y sin tildes.
 */
const RUGBY_FEATURED: Array<{ name: RegExp; country?: RegExp; not?: RegExp }> = [
  { name: /world cup|copa del mundo|mundial/, not: /u-?20|sub-?20|league/ },
  { name: /six nations|seis naciones/, not: /u-?20|sub-?20/ },
  { name: /rugby championship|tres naciones/, not: /u-?20|sub-?20/ },
  { name: /nations (cup|series|championship)|internationals?|test match|lions/, not: /u-?20|sub-?20/ },
  // Todos los internacionales juveniles de selecciones (Asia Rugby M19, Six Nations y
  // Rugby Championship M20, Mundial M20, Rugby Europe, Barthés, Sudamericanos…): la
  // lista vive en `INTERNATIONAL_YOUTH_RUGBY_PATTERNS`, la misma que los muestra en
  // mayores y en juveniles.
  { name: new RegExp(INTERNATIONAL_YOUTH_RUGBY_PATTERNS.map((p) => p.source).join('|'), 'i') },
  // Los campeonatos continentales de selecciones mayores de Asia y África (la
  // Division 1 de Asia no dice "nations" ni "championship" y caía al desplegable).
  { name: /^asia rugby (women'?s )?(championship|division \d)\b|^rugby africa (women'?s )?cup\b/ },
  // El circuito de seven de World Rugby, en primera plana y en este orden: la etapa del
  // SVNS 1 (y el World Championship), después el SVNS 2 y el SVNS 3. Detrás, el Seven de la
  // Pava (Córdoba Athletic, masculino y femenino) y el Seven de la República, que sin su
  // línea caían al desplegable como "seven argentino".
  { name: /^svns (1|world championship)\b/ },
  // El Seven de la Unión (UCR, 5/12/2026), detrás de la etapa del SVNS 1 (Dubái, Ciudad del Cabo).
  { name: /seven de la union/ },
  { name: /^svns 2\b/ },
  { name: /^svns 3\b/ },
  { name: /seven de la pava/ },
  { name: /seven de la republica/ },
  { name: /seven del fin del mundo/ },
  { name: /seven del plumazo/ },
  { name: /champions cup|copa de campeones/ },
  // La Challenge Cup de la EPCR, detrás de la Champions. El país es obligatorio: hay otra
  // "Challenge Cup" galesa y la del hockey y el rugby league del Reino Unido, que no son esta.
  { country: /internacional|international|europ/, name: /^(european (rugby )?|epcr )?challenge cup$/ },
  { name: /super rugby pacific|^super rugby$/ },
  { name: /united rugby championship|^urc$/ },
  { country: /inglaterra|england/, name: /^(gallagher )?premiership( rugby)?$/ },
  { country: /francia|france/, name: /^top ?14$/ },
  { name: /super rugby americ/ },
  // Los mundiales de Rugby League cuentan, pero detrás de los de rugby union.
  { name: /league.*world cup|world cup.*league/, not: /u-?20|sub-?20/ },
];

/** Tope de torneos "de tu país" en el grupo de arriba: un día de liga local no lo inunda. */
const FEATURED_COUNTRY_MAX = 8;

/**
 * Tope de tarjetas de la tanda de arriba del feed (los favoritos nunca se
 * recortan). Alcanza para las primeras divisiones del país del usuario y los
 * grandes del rugby (mundial, internacionales, URC, Premiership, Top 14); si un
 * día hay más, lo menos importante pasa al bloque plegado.
 */
const TOP_FEED_COUNT = 14;

/** Partidos que muestra un torneo antes del botón "Ver más partidos". */
const MATCHES_PER_LEAGUE_PREVIEW = 8;

/**
 * Torneos con muchos partidos en un solo día que se muestran de a tandas: los
 * primeros `step` y un "Cargar más partidos" que suma otros `step` por toque. El
 * Seven de la Unión juega 39 partidos el mismo sábado.
 */
const PAGED_LEAGUES: Array<{ name: RegExp; step: number }> = [
  { name: /seven de la union/, step: 6 },
];

/** Cuántos partidos se ven al abrir un torneo y cuántos suma cada toque (null = todos). */
function leaguePreview(leagueTitle: string): { first: number; step: number | null } {
  const title = normalizeForMatch(leagueTitle);
  const paged = PAGED_LEAGUES.find((entry) => entry.name.test(title));
  return paged ? { first: paged.step, step: paged.step } : { first: MATCHES_PER_LEAGUE_PREVIEW, step: null };
}

/**
 * Torneos de varias provincias (seleccionados y campeonatos nacionales): entran
 * siempre en la tanda de arriba del feed, antes del botón que oculta el resto,
 * pero después de los favoritos, el país del usuario y los grandes del rugby.
 */
const MULTIPROVINCIAL_TOURNAMENT = /select\s*12|multiprovincial|argentino\s+juvenil|nacional\s+de\s+clubes|nacional\s+de\s+desarrollo|argentino\s+de\s+seven/;

/**
 * Qué cuenta como "primera división" en el país del usuario. La prioridad del
 * catálogo no distingue un torneo de ascenso de uno de primera (la Primera A de
 * la URBA es ascenso y tiene la misma prioridad que el Top 12), así que para los
 * países con ligas escalonadas se nombra qué es lo principal. Sin entrada para
 * un país, vale cualquier torneo suyo que no sea juvenil ni femenino.
 */
const COUNTRY_TOP_FLIGHT: Record<string, RegExp[]> = {
  // Los torneos que el equipo definió como primera división regional: Top 12 de la
  // URBA, Top 10 del Centro, Copa Oro del Oeste y los Torneos Regionales del
  // Litoral, NEA, NOA, Patagónico y Pampeano (sólo la categoría principal: sin
  // "B" ni "C" al final). La Primera A de la URBA es ascenso y no entra.
  AR: [
    /\btop ?1[02]\b/,
    /nacional de clubes/,
    /copa oro del oeste/,
    /^torneo del interior ["']?[ab]["']?$/,
    /torneo regional (?:del |de la )?(?:litoral|nea|noa|patagonic\w*|pampean\w*)(?!.*[\s"'][bc]["']?$)/,
  ],
  FR: [/^top ?14$/],
  // La CRAA (rugby universitario) no es lo principal de EE.UU.: lista vacía = ningún
  // torneo de ese país sube a la tanda de arriba por ser "de tu país".
  US: [],
};

/**
 * Segunda división argentina: va justo después de la primera, antes de los
 * grandes del rugby mundial. Tercera, cuarta y lo demás siguen por prioridad del
 * catálogo. Se compara contra el nombre sin país ni tildes.
 */
const AR_SECOND_FLIGHT: RegExp[] = [
  /^primera ["']?a["']? de la urba$/,
  /copa plata del oeste/,
  /torneo regional (?:del |de la )?(?:litoral|noa|pampean\w*) ["']?b["']?$/,
  /torneo regional (?:del |de la )?nea ascenso/,
  /^regional centro ["']?a["']?$/,
];

/** Circuitos y sevens: van al final del resto, detrás de tercera, cuarta y juveniles. */
const AR_LOW_IMPORTANCE = /\b7[´'`’]?s\b|seven|circuito/;

/**
 * El torneo que todo el mundo sigue estos días: va PRIMERO del feed, antes que
 * los favoritos y que lo de tu país. No lleva fecha de vencimiento porque el
 * feed se arma por día: solo aparece los días en que tiene partidos, o sea
 * mientras se juega (Juegos Olímpicos de la Juventud, Dakar 2026: rugby 7, 1 al
 * 3/11). Pasada la edición se puede borrar la línea; no queda nada colgando.
 * Se compara contra el nombre normalizado (sin tildes ni mayúsculas).
 */
const SEASONAL_FEATURED = /\bjoj dakar 2026\b/;

/**
 * Torneos fijados arriba de todo en la portada, en este orden (el índice es el
 * `rank`): el Nacional de Clubes, debajo el Veco Villegas y debajo el Nacional de
 * Clubes Campeones M17. Van antes que los favoritos y que lo de tu país; como el
 * resto, solo aparecen los días en que tienen partidos.
 *
 * El primer patrón excluye "campeones": el M17 también dice "nacional de clubes" y,
 * sin la exclusión, caía en el primer lugar, por delante del Veco.
 */
const PINNED_TOP_TOURNAMENTS = [
  /nacional\s+de\s+clubes(?!\s+campeones)/,
  /veco\s+villegas/,
  /nacional\s+de\s+clubes\s+campeones/,
];

/** Con menos competiciones que esto debajo de la tanda, no se arma el bloque plegado. */
const MIN_GROUPED_LEAGUES = 3;

/** Juveniles, reserva y femenino no entran como "lo principal de tu país". */
const NOT_MAIN_COUNTRY_TOURNAMENT = /\b(m-?1\d|u-?\d{2}|sub-?\d{2}|juvenil\w*|reserva|intermedia|preintermedia|femenin\w*|women|damas|infantil\w*|cadet\w*|seven\w*)\b/;

/**
 * País a partir de la zona horaria, para cuando el idioma no lo trae ("es-419"
 * es el español de Latinoamérica y no dice cuál). Sólo los países con liga de
 * rugby que se siguen acá; sin coincidencia no se asume ninguno.
 */
const REGION_BY_TIMEZONE_PREFIX: Array<[string, string]> = [
  ['America/Argentina/', 'AR'], ['America/Buenos_Aires', 'AR'], ['America/Montevideo', 'UY'],
  ['America/Santiago', 'CL'], ['America/Sao_Paulo', 'BR'], ['America/Bogota', 'CO'],
  ['America/Lima', 'PE'], ['America/Mexico_City', 'MX'], ['America/Asuncion', 'PY'],
  ['America/Toronto', 'CA'], ['America/Vancouver', 'CA'], ['America/New_York', 'US'],
  ['America/Chicago', 'US'], ['America/Denver', 'US'], ['America/Los_Angeles', 'US'],
  ['Europe/Madrid', 'ES'], ['Europe/Paris', 'FR'], ['Europe/Rome', 'IT'], ['Europe/Dublin', 'IE'],
  ['Europe/Lisbon', 'PT'], ['Europe/Bucharest', 'RO'], ['Africa/Johannesburg', 'ZA'],
  ['Pacific/Auckland', 'NZ'], ['Australia/', 'AU'], ['Asia/Tokyo', 'JP'],
];

function regionFromTimeZone(timeZone: string): string {
  return REGION_BY_TIMEZONE_PREFIX.find(([prefix]) => timeZone.startsWith(prefix))?.[1] ?? '';
}

function normalizeForMatch(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Posición del torneo en la lista de importantes, o null si no está. */
function getFeaturedRank(leagueTitle: string, country: string): number | null {
  const title = normalizeForMatch(leagueTitle);
  const separator = title.indexOf(': ');
  const name = separator >= 0 ? title.slice(separator + 2) : title;
  const countryName = normalizeForMatch(country);
  const index = RUGBY_FEATURED.findIndex((entry) => (
    entry.name.test(name)
    && (!entry.country || entry.country.test(countryName))
    && (!entry.not || !entry.not.test(name))
  ));
  return index >= 0 ? index : null;
}

/**
 * El bloque "N competiciones más": dice cuántas son, muestra cinco escudos o
 * banderas de países distintos y avisa si hay partidos en vivo adentro. Un toque
 * despliega las tarjetas en el lugar, animado (ver `.restPanel`).
 *
 * Vive en su propio componente a propósito: abrirlo o cerrarlo sólo vuelve a
 * dibujar este bloque, no toda la home. Si el estado estuviera en `HomePage`, el
 * toque tendría que esperar a que React re-dibuje cientos de filas y la
 * animación arrancaría tarde, como un salto. Las tarjetas llegan como
 * `children` ya armados, así que React no las toca al cambiar `open`.
 */
function RestSection({ leagues, children }: { leagues: LeagueMatches[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const { partidos, envivo, iconos } = useMemo(() => {
    const vistos = new Set<string>();
    return {
      partidos: leagues.reduce((total, item) => total + item.matches.length, 0),
      envivo: leagues.reduce(
        (total, item) => total + item.matches.filter((match) => match.status === 'live').length,
        0,
      ),
      // Cinco países distintos: lo que cuenta es mostrar cuánto cubrimos.
      iconos: leagues.filter((item) => {
        const clave = item.logoUrl || getCountryFlagEmoji(item.country) || item.country;
        if (vistos.has(clave)) return false;
        vistos.add(clave);
        return true;
      }).slice(0, 5),
    };
  }, [leagues]);

  return (
    <>
      <button
        type="button"
        className={styles.restGroup}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.restGroupIcons} aria-hidden="true">
          {iconos.map((item) => (
            <span key={item.leagueId} className={styles.restGroupIcon}>
              {item.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- escudos de torneos de origen variado
                <img src={item.logoUrl} alt="" loading="lazy" />
              ) : (
                <span>{getCountryFlagEmoji(item.country) || (item.league.split(': ')[1] || item.league).charAt(0)}</span>
              )}
            </span>
          ))}
        </span>
        <span className={styles.restGroupText}>
          <span className={styles.restGroupTitle}>
            {leagues.length} {leagues.length === 1 ? 'competición más' : 'competiciones más'}
          </span>
          <span className={styles.restGroupMeta}>
            {partidos} {partidos === 1 ? 'partido' : 'partidos'}
            {envivo > 0 && (
              <span className={styles.restGroupLive}>
                <span className={styles.restGroupLiveDot} />
                {envivo} en vivo
              </span>
            )}
          </span>
        </span>
        <ChevronDown size={20} aria-hidden="true" className={open ? styles.restGroupChevronOpen : styles.restGroupChevron} />
      </button>
      <div className={`${styles.restPanel} ${open ? styles.restPanelOpen : ''}`}>
        <div className={styles.restPanelInner}>{children}</div>
      </div>
    </>
  );
}

// Type definitions
interface Match {
  id: string | number;
  time: string;
  home: string;
  homeLogo: string;
  homeScore?: number;
  homePenaltyScore?: number | null;
  away: string;
  awayLogo: string;
  awayScore?: number;
  awayPenaltyScore?: number | null;
  winner?: 'home' | 'away' | null;
  status: 'live' | 'scheduled' | 'finished' | 'suspended';
  /** Etiqueta del suspendido (POSTERGADO, CANCELADO, W.O.); la fila muestra la corta. */
  statusLabel?: string;
  /** Ganado por no presentación: el 21-0 / 28-0 se rotula W.O. */
  walkover?: boolean;
  minute?: string;
  homeClubId?: string;
  awayClubId?: string;
  venue?: string;
  eventLabel?: string;
  footerLabel?: string;
}

type IndividualParticipantAsset = {
  imagePath: string;
  flagEmoji: string;
};

type MatchDetailsSide = {
  image_path?: string | null;
  small_image_path?: string | null;
};

type MatchDrawEntry = {
  match_id?: string | number | null;
  home_team?: {
    country?: {
      name?: string | null;
    } | null;
  } | null;
  away_team?: {
    country?: {
      name?: string | null;
    } | null;
  } | null;
};

type MatchDetailsResponse = {
  details?: {
    home_team?: MatchDetailsSide | null;
    away_team?: MatchDetailsSide | null;
  } | null;
  draw?: Array<{
    matches?: MatchDrawEntry[] | null;
  }> | null;
};

const individualMatchAssetCache = new Map<string, {
  home: IndividualParticipantAsset;
  away: IndividualParticipantAsset;
}>();

interface LeagueMatches {
  league: string;
  leagueId: string;
  leagueUrl?: string;
  logoUrl?: string | null;
  favoriteLeagueId?: string;
  favoriteLeagueIds?: string[];
  country: string;
  flag: string;
  round: string;
  priority: number;
  matches: Match[];
}

interface PublicTournamentListItem {
  id: string;
  name: string;
  display_name?: string | null;
  country?: string | null;
  country_id?: string | null;
  external_country_id?: string | null;
  sport_id?: string | null;
  logo_url?: string | null;
  url?: string | null;
  priority?: number | null;
  type?: string | null;
  /** La temporada de esta edición. Null en los torneos del catálogo externo. */
  season_id?: string | null;
  /** La división: sólo los torneos de la base la traen (no el catálogo externo). */
  category?: string | null;
  age_grade?: string | null;
  subcategory?: string | null;
  gender?: string | null;
  union_id?: string | null;
  scope?: string | null;
  seasons?: Array<{
    seasonId?: string | null;
    season?: string | number | null;
    year?: number | null;
    startDate?: string | null;
    endDate?: string | null;
    teamsCount?: number | null;
    isActive?: boolean | null;
    current?: boolean | null;
  }> | null;
}

/**
 * El selector de ligas de la barra lateral no se parte por audiencia: se pide todo y
 * cada unión separa Competiciones / Reserva / Juveniles por dentro. La audiencia que
 * queda (`selectedAudience`) es sólo la de los PARTIDOS del día.
 */
const SIDEBAR_AUDIENCE = 'all' as const;

function isFlashScoreTournamentId(value: string): boolean {
  return /^fs-/i.test(value);
}

function isExternalTournamentRouteId(value: string): boolean {
  return /^(fs-|ras-league-|espn-league-|espn-racing-league-)/i.test(value);
}

function getRugbyCountryExternalIds(group: Pick<TournamentCountryGroup, 'externalCountryId' | 'externalCountryIds'>) {
  const ids = new Set<string>();

  (group.externalCountryIds || []).forEach((value) => {
    const id = String(value || '').trim();
    if (id) ids.add(id);
  });

  const primaryId = String(group.externalCountryId || '').trim();
  if (/^\d+$/.test(primaryId)) ids.add(primaryId);

  return [...ids];
}

function buildTournamentHref(tournament: Tournament, seasonId?: string | null) {
  const params = new URLSearchParams();
  const rawUrl = String(tournament.url || '').trim();
  const hasExternalRoute = isExternalTournamentRouteId(tournament.id);

  if (rawUrl && !rawUrl.startsWith('/tournaments/')) {
    params.set('url', rawUrl);
  }

  if (hasExternalRoute) {
    if (tournament.sportId) params.set('sport', String(tournament.sportId));
    if (tournament.name) params.set('name', tournament.displayName || tournament.name);
  }

  if (seasonId) {
    params.set('season', seasonId);
  }

  const query = params.toString();
  return `/tournaments/${tournament.id}${query ? `?${query}` : ''}`;
}

function dedupeTournamentsById(tournaments: Tournament[]) {
  const unique = new Map<string, Tournament>();
  const seenNames = new Set<string>();

  tournaments.forEach((tournament) => {
    const countryKey = normalizeTournamentLookupKey(tournament.countryId);
    const nameKey = normalizeTournamentLookupKey(tournament.displayName || tournament.name);
    const tournamentNameKey = nameKey ? `${countryKey}::${nameKey}` : '';

    if (unique.has(tournament.id) || (tournamentNameKey && seenNames.has(tournamentNameKey))) return;

    unique.set(tournament.id, tournament);
    if (tournamentNameKey) seenNames.add(tournamentNameKey);
  });

  return [...unique.values()];
}

function mapPublicTournamentToTournament(item: PublicTournamentListItem): Tournament {
  // Por el catalogo, no por el texto crudo: 'ARG' y 'Argentina' son el mismo pais.
  const countryId = resolveCountryId(item.country_id, item.country, 'international');
  const type: Tournament['type'] = item.type === 'cup'
    ? 'cup'
    : countryId === 'international'
      ? 'international'
      : 'local';

  const seasons = Array.isArray(item.seasons)
    ? item.seasons
      .map((season) => {
        const seasonId = season?.seasonId ?? season?.season;
        if (seasonId === null || seasonId === undefined || seasonId === '') return null;

        return {
          seasonId: String(seasonId),
          year: typeof season?.year === 'number' ? season.year : undefined,
          startDate: season?.startDate || undefined,
          endDate: season?.endDate || undefined,
          teamsCount: typeof season?.teamsCount === 'number' ? season.teamsCount : 0,
          isActive: season?.isActive === true || season?.current === true,
        };
      })
      .filter((season): season is Exclude<typeof season, null> => season !== null)
    : [];

  return {
    id: item.id,
    name: item.display_name || item.name,
    displayName: item.display_name || item.name,
    originalName: item.name,
    nameEs: item.display_name || item.name,
    url: item.url || `/tournaments/${item.id}`,
    type,
    sportId: (item.sport_id || 'rugby') as Tournament['sportId'],
    countryId,
    priority: typeof item.priority === 'number' ? item.priority : 0,
    logoUrl: item.logo_url || null,
    categories: item.category ? [item.category.toLowerCase()] : [],
    ageGroup: item.age_grade || undefined,
    subcategory: item.subcategory ?? null,
    gender: item.gender ?? null,
    unionId: item.union_id ?? null,
    scope: item.scope ?? null,
    seasons,
    seasonId: item.season_id || null,
    isApiManaged: true,
    dataSource: isFlashScoreTournamentId(item.id) ? 'flashscore' : 'local-db',
  };
}

// Types moved inside or imported if needed

// Generate dates for the date picker (timezone-aware)
/**
 * "Hoy", "Ayer", "Hace 3 días", "Hace 2 semanas" y, de un mes para atrás, la
 * fecha ("28 de octubre"). Antes iba `toLocaleDateString()` sin idioma: cada
 * navegador la escribía a su manera y no se leía cuán vieja era la nota.
 */
function cuandoSePublico(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  const dias = Math.floor((Date.now() - fecha.getTime()) / 86_400_000);
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (dias < 7) return `Hace ${dias} días`;
  if (dias < 30) {
    const semanas = Math.floor(dias / 7);
    return semanas === 1 ? 'Hace una semana' : `Hace ${semanas} semanas`;
  }
  return fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
}

/** Huecos de la tira de fechas antes de saber la zona (mismo largo: -7..+7). */
const DATE_PLACEHOLDERS = Array.from({ length: 15 }, (_, index) => `placeholder-${index}`);

function generateDates(timeZone: string) {
  const entries = generateLocalDateKeys(timeZone, -7, 7);
  const today = new Date();

  return entries.map(({ dateKey, offset }) => {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);

    let label = '';
    if (offset === -1) label = 'Ayer';
    else if (offset === 0) label = 'Hoy';
    else if (offset === 1) label = 'Mañana';
    else {
      label = d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', timeZone });
    }

    return {
      date: dateKey,
      label,
      dayName: d.toLocaleDateString('es-AR', { weekday: 'long', timeZone }),
      fullDate: d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone }),
      isToday: offset === 0,
    };
  });
}



// --- Memoized Sub-components for Performance ---

function getCountryFlagEmoji(countryName: unknown): string {
  if (typeof countryName !== 'string' || !countryName.trim()) return '';
  return findCountryRecord(undefined, countryName)?.flagEmoji || '';
}

function extractIndividualAssets(payload: MatchDetailsResponse, matchId: string) {
  const detailsHome = payload?.details?.home_team || {};
  const detailsAway = payload?.details?.away_team || {};
  let homeCountryName = '';
  let awayCountryName = '';

  const rounds = Array.isArray(payload?.draw) ? payload.draw : [];
  for (const round of rounds) {
    const matches = Array.isArray(round?.matches) ? round.matches : [];
    const currentMatch = matches.find((item) => String(item?.match_id || '') === matchId);
    if (!currentMatch) continue;
    homeCountryName = currentMatch?.home_team?.country?.name || '';
    awayCountryName = currentMatch?.away_team?.country?.name || '';
    break;
  }

  return {
    home: {
      imagePath: detailsHome?.image_path || detailsHome?.small_image_path || '',
      flagEmoji: getCountryFlagEmoji(homeCountryName),
    },
    away: {
      imagePath: detailsAway?.image_path || detailsAway?.small_image_path || '',
      flagEmoji: getCountryFlagEmoji(awayCountryName),
    },
  };
}

function IndividualMatchAvatar({
  matchId,
  sportId,
  side,
  fallbackLogo,
  name,
  styles,
}: {
  matchId: string;
  sportId: string;
  side: 'home' | 'away';
  fallbackLogo?: string;
  name: string;
  styles: any;
}) {
  const [asset, setAsset] = useState<IndividualParticipantAsset>(() => {
    const cached = individualMatchAssetCache.get(matchId);
    return cached ? (side === 'home' ? cached.home : cached.away) : { imagePath: '', flagEmoji: '' };
  });
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    if (sportId !== 'tennis') return;
    if (!matchId) return;

    if (individualMatchAssetCache.has(matchId)) return;

    const controller = new AbortController();

    fetch(`/api/matches/${encodeURIComponent(matchId)}?sport=${encodeURIComponent(sportId)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((res) => res.ok ? res.json() as Promise<MatchDetailsResponse> : null)
      .then((payload) => {
        if (!payload || controller.signal.aborted) return;
        const next = extractIndividualAssets(payload, matchId);
        individualMatchAssetCache.set(matchId, next);
        setAsset(side === 'home' ? next.home : next.away);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [matchId, side, sportId]);

  const preferredLogo = fallbackLogo && fallbackLogo !== failedSrc ? fallbackLogo : '';
  const resolvedImage = preferredLogo || asset.imagePath;

  if (resolvedImage) {
    return (
      <img
        src={resolvedImage}
        alt={name}
        className={styles.logoImgRound}
        onError={() => {
          setFailedSrc(resolvedImage);
        }}
      />
    );
  }

  if (asset.flagEmoji) {
    return <span className={styles.flagAvatar} aria-hidden>{asset.flagEmoji}</span>;
  }

  return (
    <span className={styles.logoFallback}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
      </svg>
    </span>
  );
}

const MatchRow = memo(({ match, selectedSport, styles, isIndividualSport, showClubFavorites, isClubFavorite, onToggleClubFavorite }: { 
  match: Match & { _dateTime: string }, 
  selectedSport: any, 
  styles: any,
  isIndividualSport: boolean,
  showClubFavorites?: boolean,
  isClubFavorite?: (clubId: string) => boolean,
  onToggleClubFavorite?: (clubId: string, clubName: string, logoUrl?: string) => void,
}) => {
  const homeClubId = typeof match.homeClubId === 'string' ? match.homeClubId.trim() : '';
  const awayClubId = typeof match.awayClubId === 'string' ? match.awayClubId.trim() : '';
  const canToggleHomeClub = Boolean(showClubFavorites && homeClubId);
  const canToggleAwayClub = Boolean(showClubFavorites && awayClubId);
  const isHomeClubFavorite = canToggleHomeClub && isClubFavorite ? isClubFavorite(homeClubId) : false;
  const isAwayClubFavorite = canToggleAwayClub && isClubFavorite ? isClubFavorite(awayClubId) : false;
  const shouldEnhanceIndividualAvatar = isIndividualSport && selectedSport?.id === 'tennis';

  const handleClubFavoriteClick = (
    event: MouseEvent<HTMLButtonElement>,
    clubId: string,
    clubName: string,
    logoUrl?: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    onToggleClubFavorite?.(clubId, clubName, logoUrl);
  };

  return (
    <Link
      href={`/matches/${match.id}`}
      className={`${styles.matchRow} ${match.status === 'live' ? styles.matchRowLive : ''}`}
      data-status={match.status}
      data-wide-score={String(match.homeScore ?? '').length >= 3 || String(match.awayScore ?? '').length >= 3 ? 'true' : undefined}
    >
      <div className={styles.matchTime}>
        {match.status === 'live' ? (
          /* Sin minuto: la portada no sabe a qué hora se dio el kick-off de
             verdad, y un reloj virtual desde el horario programado marcaba 97'
             en un partido que iba por el 2T. Acá alcanza con decir que está en
             juego; el minuto real vive en la ficha del partido. */
          <span className={styles.matchLive}>
            <span className={styles.matchLiveDot}></span>
            En vivo
          </span>
        ) : match.status === 'finished' ? (
          <span className={styles.matchFinished}>{match.walkover ? 'W.O.' : 'FT'}</span>
        ) : match.status === 'suspended' ? (
          /* Sin horario: anunciar la hora de un partido que no se juega manda
             a la gente a una cancha vacía. */
          <span className={styles.matchSuspended} title={match.statusLabel || 'Suspendido'}>
            {etiquetaCortaDeSuspendido(match.statusLabel)}
          </span>
        ) : (
          <span className={styles.matchTimeText}>{match.time}</span>
        )}
      </div>

      <div className={styles.matchTeams}>
        <div className={`${styles.matchTeam} ${match.winner ? (match.winner === 'home' ? styles.winner : '') : (match.homeScore != null && match.awayScore != null && match.homeScore >= match.awayScore ? styles.winner : '')}`}>
          <div className={styles.matchTeamIdentity}>
            <span className={`${styles.teamLogo} ${isIndividualSport ? styles.teamLogoRound : ''}`}>
              {shouldEnhanceIndividualAvatar ? (
                <IndividualMatchAvatar
                  key={`home-${match.id}-${match.homeLogo || 'none'}`}
                  matchId={String(match.id)}
                  sportId={selectedSport?.id || 'tennis'}
                  side="home"
                  fallbackLogo={match.homeLogo}
                  name={match.home}
                  styles={styles}
                />
              ) : match.homeLogo ? (
                <img
                  src={match.homeLogo}
                  alt={match.home}
                  className={isIndividualSport ? styles.logoImgRound : styles.logoImgSquare}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.style.display = 'none';
                    (e.currentTarget.nextElementSibling as HTMLElement)?.style.removeProperty('display');
                  }}
                />
              ) : null}
              <span className={styles.logoFallback} style={shouldEnhanceIndividualAvatar || match.homeLogo ? { display: 'none' } : {}}>
                {isIndividualSport ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                )}
              </span>
            </span>
            <span className={styles.teamName}>{match.home}</span>
            {canToggleHomeClub ? (
              <button
                type="button"
                className={`${styles.clubFavoriteBtn} ${isHomeClubFavorite ? styles.clubFavoriteBtnActive : ''}`}
                onClick={(event) => handleClubFavoriteClick(event, homeClubId, match.home, match.homeLogo)}
                aria-label={isHomeClubFavorite ? `Dejar de seguir a ${match.home}` : `Seguir a ${match.home}`}
                title={isHomeClubFavorite ? 'Dejar de seguir' : 'Seguir'}
              >
                <Star size={13} fill={isHomeClubFavorite ? 'currentColor' : 'none'} />
              </button>
            ) : null}
          </div>
          <span className={styles.teamScoreGroup}>
            <span className={styles.teamScore}>{match.homeScore ?? '-'}</span>
            {match.homePenaltyScore != null ? (
              <span className={styles.teamPenaltyScore} title="Penales">({match.homePenaltyScore})</span>
            ) : null}
          </span>
        </div>
        <div className={`${styles.matchTeam} ${match.winner ? (match.winner === 'away' ? styles.winner : '') : (match.homeScore != null && match.awayScore != null && match.awayScore >= match.homeScore ? styles.winner : '')}`}>
          <div className={styles.matchTeamIdentity}>
            <span className={`${styles.teamLogo} ${isIndividualSport ? styles.teamLogoRound : ''}`}>
              {shouldEnhanceIndividualAvatar ? (
                <IndividualMatchAvatar
                  key={`away-${match.id}-${match.awayLogo || 'none'}`}
                  matchId={String(match.id)}
                  sportId={selectedSport?.id || 'tennis'}
                  side="away"
                  fallbackLogo={match.awayLogo}
                  name={match.away}
                  styles={styles}
                />
              ) : match.awayLogo ? (
                <img
                  src={match.awayLogo}
                  alt={match.away}
                  className={isIndividualSport ? styles.logoImgRound : styles.logoImgSquare}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.style.display = 'none';
                    (e.currentTarget.nextElementSibling as HTMLElement)?.style.removeProperty('display');
                  }}
                />
              ) : null}
              <span className={styles.logoFallback} style={shouldEnhanceIndividualAvatar || match.awayLogo ? { display: 'none' } : {}}>
                {isIndividualSport ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                )}
              </span>
            </span>
            <span className={styles.teamName}>{match.away}</span>
            {canToggleAwayClub ? (
              <button
                type="button"
                className={`${styles.clubFavoriteBtn} ${isAwayClubFavorite ? styles.clubFavoriteBtnActive : ''}`}
                onClick={(event) => handleClubFavoriteClick(event, awayClubId, match.away, match.awayLogo)}
                aria-label={isAwayClubFavorite ? `Dejar de seguir a ${match.away}` : `Seguir a ${match.away}`}
                title={isAwayClubFavorite ? 'Dejar de seguir' : 'Seguir'}
              >
                <Star size={13} fill={isAwayClubFavorite ? 'currentColor' : 'none'} />
              </button>
            ) : null}
          </div>
          <span className={styles.teamScoreGroup}>
            <span className={styles.teamScore}>{match.awayScore ?? '-'}</span>
            {match.awayPenaltyScore != null ? (
              <span className={styles.teamPenaltyScore} title="Penales">({match.awayPenaltyScore})</span>
            ) : null}
          </span>
        </div>
      </div>
    </Link>
  );
  });

const MotorsportMatchRow = memo(({ match, styles }: {
  match: Match & { _dateTime: string },
  styles: any,
}) => {
  const isLive = match.status === 'live';
  const isFinished = match.status === 'finished';
  const isSuspended = match.status === 'suspended';
  const statusLabel = isLive ? 'Live' : isFinished ? 'Final' : isSuspended ? (match.statusLabel || 'Suspendido') : 'Scheduled';
  const footerLabel = match.footerLabel || (isLive ? 'Telemetry' : isFinished ? 'Race data' : 'Event details');

  return (
    <Link
      href={`/matches/${match.id}`}
      className={`${styles.motorsportHomeRow} ${isLive ? styles.motorsportHomeRowLive : ''}`}
    >
      <div className={styles.motorsportHomeRowTop}>
        <div className={styles.motorsportHomeRowHeader}>
          <span className={styles.motorsportHomeRowSeries}>{match.away}</span>
          <h3 className={styles.motorsportHomeRowTitle}>{match.home}</h3>
          <div className={styles.motorsportHomeRowMeta}>
            {/* La hora de un evento suspendido no se anuncia. */}
            {match.time && !isSuspended && <span>{isFinished ? 'Finished' : match.time}</span>}
            {match.venue && <span>{match.venue}</span>}
          </div>
        </div>
        <span className={`${styles.motorsportHomeRowStatus} ${isLive ? styles.motorsportHomeRowStatusLive : ''}`}>
          {statusLabel}
        </span>
      </div>
      <div className={styles.motorsportHomeRowFooter}>
        <span className={styles.motorsportHomeRowFooterLabel}>{footerLabel}</span>
        <span className={styles.motorsportHomeRowFooterAction}>Open</span>
      </div>
    </Link>
  );
});

MotorsportMatchRow.displayName = 'MotorsportMatchRow';

// Update the display name for dev tools
MatchRow.displayName = 'MatchRow';

/** El lugar de la lista mientras carga: dos tarjetas de torneo con las mismas clases
 *  que las reales, así miden lo mismo en cada ancho y la página no salta al llegar. */
function FeedSkeleton() {
  return (
    <>
      <span className={styles.soloLector} role="status">Cargando partidos</span>
      {[3, 2].map((filas, tarjeta) => (
        <div key={tarjeta} className={styles.leagueSection} aria-hidden="true">
          <div className={styles.leagueSectionHeader}>
            <span className={styles.fantasma} style={{ width: tarjeta === 0 ? '46%' : '34%' }} />
          </div>
          <div className={styles.matchesList}>
            {Array.from({ length: filas }, (_, fila) => (
              <div key={fila} className={`${styles.matchRow} ${styles.matchRowFantasma}`}>
                <span className={styles.fantasma} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

export default function HomePage() {

  const [selectedDate, setSelectedDate] = useState('');
  const [dates, setDates] = useState<ReturnType<typeof generateDates>>([]);
  const [news, setNews] = useState<any[]>([]);
  const [manualTournamentsList, setManualTournamentsList] = useState<Tournament[]>([]);
  // Contestaron (bien o mal) las dos fuentes del selector de ligas. Hasta entonces
  // la lista sería parcial y se reordenaría sola al llegar la segunda.
  const [manualesListos, setManualesListos] = useState(false);
  const [resumenListo, setResumenListo] = useState(false);
  // Las uniones con región: de ahí sale el orden territorial de cada país.
  const [leagueUnions, setLeagueUnions] = useState<UnionConRegion[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    earlyFetch('/api/public/unions', { signal: controller.signal })
      .then((response) => response.json())
      .then((payload) => {
        if (Array.isArray(payload?.data)) setLeagueUnions(payload.data as UnionConRegion[]);
      })
      .catch(() => { /* sin regiones el selector queda como lista plana */ });
    return () => controller.abort();
  }, []);
  const [rugbyCountrySummaries, setRugbyCountrySummaries] = useState<RugbyPublicCountrySummary[]>([]);
  const [rugbyCountryGroups, setRugbyCountryGroups] = useState<Record<string, RugbyCountryGroupState>>({});
  const [rugbyPublicCatalogReady, setRugbyPublicCatalogReady] = useState(false);
  const [showLiveOnly, setShowLiveOnly] = useState(false);
  const [selectedAudience, setSelectedAudience] = useState<TournamentAudience>('mayores');

  const { selectedSport, setSelectedSport, activeSports } = useSport();
  // El tenis no pasa por `useMatchesStore`: tiene su propia ruta y su
  // propio modelo (ver src/types/tennis.ts). El feed genérico se apaga
  // entero para este deporte en vez de intentar traducirlo.
  const esTenis = selectedSport?.id === 'tennis';
  const { favoriteSportIds } = useUserPreferences();
  // Sort active sports: favorites first, then rest in original order
  const sortedActiveSports = useMemo(() => {
    if (favoriteSportIds.length === 0) return activeSports;
    return [...activeSports].sort((a, b) => {
      const aFav = favoriteSportIds.includes(a.id);
      const bFav = favoriteSportIds.includes(b.id);
      if (aFav && !bFav) return -1;
      if (!aFav && bFav) return 1;
      return 0;
    });
  }, [activeSports, favoriteSportIds]);

  const [expandedCountries, setExpandedCountries] = useState<Set<string>>(new Set(['international']));
  const [expandedLeagueIds, setExpandedLeagueIds] = useState<Set<string>>(new Set()); // Level 2 Accordion
  const [collapsedLeagues, setCollapsedLeagues] = useState<Set<string>>(new Set()); // Main Content Collapse
  const [leagueShown, setLeagueShown] = useState<Record<string, number>>({}); // "Ver más partidos" / "Cargar más"
  const [searchQuery, setSearchQuery] = useState('');
  const [isSportMenuOpen, setIsSportMenuOpen] = useState(false);
  const dateListRef = useRef<HTMLDivElement>(null);
  const activeDateRef = useRef<HTMLButtonElement>(null);

  // Detect user timezone once (stable across re-renders)
  const userTimeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  // País del visitante: la región de su idioma ("es-AR" → "AR") y, si el idioma
  // no la trae ("es-419"), su zona horaria. Se lee en el efecto y no en el render
  // para que servidor y cliente dibujen lo mismo.
  const [userRegion, setUserRegion] = useState('');
  useEffect(() => {
    try {
      const language = navigator.languages?.[0] || navigator.language || '';
      const region = language.match(/[-_]([A-Za-z]{2})\b/)?.[1];
      setUserRegion(region ? region.toUpperCase() : regionFromTimeZone(userTimeZone));
    } catch {
      setUserRegion('');
    }
  }, [userTimeZone]);

  // Favorites hook
  // `favorites` sale de acá y no de otra llamada al hook adentro del ticker: son
  // los mismos seguidos y el hook no comparte estado entre instancias, así que
  // pedirlo dos veces son dos consultas a Supabase para el mismo dato.
  const { favorites, toggleFavorite, toggleLeagueFavorite, isLeagueFavorite, isFavorite } = useFavorites();

  const isClubFavorite = useCallback(
    (clubId: string) => isFavorite(clubId, 'club'),
    [isFavorite],
  );

  const toggleClubFavorite = useCallback((clubId: string, clubName: string, logoUrl?: string) => {
    void toggleFavorite({
      id: clubId,
      entity_type: 'club',
      name: clubName,
      logo_url: logoUrl || null,
      type_label: 'Club',
    });
  }, [toggleFavorite]);

  const getLeagueFavoriteIds = useCallback((league: LeagueMatches) => {
    const rawIds = league.favoriteLeagueIds?.length
      ? league.favoriteLeagueIds
      : [league.favoriteLeagueId || league.leagueId];

    return Array.from(new Set(rawIds.map((value) => String(value || '').trim()).filter(Boolean)));
  }, []);

  const isLeagueGroupFavorite = useCallback((league: LeagueMatches) => (
    getLeagueFavoriteIds(league).some((leagueId) => isLeagueFavorite(leagueId))
  ), [getLeagueFavoriteIds, isLeagueFavorite]);

  const toggleLeagueGroupFavorite = useCallback(async (league: LeagueMatches) => {
    const leagueIds = getLeagueFavoriteIds(league);
    const followedIds = leagueIds.filter((leagueId) => isLeagueFavorite(leagueId));

    if (followedIds.length > 0) {
      await Promise.all(
        followedIds.map((leagueId) => toggleLeagueFavorite(leagueId, {
          name: league.league,
          logo_url: league.logoUrl || null,
          sportId: selectedSport.id,
          forceIsFavorite: false,
        })),
      );
      return;
    }

    const primaryLeagueId = leagueIds[0] || league.leagueId;
    await toggleLeagueFavorite(primaryLeagueId, {
      name: league.league,
      logo_url: league.logoUrl || null,
      sportId: selectedSport.id,
      forceIsFavorite: true,
    });
  }, [getLeagueFavoriteIds, isLeagueFavorite, selectedSport.id, toggleLeagueFavorite]);

  // Sports list handled by context (to respect global configuration)

  // Get tournaments for selected sport
  const allTournaments = useMemo(() => {
    if (selectedSport.id === 'football') return buildEspnFootballTournaments();
    return getTournamentsBySport(selectedSport.id);
  }, [selectedSport.id]);
  const internationalTournaments = useMemo(() => {
    if (selectedSport.id === 'football') return getEspnFootballInternationalTournaments();
    return getInternationalTournamentsBySport(selectedSport.id);
  }, [selectedSport.id]);
  const loadedRugbyPublicTournaments = useMemo(
    () => Object.values(rugbyCountryGroups).flatMap((group) => group.tournaments),
    [rugbyCountryGroups],
  );
  const hasRugbyPublicCatalog = selectedSport.id === 'rugby' && rugbyPublicCatalogReady;
  const ligasCargando = !manualesListos || (selectedSport.id === 'rugby' && !resumenListo);

  // Group local tournaments by country
  const localTournaments = useMemo(() => {
    const sportManualTournaments = manualTournamentsList.filter(t => t.sportId === selectedSport.id);
    const externalRugbyTournaments = selectedSport.id === 'rugby' ? loadedRugbyPublicTournaments : [];
    const combined = dedupeTournamentsById([...sportManualTournaments, ...allTournaments, ...externalRugbyTournaments]);
    return combined.filter((tournament) => {
      if (tournament.type !== 'local' && tournament.type !== 'cup') {
        return false;
      }

      return matchesTournamentAudience({
        ageGroup: tournament.ageGroup,
        categories: tournament.categories,
        isYouth: tournament.isYouth,
        name: tournament.name,
        displayName: tournament.displayName || tournament.nameEs,
        originalName: tournament.originalName,
      }, SIDEBAR_AUDIENCE);
    });
  }, [allTournaments, loadedRugbyPublicTournaments, manualTournamentsList, selectedSport.id]);

  const groupedTournaments = useMemo(() => {
    const grouped = groupTournamentsByCountry(localTournaments);

    if (!hasRugbyPublicCatalog) {
      return grouped;
    }

    const merged: Record<string, TournamentCountryGroup> = { ...grouped };

    // Dos resumenes pueden caer en el mismo pais ('ARG' de base y 'Argentina'
    // del proveedor): se suman los contadores y se juntan los ids externos, en
    // vez de pisar uno con el otro.
    const summariesSeen = new Set<string>();

    rugbyCountrySummaries.forEach((summary) => {
      const countryId = resolveCountryId(summary.id, summary.name, summary.id);
      // "World" del proveedor ya tiene su seccion arriba, y como pais no
      // cargaria nada: loadRugbyCountryTournaments lo saltea. Sin este corte
      // aparecia un segundo "Internacional" entre India e Irlanda.
      if (countryId === 'international') return;
      const existing = merged[countryId];
      const state = rugbyCountryGroups[countryId];
      const alreadyMerged = summariesSeen.has(countryId);
      summariesSeen.add(countryId);

      const countryRecord = findCountryRecord(countryId, summary.name);
      const externalCountryIds = Array.from(new Set([
        ...(existing?.externalCountryIds || []),
        ...(summary.external_country_ids || []),
        ...(state?.externalCountryIds || []),
      ].filter(Boolean)));

      const summaryCount = typeof summary.tournament_count === 'number' ? summary.tournament_count : null;
      const previousCount = alreadyMerged && typeof existing?.tournamentCount === 'number' ? existing.tournamentCount : 0;

      merged[countryId] = {
        countryName: countryRecord?.nameEs || countryRecord?.name || existing?.countryName || summary.name,
        flagEmoji: summary.flag || existing?.flagEmoji || '',
        tournaments: existing?.tournaments || state?.tournaments || [],
        externalCountryId: externalCountryIds[0] || summary.external_country_id,
        externalCountryIds,
        tournamentCount: state?.tournamentCount
          ?? (summaryCount === null && !alreadyMerged ? existing?.tournamentCount ?? null : (summaryCount ?? 0) + previousCount),
        loading: state?.loading ?? false,
        loaded: state?.loaded ?? false,
        error: state?.error ?? null,
      };
    });

    return merged;
  }, [hasRugbyPublicCatalog, localTournaments, rugbyCountryGroups, rugbyCountrySummaries]);

  const tournamentAudienceById = useMemo(() => {
    const map = new Map<string, TournamentAudience>();
    const catalog = [...manualTournamentsList, ...allTournaments, ...internationalTournaments, ...loadedRugbyPublicTournaments];

    catalog.forEach((tournament) => {
      map.set(tournament.id, resolveTournamentAudience({
        ageGroup: tournament.ageGroup,
        categories: tournament.categories,
        isYouth: tournament.isYouth,
        name: tournament.name,
        displayName: tournament.displayName || tournament.nameEs,
        originalName: tournament.originalName,
      }));
    });

    return map;
  }, [allTournaments, internationalTournaments, loadedRugbyPublicTournaments, manualTournamentsList]);

  const tournamentAudienceByName = useMemo(() => {
    const map = new Map<string, TournamentAudience>();
    const catalog = [...manualTournamentsList, ...allTournaments, ...internationalTournaments, ...loadedRugbyPublicTournaments];

    const registerName = (value: string | null | undefined, audience: TournamentAudience) => {
      const key = normalizeTournamentLookupKey(value);
      if (!key || map.has(key)) return;
      map.set(key, audience);
    };

    catalog.forEach((tournament) => {
      const audience = resolveTournamentAudience({
        ageGroup: tournament.ageGroup,
        categories: tournament.categories,
        isYouth: tournament.isYouth,
        name: tournament.name,
        displayName: tournament.displayName || tournament.nameEs,
        originalName: tournament.originalName,
      });

      registerName(tournament.name, audience);
      registerName(tournament.displayName, audience);
      registerName(tournament.nameEs, audience);
      registerName(tournament.originalName, audience);
    });

    return map;
  }, [allTournaments, internationalTournaments, loadedRugbyPublicTournaments, manualTournamentsList]);

  const resolveMatchAudience = useCallback((tournament: { id?: string | null; name?: string | null; country?: string | null }) => {
    if (tournament.id) {
      const storedAudience = tournamentAudienceById.get(tournament.id);
      if (storedAudience) return storedAudience;

      const staticTournament = getTournamentById(tournament.id);
      if (staticTournament) {
        return resolveTournamentAudience({
          ageGroup: staticTournament.ageGroup,
          categories: staticTournament.categories,
          isYouth: staticTournament.isYouth,
          name: staticTournament.name,
          displayName: staticTournament.displayName || staticTournament.nameEs,
          originalName: staticTournament.originalName,
        });
      }
    }

    const cleanedName = cleanLeagueName(tournament.name || '', tournament.country || null);
    const byCleanName = tournamentAudienceByName.get(normalizeTournamentLookupKey(cleanedName));
    if (byCleanName) return byCleanName;

    const byRawName = tournamentAudienceByName.get(normalizeTournamentLookupKey(tournament.name));
    if (byRawName) return byRawName;

    return resolveTournamentAudience({ name: cleanedName || tournament.name });
  }, [tournamentAudienceById, tournamentAudienceByName]);

  const shouldIncludeMatchForAudience = useCallback((tournament: { id?: string | null; name?: string | null; country?: string | null }) => {
    // Las dos pestañas usan el mismo resolutor. Antes la de mayores devolvía
    // `true` para todo —para no perder partidos de días vecinos que llegan de la
    // API sin catálogo— y el efecto era que "URBA: Menores de 15" y las
    // Intermedias aparecían en la portada principal, que es justo de donde el
    // segmento las tiene que sacar.
    //
    // No hace falta el atajo: `resolveTournamentAudience` cae en `mayores`
    // cuando no reconoce ninguna pista, así que un torneo desconocido sigue
    // entrando. Sólo se va el que se puede clasificar como juvenil o reserva.
    // El Argentino Juvenil entra en las dos: es de M17 pero es de seleccionados,
    // y el hincha lo busca en la portada. Se pregunta por el nombre porque acá no
    // hay más que eso — el partido llega del feed, sin grado ni categoría.
    if (isDualAudienceTournament({ name: tournament.name })) return true;

    return resolveMatchAudience(tournament) === selectedAudience;
  }, [resolveMatchAudience, selectedAudience]);

  // Filter logic
  const filteredInternational = useMemo(() => {
    const baseInternationalTournaments = internationalTournaments;

    const audienceFiltered = baseInternationalTournaments.filter((tournament) => (
      matchesTournamentAudience({
        ageGroup: tournament.ageGroup,
        categories: tournament.categories,
        isYouth: tournament.isYouth,
        name: tournament.name,
        displayName: tournament.displayName || tournament.nameEs,
        originalName: tournament.originalName,
      }, SIDEBAR_AUDIENCE)
    ));

    // Sort by priority (descending) so the most important tournaments
    // (e.g. FIFA World Cup) are always included in the top N.
    const sortedByPriority = [...audienceFiltered].sort(
      (a, b) => (b.priority ?? 0) - (a.priority ?? 0),
    );

    if (!searchQuery) {
      // For football we keep the full ESPN catalog (it's grouped by
      // confederation in the UI). Other sports stay sliced to 10.
      return selectedSport.id === 'football' ? sortedByPriority : sortedByPriority.slice(0, 10);
    }
    return sortedByPriority.filter(t =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [internationalTournaments, searchQuery, selectedSport.id]);

  // Sub-grouping for football's international section (CONMEBOL / UEFA / FIFA / etc.)
  const internationalConfederationGroups = useMemo(() => {
    if (selectedSport.id !== 'football') return [];
    const labels: Record<string, { name: string; flag: string; order: number }> = {
      'international': { name: 'FIFA', flag: '🏆', order: 0 },
      'europe': { name: 'UEFA', flag: '🇪🇺', order: 1 },
      'south-america': { name: 'CONMEBOL', flag: '🌎', order: 2 },
      'north-central-america': { name: 'CONCACAF', flag: '🌎', order: 3 },
      'africa': { name: 'CAF', flag: '🌍', order: 4 },
      'asia': { name: 'AFC', flag: '🌏', order: 5 },
      'oceania': { name: 'OFC', flag: '🌏', order: 6 },
    };
    const buckets = new Map<string, Tournament[]>();
    for (const tournament of filteredInternational) {
      const key = tournament.countryId || 'international';
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(tournament);
    }
    return Array.from(buckets.entries())
      .map(([key, tournaments]) => {
        const meta = labels[key] || { name: key.toUpperCase(), flag: '🌐', order: 99 };
        return { key, ...meta, tournaments };
      })
      .sort((a, b) => a.order - b.order);
  }, [filteredInternational, selectedSport.id]);

  const filteredGroups = useMemo(() => {
    if (!searchQuery) return groupedTournaments;

    const filtered: typeof groupedTournaments = {};
    Object.entries(groupedTournaments).forEach(([countryId, group]) => {
      const matchingTournaments = group.tournaments.filter(t =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        group.countryName.toLowerCase().includes(searchQuery.toLowerCase())
      );
      const matchesCountry = group.countryName.toLowerCase().includes(searchQuery.toLowerCase());
      if (matchingTournaments.length > 0 || matchesCountry) {
        filtered[countryId] = { ...group, tournaments: matchesCountry ? group.tournaments : matchingTournaments };
      }
    });
    return filtered;
  }, [groupedTournaments, searchQuery]);

  // Matches via unified hook (cache + prefetch 7 days + live polling)
  const { matches, loading, error: sourceError } = useMatchesStore(selectedDate, selectedSport.id, {
    prefetchWindowDays: 0,
    livePollIntervalMs: 60_000,
    runInitialLivePoll: false,
  });

  const loadedRugbyTournamentMap = useMemo(() => (
    new Map(loadedRugbyPublicTournaments.map((tournament) => [tournament.id, tournament]))
  ), [loadedRugbyPublicTournaments]);

  // --- Dynamic Matches Data Implementation ---
  const matchesByLeague = useMemo<LeagueMatches[]>(() => {
    const groups: Record<string, LeagueMatches> = {};
    // Secondary index to deduplicate tournaments by country+name across different IDs
    const dedupByKey = new Map<string, string>();
    // Strip a redundant country prefix that FlashScore sometimes embeds in tournament names.
    // e.g. countryName="South America", name="SOUTH AMERICA: Super Rugby Americas"
    // → cleaned = "Super Rugby Americas"
    matches.forEach(match => {
      try {
        const tournament = match?.tournament;
        if (!tournament) return;
        if (!shouldIncludeMatchForAudience(tournament)) return;

        const overriddenTournament = tournament.id ? loadedRugbyTournamentMap.get(String(tournament.id)) : undefined;
        const rawCountryName = overriddenTournament
          ? (getCountryById(overriddenTournament.countryId || '')?.name || overriddenTournament.countryId || getTournamentCountryName(tournament))
          : getTournamentCountryName(tournament);
        // Mayúscula inicial de cada palabra. `\b\w` fallaba con las tildes: la "ñ" no es
        // `\w`, así que "españa" quedaba "EspañA".
        const countryName = String(rawCountryName || 'Internacional')
          .replace(/(^|[\s-])(\p{L})/gu, (_match: string, lead: string, letter: string) => `${lead}${letter.toUpperCase()}`);
        const tournamentName = String(overriddenTournament?.displayName || overriddenTournament?.name || tournament.name || 'Competencia');
        const tournamentPriority = Math.max(
          getTournamentPriority(tournament),
          overriddenTournament ? getTournamentPriority(overriddenTournament) : 0,
        );
        const cleanedName = cleanLeagueName(tournamentName, countryName) || 'Competencia';
        const isMotorsportGroup = selectedSport.id === 'motorsport';
        // Providers split a competition into one "tournament" per stage (Play Offs,
        // 9th-12th places, ...), each with its own id and a stage-suffixed name. The
        // tournament URL is the only identifier they share, so it wins as the dedup
        // key; without one we fall back to country+name.
        const tournamentUrl = typeof (tournament as any)?.url === 'string' ? (tournament as any).url.trim() : '';
        const dedupKey = tournamentUrl
          ? `url::${tournamentUrl.toLowerCase()}`
          : `${countryName.toLowerCase()}::${cleanedName.toLowerCase()}`;

        const existingId = dedupByKey.get(dedupKey);
        const fallbackGroupKey = `${countryName.toLowerCase()}::${cleanedName.toLowerCase()}`;
        const groupKey = isMotorsportGroup
          ? `${String(tournament.id || 'motorsport')}::${String(match.id || fallbackGroupKey)}`
          : String(existingId || tournament.id || fallbackGroupKey);
        const favoriteLeagueId = String(tournament.id || groupKey);

        if (!groups[groupKey]) {
          groups[groupKey] = {
            league: `${countryName}: ${cleanedName}`,
            leagueId: groupKey,
            leagueUrl: tournamentUrl || undefined,
            logoUrl: overriddenTournament?.logoUrl || (tournament as any)?.logoUrl || (tournament as any)?.logo_url || null,
            favoriteLeagueId,
            favoriteLeagueIds: favoriteLeagueId ? [favoriteLeagueId] : [],
            country: countryName,
            flag: '',
            round: formatMatchRoundLabel(match.roundId),
            priority: tournamentPriority,
            matches: []
          };
          if (!isMotorsportGroup) {
            dedupByKey.set(dedupKey, groupKey);
          }
        } else {
          if (tournamentPriority > groups[groupKey].priority) {
            groups[groupKey].priority = tournamentPriority;
          }
          // Stages merged under one URL can arrive in any order, and a stage name always
          // extends the competition name ("Mineiro U20" → "Mineiro U20 - Losers stage").
          // Keeping the shortest one makes the header the competition, not whichever
          // stage happened to be listed first.
          const groupTitle = `${countryName}: ${cleanedName}`;
          if (groupTitle.length < groups[groupKey].league.length) {
            groups[groupKey].league = groupTitle;
          }
        }

        if (favoriteLeagueId) {
          const currentFavoriteIds = groups[groupKey].favoriteLeagueIds || [];
          if (!currentFavoriteIds.includes(favoriteLeagueId)) {
            currentFavoriteIds.push(favoriteLeagueId);
          }
          groups[groupKey].favoriteLeagueIds = currentFavoriteIds;
        }

        const { localTime: timeStr } = toLocalMatch(match.dateTime, userTimeZone);
        const normalizedMatchStatus = String(match.status || '').trim().toLowerCase();

        /* El estado sale del resolvedor, no de dos comparaciones sueltas: antes
           'postponed' y 'cancelled' caían a "scheduled" y la fila anunciaba el
           horario de un partido que no se juega. */
        const estadoResuelto = resolverEstado(match.status);
        let status: 'live' | 'scheduled' | 'finished' | 'suspended' = 'scheduled';
        if (estadoResuelto.estado === 'en-vivo' || estadoResuelto.estado === 'entretiempo') status = 'live';
        if (estadoResuelto.estado === 'finalizado') status = 'finished';
        if (estadoResuelto.estado === 'suspendido') status = 'suspended';

        /* Un postergado no lleva marcador aunque el proveedor mande ceros; un
           W.O. o un abandonado sí pueden (muestraMarcador lo decide). */
        const marcadorVisible = estadoResuelto.muestraMarcador;

        groups[groupKey].matches.push({
          id: match.id,
          time: timeStr,
          home: String(match.homeTeam?.name || 'Local'),
          homeLogo: resolveTeamLogo(match.homeTeam),
          homeScore: !marcadorVisible ? null : (typeof match.score?.home === 'number' ? match.score.home : (status === 'suspended' ? null : 0)),
          homePenaltyScore: hasMatchPenaltyShootout(match) ? (getMatchPenaltyScore(match)?.home ?? null) : null,
          away: String(match.awayTeam?.name || 'Visita'),
          awayLogo: resolveTeamLogo(match.awayTeam),
          awayScore: !marcadorVisible ? null : (typeof match.score?.away === 'number' ? match.score.away : (status === 'suspended' ? null : 0)),
          awayPenaltyScore: hasMatchPenaltyShootout(match) ? (getMatchPenaltyScore(match)?.away ?? null) : null,
          winner: status === 'suspended' ? null : getMatchWinnerByScore(match),
          status: status,
          statusLabel: status === 'suspended' ? estadoResuelto.etiqueta : undefined,
          walkover: match.score?.walkover === true,
          // minutes will be calculated by the MatchRow component using the original dateTime
          minute: (match.clock?.period === 'HT' || match.clock?.period === 'ET' || match.clock?.period === 'Final') ? match.clock.period : undefined,
          _dateTime: match.dateTime, // Preserve for real-time calculation
          homeClubId: match.homeClubId,
          awayClubId: match.awayClubId,
          venue: match.venue || undefined,
          eventLabel: (match as any).eventName || undefined,
          footerLabel: normalizedMatchStatus === 'live'
            ? 'Telemetry'
            : (normalizedMatchStatus === 'final' || normalizedMatchStatus === 'finished' || normalizedMatchStatus === 'ft')
              ? 'Race data'
              : 'Event details',
        } as any);
      } catch (error) {
        console.error('[HomePage] Error rendering match row:', error, match);
      }
    });

    const leaguesArray = Object.values(groups);

    // Sort: favorited leagues first, then tournament priority, then alphabetically by name
    return leaguesArray.sort((a, b) => {
      const aIsFavorite = isLeagueGroupFavorite(a);
      const bIsFavorite = isLeagueGroupFavorite(b);

      if (aIsFavorite && !bIsFavorite) return -1;
      if (!aIsFavorite && bIsFavorite) return 1;
      if (a.priority !== b.priority) return b.priority - a.priority;
      return a.league.localeCompare(b.league);
    });
  }, [isLeagueGroupFavorite, loadedRugbyTournamentMap, matches, selectedSport.id, shouldIncludeMatchForAudience, userTimeZone]);

  const favoriteClubMatches = useMemo(() => {
    const result: (Match & { leagueName: string; leagueHref: string })[] = [];
    const seenMatchIds = new Set<string>();
    for (const leagueGroup of matchesByLeague) {
      // El mismo destino que el encabezado de la tarjeta del torneo: desde "Mis
      // Equipos" se tiene que poder entrar al torneo del partido.
      const leagueHref = `/tournaments/${leagueGroup.leagueId}?sport=${selectedSport.id}`
        + `${leagueGroup.league ? `&name=${encodeURIComponent(leagueGroup.league)}` : ''}`
        + `${leagueGroup.leagueUrl ? `&url=${encodeURIComponent(leagueGroup.leagueUrl)}` : ''}`;
      for (const m of leagueGroup.matches) {
        const hId = (m as any).homeClubId;
        const aId = (m as any).awayClubId;
        const isFavoriteClubMatch = (hId && isFavorite(hId, 'club')) || (aId && isFavorite(aId, 'club'));
        const matchKey = String(m.id);

        if (isFavoriteClubMatch && !seenMatchIds.has(matchKey)) {
          seenMatchIds.add(matchKey);
          result.push({ ...m, leagueName: leagueGroup.league, leagueHref });
        }
      }
    }
    return result;
  }, [matchesByLeague, isFavorite, selectedSport.id]);

  const favoriteClubMatchIds = useMemo(() => (
    new Set(favoriteClubMatches.map((match) => String(match.id)))
  ), [favoriteClubMatches]);

  /**
   * Qué lugar ocupa cada torneo en el feed:
   *   0 = los que sigue el usuario, 1 = los de su país (sólo los de mayor
   *   prioridad, con tope), 2 = los grandes del rugby (RUGBY_FEATURED), 3 = el resto.
   * "Ocultar todo" va justo debajo de los tres primeros niveles.
   */
  const computeLeagueTiers = useCallback((list: LeagueMatches[]) => {
    const tiers = new Map<string, { tier: number; rank: number }>();
    const isMyCountry = (league: LeagueMatches) => (
      Boolean(userRegion)
      && findCountryRecord(undefined, league.country)?.code?.toUpperCase() === userRegion
    );
    const isSecondFlight = (league: LeagueMatches) => {
      if (userRegion !== 'AR' || !isMyCountry(league)) return false;
      const title = normalizeForMatch(league.league);
      if (NOT_MAIN_COUNTRY_TOURNAMENT.test(title)) return false;
      const name = title.includes(': ') ? title.slice(title.indexOf(': ') + 2) : title;
      return AR_SECOND_FLIGHT.some((pattern) => pattern.test(name));
    };
    const topFlight = COUNTRY_TOP_FLIGHT[userRegion];
    const countryLeagues = list.filter((league) => {
      if (!isMyCountry(league)) return false;
      const title = normalizeForMatch(league.league);
      if (NOT_MAIN_COUNTRY_TOURNAMENT.test(title)) return false;
      if (!topFlight) return true;
      const name = title.includes(': ') ? title.slice(title.indexOf(': ') + 2) : title;
      return topFlight.some((pattern) => pattern.test(name));
    });
    // Con la primera división nombrada (COUNTRY_TOP_FLIGHT) entran TODAS las que se
    // juegan ese día. Sin esa lista no se sabe cuál es la principal: se toma la de
    // mayor prioridad y como mucho dos.
    const topPriority = countryLeagues.reduce((max, league) => Math.max(max, league.priority), 0);
    const countryAllowed = new Set(
      (topFlight ? countryLeagues : countryLeagues.filter((league) => league.priority >= topPriority))
        .slice(0, topFlight ? FEATURED_COUNTRY_MAX : 2)
        .map((league) => league.leagueId),
    );

    for (const league of list) {
      const pinnedRank = PINNED_TOP_TOURNAMENTS.findIndex((pattern) => pattern.test(normalizeForMatch(league.league)));
      if (pinnedRank >= 0) {
        tiers.set(league.leagueId, { tier: -3, rank: pinnedRank });
      } else if (SEASONAL_FEATURED.test(normalizeForMatch(league.league))) {
        tiers.set(league.leagueId, { tier: -2, rank: 0 });
      } else if (isLeagueGroupFavorite(league)) {
        // Los favoritos se evalúan ANTES que los multiprovinciales: si no, un
        // "Nacional de Clubes" seguido caía en el nivel -1 y quedaba debajo de
        // los grandes del rugby en vez de subir arriba de todo.
        tiers.set(league.leagueId, { tier: 0, rank: 0 });
      } else if (MULTIPROVINCIAL_TOURNAMENT.test(normalizeForMatch(league.league))) {
        tiers.set(league.leagueId, { tier: -1, rank: 0 });
      } else if (countryAllowed.has(league.leagueId)) {
        tiers.set(league.leagueId, { tier: 1, rank: 0 });
      } else if (isSecondFlight(league)) {
        tiers.set(league.leagueId, { tier: 1, rank: 1 });
      } else {
        const rank = selectedSport.id === 'rugby' ? getFeaturedRank(league.league, league.country) : null;
        // Circuitos de seven (Circuito Córdoba 7´s, Seven de Olivos): de baja importancia, al fondo del resto.
        const lowImportance = rank === null && isMyCountry(league) && AR_LOW_IMPORTANCE.test(normalizeForMatch(league.league));
        tiers.set(league.leagueId, rank === null ? { tier: 3, rank: lowImportance ? 1 : 0 } : { tier: 2, rank });
      }
    }
    return tiers;
  }, [isLeagueGroupFavorite, selectedSport.id, userRegion]);

  /**
   * Arma el feed en dos tandas, como FotMob:
   *   arriba  = lo que sigue el usuario (todo) + lo más importante hasta completar
   *             TOP_FEED_COUNT tarjetas: primero el mejor torneo de su país y
   *             después los grandes del rugby, en su orden;
   *   abajo   = el resto, lo importante que no entró primero y después lo demás.
   * `topCount` es cuántas tarjetas tiene la tanda de arriba: ahí va el botón
   * que oculta el resto. Sin nada destacado, la tanda son las primeras tres.
   */
  const arrangeLeagues = useCallback((list: LeagueMatches[]) => {
    // Cada evento de automovilismo es su propia tarjeta: no hay "resto" que agrupar.
    if (selectedSport.id === 'motorsport') return { ordered: list, topCount: list.length };
    const tiers = computeLeagueTiers(list);
    const info = (league: LeagueMatches) => tiers.get(league.leagueId) ?? { tier: 3, rank: 0 };
    const indexed = list.map((league, index) => ({ league, index }));
    const byTier = (tier: number) => indexed.filter((entry) => info(entry.league).tier === tier);

    const pinned = byTier(-3).sort((a, b) => (info(a.league).rank - info(b.league).rank) || (a.index - b.index));
    const seasonal = byTier(-2);
    const favorites = byTier(0);
    const multiprovincial = byTier(-1);
    // Primera división (rank 0) antes que segunda (rank 1); adentro, por prioridad.
    const countryBest = byTier(1).sort((a, b) => (
      (info(a.league).rank - info(b.league).rank)
      || (b.league.priority - a.league.priority)
      || (b.league.matches.length - a.league.matches.length)
      || (a.index - b.index)
    ));
    const featured = byTier(2).sort((a, b) => (info(a.league).rank - info(b.league).rank) || (a.index - b.index));

    const fillCount = Math.max(0, TOP_FEED_COUNT - pinned.length - seasonal.length - favorites.length - multiprovincial.length);
    const fill = [...countryBest, ...featured].slice(0, fillCount);
    const taken = new Set([...pinned, ...seasonal, ...favorites, ...fill, ...multiprovincial].map((entry) => entry.index));
    const rest = indexed
      .filter((entry) => !taken.has(entry.index))
      .sort((a, b) => (
        (info(a.league).tier - info(b.league).tier)
        || (info(a.league).rank - info(b.league).rank)
        || (a.index - b.index)
      ));

    const ordered = [...pinned, ...seasonal, ...favorites, ...fill, ...multiprovincial, ...rest].map((entry) => entry.league);
    const topCount = pinned.length + seasonal.length + favorites.length + fill.length + multiprovincial.length;
    const top = topCount > 0 ? topCount : Math.min(3, ordered.length);
    // "Ver en vivo": todo lo que se está jugando, juvenil o intermedia, a la vista y sin plegar.
    if (showLiveOnly) return { ordered, topCount: ordered.length };
    // Un día con pocas competiciones no se agrupa: plegar dos tarjetas es fricción pura.
    return { ordered, topCount: ordered.length - top < MIN_GROUPED_LEAGUES ? ordered.length : top };
  }, [computeLeagueTiers, selectedSport.id, showLiveOnly]);

  const displayedMatchesByLeague = useMemo<LeagueMatches[]>(() => {
    const withoutFavoriteClubMatches = matchesByLeague
      .map((league) => ({
        ...league,
        matches: league.matches.filter((match) => !favoriteClubMatchIds.has(String(match.id))),
      }))
      .filter((league) => league.matches.length > 0);

    const visible = showLiveOnly
      ? withoutFavoriteClubMatches
        .map((league) => ({
          ...league,
          matches: league.matches.filter((match) => match.status === 'live'),
        }))
        .filter((league) => league.matches.length > 0)
      : withoutFavoriteClubMatches;

    return arrangeLeagues(visible).ordered;
  }, [arrangeLeagues, favoriteClubMatchIds, matchesByLeague, showLiveOnly]);

  /** Tarjetas de la tanda de arriba; debajo va el botón que oculta el resto. */
  const topLeagueCount = useMemo(
    () => arrangeLeagues(displayedMatchesByLeague).topCount,
    [arrangeLeagues, displayedMatchesByLeague],
  );


  const displayedFavoriteClubMatches = useMemo(() =>
    showLiveOnly ? favoriteClubMatches.filter(m => m.status === 'live') : favoriteClubMatches,
    [favoriteClubMatches, showLiveOnly]
  );

  const liveMatchesCount = useMemo(() => (
    matchesByLeague.reduce((total, league) => (
      total + league.matches.filter((match) => match.status === 'live').length
    ), 0)
  ), [matchesByLeague]);

  const compareSidebarTournaments = useCallback((left: Tournament, right: Tournament) => {
    const leftFavorite = isLeagueFavorite(left.id);
    const rightFavorite = isLeagueFavorite(right.id);

    if (leftFavorite && !rightFavorite) return -1;
    if (!leftFavorite && rightFavorite) return 1;

    if (hasRugbyPublicCatalog) {
      const leftIsLocal = left.dataSource !== 'flashscore';
      const rightIsLocal = right.dataSource !== 'flashscore';

      if (leftIsLocal && !rightIsLocal) return -1;
      if (!leftIsLocal && rightIsLocal) return 1;
    }

    return compareTournamentsByPriority(left, right);
  }, [hasRugbyPublicCatalog, isLeagueFavorite]);

  const loadRugbyCountryTournaments = useCallback(async (countryId: string) => {
    if (!hasRugbyPublicCatalog || countryId === 'international') {
      return;
    }

    const group = groupedTournaments[countryId];
    if (!group || group.loading || group.loaded) {
      return;
    }

    const externalCountryIds = getRugbyCountryExternalIds(group);
    if (externalCountryIds.length === 0) {
      return;
    }

    setRugbyCountryGroups((prev) => ({
      ...prev,
      [countryId]: {
        externalCountryId: externalCountryIds[0],
        externalCountryIds,
        countryName: group.countryName,
        flagEmoji: group.flagEmoji,
        tournaments: prev[countryId]?.tournaments || [],
        tournamentCount: prev[countryId]?.tournamentCount ?? group.tournamentCount ?? null,
        loading: true,
        loaded: false,
        error: null,
      },
    }));

    try {
      const searchParams = new URLSearchParams({
        sport: 'rugby',
        scope: 'country',
        audience: SIDEBAR_AUDIENCE,
        external_country_id: externalCountryIds[0],
        external_country_ids: externalCountryIds.join(','),
        country_name: group.countryName,
      });

      if (group.flagEmoji) {
        searchParams.set('country_flag', group.flagEmoji);
      }

      const response = await fetch(`/api/public/tournaments?${searchParams.toString()}`);
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.error || `HTTP ${response.status}`);
      }

      const data = Array.isArray(payload.data) ? payload.data : [];
      const tournaments = data.map((item: PublicTournamentListItem) => mapPublicTournamentToTournament(item));

      setRugbyCountryGroups((prev) => ({
        ...prev,
        [countryId]: {
          externalCountryId: externalCountryIds[0],
          externalCountryIds,
          countryName: group.countryName,
          flagEmoji: group.flagEmoji,
          tournaments,
          tournamentCount: tournaments.length,
          loading: false,
          loaded: true,
          error: null,
        },
      }));
    } catch (error) {
      console.error('Error fetching rugby country tournaments:', error instanceof Error ? error.message : 'Unknown error');
      setRugbyCountryGroups((prev) => ({
        ...prev,
        [countryId]: {
          externalCountryId: externalCountryIds[0],
          externalCountryIds,
          countryName: group.countryName,
          flagEmoji: group.flagEmoji,
          tournaments: prev[countryId]?.tournaments || [],
          tournamentCount: prev[countryId]?.tournamentCount ?? group.tournamentCount ?? null,
          loading: false,
          loaded: true,
          error: 'No se pudieron cargar las ligas.',
        },
      }));
    }
  }, [groupedTournaments, hasRugbyPublicCatalog]);

  const toggleCountry = useCallback((countryId: string) => {
    setExpandedCountries(prev => {
      const next = new Set(prev);
      if (next.has(countryId)) {
        next.delete(countryId);
      } else {
        next.add(countryId);
      }
      return next;
    });
  }, []);

  const toggleLeague = (leagueId: string) => {
    setExpandedLeagueIds(prev => {
      const next = new Set(prev);
      if (next.has(leagueId)) next.delete(leagueId);
      else next.add(leagueId);
      return next;
    });
  };

  const toggleCompetitionCollapse = (leagueId: string) => {
    setCollapsedLeagues(prev => {
      const next = new Set(prev);
      if (next.has(leagueId)) next.delete(leagueId);
      else next.add(leagueId);
      return next;
    });
  };

  const sortedCountryIds = Object.keys(filteredGroups).sort((a, b) =>
    filteredGroups[a].countryName.localeCompare(filteredGroups[b].countryName)
  );

  const getCountryTournamentCount = useCallback((group: TournamentCountryGroup) => {
    if (typeof group.tournamentCount === 'number') {
      return group.tournamentCount;
    }

    if (group.loaded || getRugbyCountryExternalIds(group).length === 0) {
      return group.tournaments.length;
    }

    return null;
  }, []);

  // El selector por niveles: cada país con sus competiciones agrupadas en familias y,
  // cuando tiene regiones, sus uniones. "Internacional" va primero; en fútbol se
  // parte por confederación (FIFA, UEFA, CONMEBOL...), que es su segundo nivel.
  const drillCountries = useMemo<Array<DrillCountry<Tournament>>>(() => {
    const countries: Array<DrillCountry<Tournament>> = [];

    if (filteredInternational.length > 0) {
      const sorted = filteredInternational.slice().sort(compareSidebarTournaments);
      countries.push({
        id: "international",
        name: "Internacional",
        count: filteredInternational.length,
        loading: false,
        error: null,
        sections: internationalConfederationGroups.length >= 2
          ? internationalConfederationGroups.map((group) => ({
            key: `conf-${group.key}`,
            title: group.name,
            eyebrow: null,
            tournaments: group.tournaments.slice().sort(compareSidebarTournaments),
          }))
          : null,
        tournaments: sorted,
      });
    }

    Object.keys(filteredGroups)
      .sort((a, b) => filteredGroups[a].countryName.localeCompare(filteredGroups[b].countryName))
      .forEach((countryId) => {
        // "Internacional" ya se agregó arriba con su propia lista: otro grupo con
        // ese id duplicaría la entrada (y su clave).
        if (countryId === "international") return;
        const group = filteredGroups[countryId];
        // Se parte y se agrupa en familias ADENTRO de cada sección (ver leagueSections).
        const crudos = completarConFilasLocales(group.tournaments, manualTournamentsList)
          .slice()
          .sort(compareSidebarTournaments);
        const regiones = agruparPorRegion(crudos, leagueUnions);
        const sections = regiones
          ? seccionesDeRegion(regiones).map((seccion) => {
            const groups = gruposPorTipo(seccion.tournaments);
            return { ...seccion, groups, tournaments: groups.flatMap((g) => g.tournaments) };
          })
          : null;
        const groups = gruposPorTipo(crudos);
        const tournaments = groups.flatMap((g) => g.tournaments);
        countries.push({
          id: countryId,
          name: group.countryName,
          // El número de lo que se ve, no el del catálogo crudo.
          count: group.loaded || getRugbyCountryExternalIds(group).length === 0
            ? tournaments.length
            : getCountryTournamentCount(group),
          loading: group.loading,
          error: group.error,
          sections,
          groups,
          tournaments,
        });
      });

    return countries;
  }, [filteredInternational, internationalConfederationGroups, filteredGroups, manualTournamentsList, leagueUnions, compareSidebarTournaments, getCountryTournamentCount]);

  // Con búsqueda, la lista plana de todo lo que coincide.
  const drillSearchResults = useMemo<Tournament[] | null>(() => {
    if (!searchQuery.trim()) return null;
    const vistos = new Set<string>();
    return drillCountries
      .flatMap((country) => country.tournaments)
      .filter((tournament) => (vistos.has(tournament.id) ? false : (vistos.add(tournament.id), true)));
  }, [drillCountries, searchQuery]);

  useEffect(() => {
    if (selectedSport.id !== 'rugby') {
      setRugbyCountrySummaries([]);
      setRugbyCountryGroups({});
      setRugbyPublicCatalogReady(false);
      return;
    }

    const controller = new AbortController();

    async function fetchRugbyCountrySummaries() {
      try {
        const searchParams = new URLSearchParams({
          sport: 'rugby',
          scope: 'summary',
        });

        const response = await earlyFetch(`/api/public/tournaments?${searchParams.toString()}`, {
          signal: controller.signal,
        });
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          console.error('Error fetching rugby country summaries:', payload.error || `HTTP ${response.status}`);
          setRugbyCountrySummaries([]);
          setRugbyCountryGroups({});
          setRugbyPublicCatalogReady(false);
          return;
        }

        const countries = Array.isArray(payload.data?.countries) ? payload.data.countries : [];
        setRugbyCountrySummaries(countries);
        setRugbyPublicCatalogReady(true);
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          return;
        }

        console.error('Error fetching rugby country summaries:', error instanceof Error ? error.message : 'Unknown error');
        setRugbyCountrySummaries([]);
        setRugbyCountryGroups({});
        setRugbyPublicCatalogReady(false);
      }
    }

    setRugbyPublicCatalogReady(false);
    setResumenListo(false);
    void fetchRugbyCountrySummaries().finally(() => {
      if (!controller.signal.aborted) setResumenListo(true);
    });

    return () => controller.abort();
  }, [selectedSport.id]);

  useEffect(() => {
    if (selectedSport.id === 'rugby') {
      setRugbyCountryGroups({});
    }
  }, [selectedSport.id]);

  // Catalogo entero de una vez: al llegar el resumen se pide todo el deporte y
  // se arman los paises antes de que alguien los abra, asi abrir es instantaneo.
  // Si esto falla, cada pais se pide solo como antes. Sin sidebar en pantalla
  // (tablet y celular) no vale la pena bajarlo.
  useEffect(() => {
    if (!hasRugbyPublicCatalog || rugbyCountrySummaries.length === 0) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1101px)').matches) return;

    const controller = new AbortController();
    const audience: string = SIDEBAR_AUDIENCE;

    const applyCatalog = (items: PublicTournamentListItem[]) => {
      const tournaments = items.map((item) => mapPublicTournamentToTournament(item));
      setRugbyCountryGroups((prev) => {
        const next = { ...prev };
        rugbyCountrySummaries.forEach((summary) => {
          const countryId = resolveCountryId(summary.id, summary.name, summary.id);
          if (countryId === 'international' || next[countryId]?.loaded) return;

          const externalIds = new Set(
            (summary.external_country_ids?.length ? summary.external_country_ids : [summary.external_country_id])
              .map((value) => String(value || '').trim())
              .filter(Boolean),
          );
          const matches = tournaments.filter((tournament, index) => {
            const externalCountryId = String(items[index].external_country_id || '').trim();
            return (externalCountryId !== '' && externalIds.has(externalCountryId)) || tournament.countryId === countryId;
          });

          next[countryId] = {
            externalCountryId: summary.external_country_id,
            externalCountryIds: [...externalIds],
            countryName: summary.name,
            flagEmoji: summary.flag || '',
            tournaments: matches,
            tournamentCount: matches.length,
            loading: false,
            loaded: true,
            error: null,
          };
        });
        return next;
      });
    };

    const cached = readCachedLeagueCatalog<PublicTournamentListItem>('rugby', audience);
    if (cached) {
      applyCatalog(cached);
      return () => controller.abort();
    }

    (async () => {
      try {
        const searchParams = new URLSearchParams({ sport: 'rugby', scope: 'catalog', audience });
        const response = await fetch(`/api/public/tournaments?${searchParams.toString()}`, { signal: controller.signal });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !Array.isArray(payload.data)) return;

        // Sin la fuente externa el catálogo viene incompleto. No se dan por cargados
        // los países con él: al abrir uno se pide solo, y ese pedido trae más.
        if (payload.meta?.externalUnavailable === true) return;

        const items = payload.data as PublicTournamentListItem[];
        writeCachedLeagueCatalog('rugby', audience, items);
        applyCatalog(items);
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        console.error('Error precargando el catalogo de ligas:', error instanceof Error ? error.message : 'Unknown error');
      }
    })();

    return () => controller.abort();
  }, [hasRugbyPublicCatalog, rugbyCountrySummaries]);

  useEffect(() => {
    if (!hasRugbyPublicCatalog) {
      return;
    }

    expandedCountries.forEach((countryId) => {
      if (countryId !== 'international') {
        void loadRugbyCountryTournaments(countryId);
      }
    });
  }, [expandedCountries, hasRugbyPublicCatalog, loadRugbyCountryTournaments]);

  useEffect(() => {
    const generatedDates = generateDates(userTimeZone);
    setDates(generatedDates);
    const today = generatedDates.find(d => d.isToday)?.date || '';
    setSelectedDate(today);

    // Fetch real news
    // Compartido con el ticker de titulares, que pide lo mismo.
    sharedJson<{ data?: any[] }>('/api/news')
      .then(json => {
        if (json?.data) setNews(json.data);
      })
      .catch(err => console.error('Error fetching news:', err));

    // Torneos del gestor: pedido compartido con el onboarding (lib/catalog).
    loadManualTournaments()
      .then(setManualTournamentsList)
      .catch((error) => console.error('Error fetching manual tournaments:', error instanceof Error ? error.message : 'Unknown error'))
      .finally(() => setManualesListos(true));
  }, [userTimeZone]);

  // Precise scroll centering logic
  const centerActiveDate = () => {
    if (activeDateRef.current && dateListRef.current) {
      const container = dateListRef.current;
      const target = activeDateRef.current;

      const targetCenter = target.offsetLeft + (target.offsetWidth / 2);
      const containerCenter = container.offsetWidth / 2;

      container.scrollTo({
        left: targetCenter - containerCenter,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    // Initial scroll
    const timer = setTimeout(centerActiveDate, 150);

    // Centering on resize
    const observer = new ResizeObserver(() => {
      centerActiveDate();
    });

    if (dateListRef.current) {
      observer.observe(dateListRef.current);
    }

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [selectedDate, dates]);

  const selectedDateInfo = dates.find(d => d.date === selectedDate);

  // Las del deporte que se está mirando primero; si no hay ninguna, las últimas
  // de cualquiera (con su rótulo, que antes decía "Rugby" para todas).
  const feedNews = useMemo(() => {
    const ofSport = news.filter((item) => item?.sport === selectedSport.id);
    return (ofSport.length > 0 ? ofSport : news).slice(0, 5);
  }, [news, selectedSport.id]);

  // El próximo día con partidos, para no dejar al visitante frente a un "no hay
  // nada" (un martes de rugby es lo normal). Se buscan los siguientes días de la
  // tira de a uno y se corta en el primero con algo, con el MISMO filtro de
  // segmento que el feed: un día con solo juveniles no le sirve a Mayores.
  // Las respuestas salen de la caché del servidor; son pedidos baratos.
  const [nextMatchDay, setNextMatchDay] = useState<{ date: string; label: string; count: number } | null>(null);
  const dayIsEmpty = !esTenis && !loading && !sourceError
    && displayedMatchesByLeague.length === 0 && displayedFavoriteClubMatches.length === 0;
  useEffect(() => {
    setNextMatchDay(null);
    if (!dayIsEmpty || !selectedDate) return;
    const startIndex = dates.findIndex((d) => d.date === selectedDate);
    if (startIndex < 0) return;
    const candidates = dates.slice(startIndex + 1, startIndex + 8);
    if (candidates.length === 0) return;

    const controller = new AbortController();
    (async () => {
      for (const day of candidates) {
        try {
          const url = `/api/matches?date=${day.date}&sport=${selectedSport.id}&external=true&tz=${encodeURIComponent(userTimeZone)}`;
          const response = await fetch(url, { signal: controller.signal });
          if (!response.ok) continue;
          const payload = await response.json();
          const list: any[] = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
          const count = list.filter((match) => match?.tournament && shouldIncludeMatchForAudience(match.tournament)).length;
          if (count > 0) {
            if (!controller.signal.aborted) setNextMatchDay({ date: day.date, label: day.label, count });
            return;
          }
        } catch {
          if (controller.signal.aborted) return;
        }
      }
    })();
    return () => controller.abort();
  }, [dayIsEmpty, dates, selectedDate, selectedSport.id, shouldIncludeMatchForAudience, userTimeZone]);

  const isIndividualSport = INDIVIDUAL_SPORTS.has(selectedSport.id);
  const isMotorsportSport = selectedSport.id === 'motorsport';

  useEffect(() => {
    setShowLiveOnly(false);
  }, [selectedDate, selectedSport.id]);

  useEffect(() => {
    if (liveMatchesCount === 0) {
      setShowLiveOnly(false);
    }
  }, [liveMatchesCount]);

  useEffect(() => {
    setExpandedCountries(new Set(selectedAudience === 'mayores' ? ['international'] : []));
    setExpandedLeagueIds(new Set());
    setCollapsedLeagues(new Set());
  }, [selectedAudience]);

  const navigateDate = (direction: 'prev' | 'next') => {
    if (!selectedDate || dates.length === 0) return;
    const currentIndex = dates.findIndex(d => d.date === selectedDate);
    if (currentIndex === -1) return;

    if (direction === 'prev' && currentIndex > 0) {
      setSelectedDate(dates[currentIndex - 1].date);
    } else if (direction === 'next' && currentIndex < dates.length - 1) {
      setSelectedDate(dates[currentIndex + 1].date);
    }
  };

  return (
    <div className={styles.page}>
      <h1 style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>
        G22 Scores — Partidos y torneos
      </h1>

      <div className={styles.mainLayout}>


        {/* Left Sidebar - Navigation (Restored) */}
        <aside className={styles.sidebarLeft}>
          <div className={styles.sidebarUnifiedCard}>

            {/* Sport Switcher */}
            <div className={styles.sportSwitch}>
              <button
                className={styles.sportSwitchBtn}
                onClick={() => setIsSportMenuOpen(!isSportMenuOpen)}
                aria-expanded={isSportMenuOpen}
              >
                <div className={styles.sportSwitchIcon}>{selectedSport.icon}</div>
                <div className={styles.sportSwitchLabel}>
                  <span className={styles.sportSwitchName}>{selectedSport.nameEs}</span>
                  <span className={styles.sportSwitchHint}>Deporte activo</span>
                </div>
                <svg
                  className={styles.sportSwitchChevron}
                  width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              <div className={`${styles.sportMenu} ${isSportMenuOpen ? styles.sportMenuOpen : ''}`}>
                {sortedActiveSports.map(sport => (
                  <div
                    key={sport.id}
                    className={`${styles.sportMenuItem} ${selectedSport.id === sport.id ? styles.sportMenuItemActive : ''}`}
                    onClick={() => {
                      setSelectedSport(sport);
                      setIsSportMenuOpen(false);
                    }}
                  >
                    <span>{sport.icon}</span>
                    <span>{sport.nameEs}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className={styles.sidebarSearchArea}>
              <svg className={styles.sidebarSearchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder={selectedSport.id === 'tennis'
                  ? `Filtrar torneos de ${selectedSport.nameEs}...`
                  : `Filtrar ligas de ${selectedSport.nameEs}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.sidebarSearchInput}
                suppressHydrationWarning
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.sidebarSearchClear}
                  onClick={() => setSearchQuery('')}
                  aria-label="Borrar búsqueda"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Tournament List with Accordion */}
            <div className={styles.accordionList}>
              {/* En tenis la lista sale del bridge de SofaScore, igual que el
                  feed. El catálogo viejo agrupaba por país y listaba "ATP
                  Singles (203)" como una liga con temporada: es el modelo del
                  rugby, y en tenis el torneo es la unidad. */}
              {esTenis ? (
                <TennisTournamentList dateKey={selectedDate} liveOnly={showLiveOnly} filtro={searchQuery} />
              ) : (
              <>
              <LeagueDrilldown
                countries={drillCountries}
                searchResults={drillSearchResults}
                hrefFor={(tournament) => buildTournamentHref(tournament)}
                isFavorite={(tournament) => isLeagueFavorite(tournament.id)}
                seasonLabel={(tournament) => etiquetaDeTemporada(tournament.seasonId)}
                onOpenCountry={(countryId) => { if (!expandedCountries.has(countryId)) toggleCountry(countryId); }}
                rootLabel={selectedSport.nameEs}
                emptyMessage={null}
                loading={ligasCargando}
              />

              {!ligasCargando && filteredInternational.length === 0 && sortedCountryIds.length === 0 && (
                <div className={styles.audienceEmptyState}>
                  No hay torneos disponibles para este deporte.
                </div>
              )}
              </>
              )}
            </div>
          </div>
        </aside>

        {/* Main Content - Matches */}
        <main className={styles.mainContent}>
          {/* En escritorio estas piezas van arriba, como siempre (el wrapper no
              genera caja). En el teléfono bajan al final del feed: arriba quedan
              sólo deporte, día y partidos, igual que en FotMob. */}
          <div className={styles.afterFeed}>
            {/* Titulares y los partidos de los clubes que sigue. Si no hay nada, no se dibuja. */}
            <TickerTitulares favorites={favorites} />

            {/* Juegos Suramericanos Santa Fe 2026: solo en el teléfono, donde el nav
                no tiene el link. Se apaga solo al día siguiente del cierre. */}
            <SantaFe2026Acceso />
          </div>

          {/* El interruptor de los PARTIDOS del día en escritorio. Antes vivía dentro
              del selector de ligas; ahora el selector no depende de él. En el teléfono
              sigue el de abajo, dentro de los controles móviles. */}
          <div className={styles.desktopAudienceSwitch} role="tablist" aria-label="Segmento de partidos">
            {(['mayores', 'juveniles'] as TournamentAudience[]).map((audience) => (
              <button
                key={audience}
                type="button"
                role="tab"
                aria-selected={selectedAudience === audience}
                className={`${styles.mobileAudienceSwitchBtn} ${selectedAudience === audience ? styles.mobileAudienceSwitchBtnActive : ''}`}
                onClick={() => setSelectedAudience(audience)}
              >
                {AUDIENCE_LABELS[audience]}
              </button>
            ))}
          </div>

          <div className={styles.mobileTopControls}>
            {/* Sport Selector (Mobile) */}
            <div className={styles.mobileSportSelector}>
              {sortedActiveSports.map(sport => (
                <button
                  key={sport.id}
                  type="button"
                  aria-label={sport.nameEs}
                  title={sport.nameEs}
                  aria-pressed={selectedSport.id === sport.id}
                  className={`${styles.sportChip} ${selectedSport.id === sport.id ? styles.active : ''}`}
                  onClick={() => setSelectedSport(sport)}
                >
                  <span className={styles.sportIcon}>{sport.icon}</span>
                  <span className={styles.sportName}>{sport.nameEs}</span>
                </button>
              ))}
            </div>

            <div className={styles.mobileAudienceSwitch} role="tablist" aria-label="Segmento de partidos">
              {(['mayores', 'juveniles'] as TournamentAudience[]).map((audience) => (
                <button
                  key={audience}
                  type="button"
                  className={`${styles.mobileAudienceSwitchBtn} ${selectedAudience === audience ? styles.mobileAudienceSwitchBtnActive : ''}`}
                  onClick={() => setSelectedAudience(audience)}
                >
                  {AUDIENCE_LABELS[audience]}
                </button>
              ))}
            </div>

            <div className={styles.installSlot}>
              <InstallAppButton />
            </div>

            {/* Date Selector */}
            <section className={styles.dateSelector}>
              <div className={styles.dateSelectorInner}>
                {/* Desktop/Tablet Scrolling List */}
                <div className={styles.dateList} ref={dateListRef}>
                  {/* Las fechas dependen de la zona del navegador y se arman en un
                      efecto. Hasta entonces van huecos del mismo tamaño: sin ellos
                      la tira nacía con alto cero y empujaba el feed al aparecer. */}
                  {dates.length === 0 && DATE_PLACEHOLDERS.map((key) => (
                    <span key={key} className={styles.dateItem} aria-hidden="true" style={{ visibility: 'hidden' }}>
                      <span className={styles.dateLabel}>Hoy</span>
                    </span>
                  ))}
                  {dates.map((date) => (
                    <button
                      key={date.date}
                      ref={selectedDate === date.date ? activeDateRef : null}
                      className={`${styles.dateItem} ${selectedDate === date.date ? styles.active : ''} ${date.isToday ? styles.today : ''}`}
                      onClick={() => setSelectedDate(date.date)}
                    >
                      <span className={styles.dateLabel}>{date.label}</span>
                    </button>
                  ))}
                </div>

                {/* Mobile Arrows Navigation */}
                <div className={styles.mobileDateNav}>
                  <button
                    className={styles.mobileNavArrow}
                    onClick={() => navigateDate('prev')}
                    disabled={!selectedDate || dates.findIndex(d => d.date === selectedDate) <= 0}
                    aria-label="Día anterior"
                  >
                    <ChevronLeft size={20} />
                  </button>

                  <span className={styles.mobileCurrentDate}>
                    {selectedDateInfo?.label || selectedDate}
                    {/* En escritorio, al lado de Hoy/Ayer/Mañana va la fecha completa. */}
                    {selectedDateInfo && ['Hoy', 'Ayer', 'Mañana'].includes(selectedDateInfo.label) && (
                      <span className={styles.mobileCurrentDateSub}>
                        · {selectedDateInfo.dayName} {selectedDateInfo.fullDate}
                      </span>
                    )}
                  </span>

                  <button
                    className={styles.mobileNavArrow}
                    onClick={() => navigateDate('next')}
                    disabled={!selectedDate || dates.findIndex(d => d.date === selectedDate) >= dates.length - 1}
                    aria-label="Día siguiente"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            </section>

          </div>

          {/* Matches by League */}
          <div className={styles.matchesSection}>
            {/* Live Banner - Outside Grid for Layout Consistency */}
            {liveMatchesCount > 0 && (
              <button
                type="button"
                className={`${styles.liveBanner} ${showLiveOnly ? styles.liveBannerActive : ''}`}
                onClick={() => setShowLiveOnly((prev) => !prev)}
                aria-pressed={showLiveOnly}
              >
                <span className={styles.liveDot}></span>
                <span>{liveMatchesCount} partido{liveMatchesCount > 1 ? 's' : ''} en vivo</span>
                <span className={styles.liveBannerAction}>
                  {showLiveOnly ? 'Ver todos' : 'Ver en vivo'}
                </span>
              </button>
            )}

            <div className={styles.matchesContainer}>
              {/* El tenis no pasa por FlashScore ni por `useMatchesStore`, así que
                  un error de esas fuentes no dice nada sobre él: mostrarlo arriba
                  de una lista que cargó bien es avisar de una caída que no hubo. */}
              {!esTenis && sourceError?.message && (
                <div style={{
                  display: 'flex',
                  gap: '8px',
                  padding: '8px 12px',
                  marginBottom: '8px',
                  borderRadius: '6px',
                  background: sourceError.flashscore && sourceError.supabase
                    ? 'rgba(255,60,60,0.08)'
                    : 'rgba(255,160,0,0.08)',
                  border: sourceError.flashscore && sourceError.supabase
                    ? '1px solid rgba(255,80,80,0.2)'
                    : '1px solid rgba(255,160,0,0.2)',
                  fontSize: '0.75rem',
                  color: sourceError.flashscore && sourceError.supabase
                    ? '#ff8080'
                    : 'var(--color-text-dim)',
                  alignItems: 'center'
                }}>
                  <span style={{ opacity: 0.8 }}>{sourceError.message}</span>
                </div>
              )}
              {/* Source error indicator — shown when FlashScore or Supabase is down */}
              {false && sourceError?.scenario === 'fs_down_db_ok' && (
                <div style={{
                  display: 'flex', gap: '8px', padding: '8px 12px', marginBottom: '8px',
                  borderRadius: '6px', background: 'rgba(255,160,0,0.08)',
                  border: '1px solid rgba(255,160,0,0.2)',
                  fontSize: '0.75rem', color: 'var(--color-text-dim)',
                  alignItems: 'center'
                }}>
                  <span style={{ opacity: 0.8 }}>FlashScore no disponible — mostrando solo partidos locales.</span>
                </div>
              )}
              {false && sourceError?.scenario === 'db_down_fs_ok' && (
                <div style={{
                  display: 'flex', gap: '8px', padding: '8px 12px', marginBottom: '8px',
                  borderRadius: '6px', background: 'rgba(255,160,0,0.08)',
                  border: '1px solid rgba(255,160,0,0.2)',
                  fontSize: '0.75rem', color: 'var(--color-text-dim)',
                  alignItems: 'center'
                }}>
                  <span style={{ opacity: 0.8 }}>Partidos de la base de datos no disponibles — solo datos de FlashScore.</span>
                </div>
              )}
              {false && sourceError?.scenario === 'both_down' && (
                <div style={{
                  display: 'flex', gap: '8px', padding: '8px 12px', marginBottom: '8px',
                  borderRadius: '6px', background: 'rgba(255,60,60,0.08)',
                  border: '1px solid rgba(255,80,80,0.2)',
                  fontSize: '0.75rem', color: '#ff8080',
                  alignItems: 'center'
                }}>
                  <span>Sin conexión a las fuentes de datos — los datos pueden estar incompletos o ausentes.</span>
                </div>
              )}

              {esTenis && (
                <TennisMatchList dateKey={selectedDate} liveOnly={showLiveOnly} />
              )}

              {!esTenis && !loading && displayedFavoriteClubMatches.length > 0 && (
                <div className={styles.leagueSection} style={getLeagueColorStyle(0)}>
                  <div
                    className={`${styles.leagueSectionHeader} ${collapsedLeagues.has(FAVORITE_TEAMS_SECTION_ID) ? styles.collapsed : ''}`}
                    onClick={() => toggleCompetitionCollapse(FAVORITE_TEAMS_SECTION_ID)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className={styles.leagueInfo}>
                      <Star size={16} fill="currentColor" style={{ color: 'var(--accent, #f59e0b)' }} />
                      <div className={styles.leagueMeta}>
                        <span className={styles.leagueSectionName} style={{ marginLeft: 8 }}>Mis Equipos</span>
                      </div>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
                      <svg
                        className={styles.chevronHeader}
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </div>
                  </div>
                  <div className={`${styles.matchesListWrapper} ${collapsedLeagues.has(FAVORITE_TEAMS_SECTION_ID) ? styles.collapsed : ''}`}>
                    <div className={styles.matchesList}>
                      {displayedFavoriteClubMatches.map((match) => (
                        <div key={match.id}>
                          <MatchRow
                            match={match as any}
                            selectedSport={selectedSport}
                            styles={styles}
                            isIndividualSport={isIndividualSport}
                            showClubFavorites={FAVORITES_ENABLED}
                            isClubFavorite={isClubFavorite}
                            onToggleClubFavorite={toggleClubFavorite}
                          />
                          {/* El torneo del partido, tocable: lleva a su página. */}
                          <Link href={match.leagueHref} className={styles.favoriteMatchLeague}>
                            <span className={styles.favoriteMatchLeagueName}>{match.leagueName}</span>
                            <ChevronRight size={16} aria-hidden="true" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Accesos a los Awards y a la votación del XV Ideal (este, solo mientras haya
                  una abierta). Solo abajo de 1500 px; arriba viven en la columna derecha. */}
              <div className={styles.bannerFeed}>
                <AwardsAcceso variant="feed" />
                <XvIdealAcceso variant="feed" />
              </div>

              {/* Cargando, vacío y error van DESPUÉS de los accesos: así los accesos no
                  cambian de lugar cuando la lista pasa de un estado al otro. */}
              {!esTenis && loading && <FeedSkeleton />}

              {!esTenis && !loading && displayedMatchesByLeague.length === 0 && displayedFavoriteClubMatches.length === 0 && !sourceError && (
                <div className={styles.noMatches}>
                  <div className={styles.noMatchesIcon}></div>
                  <h2>
                    {showLiveOnly
                      ? 'No hay partidos en vivo'
                      : selectedAudience === 'juveniles'
                        ? 'No hay partidos de juveniles ni de reserva programados'
                        : 'No hay partidos programados'}
                  </h2>
                  <p>
                    {showLiveOnly
                      ? `No se encontraron encuentros en vivo para ${AUDIENCE_LABELS[selectedAudience].toLowerCase()}.`
                      : selectedAudience === 'juveniles'
                        ? 'No se encontraron encuentros de juveniles ni de reserva para esta fecha.'
                        : 'No se encontraron encuentros para esta fecha.'}
                  </p>
                  {/* Un día vacío no es un callejón: se ofrece el próximo con partidos. */}
                  {/* El lugar está reservado desde el arranque: la búsqueda tarda y el
                      botón empujaba todo lo de abajo al aparecer. */}
                  {!showLiveOnly && (
                    <div className={styles.nextMatchDaySlot}>
                      {nextMatchDay && (
                        <button
                          type="button"
                          className={styles.nextMatchDayBtn}
                          onClick={() => setSelectedDate(nextMatchDay.date)}
                        >
                          Ver {nextMatchDay.label.toLowerCase()} · {nextMatchDay.count} {nextMatchDay.count === 1 ? 'partido' : 'partidos'}
                          <ChevronRight size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {!esTenis && !loading && displayedMatchesByLeague.length === 0 && displayedFavoriteClubMatches.length === 0 && sourceError && (
                <div className={styles.noMatches}>
                  <div className={styles.noMatchesIcon}></div>
                  <h2>No se pudieron cargar los partidos</h2>
                  {sourceError.message ? <p>{sourceError.message}</p> : null}
                  <p>Hay un problema de conexión con una o más fuentes de datos.</p>
                </div>
              )}

              {!esTenis && !loading && (() => {
              const renderLeague = (league: LeagueMatches, leagueIndex: number): ReactNode => {
                const isCollapsed = collapsedLeagues.has(league.leagueId);
                const isFavoriteLeague = isLeagueGroupFavorite(league);
                const leagueColorStyle = getLeagueColorStyle(
                  leagueIndex + (displayedFavoriteClubMatches.length > 0 ? 1 : 0)
                );

                /**
                 * La tarjeta del embudo entra DESPUÉS del segundo bloque de
                 * torneos, con el ancho de una tarjeta de torneo. Se scrollea
                 * como cualquier otro contenido: no se cierra, no interrumpe y
                 * no tiene estado.
                 *
                 * Va acá adentro y no después del `.map` porque el contenedor
                 * es una grilla y el orden del DOM es el orden en pantalla. Si
                 * hay menos de dos bloques, la tarjeta se dibuja igual al final
                 * (ver más abajo): un día flojo de fixture no puede ser el día
                 * en que la promo no existe.
                 */
                const conPromo = (bloque: ReactNode) => (
                  leagueIndex === PROMO_DESPUES_DEL_BLOQUE
                    ? (
                      <Fragment key={league.leagueId}>
                        {bloque}
                        <div className={styles.feedPromo}>
                          <ClubsPromoCard variant="feed" />
                        </div>
                      </Fragment>
                    )
                    : bloque
                );

                if (isMotorsportSport) {
                  const eventMatch = league.matches[0];
                  if (!eventMatch) return null;

                  return conPromo(
                    <div key={league.leagueId} className={styles.motorsportStandaloneCard}>
                      {FAVORITES_ENABLED && (
                        <div className={styles.motorsportStandaloneActions}>
                          <button
                            className={`${styles.leagueFavoriteBtn} ${styles.motorsportLeagueFavoriteBtn}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void toggleLeagueGroupFavorite(league);
                            }}
                            aria-label={isFavoriteLeague ? "Dejar de seguir torneo" : "Seguir torneo"}
                          >
                            <Star size={18} fill={isFavoriteLeague ? "currentColor" : "none"} strokeWidth={isFavoriteLeague ? 0 : 2} />
                          </button>
                        </div>
                      )}
                      <MotorsportMatchRow
                        match={eventMatch as any}
                        styles={styles}
                      />
                    </div>
                  );
                }

                /** Sin favoritos, la placa entra después del primer partido. */
                const bannerAfter = (bloque: ReactNode) => {
                  if (leagueIndex !== 0 || displayedFavoriteClubMatches.length > 0) return bloque;
                  return (
                    <Fragment key={`${league.leagueId}-banner`}>
                      {bloque}
                    </Fragment>
                  );
                };

                const bloqueFinal = bannerAfter(conPromo(
                  <div key={league.leagueId} className={styles.leagueSection} style={leagueColorStyle}>
                    <div className={`${styles.leagueSectionHeader} ${isCollapsed ? styles.collapsed : ''}`}
                      onClick={() => toggleCompetitionCollapse(league.leagueId)}
                      style={{ cursor: 'pointer' }}
                    >
                      <Link
                        href={`/tournaments/${league.leagueId}?sport=${selectedSport.id}${league.league ? `&name=${encodeURIComponent(league.league)}` : ''}${league.leagueUrl ? `&url=${encodeURIComponent(league.leagueUrl)}` : ''}`}
                        className={styles.leagueHeaderLink}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className={styles.leagueInfo}>
                          <span className={styles.leagueFlag}>{league.flag}</span>
                          <div className={styles.leagueMeta}>
                            <span className={styles.leagueSectionName}>{league.league}</span>
                            {/* <span className={styles.leagueRound}>{league.round}</span> */}
                          </div>
                        </div>
                      </Link>

                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {FAVORITES_ENABLED && (
                          <button
                            className={styles.leagueFavoriteBtn}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void toggleLeagueGroupFavorite(league);
                            }}
                            aria-label={isFavoriteLeague ? "Dejar de seguir torneo" : "Seguir torneo"}
                          >
                            <Star size={18} fill={isFavoriteLeague ? "currentColor" : "none"} strokeWidth={isFavoriteLeague ? 0 : 2} />
                          </button>
                        )}

                        <svg
                          className={styles.chevronHeader}
                          width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        >
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </div>
                    </div>

                    <div className={`${styles.matchesListWrapper} ${isCollapsed ? styles.collapsed : ''}`}>
                      {(() => {
                        const preview = leaguePreview(league.league);
                        const shown = leagueShown[league.leagueId] ?? preview.first;
                        const allShown = shown >= league.matches.length;
                        const remaining = league.matches.length - shown;
                        return (
                      <>
                      <div className={styles.matchesList}>
                        {league.matches.slice(0, shown).map((match) => (
                          <MatchRow
                            key={match.id} 
                            match={match as any} 
                            selectedSport={selectedSport} 
                            styles={styles} 
                            isIndividualSport={isIndividualSport}
                            showClubFavorites={FAVORITES_ENABLED}
                            isClubFavorite={isClubFavorite}
                            onToggleClubFavorite={toggleClubFavorite}
                          />
                        ))}
                      </div>
                      {league.matches.length > preview.first && (
                        <button
                          type="button"
                          className={styles.leagueMoreBtn}
                          aria-expanded={allShown}
                          onClick={() => setLeagueShown((prev) => {
                            const next = { ...prev };
                            if (allShown) delete next[league.leagueId];
                            else next[league.leagueId] = preview.step ? shown + preview.step : league.matches.length;
                            return next;
                          })}
                        >
                          {allShown
                            ? 'Ver menos partidos'
                            : preview.step
                              ? `Cargar más partidos (${remaining})`
                              : `Ver más partidos (${remaining})`}
                        </button>
                      )}
                      </>
                        );
                      })()}
                    </div>
                  </div>
                ));

                return bloqueFinal;
              };

              const cards = displayedMatchesByLeague.map((league, index) => renderLeague(league, index));
              const topCards = cards.slice(0, topLeagueCount);
              const restCards = cards.slice(topLeagueCount);

              // Lo que va debajo de la tanda de arriba se agrupa en un panel que, en el
              // teléfono, se pliega y se despliega animado (ver `.restPanel`). En
              // escritorio el panel no genera caja y las tarjetas se ven como siempre.
              const resto = displayedMatchesByLeague.slice(topLeagueCount);
              return (
                <>
                  {topCards}
                  {restCards.length > 0 && (
                    <RestSection leagues={resto}>{restCards}</RestSection>
                  )}
                </>
              );
              })()}

              {/* Menos de dos bloques: la tarjeta no encontró su lugar arriba. */}
              {!loading && displayedMatchesByLeague.length <= PROMO_DESPUES_DEL_BLOQUE && (
                <div className={styles.feedPromo}>
                  <ClubsPromoCard variant="feed" />
                </div>
              )}

              {/*
                Noticias, acá abajo y sólo en pantalla chica.

                Vivían en la columna derecha, que se apaga por CSS abajo de
                1500px: en un teléfono no se veían nunca. Ahora cierran el feed,
                que es el orden natural de un sitio de resultados —primero los
                partidos, después la lectura— y arriba de 1500 no se dibujan
                porque ahí la columna existe y es de clubes.
              */}
              {!loading && news.length > 0 && (
                <section className={styles.feedNews} aria-labelledby="feed-news-titulo">
                  <div className={styles.feedNewsHeader}>
                    {/* "Últimas" y no "Recientes": la última nota puede tener semanas, y la fecha de cada una ya lo dice. */}
                    <h2 id="feed-news-titulo" className={styles.feedNewsTitle}>Últimas noticias</h2>
                    <Link href="/noticias" className={styles.feedNewsLink}>
                      Ver noticias →
                    </Link>
                  </div>

                  <div className={styles.newsList}>
                    {feedNews.map((item) => (
                      <Link key={item.id} href={newsPath(item)} className={styles.newsCard}>
                        <div
                          className={styles.newsImage}
                          style={{ backgroundImage: item.image_url ? `url(${item.image_url})` : 'none', backgroundSize: 'cover' }}
                        >
                          {!item.image_url && <Trophy size={16} style={{ opacity: 0.2 }} />}
                        </div>
                        <div className={styles.newsContent}>
                          <span className={styles.newsCategory}>{(item.sport && getSportById(item.sport as SportId)?.nameEs) || 'Rugby'}</span>
                          <h3 className={styles.newsTitle}>{item.title}</h3>
                          {item.published_at && (
                            <time className={styles.newsTime} dateTime={item.published_at}>
                              {cuandoSePublico(item.published_at)}
                            </time>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </main>

        {/*
          Columna derecha: la puerta comercial, y nada más.

          Antes vivían acá las noticias y, abajo, el panel de "Contratar ahora".
          Eran dos placas verdes compitiendo en la misma columna y ninguna de
          las dos se veía en un teléfono: `.sidebarRight` se apaga por CSS abajo
          de 1500px. Ahora la columna es una sola cosa —la placa del embudo, con
          sus dos salidas adentro— y las noticias bajaron al feed, que es lo
          único que un mobile ve.
        */}
        <aside className={styles.sidebarRight}>
          <AwardsAcceso variant="sidebar" />
          <XvIdealAcceso variant="sidebar" />
          <ClubsPromoCard variant="sidebar" />
        </aside>
      </div >
    </div >
  );
}
