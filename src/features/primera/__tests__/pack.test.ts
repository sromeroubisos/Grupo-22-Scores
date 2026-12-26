import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateRawSync } from 'node:zlib';
import { badgeOf, LOGO, suggest, vincularLogos } from '../data/badges.ts';
import { CLUBS, type Kit } from '../data/model.ts';
import { FORMATO, imagenesZip, leerPack, medidasPng } from '../data/pack.ts';

/** La cabecera de un PNG con esas medidas: es lo único que se mira. */
const png = (w: number, h: number, extra = 0) => { const b = Buffer.alloc(40 + extra, 7); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b); b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
function zip(files: Record<string, Buffer | string>, pressed = false): Blob {
    const parts: Buffer[] = [], dir: Buffer[] = []; let at = 0;
    for (const [name, v] of Object.entries(files)) {
        const raw = Buffer.from(v), data = pressed ? deflateRawSync(raw) : raw, n = Buffer.from(name), h = Buffer.alloc(30), c = Buffer.alloc(46);
        h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(pressed ? 8 : 0, 8); h.writeUInt32LE(crc32(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
        c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(pressed ? 8 : 0, 10); c.writeUInt32LE(crc32(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
        parts.push(h, n, data); dir.push(c, n); at += 30 + n.length + data.length;
    }
    const d = Buffer.concat(dir), e = Buffer.alloc(22), k = Object.keys(files).length; e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(k, 8); e.writeUInt16LE(k, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
    return new Blob([Buffer.concat([...parts, d, e])]);
}
const index = (equipos: Record<string, string>, more = {}) => JSON.stringify({ formato: FORMATO, version: 1, nombre: 'Prueba', equipos, ...more });
const es = (id: string) => ['ar-uno', 'ar-dos', 'ar-tres'].includes(id);

test('un PNG se reconoce por lo que es, no por cómo se llama', () => {
    assert.deepEqual(medidasPng(png(500, 500)), [500, 500]); assert.deepEqual(medidasPng(png(1080, 40)), [1080, 40]);
    assert.equal(medidasPng(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')), null); assert.equal(medidasPng(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), null); assert.equal(medidasPng(new Uint8Array(0)), null);
});
test('abre un pack con índice, comprimido o no, y comparte una imagen entre equipos', async () => {
    for (const pressed of [false, true]) for (const dir of ['', 'mi pack/']) {
        const r = await leerPack(zip({ [`${dir}pack.json`]: index({ 'ar-uno': 'logos/a.png', 'ar-dos': 'logos/a.png', 'no-existe': 'logos/a.png', 'ar-tres': 'logos/falta.png' }), [`${dir}logos/a.png`]: png(500, 500, 900) }, pressed), es);
        assert.ok(r.ok); assert.equal(r.pack.nombre, 'Prueba'); assert.deepEqual(Object.keys(r.pack.equipos), ['ar-uno', 'ar-dos']); assert.equal(r.pack.logos.size, 1); assert.equal(r.pack.malos, 0);
        assert.deepEqual(Buffer.from([...r.pack.logos.values()][0]), png(500, 500, 900));
    }
});
test('sin índice, cada imagen se llama como el equipo', async () => {
    const r = await leerPack(zip({ 'ar-uno.png': png(500, 500), 'carpeta/ar-dos.PNG': png(500, 500), 'otra.png': png(500, 500), 'leeme.txt': 'hola' }), es);
    assert.ok(r.ok); assert.deepEqual(Object.keys(r.pack.equipos).sort(), ['ar-dos', 'ar-uno']);
});
test('lo que no es un PNG de 500 × 500 queda afuera y se cuenta', async () => {
    const r = await leerPack(zip({ 'ar-uno.png': png(500, 500), 'ar-dos.png': png(512, 512), 'ar-tres.png': 'esto es un jpg' }), es);
    assert.ok(r.ok); assert.deepEqual(Object.keys(r.pack.equipos), ['ar-uno']); assert.equal(r.pack.malos, 2);
    const none = await leerPack(zip({ 'ar-dos.png': png(499, 500) }), es); assert.ok(!none.ok); assert.match(none.why, /500 × 500/);
});
test('un archivo que no es un pack, dañado o que se infla de más no rompe nada', async () => {
    const whole = Buffer.from(await zip({ 'pack.json': index({ 'ar-uno': 'a.png' }), 'a.png': png(500, 500) }).arrayBuffer());
    for (const b of [new Blob([]), new Blob(['hola']), new Blob([whole.subarray(0, whole.length - 30)]), new Blob([whole.subarray(20)])]) assert.equal((await leerPack(b, es)).ok, false);
    for (const q of [index({}, { formato: 'otro' }), index({}, { version: 2 }), '[]', '{', index({}, { equipos: [] })]) assert.equal((await leerPack(zip({ 'pack.json': q, 'a.png': png(500, 500) }), es)).ok, false);
    // Un PNG que dice medir bien y ocupa 40 MB una vez abierto.
    const bomb = await leerPack(zip({ 'ar-uno.png': png(500, 500, 40e6), 'ar-dos.png': png(500, 500) }, true), es); assert.ok(bomb.ok); assert.deepEqual(Object.keys(bomb.pack.equipos), ['ar-dos']); assert.equal(bomb.pack.malos, 1);
});
test('el logo va al equipo del pack, y el que no está sigue con el escudo del juego', () => {
    const K = (a: string): Kit => ({ a, b: '#ffffff', shorts: '#000000', pattern: 'liso' }), club = (id: string, name: string, kit: Kit, group = 'club') => ({ id, name, kit, group });
    const l = [club('a', 'Tala', K('#111111')), club('b', 'San Martín', K('#0e8a46')), club('c', 'San Martín', K('#c8102e')), club('d', 'Rowing', K('#222222')), club('e', 'La Paz', K('#333333')), club('f', 'La Paz', K('#333333')), club('g', 'Chile', K('#444444'), 'sel')];
    const antes = l.map((c) => badgeOf(c.name, c.kit).key);
    vincularLogos(l, Object.fromEntries(['a', 'b', 'e', 'g'].map((id) => [id, `${LOGO}${id}.png`])));
    const img = (c: { name: string; kit: Kit }) => badgeOf(c.name, c.kit).img;
    assert.equal(img(l[0]), 'pack:a.png'); assert.equal(img({ name: 'Tala', kit: K('#eeeeee') }), 'pack:a.png', 'también con la camiseta alternativa');
    assert.equal(img(l[1]), 'pack:b.png'); assert.equal(img(l[2]), undefined, 'otro club con el mismo nombre no se lleva el logo'); assert.equal(img({ name: 'San Martín', kit: K('#eeeeee') }), undefined);
    assert.equal(img(l[3]), undefined); assert.equal(img(l[4]), undefined, 'dos iguales y uno solo con logo: ninguno'); assert.equal(img(l[6]), undefined, 'una selección lleva su bandera');
    assert.equal(img({ name: 'Tala', kit: { ...l[0].kit, badge: suggest('Tala', l[0].kit) } }), undefined, 'el escudo armado a mano manda'); assert.equal(img({ name: 'Tala', kit: { ...l[0].kit, badge: { ...suggest('Tala', l[0].kit), img: 'e1' } } }), 'e1');
    vincularLogos([], undefined); assert.deepEqual(l.map((c) => badgeOf(c.name, c.kit).key), antes, 'al quitarlo queda todo como estaba');
});
test('el juego no trae ningún logo puesto', () => { for (const sport of ['rugby', 'hockey'] as const) for (const c of CLUBS[sport]) assert.equal(badgeOf(c.name, c.kit).img, undefined, c.id); });
test('un solo archivo puede traer los nombres al lado de los logos', async () => {
    const r = await imagenesZip(zip({ 'pack.json': index({ 'ar-uno': 'logos/a.png' }), 'nombres-rugby.json': '{"a":1}', 'nombres-hockey.json': '{"b":2}', 'logos/a.png': png(500, 500) }, true));
    assert.ok(r.ok); assert.equal(r.indice, true); assert.equal(r.fotos.length, 1); assert.deepEqual(await Promise.all(r.textos.map((q) => q())), ['{"a":1}', '{"b":2}']);
});
