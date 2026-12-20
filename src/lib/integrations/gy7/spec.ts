/**
 * Global Youth Sevens (GY7) — Auckland 2026 (18-20/12/2026, Dilworth School): U18 masculino y
 * U18 femenino, dos torneos con los clubes y academias que el sitio oficial publica.
 *
 * Fuente: globalyouthsevens.rugby/fixtures/<edición>/. Es WordPress con un plugin propio que
 * arma la página YA RENDERIZADA en el servidor (no hay JSON ni REST: el `sportspress/v2` solo
 * tiene la edición 2025). De ese HTML salen los partidos (`gys-rxn-m`), las zonas (`gys-rxp-*`)
 * y los escudos (CDN de RugbyXplorer). Todo lo que parsea este archivo es PURO: recibe el HTML.
 *
 * Trampas medidas el 20/12/2026:
 *  - Las horas son de Auckland (NZDT, UTC+13) y vienen en inglés ("20 December 2026 · 5:40pm").
 *  - 56 de 82 equipos traen el escudo `team/9900623.png`, que es el logo del propio torneo
 *    (placeholder), y 13 más un escudo gris genérico (`NonVideo/d89f330c…`): no son escudos.
 *  - Los "Seeding/Grading Games" son partidos de siembra entre zonas distintas, no de zona.
 *  - La tabla oficial del sitio cuenta esos partidos y tiene su propia regla de puntos
 *    (Pts = 2·G + E + (J-1)), que NO se copia: la tabla de zona se calcula con G2/E1/P0 sobre
 *    los partidos de zona.
 */

export const SITIO = 'https://www.globalyouthsevens.rugby';
export const ORIGEN = 'gy7-auckland-2026';
export const EDICION_URL = `${SITIO}/fixtures/gy7-auckland-2026/`;
export const LOGO_TORNEO_URL = `${SITIO}/wp-content/uploads/2025/11/GYS-Logo-01-scaled-e1763033681591.png`;
export const SEDE = 'Dilworth School, Auckland';
/** Auckland en diciembre: NZDT (UTC+13). */
export const OFFSET = '+13:00';
export const DIA_INICIO = '2026-12-18';
export const DIA_FIN = '2026-12-20';

/** 2 por ganar, 1 por empatar: respeta el orden de la tabla oficial (que suma una constante por jugar). */
export const PUNTOS = { win: 2, draw: 1, loss: 0, allowBonusPoints: false };
export const puntosDe = (a: number, b: number): [number, number] =>
    a > b ? [PUNTOS.win, PUNTOS.loss] : a < b ? [PUNTOS.loss, PUNTOS.win] : [PUNTOS.draw, PUNTOS.draw];

export type Rama = 'boys' | 'girls';

export interface TorneoDef {
    rama: Rama;
    comp: 'U18 Boys' | 'U18 Girls';
    slug: string;
    nombre: string;
    gender: 'masculino' | 'femenino';
}

export const TORNEOS: TorneoDef[] = [
    { rama: 'boys', comp: 'U18 Boys', slug: 'gy7-auckland-2026-m18', nombre: 'Global Youth Sevens Auckland M18', gender: 'masculino' },
    { rama: 'girls', comp: 'U18 Girls', slug: 'gy7-auckland-2026-m18-femenino', nombre: 'Global Youth Sevens Auckland M18 (Femenino)', gender: 'femenino' },
];

/* ── Modelo ───────────────────────────────────────────────────────────────── */

export interface EquipoFuente {
    nombre: string; // tal como lo escribe el sitio
    escudo: string | null; // URL del escudo REAL (null si es un placeholder)
}

export type Estado = 'final' | 'live' | 'scheduled';

export type Instancia =
    | { tipo: 'grupo'; ronda: number; grupo: string }
    | { tipo: 'clasificacion'; clase: 'siembra' | 'nivelacion' | 'otro' }
    | { tipo: 'copa'; division: 1 | 2; copa: string; reubicacion: boolean; etapa: 'cuartos' | 'semifinal' | 'final' | 'puesto'; puesto?: string };

export interface PartidoFuente {
    numero: number;
    rama: Rama;
    fecha: string; // ISO con offset +13:00
    cancha: string;
    local: EquipoFuente;
    visita: EquipoFuente;
    marcador: [number, number] | null;
    estado: Estado;
    instancia: Instancia;
    rotulo: string; // el texto del sitio ("Div 1 Boys Cup Final")
}

export interface ZonaFuente {
    rama: Rama;
    grupo: string; // "A"
    equipos: string[]; // nombres en el orden de la tabla oficial
}

/* ── Nombres ──────────────────────────────────────────────────────────────── */

const SIN_TILDES = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Clave de comparación: sin tildes, minúsculas, espacios simples. */
export const norm = (s: string | null | undefined) => SIN_TILDES(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

export const slugDe = (s: string) => norm(s).replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const MINUSCULAS = new Set(['ki', 'of', 'de', 'and', 'the']);

/** "HARBOUR DYNAMICS" → "Harbour Dynamics"; "Samoa nz" → "Samoa NZ"; "Waimana … u18" → "… U18". */
export function nombreLindo(crudo: string): string {
    const s = crudo.replace(/\s+/g, ' ').trim();
    const todoMayus = s === s.toUpperCase() && /[A-Z]{3}/.test(s);
    return s
        .split(' ')
        .map((w) => {
            if (/^nz$/i.test(w)) return 'NZ';
            if (/^u\d\d$/i.test(w)) return w.toUpperCase();
            if (/^(usa|au|rsa|xvi)$/i.test(w)) return w.toUpperCase();
            if (todoMayus && w.length > 4) return w[0] + w.slice(1).toLowerCase();
            if (w === w.toLowerCase() && !MINUSCULAS.has(w) && /^[a-zñáéíóúü]/.test(w)) return w[0].toUpperCase() + w.slice(1);
            return w;
        })
        .join(' ');
}

export const clubIdDe = (nombre: string) => `gy7-${slugDe(nombre)}`;

/** País del club cuando el nombre lo dice sin vueltas; si no, null (la base admite null). */
export function paisDe(nombre: string): string | null {
    const n = norm(nombre);
    const reglas: Array<[RegExp, string]> = [
        [/\b(australia|australian|perth)\b|\baus\b/, 'Australia'],
        [/\b(usa|california|belmont shore)\b/, 'Estados Unidos'],
        [/\b(canada|jasper)\b/, 'Canadá'],
        [/\bchile\b/, 'Chile'],
        [/\bmalaysia\b/, 'Malasia'],
        [/\birish\b/, 'Irlanda'],
        [/\b(fiji|fijians)\b/, 'Fiyi'],
        [/\bsamoa\b/, 'Samoa'],
        [/\bniue\b/, 'Niue'],
        [/\bcook island/, 'Islas Cook'],
        [/\btonga|tongan\b/, 'Tonga'],
        [/\b(nz|new zealand|counties|hurricanes|hawkes bay|wellington|waitaha|aotearoa|maori|waimana|mangere|warriors|hibiscus|matatu|raukawa|otakou|harbour|cavaliers|brave|bucks)\b/, 'Nueva Zelanda'],
    ];
    return reglas.find(([re]) => re.test(n))?.[1] ?? null;
}

/** Escudos que NO son escudos: el logo del torneo y el gris genérico del CDN. */
export function escudoReal(url: string | null | undefined): string | null {
    if (!url) return null;
    const limpio = url.split('?')[0];
    if (/\/team\/9900623\.png$/.test(limpio)) return null;
    if (/NonVideo\/d89f330c-59ec-44cb-b7c1-f23052bfa9ee\.png$/.test(limpio)) return null;
    return limpio;
}

/* ── HTML ─────────────────────────────────────────────────────────────────── */

export function decodificar(s: string): string {
    return s
        .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&#0?39;|&#8217;|&rsquo;/g, "'").replace(/&nbsp;/g, ' ')
        .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

const MESES: Record<string, string> = {
    january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
    july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
};

/** "20 December 2026 · 5:40pm" (hora de Auckland) → "2026-12-20T17:40:00+13:00". */
export function fechaIso(texto: string): string | null {
    const m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*·\s*(\d{1,2}):(\d{2})\s*(am|pm)/i.exec(texto);
    if (!m) return null;
    const mes = MESES[m[2].toLowerCase()];
    if (!mes) return null;
    let h = Number(m[4]) % 12;
    if (m[6].toLowerCase() === 'pm') h += 12;
    return `${m[3]}-${mes}-${m[1].padStart(2, '0')}T${String(h).padStart(2, '0')}:${m[5]}:00${OFFSET}`;
}

const COPAS: Record<string, string> = { cup: 'Cup', plate: 'Plate', bowl: 'Bowl', shield: 'Shield' };

/** "Pool Round 2" + "Game 96 - Div 1 Girls Pool C: C2 v C4" → instancia tipada (o null si no la conozco). */
export function leerInstancia(ronda: string, rotuloCompleto: string): { instancia: Instancia; numero: number; rotulo: string } | null {
    // El sitio escribe "Game 38 - Seeding Game", pero a veces solo "Game 38".
    const g = /^Game\s+(\d+)(?:\s*-\s*(.*))?$/i.exec(rotuloCompleto.trim());
    if (!g) return null;
    const numero = Number(g[1]);
    const rotulo = (g[2] ?? `Game ${numero}`).replace(/\s+/g, ' ').trim();

    const pool = /^Pool Round (\d+)$/i.exec(ronda);
    if (pool) {
        const z = /\bPool ([A-Z]):/i.exec(rotulo);
        return z ? { numero, rotulo, instancia: { tipo: 'grupo', ronda: Number(pool[1]), grupo: z[1].toUpperCase() } } : null;
    }
    if (/^Grading & Seeding Games$/i.test(ronda)) {
        const clase = /seeding/i.test(rotulo) ? 'siembra' : /grading/i.test(rotulo) ? 'nivelacion' : 'otro';
        return { numero, rotulo, instancia: { tipo: 'clasificacion', clase } };
    }
    if (/^(Quarter Finals|Semi Finals|Finals)$/i.test(ronda)) {
        const c = /^Div\s*(\d)\s+(?:Boys|Girls)\s+(Cup|Plate|Bowl|Shield)(\s+Runner-up)?\s+(QF|Semi|Final)$/i.exec(rotulo);
        if (c) {
            const etapa = c[4].toUpperCase() === 'QF' ? 'cuartos' : c[4].toLowerCase() === 'semi' ? 'semifinal' : 'final';
            return { numero, rotulo, instancia: { tipo: 'copa', division: Number(c[1]) as 1 | 2, copa: COPAS[c[2].toLowerCase()], reubicacion: Boolean(c[3]), etapa } };
        }
        const p = /^Div\s*(\d)\s+(?:Boys|Girls)\s+(\d+)(?:st|nd|rd|th)\/(\d+)(?:st|nd|rd|th)$/i.exec(rotulo);
        if (p) return { numero, rotulo, instancia: { tipo: 'copa', division: Number(p[1]) as 1 | 2, copa: '', reubicacion: false, etapa: 'puesto', puesto: `${p[2]}-${p[3]}` } };
    }
    return null;
}

export function parsearPartidos(html: string): PartidoFuente[] {
    const out: PartidoFuente[] = [];
    for (const m of html.matchAll(/<li class="gys-rxn-m ([^"]*)" data-comp="([^"]*)" data-field="([^"]*)">([\s\S]*?)<\/li>/g)) {
        const [, clases, comp, campo, cuerpo] = m;
        const def = TORNEOS.find((t) => t.comp === decodificar(comp));
        if (!def) continue;
        const escudos = [...cuerpo.matchAll(/<div class="gys-rxn-crest" title="([^"]*)"><img src="([^"]*)"/g)].map((x) => ({ nombre: decodificar(x[1]), escudo: escudoReal(x[2]) }));
        const campoTexto = (c: string) => {
            const r = new RegExp(`<div class="gys-rxn-${c}">([\\s\\S]*?)</div>`).exec(cuerpo);
            return r ? decodificar(r[1].replace(/<[^>]+>/g, '')).trim() : '';
        };
        const liga = campoTexto('league').split(' · ');
        const info = leerInstancia((liga[1] ?? '').trim(), (liga[2] ?? '').trim());
        const fecha = fechaIso(campoTexto('date'));
        if (!info || !fecha || escudos.length < 2) continue;
        const big = /(\d+)\s*-\s*(\d+)/.exec(campoTexto('big'));
        const estado: Estado = /\bis-live\b/.test(clases) ? 'live' : /\bis-result\b/.test(clases) ? 'final' : 'scheduled';
        out.push({
            numero: info.numero, rama: def.rama, fecha, cancha: decodificar(campo).replace(/\s+/g, ' ').trim(),
            local: escudos[0], visita: escudos[1],
            marcador: big && estado !== 'scheduled' ? [Number(big[1]), Number(big[2])] : null,
            estado, instancia: info.instancia, rotulo: info.rotulo,
        });
    }
    return out.sort((a, b) => a.numero - b.numero);
}

export function parsearZonas(html: string): ZonaFuente[] {
    const out: ZonaFuente[] = [];
    for (const s of html.matchAll(/<section class="gys-rxp-sec" data-comp="([^"]*)">([\s\S]*?)<\/section>/g)) {
        const def = TORNEOS.find((t) => t.comp === decodificar(s[1]));
        if (!def) continue;
        for (const p of s[2].matchAll(/<h5 class="gys-rxp-poolname">([^<]*)<\/h5>([\s\S]*?)<\/table>/g)) {
            const equipos = [...p[2].matchAll(/<span class="gys-rxp-name">([^<]*)<\/span>/g)].map((x) => decodificar(x[1]));
            out.push({ rama: def.rama, grupo: decodificar(p[1]).trim().toUpperCase(), equipos });
        }
    }
    return out;
}

export interface Fuente { partidos: PartidoFuente[]; zonas: ZonaFuente[] }

export async function bajarFuente(url = EDICION_URL): Promise<Fuente> {
    const res = await fetch(url, { cache: 'no-store', headers: { 'user-agent': 'G22Scores/1.0' } });
    if (!res.ok) throw new Error(`GY7 respondió ${res.status}`);
    const html = await res.text();
    const partidos = parsearPartidos(html);
    if (!partidos.length) throw new Error('GY7: no encontré partidos en la página (¿cambió el sitio?)');
    return { partidos, zonas: parsearZonas(html) };
}

/* ── Rondas de la fase final ──────────────────────────────────────────────── */

const COPA_ES: Record<string, string> = { Cup: 'Copa', Plate: 'Plata', Bowl: 'Bowl', Shield: 'Escudo' };
const COPA_ORDEN = ['Cup', 'Plate', 'Bowl', 'Shield'];
const ETAPA_ES = { cuartos: 'Cuartos de final', semifinal: 'Semifinal', final: 'Final', puesto: '' } as const;
const ETAPA_ORDEN = { cuartos: 1, semifinal: 2, puesto: 3, final: 4 } as const;

export const RONDA_CLASIFICACION = 'Partidos de siembra';

/** Nombre de la ronda donde juega un partido. */
export function rondaNombre(i: Instancia): string {
    if (i.tipo === 'clasificacion') return RONDA_CLASIFICACION;
    if (i.tipo === 'grupo') return `Ronda ${i.ronda}`;
    if (i.etapa === 'puesto') return `Div ${i.division} · Puestos ${i.puesto!.replace('-', ' y ')}`;
    return `Div ${i.division} · ${COPA_ES[i.copa]}${i.reubicacion ? ' (reubicación)' : ''} · ${ETAPA_ES[i.etapa]}`;
}

/** Orden de las rondas de la fase final: siembra, y por división/copa: cuartos → semi → final. */
export function ordenRonda(i: Instancia): number {
    if (i.tipo !== 'copa') return 0;
    const copa = i.etapa === 'puesto' ? 9 : COPA_ORDEN.indexOf(i.copa);
    return i.division * 1000 + copa * 100 + (i.reubicacion ? 50 : 0) + ETAPA_ORDEN[i.etapa];
}

/** Rondas distintas de la fase final de una rama, ordenadas. */
export function rondasDe(partidos: PartidoFuente[], rama: Rama): string[] {
    const m = new Map<string, number>();
    for (const p of partidos.filter((x) => x.rama === rama && x.instancia.tipo !== 'grupo')) {
        m.set(rondaNombre(p.instancia), ordenRonda(p.instancia));
    }
    return [...m.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([n]) => n);
}

export const codigoDe = (rama: Rama, numero: number) => `${rama === 'boys' ? 'B' : 'G'}${numero}`;

/** Equipos únicos (clubes) de ambas ramas: el mismo nombre en masculino y femenino es el mismo club. */
export interface EquipoClub { id: string; nombre: string; escudo: string | null; pais: string | null; ramas: Set<Rama> }

export function equiposDe(fuente: Fuente): Map<string, EquipoClub> {
    const out = new Map<string, EquipoClub>();
    const ver = (e: EquipoFuente, rama: Rama) => {
        const clave = norm(e.nombre);
        const ya = out.get(clave);
        if (ya) {
            ya.ramas.add(rama);
            if (!ya.escudo && e.escudo) ya.escudo = e.escudo;
            return;
        }
        const nombre = nombreLindo(e.nombre);
        out.set(clave, { id: clubIdDe(nombre), nombre, escudo: e.escudo, pais: paisDe(nombre), ramas: new Set([rama]) });
    };
    for (const z of fuente.zonas) for (const n of z.equipos) ver({ nombre: n, escudo: null }, z.rama);
    for (const p of fuente.partidos) { ver(p.local, p.rama); ver(p.visita, p.rama); }
    return out;
}
