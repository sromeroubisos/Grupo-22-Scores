/*
 * Los clásicos del rugby argentino, para jugarlos como partido suelto.
 *
 * Entraron solo los cruces que la prensa llama clásico (o derby), con la nota que lo dice al lado. Si
 * un cruce no tiene nombre propio publicado va con el de los dos clubes: no se inventan apodos. Un club
 * puede tener más de un clásico (Duendes, Marista, Curupaytí, Universitario de Tucumán).
 */

export interface Clasico {
    id: string;
    a: string;
    b: string;
    /** Nombre publicado del clásico. Sin nombre, se muestra solo el cruce. */
    name?: string;
    where: string;
    region: 'Buenos Aires' | 'Córdoba' | 'Litoral' | 'Noroeste' | 'Cuyo' | 'Pampeana' | 'Nordeste' | 'Patagonia';
}

export const CLASICO_REGIONS: Clasico['region'][] = ['Buenos Aires', 'Córdoba', 'Litoral', 'Noroeste', 'Cuyo', 'Pampeana', 'Nordeste', 'Patagonia'];

const c = (region: Clasico['region'], where: string, a: string, b: string, name?: string): Clasico => ({ id: `${a}|${b}`, a: `ar-${a}`, b: `ar-${b}`, region, where, ...(name ? { name } : {}) });

export const CLASICOS: Clasico[] = [
    // ── Buenos Aires ──
    c('Buenos Aires', 'San Isidro', 'casi', 'san-isidro-club', 'Clásico de San Isidro'), // espndeportes 15653553
    c('Buenos Aires', 'Belgrano y Tortuguitas', 'belgrano-athletic', 'asoc-alumni'), // espndeportes 14203444
    c('Buenos Aires', 'La Plata', 'la-plata', 'los-tilos', 'Clásico platense'), // lanacion 12102024
    c('Buenos Aires', 'Hurlingham', 'curupayti', 'hurling', 'Clásico de Hurlingham'), // espndeportes 16801751
    c('Buenos Aires', 'Zona sur', 'club-pucara', 'lomas-athletic', 'Derby de zona sur'), // espndeportes 16801751
    c('Buenos Aires', 'Zona oeste', 'los-matreros', 'curupayti', 'Clásico del oeste'), // espndeportes 11778283
    c('Buenos Aires', 'Zona norte', 'club-newman', 'club-champagnat', 'Clásico entre colegios'), // espndeportes 13990759
    c('Buenos Aires', 'Buenos Aires y Rosario', 'atletico-del-rosario', 'buenos-aires-crc', 'El más antiguo del rugby argentino'), // lacapital c10258432
    c('Buenos Aires', 'Los liceos', 'liceo-naval', 'liceo-militar'), // espndeportes 13545525
    // ── Córdoba ──
    c('Córdoba', 'Córdoba', 'tala-rugby-club', 'club-la-tablada', 'Clásico del norte'), // hoydia.com.ar
    c('Córdoba', 'Córdoba', 'jockey-club-cordoba', 'cordoba-athletic-club'), // hoydia.com.ar
    c('Córdoba', 'Villa María', 'jockey-club-villa-maria', 'san-martin-de-villa-maria', 'Clásico villamariense'), // cordobaxv.com.ar
    // ── Litoral ──
    c('Litoral', 'Rosario', 'jockey-club-de-rosario', 'duendes-r-c', 'Clásico rosarino'), // lacapital c10217186
    c('Litoral', 'Rosario', 'duendes-r-c', 'gimnasia-y-esgrima-de-rosario'), // lacapital c10258431
    c('Litoral', 'Santa Fe', 'santa-fe-r-c', 'crai', 'Clásico santafesino'), // ellitoral.com
    c('Litoral', 'Paraná', 'estudiantes-de-parana', 'parana-rowing', 'Clásico paranaense'), // analisisdigital.com.ar
    // ── Noroeste ──
    c('Noroeste', 'Tucumán', 'los-tarcos', 'universitario-de-tucuman', 'Clásico tucumano'), // lagaceta 1127285
    c('Noroeste', 'Tucumán', 'tucuman-rugby-club', 'universitario-de-tucuman'), // lagaceta 804909
    c('Noroeste', 'Salta', 'jockey-club-salta', 'gimnasia-y-tiro', 'Clásico salteño'), // cordobaxv.com.ar
    c('Noroeste', 'Santiago del Estero', 'old-lions-r-c', 'santiago-lawn-tennis-club', 'Clásico santiagueño'), // diariopanorama 564718
    // ── Cuyo ──
    c('Cuyo', 'Luján de Cuyo', 'marista-rugby-club', 'liceo-rugby-club', 'Clásico de la Carrodilla'), // ambito n3626630
    c('Cuyo', 'Mendoza', 'marista-rugby-club', 'mendoza-rugby-club', 'El más antiguo de Cuyo'), // losandes.com.ar
    c('Cuyo', 'San Juan', 'san-juan-rugby-club', 'universitario-de-san-juan', 'Superclásico sanjuanino'), // diariodecuyo n6568145
    // ── Pampeana ──
    c('Pampeana', 'Mar del Plata', 'mar-del-plata-club', 'ipr-sporting', 'Clásico marplatense'), // lacapitalmdp.com
    c('Pampeana', 'Bahía Blanca', 'argentino-de-bahia-blanca', 'sociedad-sportiva-de-bahia-blanca', 'Clásico bahiense'), // lacapitalmdp.com
    // ── Nordeste ──
    c('Nordeste', 'Resistencia', 'curne', 'regatas-de-resistencia'), // espndeportes 15168728
    c('Nordeste', 'Posadas', 'capri', 'centro-cazadores', 'Superclásico misionero'), // primeraedicion 114129
    // ── Patagonia ──
    c('Patagonia', 'Neuquén y Cipolletti', 'neuquen-r-c', 'marabunta-r-c', 'Clásico del valle'), // lmneuquen n511493
    c('Patagonia', 'Trelew', 'trelew-r-c', 'patoruzu-r-c', 'Clásico trelewense'), // diariojornada 413254
    c('Patagonia', 'Comodoro Rivadavia', 'comodoro-r-c', 'chenque-r-c', 'Clásico comodorense'), // diariojornada 426585
];
