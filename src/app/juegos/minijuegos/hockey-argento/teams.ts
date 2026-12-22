/*
 * Clubes, ligas y selecciones de Hockey Argento.
 *
 * Los clubes, en qué liga juega cada uno y el orden de fuerza salen de los torneos 2026 cargados en
 * G22 (Metropolitano, Córdoba, Litoral, Tucumán, Mar del Plata y Patagonia): dentro de cada liga van
 * del que más puntos hizo al que menos. Se congela a propósito: el juego no consulta la base en vivo.
 *
 * Las camisetas están en colores.ts. Los nombres de jugadoras y jugadores son inventados.
 */
import { femLook, randomLook, type Kit, type Look, type Pattern } from '../rugby-seven/sprites.ts';
import { clamp, hash, seeded } from './random.ts';
import { poolOf } from './nombres.ts';
import { LOCAL, type Zone } from './ligas.ts';
import { kitOfClub } from './colores.ts';

export type Gender = 'damas' | 'caballeros';

/** Skills de 1 a 10. En el arco, `tkl` son los reflejos. */
export interface Skills {
    spd: number;
    drb: number;
    sht: number;
    tkl: number;
}

export interface Team {
    id: string;
    name: string;
    short: string;
    kit: Kit;
    rating: number; // 40-95
    gender: Gender;
    flag?: string;
    /** Los siete: 0 arco, 1-2 defensa, 3-4 volantes, 5-6 delantera. */
    looks: Look[];
    names: string[];
    skills: Skills[];
    /** Mi Club: cada jugadora con lo suyo, en lugar de lo que sale del nivel del equipo. */
    own?: Skills[];
}

export interface League {
    id: string;
    name: string;
    region: string;
    /** Zona del país; la pirámide de Mi Club no tiene. */
    zone?: Zone;
    gender: Gender;
    level: number; // 1 = la más alta de su región
    up: string | null;
    down: string | null;
    clubs: string[]; // del más fuerte al más flojo
}

export const POSITIONS = ['Arco', 'Defensa', 'Defensa', 'Volante', 'Volante', 'Delantera', 'Delantera'] as const;

const oneOf = (list: string[], r: () => number) => list[Math.floor(r() * list.length)];

/** Una persona inventada, con nombre y apellido comunes de su país. */
export function inventName(gender: Gender, r: () => number, flag?: string) {
    const pool = poolOf(flag);
    return `${oneOf(pool[gender], r)} ${oneOf(pool.last, r)}`;
}
export function inventLook(gender: Gender, r: () => number): Look {
    const l = randomLook(r);
    return gender === 'damas' ? femLook(l) : l;
}

export function makeTeam(id: string, name: string, short: string, kit: Kit, rating: number, gender: Gender, flag?: string): Team {
    const r = seeded(hash(id));
    const looks: Look[] = [];
    const names: string[] = [];
    const pool = poolOf(flag);
    const used = new Set<string>();
    for (let i = 0; i < 7; i++) {
        const l = randomLook(r);
        looks.push(gender === 'damas' ? femLook(l) : l);
        let last = oneOf(pool.last, r);
        while (used.has(last)) last = oneOf(pool.last, r);
        used.add(last);
        names.push(`${oneOf(pool[gender], r)} ${last}`);
    }
    return { id, name, short, kit, rating, gender, flag, looks, names, skills: skillsFor(id, rating) };
}

/** Lo que se entrena entre fechas. Cada faceta empuja una skill de todo el equipo. */
export type Facet = 'fisico' | 'tecnica' | 'definicion' | 'marca';
export const FACETS: Facet[] = ['fisico', 'tecnica', 'definicion', 'marca'];
export type Training = Record<Facet, number>;
/** Lo que suma cada punto de entrenamiento a la skill de su faceta. */
export const TRAIN_STEP = 0.2;

/**
 * El equipo como sale hoy a la cancha. El entrenamiento viaja en el id ("club~fis.tec.def.mar"), que es lo
 * único que el motor le pasa a skillsFor: así el partido y la temporada leen lo mismo.
 */
export const trainedTeam = (team: Team, t: Training): Team => (FACETS.some((f) => t[f]) ? { ...team, id: `${team.id}~${FACETS.map((f) => t[f]).join('.')}` } : team);

/** Qué línea es cada puesto, hacia dónde tira (velocidad, bocha, remate, marca) y qué pesa en su valoración. */
const LINE = [0, 1, 1, 2, 2, 3, 3];
const BIAS: [number, number, number, number][] = [[-1, -1.5, -2, 0.5], [-0.2, -0.6, -0.8, 1], [0.2, 0.4, 0, 0], [0.6, 0.6, 1, -1.2]];
const WEIGHT = [[0.15, 0.1, 0.05, 0.7], [0.25, 0.2, 0.05, 0.5], [0.25, 0.35, 0.15, 0.25], [0.2, 0.3, 0.45, 0.05]];
const baseOf = (rating: number) => 2.2 + ((rating - 40) / 55) * 6.6;

/** Skills de los siete según el nivel del equipo: cada puesto tira para lo suyo. */
export function skillsFor(id: string, rating: number): Skills[] {
    const [club, trained = ''] = id.split('~');
    const plus = FACETS.map((_, i) => (Number(trained.split('.')[i]) || 0) * TRAIN_STEP);
    const r = seeded(hash(club) ^ 0x5bd1e995);
    const base = baseOf(clamp(rating, 40, 95));
    const v = (bias: number, facet: number) => Math.round(clamp(base + bias + plus[facet] + (r() - 0.5) * 2, 1, 10) * 10) / 10;
    const row = (spd: number, drb: number, sht: number, tkl: number): Skills => ({ spd: v(spd, 0), drb: v(drb, 1), sht: v(sht, 2), tkl: v(tkl, 3) });
    return POSITIONS.map((_, i) => row(...BIAS[LINE[i]]));
}

/** Valoración de una jugadora en un puesto (0 a 6), en la misma escala que el nivel de los equipos. */
export function ovrOf(sk: Skills, slot: number): number {
    const bias = BIAS[LINE[slot]];
    const v = [sk.spd, sk.drb, sk.sht, sk.tkl].reduce((sum, x, k) => sum + (x - bias[k]) * WEIGHT[LINE[slot]][k], 0);
    return Math.round(clamp(40 + ((v - 2.2) / 6.6) * 55, 30, 99));
}
/** La cuenta al revés: skills al azar para alguien de ese puesto y esa valoración. */
export function skillsAt(slot: number, ovr: number, r: () => number): Skills {
    const [spd, drb, sht, tkl] = BIAS[LINE[slot]].map((b) => Math.round(clamp(baseOf(ovr) + b + (r() - 0.5) * 1.6, 1, 10) * 100) / 100);
    return { spd, drb, sht, tkl };
}
/** Las valoraciones de las siete, con el nivel de hoy del equipo. */
export const ratingsOf = (team: Team, rating = team.rating) => (team.own ?? skillsFor(team.id, rating)).map(ovrOf);

const W = '#f4f4f4';
const K = '#1c1c20';
const kitOf = (shirt: string, shirt2: string, shorts: string, pattern: Pattern = 'liso'): Kit => ({ shirt, shirt2, shorts, socks: shirt, pattern });

interface LeagueDef {
    id: string;
    name: string;
    region: string;
    gender: Gender;
    level: number;
    up?: string;
    down?: string;
    top: number;
    low: number;
    /** Un club por renglón: nombre | corto */
    rows: string[];
}

const DEFS: LeagueDef[] = [
    {
        id: 'met-d', name: 'Metropolitano', region: 'Buenos Aires', gender: 'damas', level: 1, down: 'met-b-d', top: 86, low: 70,
        rows: [
            'Santa Bárbara|SBA', 'Lomas Athletic|LOM', 'GEBA|GEB',
            'Club Italiano|ITA', 'San Fernando|SFE', 'Belgrano Athletic|BAC',
            'Ciudad de Buenos Aires|CBA', 'Banco Nación|BNA', 'River Plate|RIV',
            'Banco Provincia|BPR', 'Saint Catherine’s|STC', 'Arquitectura|ARQ',
            'Olivos|OLI', 'San Lorenzo|SLO',
        ],
    },
    {
        id: 'cba-d', name: 'Damas A', region: 'Córdoba', gender: 'damas', level: 1, down: 'cba-b-d', top: 78, low: 52,
        rows: [
            'Córdoba Athletic|ATH', 'Universitario de Córdoba|UNC', 'Jockey Club Córdoba|JCC',
            'La Salle|LSA', 'Tala|TAL', 'Urú Curé|URU',
            'Barrio Parque|BPA', 'La Tablada|LTA', 'Universidad de Río Cuarto|URC',
            'Palermo Bajo|PAL', 'Jockey Club Córdoba B|JCB', 'Universitario Rojo|UNR',
        ],
    },
    {
        id: 'lit-a-d', name: 'Litoral A', region: 'Litoral', gender: 'damas', level: 1, down: 'lit-b-d', top: 79, low: 60,
        rows: [
            'Duendes|DUE', 'GER|GER', 'Universitario de Rosario|UNI', 'Jockey Club de Rosario|JRO',
            'Regatas|REG', 'Fisherton|FIS', 'Atlético del Rosario|PLA', 'Old Resian|OLD',
            'Provincial|PRO', 'Atlético del Rosario B|PLB', 'Somisa|SOM', 'Jockey de Rosario B|JRB',
        ],
    },
    {
        id: 'lit-b-d', name: 'Litoral B', region: 'Litoral', gender: 'damas', level: 2, up: 'lit-a-d', down: 'lit-c-d', top: 62, low: 50,
        rows: [
            'Newell’s|NOB', 'Logaritmo|LOG', 'Jockey de Rosario C|JRC', 'Universitario B|UNB',
            'Provincial B|PRB', 'Municipal|MUN', 'Duendes B|DUB', 'Sportivo|SPO',
            'Bancario|BAN', 'Los Caranchos|CAR', 'Rowing|ROW', 'GER B|GEB',
        ],
    },
    {
        id: 'lit-c-d', name: 'Litoral C', region: 'Litoral', gender: 'damas', level: 3, up: 'lit-b-d', down: 'lit-d-d', top: 53, low: 42,
        rows: [
            'Unión Casildense|CAS', 'Atlético del Rosario C|PLC', 'Susanense|SUS', 'Fisherton B|FIB',
            'Old Resian B|ORB', 'Jockey de Rosario D|JRD', 'Duendes C|DUC', 'Regatas B|REB',
            'Carcarañá|CRC', 'Central|CEN', 'Universitario C|UNX', 'ADEO|ADE',
        ],
    },
    {
        id: 'tuc-a-d', name: 'Damas A', region: 'Tucumán', gender: 'damas', level: 1, down: 'tuc-b-d', top: 77, low: 56,
        rows: [
            'Huirapuca|HUI', 'Tarcos|TAR', 'Tucumán Rugby|TRC', 'Jockey de Tucumán|JOC', 'Natación y Gimnasia|NAT',
            'San Martín Rojo|SMR', 'Lawn Tennis|LTE', 'Atlético Tucumán|ATU', 'Universitario Azul|UAZ', 'Tucumán Rugby B|TRB',
        ],
    },
    {
        id: 'tuc-b-d', name: 'Damas B', region: 'Tucumán', gender: 'damas', level: 2, up: 'tuc-a-d', down: 'tuc-c-d', top: 60, low: 48,
        rows: [
            'Cardenales|CRD', 'Tucumán Rugby D|TRD', 'Tarcos Blanco|TBL', 'Villa Mitre|VMI', 'Jockey Blanco|JOB',
            'La Querencia|LQU', 'Atlético Tucumán B|ATB', 'Aguará Guazú|AGU', 'Monteros Blanco|MOB', 'Lince|LIN',
        ],
    },
    {
        id: 'tuc-c-d', name: 'Damas C', region: 'Tucumán', gender: 'damas', level: 3, up: 'tuc-b-d', top: 51, low: 41,
        rows: [
            'San Martín Blanco|SMB', 'Universitario Gris|UGR', 'Natación Azul|NAZ', 'Monteros Negro|MON', 'Jockey Celeste|JOL',
            'Coipú|COI', 'Tucumán Rugby C|TCC', 'Tarcos C|TAC', 'San Martín Negro|SMN', 'Lawn Tennis Blanco|LTB',
        ],
    },
    {
        id: 'mdp-a-d', name: 'Top Nivel 1', region: 'Mar del Plata', gender: 'damas', level: 1, down: 'mdp-b-d', top: 75, low: 60,
        rows: [
            'Trinity|TRI', 'Mar del Plata Club|MDP', 'Banco Provincia MdP|BPM', 'Universitario MdP|UMP',
            'IDRA|IDR', 'Albert Einstein|AEI', 'Once Unidos|ONC', 'Sporting|SPT',
        ],
    },
    {
        id: 'mdp-b-d', name: 'Top Nivel 2', region: 'Mar del Plata', gender: 'damas', level: 2, up: 'mdp-a-d', down: 'mdp-3-d', top: 61, low: 48,
        rows: [
            'Villa Gesell|VGE', 'Unión del Sur|UDS', 'Biguá|BIG', 'Del Valle Necochea|NEC',
            'Mar del Plata Club B|MDB', 'Náutico MdP|NMP', 'Pato Balcarce|BAL', 'Talleres MdP|TMP',
        ],
    },
    {
        id: 'pat-d', name: 'Patagónico', region: 'Patagonia', gender: 'damas', level: 1, down: 'pat-b-d', top: 71, low: 54,
        rows: [
            'Ushuaia Rugby|USH', 'Hispano Americano|HIS', 'Los Pehuenes|PEH', 'Boxing Club|BOX',
            'San Esteban|SES', 'Hualas Patagónico|HUA', 'Lagartos|LAG', 'Deportivo Chaltén|CHA',
        ],
    },
    {
        id: 'met-c', name: 'Metropolitano', region: 'Buenos Aires', gender: 'caballeros', level: 1, down: 'met-b-c', top: 86, low: 62,
        rows: [
            'San Fernando|SFE', 'Banco Provincia|BPR', 'Mitre|MIT', 'Ciudad|CIU', 'GEBA|GEB',
            'Ducilo|DUC', 'Universitario de La Plata|ULP', 'Hurling|HUR', 'Santa Bárbara|SBA', 'Quilmes|QUI',
            'San Martín|SMA', 'Lomas|LOM', 'SAG|SAG', 'Ciudad B|CIB',
        ],
    },
    {
        id: 'ctr-c', name: 'Interprovincial', region: 'Córdoba y Rosario', gender: 'caballeros', level: 1, top: 78, low: 58,
        rows: [
            'Jockey Club Rosario|JRO', 'Universitario Rosario|UNI', 'Córdoba Athletic|ATH', 'Jockey Club Córdoba|JCC',
            'La Salle|LSA', 'GER|GER', 'Universitario de Córdoba|UNC', 'Palermo Bajo|PAL',
        ],
    },
    {
        id: 'tuc-c', name: 'Primera Caballeros', region: 'Tucumán', gender: 'caballeros', level: 1, top: 75, low: 52,
        rows: [
            'Huirapuca|HUI', 'San Martín|SMT', 'Tarcos|TAR', 'Natación y Gimnasia|NAT',
            'Cardenales|CRD', 'Atlético Tucumán|ATU', 'Monteros|MOT', 'La Querencia|LQU',
        ],
    },
    {
        id: 'mdp-c', name: 'Oficial Caballeros', region: 'Mar del Plata', gender: 'caballeros', level: 1, top: 74, low: 48,
        rows: [
            'MDQ 06|MDQ', 'Náutico MdP|NMP', 'Villa Gesell|VGE', 'MDQ 06 B|MDB',
            'Libertad|LIB', 'Pato Balcarce|BAL', 'Biguá|BIG', 'CET Pinamar|PIN',
        ],
    },
    {
        id: 'pat-c', name: 'Patagónico', region: 'Patagonia', gender: 'caballeros', level: 1, top: 73, low: 46,
        rows: [
            'Deportivo Chaltén|CHA', 'Andino|AND', 'Ushuaia Rugby|USH', 'Calafate|CAL', 'Hualas Patagónico|HUA', 'Cauquén|CAU',
            'Los Ñires|NIR', 'San Esteban|SES', 'Municipal Bariloche|BRC', 'Boxing Club|BOX', 'Lagartos|LAG', 'Barrio Sur|BSU',
        ],
    },
];

/** La zona del país de cada una de las ligas de arriba. */
const ZONE_OF: Record<string, Zone> = { 'Buenos Aires': 'Buenos Aires', 'Mar del Plata': 'Buenos Aires', Córdoba: 'Centro', 'Córdoba y Rosario': 'Centro', Litoral: 'Litoral', Tucumán: 'NOA', Patagonia: 'Patagonia' };

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CLUBS: Team[] = [];
/** Tres letras: las iniciales si alcanzan, o el arranque de la palabra que distingue al club. */
function autoShort(name: string, used: Set<string>) {
    const words = name.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter((w) => !/^(de|del|la|las|los|el|y|club|rugby|hockey)$/i.test(w));
    const first = words[0] ?? name;
    const last = words[words.length - 1] ?? name;
    const tries = [words.length > 2 ? words.map((w) => w[0]).join('') : first, first.slice(0, 2) + last[0], first[0] + last.slice(0, 2), ...[...first.slice(2)].map((c) => first.slice(0, 2) + c), ...'123456789'.split('').map((n) => first.slice(0, 2) + n)]
        .map((x) => x.slice(0, 3).toUpperCase().padEnd(3, 'X'));
    const short = tries.find((x) => !used.has(x)) ?? tries[0];
    used.add(short);
    return short;
}

const MAIN_LEAGUES: League[] = DEFS.map((d) => ({
    zone: ZONE_OF[d.region], id: d.id, name: d.name, region: d.region, gender: d.gender, level: d.level, up: d.up ?? null, down: d.down ?? null,
    clubs: d.rows.map((row, i) => {
        const [name, short] = row.split('|');
        const id = `${d.gender === 'damas' ? 'd' : 'c'}-${d.id.split('-')[0]}-${slug(name)}`;
        const rating = Math.round(d.top - ((d.top - d.low) * i) / (d.rows.length - 1));
        CLUBS.push(makeTeam(id, name, short, kitOfClub(name, d.region), rating, d.gender));
        return id;
    }),
}));
const shorts = new Map(LOCAL.map((d) => [d.id, new Set<string>()]));
const LOCAL_LEAGUES: League[] = LOCAL.map((d) => ({
    id: d.id, name: d.name, region: d.region, zone: d.zone, gender: d.gender, level: d.level, up: d.up ?? null, down: d.down ?? null,
    clubs: d.clubs.split('|').map((name, i, all) => {
        const id = `${d.gender[0]}-${d.id}-${slug(name)}`;
        CLUBS.push(makeTeam(id, name, autoShort(name, shorts.get(d.id) as Set<string>), kitOfClub(name, d.region), Math.round(d.top - ((d.top - d.low) * i) / (all.length - 1)), d.gender));
        return id;
    }),
}));
export const LEAGUES: League[] = [...MAIN_LEAGUES, ...LOCAL_LEAGUES];

/* Selecciones: fuerza aproximada nuestra, según el nivel de los últimos años. */
type NationRow = [name: string, short: string, flag: string, damas: number, caballeros: number, kit: Kit];
const NATION_ROWS: NationRow[] = [
    ['Argentina', 'ARG', 'ar', 92, 86, kitOf('#7cc6ec', W, '#1b2848', 'aros')],
    ['Países Bajos', 'NED', 'nl', 95, 93, kitOf('#ef7d1a', W, W)],
    ['Bélgica', 'BEL', 'be', 89, 91, kitOf('#c8102e', '#f0c419', K)],
    ['Alemania', 'GER', 'de', 87, 91, kitOf(K, '#c8102e', K)],
    ['Australia', 'AUS', 'au', 87, 89, kitOf('#f6b51e', '#0f5a36', '#0f5a36')],
    ['Inglaterra', 'ENG', 'gb-eng', 84, 88, kitOf(W, '#c8102e', '#c8102e')],
    ['España', 'ESP', 'es', 83, 86, kitOf('#c8102e', '#f0c419', '#1b2848')],
    ['India', 'IND', 'in', 79, 88, kitOf('#4aa3e8', '#ef7d1a', '#4aa3e8')],
    ['China', 'CHN', 'cn', 86, 72, kitOf('#d8202a', '#f0c419', '#d8202a')],
    ['Nueva Zelanda', 'NZL', 'nz', 79, 79, kitOf('#26262b', W, '#26262b')],
    ['Estados Unidos', 'USA', 'us', 77, 68, kitOf('#1b2848', '#c8102e', '#1b2848')],
    ['Japón', 'JPN', 'jp', 78, 74, kitOf('#c8102e', W, W)],
    ['Irlanda', 'IRL', 'ie', 76, 78, kitOf('#0e7a46', W, W)],
    ['Francia', 'FRA', 'fr', 70, 83, kitOf('#1c2f6b', '#c8102e', W)],
    ['Chile', 'CHI', 'cl', 74, 69, kitOf('#c8102e', '#1b2848', '#1b2848')],
    ['Uruguay', 'URU', 'uy', 71, 58, kitOf('#7cc4ef', K, K)],
];
export const NATIONS: Team[] = (['damas', 'caballeros'] as Gender[]).flatMap((g) =>
    NATION_ROWS.map(([name, short, flag, d, c, kit]) => makeTeam(`${g === 'damas' ? 'nd' : 'nc'}-${short.toLowerCase()}`, name, short, kit, g === 'damas' ? d : c, g, flag)),
);

const BY_ID = new Map([...CLUBS, ...NATIONS].map((t) => [t.id, t]));
export const teamOf = (id: string): Team => {
    const t = BY_ID.get(id);
    if (!t) throw new Error(`Equipo desconocido: ${id}`);
    return t;
};
/** Mi Club no está en el catálogo: se anota al fundarlo o al abrir la partida. */
export const register = (t: Team) => void BY_ID.set(t.id, t);
export const hasTeam = (id: string) => BY_ID.has(id);

/**
 * La pirámide de Mi Club: clubes de todo el país, repartidos por nivel en categorías de diez. Sin segundos equipos.
 * No existe en la realidad: la arma el juego para que haya de dónde subir.
 */
export const DIVISIONS = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta'];
const DIV_COUNT: Record<Gender, number> = { damas: 5, caballeros: 4 };
export const PYRAMID: League[] = (['damas', 'caballeros'] as Gender[]).flatMap((g) => {
    const n = DIV_COUNT[g];
    const seen = new Set<string>();
    const pool = CLUBS.filter((t) => t.gender === g && !/ (B|C|D|E|Rojo|Azul|Azulgrana|Gris|Verde|Blanco|Negro|Celeste|Amarillo)$/.test(t.name)).sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id))
        .filter((t) => !seen.has(t.name) && !!seen.add(t.name));
    const ids = Array.from({ length: n * 10 }, (_, i) => pool[Math.floor((i * pool.length) / (n * 10))].id);
    return Array.from({ length: n }, (_, i) => ({
        id: `mc-${g[0]}-${i + 1}`, name: DIVISIONS[i], region: 'Argentina', gender: g, level: i + 1,
        up: i ? `mc-${g[0]}-${i}` : null, down: i < n - 1 ? `mc-${g[0]}-${i + 2}` : null, clubs: ids.slice(i * 10, i * 10 + 10),
    }));
});
export const leagueById = (id: string) => LEAGUES.find((l) => l.id === id) ?? PYRAMID.find((l) => l.id === id) ?? null;

export type Difficulty = 'facil' | 'normal' | 'dificil' | 'leyenda';
export const DIFFICULTIES: { id: Difficulty; label: string; hint: string }[] = [
    { id: 'facil', label: 'Fácil', hint: 'Para agarrarle la mano al palo.' },
    { id: 'normal', label: 'Normal', hint: 'Marcan, quitan y leen el pase. Si recién arrancás, cuesta.' },
    { id: 'dificil', label: 'Difícil', hint: 'Cada córner corto vale oro.' },
    { id: 'leyenda', label: 'Leyenda', hint: 'No perdonan un error.' },
];
export const MINUTES = [2, 4, 6] as const;
