/*
 * El joker médico, en el Modo carrera: cuando uno del plantel se lesiona por más de cinco fechas, se puede traer a otro
 * de su puesto hasta que vuelva, aunque el mercado esté cerrado y el plantel completo. Viene de una o dos divisiones más
 * abajo, del mismo país. Es un préstamo atado a esa lesión: cuando el lesionado vuelve, él también. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { LEAGUES, type RealLeague } from '../data/leagues.ts';
import { CLUBS, findClub, nameOf, ovr, type Player } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { clubOf, copy, ME, teamFor, type Career } from './club.ts';
import { fresh } from './packs.ts';
import { cargo } from './prestamos.ts';
import { hayVentanas } from './ventanas.ts';

/** Una lesión de más de estas fechas da lugar a un joker. */
export const LARGA = 5;
const CLUBES = [9, 6], OPCIONES = 6;
export interface Opcion { p: Player; club: string; /** Cuántas divisiones más abajo. */ baja: 1 | 2 }
export const jokers = (c: Career): Player[] => c.squad.filter((p) => c.files[p.id]?.pr?.jk);
/** Los lesionados por los que todavía se puede traer a uno. */
export const sinJoker = (c: Career): Player[] => (!hayVentanas(c) || c.closed || c.dt?.fuera ? [] : c.squad.filter((p) => p.inj > 0 && !p.ban && !p.sel && (c.files[p.id]?.les ?? 0) > LARGA && !c.files[p.id].pr && !c.squad.some((q) => c.files[q.id]?.pr?.jk === p.id)));
const pais = (c: Career, id: string) => countryOf(id, findClub(c.sport, id)?.group ?? 'club');
/** Los clubes de una y de dos divisiones más abajo, del mismo país. */
export function deAbajo(c: Career): [string[], string[]] {
    const casa = pais(c, c.from ?? ME), r = c.real, kids = (l: RealLeague[]) => LEAGUES[c.sport].filter((q) => !q.own && q.gender === c.gender && q.up && l.some((x) => x.id === q.up));
    const mios = new Set([...c.divs.flat(), ...c.cont]), limpia = (l: string[]) => [...new Set(l)].filter((id) => id !== ME && id !== c.from && (!r || pais(c, id) === casa)).sort();
    if (!r) return [limpia(c.divs[c.div + 1] ?? []), limpia(c.divs[c.div + 2] ?? [])];
    // Las de la pirámide propia, como están este año; lo que la carrera no juega sale de la lista de ligas.
    const fila = (de: number[]) => r.tiers.flatMap((t, i) => (de.includes(t.up) ? [i] : [])), a = fila([c.div]), b = fila(a), yo = r.tiers[c.div], clubes = (l: RealLeague[]) => l.flatMap((q) => q.clubs).filter((id) => !mios.has(id));
    const ka = kids(LEAGUES[c.sport].filter((q) => q.id === yo.id)).filter((q) => !r.tiers.some((t) => t.id === q.id)), kb = kids([...ka, ...LEAGUES[c.sport].filter((q) => a.some((i) => r.tiers[i].id === q.id))]).filter((q) => !r.tiers.some((t) => t.id === q.id));
    const uno = limpia([...a.flatMap((i) => c.divs[i] ?? []), ...clubes(ka)]), dos = limpia([...b.flatMap((i) => c.divs[i] ?? []), ...clubes(kb)]); if (uno.length || dos.length || yo.up !== -1) return [uno, dos];
    // Una liga de franquicias no tiene nada debajo: se busca en las dos mejores de clubes de su país.
    const nivel = (l: RealLeague) => l.clubs.reduce((v, id) => v + (findClub(c.sport, id)?.level ?? 0), 0) / l.clubs.length, suyas = LEAGUES[c.sport].filter((l) => !l.up && !l.own && !l.fran && !l.zone.startsWith('Universitario') && l.gender === c.gender && l.id !== yo.id && !l.clubs.some((id) => mios.has(id)) && l.clubs.filter((id) => pais(c, id) === casa).length * 2 > l.clubs.length).sort((x, y) => nivel(y) - nivel(x) || x.id.localeCompare(y.id));
    return [limpia(suyas[0]?.clubs ?? []), limpia(suyas[1]?.clubs ?? [])];
}
/** A quiénes se puede traer por ese lesionado: uno por club, de su puesto. La lista es la misma mientras dure la lesión. */
export function opciones(c: Career, id: string): Opcion[] {
    const roto = sinJoker(c).find((q) => q.id === id); if (!roto) return [];
    const rng = createRng(hashSeed(`joker:${c.open?.seed ?? 0}:${c.season}:${id}:${c.files[id].les}`)), ya = new Set(c.squad.map(nameOf));
    const l = deAbajo(c).map((q, i) => q.map((club) => ({ club, at: rng.next() })).sort((a, b) => a.at - b.at || a.club.localeCompare(b.club)).slice(0, CLUBES[i]).flatMap(({ club }): Opcion[] => {
        const p = teamFor(c, club).players.filter((x) => x.pos === roto.pos && x.age >= 18 && !x.esp && !x.leg && !ya.has(nameOf(x))).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id))[0]; return p ? [{ p, club, baja: i ? 2 : 1 }] : [];
    }).sort((a, b) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id)));
    const dos = l[1].slice(0, l[0].length ? 2 : OPCIONES); return [...l[0].slice(0, OPCIONES - dos.length), ...dos].sort((a, b) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id));
}
export const costoJoker = (p: Player) => cargo(p, 1);
export function traerJoker(prev: Career, id: string, club: string): Career {
    const o = opciones(prev, id).find((q) => q.club === club); if (!o || costoJoker(o.p) > prev.credits) return prev;
    const c = copy(prev), was = o.p, q = fresh(was, `yo-${c.nextId++}`), from = was.from ?? countryOf(club, CLUBS[c.sport].find((k) => k.id === club)?.group ?? 'club'), n = `${was.first} ${was.last}`;
    if (from !== 'ARG') q.from = from;
    c.credits -= costoJoker(was); c.squad.push(q); c.files[q.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season, was: ovr(q), pr: { club, n, hasta: c.season, de: ovr(q), jk: id } };
    c.gone = { ...c.gone, [club]: [...(c.gone?.[club] ?? []), n] }; c.ex = c.ex.filter((x) => !(x.club === club && x.p.first === was.first && x.p.last === was.last));
    c.news = [`${nameOf(q)} llega de ${clubOf(c, club).name} como joker médico.`]; return c;
}
