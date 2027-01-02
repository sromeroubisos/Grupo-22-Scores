/*
 * La memoria del club: lo que hizo cada jugador, los que ya no están, los títulos y a quién se le festeja.
 * No sabe de la carrera: recibe lo que necesita. Puro y determinista.
 */
import type { EnSiete } from './siete.ts';
import type { Clausula } from './firma.ts';
import type { Rng } from '../../career/engine/random.ts';
import { folkOf, moreLasts } from '../data/names.ts';
import type { Gender, Player, Pos } from '../data/model.ts';
import type { Cuenta } from './cuenta.ts';
import { REPECHAJE } from './mundial.ts';

/** Lo que el club sabe de un jugador del plantel. Los números son de temporadas cerradas. */
import type { Prestado } from './prestamos.ts';
export interface Bio { /** Está en el seven (`siete.ts`), y la temporada en que cambió. */ s7?: EnSiete; s7n?: number; /** De cuántas fechas fue su última lesión. */ les?: number; since: number; yrs: number; pj: number; g: number; /** Última temporada de contrato. */ end: number; /** Está a préstamo: de qué club es y hasta cuándo se queda. */ pr?: Prestado; /** Lo que se pactó al firmar (`firma.ts`): cuánto más que el sueldo de siempre, el contrato del Super Rugby Américas y la cláusula de minutos. */ x?: number; mes?: number; cl?: Clausula; /** Quiere irse. */ sour?: boolean; /** Cuánto valía al cerrar la temporada anterior. */ was?: number; /** Salió de un sobre: lo que pagan por él hasta que juega. */ cap?: number; /** Cuántos partidos dura eso. Sin el dato, cinco: así eran los de antes. */ hold?: number; /** Lo que hizo en la cancha este año, y desde que está en el club con este año adentro. Faltan en las partidas de antes y hasta que juega uno. */ yr?: Cuenta; st?: Cuenta; /** Sus últimos puntajes, del más viejo al más nuevo (`clima.ts`). */ ul?: number[]; /** En un club amateur (`acercan.ts`): los partidos prometidos y los que lleva, el año en que se recibe y de dónde vino, los partidos que no pudo jugar este año, y si se va al cerrarlo. */ prom?: { n: number; v: number; av?: boolean }; est?: number; de?: string; fuera?: number; fin?: boolean }
/** El que ya no está. */
export interface Legend { id: string; name: string; pos: Pos; age: number; from: number; to: number; yrs: number; pj: number; g: number; titles: number; why: 'retiro' | 'venta' | 'libre'; idol: boolean }
/** Uno que se fue a otro club y puede volver a cruzarse. */
export interface Ex { p: Player; club: string; season: number; /** Era de ese club y estuvo a préstamo: allá juega solo si le da. */ pr?: 1; /** Lo que había hecho en el club. */ bio?: Pick<Bio, 'yrs' | 'pj' | 'g' | 'st'> }

export const isIdol = (b: Pick<Bio, 'yrs' | 'pj'>) => b.pj >= 110 && b.yrs >= 6;
/** Cuánto rinde de más el que hace años que está en el club: se nota en la cancha. */
export const loyalty = (b: Bio | undefined) => (!b || b.sour ? 0 : Math.min(3, Math.floor(b.yrs / 2)));

/** Se guardan los que dejaron algo. Los ídolos no se borran por los que vinieron después. */
export const MAX_LEGENDS = 40;
export const worth = (l: Pick<Legend, 'yrs' | 'pj'>) => l.yrs >= 3 || l.pj >= 50;
export const remember = (list: Legend[], l: Legend): Legend[] => [...list, l].sort((a, b) => Number(b.idol) - Number(a.idol) || b.pj - a.pj || a.id.localeCompare(b.id)).slice(0, MAX_LEGENDS);

/* ---------- títulos ---------- */
export type Cup = 'liga' | 'copa' | 'campeones' | 'continental';
export interface Trophy { n: number; kind: Cup; label: string }
/** Los títulos no se guardan: salen de las temporadas jugadas, también de las que son de antes de la vitrina. */
export function trophiesOf(seasons: { n: number; div: number; pos: number; cup: string; champs?: string; conti?: string; sube?: string }[], division: (i: number) => string, conti = 'Copa Continental'): Trophy[] {
    return seasons.flatMap((h): Trophy[] => [
        ...(h.pos === 1 ? [{ n: h.n, kind: h.div < 0 ? 'continental' as const : 'liga' as const, label: division(h.div) }] : []),
        ...(h.cup === 'Campeón' ? [{ n: h.n, kind: 'copa' as const, label: 'Copa Nacional' }] : []),
        ...(h.sube === 'Campeón' ? [{ n: h.n, kind: 'continental' as const, label: REPECHAJE }] : []),
        ...(h.conti === 'Campeón' ? [{ n: h.n, kind: 'continental' as const, label: conti }] : []),
        ...(h.champs === 'Campeón' ? [{ n: h.n, kind: 'campeones' as const, label: 'Mundial de Clubes' }] : []),
    ]);
}
/** Un título recién ganado: tiene su pantalla y queda pendiente hasta que se cierra. */
export interface Party { kind: Cup; title: string; n: number; prize: number; /** Cuántas veces se ganó, contando esta. */ nth: number; rival?: string; score?: string; /** Quiénes anotaron, o las figuras del año. */ names: string[] }

/* ---------- nombres ---------- */
/** Que no haya dos iguales: primero prueba otro apellido y, si se acabaron, otro nombre de pila. */
export function rename(rng: Rng, p: Player, gender: Gender, lasts: Set<string>, fulls: Set<string>): Player {
    const from = p.from ?? 'ARG', names = moreLasts(from, gender), pila = folkOf(from)[gender];
    if (lasts.has(p.last)) { const free = names.filter((q) => !lasts.has(q)); if (free.length) p.last = rng.pick(free); }
    for (let i = 0; i < pila.length * names.length && fulls.has(`${p.first} ${p.last}`); i++) {
        p.first = pila[(pila.indexOf(p.first) + 1) % pila.length];
        if (i % pila.length === pila.length - 1) p.last = names[(names.indexOf(p.last) + 1) % names.length];
    }
    lasts.add(p.last); fulls.add(`${p.first} ${p.last}`);
    return p;
}
