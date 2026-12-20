import test from 'node:test';
import assert from 'node:assert/strict';

import { escudoReal, fechaIso, leerInstancia, nombreLindo, parsearPartidos, parsearZonas, rondaNombre } from './spec.ts';

const PLACEHOLDER = 'https://dpf0m541u9zk8.cloudfront.net/ru/team/9900623.png?v=1';
const REAL = 'https://dpf0m541u9zk8.cloudfront.net/ru/team/9900736.png?v=2';

const li = (cls: string, comp: string, big: string, liga: string, a: [string, string], b: [string, string]) =>
    `<li class="gys-rxn-m ${cls}" data-comp="${comp}" data-field="Dilworth School  1">` +
    `<div class="gys-rxn-crest" title="${a[0]}"><img src="${a[1]}" alt=""></div>` +
    `<div class="gys-rxn-mid"><div class="gys-rxn-date">20 December 2026 · 5:40pm</div><div class="gys-rxn-field">Dilworth School  1</div>` +
    `<div class="gys-rxn-big">${big}</div><div class="gys-rxn-league">${liga}</div></div>` +
    `<div class="gys-rxn-crest" title="${b[0]}"><img src="${b[1]}" alt=""></div></li>`;

test('fechaIso: hora de Auckland (NZDT) con am/pm', () => {
    assert.equal(fechaIso('20 December 2026 · 5:40pm'), '2026-12-20T17:40:00+13:00');
    assert.equal(fechaIso('18 December 2026 · 12:20pm'), '2026-12-18T12:20:00+13:00');
    assert.equal(fechaIso('18 December 2026 · 12:00am'), '2026-12-18T00:00:00+13:00');
    assert.equal(fechaIso('sin fecha'), null);
});

test('escudoReal: el logo del torneo y el gris genérico no son escudos', () => {
    assert.equal(escudoReal(PLACEHOLDER), null);
    assert.equal(escudoReal('https://d26phqdbpt0w91.cloudfront.net/NonVideo/d89f330c-59ec-44cb-b7c1-f23052bfa9ee.png'), null);
    assert.equal(escudoReal(REAL), 'https://dpf0m541u9zk8.cloudfront.net/ru/team/9900736.png');
});

test('nombreLindo: mayúsculas del sitio y siglas', () => {
    assert.equal(nombreLindo('HARBOUR DYNAMICS'), 'Harbour Dynamics');
    assert.equal(nombreLindo('Samoa nz'), 'Samoa NZ');
    assert.equal(nombreLindo('Waimana Dyztraxtions Boys u18'), 'Waimana Dyztraxtions Boys U18');
    assert.equal(nombreLindo('HYRC Hurricanes U18'), 'HYRC Hurricanes U18');
});

test('leerInstancia: zona, siembra, copa, reubicación y puestos', () => {
    assert.deepEqual(leerInstancia('Pool Round 2', 'Game 96 - Div 1 Girls Pool C: C2  v C4')?.instancia, { tipo: 'grupo', ronda: 2, grupo: 'C' });
    assert.deepEqual(leerInstancia('Grading & Seeding Games', 'Game 41 - Seeding Game')?.instancia, { tipo: 'clasificacion', clase: 'siembra' });
    // el sitio a veces escribe solo "Game 38"
    const raro = leerInstancia('Grading & Seeding Games', 'Game 38');
    assert.equal(raro?.numero, 38);
    assert.deepEqual(raro?.instancia, { tipo: 'clasificacion', clase: 'otro' });
    const final = leerInstancia('Finals', 'Game 262 - Div 1 Boys Cup Final')!;
    assert.deepEqual(final.instancia, { tipo: 'copa', division: 1, copa: 'Cup', reubicacion: false, etapa: 'final' });
    assert.equal(rondaNombre(final.instancia), 'Div 1 · Copa · Final');
    const reub = leerInstancia('Semi Finals', 'Game 243 - Div 1 Girls Plate Runner-up Semi')!;
    assert.equal(rondaNombre(reub.instancia), 'Div 1 · Plata (reubicación) · Semifinal');
    const puesto = leerInstancia('Finals', 'Game 250 - Div 2 Girls 3rd/4th')!;
    assert.equal(rondaNombre(puesto.instancia), 'Div 2 · Puestos 3 y 4');
    assert.equal(leerInstancia('Finals', 'Game 9 - Algo raro'), null);
});

test('parsearPartidos: en vivo, cerrado, escudos y rama', () => {
    const html =
        '<ul>' +
        li('is-live', 'U18 Boys', '38 - 0 <span class="gys-rxn-live">Live</span>', 'Global Youth Sevens 2026 - U18 Boys · Finals · Game 262 - Div 1 Boys Cup Final', ['New Zealand U18', PLACEHOLDER], ['NZ Warriors', REAL]) +
        li('is-result', 'U18 Girls', '10 - 12', 'Global Youth Sevens 2026 - U18 Girls · Pool Round 2 · Game 96 - Div 1 Girls Pool C: C2  v C4', ['USA Rugby U18 Girls', PLACEHOLDER], ['Nz Bucks', PLACEHOLDER]) +
        li('is-result', 'U16 Otro', '1 - 0', 'x · y · Game 1 - z', ['A', PLACEHOLDER], ['B', PLACEHOLDER]) +
        '</ul>';
    const ps = parsearPartidos(html);
    assert.equal(ps.length, 2); // la competencia desconocida se ignora
    const [g96, b262] = ps; // ordenados por número
    assert.equal(g96.numero, 96);
    assert.equal(g96.rama, 'girls');
    assert.equal(g96.estado, 'final');
    assert.deepEqual(g96.marcador, [10, 12]);
    assert.equal(g96.local.escudo, null);
    assert.equal(g96.cancha, 'Dilworth School 1');
    assert.equal(b262.estado, 'live');
    assert.deepEqual(b262.marcador, [38, 0]);
    assert.equal(b262.visita.escudo, 'https://dpf0m541u9zk8.cloudfront.net/ru/team/9900736.png');
    assert.equal(b262.fecha, '2026-12-20T17:40:00+13:00');
});

test('parsearZonas: nombre de la zona y equipos en el orden de la tabla', () => {
    const html =
        '<section class="gys-rxp-sec" data-comp="U18 Boys"><div class="gys-rxp-pool"><h5 class="gys-rxp-poolname">a</h5><div><table>' +
        '<tr><td class="gys-rxp-team"><span class="gys-rxp-name">Brave Rugby Academy</span></td></tr>' +
        '<tr><td class="gys-rxp-team"><span class="gys-rxp-name">M&#257;ngere Manix</span></td></tr></table></div></div></section>';
    assert.deepEqual(parsearZonas(html), [{ rama: 'boys', grupo: 'A', equipos: ['Brave Rugby Academy', 'Māngere Manix'] }]);
});
