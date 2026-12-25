/*
 * Juega muchas temporadas de cada modo con el simulador rápido y controla lo que siempre tiene que cumplirse: nadie
 * juega dos veces el mismo día ni contra sí mismo, las tablas cierran, cada torneo termina con un campeón, los lugares
 * suman lo que deben, no hay planteles sin puestos ni nombres vacíos, y guardar y abrir no cambia nada.
 *
 *   node scripts/primera/temporadas.ts <modo> [segundos] [semilla]
 *
 * Modos: carrera, epocas, propias (con divisiones armadas a mano), copas, camino, seleccion, siete, clubes, ligas, vintage, cupos, sevens, mio. Con `todo` pasa por todos.
 * `viejas` abre partidas guardadas con versiones anteriores (VIEJAS=<archivos .json separados por coma>, cada uno una lista de { k, at, v }) y las sigue.
 * Cada falla sale una vez, con cuántas veces apareció y dónde se vio la primera.
 */
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { createRng, type Rng } from '../../src/features/career/engine/random.ts';
import { ERAS, hasPast, oldOf } from '../../src/features/primera/data/eras.ts';
import { applyDivisions, LEAGUES, spotsIn, systemOf, type OwnDivision } from '../../src/features/primera/data/leagues.ts';
import { cuts } from '../../src/features/primera/data/past.ts';
import { CLUBS, findClub, ovr, POSITIONS, STARTERS, type Club, type Gender, type MatchTeam, type Player, type Sport } from '../../src/features/primera/data/model.ts';
import { VINTAGE } from '../../src/features/primera/data/vintage.ts';
import * as K from '../../src/features/primera/season/club.ts';
import { clubCups } from '../../src/features/primera/season/clubcups.ts';
import { cupStages, toursOf } from '../../src/features/primera/season/tours.ts';
import * as C from '../../src/features/primera/season/cups.ts';
import * as L from '../../src/features/primera/season/custom.ts';
import { field, LANDS, openCupos, topOf } from '../../src/features/primera/season/cupos.ts';
import { FORM_CUTS, FORM_RULES, formOf, nexts, shapeFrom, thirdFits, type Form } from '../../src/features/primera/season/forma.ts';
import { winnerOf, type Result, type Row } from '../../src/features/primera/season/league.ts';
import { placeOf, swaps } from '../../src/features/primera/season/world.ts';
import { invited, openRepublica, openSeven, sevenNow, sevensFor, sevensOn, setSeven } from '../../src/features/primera/season/sevens.ts';

const [mode = 'todo', secs = '50', seed0 = '1'] = process.argv.slice(2), only = process.env.SOLO;
const t0 = Date.now(), cuts0 = (all: number) => Date.now() - t0 > all * 1000;
let limit = Number(secs);
const bad = new Map<string, { n: number; at: string }>(), count: Record<string, number> = {};
let where = '';
const fail = (what: string, more = '') => { const q = bad.get(what); if (q) q.n++; else bad.set(what, { n: 1, at: `${where}${more ? ` · ${more}` : ''}` }); };
const ok = (v: unknown, what: string, more: () => string = () => '') => { if (!v) fail(what, more()); };
const sum = (k: string, n = 1) => { count[k] = (count[k] ?? 0) + n; };
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v));
/** Corre algo que no puede romperse. */
function safe(what: string, f: () => void) { try { f(); } catch (e) { fail(`EXCEPCIÓN en ${what}: ${(e as Error).message}`, ((e as Error).stack ?? '').split('\n').slice(1, 4).map((s) => s.trim().replace(/file:.*primera\//, '')).join(' < ')); } }

/* ---------- controles ---------- */
const twins = (l: string[]) => l.filter((q, i) => l.indexOf(q) !== i);
function goodText(what: string, t: string | undefined | null) { ok(t && !/undefined|NaN|null|\[object/.test(t), `texto roto en ${what}`, () => String(t)); }
function goodResult(r: Result, ko = false) {
    ok([r.hs, r.as, r.ht, r.at].every((v) => Number.isInteger(v) && v >= 0 && v < 200), 'resultado con números raros', () => JSON.stringify(r)); ok(r.h !== r.a, 'juega contra sí mismo', () => r.h);
    if (ko && r.hs === r.as) ok(r.w !== undefined, 'mata-mata empatado sin ganador', () => JSON.stringify(r));
}
/** Nadie juega dos veces el mismo día ni contra sí mismo. */
function goodRounds(what: string, days: [string, string][][]) { days.forEach((d, i) => { const l = d.flat(); ok(l.every(Boolean), `${what}: partido sin equipo`, () => `fecha ${i + 1}`); ok(!twins(l).length, `${what}: juega dos veces el mismo día`, () => `fecha ${i + 1}: ${twins(l)}`); }); }
function goodTable(what: string, rows: Row[], results?: Result[], alone = true) {
    const t = (k: 'pj' | 'g' | 'e' | 'p' | 'pf' | 'pc' | 'pts' | 'bonus') => rows.reduce((n, r) => n + r[k], 0);
    ok(!twins(rows.map((r) => r.id)).length, `${what}: equipo repetido en la tabla`); ok(rows.every((r) => Object.values(r).every((v) => typeof v !== 'number' || Number.isFinite(v))), `${what}: NaN en la tabla`);
    ok(rows.every((r) => r.g + r.e + r.p === r.pj), `${what}: ganados, empatados y perdidos no suman los jugados`); if (alone) ok(t('g') === t('p') && t('pf') === t('pc'), `${what}: la tabla no cierra`);
    if (results) ok(t('pj') === results.length * 2, `${what}: faltan partidos en la tabla`, () => `${t('pj')} ${results.length}`);
    for (let i = 1; i < rows.length; i++) ok(rows[i - 1].pts >= rows[i].pts, `${what}: la tabla no está ordenada`);
}
/** Un equipo puede salir a la cancha. */
function goodTeam(sport: Sport, what: string, t: MatchTeam, seven = false) {
    goodText(`${what}: nombre`, t.name); const n = seven ? 7 : STARTERS[sport]; ok(t.players.length >= n, `${what}: no llega a los titulares`, () => `${t.name}: ${t.players.length}`);
    goodPlayers(sport, what, t.players, !seven && t.players.length >= n);
}
function goodPlayers(sport: Sport, what: string, l: Player[], lines = false) {
    for (const p of l) { ok(p.first && p.last && !/undefined|NaN/.test(p.first + p.last), `${what}: jugador sin nombre`, () => JSON.stringify([p.id, p.first, p.last])); const v = ovr(p); ok(Number.isFinite(v) && v > 0 && v < 130, `${what}: jugador sin valoración`, () => `${p.id} ${v}`); ok(Number.isFinite(p.age) && p.age > 14 && p.age < 48, `${what}: edad rara`, () => `${p.id} ${p.age}`); }
    ok(!twins(l.map((p) => p.id)).length, `${what}: jugador repetido`, () => String(twins(l.map((p) => p.id)))); if (lines) for (const pos of POSITIONS[sport]) ok(l.some((p) => p.pos === pos), `${what}: nadie en un puesto`, () => `${pos}: ${l.map((p) => p.pos).join(' ')}`);
}
const picks = <T>(rng: Rng, l: T[]) => l[rng.int(0, l.length - 1)];

/* ---------- Modo carrera ---------- */
interface Track { c: K.Career; seasons: number }
/** Una temporada entera de una carrera, controlando cada fecha. `win`: probabilidad de forzar un triunfo o una derrota. */
function careerYear(t: Track, rng: Rng, luck: number) {
    let c = t.c; const sport = c.sport; let ended = false; const outs = new Map<string, number>();
    for (let n = 0; !c.closed; n++) {
        if (n > 120) { fail('carrera: la temporada no termina'); return false; }
        const cal = c.cal[c.day], m = K.nextMatch(c);
        for (const [i, d] of [c.divs[c.div]].entries()) { ok(d && d.length >= 2, 'carrera: división vacía', () => `${c.div} ${i}`); }
        if (cal?.k === 'liga' && n < 60) { const R = K.rounds(c); if (cal.i !== undefined && !n) goodRounds('carrera', R); }
        if (m) {
            ok(m.h === K.ME || m.a === K.ME, 'carrera: el próximo partido no es el propio'); ok(m.h !== m.a, 'carrera: juega contra sí mismo'); goodText('etiqueta del partido', m.label); goodText('nombre del rival', K.clubOf(c, m.rival)?.name);
            if (!(n % 6)) { goodTeam(sport, 'carrera: rival', K.teamFor(c, m.rival)); goodTeam(sport, 'carrera: propio', K.teamFor(c, K.ME)); }
        }
        const step = (q: K.Career): K.Career => {
            if (!K.nextMatch(q)) return K.advance(q, null);
            const { played, rng: r } = K.simulateMine(q);
            if (luck && m) { const mine = (m.h === K.ME) === luck > 0; played.result = { ...played.result, h: m.h, a: m.a, hs: mine ? 40 : 3, as: mine ? 3 : 40, ht: mine ? 5 : 0, at: mine ? 0 : 5, ...(m.knockout ? { w: mine ? 0 as const : 1 as const } : {}) }; }
            return K.advance({ ...q, rng: r }, played);
        };
        const next = step(c); if (!(n % 5)) ok(isDeepStrictEqual(json(step(json(c))), json(next)), 'carrera: guardar y abrir cambia lo que sigue');
        c = next; sum('fechas de carrera');
        const rows = K.standings(c); goodTable('carrera', K.conferences(c) ? rows.slice().sort((a, b) => b.pts - a.pts) : rows);
        ok(rows.some((r) => r.id === K.ME), 'carrera: el club propio no está en su tabla');
        for (const p of c.squad) { ok(!(p.inj && p.inj < 0) && !(p.ban && p.ban < 0), 'carrera: lesión o sanción negativa'); if ((p.inj ?? 0) + (p.ban ?? 0) > 0) outs.set(p.id, (outs.get(p.id) ?? 0) + 1); else outs.delete(p.id); }
        // La reclasificación del NOA se arma con las tablas terminadas de las otras zonas: ahí ya hay campeones.
        if (!c.closed && !(n % 4) && c.cal[c.day]?.k !== 'reclas') for (const o of K.others(c)) if (!o.past) { ok(!o.champion, 'carrera: otro torneo ya tiene campeón', () => `${o.name}, día ${c.day}`); goodRounds(`otros torneos (${o.group})`, o.rounds); if (o.rows.length) goodTable(`otros torneos (${o.group})`, o.rows, o.results); }
        ended = !!c.closed;
    }
    if (!ended) return false;
    for (const [id, n] of outs) ok(n < 60, 'carrera: lesionado que no vuelve', () => `${id} ${n}`);
    const o = K.finalOrder(c), rows = K.standings(c); ok(o.length === rows.length && !twins(o).length, 'carrera: orden final incompleto');
    if (K.hasPlayoffs(c)) { const last = c.cup.ko?.at(-1)?.[0]; ok(last && winnerOf(last) === o[0], 'carrera: el primero no es el campeón de los playoffs'); } else if (!c.real?.noa) ok(o[0] === rows[0].id, 'carrera: sin playoffs el primero es el de la tabla');
    for (const q of K.others(c)) { ok(q.champion, 'carrera: torneo sin campeón al cerrar', () => q.name); if (q.champion) goodText('campeón de otro torneo', K.clubOf(c, q.champion)?.name); }
    const pos = c.closed!.pos; ok((c.closed!.place ?? pos) === o.indexOf(K.ME) + 1, 'carrera: el puesto anotado no es el del orden final', () => `${pos} ${o.indexOf(K.ME) + 1}`);
    const m = K.moves(c), said = c.closed!.move; ok(said === (pos <= m.up ? -1 : pos > o.length - m.down ? 1 : 0) || !!c.real?.noa, 'carrera: el movimiento anotado no sale del puesto', () => `${pos}/${o.length} ${JSON.stringify(m)} ${said}`);
    const y = K.closedYear(c); ok(y?.liga.w[1], 'carrera: sin campeón de liga anotado'); goodText('qué viene', K.ahead(c)?.div);
    t.c = c; t.seasons++; sum('temporadas de carrera');
    return true;
}
function careerTurn(t: Track, opt: { sevens?: boolean } = {}) {
    let c = t.c; const was2 = c, rest = K.others(c), was = c.divs.map((d) => d.length), ids = c.divs.flat().slice().sort(), div = c.div, move = c.closed!.move, tiers = c.real?.tiers.map((q) => q.name), next = K.ahead(c)!;
    if (opt.sevens && sevensOn(c)) c = sevens(c);
    const two = K.nextSeason(json(c)); c = K.nextSeason(c); ok(isDeepStrictEqual(json(two), json(c)), 'carrera: guardar y abrir antes de cambiar de año cambia lo que sigue');
    const now = c.divs.flat(); ok(!twins(now).length, 'carrera: club en dos divisiones', () => String(twins(now)));
    // En las partidas de antes, los de la vieja Liga Continental vuelven a la pirámide en lugar de los últimos.
    if (was2.cont.length) ok(now.length === ids.length && now.every((q) => ids.includes(q) || was2.cont.includes(q)), 'carrera: entró un club que no estaba ni en la pirámide ni en la Continental', () => now.filter((q) => !ids.includes(q) && !was2.cont.includes(q)).join());
    else ok(isDeepStrictEqual(now.slice().sort(), ids), 'carrera: se perdió o apareció un club en la pirámide', () => `de ${ids.length} a ${now.length}: ${ids.filter((q) => !now.includes(q)).slice(0, 3)} / ${now.filter((q) => !ids.includes(q)).slice(0, 3)}`);
    ok(K.leagueOf(c).includes(K.ME), 'carrera: el club propio no está en su división');
    if (!c.real?.noa) c.divs.forEach((d, i) => { const up = c.real?.tiers[i].up ?? -1, many = up >= 0 && c.real!.tiers.filter((q) => q.up === up).length > 1; ok(d.length === was[i] || (many && d.length > 3), 'carrera: una división cambió de tamaño', () => `${tiers?.[i]}: ${was[i]} a ${d.length}`); });
    // Los que la tabla marca como descendidos juegan más abajo al año siguiente, y al revés.
    if (!c.real?.noa) for (const q of rest) if (q.tier >= 0 && q.group === 'tuya' && was2.divs[q.tier]?.length) { const l = q.rows.map((r) => r.id); for (const id of q.down ? l.slice(-q.down) : []) ok(!c.divs[q.tier].includes(id), 'carrera: otra división marca un descenso que no pasa', () => `${q.name}: ${id}, bajan ${q.down}`); }
    if (!c.real?.noa) { ok(move === 0 ? c.div === div : move < 0 ? c.div < div || c.divs[0].includes(K.ME) && !div : c.div > div, 'carrera: dice que asciende o desciende y no pasa', () => `${move}: ${tiers?.[div]} a ${tiers?.[c.div]}`); }
    ok(K.divisionName(c.div, c) === next.div, 'carrera: la división anunciada no es la que toca', () => `${next.div} / ${K.divisionName(c.div, c)}`); ok((c.champs ? K.extraName(c) : undefined) === next.cup, 'carrera: la copa anunciada no es la que toca', () => `${next.cup} / ${c.champs ? K.extraName(c) : '-'}`);
    ok(c.squad.every((p) => !p.inj && !p.ban), 'carrera: alguien arranca el año lesionado o suspendido', () => JSON.stringify(c.squad.filter((p) => p.inj || p.ban).map((p) => [p.last, p.inj, p.ban]))); goodPlayers(c.sport, 'carrera: plantel', c.squad, true); ok(c.squad.length >= K.minSquad(c.sport), 'carrera: plantel corto', () => String(c.squad.length));
    ok(Number.isFinite(c.credits), 'carrera: plata rota'); ok(JSON.stringify(c).length < 1.6e6, 'carrera: la partida pesa más de 1,6 MB', () => `${JSON.stringify(c).length}`);
    if (c.champs) ok(c.champs.rivals.every((id) => id && id !== K.ME && K.clubOf(c, id)?.name) && !twins(c.champs.rivals).length, 'carrera: rivales de copa rotos', () => JSON.stringify(c.champs?.rivals));
    t.c = c;
}
/** El seven de fin de temporada, el de la región y el de la República. */
function sevens(c: K.Career): K.Career {
    const prefs = { difficulty: 'normal' as const, seconds: 180 }, zone = sevensFor(c)[0].zone; c = openSeven(c, zone, prefs);
    const go = (q: K.Career) => { for (let n = 0; n < 60; n++) { const s = sevenNow(q)!, g = L.nextGame(s.l); if (!g) break; q = setSeven(json(q), L.playGame(s.l, [])); } ok(sevenNow(q)!.l.champion, 'seven: no termina'); return q; };
    c = go(c); sum('sevens de fin de año'); if (invited(c)) { const t = sevensFor(c).find((q) => q.zone === zone)!; c = go(openRepublica(c, t.unions[0], prefs)); sum('Seven de la República'); } return c;
}
/** Dos o tres divisiones armadas a mano, colgadas de ligas reales. */
function ownDivisions(rng: Rng, sport: Sport): OwnDivision[] {
    applyDivisions(sport, []); const l: OwnDivision[] = [], pool = CLUBS[sport].filter((q) => q.group === 'club'), root = picks(rng, LEAGUES[sport].filter((q) => q.id !== 'ar-noa-a' && !/^ar-noa/.test(q.id)));
    for (let i = rng.int(1, 3); i > 0; i--) {
        const { up, down } = picks(rng, spotsIn(sport, root.id)), clubs = new Set<string>(); for (let n = rng.int(4, 14); n > 0; n--) clubs.add(picks(rng, pool.filter((q) => q.gender === root.gender && !l.some((d) => d.clubs.includes(q.id)))).id); if (clubs.size < 4) continue;
        l.push({ id: `mia-${i}`, name: `Propia ${i}`, zone: root.zone, gender: root.gender, up: up.id, swap: rng.int(1, 3), down: down?.id ?? null, clubs: [...clubs], ...(rng.chance(0.3) ? { cup: { name: 'Copa propia', with: [up.id] } } : {}) }); applyDivisions(sport, l);
    }
    return l;
}
function career(rng: Rng, eras = false, own = false) {
    const sport: Sport = !eras && rng.chance(0.25) ? 'hockey' : 'rugby', made0 = own ? ownDivisions(rng, sport) : [], near = made0.length ? systemOf(sport, made0[0].id) : null, all = LEAGUES[sport].filter((l) => (near ? near.includes(l) : !only || l.id === only)), pool = eras ? all.filter((q) => ERAS[q.id] || hasPast(q.id)) : all, l = picks(rng, pool), seed = rng.int(1, 1e6), olds = Object.keys(oldOf(l.id));
    const era = eras && ERAS[l.id] && rng.chance(0.7) ? picks(rng, ERAS[l.id]) : undefined, id = era && rng.chance(0.6) ? picks(rng, era.teams) : eras && olds.length && rng.chance(0.3) ? picks(rng, olds) : picks(rng, l.clubs), past = eras && !era ? olds.filter(() => rng.chance(0.3)) : undefined;
    const club = findClub(sport, id); if (!club) { fail('club que no existe', id); return; }
    const size = l.clubs.length + (past?.length ?? 0), cut = eras && !era && rng.chance(0.5) ? picks(rng, cuts(size)) : undefined, short = rng.chance(0.3), draft = eras && rng.chance(0.4), luck = picks(rng, [0, 0, 0, 1, -1]);
    where = `${sport} ${l.id} ${id}${era ? ` época ${era.id}` : ''}${past?.length ? ` con ${past.join()}` : ''}${cut ? ` corte ${cut}` : ''}${short ? ' corta' : ''}${made0.length ? ` propias ${made0.map((d) => `${d.up}>${d.id}(${d.clubs.length}, ${d.swap})>${d.down ?? ''}`).join(' ')}` : ''}${luck ? ` ${luck > 0 ? 'gana' : 'pierde'} todo` : ''} semilla ${seed}`;
    safe('carrera', () => {
        const made = K.newCareer({ sport, gender: l.gender, club, from: club.id, league: l.id, short, seed, ...(era ? { era: era.id } : {}), ...(past?.length ? { past } : {}), ...(cut ? { cut } : {}), ...(draft ? { draft } : {}) }), t: Track = { c: made, seasons: 0 }, path = where;
        if (K.plansOf(made).length > 1 && rng.chance(0.5)) t.c = K.setPath(made, picks(rng, K.plansOf(made)).path);
        for (let y = 1; y <= 8 && !cuts0(limit); y++) {
            where = `${path}, año ${y}`; if (!careerYear(t, rng, luck)) break;
            for (let n = 0; t.c.draft?.now && n < 200; n++) t.c = K.draftPick(t.c, null);
            careerTurn(t, { sevens: rng.chance(0.5) }); if (rng.chance(0.3)) t.c = K.renewAll(t.c, 2); if (own || eras) retouch(t, rng);
        }
        sum('carreras');
    });
}
/** Lo que se puede tocar a principio de año: mover clubes de división y cambiar el formato. */
function retouch(t: Track, rng: Rng) {
    let c = t.c; if (!c.real || c.real.noa) return;
    if (K.canMove(c) && rng.chance(0.3)) { const on = c.divs.map((d, i) => (d.length > 4 ? i : -1)).filter((i) => i >= 0), a = picks(rng, on), b = picks(rng, c.divs.map((d, i) => (d.length && i !== a ? i : -1)).filter((i) => i >= 0)); if (a !== undefined && b !== undefined && a >= 0) { const id = picks(rng, c.divs[a].filter((q) => q !== K.ME)), ids = c.divs.flat().sort(); c = K.moveClubs(c, c.divs.map((d, i) => (i === a ? d.filter((q) => q !== id) : i === b ? [...d, id] : d))); ok(isDeepStrictEqual(c.divs.flat().sort(), ids), 'mover clubes: se perdió uno'); sum('clubes movidos'); } }
    if (K.canEdit(c) && c.div === 0 && rng.chance(0.4)) { const q = K.shapeOfTour(c); if (q) { const n = K.leagueOf(c).length; c = K.editTour(c, { league: c.real!.tiers[c.div].id, fmt: { laps: rng.int(1, 3) as 1 | 2 | 3, cut: picks(rng, [0, ...cuts(n)]) }, up: rng.int(1, 3), down: rng.int(1, 3), add: [], out: [] }); sum('formatos cambiados'); } }
    t.c = c;
}
/** Mi Club, por arriba: es de otra sesión, así que solo se mira que aguante. */
function mine(rng: Rng) {
    const sport: Sport = rng.chance(0.4) ? 'hockey' : 'rugby', seed = rng.int(1, 1e6), base = picks(rng, CLUBS[sport].filter((q) => q.group === 'club' && q.gender === 'm')); where = `Mi Club ${sport} semilla ${seed}`;
    safe('Mi Club', () => { const t: Track = { c: K.newCareer({ sport, gender: 'm', seed, club: { ...base, id: K.ME, name: 'Los Teros', group: 'propio' } }), seasons: 0 }, luck = picks(rng, [0, 0, 1]); for (let y = 1; y <= 4 && !cuts0(limit); y++) { where = `Mi Club ${sport} semilla ${seed}, año ${y}`; if (!careerYear(t, rng, luck)) break; careerTurn(t); } });
}

/* ---------- copas, selecciones y circuito ---------- */
function goodCup(c: C.Cup, fresh = false) {
    if (fresh) { goodRounds(`copa ${c.comp}`, C.cupRounds(c)); ok(!twins(c.groups.flat()).length, 'copa: equipo en dos grupos', () => `${c.title} ${twins(c.groups.flat())}`); goodText('título de la copa', c.title); if (c.groups.length) { const n = c.groups.map((g) => g.length); ok(Math.max(...n) - Math.min(...n) <= 1, 'copa: grupos desparejos', () => `${c.title}: ${n}`); ok(Math.min(...n) > 1, 'copa: grupo de uno', () => `${c.title}: ${n}`); } }
    const all = c.groups.flat(); if (c.groups.length) { goodTable(`copa ${c.comp}`, C.cupTables(c).flat().sort((a, b) => b.pts - a.pts), c.results); ok(all.includes(c.me) || c.mode === 'torneo', 'copa: no estás en tu torneo', () => c.title); }
    c.results.forEach((r) => goodResult(r)); for (const k of c.ko) { ok(!twins(k.pairs.flat()).length && k.pairs.flat().every(Boolean), 'copa: cruce repetido o vacío', () => `${c.title}: ${k.pairs}`); k.results.forEach((r) => goodResult(r, true)); }
    if (c.champion) { const o = C.order(c), size = new Set([...all, ...c.ko.flatMap((k) => k.pairs.flat())]).size; ok(o.length === size && !twins(o).length, 'copa: orden final incompleto', () => `${c.title} ${o.length}/${size}`); goodText('cómo terminó', C.finish(c)); ok(!C.cupGame(c), 'copa: terminó y queda un partido'); goodText('qué sigue', C.nextCup(c)?.label); } else ok(C.cupGame(c), 'copa: sin campeón y sin partido', () => c.title);
    for (const v of Object.values(c.rank)) if (!Number.isFinite(v)) { fail('copa: ranking roto', c.title); break; }
}
function cupYear(c: C.Cup, luck: number, rng: Rng): C.Cup {
    goodCup(c, true); const first = C.cupGame(c); if (first) for (const id of [first.h, first.a]) goodTeam(c.sport, `copa ${c.mode}: equipo`, C.cupTeam(c, id), c.mode === 'siete');
    for (let n = 0; C.cupGame(c); n++) {
        if (n > 80) { fail('copa: no termina', c.title); return c; }
        const g = C.cupGame(c)!, mineNow = g.h === c.me || g.a === c.me, home = g.h === c.me; ok(mineNow, 'copa: queda esperando un partido ajeno', () => c.title);
        const won = home === luck > 0, r: Result | undefined = luck && mineNow ? { h: g.h, a: g.a, hs: won ? 40 : 3, as: won ? 3 : 40, ht: won ? 5 : 0, at: won ? 0 : 5, ...(g.knockout ? { w: won ? 0 : 1 } : {}) } : undefined, next = C.playCup(c, r);
        if (!(n % 4)) ok(isDeepStrictEqual(json(C.playCup(json(c), r)), json(next)), 'copa: guardar y abrir cambia lo que sigue', () => c.title);
        c = next; goodCup(c); sum('fechas de copas');
        if (!c.champion) for (const t of toursOf(c)) if (t.live && !t.mine) ok(!t.champion, 'copa: otro torneo ya tiene campeón', () => `${t.title} mientras jugás ${c.title}`);
    }
    const st = cupStages(c); if (c.ko.length) ok(st.every((s) => s.games.every((q) => q.h && q.a && q.r)), 'copa: cuadro final incompleto', () => c.title);
    if (C.canCall(c) && rng.chance(0.2)) { const l = C.callSquad(c); goodPlayers(c.sport, 'convocatoria', l, true); ok(l.length >= 23, 'convocatoria corta', () => String(l.length)); }
    sum('torneos de selecciones o copas'); return c;
}
/** Mundo de selecciones, año por año: lugares del Mundial, divisiones y ranking. */
function nationsRun(rng: Rng, m: 'camino' | 'carrera') {
    const sport: Sport = rng.chance(0.3) ? 'hockey' : 'rugby', gender: Gender = rng.chance(0.25) ? 'f' : 'm', list = m === 'camino' ? C.roadTeams(sport, gender) : C.nations(sport, gender), me = only ? list.find((q) => q.id === only) ?? picks(rng, list) : picks(rng, list), seed = rng.int(1, 1e6), luck = picks(rng, [0, 0, 0, 1, -1]), base = `${m} ${sport} ${gender} ${me.id}${luck ? ` ${luck > 0 ? 'gana' : 'pierde'} todo` : ''} semilla ${seed}`; where = base;
    safe(m, () => {
        let c = C.newCup({ mode: m, sport, gender, me, difficulty: 'normal', seconds: 240, seed }); const wc = C.mundialOf(sport, gender);
        let vow: { y: number; key: string; div: number; go: number } | null = null;
        for (let n = 0; n < 40 && !cuts0(limit); n++) {
            where = `${base}, ${c.year} ${c.title}`; c = cupYear(c, luck, rng); if (!c.champion) return;
            // Lo que la tabla marca (ascenso y descenso) tiene que pasar al año siguiente. En Asia lo define el partido entre las dos.
            const at = placeOf(c.world!.ladders, c.me), D = at ? c.world!.ladders[at.region]! : [];
            if (at && c.world!.plan[0] === 'regional' && !c.world!.duel && c.comp !== 'repechaje' && at.region !== 'Asia' && at.region !== 'Mundo') { const i = C.order(c).indexOf(c.me), up = at.div ? swaps(D[at.div - 1], D[at.div]) : 0, down = at.div + 1 < D.length ? swaps(D[at.div], D[at.div + 1]) : 0; if (i >= 0) vow = { y: c.year, key: at.region, div: at.div, go: i < up ? -1 : i >= D[at.div].length - down ? 1 : 0 }; }
            const w = c.world!, inside = C.roadIn(c), out = C.roadOut(c), q = C.qualEnd(c), last = C.nextCup(c); ok(last, 'camino: se corta la partida'); ok(!(inside && out), 'camino: adentro y afuera a la vez');
            const plan = C.roadPlan(c); if (plan) for (const s of plan.steps) { goodText('paso del camino', s.text); goodText('cuándo', s.when); }
            if (w.slots.length) { ok(w.slots.length === wc.size && !twins(w.slots).length, 'Mundial: lugares de más, de menos o repetidos', () => `${w.slots.length}/${wc.size} ${twins(w.slots)}`); }
            const y = c.year, was = c, next = C.advanceCup(c); ok(isDeepStrictEqual(json(C.advanceCup(json(c))), json(next)), 'copa: guardar y abrir antes de seguir cambia lo que sigue'); c = next;
            ok(c.year === last!.year || c.year === y, 'camino: el año no es el anunciado', () => `${last!.year} ${c.year}`); ok(c.champion === null, 'camino: el torneo nuevo ya tiene campeón', () => `${c.year} ${c.title}`);
            if (c.world!.slots.length) ok(c.world!.slots.length === wc.size && !twins(c.world!.slots).length, 'Mundial: lugares de más, de menos o repetidos', () => `después de ${was.title}: ${c.world!.slots.length}/${wc.size} ${twins(c.world!.slots)}`);
            if (c.comp === wc.id) { ok(c.groups.flat().length === wc.size, 'Mundial: no está completo', () => String(c.groups.flat().length)); sum('Mundiales jugados'); }
            if (q === 'sigue' && !was.world!.duel) ok(c.year === y && c.groups.flat().includes(c.me), 'camino: decía que seguía y no juega');
            if (inside && y === c.year && c.mode === 'camino') ok(c.world!.slots.includes(c.me), 'camino: clasificó y no está en el Mundial');
            if (vow && c.year > vow.y) { const now = placeOf(c.world!.ladders, c.me); ok(sport === 'hockey' || now && now.region === vow.key && now.div === vow.div + vow.go, 'mundo: el ascenso o el descenso no es el de la tabla', () => `${JSON.stringify(vow)} ${JSON.stringify(now)}`); ok(!vow.go || sport === 'hockey' || /cendiste/.test(c.world!.note), 'mundo: cambia de división y no se avisa', () => c.world!.note); vow = null; }
            if (out) ok(!c.world!.slots.includes(c.me), 'camino: decía afuera y está adentro', () => was.title);
            const lad = Object.values(c.world!.ladders).flat(2) as string[]; ok(!twins(lad).length, 'mundo: selección en dos divisiones', () => String(twins(lad))); ok(JSON.stringify(c).length < 1.2e6, 'camino: la partida pesa más de 1,2 MB', () => String(JSON.stringify(c).length));
        }
        sum(`partidas de ${m}`); sum(`años de ${m}`, c.year - 2027);
    });
}
function editions(rng: Rng, m: 'torneo' | 'relampago' | 'siete', comp?: string) {
    const gender: Gender = m === 'siete' || !rng.chance(0.25) ? 'm' : 'f', sport: Sport = m === 'siete' ? 'rugby' : rng.chance(0.25) ? 'hockey' : 'rugby', k = m === 'torneo' ? picks(rng, C.compsFor(sport, gender)) : undefined, cc = m === 'relampago' && comp ? picks(rng, clubCups(sport, gender)) : undefined;
    const pool = m === 'torneo' ? C.nations(sport, gender).filter((q) => C.canPlay(k!, q.id)) : m === 'siete' ? C.nations(sport, gender) : CLUBS[sport].filter((q) => q.gender === gender && q.group !== 'sel' && (!cc || rng.chance(0.2) || cc.teams.includes(q.id)));
    if (!pool.length || (comp && !cc)) return;
    const base0 = picks(rng, pool), me: Club = rng.chance(0.12) && m !== 'siete' ? { ...base0, id: `propio-${rng.int(1, 999)}`, name: 'Los Teros', short: 'TER', group: 'propio' } : base0, seed = rng.int(1, 1e6), luck = picks(rng, [0, 0, 1, -1]), base = `${m} ${sport} ${gender} ${k?.id ?? cc?.id ?? ''} ${me.id}${luck ? ` ${luck > 0 ? 'gana' : 'pierde'} todo` : ''} semilla ${seed}`; where = base;
    safe(m, () => {
        let c = C.newCup({ mode: m, sport, gender, me, comp: k?.id ?? cc?.id, difficulty: 'normal', seconds: 240, seed });
        for (let n = 0; n < (m === 'siete' ? 13 : 6) && !cuts0(limit); n++) {
            where = `${base}, ${c.year} ${c.title}`; c = cupYear(c, luck, rng); if (!c.champion) return;
            if (c.tour) { const T = C.tourTable(c); ok(!twins(T.map((q) => q.id)).length && T.every((q) => Number.isFinite(q.points)), 'circuito: tabla rota'); ok(T.some((q) => q.id === c.me), 'circuito: no estás en la tabla'); if (C.tourOver(c)) sum('circuitos'); }
            if (c.cupos) { for (const s of ['lib', 'sud'] as const) ok(Object.values(c.cupos.now[s]).reduce((a, b) => a + b, 0) === 32, 'cupos: no suman 32'); }
            const next = C.advanceCup(c); ok(isDeepStrictEqual(json(C.advanceCup(json(c))), json(next)), 'copa: guardar y abrir antes de seguir cambia lo que sigue'); c = next;
        }
        sum(`partidas de ${m}${comp ? ' de clubes' : ''}`);
    });
}

/* ---------- ligas propias y vintage ---------- */
function runLeague(l0: L.League, rng: Rng, tag: string) {
    let l = l0; const own: Club[] = [], me = l.humans[0];
    for (let n = 0; n < 1700; n++) {
        const g = L.nextGame(l); if (!g) break; ok(g.h && g.a && g.h !== g.a, `${tag}: partido sin rival`, () => JSON.stringify(g)); goodText(`${tag}: etiqueta`, g.label);
        const next = L.playGame(l, own); if (!(n % 9)) { ok(isDeepStrictEqual(json(L.playGame(json(l), own)), json(next)), `${tag}: guardar y abrir cambia lo que sigue`); }
        l = next; if (!(n % 25)) { L.leagueBracket(l); L.sideBrackets(l); L.through(l); }
        if (!(n % 40)) L.fate(l, me);
    }
    ok(l.champion, `${tag}: no termina`); if (!l.champion) return l;
    if (L.hasTable(l)) { const shut = !l.shape?.cross; L.firstTables(l).forEach((t) => goodTable(tag, t, undefined, shut)); L.leagueTables(l).forEach((t) => goodTable(tag, t, undefined, shut || !!l.second)); if (!shut) goodTable(tag, L.leagueTable(l), l.results); }
    goodRounds(tag, L.leagueRounds(l)); for (const s of L.leagueBracket(l)) for (const q of s.games) ok(q.h && q.a && q.r, `${tag}: cuadro incompleto al terminar`, () => s.name);
    for (const b of L.sideBrackets(l)) for (const s of b.stages) { goodText(`${tag}: ronda`, s.name); for (const q of s.games) ok(q.h && q.a && q.r, `${tag}: copa de consuelo incompleta`, () => `${b.name} ${s.name}`); }
    const all = l.teams.map((id) => [id, L.fate(l, id)] as const); ok(all.every(([, f]) => f), `${tag}: equipo sin destino al terminar`, () => all.filter(([, f]) => !f).join()); ok(all.filter(([, f]) => f === 'Campeón').length === 1, `${tag}: no hay un solo campeón`);
    void rng; sum(`${tag} terminadas`); return l;
}
function ownLeague(rng: Rng) {
    const sport: Sport = rng.chance(0.3) ? 'hockey' : 'rugby', n = rng.int(4, 32), ids: string[] = []; const pool = CLUBS[sport]; while (ids.length < n) { const id = picks(rng, pool).id; if (!ids.includes(id)) ids.push(id); }
    const zones = picks(rng, [1, 1, 2, 2, 3, 4, 4, 5, 6, 7, 8]), z = zones > 1 && n / zones >= 2 ? zones : 1, seed = rng.int(1, 1e6), level = (id: string) => findClub(sport, id)!.level;
    const form: Form = { legs: rng.int(0, 3) as Form['legs'], zones: z, cross: z > 1 ? rng.int(0, 5) : 0, playoff: picks(rng, FORM_CUTS)[0], third: rng.chance(0.4), cups: rng.int(0, 3), rule: picks(rng, FORM_RULES[sport])[0], tryPts: picks(rng, [3, 4, 5]), seven: sport === 'rugby' && rng.chance(0.2), next: picks(rng, nexts(n, z)) };
    where = `liga ${sport} ${n} equipos ${JSON.stringify(form)} semilla ${seed}`;
    safe('liga', () => {
        const q = shapeFrom(sport, form, ids, level), o = { name: 'Liga', teams: ids, ...q }, no = L.problem(o); sum(no ? 'formatos que no se pueden' : 'formatos que se pueden'); if (no) return;
        const back = formOf(sport, { ...q, teams: ids }), again = shapeFrom(sport, back, ids, level, q.shape, q.shape?.zones, { ...q, teams: ids }); ok(isDeepStrictEqual(json(again), json(q)), 'editor: abrir y guardar sin tocar cambia el formato', () => `${JSON.stringify(q.shape?.keys)} ${JSON.stringify(again.shape?.keys)}`);
        const l = L.newLeague({ id: `liga-${seed}`, sport, gender: 'm', humans: [ids[0]], difficulty: 'normal', seconds: 240, ...o }, seed); if (form.third && thirdFits(form, L.koSize(l))) sum('con tercer puesto'); runLeague(l, rng, 'liga propia');
    });
}
function vintage(rng: Rng) {
    const v = picks(rng, VINTAGE), me = picks(rng, v.teams), seed = rng.int(1, 1e6); where = `vintage ${v.id} ${me} semilla ${seed}`;
    safe('vintage', () => { const l = L.newLeague({ id: `v-${seed}`, name: v.name, sport: v.sport, gender: v.gender, teams: v.teams, humans: [me], legs: v.legs, playoff: v.playoff, shape: v.shape, difficulty: 'normal', seconds: 240 }, seed); goodTeam(v.sport, 'vintage: equipo', L.leagueTeam(l, me, []), !!v.shape.seven); runLeague(l, rng, 'vintage'); });
}
/* ---------- cupos ---------- */
function places(rng: Rng) {
    const seed = rng.int(1, 1e6), me = picks(rng, CLUBS.rugby.filter((q) => q.group === 'club' && q.gender === 'm')); where = `Libertadores ${me.id} semilla ${seed}`;
    safe('cupos', () => {
        let c = C.newCup({ mode: 'relampago', comp: rng.chance(0.5) ? 'c-libertadores' : 'c-sudamericana', sport: 'rugby', gender: 'm', me, difficulty: 'normal', seconds: 240, seed });
        for (let y = 0; y < 25 && !cuts0(limit); y++) {
            where = `${c.title} ${me.id} semilla ${seed}, ${c.year}`; c = cupYear(c, 0, rng); const q = c.cupos ?? openCupos();
            for (const s of ['lib', 'sud'] as const) { const t = q.now[s]; ok(Object.values(t).reduce((a, b) => a + b, 0) === 32, 'cupos: no suman 32'); ok(LANDS.every((l) => t[l] >= 0 && t[l] <= topOf(l)), 'cupos: un país pasa el tope', () => JSON.stringify(t)); const f = field(q, s, `x${y}`); ok(f.length === 32 && !twins(f).length, 'cupos: la copa no tiene 32 distintos', () => `${s} ${f.length}`); }
            ok(!field(q, 'lib', 'x').some((id) => field(q, 'sud', 'x').includes(id)), 'cupos: un club en las dos copas'); c = C.advanceCup(c); sum('años de copas de América');
        }
    });
}

/* ---------- partidas de versiones anteriores ---------- */
interface Old { k: 'carrera' | 'copa' | 'liga'; at: string; v: unknown }
let olds: Old[] | null = null;
/** Abre la que sigue como la abre el juego, termina lo que estaba en juego y sigue unos años. */
function older(rng: Rng) {
    olds ??= (process.env.VIEJAS ?? '').split(',').filter(Boolean).flatMap((f) => (JSON.parse(readFileSync(f, 'utf8')) as Old[]).map((q) => ({ ...q, at: `${f.split('/').at(-1)} ${q.at}` })));
    const q = olds.shift(); if (!q) { limit = 0; return; }
    where = `${q.k}: ${q.at}`; const base = where;
    safe(`${q.k} vieja`, () => {
        if (q.k === 'liga') { runLeague(q.v as L.League, rng, 'liga vieja'); return; }
        if (q.k === 'copa') {
            let c = C.migrateCup(q.v as C.Cup)!; if (!c) { fail('copa vieja que no abre'); return; }
            ok(isDeepStrictEqual(json(C.migrateCup(json(c))), json(c)), 'copa vieja: abrirla dos veces la cambia');
            for (let n = 0; n < 8 && !cuts0(limit); n++) { where = `${base} → ${c.year} ${c.title}`; c = cupYear(c, 0, rng); if (!c.champion || !C.nextCup(c)) break; c = C.advanceCup(c); }
            sum('copas viejas'); return;
        }
        const c = K.migrateCareer(q.v as K.Career); if (!c) { fail('carrera vieja que no abre'); return; }
        ok(isDeepStrictEqual(json(K.migrateCareer(json(c))), json(c)), 'carrera vieja: abrirla dos veces la cambia');
        const t: Track = { c, seasons: 0 }; for (let y = 0; y < 3 && !cuts0(limit); y++) { where = `${base} → año ${t.c.season}`; if (!t.c.closed && !careerYear(t, rng, 0)) break; careerTurn(t); } sum('carreras viejas');
    });
}

const RUN: Record<string, (rng: Rng) => void> = {
    carrera: (r) => career(r), epocas: (r) => career(r, true), propias: (r) => career(r, false, true), mio: mine, camino: (r) => nationsRun(r, 'camino'), seleccion: (r) => nationsRun(r, 'carrera'),
    copas: (r) => editions(r, r.chance(0.7) ? 'torneo' : 'relampago'), clubes: (r) => editions(r, 'relampago', 'si'), siete: (r) => editions(r, 'siete'), ligas: ownLeague, vintage, cupos: places, viejas: older,
};
const go = mode === 'todo' ? Object.keys(RUN).filter((k) => k !== 'viejas') : [mode], per = Number(secs) / go.length;
go.forEach((k, i) => { limit = per * (i + 1); const rng = createRng(Number(seed0) * 7919 + i); let n = 0; while (!cuts0(limit)) { RUN[k](rng); n++; } count[`${k}: vueltas`] = n; });
console.log(Object.entries(count).map(([k, n]) => `${k}: ${n}`).join('\n'));
console.log(bad.size ? `\n${bad.size} fallas distintas` : '\nSin fallas');
for (const [k, q] of [...bad].sort((a, b) => b[1].n - a[1].n)) console.log(`- [${q.n}] ${k}\n    ${q.at}`);
console.log(`\n${((Date.now() - t0) / 1000).toFixed(0)} s, ${(process.memoryUsage().rss / 1048576).toFixed(0)} MB`);
process.exitCode = bad.size ? 1 : 0;
