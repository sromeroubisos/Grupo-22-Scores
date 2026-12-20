// Bases propias de un torneo para el export editorial de partido. Cada base trae
// cuatro archivos: posteo (1080x1350) e historia (1080x1920), y en cada formato la
// versión CON FOTO —un PNG con la parte de arriba transparente que se apoya sobre la
// foto del partido— y la SIN FOTO, opaca, para cuando no hay foto que subir.
//
// La base no se elige a mano: el modal la precarga según el torneo (y la etapa) del
// partido, y al dibujar se cambia sola a la variante que corresponde al formato y a
// si hay foto o no. Si el usuario saca la base o elige otro degradado, manda lo suyo.
//
// Originales en `Documentos/________S22/2025/MESES/RECURSOS - Fondo y Tipografias`
// (FONDO BASE / FONDO SIN FOTO / HISTORIA ...); acá van comprimidos a WebP.

export type TournamentBaseVariants = {
    /** Se superpone a la foto: arriba transparente, abajo el color del torneo. */
    photo: string;
    /** Opaca: es el fondo entero cuando no hay foto. */
    noPhoto: string;
};

export type TournamentExportBase = {
    id: string;
    name: string;
    post: TournamentBaseVariants;
    story: TournamentBaseVariants;
    /** Color de las letras sobre la base (la placa clásica); sin dato, blanco. */
    ink?: string;
};

const DIR = '/exports/bases/';

function base(id: string, name: string, file: string): TournamentExportBase {
    return {
        id,
        name,
        post: { photo: `${DIR}${file}-post.webp`, noPhoto: `${DIR}${file}-post-sin-foto.webp` },
        story: { photo: `${DIR}${file}-story.webp`, noPhoto: `${DIR}${file}-story-sin-foto.webp` },
    };
}

const BASES = {
    // Roja: la etapa de Dubái del circuito principal.
    svnsDubai: base('svns-dubai', 'HSBC SVNS · Dubái', 'svns-dubai'),
    // Azul petróleo con la banda verde arriba: la etapa de Ciudad del Cabo.
    svnsCapeTown: base('svns-capetown', 'HSBC SVNS · Ciudad del Cabo', 'svns-capetown'),
    // Lila grisácea: el SVNS 3, en todas sus etapas.
    svns3: base('svns3', 'HSBC SVNS 3', 'svns3'),
    // Verde: la base de los torneos argentinos de Salida de 22 (FONDO BASE / FONDO SIN
    // FOTO / FONDO VERTICAL). La historia con foto se arma de la de posteo: el rótulo
    // arriba y la textura abajo, con la misma caída.
    sevenRepublica: base('seven-republica', 'Seven de la República', 'seven-republica'),
    // Celeste argentino: la misma base recoloreada por luminancia (sombras azul marino,
    // luces celeste), con el rótulo blanco intacto. Femenino y Ascenso.
    sevenRepublicaCeleste: base('seven-republica-celeste', 'Seven de la República · celeste', 'seven-republica-celeste'),
    // Azul nacional: la foto azul de los torneos de la UAR (export-backgrounds/azul.jpg),
    // la misma de sus tablas y fixtures. Es la que lleva la República.
    sevenRepublicaAzul: base('seven-republica-azul', 'Seven de la República', 'seven-republica-azul'),
    // Verde Sudamérica Rugby: la base de Ciudad del Cabo recoloreada por luminancia al
    // verde césped de la SAR (el rótulo SALIDA DE 22 sigue blanco).
    sudamericaRugby: base('sudamerica-rugby', 'Sudamérica Rugby', 'sudamerica-rugby'),
    // El Ascenso: azul con las letras en dorado.
    sevenRepublicaAscenso: {
        ...base('seven-republica-ascenso', 'Seven de la República · Ascenso', 'seven-republica-azul'),
        ink: '#F2C230',
    },
    // Copas europeas y Premiership: las tres de Salida de 22 (FONDO BASE / FONDO SIN FOTO / HISTORIA ...).
    premiership: base('prem', 'Premiership', 'prem'),
    championsCup: base('champions', 'Champions Cup', 'champions'),
    challengeCup: base('challenge', 'Challenge Cup', 'challenge'),
    // Negra: el fondo de las ligas europeas que no tienen base propia (el preset "MLR" de Tus fondos).
    europaNegra: base('europa', 'Europa · negra', 'europa'),
} as const;

const ALL_BASES: readonly TournamentExportBase[] = Object.values(BASES);

// tournaments.id de los circuitos (external_id `worldrugby:<nivel>-<año>-<m|w>`).
const SVNS3_TOURNAMENTS = new Set([
    '45abed49-dec6-400c-8c7e-b21565f4058d', // svns3-2026-m
    '1a53a451-a47e-4f20-8869-e52fac61a6ca', // svns3-2026-w
    '9e884bc7-dd2d-4ed9-adc9-f6a54e03e13d', // svns3-2027-m
    '20b7a516-3ff9-4c18-9b8b-ad76576b63b1', // svns3-2027-w
]);

// Seven de la República 2026 (Paraná): los cuatro en el azul nacional; los dos
// Ascensos, además, con letras doradas.
const SEVEN_REPUBLICA_TOURNAMENTS = new Map<string, TournamentExportBase>([
    ['d1e5bc34-89e7-4211-866f-0cc8393bdef9', BASES.sevenRepublicaAzul], // Campeonato
    ['4284b867-6682-4874-ae73-c636a429b5f8', BASES.sevenRepublicaAscenso], // Ascenso
    ['6fbcdb47-78e5-49d0-b3c2-41b49e306d5d', BASES.sevenRepublicaAzul], // Femenino - Campeonato
    ['f31caf4a-a366-4d69-b643-06a61244b803', BASES.sevenRepublicaAscenso], // Femenino - Ascenso
]);

// Torneos de Sudamérica Rugby con base propia.
const SUDAMERICA_RUGBY_TOURNAMENTS = new Set([
    '9d2b6c1e-5a18-4f3e-8b7a-1c2d3e4f5a18', // Sudamericano M18 Asunción 2026
]);

// Premiership, Champions y Challenge Cup: tanto el torneo de la base (`tournaments.id`) como
// el del proveedor (`rp-comp-<id>`), que es el que traen los partidos externos. La copa
// galesa y las otras Premiership (Gales, Escocia) NO entran: son otra competición.
const EUROPE_TOURNAMENTS = new Map<string, TournamentExportBase>([
    ['0beec6af-5afe-414d-aabd-260bba78b424', BASES.premiership], // Premiership Rugby
    ['rp-comp-201', BASES.premiership],
    ['ff17e563-d6b9-4148-b95c-0d5644aea14e', BASES.championsCup], // Champions Cup
    ['rp-comp-242', BASES.championsCup],
    ['dbc1a2a3-bab8-41a8-a11d-bccdc608ff1d', BASES.challengeCup], // Challenge Cup (EPCR)
    ['rp-comp-243', BASES.challengeCup],
]);

// Resto de las ligas y copas de Europa (rugby): sin base propia, todas salen en la negra.
// Va después de EUROPE_TOURNAMENTS, que manda en las que sí tienen la suya.
const EUROPE_BLACK_TOURNAMENTS: ReadonlySet<string> = new Set([
    // Francia
    '294bbd25-e9fb-4dca-ad0b-5c0d722f6493', // Top 14
    'd68ac834-412a-4a6a-ab6c-789c8c21f561', // Pro D2
    '9434067d-a07e-4202-b106-b7b983390c4e', // Nationale
    'e28a1fe3-e9b5-4d38-8f5f-3ac0877d71d0', // Elite 1 Women
    'ca6c95be-9d7f-4dd7-80f1-a65810ec5baa', // Supersevens
    // Inglaterra
    'a2b2b865-9a80-4594-b5d5-1678932a50c1', // Championship Cup
    '1d003efd-fe9c-40e9-afed-5dcfd65b34a8', // Championship Rugby
    'e953b245-3fa5-42ad-af87-1ca5779e1705', // Premiership Rugby Cup
    '3b112e7a-1c35-4f34-888e-5057e6574d5d', // Premiership Women
    // Gales
    '35f4d6cc-114d-4ac5-a9a0-0d6a64f18de8', // Challenge Cup (proveedor flashscore)
    'f639d077-b01d-47f9-85c7-ff2752b47cd2', // Premiership (Admiral National League)
    '27dfe6f6-9350-49d5-be17-c5ff9b8b0f93', // Super Rygbi Cymru
    // Escocia
    '696d6d43-2df3-4d2e-9961-8896d32cb196', // Premiership
    '7260f898-ee30-44ba-b551-9070c26ee845', // Super Series
    // Irlanda e Italia
    'e2210f63-b844-4818-8788-08a236666818', // All Ireland League
    '20ab44d0-46fc-45a3-9d49-78310284cc3b', // Serie A Elite
    'fe3ffd7d-d79f-4847-bd4d-212e4b773e68', // Coppa Italia
    // España
    '2a4f54ba-77ff-4777-b71d-f78e1931920a', // Division de Honor
    'bbcf3820-0d8c-4e50-a79d-229065dba262', // División de Honor
    '01f70bf9-be49-4bd9-a189-227104db5077', // División de Honor Élite
    '5314c1d9-a2da-4027-91a2-9ded970b4a97', // División de Honor B
    '2c91670c-ad04-4f91-89d4-79ae76ab96ad', // División de Honor B Femenina
    '0fa0dcd0-f804-4d95-ba11-c8ce3effd8ca', // Liga Iberdrola de Rugby
    '95364e47-9a87-409d-b303-0677e6d40a14', // Competición Nacional M23
    'bded7dc0-126f-4075-b58b-41b4a4ff9d2d', // Copa del Rey 2026/27
    '0ce87932-c487-42d4-8589-857e430e322b', // Supercopa de España 2026
    // Portugal
    'd59aa76f-c365-4f64-9d6c-4b4aa79b80ec', // CN Honra
    '523c9aa9-cf5b-4c67-a9e2-fbdf206af681', // Super XV
    // Resto de Europa
    'bd58a1d3-7bea-4717-8a2f-1d29f9f8aff3', // Division 1 (Bélgica)
    '03ffade2-8bcd-4bde-a57b-dbd49870d710', // Extraliga (Chequia)
    '3faf793b-a375-4745-bd83-6300f1581da2', // SM-sarja (Finlandia)
    'fdf7a1ac-333d-4e3f-97ea-22986155ae02', // Didi 10 (Georgia)
    '9f427de1-d529-40aa-867f-162e69b7add4', // 1. Bundesliga (Alemania)
    'ad8e7977-7b1d-473c-86af-55e16199cd12', // Ereklasse (Países Bajos)
    'c700c50d-0345-45c7-8cd8-1465339647b3', // Ekstraliga (Polonia)
    '96c7551c-1519-42fe-85af-da296f6c95d5', // Liga Nationala (Rumania)
    '86fa05e1-15f2-4628-8a91-81c0fa9f15b2', // Premier League (Rusia)
    // Internacionales europeos
    'f496f76c-5bbf-478c-8dd3-023b404825ce', // Six Nations
    '7b678546-19e5-4145-9664-abedf37589a3', // Six Nations U18
    'a2afda69-d45a-40f5-9432-3e1086e80a6a', // Six Nations Festival U18 W
    '0e56f31c-3d9d-474b-9a90-4bbef1f44333', // United Rugby Championship
    '0ccbdee1-3257-4d51-a526-3610577a4678', // Clasificatorio Europeo Under 18
    '0a0a22db-44b1-444c-9d2b-06a4af819086', // Rugby Europe Men's Conference
    'cfabc135-7b9e-4a3f-8eb5-61f0a8f456d0', // Rugby Europe Men's Trophy
    '54602a06-6e4f-4fd3-9636-d9b429d569f7', // Rugby Europe Super Cup
    '5c50f1d6-d3a3-449e-a2aa-f7977db20b44', // Rugby Europe U18 Championship
    'cd0e07ce-29c9-467a-b0bf-02413e5bc9a8', // Rugby Europe U20 Championship
    '1a2ab738-daec-4972-8303-73b302190c6c', // Rugby Europe Women's Conference
    '588aafd0-e7d7-4ed4-9658-f98471c3d7c7', // Rugby Europe Women's Trophy
    'fc8622f7-f145-4c03-ad2c-46b0b2cc46da', // Women's Rugby Europe Championship
]);


const SVNS1_TOURNAMENTS = new Set([
    '2d45ed1f-cb37-4e37-aadc-e8f08187adf3', // svns-2026-m
    'fc66b526-a14b-4dbb-afb4-b7c76d68c756', // svns-2026-w
    'c3c1b580-2cb9-4cba-aeb6-c63af2c62656', // svns-2027-m
    'a2e0fc81-cb52-46c8-bb95-a1eb19ec474c', // svns-2027-w
]);

// El circuito es UN torneo por temporada; la etapa de Dubái se reconoce por la fecha
// (las mismas ventanas que `SVNS_DB_STAGES`, con un día de margen por el huso: Ciudad
// del Cabo cae una semana después, no hay forma de pisarse).
const SVNS1_DUBAI_WINDOWS: readonly (readonly [string, string])[] = [
    ['2025-11-28', '2025-12-01'],
    ['2026-11-27', '2026-11-30'],
];

// Ciudad del Cabo (mismas fechas que `SVNS_DB_STAGES`, con un día de margen por el huso).
const SVNS1_CAPE_TOWN_WINDOWS: readonly (readonly [string, string])[] = [
    ['2025-12-05', '2025-12-08'],
    ['2026-12-04', '2026-12-07'],
];

function isoDay(value: string | number | Date | null | undefined): string | null {
    if (value == null || value === '') return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

/** Base que le corresponde a un partido por su torneo (y su fecha, si el torneo tiene etapas). */
export function resolveTournamentExportBase(
    tournamentId: string | number | null | undefined,
    kickoffAt?: string | number | Date | null,
): TournamentExportBase | null {
    if (tournamentId == null) return null;
    const key = String(tournamentId).trim().toLowerCase();
    if (SVNS3_TOURNAMENTS.has(key)) return BASES.svns3;
    const republica = SEVEN_REPUBLICA_TOURNAMENTS.get(key);
    if (republica) return republica;
    if (SUDAMERICA_RUGBY_TOURNAMENTS.has(key)) return BASES.sudamericaRugby;
    const europe = EUROPE_TOURNAMENTS.get(key);
    if (europe) return europe;
    if (EUROPE_BLACK_TOURNAMENTS.has(key)) return BASES.europaNegra;
    if (SVNS1_TOURNAMENTS.has(key)) {
        const day = isoDay(kickoffAt);
        if (day && SVNS1_DUBAI_WINDOWS.some(([from, to]) => day >= from && day <= to)) return BASES.svnsDubai;
        if (day && SVNS1_CAPE_TOWN_WINDOWS.some(([from, to]) => day >= from && day <= to)) return BASES.svnsCapeTown;
    }
    return null;
}

/** Si `src` es cualquiera de los archivos de una base, esa base. */
export function tournamentBaseFromSrc(src: string | null | undefined): TournamentExportBase | null {
    const value = (src || '').trim();
    if (!value) return null;
    return ALL_BASES.find((item) => (
        [item.post.photo, item.post.noPhoto, item.story.photo, item.story.noPhoto].some((file) => value.endsWith(file))
    )) ?? null;
}

/**
 * Qué se dibuja con una base: con foto, la foto abajo y la base CON FOTO encima; sin
 * foto, la SIN FOTO de fondo (y como capa, que al ser opaca y del mismo tamaño queda
 * igual y apaga las sombras que la pieza pinta cuando no hay capa).
 */
export function resolveEditorialBaseLayers(
    item: TournamentExportBase,
    options: { story: boolean; photoSrc?: string | null },
): { backgroundImage: string; gradientImage: string } {
    const variants = options.story ? item.story : item.post;
    const photo = (options.photoSrc || '').trim();
    return photo
        ? { backgroundImage: photo, gradientImage: variants.photo }
        : { backgroundImage: variants.noPhoto, gradientImage: variants.noPhoto };
}
