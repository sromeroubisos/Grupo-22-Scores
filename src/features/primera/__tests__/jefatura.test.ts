/* La jefatura del Modo carrera: qué pide, cuándo despide y a qué club se va el manager. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById, LEAGUES, tops } from '../data/leagues.ts';
import { findClub, STARTERS, type Sport } from '../data/model.ts';
import { advance, ahead, clubOf, conContrato, levelOf, marcha, ME, newCareer, nextMatch, nextSeason, presentarse, simulateMine, standings, type Career } from '../season/club.ts';
import { despide, objetivos, principal, relacion, revisar, type Contexto, type Exigencia, type Manager } from '../season/jefatura.ts';
import { aceptar, ligaDe, nivelMio, ofertasDe, PEOR, terminarSinVos } from '../season/ofertas.ts';
import { goalText } from '../season/office.ts';
import { pasarDeAnio } from '../season/palmares.ts';
import { ligaConContrato } from '../data/profesional.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { createRng } from '../../career/engine/random.ts';

const PRO = LEAGUES.rugby.filter((l) => l.gender === 'm' && ligaConContrato('rugby', l.id, l.clubs)).sort((a, b) => a.id.localeCompare(b.id))[0].id;
const abre = (sport: Sport, league: string, k: number, modo: Exigencia = 'real', seed = 7): Career => {
    const l = leagueById(sport, league)!, ids = l.clubs.slice().sort((a, b) => findClub(sport, b)!.level - findClub(sport, a)!.level || a.localeCompare(b)), club = findClub(sport, ids.at(k)!)!;
    return newCareer({ sport, gender: l.gender, club, from: club.id, league, seed, dt: { name: '  Ale   Paz ', modo } });
};
const anio = (c: Career): Career => { for (let i = 0; i < 200 && !c.closed; i++) { if (!nextMatch(c)) c = advance(c, null); else { const s = simulateMine(c); c = advance({ ...c, rng: s.rng }, s.played); } c = { ...c, ask: null, bid: null, party: [] }; } assert.ok(c.closed); return c; };
/** Un año cerrado con la peor nota posible. */
const echado = (c: Career): Career => { const q = structuredClone(anio(c)); q.dt!.fuera = 1; return q; };
const base: Contexto = { rank: 5, teams: 12, gap: 0, up: 2, down: 2, games: 22, purse: 200, young: 6, estadio: true, obra: true };

test('lo que se pide en la tabla sale del nivel del plantel', () => {
    assert.deepEqual(principal({ ...base, rank: 12 }, 'real'), { kind: 'salvarse', n: 10 }); assert.equal(principal({ ...base, rank: 12, down: 0 }, 'real').kind, 'ultimo');
    assert.equal(principal({ ...base, rank: 1, up: 0 }, 'real').n, 1); assert.equal(principal({ ...base, rank: 1 }, 'real').kind, 'ascenso'); assert.equal(principal({ ...base, rank: 1, up: 0 }, 'libre').n, 3);
    for (let rank = 1; rank <= 12; rank++) { const q = (m: Exigencia) => { const g = principal({ ...base, up: 0, rank }, m); return g.n; }; assert.ok(q('real') <= q('normal') && q('normal') <= q('libre'), `puesto ${rank}`); }
});
test('son tres objetivos distintos, y solo se pide obra si alcanza la plata', () => {
    for (let s = 0; s < 60; s++) { const l = objetivos(createRng(s), 'rugby', { ...base, estadio: false, obra: false }, 'real'); assert.equal(l.length, 3); assert.equal(new Set(l.map((g) => g.kind)).size, 3); assert.ok(l.every((g) => g.kind !== 'obra' && g.kind !== 'estadio' && g.pay > 0 && goalText(g, 'rugby'))); }
    assert.ok(Array.from({ length: 60 }, (_, s) => objetivos(createRng(s), 'rugby', base, 'real')).flat().some((g) => g.kind === 'estadio'));
});
test('la jefatura tranquila no despide nunca, y la relación avisa antes', () => {
    const m = (modo: Exigencia): Manager => ({ name: 'A', modo, fama: 20, since: 1, clubes: [] });
    assert.ok(!despide(m('libre'), 0, false)); assert.ok(despide(m('real'), 25, false)); assert.ok(!despide(m('normal'), 25, false)); assert.ok(!despide(m('real'), 5, true)); assert.match(relacion(m('real'), 35), /riesgo/);
});
test('el nombre se limpia y una carrera sin manager sigue como siempre', () => {
    const c = abre('rugby', 'ar-urba-top14', 3); assert.equal(c.dt!.name, 'Ale Paz'); assert.equal(c.goals.length, 3);
    const club = findClub('rugby', c.from!)!, sin = newCareer({ sport: 'rugby', gender: 'm', club, from: club.id, league: 'ar-urba-top14', seed: 7 }); assert.equal(sin.dt, undefined); assert.deepEqual(ofertasDe(anio(sin)), []);
    const p = presentarse(sin, 'Sol', 'normal'); assert.equal(p.dt!.name, 'Sol'); assert.equal(sin.dt, undefined); assert.equal(marcha(p).obras, 0);
});
test('al despedido no lo dejan seguir y lo llaman clubes bastante peores', () => {
    for (const [sport, id] of [['rugby', 'ar-urba-top14'], ['rugby', 'fr-top14'], ['hockey', tops('hockey', 'f')[0].id]] as const) if (leagueById(sport, id)) {
        const c = echado(abre(sport, id, 1)), l = ofertasDe(c), mio = nivelMio(c); assert.equal(nextSeason(c), c); assert.equal(ahead(c), null); assert.equal(l.length, 3, id); assert.deepEqual(ofertasDe(structuredClone(c)), l);
        for (const o of l) { assert.ok(o.level <= mio - PEOR, `${id}: ${o.level} contra ${mio}`); assert.ok(ligaDe(c, o)); }
        for (const o of l) { const n = aceptar(c, o), was = c.from!; assert.equal(n.from, o.club); assert.equal(n.season, c.season + 1); assert.equal(n.dt!.fuera, undefined); assert.equal(n.dt!.clubes[0].out, 1); assert.equal(n.you.name, findClub(sport, o.club)!.name);
            assert.ok(n.divs[n.div].includes(ME)); assert.ok(!n.divs.flat().includes(o.club), 'el nuevo no puede estar dos veces'); if (o.same) assert.equal(n.divs.flat().filter((q) => q === was).length, 1);
            assert.equal(new Set(n.divs.flat()).size, n.divs.flat().length); assert.ok(sound(n)); assert.ok(n.squad.length >= STARTERS[sport]); assert.ok(n.squad.every((p) => n.files[p.id]?.end >= n.season)); assert.deepEqual(JSON.parse(JSON.stringify(aceptar(c, o))), JSON.parse(JSON.stringify(n)));
            const y = anio(n); assert.equal(y.closed!.n, n.season); assert.ok(standings(y).some((r) => r.id === ME)); if (!y.dt!.fuera) assert.equal(pasarDeAnio(y).season, n.season + 1); }
    }
});
test('el del club más flojo del país también consigue trabajo', () => {
    const c = echado(abre('rugby', LEAGUES.rugby.filter((l) => l.gender === 'm').sort((a, b) => findClub('rugby', a.clubs[0])!.level - findClub('rugby', b.clubs[0])!.level)[0].id, -1)), l = ofertasDe(c); assert.equal(l.length, 3); assert.equal(anio(aceptar(c, l[2])).closed!.n, 2);
});
test('una franquicia creada se deja y queda en la liga con su nombre', () => {
    const c = echado(newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'nat-arg')!, id: ME, name: 'Los Zorzales', group: 'propio', squad: undefined }, league: 'sra', land: 'ARG', seed: 5, dt: { name: 'A', modo: 'real' } })), l = ofertasDe(c); assert.ok(l.length);
    const same = l.find((o) => o.same); for (const o of l) anio(aceptar(c, o)); if (same) assert.ok(aceptar(c, same).divs.flat().some((id) => clubOf(aceptar(c, same), id).name === 'Los Zorzales'));
});
test('en el NOA, con dos torneos por año, también se cierra y se cambia de club', () => { const id = LEAGUES.rugby.find((l) => l.id.startsWith('ar-noa-a'))!.id, c = echado(abre('rugby', id, 0)); assert.equal(c.goals.length, 3); assert.equal(anio(aceptar(c, ofertasDe(c)[0])).closed!.n, 2); });
test('quince años con distintos clubes: hay despidos, hay ofertas mejores y nadie queda trabado', () => {
    let fuera = 0, mejores = 0, principales = 0, n = 0;
    for (const [k, modo] of [[0, 'real'], [-1, 'real'], [6, 'normal'], [4, 'libre']] as const) {
        let c = abre('rugby', 'ar-urba-top14', k, modo, 40 + k);
        for (let y = 0; y < 8; y++) {
            c = anio(c); n++; const l = ofertasDe(c), m = c.dt!; if ((m.ult ?? 0) > 0) principales++;
            if (m.fuera) { fuera++; assert.notEqual(modo, 'libre'); assert.ok(l.length); c = aceptar(c, l[0]); }
            else if (l.length) { mejores++; assert.ok(l.every((o) => o.level > nivelMio(c))); c = y % 2 ? aceptar(c, l[0]) : pasarDeAnio(c); }
            else c = pasarDeAnio(c);
            assert.ok(c.trust >= 0 && c.trust <= 100 && levelOf(c, ME) > 0);
        }
    }
    console.log({ n, fuera, mejores, principales }); assert.ok(mejores > 0); assert.ok(fuera < n / 3, `${fuera} despidos en ${n}`);
});
test('la copia de seguridad guarda al manager y rechaza uno roto', () => {
    const c = aceptar(echado(abre('rugby', 'ar-urba-top14', 2)), ofertasDe(echado(abre('rugby', 'ar-urba-top14', 2)))[0]), q = unpackCareer(packCareer(c), 'rugby'); assert.ok(q.ok); assert.deepEqual(q.ok && q.career.dt, JSON.parse(JSON.stringify(c.dt)));
    assert.ok(!sound({ ...c, dt: { ...c.dt!, clubes: 3 as never } })); assert.ok(!sound({ ...c, dt: { ...c.dt!, modo: 'x' as never } }));
});
test('en un club profesional advierten y pueden echar a mitad de año; en uno amateur, solo al final', () => {
    const m: Manager = { name: 'A', modo: 'real', fama: 20, since: 1, clubes: [] }; assert.deepEqual(revisar(m, 35, true), { trust: 21, fuera: false }); assert.equal(m.aviso, 1); assert.ok(revisar(m, 35, true).fuera);
    // Pierde todo: con contratos no llega a fin de año.
    const pierde = (c: Career) => { for (let i = 0; i < 200 && !c.closed && !c.dt!.fuera; i++) { const n = nextMatch(c); if (!n) { c = advance(c, null); continue; } const s = simulateMine(c), home = n.h === ME; s.played.result = { h: n.h, a: n.a, hs: home ? 3 : 40, as: home ? 40 : 3, ht: home ? 0 : 5, at: home ? 5 : 0, ...(n.knockout ? { w: home ? 1 as const : 0 as const } : {}) }; avisos += Number(!!c.dt!.aviso); c = { ...advance({ ...c, rng: s.rng }, s.played), ask: null, bid: null, party: [] }; } return c; };
    let avisos = 0; const pro = pierde(abre('rugby', PRO, 1)); assert.ok(conContrato(pro)); assert.ok(pro.dt!.fuera && !pro.closed && pro.dt!.en! > 0, 'no lo echaron'); assert.ok(avisos > 0); assert.ok(sound(pro)); assert.equal(ofertasDe(pro).length, 0);
    const fin = terminarSinVos(pro); assert.ok(fin.closed); assert.equal(fin.dt!.fuera, 1); assert.equal(ofertasDe(fin).length, 3); const n = aceptar(fin, ofertasDe(fin)[0]); assert.equal(n.dt!.en, undefined); assert.equal(n.dt!.clubes[0].out, 1); assert.ok(sound(n));
    avisos = 0; const am = pierde(abre('rugby', 'ar-urba-top14', 1)); assert.ok(!conContrato(am)); assert.ok(am.closed); assert.equal(avisos, 0); assert.ok(am.dt!.en === undefined);
    avisos = 0; const libre = pierde(abre('rugby', PRO, 1, 'libre')); assert.ok(libre.closed && !libre.dt!.fuera); assert.equal(avisos, 0);
});
