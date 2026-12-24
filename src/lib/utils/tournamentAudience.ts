export type TournamentAudience = 'mayores' | 'juveniles';

/**
 * Cómo se lee cada segmento en pantalla. La clave `juveniles` es la que viaja en
 * la URL (`?audience=juveniles`) y en el estado, así que no se toca: lo que
 * cambia es el rótulo, porque la pestaña no es sólo de juveniles — también es
 * donde vive la reserva (Intermedia, Preintermedia).
 */
export const AUDIENCE_LABELS: Record<TournamentAudience, string> = {
    mayores: 'Mayores',
    juveniles: 'Juveniles/Reserva',
};

type TournamentAudienceInput = {
    ageGrade?: string | null;
    category?: string | null;
    ageGroup?: string | null;
    name?: string | null;
    displayName?: string | null;
    originalName?: string | null;
    categories?: Array<string | null | undefined> | null;
    isYouth?: boolean | null;
    /**
     * El grado, cuando el torneo lo tiene. Decide antes que todo lo demás en un
     * caso: la Intermedia y las Preintermedias son equipos de RESERVA, y van con
     * juveniles y no en la portada de mayores. Ver abajo.
     */
    subcategory?: string | null;
};

/**
 * Los grados de reserva de una división de mayores.
 *
 * `age_grade` dice `mayores` —y está bien, son jugadores adultos— pero el equipo
 * que juega la Intermedia del Top 14 no es el primero del club: es el segundo.
 * Agrupados con la Superior, la portada muestra ocho entradas del mismo torneo;
 * agrupados con juveniles, quedan donde el hincha los busca.
 *
 * Por qué se mira ANTES que el grado y que el nombre: `PRIMERA A - Intermedia`
 * matchea `/\bprimera\b/` de `ADULT_PATTERNS` y su `age_grade` dice `mayores`,
 * así que sin esta puerta cualquiera de los dos lo mandaría a la portada.
 *
 * Por qué no va anclada al principio: el `subcategory` viene limpio
 * (`Intermedia`), pero el nombre no (`Top 14 - Intermedia`), y la portada resuelve
 * la audiencia de un partido SÓLO por nombre — no tiene el grado a mano.
 * `(?:pre[\s-]?)?` cubre las tres grafías que llegan: `Preintermedia`,
 * `Pre Intermedia` y `Pre-Intermedia`.
 */
const RESERVA = /\b(?:pre[\s-]?)?intermedias?\b|\breservas?\b/i;

const YOUTH_PATTERNS = [
    /\bjuv(?:enil(?:es)?)?\b/i,
    /\b(?:u|m)\s*-?\s*\d{1,2}\b/i,
    /\bsub\s*-?\s*\d{1,2}\b/i,
    /\binfantil(?:es)?\b/i,
    /\bcadete(?:s)?\b/i,
    /\bmenores?\b/i,
    /\bformativas?\b/i,
];

// `reserva` NO está acá a propósito: es el otro segmento. Ver RESERVA arriba.
const ADULT_PATTERNS = [
    /\bmayores?\b/i,
    /\badult(?:s)?\b/i,
    /\bsenior(?:es)?\b/i,
    /\bprimera\b/i,
    /\bveteran(?:o|os|a|as)\b/i,
    /\bsuperior\b/i,
];

function collectHints(values: Array<string | null | undefined>): string[] {
    return values
        .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
        .map((value) => value.trim());
}

function matchesAnyPattern(values: string[], patterns: RegExp[]): boolean {
    return values.some((value) => patterns.some((pattern) => pattern.test(value)));
}

/**
 * A qué segmento de la portada pertenece un torneo.
 *
 * El orden en que se miran las pistas ES la regla, y se lee así:
 *
 *  1. `isYouth` explícito.
 *  2. Reserva (Intermedia / Preintermedia / Reserva), venga del grado, de la
 *     categoría o del nombre. Va arriba del `age_grade` porque son adultos y el
 *     grado dice `mayores`: si lo dejáramos decidir, la reserva volvería a la
 *     portada.
 *  3. `age_grade` / `age_group`. **Éste es el override del super admin**: lo que
 *     elija en el creador de torneos gana sobre lo que diga el nombre, que es lo
 *     de más abajo.
 *  4. Categoría, y recién al final el nombre — de donde sale que un
 *     "Menores de 15" caiga solo en juveniles/reserva sin que nadie lo cargue a
 *     mano, porque la portada resuelve los partidos únicamente por nombre.
 */
export function resolveTournamentAudience(input: TournamentAudienceInput): TournamentAudience {
    if (input.isYouth) {
        return 'juveniles';
    }

    const ageHints = collectHints([input.ageGrade, input.ageGroup]);
    const categoryHints = collectHints([input.category, ...(input.categories ?? [])]);
    const nameHints = collectHints([input.name, input.displayName, input.originalName]);

    // La reserva va con juveniles, no en la portada de mayores. Se mira en las
    // cuatro fuentes porque cada pantalla tiene distintas a mano: la consola pasa
    // el `subcategory`, el super admin puede escribirlo como grado, y la portada
    // sólo cuenta con el nombre del torneo del partido.
    if (matchesAnyPattern(
        collectHints([input.subcategory]).concat(ageHints, categoryHints, nameHints),
        [RESERVA],
    )) {
        return 'juveniles';
    }

    if (matchesAnyPattern(ageHints, YOUTH_PATTERNS)) {
        return 'juveniles';
    }

    if (matchesAnyPattern(ageHints, ADULT_PATTERNS)) {
        return 'mayores';
    }

    if (matchesAnyPattern(categoryHints, YOUTH_PATTERNS)) {
        return 'juveniles';
    }

    if (matchesAnyPattern(categoryHints, ADULT_PATTERNS)) {
        return 'mayores';
    }

    if (matchesAnyPattern(nameHints, YOUTH_PATTERNS)) {
        return 'juveniles';
    }

    if (matchesAnyPattern(nameHints, ADULT_PATTERNS)) {
        return 'mayores';
    }

    return 'mayores';
}

/**
 * Las competencias que van en LOS DOS segmentos.
 *
 * `resolveTournamentAudience` contesta *qué es* un torneo y por eso devuelve un
 * solo valor: de eso dependen la derivación de clubes elegibles y el grado que
 * propone el creador, y ahí un torneo no puede ser dos cosas a la vez.
 *
 * Pero *dónde se muestra* es otra pregunta. El Campeonato Argentino Juvenil es
 * de M17 y su lugar natural es la pestaña de juveniles, sólo que es un torneo de
 * SELECCIONADOS: el hincha lo busca en la portada igual que un Seis Naciones, y
 * esconderlo detrás de la pestaña es perderlo. Por eso la lista es de
 * competencias, no de categorías — lo que la habilita es la jerarquía del
 * torneo, no su edad.
 *
 * Sumar otra competencia es agregar un patrón acá. Va por NOMBRE y no por id
 * porque la portada resuelve la audiencia de un partido sólo con el nombre del
 * torneo, sin el catálogo a mano, y así las dos pantallas coinciden.
 */
/**
 * Los torneos INTERNACIONALES juveniles de rugby: selecciones nacionales M17 a
 * M21. Regla del usuario (2026-12-10): todos van en primera plana, en mayores y
 * en juveniles, como un Seis Naciones. La portada los sube además a la tanda de
 * arriba (`RUGBY_FEATURED` en `app/page.tsx`).
 *
 * Van por nombre exacto de la competencia, con la marca de la federación
 * (Asia Rugby, Rugby Europe, World Rugby…): un torneo de CLUBES nunca la lleva,
 * y los nombres de otros deportes ("WCH U20" de hockey sobre hielo, los M15 del
 * ITF) no matchean.
 */
export const INTERNATIONAL_YOUTH_RUGBY_PATTERNS: readonly RegExp[] = [
    // Asia Rugby: el M19 del XV y los seven M18 y M20.
    /\basia\s+rugby\b.*\b(?:u|m)\s*-?\s*(?:1[5-9]|2[01])\b/i,
    // Seis Naciones M20, en las grafías que llegan.
    /\b(?:u|m)\s*-?\s*20\s+six\s+nations\b|\bsix\s+nations\s+(?:u|m)\s*-?\s*20\b|\bseis\s+naciones\s+(?:m|u|sub)\s*-?\s*20\b/i,
    // Rugby Championship M20.
    /\brugby\s+championship\s+(?:u|m)\s*-?\s*20\b|\b(?:u|m)\s*-?\s*20\s+rugby\s+championship\b/i,
    // El Mundial M20 y el Trophy de World Rugby.
    /\bworld\s+rugby\s+(?:u|m)\s*-?\s*20\b|^world\s+championship\s+u\s*-?\s*20$|\bjunior\s+world\s+(?:championship|trophy)\b|^u\s*-?\s*20\s+trophy$|\bmundial\s+(?:m|u|sub)\s*-?\s*20\b|\bmundial\s+juvenil\b/i,
    /\binternational\s+series\s+u\s*-?\s*20\b/i,
    // El U20 Challenger de World Rugby (Santiago 2026, con Chile y Brasil).
    /\bu20\s+challenger\b/i,
    // Rugby Europe U18 y U20.
    /\brugby\s+europe\s+u\s*-?\s*(?:18|20)\b/i,
    // El Trofeo Barthés: el M20 de Rugby Africa.
    /\bbarth[eé]s\b/i,
    // Los Sudamericanos juveniles de Sudamérica Rugby (M18 de Asunción, M19, M20).
    /\bsudamerican[oa]\s+(?:m|u|sub)\s*-?\s*(?:1[5-9]|2[01])\b/i,
    // El Global Youth Sevens (Auckland, diciembre 2026): el seven M18 de clubes y academias
    // de Oceanía, masculino y femenino. Por el grado iría solo a juveniles y la portada abre
    // en mayores. Nombre exacto con la marca.
    /\bglobal\s+youth\s+sevens\b/i,
];

/** Si es un internacional juvenil de selecciones (va en primera plana). */
export function isInternationalYouthRugby(name: string | null | undefined): boolean {
    return typeof name === 'string' && INTERNATIONAL_YOUTH_RUGBY_PATTERNS.some((p) => p.test(name));
}

const BOTH_AUDIENCES_PATTERNS = [
    /\bcampeonato\s+argentino\s+juvenil\b/i,
    // Los Argentinos de Seleccionados de hockey (CAH): Sub 14, Sub 16 y Sub 19
    // por grado, pero son las selecciones provinciales —la misma jerarquía que
    // el Juvenil de rugby—, y el hincha los busca en la portada. Las dos
    // grafías porque el sitio escribe "Seleccionados" y la gente "Selecciones".
    /\bcampeonatos?\s+argentinos?\s+de\s+seleccion(?:ad[oa]s|es)\b/i,
    // El M16 Desarrollo de la UAR: Norte y Sur desde 2023, y el Nacional con
    // Copa de Oro y de Plata hasta 2022. Juegan los seleccionados de las uniones.
    // Va con la forma exacta del nombre: la URBA tiene decenas de torneos de
    // CLUBES que dicen "M 16 … Desarrollo" y ninguno puede colarse a la portada.
    /\bm16\s+desarrollo\s+(?:norte|sur)\b|\bnacional\s+desarrollo\s+m16\b/i,
    // Los amistosos entre SELECCIONADOS (Argentina M19 vs. la Academia Italiana):
    // el feed les pone de nombre su `round_label`, y un M19 de selección se busca
    // en la portada igual que el Juvenil. Va con la forma exacta "amistoso de
    // seleccionados" para que el amistoso de la M19 de un club no se cuele.
    /\bamistosos?\s+(?:internacional(?:es)?\s+)?de\s+seleccionad[oa]s\b/i,
    // El torneo que junta los amistosos internacionales: hay selecciones mayores y
    // juveniles (Argentina M19 vs. Italia M19), y el nombre no dice el grado. Va
    // anclado para que el rótulo "Amistoso internacional · 2026" de un club no entre.
    /^amistosos?\s+internacional(?:es)?$/i,
    // El Select 12 de la UAR: la Zona Desarrollo del Argentino Juvenil M17, con
    // los seleccionados de las uniones. Medido contra los 1.199 nombres de
    // `tournaments`: es el único que lo dice.
    /\bselect\s*12\b/i,
    // El Seven del Fin del Mundo (Ushuaia, diciembre 2026): masculino, M17 y femenino
    // son tres torneos de un mismo fin de semana, y el M17 por el grado iría solo a
    // juveniles. Se busca en la portada de los dos segmentos.
    /\bseven\s+del\s+fin\s+del\s+mundo\b/i,
    // Campeones Veco Villegas (Tucumán, M19): el torneo de los campeones M19 de
    // cada unión del país. Es de M19, pero es de los grandes del calendario
    // argentino y el hincha lo busca en la portada de mayores.
    /\bveco\s+villegas\b/i,
    // El Torneo Nacional de Clubes Campeones M17 (Salta, noviembre 2026): el
    // gemelo del Veco para M17, un campeón de cada unión. Es de M17 y por el grado
    // iría solo a juveniles, pero es un nacional y se busca en la portada. Nombre
    // exacto con "nacional de clubes campeones": ningún otro torneo lo dice.
    /\bnacional\s+de\s+clubes\s+campeones\s+m\s*-?\s*17\b/i,
    // Todos los internacionales juveniles de selecciones (ver abajo).
    ...INTERNATIONAL_YOUTH_RUGBY_PATTERNS,
];

/** Si el torneo se muestra en los dos segmentos en vez de en el suyo. */
export function isDualAudienceTournament(input: TournamentAudienceInput): boolean {
    return matchesAnyPattern(
        collectHints([input.name, input.displayName, input.originalName]),
        BOTH_AUDIENCES_PATTERNS,
    );
}

/**
 * Si un torneo entra en el segmento que se está mirando. Es lo que usan los
 * FILTROS de pantalla —portada, listado, catálogo público—, y lo único que
 * agrega sobre comparar la audiencia es la puerta de arriba.
 *
 * Los otros consumidores (clubes elegibles, requisitos del torneo, el grado que
 * propone el creador) siguen con `resolveTournamentAudience`: ahí hace falta un
 * valor, no una pertenencia.
 */
export function matchesTournamentAudience(
    input: TournamentAudienceInput,
    audience: TournamentAudience | 'all',
): boolean {
    // "all": el selector de ligas ya no se parte en pestañas; cada unión separa
    // Competiciones / Reserva / Juveniles por dentro.
    if (audience === 'all') return true;
    if (isDualAudienceTournament(input)) return true;
    return resolveTournamentAudience(input) === audience;
}

export function syncAgeGradeWithAudience(
    ageGrade: string | null | undefined,
    audience: TournamentAudience,
): string {
    const normalizedAgeGrade = ageGrade?.trim() || '';
    const currentAudience = resolveTournamentAudience({ ageGrade: normalizedAgeGrade });

    if (audience === 'juveniles') {
        return currentAudience === 'juveniles' && normalizedAgeGrade ? normalizedAgeGrade : 'Juveniles';
    }

    return 'Mayores (Adults)';
}
