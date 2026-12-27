/*
 * Los récords del club. El que más anotó y el que más jugó salen de lo que ya se sabe de cada uno; lo que no se puede
 * reconstruir —la racha más larga, la goleada y la mejor temporada de uno— se guarda desde que existe esto.
 */
import { nameOf, type Player, type Sport } from '../data/model.ts';

export interface Marca { n: number; /** En qué temporada. */ s: number; /** Quién, o contra quién. */ q?: string; /** El resultado; en la racha, que sigue en marcha. */ r?: string }
export interface Records { /** Partidos ganados al hilo. */ racha?: Marca; /** La mayor diferencia. */ golpe?: Marca; /** Lo que más anotó uno en un año. */ anio?: Marca }
/** Uno del club, de los de hoy o de los que ya no están. */
export interface Suyo { id: string; name: string; pj: number; g: number }

/** Desde cuánto se avisa: romper un récord de dos tries no es noticia. */
const PISO = { g: 10, pj: 30, racha: 5, golpe: 20, anio: 8 };
const primero = (l: Suyo[], k: 'g' | 'pj') => l.filter((q) => q[k] > 0).sort((a, b) => b[k] - a[k] || (k === 'g' ? a.pj - b.pj : 0) || a.id.localeCompare(b.id))[0];
export const topes = (l: Suyo[]) => ({ g: primero(l, 'g'), pj: primero(l, 'pj') });

/** Quién quedó solo arriba de todos con este partido, y no lo estaba. `antes` y `ahora` son la misma lista, sin y con lo de hoy. */
export function pasaron(sport: Sport, antes: Suyo[], ahora: Suyo[]): string[] {
    const was = new Map(antes.map((q) => [q.id, q])), que = sport === 'rugby' ? 'tries' : 'goles';
    return (['g', 'pj'] as const).flatMap((k) => {
        const top = primero(ahora, k), otro = top && primero(ahora.filter((q) => q.id !== top.id), k), old = top && was.get(top.id);
        if (!top || !otro || !old || top[k] < PISO[k] || top[k] <= otro[k] || old[k] > (was.get(otro.id)?.[k] ?? 0)) return [];
        return [k === 'g' ? `Récord del club: ${top.name} llegó a ${top.g} ${que} y pasó a ${otro.name}.` : `Récord del club: ${top.name} llegó a ${top.pj} partidos y pasó a ${otro.name}.`];
    });
}
/** Anota lo del partido y devuelve las noticias. `racha` es cuántos lleva ganados con este. */
export function anotar(r: Records, sport: Sport, q: { season: number; racha: number; my: number; his: number; rival: string; squad: Player[] }): string[] {
    const out: string[] = [], que = sport === 'rugby' ? 'tries' : 'goles', dif = q.my - q.his, piso = sport === 'rugby' ? PISO.golpe : 4;
    if (q.racha > (r.racha?.n ?? 0)) {
        // Se avisa al pasarla, no en cada partido que la estira.
        const ya = r.racha?.r === 'va', es = !ya && q.racha >= PISO.racha; if (es) out.push(`Récord del club: ${q.racha} partidos ganados al hilo.`);
        r.racha = { n: q.racha, s: q.season, ...(ya || es ? { r: 'va' } : {}) };
    } else if (q.racha <= 1 && r.racha?.r) delete r.racha.r;
    if (dif > (r.golpe?.n ?? 0)) { if (r.golpe && dif >= piso) out.push(`Récord del club: la mayor diferencia de la historia, ${q.my} a ${q.his} contra ${q.rival}.`); r.golpe = { n: dif, s: q.season, q: q.rival, r: `${q.my}-${q.his}` }; }
    const top = q.squad.slice().sort((a, b) => b.goals - a.goals || a.pj - b.pj || a.id.localeCompare(b.id))[0];
    if (top && top.goals > (r.anio?.n ?? 0)) {
        const name = nameOf(top); if (r.anio && r.anio.s !== q.season && top.goals >= PISO.anio) out.push(`Récord del club: ${name} lleva ${top.goals} ${que} en la temporada. Nadie había hecho tantos.`);
        r.anio = { n: top.goals, s: q.season, q: name };
    }
    return out;
}
