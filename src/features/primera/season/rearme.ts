/*
 * EL REARME DE UN AÑO AL OTRO: los clubes que se mandan a una división a mano, y los formatos hechos que se usan en una
 * liga empezada. Ninguna división cambia de tamaño por un club elegido: si uno se queda, baja el que seguía. Puro.
 */
import { caben, leagueById, LEAST, systemOf, type Fmt } from '../data/leagues.ts';
import type { Sport } from '../data/model.ts';
import { cambian, conMolde, moldeDe, type Molde } from './mi-liga.ts';
import { below, type Edit, type Tier } from './real.ts';

/** A cuántas divisiones de la más alta está cada una. */
export const hondura = (tiers: Pick<Tier, 'up'>[], i: number): number => (!tiers[i] || tiers[i].up < 0 ? 0 : 1 + hondura(tiers, tiers[i].up));
/** Pone a cada club elegido en su división y acomoda al resto sin cambiar cuántos juegan en cada una. `era`: dónde jugó cada uno; `divs`: dónde le toca; `orders`: cómo terminó cada división. */
export function acomodar(q: { tiers: Tier[]; era: string[][]; divs: string[][]; orders: string[][]; destinos: Record<string, string> }): { divs: string[][]; casa: Record<string, string> } {
    const { tiers, era } = q, out = q.divs.map((d) => d.slice()), goal = out.map((d) => d.length), casa: Record<string, string> = {}, fijo = new Set<string>();
    const kids = (i: number) => below(tiers, i).filter((k) => goal[k] > 0), lugar = (id: string) => { const i = era.findIndex((d) => d.includes(id)), j = q.orders[i]?.indexOf(id) ?? -1; return { i, n: i < 0 ? 9999 : hondura(tiers, i) * 100 + (j < 0 ? 99 : j) }; };
    const move = (id: string, to: number) => { for (let i = 0; i < out.length; i++) if (out[i].includes(id)) out[i] = out[i].filter((x) => x !== id); out[to].push(id); if (tiers[to].up >= 0 && kids(tiers[to].up).length > 1) casa[id] = tiers[to].id; };
    for (const id of Object.keys(q.destinos).sort()) {
        const to = tiers.findIndex((t) => t.id === q.destinos[id]); if (to < 0 || !goal[to] || !out.some((d) => d.includes(id)) || [...fijo].filter((x) => out[to].includes(x)).length >= goal[to]) continue;
        fijo.add(id); if (!out[to].includes(id)) move(id, to);
    }
    const orden = tiers.map((_, i) => i).filter((i) => goal[i] > 0).sort((a, b) => hondura(tiers, a) - hondura(tiers, b) || a - b);
    for (const i of orden) {
        const libres = (l: string[]) => l.filter((id) => !fijo.has(id)).sort((a, b) => lugar(a).n - lugar(b).n || a.localeCompare(b));
        // Sobra uno: se va el peor de los que ya jugaban ahí. El que ascendió en la cancha conserva el ascenso mientras quede otro.
        while (out[i].length > goal[i]) {
            const l = libres(out[i]), id = l.filter((x) => lugar(x).i === i).at(-1) ?? l.at(-1), to = kids(i).sort((a, b) => (out[a].length - goal[a]) - (out[b].length - goal[b]) || a - b)[0]; if (!id || to === undefined) break; move(id, to);
        }
        // Falta uno: se salva el mejor de los que bajaban y, si no hay, sube el mejor de abajo.
        while (out[i].length < goal[i]) {
            const l = libres(kids(i).flatMap((k) => out[k])), id = l.find((x) => lugar(x).i === i) ?? l[0]; if (!id) break; move(id, i);
        }
    }
    return { divs: out, casa };
}

/** Una división de un formato hecho: cuántos clubes tiene, cómo se juega y cuántos suben de ella. */
export interface Piso { id: string; name: string; n: number; fmt: Molde; swap: number; ac: number }
/** Las divisiones de una liga, de arriba para abajo, sin las ramas. */
export function pisosDe(sport: Sport, id: string): Piso[] {
    const l = systemOf(sport, id), out: Piso[] = []; let at = l.find((q) => !q.up);
    while (at) { const q = at; out.push({ id: q.id, name: q.name, n: q.clubs.length, fmt: moldeDe(q.fmt), swap: q.up ? q.swap : 0, ac: q.up ? q.ac ?? 0 : 0 }); at = l.find((x) => x.up === q.id); }
    return out;
}
/** De qué tamaño queda cada división con ese formato. Los clubes son los que hay: la última se queda con la diferencia. */
export function medidas(hoy: number[], pisos: Piso[]): number[] {
    let left = hoy.reduce((a, b) => a + b, 0);
    return hoy.map((n, i) => { const faltan = hoy.length - 1 - i, k = !faltan ? left : Math.max(LEAST, Math.min(pisos[i]?.n ?? n, caben({ conf: (pisos[i]?.fmt.conf ?? 0) > 1 ? { names: [], of: [], cross: 0 } : null }), left - LEAST * faltan)); left -= k; return k; });
}
/** El cambio que hay que guardar en la división `k` de una liga para que se juegue como ese piso. */
export function edicion(q: { sport: Sport; league: string; ids: string[]; size: number; antes: number; piso: Piso; /** Cuántos clubes tiene la de arriba y cómo es el piso de abajo, si se cambian los ascensos. */ arriba?: number; abajo?: { n: number; piso: Piso }; cups?: Fmt['cups'] }): Edit {
    const { piso: p, size } = q, f = conMolde(q.sport, p.fmt, q.ids, size) ?? {}, top = q.arriba === undefined && !leagueById(q.sport, q.league)?.up, cambio = (x: Piso, a: number, b: number) => { const most = cambian(a, b), ac = Math.min(x.ac, most); return { ac, swap: Math.min(x.swap, most - ac) }; };
    const up = q.arriba === undefined ? null : cambio(p, q.arriba, size), down = q.abajo ? cambio(q.abajo.piso, size, q.abajo.n) : null;
    const fmt: Fmt = { laps: f.laps ?? 2, cut: f.cut ?? (top && size >= 6 ? 4 : 0), dos: !!f.dos, conf: f.conf ?? null, ko: f.ko ?? null, cruce: null, sube: f.sube ?? null, bonus: f.bonus ?? 'cuatro', ...(f.mas ? { mas: f.mas } : {}), ...(f.top ? { top: f.top } : {}), ...(q.cups ? { cups: q.cups } : {}) };
    return { league: q.league, nuevo: true, fmt, add: [], out: [], ...(size !== q.antes ? { size } : {}), ...(up ? { up: up.swap, ...(up.ac ? { acUp: up.ac } : {}) } : {}), ...(down ? { down: down.swap, ...(down.ac ? { acDown: down.ac } : {}) } : {}) };
}
