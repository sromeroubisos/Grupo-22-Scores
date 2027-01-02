/*
 * El calendario del año: qué día cae cada fecha, contra quién y cómo salió. Todo se deriva de la partida, así que no se
 * guarda nada. La liga va los sábados y las copas los miércoles. También se puede pasar el tiempo hasta un día. Puro.
 */
import { contiGames, GROUP_DAYS } from './continental.ts';
import { comunGames, groupDays, type Comun, esTurno, TURNOS } from './comun.ts';
import { REPECHAJE } from './mundial.ts';
import { leido, advance, aperturaDe, fechaDe, torneoHoy, autoLineup, contiName, contiStage, cupName, extraName, leagueName, ME, nextMatch, porMundial, rounds, sharedName, simulateMine, type Career, type Played } from './club.ts';
import { DILEMMAS } from './decisions.ts';
import { fixture, winnerOf, type Result } from './league.ts';
import { mails } from './ojeo.ts';

export interface Dia { y: number; /** De 1 a 12. */ m: number; d: number }
export interface Fecha {
    /** El lugar en el calendario de la partida. Negativo en las de la etapa anterior del año. */ i: number; dia: Dia; k: Career['cal'][number]['k']; /** En qué torneo. */ torneo: string; /** Qué fecha o ronda es, si se sabe. */ ronda?: string;
    estado: 'jugada' | 'hoy' | 'falta';
    /** El partido propio, si ya se sabe. */ rival?: string; /** Falta si no quedó anotado dónde se jugó. */ local?: boolean; /** Cómo salió, visto desde el club. */ my?: number; his?: number; como?: 'G' | 'E' | 'P';
    /** Todavía no se sabe con quién, el club no juega ese día, o es de una partida vieja y no quedó anotado. */ libre?: 'definir' | 'libre' | 'perdido';
}

const largo = (y: number, m: number) => [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
/** Qué día de la semana es: 0 es lunes. */
export function semana({ y, m, d }: Dia): number { const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4], a = m < 3 ? y - 1 : y; return (a + Math.floor(a / 4) - Math.floor(a / 100) + Math.floor(a / 400) + t[m - 1] + d + 6) % 7; }
export function sumar(q: Dia, n: number): Dia { let { y, m } = q, d = q.d + n; while (d > largo(y, m)) { d -= largo(y, m); if (++m > 12) { m = 1; y++; } } return { y, m, d }; }
const SABADO = 5, MIERCOLES = 2, ENTRE_SEMANA: string[] = [...TURNOS, 'conti', 'campeones'];
/** El primer día `w` de la semana después de `q`. */
const proximo = (q: Dia, w: number) => sumar(q, ((w - semana(q) + 6) % 7) + 1);

/** Más sábados que estos no entran entre marzo y diciembre. */
const SABADOS = 43;
/** Los días del año, uno por fecha. Arranca en marzo; la segunda etapa del NOA, a mitad de junio. Lo que ya pasó no se mueve si después cambia lo que falta. */
export function dias(c: Pick<Career, 'cal' | 'season' | 'real'>): Dia[] {
    const y = 2026 + c.season, aparte = (k: Fecha['k']) => ENTRE_SEMANA.includes(k), doble = c.cal.filter((x) => !aparte(x.k)).length > SABADOS;
    let q: Dia = c.real?.noa?.stage === 2 ? { y, m: 6, d: 13 } : { y, m: 2, d: 28 };
    // Con una copa larga, la primera etapa puede pasarse de junio: la segunda espera a que termine.
    const noa = c.real?.noa, primera = noa?.stage === 2 ? (noa.first as typeof noa.first & { cal?: Career['cal'] })?.cal : undefined;
    if (primera?.length) { const fin = dias({ cal: primera, season: c.season, real: { ...c.real!, noa: { ...noa!, stage: 1 } } }).at(-1)!; if (fin.m * 100 + fin.d > q.m * 100 + q.d) q = fin; }
    // En una liga larguísima se juega también entre semana, una fecha sí y otra no: el año termina antes de que empiece el otro.
    return c.cal.map((x) => (q = proximo(q, aparte(x.k) || (doble && x.k === 'liga' && x.n % 2 === 1) ? MIERCOLES : SABADO)));
}
/** Las casillas de un mes, de a semanas que empiezan el lunes. Vacías antes del primero y después del último. */
export function mes(y: number, m: number): (number | null)[] {
    const l: (number | null)[] = Array<null>(semana({ y, m, d: 1 })).fill(null); for (let d = 1; d <= largo(y, m); d++) l.push(d); while (l.length % 7) l.push(null); return l;
}

const mio = (l?: Result[]) => l?.find((r) => r.h === ME || r.a === ME), cruce = (l?: [string, string][]) => l?.find((p) => p.includes(ME));
const deGrupo = (l: Result[], g?: [string, string]) => g && l.find((r) => r.h === g[0] && r.a === g[1]);
const deCopa = (q: Comun | null | undefined, n: number) => { if (!q) return undefined; const days = groupDays(q); return n < days ? deGrupo(q.grp!.results, cruce(comunGames(q, n))) : mio(q.ko[n - days]); };
function jugado(c: Career, x: Career['cal'][number], all: [string, string][][], from: number[]): Result | undefined {
    if (x.k === 'liga') return mio(c.results.slice(from[x.n], from[x.n] + (all[x.n]?.length ?? 0)));
    if (esTurno(x.k)) return deCopa(c[x.k], x.n);
    if (x.k === 'conti') return c.conti && (x.n < GROUP_DAYS ? deGrupo(c.conti.results, cruce(contiGames(c.conti, x.n))) : mio(c.conti.ko[x.n - GROUP_DAYS]));
    if (x.k === 'copa' && c.ape) return mio(x.n < c.ape.ko.length ? c.ape.ko[x.n] : c.cup.ko?.[x.n - c.ape.ko.length]);
    if (x.k === 'copa') return mio((c.cup.ko ?? (c.cup.results.length ? [c.cup.results] : []))[x.n]);
    if (x.k === 'ascenso') return mio(c.asc?.ko[x.n]);
    if (x.k === 'reclas') { const re = c.real?.noa?.re; return re && deGrupo(re.results, cruce(fixture(re.ids, false)[x.n])); }
    return undefined;
}
type Salio = Pick<Fecha, 'rival' | 'local' | 'my' | 'his' | 'como' | 'ronda'> & { torneo?: string };
const salio = (r: Result): Salio => { const local = r.h === ME, my = local ? r.hs : r.as, his = local ? r.as : r.hs; return { rival: local ? r.a : r.h, local, my, his, como: my > his || (my === his && r.w !== undefined && winnerOf(r) === ME) ? 'G' : my < his || r.w !== undefined ? 'P' : 'E' }; };
/** Los partidos propios de las copas internacionales del año, en orden. No guardan el partido entero: salen del recorrido anotado. */
function porElMundo(c: Career): Salio[] {
    const q = c.champs, antes = (c.done ?? []).filter((r) => r.me && !('top' in r)), l = [...antes, ...(q?.log && !q.out ? [{ t: extraName(c), me: q.log }] : [])];
    return l.flatMap(({ t, me }, at) => me!.map((p, n, todos): Salio => {
        const [my, his] = p.s.split(' ')[0].split('-').map(Number), grupo = p.r === 'Fase de grupos', g = grupo && at === l.length - 1 ? q?.grp?.results.filter((r) => [r.h, r.a].includes(ME))[todos.slice(0, n).filter((x) => x.r === p.r).length] : undefined;
        return { torneo: t, ronda: p.r, rival: p.vs[0], ...(g ? { local: g.h === ME } : grupo ? {} : { local: n === 0 }), my, his, como: my > his ? 'G' : my < his ? 'P' : grupo ? 'E' : p.ok ? 'G' : 'P' };
    }));
}
const torneoDe = (c: Career, k: Fecha['k']) => (k === 'liga' ? leagueName(c) : esTurno(k) ? sharedName(c, k) : k === 'conti' ? contiName(c) : k === 'campeones' ? extraName(c) : k === 'ascenso' ? (c.real ? 'Play-out' : porMundial(c) ? REPECHAJE : 'Playoff por el ascenso') : k === 'reclas' ? 'Reclasificación' : c.real ? 'Playoffs' : cupName(c));
/** Ya no hay nada propio por jugar en ese torneo. */
const afuera = (c: Career, k: Fecha['k'], /** Son los playoffs del Clausura y todavía se juega el Apertura. */ otroTorneo = false) => !!(esTurno(k) ? !c[k] || c[k]?.out : k === 'conti' ? !c.conti || c.conti.out || !c.conti.groups.some((g) => g.includes(ME)) : k === 'campeones' ? !c.champs || c.champs.out : k === 'copa' ? !otroTorneo && c.cup.out : k === 'ascenso' ? c.asc?.out : false);
/** Pasa directo a la ronda siguiente. */
const directo = (c: Career, k: Fecha['k']) => !!(esTurno(k) ? c[k]?.byes.includes(ME) : k === 'copa' ? c.cup.byes?.includes(ME) : k === 'ascenso' ? c.asc?.byes.includes(ME) : false);

export function fechas(c: Career): Fecha[] {
    const all = rounds(c), from: number[] = []; let n = 0; for (const r of all) { from.push(n); n += r.length; }
    const mundo = porElMundo(c), vistos: Partial<Record<Fecha['k'], number>> = {}; let copa = 0;
    return dias(c).map((dia, i): Fecha => {
        const x = c.cal[i], dos = aperturaDe(c), medio = dos ? c.cal.findIndex((d) => d.k === 'liga' && d.n === dos) : -1, base = { i, dia, k: x.k, torneo: x.k === 'copa' && dos ? `Playoffs del ${i < medio ? 'Apertura' : 'Clausura'}` : torneoDe(c, x.k), estado: i < c.day ? 'jugada' as const : i === c.day ? 'hoy' as const : 'falta' as const }, nro = x.k === 'liga' ? { ronda: fechaDe(c, x.n, all.length) } : x.k === 'reclas' ? { ronda: `Fecha ${x.n + 1} de 3` } : x.k === 'conti' ? { ronda: contiStage(x.n) } : {};
        if (i < c.day) {
            if (x.k === 'campeones') { const p = mundo[copa++]; return p ? { ...base, ...p, torneo: p.torneo! } : { ...base, libre: !mundo.length && c.champs ? 'perdido' : 'libre' }; }
            const r = jugado(c, x, all, from); return r ? { ...base, ...nro, ...salio(r) } : { ...base, ...nro, libre: 'libre' };
        }
        // La primera que falta de cada torneo ya puede tener rival. En la liga, en los grupos y en la reclasificación se saben todas.
        const nth = (vistos[x.k] = (vistos[x.k] ?? 0) + 1), grupos = x.k === 'conti' ? x.n < GROUP_DAYS : esTurno(x.k) ? !!c[x.k] && x.n < groupDays(c[x.k]!) : x.k === 'reclas';
        const m = i !== c.day && x.k === 'liga' ? cruce(all[x.n]) : i === c.day || nth === 1 || grupos ? nextMatch(i === c.day ? c : { ...c, day: i }) : null;
        if (Array.isArray(m)) return { ...base, ...nro, rival: m[0] === ME ? m[1] : m[0], local: m[0] === ME };
        if (m) return { ...base, ronda: m.label.split(' · ').slice(x.k === 'liga' ? 0 : -1)[0], rival: m.rival, local: m.h === ME };
        return { ...base, ...nro, libre: i === c.day || afuera(c, x.k, i > medio && torneoHoy(c) === 'Apertura') || (nth === 1 && directo(c, x.k)) || (x.k === 'liga' && !!all[x.n]?.length) ? 'libre' : 'definir' };
    });
}
/** Los partidos de la primera etapa del año, donde hay dos: al empezar la segunda, el calendario de la partida se arma de nuevo. Si no quedó guardado el de antes, se ven solo los de la liga. */
export function antes(c: Career): Fecha[] {
    const noa = c.real?.noa, q = noa?.stage === 2 ? noa.first as typeof noa.first & { cal?: Career['cal'] } : undefined; if (!q) return [];
    const was: Career = { ...c, real: { ...c.real!, noa: { stage: 1, q: noa!.q, b: noa!.b } }, divs: [[], [], [], [], ...q.divs], div: q.div, results: q.results, cup: { size: 0, pairs: [], results: [], out: q.cup, ko: q.ko }, cal: [], day: 0 };
    was.cal = q.cal ?? [...rounds(was).map((_, n) => ({ k: 'liga' as const, n })), ...q.ko.map((_, n) => ({ k: 'copa' as const, n }))]; was.day = was.cal.length;
    return fechas(was).filter((f) => f.rival).map((f) => ({ ...f, i: f.i - was.cal.length }));
}

/** Lo que hay que resolver antes de la próxima fecha: jugar sin contestar es perder la oportunidad. */
export const pendiente = (c: Career): boolean => !c.closed && ((!!c.ask && DILEMMAS.some((q) => q.id === c.ask!.id)) || (!!c.bid && c.squad.some((p) => p.id === c.bid!.pid)) || c.offers.length > 0);
/** Por qué se frenó antes: algo para decidir, un mail de los ojeados, un título, un titular que no se puede reemplazar, otra etapa del año o el fin. */
export type Freno = 'decision' | 'mail' | 'titulo' | 'plantel' | 'etapa' | 'fin' | null | 'promesa' | 'jefatura';
export interface Paso { c: Career; pg: number; pe: number; pp: number; n: number; freno: Freno; news: string[]; /** El último partido: la carrera con la que se jugó y lo que dejó. */ ult?: { c: Career; played: Played } }
/**
 * Simula hasta la fecha `hasta`, con esa incluida, igual que si se tocara «Simular» una por una: después de cada partido
 * pasan solas las fechas en las que el club no juega. Antes arma el mejor equipo si hay un titular lesionado, o cansado
 * y con quién cambiarlo. Con algo sin decidir no arranca, y se frena si aparece.
 */
export function pasarHasta(prev: Career, hasta: number, titulares: number): Paso {
    let c = prev; const o: Paso = { c, pg: 0, pe: 0, pp: 0, n: 0, freno: null, news: [] };
    // El tope es un día y no un lugar: en el camino se pueden sumar o caer fechas de copa.
    const orden = (q: Dia) => q.y * 10000 + q.m * 100 + q.d, dia = dias(prev)[hasta], tope = dia ? orden(dia) : Infinity, S = titulares;
    const roto = (q: Career) => q.squad.slice(0, S).some((p) => p.inj), cansados = (q: Career) => q.squad.slice(0, S).filter((p) => p.energy < 60).length;
    if (c.dt?.fuera && !c.closed) return { ...o, freno: 'jefatura' };
    if (c.dt?.aviso) c = o.c = leido(c);
    if (c.party.length) return { ...o, freno: 'titulo' }; if (pendiente(c)) return { ...o, freno: 'decision' };
    while (!c.closed && c.cal[c.day] && orden(dias(c)[c.day]) <= tope) {
        const was = c, n = nextMatch(c);
        if (n) {
            const t = cansados(c); if (roto(c) || t) { const best = autoLineup(c); if (roto(c) || cansados(best) < t) c = best; }
            if (roto(c)) { o.freno = 'plantel'; c = was; break; }
            const s = simulateMine(c), r = s.played.result, my = n.h === ME ? r.hs : r.as, his = n.h === ME ? r.as : r.hs, gano = my > his || (n.knockout && winnerOf(r) === ME);
            o.n++; o.ult = { c, played: s.played }; if (gano) o.pg++; else if (my === his && !n.knockout) o.pe++; else o.pp++;
            c = advance({ ...c, rng: s.rng }, s.played); o.news.push(...c.news);
            while (!c.closed && !nextMatch(c) && !c.party.length && !c.ask && !c.bid && !c.offers.length) { const q = advance(c, null); if (q === c) break; o.news.push(...q.news); c = { ...q, news: [...c.news, ...q.news] }; }
        } else { c = advance(c, null); if (c === was) break; o.news.push(...c.news); }
        if (c.closed) o.freno = 'fin'; else if (c.dt?.aviso || c.dt?.fuera) o.freno = 'jefatura'; else if (c.party.length) o.freno = 'titulo'; else if (pendiente(c)) o.freno = 'decision';
        else if (c.real?.noa?.stage !== was.real?.noa?.stage) o.freno = 'etapa'; else if (mails(c).length > mails(was).length) o.freno = 'mail'; else if (c.squad.some((p) => c.files[p.id]?.prom?.av && !was.files[p.id]?.prom?.av)) o.freno = 'promesa';
        if (o.freno) break;
    }
    o.c = c; return o;
}
