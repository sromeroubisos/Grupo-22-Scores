/**
 * 39º Seven del Fin del Mundo 2026 (Ushuaia Rugby Club, 12 y 13/12/2026).
 *
 * Fuente: la planilla pública "Resultados EN VIVO" del torneo (Google Sheets, exportada a CSV).
 * Este archivo es DATOS PUROS: equipos, torneos y fixture del domingo. Sin red ni base.
 *
 * Tres torneos (uno por rama), cada uno con su fase de zonas y sus copas:
 *   Masculino Mayor: 4 zonas (A-D) → Copa de Oro (cuartos), Plata (semis de los perdedores),
 *                    Bronce (los 3.º de zona) y Copa Estímulo (los 4.º, todos contra todos).
 *   M17:             2 zonas de 4 → semis Oro / semis Bronce, finales y puestos 3-4, 5-6, 7-8.
 *   Femenino:        una zona de 4 → semis, 3.º puesto y final.
 *
 * Puntos de zona 3/2/1 (la planilla suma 1 por partido perdido: Tolhuin 2 G + 1 P = 7).
 */

export type Rama = 'masc' | 'm17' | 'fem';

export const SHEET_ID = '1G84jNgwH6fbUIhG7wOadYqtbEq51azYN';
/**
 * La planilla tiene DOS pestañas con el mismo formato de fila: el sábado (Nº 1 a 39, zonas) y el
 * domingo (Nº 40 a 68, copas). `export?format=csv` sin gid devuelve solo la primera, y el domingo
 * quedó sin actualizarse el 13/12 por eso.
 */
export const SHEET_GIDS = ['1912163845', '1737268959'];
export const sheetCsvUrl = (gid: string) => `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`;
export const SHEET_CSV_URL = sheetCsvUrl(SHEET_GIDS[0]);
export const UNION_TDF = 'union-de-rugby-de-tierra-del-fuego';
export const ORIGEN = 'seven-fin-del-mundo-2026';
export const SEDE = 'Ushuaia';
export const DIA1 = '2026-12-12';
export const DIA2 = '2026-12-13';

export const PUNTOS = { win: 3, draw: 2, loss: 1, allowBonusPoints: false };
export const puntosDe = (a: number, b: number): [number, number] =>
    a > b ? [PUNTOS.win, PUNTOS.loss] : a < b ? [PUNTOS.loss, PUNTOS.win] : [PUNTOS.draw, PUNTOS.draw];

/** "URC ""A""" → "URC A" (mayúsculas, sin tildes ni comillas). */
export const norm = (s: string | null | undefined) =>
    (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/"/g, '').replace(/\s+/g, ' ').trim().toUpperCase();

/* ── Equipos ──────────────────────────────────────────────────────────────── */

export interface Equipo {
    rama: Rama;
    /** nombre de la planilla, normalizado */
    sheet: string;
    id: string;
    nombre: string;
    corto: string;
    /** club del que sale (vínculo `family`); sin base = equipo propio del torneo */
    base?: string;
    letra?: string;
    /** escudo generado (equipos sin escudo): iniciales + dos colores */
    iniciales?: string;
    colores?: [string, string];
}

const URC = 'ushuaia-rugby-club', RG = 'rio-grande-rugby-hockey-club', TOL = 'tolhuin-rugby-club', AGU = 'club-las-aguilas';

export const BASES_LOGO: Record<string, string> = {
    [URC]: 'public/clubs/ushuaia-rugby-club.png',
    [RG]: 'public/clubs/rio-grande-rugby-hockey-club.png',
    [TOL]: 'public/clubs/tolhuin-rugby-club.png',
    [AGU]: 'public/clubs/sb-club-las-aguilas.png',
};

const sufijoNombre = (s: string) => (s === '-7s' ? '7s' : s === '-m17-7s' ? 'M17 7s' : s === '-femenino-7s' ? 'Femenino 7s' : s);
const v = (rama: Rama, sheet: string, base: string, baseNombre: string, sufijo: string, letra: string, corto: string): Equipo => ({
    rama, sheet, base, letra,
    id: `${base}${sufijo}-${letra.toLowerCase()}`,
    nombre: `${baseNombre} ${sufijoNombre(sufijo)} "${letra}"`,
    corto: `${corto} ${letra}`,
});
const propio = (rama: Rama, sheet: string, id: string, nombre: string, iniciales: string, colores: [string, string], corto = nombre): Equipo =>
    ({ rama, sheet, id, nombre, corto, iniciales, colores });

export const EQUIPOS: Equipo[] = [
    // Masculino Mayor
    v('masc', 'URC A', URC, 'Ushuaia Rugby Club', '-7s', 'A', 'URC'),
    v('masc', 'URC B', URC, 'Ushuaia Rugby Club', '-7s', 'B', 'URC'),
    v('masc', 'RIO GRANDE A', RG, 'Río Grande Rugby & Hockey Club', '-7s', 'A', 'Río Grande'),
    v('masc', 'RIO GRANDE B', RG, 'Río Grande Rugby & Hockey Club', '-7s', 'B', 'Río Grande'),
    v('masc', 'AGUILAS A', AGU, 'Club Las Águilas', '-7s', 'A', 'Águilas'),
    { rama: 'masc', sheet: 'TOLHUIN RC', id: `${TOL}-7s`, nombre: 'Tolhuin Rugby Club 7s', corto: 'Tolhuin RC', base: TOL },
    propio('masc', 'CHOIQUE', 'choique-7s', 'Choique', 'CH', ['#7c2d12', '#fbbf24']),
    propio('masc', 'SIN AIRE 7', 'sin-aire-7', 'Sin Aire 7', 'S7', ['#0e7490', '#e0f2fe']),
    propio('masc', 'COLEGIO AZUL', 'colegio-azul-7s', 'Colegio Azul', 'CA', ['#1d4ed8', '#bfdbfe']),
    propio('masc', 'COLEGIO CLASSIC', 'colegio-classic-7s', 'Colegio Classic', 'CC', ['#7f1d1d', '#fde68a']),
    propio('masc', 'BODOQUES', 'bodoques-7s', 'Bodoques', 'BO', ['#065f46', '#a7f3d0']),
    propio('masc', 'PURA QUIMICA', 'pura-quimica-7s', 'Pura Química', 'PQ', ['#6d28d9', '#ddd6fe']),
    propio('masc', 'EQUIPO DEL AMOR TOMI', 'equipo-del-amor-tomi-7s', 'Equipo del Amor Tomi', 'ET', ['#be185d', '#fbcfe8']),
    propio('masc', 'EQUIPO DEL AMOR FACHI', 'equipo-del-amor-fachi-7s', 'Equipo del Amor Fachi', 'EF', ['#9d174d', '#fecdd3']),
    propio('masc', 'LA 15', 'la-15-7s', 'La 15', '15', ['#111827', '#f59e0b']),
    // M17
    v('m17', 'URC A', URC, 'Ushuaia Rugby Club', '-m17-7s', 'A', 'URC'),
    v('m17', 'URC B', URC, 'Ushuaia Rugby Club', '-m17-7s', 'B', 'URC'),
    v('m17', 'URC C', URC, 'Ushuaia Rugby Club', '-m17-7s', 'C', 'URC'),
    v('m17', 'AGUILAS A', AGU, 'Club Las Águilas', '-m17-7s', 'A', 'Águilas'),
    v('m17', 'AGUILAS B', AGU, 'Club Las Águilas', '-m17-7s', 'B', 'Águilas'),
    { rama: 'm17', sheet: 'RIO GRANDE', id: `${RG}-m17-7s`, nombre: 'Río Grande Rugby & Hockey Club M17 7s', corto: 'Río Grande', base: RG },
    propio('m17', 'AMIGOS 7 BELLA VISTA', 'amigos-7-bella-vista-m17-7s', 'Amigos 7 Bella Vista', 'A7', ['#0f766e', '#fde047']),
    propio('m17', 'UMAG', 'umag-m17-7s', 'UMAG', 'UM', ['#1e3a8a', '#f59e0b']),
    // Femenino
    v('fem', 'USHUAIA RC A', URC, 'Ushuaia Rugby Club', '-femenino-7s', 'A', 'Ushuaia RC'),
    v('fem', 'USHUAIA RC B', URC, 'Ushuaia Rugby Club', '-femenino-7s', 'B', 'Ushuaia RC'),
    propio('fem', 'BARBARIANS', 'barbarians-ushuaia-femenino-7s', 'Barbarians (Femenino)', 'BA', ['#111827', '#f3f4f6'], 'Barbarians'),
    propio('fem', 'UMAG FEM', 'umag-femenino-7s', 'UMAG Femenino', 'UM', ['#1e3a8a', '#f59e0b'], 'UMAG Fem'),
];

/** Nombres que la pestaña del domingo escribe distinto que la del sábado. */
const ALIAS_HOJA: Record<string, string> = { TOLHUIN: 'TOLHUIN RC' };

export const equipoDe = (rama: Rama, nombreHoja: string | null | undefined) => {
    const n0 = norm(nombreHoja);
    const n = ALIAS_HOJA[n0] ?? n0;
    return EQUIPOS.find((e) => e.rama === rama && e.sheet === n) ?? null;
};

/* ── Torneos ──────────────────────────────────────────────────────────────── */

export interface TorneoDef {
    rama: Rama;
    slug: string;
    nombre: string;
    genero: 'masculino' | 'femenino';
    ageGrade: string;
    category: string | null;
    zonas: string[];
}

export const TORNEOS: TorneoDef[] = [
    { rama: 'masc', slug: 'seven-del-fin-del-mundo-2026', nombre: 'Seven del Fin del Mundo', genero: 'masculino', ageGrade: 'Mayores', category: null, zonas: ['Zona A', 'Zona B', 'Zona C', 'Zona D'] },
    { rama: 'm17', slug: 'seven-del-fin-del-mundo-2026-m17', nombre: 'Seven del Fin del Mundo M17', genero: 'masculino', ageGrade: 'M17', category: 'Juvenil', zonas: ['Zona A', 'Zona B'] },
    { rama: 'fem', slug: 'seven-del-fin-del-mundo-2026-femenino', nombre: 'Seven del Fin del Mundo (Femenino)', genero: 'femenino', ageGrade: 'Mayores', category: null, zonas: ['Zona A'] },
];

/* ── Fixture ──────────────────────────────────────────────────────────────── */

export type Origen =
    | { type: 'standing'; group: string; position: number }
    | { type: 'winner' | 'loser'; ref: string };

export interface PartidoSpec {
    nro: number;
    rama: Rama;
    dia: string;
    hora: string;
    cancha: string;
    fase: 'zonas' | 'copas' | 'estimulo';
    /** zonas/estímulo: nombre del grupo. copas: undefined */
    grupo?: string;
    /** copas: nombre de la ronda; zonas: "Zona A · Fecha 1" */
    ronda: string;
    home?: Equipo;
    away?: Equipo;
    hs?: Origen;
    as?: Origen;
    arbitro?: string;
}

export const etiqueta = (o: Origen) =>
    o.type === 'standing' ? `${o.position}º ${o.group}` : `${o.type === 'winner' ? 'Ganador' : 'Perdedor'} ${o.ref}`;

const S = (group: string, position: number): Origen => ({ type: 'standing', group, position });
const W = (n: number): Origen => ({ type: 'winner', ref: `P${n}` });
const L = (n: number): Origen => ({ type: 'loser', ref: `P${n}` });

export const RONDAS = {
    masc: ['Copa de Oro · Cuartos de final', 'Copa de Oro · Semifinales', 'Copa de Oro · Final', 'Copa de Plata · Semifinales', 'Copa de Plata · Final', 'Copa de Bronce · Semifinales', 'Copa de Bronce · Final'],
    m17: ['Copa de Oro · Semifinales', 'Copa de Oro · Final', 'Copa de Oro · Tercer puesto', 'Copa de Bronce · Semifinales', 'Copa de Bronce · 5º y 6º puesto', 'Copa de Bronce · 7º y 8º puesto'],
    fem: ['Semifinales', 'Final', 'Tercer puesto'],
} as const;

type D2 = [number, Rama, string, string, PartidoSpec['fase'], string, Origen, Origen];
// [nº, rama, hora, cancha, fase, ronda (o grupo), local, visitante]
const DOMINGO: D2[] = [
    // M17
    [40, 'm17', '11:00', '1', 'copas', 'Copa de Oro · Semifinales', S('Zona A', 1), S('Zona B', 2)],
    [41, 'm17', '11:00', '2', 'copas', 'Copa de Bronce · Semifinales', S('Zona A', 3), S('Zona B', 4)],
    [42, 'm17', '11:20', '1', 'copas', 'Copa de Oro · Semifinales', S('Zona B', 1), S('Zona A', 2)],
    [43, 'm17', '11:20', '2', 'copas', 'Copa de Bronce · Semifinales', S('Zona B', 3), S('Zona A', 4)],
    [59, 'm17', '15:40', '1', 'copas', 'Copa de Bronce · 7º y 8º puesto', L(41), L(43)],
    [60, 'm17', '16:00', '1', 'copas', 'Copa de Bronce · 5º y 6º puesto', W(41), W(43)],
    [61, 'm17', '16:20', '1', 'copas', 'Copa de Oro · Tercer puesto', L(40), L(42)],
    [62, 'm17', '16:40', '1', 'copas', 'Copa de Oro · Final', W(40), W(42)],
    // Femenino
    [44, 'fem', '11:40', '1', 'copas', 'Semifinales', S('Zona A', 1), S('Zona A', 4)],
    [46, 'fem', '12:00', '1', 'copas', 'Semifinales', S('Zona A', 2), S('Zona A', 3)],
    [65, 'fem', '17:40', '1', 'copas', 'Tercer puesto', L(44), L(46)],
    [67, 'fem', '18:20', '1', 'copas', 'Final', W(44), W(46)],
    // Masculino
    [45, 'masc', '11:40', '2', 'estimulo', 'Copa Estímulo', S('Zona B', 4), S('Zona D', 4)],
    [47, 'masc', '12:00', '2', 'copas', 'Copa de Bronce · Semifinales', S('Zona A', 3), S('Zona D', 3)],
    [48, 'masc', '12:20', '1', 'copas', 'Copa de Oro · Cuartos de final', S('Zona A', 1), S('Zona D', 2)],
    [49, 'masc', '12:20', '2', 'copas', 'Copa de Bronce · Semifinales', S('Zona B', 3), S('Zona C', 3)],
    [50, 'masc', '12:40', '1', 'copas', 'Copa de Oro · Cuartos de final', S('Zona C', 1), S('Zona B', 2)],
    [51, 'masc', '13:00', '1', 'copas', 'Copa de Oro · Cuartos de final', S('Zona B', 1), S('Zona C', 2)],
    [52, 'masc', '13:20', '1', 'copas', 'Copa de Oro · Cuartos de final', S('Zona D', 1), S('Zona A', 2)],
    [53, 'masc', '13:40', '1', 'estimulo', 'Copa Estímulo', S('Zona A', 4), S('Zona B', 4)],
    [55, 'masc', '14:20', '1', 'copas', 'Copa de Plata · Semifinales', L(48), L(50)],
    [56, 'masc', '14:40', '1', 'copas', 'Copa de Plata · Semifinales', L(51), L(52)],
    [57, 'masc', '15:00', '1', 'copas', 'Copa de Oro · Semifinales', W(48), W(50)],
    [58, 'masc', '15:20', '1', 'copas', 'Copa de Oro · Semifinales', W(51), W(52)],
    // Triangular de los 4.º (45: B v D · 53: A v B · 63: A v D). Confirmado con la pestaña del domingo de la planilla.
    [63, 'masc', '17:00', '1', 'estimulo', 'Copa Estímulo', S('Zona A', 4), S('Zona D', 4)],
    [64, 'masc', '17:20', '1', 'copas', 'Copa de Bronce · Final', W(47), W(49)],
    [66, 'masc', '18:00', '1', 'copas', 'Copa de Plata · Final', W(55), W(56)],
    [68, 'masc', '18:40', '1', 'copas', 'Copa de Oro · Final', W(57), W(58)],
];

/* ── Lectura de la planilla ───────────────────────────────────────────────── */

export function parseCsv(texto: string): string[][] {
    const filas: string[][] = [];
    let fila: string[] = [], celda = '', comillas = false;
    for (let i = 0; i < texto.length; i++) {
        const c = texto[i];
        if (comillas) {
            if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
            else if (c === '"') comillas = false;
            else celda += c;
        } else if (c === '"') comillas = true;
        else if (c === ',') { fila.push(celda); celda = ''; }
        else if (c === '\n') { fila.push(celda); filas.push(fila); fila = []; celda = ''; }
        else if (c !== '\r') celda += c;
    }
    if (celda || fila.length) { fila.push(celda); filas.push(fila); }
    return filas;
}

export interface FilaHoja {
    nro: number;
    hora: string;
    cancha: string;
    zona: string;
    equipo1: string;
    equipo2: string;
    /** null = sin resultado cargado */
    r1: number | null;
    r2: number | null;
    arbitro: string;
}

const entero = (s: string | undefined) => (s != null && /^\d+$/.test(s.trim()) ? Number(s.trim()) : null);

export function filasDeHoja(csv: string): Map<number, FilaHoja> {
    const out = new Map<number, FilaHoja>();
    for (const c of parseCsv(csv)) {
        const nro = entero(c[0]);
        if (nro === null || !c[6]?.trim() || !c[9]?.trim()) continue;
        const r1 = entero(c[7]), r2 = entero(c[10]);
        // 0-0 es el valor de arranque de la planilla, no un resultado
        const hay = r1 !== null && r2 !== null && !(r1 === 0 && r2 === 0);
        out.set(nro, {
            nro, hora: c[1]?.trim() ?? '', cancha: c[4]?.trim() ?? '', zona: c[5]?.trim() ?? '',
            equipo1: c[6].trim(), equipo2: c[9].trim(),
            r1: hay ? r1 : null, r2: hay ? r2 : null, arbitro: c[13]?.trim() ?? '',
        });
    }
    return out;
}

const ramaDeZona = (z: string): { rama: Rama; zona: string } | null => {
    const n = norm(z);
    let m = n.match(/^M17 ([A-D])$/);
    if (m) return { rama: 'm17', zona: `Zona ${m[1]}` };
    if (n === 'FEM') return { rama: 'fem', zona: 'Zona A' };
    m = n.match(/^([A-D])$/);
    return m ? { rama: 'masc', zona: `Zona ${m[1]}` } : null;
};

/** Fixture completo: el sábado sale de la planilla (zonas), el domingo está fijo arriba. */
export function fixture(csv: string): PartidoSpec[] {
    const filas = filasDeHoja(csv);
    const out: PartidoSpec[] = [];
    const porZona = new Map<string, number>();
    for (const f of [...filas.values()].sort((a, b) => a.nro - b.nro)) {
        if (f.nro > 39) continue;
        const z = ramaDeZona(f.zona);
        if (!z) throw new Error(`P${f.nro}: zona desconocida "${f.zona}"`);
        const home = equipoDe(z.rama, f.equipo1), away = equipoDe(z.rama, f.equipo2);
        if (!home || !away) throw new Error(`P${f.nro}: equipo desconocido (${f.equipo1} / ${f.equipo2}) en ${z.rama}`);
        const clave = `${z.rama}|${z.zona}`;
        const i = porZona.get(clave) ?? 0;
        porZona.set(clave, i + 1);
        out.push({
            nro: f.nro, rama: z.rama, dia: DIA1, hora: f.hora, cancha: f.cancha, fase: 'zonas', grupo: z.zona,
            ronda: `${z.zona} · Fecha ${Math.floor(i / 2) + 1}`, home, away, arbitro: f.arbitro || undefined,
        });
    }
    for (const [nro, rama, hora, cancha, fase, ronda, hs, as] of DOMINGO) {
        out.push({ nro, rama, dia: DIA2, hora, cancha, fase, ronda, grupo: fase === 'estimulo' ? ronda : undefined, hs, as });
    }
    return out.sort((a, b) => a.nro - b.nro);
}

export function validar(specs: PartidoSpec[]) {
    const nros = specs.map((s) => s.nro);
    if (new Set(nros).size !== nros.length) throw new Error('Hay Nº de partido repetidos.');
    const esperado = Array.from({ length: 68 }, (_, i) => i + 1).filter((n) => n !== 54);
    if (nros.join() !== esperado.join()) throw new Error(`Faltan o sobran partidos: tengo ${nros.length}, esperaba ${esperado.length}.`);
    for (const t of TORNEOS) {
        const rondas = new Set<string>(RONDAS[t.rama]);
        for (const s of specs.filter((x) => x.rama === t.rama && x.fase === 'copas')) {
            if (!rondas.has(s.ronda)) throw new Error(`P${s.nro}: ronda "${s.ronda}" no existe en ${t.rama}`);
        }
    }
}
