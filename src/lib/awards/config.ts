// Las dos ediciones de los premios y sus categorías. Es contenido editorial:
// agregar una categoría es agregar una línea acá, sin tocar tablas.

export const AWARD_STAGES = ['postulaciones', 'votacion', 'resultados'] as const;
export type AwardStage = (typeof AWARD_STAGES)[number];

/**
 * Cómo se arma y se vota una categoría:
 *  - person: jugador/a o entrenador/a, de la base o escrito a mano. Postula la gente, vota la terna.
 *  - club: un club. Igual que person.
 *  - moment: un gol o un partido, escrito a mano ("Ciudad vs SIC, fecha 9"). Postula la gente, vota la terna.
 *  - play: la jugada de los pibes: un link a un video que revisa un editor.
 *  - xi: equipo ideal. Se arma con los 11 más postulados y NO se vota; si no hay cobertura
 *    suficiente (menos de 11 candidatos), se omite.
 *  - editorial: nuestra lectura de un premio de afuera (los de la FIH). No se postula ni se vota:
 *    la carga un editor.
 */
export type AwardKind = 'person' | 'club' | 'moment' | 'play' | 'xi' | 'editorial';

export interface AwardCategory {
    slug: string;
    name: string;
    kind: AwardKind;
    description: string;
    /** El grupo con el que se agrupan las categorías en pantalla. */
    group: string;
    /** Ayuda del campo de texto en las categorías `moment`. */
    placeholder?: string;
    /**
     * Terna cargada por la editorial (los nominados que salen en los carruseles), no por
     * postulaciones. Se vota apenas llega `opensAt`, sin importar la etapa de la edición,
     * y "Armar terna" no la toca.
     */
    curated?: boolean;
    /** Desde cuándo se vota (ISO con huso, hora argentina). Antes se muestra como "Abre…". */
    opensAt?: string;
    /** La pestaña de la página de votación donde vive (solo categorías curadas). */
    section?: AwardSection;
    /** Textos del desplegable de extras. Sin esto, son los del XV ideal de cada región. */
    extras?: { label: string; placeholder: string; tag: string };
    /** Permite votar a alguien fuera de la terna escribiendo nombre y club. Lo escrito no se publica. */
    writeIn?: boolean;
    /**
     * La categoría no se vota acá: es un acceso a otra votación (el XV Ideal de una región).
     * No lleva terna ni cuenta votos; en su espacio va el texto y un botón al link.
     */
    link?: { href: string; label: string; text: string };
}

/** Las pestañas de la página de votación. Una sin categorías se muestra como "Próximamente". */
export const AWARD_SECTIONS = [
    { key: 'local', label: 'Rugby local' },
    { key: 'internacional', label: 'Rugby internacional' },
    { key: 'entrenador', label: 'Entrenador del año' },
    { key: 'super-rugby-americas', label: 'Super Rugby Américas' },
] as const;
export type AwardSection = (typeof AWARD_SECTIONS)[number]['key'];

/** ¿Ya se puede votar esta categoría curada? */
export function isCategoryOpen(category: AwardCategory, now: number): boolean {
    if (!category.curated) return false;
    if (!category.opensAt) return true;
    const at = Date.parse(category.opensAt);
    return Number.isFinite(at) && at <= now;
}

export interface AwardEditionConfig {
    slug: string;
    name: string;
    sportLabel: string;
    /** Valores de `clubs.sport` que pertenecen a esta edición. */
    sports: string[];
    tagline: string;
    /**
     * true = las personas postuladas tienen que ser jugadores de nuestra base (people):
     * no se acepta un nombre escrito a mano. Rugby local: lo cargado es lo postulable.
     */
    playersFromDb?: boolean;
    /**
     * true = el jugador postulado tiene que haber debutado en primera: figurar en la formación de
     * un partido de un club de plantel superior. Puede ser menor de edad. Hoy solo el rugby lo
     * puede verificar (las formaciones de hockey todavía no están cargadas).
     */
    requireDebut?: boolean;
    /**
     * true = la edición es solo votación: sin postulaciones ni etapas. La página muestra los
     * espacios de voto de las categorías curadas (una por torneo), cada uno con su hora.
     */
    votingOnly?: boolean;
    /** true = la edición no se publica: no figura en /awards y su página da 404. */
    hidden?: boolean;
    /** Logo de la edición (en /public/awards). Sin logo, se arma el wordmark o se escribe el nombre. */
    logo?: { dark: string; light: string; poster: string; alt: string; size?: [number, number] };
    /** Wordmark armado en CSS mientras no haya archivos de logo: renglón de arriba. */
    wordmark?: string;
    categories: AwardCategory[];
}

/** Cuántos finalistas arma "Armar terna" por categoría votable. */
export const FINALISTS_PER_CATEGORY = 5;
/** Los once del equipo ideal. */
export const XI_SIZE = 11;

/**
 * ¿Es un club de plantel superior? En la base los clubes de juveniles y de
 * divisiones menores llevan su categoría (M15..M20, formativo, intermedia,
 * preintermedia...); el de primera no lleva ninguna. Se acepta primera y la
 * primera femenina.
 */
export function isSeniorCategory(category: string | null | undefined): boolean {
    const value = (category ?? '').trim().toLowerCase();
    return value === '' || value === 'primera' || value === 'mayores' || value === 'femenino';
}

export const PLAY_CATEGORY_SLUG = 'jugada-de-los-pibes';

/** Las categorías que se votan: el resto se arma a mano o se calcula. */
export function isVotableKind(kind: AwardKind): boolean {
    return kind === 'person' || kind === 'club' || kind === 'moment' || kind === 'play';
}

/** Las que reciben postulaciones de la gente. */
export function acceptsNominations(kind: AwardKind): boolean {
    return kind === 'person' || kind === 'club' || kind === 'moment' || kind === 'xi';
}

/** Jugador del año por región: la terna la arma la editorial y abre a la hora del carrusel. */
export const REGIONAL_GROUP = 'Jugador del año por región';

function regional(slug: string, region: string, opensAt: string): AwardCategory {
    return {
        slug: `jugador-${slug}`,
        name: `Jugador del año · ${region}`,
        kind: 'person',
        group: REGIONAL_GROUP,
        description: `Los cinco candidatos del ${region}. Un voto.`,
        curated: true,
        opensAt,
        section: 'local',
    };
}

const XV_IDEAL_REGIONAL_HREF = '/xv-ideal/regional-pampeano-patagonico-2026';

/** Una región que en vez de terna vota su XV Ideal: el espacio lleva a esa votación. */
function xvIdealRegional(slug: string, region: string, tab: string): AwardCategory {
    return {
        slug: `xv-ideal-${slug}`,
        name: `Jugador del año · ${region}`,
        kind: 'person',
        group: REGIONAL_GROUP,
        description: `El ${region} vota su XV ideal.`,
        curated: true,
        section: 'local',
        link: {
            href: `${XV_IDEAL_REGIONAL_HREF}#${tab === 'Pampeano' ? 'pampeano' : 'patagonico'}`,
            label: 'Armar mi XV ideal',
            text: `En el ${region} se vota el XV ideal de la temporada: un jugador por camiseta, entre los mejores de cada puesto.`,
        },
    };
}

/** En el orden de los carruseles: el que sale primero abre primero. */
const REGIONALES: AwardCategory[] = [
    regional('top14-urba', 'Top 14 de la URBA', '2026-12-02T14:15:00-03:00'),
    regional('top10-centro', 'Top 10 del Centro', '2026-12-02T20:15:00-03:00'),
    regional('litoral-a', 'Litoral A', '2026-12-03T09:15:00-03:00'),
    regional('noa', 'NOA', '2026-12-03T14:15:00-03:00'),
    regional('nea', 'NEA', '2026-12-04T14:15:00-03:00'),
    regional('copa-oro-oeste', 'Copa Oro del Oeste', '2026-12-04T09:15:00-03:00'),
    // Pampeano y Patagónico: su XV Ideal se votó aparte (/xv-ideal); ahora también tienen terna.
    regional('pampeano', 'Regional Pampeano', '2026-12-21T00:00:00-03:00'),
    regional('patagonico', 'Patagónico', '2026-12-21T00:00:00-03:00'),
];

/** Rugby internacional: la terna la arma la editorial. Sin `opensAt`, abre apenas se publica. */
const PUMA_DEL_ANO: AwardCategory = {
    slug: 'puma-del-ano',
    name: 'Puma del año',
    kind: 'person',
    group: 'Selecciones e internacional',
    description: 'Los cinco candidatos, con Los Pumas y en sus clubes. Un voto.',
    curated: true,
    section: 'internacional',
    // Los extras son el resto de los que jugaron un test en 2026.
    extras: { label: '¿Querés votar a otro?', placeholder: 'Elegí otro Puma que jugó en el año', tag: 'Otro Puma' },
};

/** La revelación entre los Pumas nuevos. Los extras son otros nominados, en el desplegable. */
const PUMA_REVELACION: AwardCategory = {
    slug: 'puma-revelacion',
    name: 'Revelación Puma',
    kind: 'person',
    group: 'Selecciones e internacional',
    description: 'Los cinco candidatos a revelación del año. Un voto.',
    curated: true,
    section: 'internacional',
    extras: { label: '¿Querés votar a otro?', placeholder: 'Elegí otro nominado', tag: 'Nominado' },
};

/** El mejor argentino sub-20: los Pumitas del Mundial M20 y los sub-20 que juegan en Europa. */
const PUMITA_DEL_ANO: AwardCategory = {
    slug: 'pumita-del-ano',
    name: 'Mejor argentino sub-20',
    kind: 'person',
    group: 'Selecciones e internacional',
    description: 'Los cinco candidatos entre los Pumitas y los sub-20 que juegan en Europa. Un voto.',
    curated: true,
    section: 'internacional',
    // Los extras son el resto del plantel del Mundial M20 y los sub-20 en clubes europeos.
    extras: { label: '¿Querés votar a otro?', placeholder: 'Elegí otro Pumita o sub-20 en Europa', tag: 'Otro sub-20' },
};

/** Seven masculino. Los extras son el resto de los que integraron un plantel en 2026 (World Rugby). */
const PUMA_SEVEN: AwardCategory = {
    slug: 'puma-seven-del-ano',
    opensAt: '2026-12-08T09:15:00-03:00',
    name: 'Puma 7s del año',
    kind: 'person',
    group: 'Selecciones e internacional',
    description: 'Los cinco candidatos del seven masculino. Un voto.',
    curated: true,
    section: 'internacional',
    extras: { label: '¿Querés votar a otro?', placeholder: 'Elegí otro nominado', tag: 'Nominado' },
};

/** Seven femenino. Los extras son el resto de las que integraron un plantel en 2026 (World Rugby). */
const YAGUARETES: AwardCategory = {
    slug: 'yaguaretes-del-ano',
    name: 'Yaguareté del año',
    kind: 'person',
    group: 'Selecciones e internacional',
    description: 'Las cinco candidatas del seven femenino. Un voto.',
    curated: true,
    section: 'internacional',
    opensAt: '2026-12-08T14:15:00-03:00',
    extras: { label: '¿Querés votar a otra?', placeholder: 'Elegí otra nominada', tag: 'Nominada' },
};

/** Los Cóndores (Chile XV). Los extras son el resto de los que integraron un plantel en 2026 (World Rugby). */
const CONDORES: AwardCategory = {
    slug: 'condor-del-ano',
    name: 'Cóndor del año',
    kind: 'person',
    group: 'Selecciones e internacional',
    description: 'Los cinco candidatos de Los Cóndores de Chile. Un voto.',
    curated: true,
    section: 'internacional',
    extras: { label: '¿Querés votar a otro?', placeholder: 'Elegí otro Cóndor que jugó en el año', tag: 'Otro Cóndor' },
};

/** Los Teros (Uruguay XV). Los extras son el resto de los que integraron un plantel en 2026 (World Rugby). */
const TEROS: AwardCategory = {
    slug: 'tero-del-ano',
    name: 'Tero del año',
    kind: 'person',
    group: 'Selecciones e internacional',
    description: 'Los cinco candidatos de Los Teros de Uruguay. Un voto.',
    curated: true,
    section: 'internacional',
    extras: { label: '¿Querés votar a otro?', placeholder: 'Elegí otro Tero que jugó en el año', tag: 'Otro Tero' },
};

/** La terna es del carrusel; además cada quien puede escribir a su entrenador. */
const ENTRENADOR: AwardCategory = {
    slug: 'entrenador-del-ano',
    name: 'Entrenador del año',
    kind: 'person',
    group: 'Local',
    description: 'Los cinco candidatos, o el que vos postules. Un voto.',
    curated: true,
    section: 'entrenador',
    opensAt: '2026-12-08T16:15:00-03:00',
    writeIn: true,
};

const JUGADA_DE_LOS_PIBES: AwardCategory = {
    slug: PLAY_CATEGORY_SLUG,
    name: 'Jugada de los pibes',
    kind: 'play',
    group: 'Momentos',
    description: 'La jugada de juveniles que mandó la gente.',
};

export const AWARD_EDITIONS: AwardEditionConfig[] = [
    {
        slug: 'salida-22',
        name: 'Salida 22 Awards',
        sportLabel: 'Rugby',
        sports: ['rugby'],
        tagline: 'Los premios del rugby los elige la gente que mira, juega y alienta.',
        playersFromDb: true,
        requireDebut: true,
        votingOnly: true,
        // Logos oficiales (carpeta Descargas). Se usa la versión verde en los dos temas: la
        // palabra AWARDS va en verde sólido y se lee; la "dorado" (letras blancas con contorno
        // amarillo) se pierde sobre fondos claros. Cambiarla es cambiar estas dos rutas.
        logo: {
            // Tema oscuro: la "dorado" recoloreada a un oro más profundo (#C99A1E) para que
            // contraste con las letras blancas. Tema claro: la verde, que se lee sobre crema.
            dark: '/awards/oficiales/s22-awards-2026-dorado-oscuro.png',
            light: '/awards/oficiales/s22-awards-2026-verde.png',
            poster: '/awards/salida-22-fondo.webp',
            alt: 'Salida de 22 Awards 2026',
            size: [3891, 2868],
        },
        categories: [
            { slug: 'jugador-del-ano', name: 'Jugador del año', kind: 'person', group: 'Local', description: 'El mejor de la temporada.' },
            { slug: 'jugadora-del-ano', name: 'Jugadora del año', kind: 'person', group: 'Local', description: 'La mejor de la temporada.' },
            { slug: 'revelacion', name: 'Revelación', kind: 'person', group: 'Local', description: 'Quien debutó en primera y más creció. Puede ser menor de edad.' },
            { slug: 'try-del-ano', name: 'Try del año', kind: 'person', group: 'Momentos', description: 'Quién hizo el mejor try. Contá cuál fue.' },
            { slug: 'club-del-ano', name: 'Club del año', kind: 'club', group: 'Local', description: 'Resultados, cantera y comunidad.' },
            JUGADA_DE_LOS_PIBES,
            ...REGIONALES,
            PUMA_DEL_ANO,
            PUMA_REVELACION,
            PUMITA_DEL_ANO,
            PUMA_SEVEN,
            YAGUARETES,
            CONDORES,
            TEROS,
            ENTRENADOR,
        ],
    },
    {
        slug: 'corner-corto',
        name: 'Corner Corto Awards',
        // Fuera de esta temporada: los Awards son solo rugby.
        hidden: true,
        sportLabel: 'Hockey',
        sports: ['field-hockey', 'hockey'],
        tagline: 'Los premios del hockey los elige la gente que mira, juega y alienta.',
        logo: {
            dark: '/awards/oficiales/cc22-awards-2026-verde.png',
            light: '/awards/oficiales/cc22-awards-2026-verde.png',
            poster: '/awards/oficiales/cc22-awards-2026-verde.png',
            alt: 'Corner Corto 22 Awards 2026',
            size: [3891, 2570],
        },
        categories: [
            { slug: 'mejor-club', name: 'Mejor club', kind: 'club', group: 'Local', description: 'Resultados, cantera y comunidad.' },
            { slug: 'mejor-jugadora-local', name: 'Mejor jugadora del hockey local', kind: 'person', group: 'Local', description: 'Damas: la mejor de la temporada.' },
            { slug: 'mejor-jugador-local', name: 'Mejor jugador del hockey local', kind: 'person', group: 'Local', description: 'Caballeros: el mejor de la temporada.' },
            { slug: 'revelacion', name: 'Revelación del año', kind: 'person', group: 'Local', description: 'Quien debutó en primera y más creció. Puede ser menor de edad.' },
            { slug: 'mejor-entrenador', name: 'Mejor entrenador o entrenadora', kind: 'person', group: 'Local', description: 'Quien más hizo crecer a su equipo.' },
            { slug: 'equipo-ideal', name: 'Equipo ideal local', kind: 'xi', group: 'Local', description: 'Las once figuras más postuladas. Solo se arma si hay cobertura suficiente; si no, se omite.' },
            { slug: 'gol-del-ano', name: 'Gol del año', kind: 'moment', group: 'Momentos', description: 'El gol que votaría todo el público.', placeholder: 'Ejemplo: gol de Julieta Paz a Banco Provincia, fecha 12' },
            { slug: 'partido-del-ano', name: 'Partido del año', kind: 'moment', group: 'Momentos', description: 'El que nadie se quiere perder.', placeholder: 'Ejemplo: Ciudad vs SIC, fecha 9' },
            JUGADA_DE_LOS_PIBES,
            { slug: 'mejor-leona', name: 'Mejor Leona', kind: 'person', group: 'Selecciones e internacional', description: 'Premio doble con Mejor León: la mejor de la selección femenina.' },
            { slug: 'mejor-leon', name: 'Mejor León', kind: 'person', group: 'Selecciones e internacional', description: 'Premio doble con Mejor Leona: el mejor de la selección masculina.' },
            { slug: 'mundo-jugadora', name: 'Mejor jugadora del mundo', kind: 'editorial', group: 'Selecciones e internacional', description: 'Nuestra lectura de los premios de la FIH.' },
            { slug: 'mundo-jugador', name: 'Mejor jugador del mundo', kind: 'editorial', group: 'Selecciones e internacional', description: 'Nuestra lectura de los premios de la FIH.' },
        ],
    },
];

export function getAwardEdition(slug: string | null | undefined): AwardEditionConfig | null {
    return AWARD_EDITIONS.find((edition) => edition.slug === slug) ?? null;
}

export function getAwardCategory(edition: AwardEditionConfig, slug: string | null | undefined): AwardCategory | null {
    return edition.categories.find((category) => category.slug === slug) ?? null;
}

/** Las categorías agrupadas, en el orden en que aparecen en la configuración. */
export function groupCategories(categories: readonly AwardCategory[]): { group: string; items: AwardCategory[] }[] {
    const out: { group: string; items: AwardCategory[] }[] = [];
    for (const category of categories) {
        const found = out.find((entry) => entry.group === category.group);
        if (found) found.items.push(category);
        else out.push({ group: category.group, items: [category] });
    }
    return out;
}

export function isAwardStage(value: unknown): value is AwardStage {
    return typeof value === 'string' && (AWARD_STAGES as readonly string[]).includes(value);
}

export const STAGE_LABELS: Record<AwardStage, string> = {
    postulaciones: 'Postulaciones',
    votacion: 'Votación',
    resultados: 'Resultados',
};
