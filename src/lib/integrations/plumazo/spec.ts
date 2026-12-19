/**
 * Seven del Plumazo 2026 (Paraná, 19/12/2026): rugby, rugby XXL y hockey.
 *
 * Fuente: el "puente" del sitio oficial (sevendelplumazo.ar/fixture), que lee una planilla de
 * Google Sheets por gviz. Cada sección (partidos, zonas, cruces…) viaja como JSON partido en
 * celdas `clave.N`. Este archivo es DATOS PUROS: sin red ni base.
 *
 * Tres torneos, cada uno con su fase de zonas y sus copas:
 *   Rugby (Tradicional): 8 zonas de 3 → cuartos / semis / final de Copa de Oro, Plata y Bronce.
 *   Rugby XXL:           4 zonas de 3 → semis / final de Copa de Oro, Plata y Bronce.
 *   Hockey:              4 zonas de 5 → semis / final de Copa Oro y Copa Plata.
 *
 * Puntos de zona 3/1/0 (lo confirma la tabla del propio feed: 1 G + 1 E = 4).
 */

export type Rama = 'rugby' | 'xxl' | 'hockey';

export const SHEET_ID = '1kHQPrmrj_oN1ggpP_HFzPhI_t8k-BWSyxTwnTlGWGYI';
export const SHEET_GID = '20261220';
export const FEED_URL =
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?` +
    new URLSearchParams({ gid: SHEET_GID, range: 'A2:B31', headers: '0', tq: 'select A, B where A is not null', tqx: 'out:json' }).toString();
export const HOME_URL = 'https://www.sevendelplumazo.ar/';
export const ENTORNO = 'PLUMAZO_CAE_2026';
export const UNION_ER = 'union-entrerriana-de-rugby';
export const ORIGEN = 'seven-del-plumazo-2026';
export const SEDE = 'Paraná';
export const DIA = '2026-12-19';

export const PUNTOS = { win: 3, draw: 1, loss: 0, allowBonusPoints: false };
export const puntosDe = (a: number, b: number): [number, number] =>
    a > b ? [PUNTOS.win, PUNTOS.loss] : a < b ? [PUNTOS.loss, PUNTOS.win] : [PUNTOS.draw, PUNTOS.draw];

/** "Taragüy" → "TARAGUY" (mayúsculas, sin tildes ni comillas, espacios simples). */
export const norm = (s: string | null | undefined) =>
    (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/"/g, '').replace(/\s+/g, ' ').trim().toUpperCase();

/* ── Torneos ──────────────────────────────────────────────────────────────── */

export interface TorneoDef {
    rama: Rama;
    slug: string;
    nombre: string;
    sport: 'rugby' | 'field-hockey';
    ageGrade: string;
    category: string | null;
    /** cómo se llama la rama / competencia en el feed */
    feedRama: 'Rugby' | 'Hockey';
    feedCompetencia: 'Tradicional' | 'XXL' | 'Hockey';
    /** prefijo del código de partido: P25 / H41 (es el que usa el propio feed en "Ganador P 29") */
    prefijo: 'P' | 'H';
    zonaNombre: (z: string) => string;
}

export const TORNEOS: TorneoDef[] = [
    { rama: 'rugby', slug: 'seven-del-plumazo-2026', nombre: 'Seven del Plumazo', sport: 'rugby', ageGrade: 'Mayores', category: null,
      feedRama: 'Rugby', feedCompetencia: 'Tradicional', prefijo: 'P', zonaNombre: (z) => `Zona ${z}` },
    { rama: 'xxl', slug: 'seven-del-plumazo-2026-xxl', nombre: 'Seven del Plumazo XXL', sport: 'rugby', ageGrade: 'Mayores', category: 'XXL',
      feedRama: 'Rugby', feedCompetencia: 'XXL', prefijo: 'P', zonaNombre: (z) => `Zona ${z}` },
    { rama: 'hockey', slug: 'seven-del-plumazo-2026-hockey', nombre: 'Seven del Plumazo Hockey', sport: 'field-hockey', ageGrade: 'Mayores', category: null,
      feedRama: 'Hockey', feedCompetencia: 'Hockey', prefijo: 'H', zonaNombre: (z) => `Zona ${z}` },
];

/* ── Equipos ──────────────────────────────────────────────────────────────── */

export interface Equipo {
    rama: Rama;
    /** nombre del feed, normalizado */
    sheet: string;
    /** nombre para mostrar en el torneo */
    nombre: string;
    /** id del club que juega (existente en rugby/XXL; nuevo en hockey y en los equipos sin ficha) */
    club: string;
    /** true = hay que crearlo */
    crear: boolean;
    /** club del que sale el escudo y el vínculo `family` (si lo hay) */
    base?: string;
    /** equipo sin escudo propio: iniciales + dos colores */
    iniciales?: string;
    colores?: [string, string];
    /** nombre del club al crearlo */
    nombreClub?: string;
    /** formato del derivado ("7s" / "7s XXL"): el club se llama `<base> <sufijo>` */
    sufijo?: '7s' | '7s XXL';
}

/** Equipo de rugby/XXL: `base` es el club madre; juega el derivado de su formato (7s o 7s XXL). */
const existente = (rama: Rama, sheet: string, nombre: string, base: string): Equipo =>
    derivado(rama, sheet, nombre, base, rama === 'xxl' ? '7s XXL' : '7s');
/** Rugby y XXL juegan con el club derivado del formato: `<base>-7s` y `<base>-7s-xxl` (escudo y ficha del club base). */
const derivado = (rama: Rama, sheet: string, nombre: string, base: string, sufijo: '7s' | '7s XXL'): Equipo =>
    ({ rama, sheet: norm(sheet), nombre, club: `${base}-${sufijo === '7s' ? '7s' : '7s-xxl'}`, crear: true, base, sufijo });
/** Hockey: club propio del torneo (deporte field-hockey) que hereda el escudo del club base. */
const hk = (sheet: string, nombre: string, base: string | null, iniciales?: string, colores?: [string, string]): Equipo => {
    const slug = norm(nombre).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return { rama: 'hockey', sheet: norm(sheet), nombre, club: `${slug}-hockey-plumazo`, crear: true, nombreClub: `${nombre} (Hockey)`, ...(base ? { base } : { iniciales, colores }) };
};

export const EQUIPOS: Equipo[] = [
    // Rugby (Tradicional)
    existente('rugby', 'Alumni', 'Alumni', 'asoc-alumni'),
    existente('rugby', 'Aranduroga', 'Aranduroga', 'aranduroga-r-c'),
    existente('rugby', 'CAE', 'CAE', 'estudiantes-de-parana'),
    existente('rugby', 'CRAI', 'CRAI', 'crai'),
    existente('rugby', 'CRAR', 'CRAR', 'crar'),
    existente('rugby', 'CUBA', 'CUBA', 'cuba'),
    existente('rugby', 'CURDA', 'CURDA', 'curda'),
    existente('rugby', 'Hindú', 'Hindú', 'hindu-club'),
    existente('rugby', 'Jockey Córdoba', 'Jockey Córdoba', 'jockey-club-cordoba'),
    existente('rugby', 'La Tablada', 'La Tablada', 'club-la-tablada'),
    existente('rugby', 'Newman', 'Newman', 'club-newman'),
    existente('rugby', 'Old Boys', 'Old Boys', 'old-boys-girls-club'), // Montevideo (el chileno juega el Top 10 de ARUSA)
    existente('rugby', 'Old Resian', 'Old Resian', 'old-resian-club'),
    existente('rugby', 'PRC', 'PRC', 'parana-rowing'),
    existente('rugby', 'SFRC', 'SFRC', 'santa-fe-r-c'),
    existente('rugby', 'San Andrés', 'San Andrés', 'san-andres'),
    existente('rugby', 'Santiago LT', 'Santiago LT', 'santiago-lawn-tennis-club'),
    existente('rugby', 'Sixty', 'Sixty', 'sixty-r-c'),
    existente('rugby', 'Tala', 'Tala', 'tala-rugby-club'),
    existente('rugby', 'Taragüy', 'Taragüy', 'taraguy-r-c'),
    existente('rugby', 'Tilcara', 'Tilcara', 'club-tilcara'),
    existente('rugby', 'Trébol', 'Trébol', 'trebol-de-paysandu'),
    existente('rugby', 'UNI MDP', 'UNI MDP', 'universitario-de-mar-del-plata'),
    existente('rugby', 'Universidad SJ', 'Universidad SJ', 'universitario-de-san-juan'),
    // Rugby XXL
    existente('xxl', 'CAE XXL', 'CAE XXL', 'estudiantes-de-parana'),
    existente('xxl', 'CURDA', 'CURDA', 'curda'),
    existente('xxl', 'CRAR', 'CRAR', 'crar'),
    existente('xxl', 'La Tablada', 'La Tablada', 'club-la-tablada'),
    existente('xxl', 'Aranduroga', 'Aranduroga', 'aranduroga-r-c'),
    existente('xxl', 'Rowing', 'Rowing', 'parana-rowing'),
    existente('xxl', 'Tucumán Rugby', 'Tucumán Rugby', 'tucuman-rugby-club'),
    existente('xxl', 'Colón RC', 'Colón RC', 'colon-r-c'),
    existente('xxl', 'Universidad SJ', 'Universidad SJ', 'universitario-de-san-juan'),
    existente('xxl', 'Jockey Rosario', 'Jockey Rosario', 'jockey-club-rosario'),
    existente('xxl', 'Alumni', 'Alumni', 'asoc-alumni'),
    existente('xxl', 'San Juan RC', 'San Juan RC', 'san-juan-rugby-club'),
    // Hockey (clubes propios del torneo, escudo del club base cuando lo hay)
    hk('TALA RC', 'Tala RC', 'tala-rugby-club'),
    hk('CRAR A', 'CRAR A', 'crar'),
    hk('CRAR B', 'CRAR B', 'crar'),
    hk('BOCA UNIDOS', 'Boca Unidos', null, 'BU', ['#1d4ed8', '#fde047']),
    hk('LA SALLE', 'La Salle', null, 'LS', ['#0f766e', '#fef3c7']),
    hk('UNI SJ', 'Uni SJ', 'universitario-de-san-juan'),
    hk('CAE A', 'CAE A', 'estudiantes-de-parana'),
    hk('SANTIAGO LAWN TENNIS', 'Santiago Lawn Tennis', 'santiago-lawn-tennis-club'),
    hk('SANTA FE RC', 'Santa Fe RC', 'santa-fe-r-c'),
    hk('SAN ISIDRO CLUB', 'San Isidro Club', 'san-isidro-club'),
    hk('HINDÚ', 'Hindú', 'hindu-club'),
    hk('TILCARA', 'Tilcara', 'club-tilcara'),
    hk('LA TABLADA', 'La Tablada', 'club-la-tablada'),
    hk('BANCO PROVINCIAL', 'Banco Provincial', null, 'BP', ['#047857', '#ecfdf5']),
    hk('TARAGUY', 'Taraguy', 'taraguy-r-c'),
    hk('JOCKEY', 'Jockey', null, 'JC', ['#7f1d1d', '#fde68a']),
    hk('CRAI', 'CRAI', 'crai'),
    hk('ARANDUROGA', 'Aranduroga', 'aranduroga-r-c'),
    hk('CLUB PUEYRREDÓN', 'Club Pueyrredón', 'pueyrredon'),
    hk('CURNE', 'CURNE', 'curne'),
];

export const equipoDe = (rama: Rama, nombreFeed: string | null | undefined): Equipo | null => {
    const n = norm(nombreFeed);
    return EQUIPOS.find((e) => e.rama === rama && e.sheet === n) ?? null;
};

/* ── Feed ─────────────────────────────────────────────────────────────────── */

export interface PartidoFeed {
    id: string; numero: string; equipo1: string; equipo2: string; rama: 'Rugby' | 'Hockey'; competencia: 'Tradicional' | 'XXL' | 'Hockey';
    instancia: string; cancha: number | string; fecha: string; hora: string; reprogramado: boolean;
    estadoProgramacion: string; motivoPublico: string; publicado: boolean; walkover: boolean;
    resultado1: number | null; resultado2: number | null; ganadorWalkover?: string; ganador?: string;
}
export interface CruceFeed {
    id: string; numero: string; puesto1: string; puesto2: string; rama: string; competencia: string; instancia: string;
    equipo1: string; equipo2: string; ganador: string; perdedor: string; resultado1: number | null; resultado2: number | null;
    estadoProgramacion: string; strokes: { serie?: unknown[] } | null;
}
export interface ZonaFeed {
    rama: string; competencia: string; zona: string; estado: string;
    puestos: Array<{ equipo: string; pj: number; pg: number; pe: number; pp: number; puntos: number; dif: number }>;
}
export interface Feed {
    entorno: string; modo?: string; actualizado?: string;
    partidos: PartidoFeed[]; zonas: ZonaFeed[]; cruces: CruceFeed[];
}

/** Arma el feed desde la respuesta gviz (JSON partido en celdas `clave.N`). Tira si no es el esperado. */
export function reconstruir(r: any): Feed {
    if (!r || !['ok', 'warning'].includes(r.status) || !Array.isArray(r.table?.rows)) throw new Error('El feed del Plumazo no trae filas');
    const piezas: Record<string, string[]> = {};
    for (const { c } of r.table.rows) {
        const clave = c?.[0]?.v, valor = c?.[1]?.v;
        const m = typeof clave === 'string' ? /^([A-Za-z]+)\.(\d+)$/.exec(clave) : null;
        if (!m || typeof valor !== 'string') continue;
        (piezas[m[1]] ??= [])[+m[2]] = valor;
    }
    const out: Record<string, any> = {};
    for (const k of ['entorno', 'modo', 'partidos', 'zonas', 'cruces', 'actualizado']) {
        if (!piezas[k] || piezas[k].includes(undefined as never)) throw new Error(`Al feed le falta la sección "${k}"`);
        out[k] = JSON.parse(piezas[k].join(''));
    }
    if (out.entorno !== ENTORNO || !Array.isArray(out.partidos) || !Array.isArray(out.zonas) || !Array.isArray(out.cruces)) throw new Error('El feed no es el del Plumazo');
    return out as Feed;
}

export async function bajarFeed(): Promise<Feed> {
    const res = await fetch(FEED_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`El feed del Plumazo contestó ${res.status}`);
    const t = await res.text();
    const json = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    return reconstruir(json);
}

/* ── Instancias ───────────────────────────────────────────────────────────── */

export type Copa = 'Oro' | 'Plata' | 'Bronce';
export interface InstanciaZona { tipo: 'zona'; zona: string }
export interface InstanciaCopa { tipo: 'copa'; copa: Copa; etapa: 'Cuartos de final' | 'Semifinal' | 'Final' }

/** "Zona 3" / "Zona D" → zona; "Cuartos de Copa de Oro" / "Final · Copa Plata" → copa y etapa. */
export function leerInstancia(instancia: string): InstanciaZona | InstanciaCopa | null {
    const z = /^Zona\s+(\w+)$/i.exec(instancia.trim());
    if (z) return { tipo: 'zona', zona: z[1].toUpperCase() };
    const copa = /(Oro|Plata|Bronce)/i.exec(instancia)?.[1];
    if (!copa) return null;
    const etapa = /^cuartos/i.test(instancia) ? 'Cuartos de final' : /^semi/i.test(instancia) ? 'Semifinal' : /^final/i.test(instancia) ? 'Final' : null;
    if (!etapa) return null;
    return { tipo: 'copa', copa: (copa[0].toUpperCase() + copa.slice(1).toLowerCase()) as Copa, etapa };
}

const COPAS: Copa[] = ['Oro', 'Plata', 'Bronce'];
const ETAPAS = ['Cuartos de final', 'Semifinal', 'Final'] as const;
export const rondaNombre = (rama: Rama, copa: Copa, etapa: string) => `${rama === 'hockey' ? `Copa ${copa}` : `Copa de ${copa}`} · ${etapa}`;

/** Rondas de las copas que de verdad existen en el feed, en orden (Oro → Plata → Bronce, cuartos → final). */
export function rondasDe(def: TorneoDef, partidos: PartidoFeed[]): string[] {
    const hay = new Set<string>();
    for (const p of partidos) {
        const i = leerInstancia(p.instancia);
        if (i?.tipo === 'copa') hay.add(`${i.copa}|${i.etapa}`);
    }
    const out: string[] = [];
    for (const c of COPAS) for (const e of ETAPAS) if (hay.has(`${c}|${e}`)) out.push(rondaNombre(def.rama, c, e));
    return out;
}

export const delTorneo = (def: TorneoDef, p: { rama: string; competencia: string }) =>
    p.rama === def.feedRama && p.competencia === def.feedCompetencia;

export const codigoDe = (def: TorneoDef, numero: string | number) => `${def.prefijo}${String(numero).replace(/\D/g, '')}`;

/** Fecha y hora del feed (hora de Paraná, UTC-3) a ISO. */
export const iso = (fecha: string, hora: string) => new Date(`${fecha}T${hora.padStart(5, '0')}:00-03:00`).toISOString();

/** "1° Zona 1" → "1º Zona 1"; "Ganador P 29" → "Ganador P29". Es lo que se muestra mientras el cruce no tiene club. */
export const etiqueta = (s: string) => s.replace(/°/g, 'º').replace(/\b([PH])\s+(\d+)/, '$1$2');
