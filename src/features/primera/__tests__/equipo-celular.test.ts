/* El partido en el celular: la calidad automática, a quién se dibuja y las fotos. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Ajuste, arranque, conPiso, densidad, refresco } from '../../../app/juegos/minijuegos/primera/ajuste.ts';
import { batches, dressOf, type View } from '../render/figure.ts';
import { Crew, HSTRIDE, parseHuman, silueta } from '../render/human.ts';
import { aLaVista } from '../render/recorte.ts';
import { CLUBS } from '../data/model.ts';

/** Juega `s` segundos en un equipo que tarda `cost` milisegundos por cuadro según lo que se le pida, con una pantalla de `hz`. */
function play(a: Ajuste, s: number, cost: (a: Ajuste) => number, hz = 60) {
    const beat = 1000 / hz; let changes = 0;
    for (let t = 0; t < s * 1000;) { const ms = Math.max(1, a.quieto ? 1 : Math.ceil(cost(a) / beat - 1e-6), a.cada) * beat; t += ms; if (a.paso(ms / 1000)) changes++; }
    return changes;
}
const pixels = (a: Ajuste) => a.res ** 2 * { alta: 4, media: 2.25, baja: 1 }[a.quality];

test('un equipo que llega a 60 no pierde calidad', () => {
    const a = new Ajuste('media'); assert.equal(play(a, 60, () => 12), 0); assert.deepEqual([a.quality, a.res, a.cada], ['media', 1, 1]);
});
test('si va lento, baja hasta que va parejo y no más', () => {
    const a = new Ajuste('media'); play(a, 40, (q) => 9 * pixels(q)); assert.ok(9 * pixels(a) <= 21, `quedó en ${a.quality} ${a.res}`); assert.ok(pixels(a) > 1, 'bajó de más');
});
test('los tirones sueltos de la carga no bajan la calidad', () => {
    const a = new Ajuste('media'); let n = 0; for (let i = 0; i < 3000; i++) if (a.paso(i < 40 ? 0.09 : i % 45 === 0 ? 0.095 : i % 300 === 0 ? 0.4 : 1 / 60)) n++;
    assert.equal(n, 0);
});
test('con la pantalla limitada a 30 por ahorro de batería, no arruina la imagen', () => {
    const a = new Ajuste('media'); assert.equal(play(a, 60, () => 8, 30), 0); assert.deepEqual([a.quality, a.res], ['media', 1]);
});
test('si la pantalla pasa a 30 en pleno partido, por batería o por calor, la imagen no se toca; y si vuelve a 60, tampoco', () => {
    const a = new Ajuste('media', null, 1000 / 60); assert.equal(play(a, 60, () => 9), 0); assert.equal(play(a, 90, () => 9, 30), 0); assert.ok(a.treinta); assert.equal(play(a, 60, () => 9), 0); assert.ok(!a.treinta); assert.equal(play(a, 60, () => 9, 30), 0); assert.deepEqual([a.quality, a.res], ['media', 1]);
});
test('con la pantalla medida antes, nunca baja la imagen para averiguar si va a 30', () => {
    const a = new Ajuste('media', null, 1000 / 30); assert.equal(play(a, 120, () => 8, 30), 0); assert.deepEqual([a.quality, a.res], ['media', 1]);
    // Pantalla de 60 y equipo que no llega: baja de a poco, sin el momento con todo abajo.
    const b = new Ajuste('media', null, 1000 / 60); let peor = 9; play(b, 60, (q) => { peor = Math.min(peor, pixels(q)); return 12 * pixels(q); }); assert.ok(12 * pixels(b) <= 16.8); assert.ok(peor >= pixels(b) * 0.7, `llegó a ${peor}`);
    assert.equal(refresco(Array(16).fill(1000 / 30)), 1000 / 30); assert.ok(refresco([...Array(12).fill(1000 / 60), 90, 50, 33, 33]) < 17); assert.equal(refresco([33, 50, 70, 90, 60, 50, 70, 90, 60, 50, 70, 90]), 0); assert.equal(refresco([16]), 0);
});
test('un momento cargando algo no baja la imagen', () => {
    const a = new Ajuste('media', null, 1000 / 60); let n = 0; for (let i = 0; i < 1200; i++) if (a.paso(i >= 175 && i < 197 ? 0.05 : 1 / 60)) n++; assert.equal(n, 0);
});
test('en un celular nunca queda en cuadraditos; en una tablet se puede bajar igual', () => {
    for (const [w, h] of [[667, 320], [780, 360], [932, 430]]) { assert.ok(conPiso('media', 0.5, 3, w * h) ** 2 * w * h >= 259_000); assert.ok(conPiso('baja', 0.5, 3, w * h) ** 2 * w * h >= 159_000); }
    assert.equal(conPiso('media', 1.5, 3, 667 * 320), 1.5); assert.equal(conPiso('media', 0.5, 1, 667 * 320), 1); assert.ok(conPiso('baja', 0.5, 2, 1280 * 800) <= 0.5);
});
test('si a 30 el que no llega es el equipo, sí baja', () => {
    const a = new Ajuste('media'); play(a, 60, (q) => 12 * pixels(q)); assert.ok(12 * pixels(a) <= 1000 / 60 + 0.1, `quedó en ${a.quality} ${a.res}`);
});
test('en una pantalla de 120 que no se sostiene, dibuja una de cada dos', () => {
    let n = 0; const a = new Ajuste('media'), b = new Ajuste('media'); play(a, 20, () => (++n % 3 ? 7 : 11), 120); assert.equal(a.cada, 2); assert.equal(a.res, 1);
    play(b, 20, () => 5, 120); assert.equal(b.cada, 1);
});
test('el detalle perdido por un rato malo se recupera una sola vez', () => {
    const a = new Ajuste('media'); let bad = true; const cost = (q: Ajuste) => (bad ? 40 : 6) * Math.sqrt(pixels(q) / 2.25);
    play(a, 30, cost); assert.equal(a.quality, 'baja'); bad = false; play(a, 200, cost); assert.equal(a.quality, 'media');
    bad = true; play(a, 40, cost); assert.equal(a.quality, 'baja'); bad = false; play(a, 200, cost); assert.equal(a.quality, 'baja');
});
test('en el límite, la resolución no va y viene', () => {
    const a = new Ajuste('media'), cost = (q: Ajuste) => 40 * Math.sqrt(pixels(q) / 2.25); play(a, 60, cost); assert.ok(play(a, 60, cost) <= 4);
});
test('el que va a 4 cuadros por segundo baja todo en segundos, no se queda trabado', () => {
    const a = new Ajuste('media'), cost = (q: Ajuste) => 260 * pixels(q) / 2.25; let t = 0; while (t < 12 && a.quality !== 'baja') { const s = cost(a) / 1000; t += s; a.paso(s); }
    assert.equal(a.quality, 'baja'); play(a, 10, cost); assert.ok(a.res <= 0.6, `quedó en ${a.res}`);
});
test('con dos cuadros muy largos seguidos no alcanza para bajar', () => {
    const a = new Ajuste('media'); let n = 0; for (let i = 0; i < 3000; i++) if (a.paso(i > 100 && i % 200 < 2 ? 0.3 : 1 / 60)) n++; assert.equal(n, 0);
});
test('una tablet arranca con menos puntos y los recupera si le sobra; un celular y la computadora, como siempre', () => {
    assert.deepEqual(arranque('media', true, 1280 * 800, null), { quality: 'media', res: 0.72 }); assert.equal(arranque('media', true, 932 * 430, null), null); assert.equal(arranque('alta', false, 1920 * 1080, null), null);
    const a = new Ajuste('media', arranque('media', true, 1280 * 800, null)); assert.equal(a.res, 0.72); play(a, 60, () => 9); assert.deepEqual([a.quality, a.res], ['media', 1]);
});
test('arranca donde quedó la vez anterior, sin pasarse del techo del equipo', () => {
    const known = arranque('media', true, 1280 * 800, { quality: 'baja', res: 0.6 }), a = new Ajuste('media', known); assert.deepEqual([a.quality, a.res], ['baja', 0.6]);
    assert.deepEqual([new Ajuste('media', { quality: 'alta', res: 1 }).quality, new Ajuste('media', { quality: 'baja', res: 0.1 }).res], ['media', 0.5]);
    play(a, 200, () => 6); assert.equal(a.quality, 'media');
});
test('nunca dibuja más puntos de los que entran en la pantalla, salvo en alta', () => {
    assert.equal(densidad('media', 1.5, 3), 1.5); assert.equal(densidad('baja', 1, 3), 1);
    // La computadora, con el sitio al 70 %.
    assert.equal(densidad('media', 1.5, 1, 0.7), 0.7); assert.equal(densidad('baja', 1, 1, 0.7), 0.7); assert.equal(densidad('alta', 2, 1, 0.7), 1); assert.equal(densidad('alta', 2, 2, 0.7), 1.4);
    assert.equal(densidad('media', 1.5, 2, NaN), 1.5);
});

const view = (i: number, x: number, z: number, more: Partial<View> = {}): View => ({ i, team: 0, slot: 8, num: 8, x, z, dir: 0, vx: 0, vz: 0, anim: 'move', at: 0, phase: 0, lift: 0, side: 1, tie: -1, how: 0, hug: 0, fue: 0.6, out: 0, look: { skin: '#c99', hair: '#222', style: 0 }, gk: false, ...more } as View);
/** Una cámara que ve de -10 a 10 en las dos direcciones. */
const see = (x: number, y: number, z: number): [number, number] | null => [(x + 10) / 20, (z + 10) / 20 - y * 0.01];
test('el que no entra en la imagen no se arma', () => {
    const l = [view(0, 0, 0), view(1, 12, 0), view(2, 30, 0), view(3, -40, 0), view(4, 31, 0, { tie: 5 }), view(5, 13, 0), view(6, 60, 0)];
    assert.deepEqual(aLaVista(l, { x: 0, y: 0, z: 0 }, see, (v) => v.i === 6).map((v) => v.i), [0, 1, 4, 5, 6]);
    assert.equal(aLaVista(l, { x: 0, y: 0, z: 0 }, () => null, () => false), l, 'sin cámara van todos');
});
test('el que pasa pegado a la cámara se dibuja aunque se le vayan la cabeza por arriba y los pies por abajo', () => {
    const near = (x: number, y: number, z: number): [number, number] | null => (z > 50 ? null : x > 5 ? [0.5, 1.4 - y * 0.9] : see(x, y, z)), l = [view(0, 0, 0), view(1, 9, 0), view(2, 0, 48), view(3, 0, 90)];
    assert.deepEqual(aLaVista(l, { x: 0, y: 0, z: 0 }, near, () => false).map((v) => v.i), [0, 1, 2], 'el 2 está a medias detrás de la cámara y el 3 del todo');
});

test('las fotos salen iguales con un solo cuerpo para todas', () => {
    const f = readFileSync('public/juegos/primera/cuerpo3-m-0.bin'), h = parseHuman(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer), one = new Crew(h.meta), out = batches();
    const shot = (c: Crew, k: number) => { c.begin(0, { x: 40, y: 0, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 }); c.add(out, view(9, 0, 0, { slot: k % 15, num: k % 15, dir: (k % 7) * 0.05 - 0.35, photo: true, look: { skin: '#c99', hair: '#222', style: 0, f: k * 977 } } as Partial<View>), 'rugby', dressOf(CLUBS.rugby[k].kit), false, false, null); return c.data.slice(); };
    for (let k = 0; k < 20; k++) { one['memo'].clear(); assert.deepEqual(shot(one, k), shot(new Crew(h.meta), k), `foto ${k}`); }
});

test('la sombra usa un cuerpo mucho más liviano que ocupa lo mismo', () => {
    for (const s of ['m', 'f']) {
        const f = readFileSync(`public/juegos/primera/cuerpo3-${s}-0.bin`), { mesh } = parseHuman(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer), light = silueta(mesh), d = new DataView(mesh.v.buffer, mesh.v.byteOffset, mesh.v.byteLength);
        assert.ok(light.length < mesh.i.length * 0.3, `${s}: ${light.length / 3} de ${mesh.i.length / 3}`); assert.equal(light.length % 3, 0);
        const box = (l: Uint16Array) => [0, 2, 4].flatMap((q) => { let lo = Infinity, hi = -Infinity; for (const k of l) { const v = d.getInt16(k * HSTRIDE + q, true); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; }), a = box(mesh.i), b = box(light), tall = a[3] - a[2];
        a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < tall * 0.03, `${s} lado ${i}: ${v} y ${b[i]}`));
        assert.deepEqual(silueta(mesh), light, 'sale siempre igual');
    }
});

/* Los mandos y los textos: se leen del código, porque la pantalla no corre en node. */
const ui = (f: string) => readFileSync(new URL(`../../../app/juegos/minijuegos/primera/${f}`, import.meta.url), 'utf8');
test('el hueco de la finta no tapa a Anular: solo existe cuando el primer botón es Pase', () => {
    const line = ui('MatchScreen.tsx').split('\n').find((l) => l.includes('key="hueco"'))!;
    assert.match(line, /hud\.labels\[0\] === 'Pase' && <button key="hueco"/);
});
test('en el celular la franja de arriba termina antes de la cámara y la pausa, y lo que no entra baja', () => {
    const css = ui('match.module.css'), top = /\[data-device='touch'\] \.top \{ right: calc\(max\(14px, var\(--sr\)\) \+ (\d+)px\); flex-wrap: wrap; \}/.exec(css);
    assert.ok(top, 'falta el tope a la derecha'); const cam = /\.cam \{[^}]*right: calc\(max\(14px, var\(--sr\)\) \+ (\d+)px\); width: (\d+)px/.exec(css)!;
    assert.ok(Number(top[1]) >= Number(cam[1]) + Number(cam[2]), `la franja llega a ${top[1]} y la cámara ocupa hasta ${Number(cam[1]) + Number(cam[2])}`);
});
test('los estilos del partido se miden contra el juego y no contra el vidrio', () => {
    for (const f of ['match.module.css', 'lineup.module.css', 'botones.module.css']) { const css = ui(f); assert.doesNotMatch(css, /@media[^{]*(width|height)/, f); assert.doesNotMatch(css, /\d(vw|vh|vmin|dvh|svh)\b/, f); }
});
