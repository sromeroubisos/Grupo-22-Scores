import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgeOf, LOGO, vincularLogos } from '../data/badges.ts';
import { rivalDe } from '../data/clasicos.ts';
import { zoneOf } from '../data/leagues.ts';
import { CLUBS, conLogo, faceOff, findClub, ovr, toMatchTeam, toSevenTeam } from '../data/model.ts';
import { PAST } from '../data/past.ts';
import { clubesDe, idDeUnion, uniones } from '../data/uniones.ts';

const U = uniones('rugby'), of = (u: string) => U.find((c) => c.id === idDeUnion(u))!, corto = (c: { id: string }) => c.id.slice(5);
test('son veinticinco, con su equipo completo y sin nadie repetido', () => {
    assert.equal(U.length, 25); assert.equal(new Set(U.map((c) => c.name)).size, 25);
    for (const c of U) { const t = toMatchTeam('rugby', c); assert.equal(t.players.length, 23, c.name); assert.equal(new Set(t.players.map((p) => p.id)).size, 23, c.name); assert.equal(new Set(t.players.map((p) => `${p.first} ${p.last}`)).size, 23, c.name); assert.equal(t.players.filter((p, i) => i < 15 && !p).length, 0); assert.equal(toSevenTeam(c).players.length, 12, c.name); }
});
test('cada club es de una sola unión, y los del interior van a la suya', () => {
    const de = new Map<string, string>(); for (const c of U) for (const q of clubesDe(corto(c))) { assert.equal(de.get(q.id), undefined, q.id); de.set(q.id, corto(c)); }
    for (const [club, u] of [['ar-duendes-r-c', 'rosario'], ['ar-crai', 'santa-fe'], ['ar-huazihul', 'san-juan'], ['ar-tigres-r-c', 'salta'], ['ar-casi', 'buenos-aires'], ['ar-tala-rugby-club', 'cordoba']]) assert.equal(de.get(club), u, club);
    // De las ligas más altas del país no queda ningún club afuera.
    for (const id of ['ar-parana-rowing', 'ar-taraguy-r-c', 'ar-marabunta-r-c', 'ar-chenque-r-c', 'ar-trelew-r-c', 'ar-capri']) assert.ok(de.has(id), `${id} ${zoneOf(id)}`);
});
test('el seleccionado es al menos tan fuerte como el mejor de sus clubes, y no pasa a una franquicia', () => {
    const pampas = findClub('rugby', 'club-pampas')!.level;
    for (const c of U) { const top = clubesDe(corto(c))[0]; if (top) assert.ok(c.level >= top.level - 1, `${c.name} ${c.level} y ${top.name} ${top.level}`); assert.ok(c.level < pampas, c.name); }
    assert.ok(of('buenos-aires').level > of('oeste').level + 20);
});
test('enfrente se pone otro seleccionado', () => { for (const c of U) { const r = rivalDe('rugby', c); assert.equal(r.group, 'uni'); assert.notEqual(r.id, c.id); } });
test('entre ellos y contra un club de acá se juega en la escala local, como dos clubes; contra una franquicia, en la mundial', () => {
    const T = (c: Parameters<typeof toMatchTeam>[1]) => toMatchTeam('rugby', c), a = T(of('santa-cruz')), b = T(of('jujuy')), f = faceOff('rugby', a, b); assert.equal(f.local, true); assert.ok(f.home.players.every((p, i) => ovr(p) > ovr(a.players[i])));
    assert.equal(faceOff('rugby', T(of('rosario')), T(findClub('rugby', 'ar-hindu-club')!)).local, true); assert.equal(faceOff('rugby', T(of('rosario')), T(findClub('rugby', 'club-pampas')!)).local, false);
    assert.equal(faceOff('rugby', toSevenTeam(of('cuyo')), toSevenTeam(of('salta'))).local, true);
    // El de los torneos históricos lleva el mismo id y sigue como estaba.
    assert.equal(faceOff('rugby', T(findClub('rugby', idDeUnion('rosario'))!), T(findClub('rugby', idDeUnion('cuyo'))!)).local, false);
});
test('el logo de la unión no se mezcla con el de un club, y uno viejo sin logo no se lo saca a nadie', () => {
    const club = findClub('rugby', 'ar-buenos-aires-crc')!, ba = of('buenos-aires'), tacuru = findClub('rugby', 'ar-tacuru-rugby-hockey-club')!, img = (c: { name: string; kit: typeof ba.kit }) => badgeOf(c.name, c.kit).img;
    assert.notEqual(club.name, ba.name); assert.equal(CLUBS.rugby.some((c) => c.name === ba.name), false);
    try {
        vincularLogos(conLogo('rugby'), { [club.id]: `${LOGO}club.png` }); assert.equal(img(club), 'pack:club.png'); assert.equal(img(ba), undefined, 'con un pack viejo sigue el escudo del juego');
        vincularLogos(conLogo('rugby'), { [club.id]: `${LOGO}club.png`, [ba.id]: `${LOGO}union.png`, [tacuru.id]: `${LOGO}tacuru.png` });
        assert.equal(img(club), 'pack:club.png'); assert.equal(img(ba), 'pack:union.png'); assert.equal(img({ name: tacuru.name, kit: { ...tacuru.kit, a: '#123456' } }), 'pack:tacuru.png');
    } finally { vincularLogos([], undefined); }
});
test('los que ya no juegan también llevan su logo, y el club que se llama igual conserva el suyo', () => {
    const l = conLogo('rugby'), ids = l.map((c) => c.id), old = Object.values(PAST).flatMap((q) => Object.keys(q)); assert.equal(new Set(ids).size, ids.length, 'ninguno repetido'); for (const id of old) assert.ok(ids.includes(id), id);
    const pack = Object.fromEntries(l.map((c) => [c.id, `${LOGO}${c.id}.png`])), img = (id: string) => { const c = l.find((q) => q.id === id)!; return badgeOf(c.name, c.kit).img; };
    try {
        vincularLogos(l, pack); for (const id of [...old, 'co-jaguares', 'uy-ceibos', 'ie-corinthians']) assert.equal(img(id), pack[id], id);
        // Con un pack que no trae a los que ya no juegan, los de hoy no pierden el suyo.
        vincularLogos(l, Object.fromEntries(Object.entries(pack).filter(([id]) => !old.includes(id)))); for (const id of ['co-jaguares', 'uy-ceibos', 'ie-corinthians']) assert.equal(img(id), pack[id], id);
    } finally { vincularLogos([], undefined); }
});
