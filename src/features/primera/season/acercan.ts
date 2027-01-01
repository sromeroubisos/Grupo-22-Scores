/*
 * El club amateur, en el Modo carrera: nadie tiene precio. Cada tres partidos propios se acercan tres y se puede sumar
 * a uno; los juveniles son la base del plantel, el que vino a estudiar llega con fecha, a veces cae uno porque sí y al
 * cerrar el año dejan de venir los que casi no jugaron. Todo sale de la semilla de la temporada, sin mover el azar de
 * la partida: recargar no cambia nada. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { makePlayer, nameOf, ovr, POS_LABEL, POSITIONS, STARTERS, type Player, type Pos } from '../data/model.ts';
import { price } from './carta.ts';
import { careerOf, copy, legendOf, levelOf, ME, needs, rivalLevel, rounds, taken, drop, type Career } from './club.ts';
import { ovrGrow, RISE_AGE, SUBEN, type Kid } from './inferiores.ts';
import { isIdol, remember, rename, worth, type Bio } from './legacy.ts';

export type Tipo = 'juega' | 'amigo' | 'pibe';
/** Lo que se sabe de uno que se acercó. */
export interface Viene { k: Tipo; /** Por qué, en una frase. */ why: string; /** Partidos que pide. */ n?: number; /** Años que se queda a estudiar, con este. */ est?: number; /** De qué ciudad vino. */ de?: string }
export interface Am {
    /** Partidos propios jugados en el año. */ pj: number; /** Cuántas tandas hubo. */ t: number; /** Cuántos se sumaron. */ got: number;
    /** Los que están ahora, por id; los jugadores van en `market`. */ who: Record<string, Viene>;
    /** Quién recomienda al próximo amigo. */ rec?: string;
    /** Cuántos juveniles suben al cerrar el año y a cuántos se subió a mano. */ up: number; mano: number;
    /** Después de qué partido cae uno porque sí, y después de cuál avisa alguien que se va. */ cae?: number; vida?: number;
    /** A quiénes se les pidió que sigan. */ siguen: string[];
    /** El primer año con este sistema: se van menos. */ nuevo?: true;
    /** Lo último que pasó en el club. */ aviso?: string; /** La tanda ya se miró. */ vista?: true;
}
/** Lo que cambió al cerrar un año amateur, para contarlo al empezar el otro. */
export interface Cierre { suben: string[]; quedan: string[]; vuelven: string[]; dejan: string[]; promesa: string[]; vida: string[]; /** Los que pasaron a una liga profesional. */ pro?: string[] }

export const CADA = 3, ALTAS = 3, PROMESAS = 2, SALVAR = 2, SUBIR = SUBEN;
/** Hasta cuántos se suma gente, hasta cuántos cae uno solo y cuántos quedan al cerrar el año. */
export const tope = (c: Pick<Career, 'sport'>) => (c.sport === 'rugby' ? { sumar: 41, cae: 44, queda: 36 } : { sumar: 32, cae: 35, queda: 26 });
const lot = (c: Career, key: string): Rng => createRng(hashSeed(`amateur:${c.open?.seed ?? c.season}:${key}`));
export const vacio = (): Am => ({ pj: 0, t: 0, got: 0, who: {}, up: 3, mano: 0, siguen: [] });

const MUDANZA = ['Se mudó a la zona.', 'Consiguió trabajo cerca.', 'Vuelve al club de su infancia.', 'Busca un club donde jugar seguido.'];
const CIUDADES = ['Salta', 'Neuquén', 'Posadas', 'Bahía Blanca', 'San Juan', 'Paraná', 'Corrientes', 'Comodoro Rivadavia', 'Resistencia', 'Río Cuarto', 'San Luis', 'Formosa'];
const PORQUE = ['Se mudó a tres cuadras.', 'Vino a buscar al primo y se quedó a entrenar.', 'Se peleó con el horario de su club.', 'Hacía dos años que no jugaba.', 'Pasó a saludar y ya tiene camiseta.', 'Le quedaba de paso del trabajo.', 'Quería volver a divertirse.', 'Su hermano juega en las inferiores.', 'Conoció el club en un tercer tiempo.', 'Llegó con los botines puestos.'];

/** Los partidos de liga propios que faltan en esta etapa del año. */
export const faltan = (c: Career): number => { const all = rounds(c); return c.closed ? 0 : c.cal.slice(c.day).filter((d) => d.k === 'liga' && all[d.n]?.some((q) => q.includes(ME))).length; };
/** Lo que mejora a los que se acercan: el centro de entrenamiento y el ojeador. */
const tira = (c: Career) => Math.min(2, (c.fac.entrenamiento - 1) * 0.5) + c.staff.ojeador * 0.7;
/** A la altura de quién llega la gente: la del club. En una liga que le queda grande no se le acercan los de los rivales; en una que le queda chica, los de esa liga. */
const altura = (c: Career) => Math.min(rivalLevel(c), levelOf(c, ME));
/** El puesto que se quedó sin suplentes, si hay alguno: el más urgente. */
function corto(c: Career): Pos | undefined { const n = (q: Pos) => c.squad.filter((p) => p.pos === q).length - needs(c, q); return POSITIONS[c.sport].filter((q) => n(q) <= 0).sort((a, b) => n(a) - n(b) || a.localeCompare(b))[0]; }
/** Los tres puestos de una tanda. Van en rueda: hasta que no pasaron todos no se repite ninguno. Si uno se quedó sin suplentes, entra primero. */
export function puestosDe(c: Career, t: number): Pos[] {
    const all = POSITIONS[c.sport], rueda = (n: number) => { const rng = lot(c, `puestos:${n}`), l = all.slice(); for (let i = l.length - 1; i > 0; i--) { const j = rng.int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const out: Pos[] = []; for (let i = t * 3; out.length < 3; i++) { const q = rueda(Math.floor(i / all.length))[i % all.length]; if (!out.includes(q)) out.push(q); }
    const falta = corto(c); return falta ? [falta, ...out.filter((q) => q !== falta)].slice(0, 3) : out;
}
function uno(c: Career, rng: Rng, pos: Pos, level: number, age: number, names: ReturnType<typeof taken>): Player {
    const land = c.real!.land, p = makePlayer(rng, `yo-${c.nextId++}`, pos, level, c.gender, age, land); if (land !== 'ARG') p.from = land;
    return rename(rng, p, c.gender, names.lasts, names.fulls);
}
/** Los inventados del plantel: solo a ellos se los nombra como amigos. */
const propios = (c: Career) => c.squad.filter((p) => /^(yo|inf)-/.test(p.id) && !/^yo-m/.test(p.id));
export const promesas = (c: Career) => c.squad.filter((p) => c.files[p.id]?.prom);

/** Se acercan tres: el que quiere jugar, el amigo y el que vino a estudiar. */
export function tanda(c: Career): void {
    const am = c.am!, rng = lot(c, `tanda:${am.t}`), base = altura(c), plus = tira(c) / 2, at = puestosDe(c, am.t++), names = (c.market = [], taken(c)), left = faltan(c), f = c.gender === 'f';
    am.who = {}; delete am.vista;
    const spot = () => at.shift()!, add = (p: Player, v: Viene) => { c.market.push(p); am.who[p.id] = v; };
    const amigo = (rec: boolean) => {
        const by = rec ? am.rec : propios(c).length ? nameOf(rng.pick(propios(c))) : undefined; if (rec) delete am.rec;
        add(uno(c, rng, spot(), base + rng.float(-4, 0) + plus + (rec && by ? 2 : 0), rng.int(20, 30), names), { k: 'amigo', why: rec && by ? `Viene de parte de ${by}.` : by ? (f ? `Amiga de ${by}.` : `Amigo de ${by}.`) : f ? 'La trae una compañera.' : 'Lo trae un compañero.' });
    };
    // Con pocos partidos por delante no se puede prometer nada.
    if (left >= 4 || c.real?.noa?.stage === 1) add(uno(c, rng, spot(), base + rng.float(1, 4) + plus, rng.int(22, 31), names), { k: 'juega', why: rng.pick(MUDANZA), n: Math.max(2, Math.min(6, Math.round(left / 3))) }); else amigo(false);
    amigo(!!am.rec);
    const p = uno(c, rng, spot(), base + rng.float(-6, -2) + plus, rng.int(RISE_AGE, 21), names), de = c.real!.land === 'ARG' ? rng.pick(CIUDADES) : undefined;
    p.pot = Math.min(97, ovr(p) + rng.int(8, 14)); add(p, { k: 'pibe', why: de ? `Vino de ${de} a estudiar.` : 'Vino de otra ciudad a estudiar.', est: rng.int(2, 3), ...(de ? { de } : {}) });
}
/** Empieza un año amateur. `nuevo`: el anterior no lo era. */
export function abrir(c: Career, nuevo: boolean): void {
    const rng = lot(c, 'año'), n = faltan(c), am = (c.am = { ...vacio(), ...(c.am?.rec ? { rec: c.am.rec } : {}), ...(nuevo ? { nuevo: true as const } : {}) });
    for (const b of Object.values(c.files)) delete b.fuera;
    am.up = rng.weighted([2, 3, 4], (v) => (v === 3 ? 2 : 1));
    if (rng.chance(0.6)) am.cae = rng.int(Math.max(1, Math.ceil(n / 4)), Math.max(1, Math.floor((n * 3) / 4)));
    // Si alguien se recibe este año no se anuncia otra salida.
    if (rng.chance(0.5) && !c.squad.some((p) => c.files[p.id]?.est === c.season)) am.vida = rng.int(Math.max(1, Math.ceil(n / 3)), Math.max(1, Math.floor((n * 5) / 6)));
    tanda(c);
}
/** Por qué no se puede sumar a uno, o null. */
export function sumarBlock(c: Career, id: string): string | null {
    const v = c.am?.who[id];
    return !v ? 'Ya no está' : c.closed ? 'Terminó la temporada' : c.am!.got >= ALTAS ? `Ya sumaste ${ALTAS} este año` : c.squad.length >= tope(c).sumar ? 'Plantel completo' : v.k === 'juega' && promesas(c).length >= PROMESAS ? `Ya tenés ${PROMESAS} promesas` : null;
}
/** El que llegó sin pagar no se revende caro si el club pasa a ser profesional. */
export const gratis = (p: Player): Pick<Bio, 'cap' | 'hold'> => ({ cap: Math.max(5, Math.round(price(p) * 0.1)), hold: 40 });
const entra = (c: Career, p: Player, more: Partial<Bio> = {}) => { c.squad.push(p); c.files[p.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + 3, ...gratis(p), ...more }; };
export function sumarse(prev: Career, id: string): Career {
    if (sumarBlock(prev, id)) return prev;
    const c = copy(prev), am = c.am!, v = am.who[id], p = c.market.find((q) => q.id === id)!;
    entra(c, p, { ...(v.n ? { prom: { n: v.n, v: 0 } } : {}), ...(v.est ? { est: c.season + v.est - 1 } : {}), ...(v.de ? { de: v.de } : {}) });
    c.market = []; am.who = {}; am.got++; am.vista = true;
    return c;
}
/** Cuántos partidos propios faltan para que se acerquen otros. */
export const proxima = (c: Career) => CADA - ((c.am?.pj ?? 0) % CADA);

/** Lo que jugó en el año, en partidos enteros, y si alcanza a un tercio de los que pudo. */
const jugo = (c: Career, p: Player) => (p.min ?? p.pj) >= (c.am!.pj - (c.files[p.id]?.fuera ?? 0)) / 3;
/** Lo que pasa en el club después de cada partido propio. `antes`: quiénes no podían jugar. */
export function despues(c: Career, mins: Record<string, number>, antes: Set<string>, stages: boolean): void {
    const am = c.am!; am.pj++;
    let aviso = '', peso = 0; const di = (n: number, t: string) => { c.news.push(t); if (n > peso) { peso = n; aviso = t; } };
    const left = faltan(c);
    for (const p of c.squad) {
        const b = c.files[p.id]; if (!b) continue;
        const share = mins[p.id] ?? 0, q = b.prom;
        if (antes.has(p.id)) b.fuera = (b.fuera ?? 0) + 1;
        if (q) {
            if (share >= 0.5) q.v++; else if (antes.has(p.id)) q.n--;
            if (q.v >= q.n) { delete b.prom; am.rec = nameOf(p); di(2, c.gender === 'f' ? `${nameOf(p)} ya es una más del club. Va a traer a alguien.` : `${nameOf(p)} ya es uno más del club. Va a traer a alguien.`); }
            else if (!q.av && !stages && q.n - q.v >= left && left > 0) { q.av = true; di(9, `${nameOf(p)} necesita jugar ${Math.min(left, q.n - q.v)} de los ${left} partidos que quedan. Si no, se va a fin de año.`); }
        }
        if (b.est === c.season && left === 4 && !stages) di(6, `${nameOf(p)} termina la carrera a fin de año. Si juega seguido, es más fácil que se quede.`);
        if (share > 0 && p.id.startsWith('inf-') && !b.pj && p.pj === 1) di(5, p.id.startsWith('inf-pl-') ? `Debutó ${nameOf(p)}, de las inferiores del club.` : `Debutó ${nameOf(p)}, de los juveniles del club.`);
    }
    if (am.cae === am.pj && c.squad.length < tope(c).cae) {
        const rng = lot(c, 'cae'), names = taken(c), pos = corto(c) ?? rng.pick(POSITIONS[c.sport]), p = uno(c, rng, pos, altura(c) + (rng.chance(0.1) ? rng.float(3, 5) : rng.float(-5, 2)), rng.int(20, 31), names);
        entra(c, p); di(8, `Cayó ${nameOf(p)} de otro club: ${POS_LABEL[p.pos].toLowerCase()}, ${p.age} años. ${rng.pick(PORQUE)}`);
    }
    if (am.pj % CADA === 0) tanda(c);
    if (aviso) am.aviso = aviso; else delete am.aviso;
}
/** Cada cuatro fechas, uno de los juveniles pega el estirón. */
export function estiron(c: Career): void {
    const l = (c.inf?.kids ?? []).filter((k) => ovr(k) < k.pot).sort((a, b) => a.id.localeCompare(b.id)); if (!l.length) return;
    const k = lot(c, `estiron:${c.day}`).pick(l); ovrGrow(k); const t = `${nameOf(k)} pegó el estirón en los juveniles.`;
    c.news.push(t); if (!c.am!.aviso) c.am!.aviso = t;
}
/** Quién avisa que se va por estudio, trabajo o un llamado. */
export function seIria(c: Career): Player | null {
    const l = c.squad.filter((p, i) => i < STARTERS[c.sport] + 8 && p.age >= 20 && p.age <= 30 && !p.inj && !p.sel && !p.esp && suelto(c, p)).sort((a, b) => a.id.localeCompare(b.id));
    return l.length ? lot(c, 'vida').pick(l) : null;
}
export const VIDA = ['vida-estudio', 'vida-trabajo', 'vida-llamado'];
export const cualVida = (c: Career) => lot(c, 'vida-cual').pick(VIDA);
/** Ni ídolo ni atado a otra cosa. */
const suelto = (c: Career, p: Player) => { const b = c.files[p.id]; return !!b && !b.prom && !b.est && !b.fin && !isIdol(careerOf(c, p)); };

/** Los que dejan de venir al cerrar el año: los que casi no jugaron, sin dejar corto un puesto. Los que se pidió que sigan van marcados. */
export function dejan(c: Career): Player[] {
    const am = c.am; if (!am || !c.closed) return [];
    const se = c.squad.filter((p) => { const b = c.files[p.id]; return b?.prom || b?.fin; }), suben = quienesSuben(c).length, out: Player[] = [];
    const l = c.squad.filter((p) => p.age >= 23 && !p.inj && !p.sel && !p.esp && suelto(c, p) && !jugo(c, p) && c.season - (c.files[p.id].since ?? 0) >= 2).sort((a, b) => (a.min ?? a.pj) - (b.min ?? b.pj) || b.age - a.age || a.id.localeCompare(b.id));
    for (const p of l) {
        if (out.length >= (am.nuevo ? 4 : 6) || c.squad.length - se.length - out.length + suben <= tope(c).queda) break;
        if (c.squad.filter((q) => q.pos === p.pos && !out.includes(q) && !se.includes(q)).length - 1 < Math.max(2, needs(c, p.pos))) continue;
        out.push(p);
    }
    return out;
}
export function queSiga(prev: Career, id: string): Career {
    const am = prev.am; if (!am || !prev.closed) return prev;
    const on = am.siguen.includes(id); if (!on && (am.siguen.length >= SALVAR || !dejan(prev).some((p) => p.id === id))) return prev;
    return { ...prev, am: { ...am, siguen: on ? am.siguen.filter((q) => q !== id) : [...am.siguen, id] } };
}
/** Cuántos suben al cerrar, descontados los que se subió a mano. */
export const cuantosSuben = (c: Career) => (c.am ? Math.max(1, c.am.up - c.am.mano) : 0);
/** Si un juvenil está para subir. El de 21 sube igual. */
export const listo = (c: Career) => { const lv = rivalLevel(c) - 9; return (k: Pick<Kid, 'age' | 'sk' | 'pos'>) => k.age >= RISE_AGE && (k.age >= 21 || ovr(k as Player) >= lv); };
const quienesSuben = (c: Career) => (c.inf?.kids ?? []).filter((k) => k.age >= RISE_AGE - 1).slice(0, cuantosSuben(c));

/** Uno deja el club sin ir a otro de la liga. */
export function seVa(c: Career, p: Player): void {
    const l = legendOf(c, p, 'libre'); if (worth(l)) c.legends = remember(c.legends, l);
    drop(c, c.squad.findIndex((q) => q.id === p.id)); delete c.files[p.id];
}
/** Las salidas de un año amateur que terminó. `c` ya está en la temporada nueva y `prev` es la que se cerró. */
export function salidas(prev: Career, c: Career): Cierre {
    const o: Cierre = { suben: [], quedan: [], vuelven: [], dejan: [], promesa: [], vida: [] }, rng = lot(prev, 'cierre'), fuera = dejan(prev).filter((p) => !prev.am!.siguen.includes(p.id));
    for (const was of prev.squad.slice().sort((a, b) => a.id.localeCompare(b.id))) {
        const p = c.squad.find((q) => q.id === was.id), b = p && c.files[p.id]; if (!p || !b) continue;
        const name = nameOf(p);
        if (b.fin) { seVa(c, p); o.vida.push(name); }
        else if (b.prom) { seVa(c, p); o.promesa.push(name); }
        else if (b.est !== undefined && b.est <= prev.season) { if (rng.chance(jugo(prev, was) ? 0.7 : 0.35)) { delete b.est; o.quedan.push(name); } else { seVa(c, p); o.vuelven.push(name); } }
    }
    for (const q of fuera) { const p = c.squad.find((x) => x.id === q.id); if (p) { seVa(c, p); o.dejan.push(nameOf(p)); } }
    return o;
}
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v), txt = (v: unknown) => typeof v === 'string' && v.length < 300, opt = (v: unknown, f: (q: unknown) => boolean) => v === undefined || f(v), textos = (v: unknown) => Array.isArray(v) && v.length < 60 && v.every(txt);
/** Si viene bien en una copia de seguridad. */
export function soundAm(c: Career): boolean {
    const a = c.am, q = c.cierre;
    if (![c.pago, c.modo].every((v) => v === undefined || v === 'am' || v === 'pro')) return false;
    if (q !== undefined && !(q && [q.suben, q.quedan, q.vuelven, q.dejan, q.promesa, q.vida, q.pro ?? []].every(textos))) return false;
    if (!Object.values(c.files).every((b) => [b.est, b.fuera].every((v) => opt(v, num)) && opt(b.de, txt) && (!b.prom || (num(b.prom.n) && num(b.prom.v))))) return false;
    return a === undefined || !!(a && c.real && [a.pj, a.t, a.got, a.up, a.mano].every(num) && [a.cae, a.vida].every((v) => opt(v, num)) && [a.rec, a.aviso].every((v) => opt(v, txt)) && textos(a.siguen) && a.who && Object.entries(a.who).every(([id, v]) => c.market.some((p) => p.id === id) && ['juega', 'amigo', 'pibe'].includes(v?.k) && txt(v.why) && [v.n, v.est].every((x) => opt(x, num)) && opt(v.de, txt)));
}
