/*
 * La copia de seguridad de un club: un texto que se guarda en un archivo o se copia, y que se revisa entero antes
 * de aceptarlo. Sin servidor. Puro: la pantalla se ocupa del archivo y del portapapeles.
 */
import { soundMemoria } from './pica.ts';
import { GRUPOS, LEVELS, PER } from './grupos.ts';
import { soundFig } from './figura.ts';
import { hashSeed } from '../../career/engine/random.ts';
import { POSITIONS, SKILL_KEYS, STARTERS, type Sport } from '../data/model.ts';
import { shapeOf } from '../data/regions.ts';
import { soundYouth } from './inferiores.ts';
import type { Bio } from './legacy.ts';
import { soundPrest } from './prestamos.ts';
import { soundFoto } from './fotos.ts';
import { soundCups, soundYear } from './memory.ts';
import { soundPalmares } from './palmares.ts';
import { soundReglas } from '../data/reglas.ts';
import { soundSiete } from './siete.ts';
import { soundFirma } from './firma.ts';
import { soundRk } from './ligas.ts';
import { soundVistos } from './velo.ts';
import { soundVidas } from './vida.ts';
import { soundAlbum } from './album.ts';
import { suena } from './mejoras.ts';
import { sana } from './cuenta.ts';
import { soundEyes } from './ojeo.ts';
import { soundManager } from './jefatura.ts';
import { soundAm } from './acercan.ts';
import { EVEN_VERSION, leagueOf, ME, migrateCareer, minSquad, nextMatch, roof, standings, teamFor, trophies, type Career } from './club.ts';
import type { Conf } from '../data/eras.ts';
import { COPAS, type Fmt, type SharedCup } from '../data/leagues.ts';
import type { Comun } from './comun.ts';
import type { Edit } from './real.ts';
import { TURNOS } from './comun.ts';

/** Cambia si cambia el formato del texto. La carrera de adentro tiene su propia versión. */
const HEAD = 'G22CLUB1', MAX = 3_000_000;
export type Unpacked = { ok: true; career: Career } | { ok: false; why: string };

const toText = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); };
const toBytes = (t: string) => Uint8Array.from(atob(t), (q) => q.charCodeAt(0));
export function packCareer(c: Career): string {
    const body = toText(new TextEncoder().encode(JSON.stringify(c)));
    return `${HEAD}.${c.sport}.${hashSeed(body).toString(36)}.${body}`;
}
export function unpackCareer(text: string, sport: Sport): Unpacked {
    const no = (why: string): Unpacked => ({ ok: false, why });
    const t = text.replace(/\s+/g, '');
    if (!t) return no('No hay nada para importar.');
    if (t.length > MAX) return no('El archivo es demasiado grande para ser una copia del club.');
    const [head, from, sum, body] = t.split('.');
    if (!/^G22CLUB\d+$/.test(head)) return no('Eso no es una copia de Mi Club.');
    if (head !== HEAD) return no('La copia es de una versión más nueva del juego. Actualizá la página y probá de nuevo.');
    if (from !== sport) return no(from === 'rugby' || from === 'hockey' ? `Esa copia es de Primera ${from === 'rugby' ? 'Rugby' : 'Hockey'}. Importala desde ese juego.` : 'Eso no es una copia de Mi Club.');
    if (!body || hashSeed(body).toString(36) !== sum) return no('La copia está incompleta o cambiada. Volvé a copiarla entera.');
    try {
        const raw = JSON.parse(new TextDecoder().decode(toBytes(body))) as Career;
        if (typeof raw?.v === 'number' && raw.v > EVEN_VERSION) return no('La copia es de una versión más nueva del juego. Actualizá la página y probá de nuevo.');
        const c = migrateCareer(raw);
        return c && c.sport === sport && sound(c) ? { ok: true, career: c } : no('La copia no se puede abrir: le faltan datos.');
    } catch { return no('La copia no se puede abrir: le faltan datos.'); }
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown): v is string => typeof v === 'string' && v.length < 200;
const ids = (v: unknown): v is string[] => Array.isArray(v) && v.every(str);
const ajenosOk = (v: unknown): boolean => v === undefined || (!!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((q) => ids(q?.add) && ids(q?.out)));
/** El formato de una división: las conferencias y los playoffs cruzados tienen que estar enteros. */
const soundConf = (q: Conf | null | undefined) => !q || (ids(q.names) && Array.isArray(q.of) && q.of.length === q.names.length && q.of.length > 1 && q.of.every(ids) && num(q.cross) && [undefined, 'general', 'grupos'].includes(q.mode));
const soundShared = (q: SharedCup | null | undefined) => !q || (str(q.name) && ids(q.with) && [q.groups, q.pass, q.laps, q.top].every((v) => v === undefined || num(v)) && (q.por === undefined || (!!q.por && Object.values(q.por).every(num))));
const soundEdit = (e: Edit | undefined) => !e || (str(e.league) && ids(e.add) && ids(e.out) && soundFmt(e.fmt));
const soundFmt = (f: Fmt) => !!f && (f.laps === undefined || num(f.laps)) && (f.cut === undefined || num(f.cut)) && [undefined, true, false].includes(f.dos) && [f.mas, f.top].every((v) => v === undefined || num(v)) && (f.menos === undefined || (!!f.menos && Object.values(f.menos).every(num))) && [undefined, null, 'tabla', 'directo', 'espera'].includes(f.sube) && [undefined, 'cuatro', 'tres'].includes(f.bonus) && soundConf(f.conf) && [undefined, null, 'sorteo', 'cruce', 'conf'].includes(f.ko) && COPAS.every((k) => soundShared(f.cups?.[k])) && (!f.cruce || (str(f.cruce.with) && num(f.cruce.n) && (!f.cruce.far || (str(f.cruce.far.name) && str(f.cruce.far.zone) && ids(f.cruce.far.clubs) && soundConf(f.cruce.far.conf)))));
/** Una copa entre ligas: el cuadro y, si los hay, los grupos. */
const soundCup = (q: Comun | null | undefined) => !q || (Array.isArray(q.pairs) && q.pairs.every(ids) && ids(q.byes) && Array.isArray(q.ko) && q.ko.every(Array.isArray) && (q.out === null || str(q.out)) && (!q.grp || (Array.isArray(q.grp.of) && q.grp.of.length > 1 && q.grp.of.every((g) => ids(g) && g.length > 1) && num(q.grp.pass) && num(q.grp.laps) && Array.isArray(q.grp.results))));
const hex = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
/** Si la carrera está entera: lo que se dibuja y lo que usa la temporada. Lanza o devuelve false si no. */
export function sound(c: Career): boolean {
    const q = c.real?.noa, f = q?.first, grid = (l: unknown) => Array.isArray(l) && l.every(Array.isArray);
    if (q && !((q.stage === 1 || q.stage === 2) && num(q.q) && num(q.b) && c.divs.length === 8 && (q.stage === 1 || (f && grid(f.divs) && f.divs.length === 4 && num(f.div) && Array.isArray(f.results) && grid(f.ko))) && (!q.re || (Array.isArray(q.re.ids) && Array.isArray(q.re.results))))) return false;
    const nums = [c.rng, c.season, c.credits, c.points, c.div, c.day, c.nextId, c.fans, c.trust, c.signed, c.weeks];
    const lists = [c.squad, c.divs, c.cont, c.results, c.cal, c.market, c.history, c.news, c.offers, c.goals, c.asked, c.legends, c.byes, c.ex, c.party, c.threads, c.recent, c.cup?.pairs, c.cup?.results];
    if (!nums.every(num) || !lists.every(Array.isArray) || !(c.gender === 'f' || c.gender === 'm')) return false;
    const y = c.you;
    if (!str(y?.name) || !str(y.short) || !hex(y.kit?.a) || !hex(y.kit?.b) || !hex(y.kit?.shorts) || y.id !== ME) return false;
    if (c.inf !== undefined && (!soundYouth(c.inf) || [...c.inf.kids, ...(c.inf.abajo ?? []).map((q) => q.p)].some((k) => c.squad.some((p) => p.id === k.id)))) return false;
    const people = [...c.squad, ...c.market, ...c.ex.map((q) => q.p), ...(c.inf?.kids ?? []), ...(c.inf?.abajo ?? []).map((q) => q.p), ...(c.riv?.p ?? []), ...(Array.isArray(c.tr?.list) ? c.tr.list.map((q) => q.p) : [])];
    if (!people.every((p) => str(p.id) && str(p.first) && str(p.last) && (p.aka === undefined || (Array.isArray(p.aka) && p.aka.length === 2 && p.aka.every(str))) && num(p.age) && num(p.pot) && num(p.energy) && num(p.inj) && hex(p.look?.skin) && hex(p.look?.hair) && SKILL_KEYS.every((k) => num(p.sk?.[k]) && p.sk[k] >= 0 && p.sk[k] <= roof(c)))) return false;
    const lugar = (q: unknown) => q === undefined || q === null || (POSITIONS[c.sport] as unknown[]).includes(q);
    if (!c.squad.every((p) => lugar(p.pos2) && lugar(p.pos3) && (p.ap === undefined || (!!p.ap && (POSITIONS[c.sport] as unknown[]).includes(p.ap.pos) && num(p.ap.n))))) return false;
    if (c.squad.length < Math.min(minSquad(c.sport), STARTERS[c.sport]) || new Set(c.squad.map((p) => p.id)).size !== c.squad.length) return false;
    if (!c.squad.every((p) => { const b = c.files?.[p.id]; return b && soundPrest(b.pr) && soundFirma(b) && soundSiete(b) && num(b.end) && num(b.yrs) && num(b.pj) && num(b.g); })) return false;
    const bios: (Pick<Bio, 'yr' | 'st' | 'ul'> | undefined)[] = [...Object.values(c.files), ...c.ex.map((q) => q.bio), ...(Array.isArray(c.tr?.list) ? c.tr.list.map((q) => q.bio) : [])];
    if (!bios.every((b) => !b || (sana(b.yr) && sana(b.st) && sana(b.ul)))) return false;
    if (![c.fac, c.staff, c.works, c.run, c.week].every((o) => o && Object.values(o).every((v) => num(v) || typeof v === 'boolean'))) return false;
    if (!soundManager(c.dt)) return false;
    if (!soundVidas(c.vidas) || !soundMemoria(c.memo) || (c.prensa !== undefined && !Number.isFinite(c.prensa)) || (c.promete !== undefined && c.promete !== 1)) return false;
    if (!soundPalmares(c.palm) || !soundCups(c.done) || !soundCups(c.tell) || (c.seen !== undefined && !str(c.seen)) || ![...c.history, ...(c.closed ? [c.closed] : [])].every((h) => soundYear(h.rec) && soundFoto(h.foto))) return false;
    if (c.cup.seeds !== undefined && !ids(c.cup.seeds)) return false;
    if (c.guests !== undefined && !(Array.isArray(c.guests) && c.guests.every((q) => str(q?.id) && str(q.name) && str(q.short) && num(q.level) && hex(q.kit?.a) && hex(q.kit?.b) && hex(q.kit?.shorts)))) return false;
    if ((c.dev !== undefined && !(num(c.dev) && Array.isArray(c.divs[c.dev]))) || (c.devIn !== undefined && !(Array.isArray(c.devIn) && c.devIn.every(str)))) return false;
    if (c.reg !== undefined && !(num(c.reg) && num(c.zona) && c.zona >= 0 && c.zona < GRUPOS.length && Array.from({ length: LEVELS }, (_, k) => c.divs[c.reg! + k]).every((l) => Array.isArray(l) && l.length === GRUPOS.length * PER))) return false;
    if ((c.regIn !== undefined && !num(c.regIn)) || (c.asc && !(grid(c.asc.pairs) && Array.isArray(c.asc.byes) && grid(c.asc.ko)))) return false;
    if (c.real?.cups !== undefined && !(Array.isArray(c.real.cups) && c.real.cups.every((q) => str(q?.name) && Array.isArray(q.in) && Array.isArray(q.far)))) return false;
    if (c.mundo !== undefined && !(c.mundo && Object.values(c.mundo).every((l) => grid(l) && l!.flat().every(str)))) return false;
    if (c.ico !== undefined && !(c.ico && num(c.ico.n) && (c.ico.r === undefined || (Array.isArray(c.ico.r) && c.ico.r.length === 2 && c.ico.r.every(num))) && (c.ico.got === undefined || str(c.ico.got)))) return false;
    if (!soundEyes(c.eyes) || !c.results.every((r) => [r.nu, r.nr].every((t) => t === undefined || ((t?.s === 0 || t?.s === 1) && Array.isArray(t.l) && t.l.every((q) => Array.isArray(q) && str(q[0]) && q.length > 2 && q.slice(1).every(num)))))) return false;
    if (!soundAm(c)) return false;
    if (!soundVistos(c.vistos)) return false;
    if (c.rkc !== undefined && !(c.rkc && typeof c.rkc === 'object' && !Array.isArray(c.rkc) && Object.values(c.rkc).every(num))) return false;
    if (!soundRk(c.rk) || (c.vienen !== undefined && !(c.vienen && typeof c.vienen === 'object' && !Array.isArray(c.vienen) && Object.values(c.vienen).every(str)))) return false;
    if ([c.nav, c.anio].some((v) => v !== undefined && !num(v)) || !soundFig(c.fig) || !soundAlbum(c.album)) return false;
    if ((c.par !== undefined && c.par !== true) || (c.due !== undefined && !num(c.due))) return false;
    if ((c.vara !== undefined && c.vara !== 2) || (c.ut?.mej !== undefined && !(Array.isArray(c.ut.mej) && c.ut.mej.every(suena)))) return false;
    if ((c.even !== undefined && c.even !== true) || (c.near !== undefined && !(c.near && Object.values(c.near).every(num)))) return false;
    if (c.gone !== undefined && !(c.gone && Object.values(c.gone).every((l) => Array.isArray(l) && l.every(str)))) return false;
    if (!TURNOS.every((k) => soundCup(c[k])) || !(c.real?.cups ?? []).every((q) => str(q.name) && ids(q.in) && ids(q.far)) || !(c.real?.order === undefined || Object.values(c.real.order).every(ids))) return false;
    if (!soundReglas(c.real?.reglas)) return false;
    const real = c.real; if (c.nombres !== undefined && !(c.nombres && typeof c.nombres === 'object' && !Array.isArray(c.nombres) && Object.values(c.nombres).every(str))) return false;
    if (real && !(Array.isArray(real.tiers) && real.tiers.length === c.divs.length && real.tiers.every((t) => str(t.name) && num(t.up) && num(t.swap) && num(t.rank)) && (real.cut === undefined || num(real.cut)) && (real.fmt === undefined || Object.values(real.fmt).every(soundFmt)) && real.home && str(real.zone) && str(real.land) && soundEdit(real.edit) && (real.destinos === undefined || (!!real.destinos && Object.values(real.destinos).every(str))) && ajenosOk(real.ajenos) && ajenosOk(real.ajenosVa) && (real.otras === undefined || (!!real.otras && Object.values(real.otras).every(soundEdit))) && (real.fijos === undefined || (!!real.fijos && num(real.fijos.lib) && num(real.fijos.sud))))) return false;
    if (c.ut && !(Array.isArray(c.ut.album) && c.ut.own && Object.values(c.ut.own).every(num) && num(c.ut.bought) && (!c.ut.open || Array.isArray(c.ut.open.cards)))) return false;
    const tr = c.tr, sale = (q: { id: string; price: number } | null | undefined) => !q || (str(q.id) && num(q.price));
    if (tr !== undefined && !(tr && Array.isArray(tr.list) && sale(tr.buy) && (tr.pujas === undefined || (Array.isArray(tr.pujas) && tr.pujas.every((q) => q && typeof q.id === 'string' && [q.price, q.m].every((v) => num(v) && v > 0) && typeof q.name === 'string'))) && tr.list.every((q) => sale(q.net) && (!q.net || num(q.net.hours)) && (!q.bio || [q.bio.end, q.bio.yrs, q.bio.pj, q.bio.g].every(num))) && new Set([...c.squad, ...tr.list.map((q) => q.p)].map((p) => p.id)).size === c.squad.length + tr.list.length)) return false;
    const size = leagueOf(c)?.length;
    if (!leagueOf(c)?.includes(ME) || (real ? size < 3 || size > 40 : size !== 10 && size !== shapeOf(c.sport, c.gender, c.region ?? 'ar')?.size)) return false;
    if ((c.region !== undefined && !shapeOf(c.sport, c.gender, c.region)) || (c.top !== undefined && !num(c.top))) return false;
    // La prueba final: que arme la tabla, el próximo partido y los dos equipos.
    standings(c); trophies(c); const n = nextMatch(c);
    return !n || [n.h, n.a].every((id) => teamFor(c, id).players.length >= STARTERS[c.sport]);
}
