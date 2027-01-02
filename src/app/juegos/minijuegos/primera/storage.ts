/* El guardado de Primera Rugby y Primera Hockey: uno por juego, en este navegador. */
import type { Yo } from '@/features/primera/season/yo';
import type { Puesta } from '@/features/primera/data/base';
import type { OwnDivision } from '@/features/primera/data/leagues';
import { editToWorld, feetOf, type Club, type Sport } from '@/features/primera/data/model';
import type { Difficulty } from '@/features/primera/match/core';
import { genteAlDia } from '@/features/primera/data/gente';
import { rebautizar, type Nombres } from '@/features/primera/data/nombres';
import { leerAvance, type Avance } from '@/features/primera/daily/pateador';
import { bautizar, migrateCareer, type Career } from '@/features/primera/season/club';
import { migrateCup, type Cup } from '@/features/primera/season/cups';
import type { League } from '@/features/primera/season/custom';

/** Subila si cambia la forma de lo que se guarda. */
const SCHEMA = 2;
/** Carreras guardadas a la vez. */
export const MAX_PROS = 4;
export interface Prefs { difficulty: Difficulty; seconds: number; /** Duración del seven, que es más corto. */ seven?: number; /** El partido rápido se juega con lluvia. */ lluvia?: boolean; /** Ya jugó su primer partido. */ met?: boolean }
export interface Save {
    v: number; sport: Sport;
    /** Mi Club: el que fundaste y estás jugando. */ career: Career | null;
    /** El de la otra rama, que espera: se pasa de uno a otro sin perder nada. */ otro?: Career | null;
    /** Modo carrera, con un club real: hasta MAX_PROS. */ pros: Career[];
    /** Donde iba la única carrera antes de las ranuras. Al abrir pasa a `pros`. */ pro: Career | null;
    /** Copas relámpago, torneos de selecciones y carreras internacionales. */ cups: Cup[];
    leagues: League[]; teams: Club[];
    /** Equipos del catálogo retocados a mano. */ edits: Club[];
    /** Ligas y divisiones armadas a mano. */ divisions: OwnDivision[];
    /** La base de datos de la Comunidad que está puesta: qué parte de lo de arriba vino de ahí. */ base?: Puesta | null;
    /** Los retoques ya están en la escala mundial. Antes, los de clubes amateurs se guardaban en la local. */ esc?: 1;
    /** Los forwards de los equipos guardados ya tienen el Pie de su puesto. */ foot?: 1;
    /** Los clubes retocados ya siguen al nombre del catálogo. Se hace una vez: después, el que alguien escribe a mano queda. */ nom?: 1;
    /** La carrera de pateador: cuántas metió, como mucho, en cada desafío. Solo rugby. */ pateador?: Avance;
    /** «Tu jugador». Se revisa al abrirlo. Solo rugby. */ yo?: Yo | null;
    prefs: Prefs;
}
export type Loaded = { kind: 'none' } | { kind: 'ok'; save: Save } | { kind: 'outdated' };

const key = (sport: Sport) => `g22-primera-${sport}`;
export const emptySave = (sport: Sport): Save => ({ v: SCHEMA, sport, career: null, pros: [], pro: null, cups: [], leagues: [], teams: [], edits: [], divisions: [], esc: 1, foot: 1, nom: 1, prefs: { difficulty: 'normal', seconds: 360 } });

export function load(sport: Sport): Loaded {
    const l = read(sport);
    // Lo que no se pudo abrir se aparta antes de que la partida nueva lo pise.
    if (l.kind === 'outdated') try { const raw = localStorage.getItem(key(sport)); if (raw) localStorage.setItem(`${key(sport)}-anterior`, raw); } catch { /* Sin lugar o sin acceso: no hay dónde apartarlo. */ }
    return l;
}
function read(sport: Sport): Loaded {
    try {
        const raw = localStorage.getItem(key(sport));
        if (!raw) return { kind: 'none' };
        let s = genteAlDia(JSON.parse(raw) as Save);
        // La versión 1 no tenía copas, modo carrera ni equipos retocados: se completa y sigue.
        if (s?.v === 1) s = { ...s, v: SCHEMA, pro: null, cups: [], edits: [] };
        const ok = s?.v === SCHEMA && s.sport === sport && Array.isArray(s.leagues) && Array.isArray(s.teams) && Array.isArray(s.cups) && Array.isArray(s.edits) && !!s.prefs;
        if (!ok) return { kind: 'outdated' };
        // La carrera tiene su propia versión: la vieja se pone al día sin perder las ligas ni los equipos.
        const career = s.career ? migrateCareer(s.career) : null, otro = s.otro ? migrateCareer(s.otro) : null, was = [...(Array.isArray(s.pros) ? s.pros : []), ...(s.pro ? [s.pro] : [])], pros = was.map(migrateCareer).filter((c) => c !== null);
        for (const c of pros) c.ut = null; // Los sobres son de Mi Club.
        if ((s.career && !career) || (s.otro && !otro) || pros.length < was.length) return { kind: 'outdated' };
        const feet = (l: Club[]) => (s.foot || sport !== 'rugby' ? l : l.map((q) => (q.squad ? { ...q, squad: q.squad.map(feetOf) } : q)));
        const hoy = <T,>(v: T): T => (s.nom ? v : rebautizar(sport, v));
        return { kind: 'ok', save: { ...s, ...(s.pateador === undefined ? {} : { pateador: leerAvance(s.pateador) }), teams: feet(s.teams), edits: hoy(feet(s.esc ? s.edits : s.edits.map((q) => editToWorld(sport, q)))), ...(s.base ? { base: { ...s.base, antes: hoy(s.base.antes) } } : {}), leagues: rebautizar(sport, s.leagues), esc: 1, foot: 1, nom: 1, career, ...(otro ? { otro } : { otro: null }), pros, pro: null, cups: rebautizar(sport, s.cups.map(migrateCup).filter((c) => c !== null)), divisions: Array.isArray(s.divisions) ? s.divisions : [] } };
    } catch { return { kind: 'outdated' }; }
}
/** Lo guardado, con cada club como se llama ahora. `antes`: los nombres que se acaban de sacar. */
export const conNombres = ({ career, otro, pros, ...rest }: Save, antes: Nombres): Save => ({ ...rebautizar(rest.sport, rest, antes), career: career && bautizar(career, antes), ...(otro ? { otro: bautizar(otro, antes) } : {}), pros: pros.map((c) => bautizar(c, antes)) });
/** Devuelve si pudo guardar: sin acceso o con la cuota llena, la partida sigue en memoria. */
export function store(s: Save): boolean {
    try { localStorage.setItem(key(s.sport), JSON.stringify(s)); return true; } catch { return false; }
}
/** Le pide al navegador que no borre la partida cuando le falte lugar. Devuelve si quedó protegida; null si no se puede saber. */
export async function protect(): Promise<boolean | null> {
    try {
        const s = navigator.storage;
        if (!s?.persist) return null;
        return (await s.persisted?.()) || (await s.persist());
    } catch { return null; }
}
/** El día de hoy en este dispositivo, "AAAA-MM-DD". La lógica no lee el reloj: se lo pasa la pantalla. */
export function today(): string {
    const d = new Date(), p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
/** Mi Club como estaba antes de pasarlo a la escala pareja: una copia aparte, en este dispositivo. */
export const keepOld = (sport: Sport, text: string): boolean => { try { localStorage.setItem(`${key(sport)}-antes`, text); return true; } catch { return false; } };
export const oldCopy = (sport: Sport): string | null => { try { return localStorage.getItem(`${key(sport)}-antes`); } catch { return null; } };
