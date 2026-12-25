import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { detectar, rutaSinTraducir, type IdiomaTraducido } from './idiomas.ts';
import { traducirFecha } from './fechas.ts';
import { paises } from './paises.ts';
import { crearTraductor, type Textos } from './traductor.ts';
import { leer } from '../../scripts/idiomas/armar.mjs';

const OTROS: IdiomaTraducido[] = ['en', 'pt', 'fr', 'it'];
const textos = (i: IdiomaTraducido) => JSON.parse(readFileSync(new URL(`./textos/${i}.json`, import.meta.url), 'utf8')) as Textos;
const CHROME = 'Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36';

test('la planilla está sana y los archivos de cada idioma salen de ella', () => {
    const { salida, errores } = leer();
    assert.deepEqual(errores, []);
    for (const i of OTROS) assert.deepEqual(textos(i), salida[i], `${i}.json quedó viejo: correr node scripts/idiomas/armar.mjs`);
});

test('el teléfono en inglés de un argentino no le cambia el idioma', () => {
    assert.equal(detectar({ idiomas: ['en-US', 'en'], zona: 'America/Argentina/Buenos_Aires', agente: CHROME }), 'es');
    assert.equal(detectar({ idiomas: ['en-GB'], zona: 'Europe/Madrid', agente: CHROME }), 'es');
});

test('afuera manda el idioma del navegador, y lo que no hablamos va en inglés', () => {
    const en = (idiomas: string[], zona: string) => detectar({ idiomas, zona, agente: CHROME });
    assert.equal(en(['pt-BR', 'en'], 'America/Sao_Paulo'), 'pt');
    assert.equal(en(['fr-FR'], 'Europe/Paris'), 'fr');
    assert.equal(en(['it'], 'Europe/Rome'), 'it');
    assert.equal(en(['es-419', 'en'], 'America/New_York'), 'es');
    assert.equal(en(['de-DE'], 'Europe/Berlin'), 'en');
    assert.equal(en(['de-DE', 'fr'], 'Europe/Zurich'), 'fr');
});

test('los buscadores siguen leyendo el sitio en español', () => {
    const agente = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
    assert.equal(detectar({ idiomas: ['en-US'], zona: 'America/Los_Angeles', agente }), 'es');
});

test('los paneles y la transmisión no se traducen', () => {
    for (const r of ['/admin', '/admin/super', '/club-admin/x', '/overlay/1']) assert.equal(rutaSinTraducir(r), true, r);
    for (const r of ['/', '/tournaments/1', '/administrar']) assert.equal(rutaSinTraducir(r), false, r);
});

test('fechas', () => {
    assert.equal(traducirFecha('jueves, 24 de diciembre de 2026', 'en'), 'Thursday, 24 December 2026');
    assert.equal(traducirFecha('jueves, 24 de diciembre', 'pt'), 'quinta-feira, 24 de dezembro');
    assert.equal(traducirFecha('24 de diciembre', 'fr'), '24 décembre');
    assert.equal(traducirFecha('JUE 24 DIC', 'en'), 'THU 24 DEC');
    assert.equal(traducirFecha('mar 24 mar', 'en'), 'Tue 24 Mar');
    assert.equal(traducirFecha('mar, 24/12', 'it'), 'mar, 24/12');
    assert.equal(traducirFecha('24 de diciembre a las 15:30', 'en'), '24 December at 15:30');
});

test('un nombre que parece fecha queda igual', () => {
    for (const n of ['9 de Julio', '9 DE JULIO', '25 de Mayo', 'Julio', 'Abril', 'Domingo', 'Mar del Plata', 'Julio Domingo', 'MAR', '15:30', '9 de Julio R.C.']) {
        assert.equal(traducirFecha(n, 'en'), null, n);
    }
});

test('traduce exacto, con huecos, en mayúsculas y por partes', () => {
    const t = crearTraductor('en', { Partidos: 'Matches', 'Fecha {1n}': 'Round {1}', 'Ganó {1}': '{1} won', 'Tabla de posiciones': 'Standings', Local: 'Home', 'Votá.': 'Vote.' }, paises('en'));
    assert.equal(t.traducir(' Partidos '), ' Matches ');
    assert.equal(t.traducir('Fecha 5 · Partidos'), 'Round 5 · Matches');
    assert.equal(t.traducir('TABLA DE POSICIONES'), 'STANDINGS');
    assert.equal(t.traducir('Partidos →'), 'Matches →');
    assert.equal(t.traducir('Ganó SIC'), 'SIC won');
    assert.equal(t.traducir('Ganó Escocia'), 'Scotland won');
    assert.equal(t.traducir('Nueva Zelanda'), 'New Zealand');
    // Lo que no conoce queda entero en español, no por la mitad.
    assert.equal(t.traducir('Fecha especial'), 'Fecha especial');
    assert.equal(t.traducir('Juan: Local'), 'Juan: Local');
    assert.equal(t.traducir('Votá. Una frase que nadie tradujo todavía.'), 'Votá. Una frase que nadie tradujo todavía.');
});

test('nombres de clubes, torneos y personas no cambian en ningún idioma', () => {
    const nombres = [
        'Club Atlético San Isidro', 'CURDA', 'Tala Rugby Club', 'Victoria', '9 de Julio (Rio Iii)', '15 de Diciembre', 'Jockey Club Córdoba', 'Universitario', 'Los Tordos',
        'Top 12 de la URBA', 'Torneo Regional del Litoral', 'Súper Rugby Américas', 'Copa de Oro', 'Marcos Fuente', 'Fuente', 'Santiago Carreras', 'Carreras', 'Juan Cruz Mallía', 'Newman', 'La Tablada', 'Duendes',
    ];
    for (const i of OTROS) {
        const t = crearTraductor(i, textos(i), paises(i));
        for (const n of nombres) assert.equal(t.traducir(n), n, i);
    }
});

test('lo que depende del lugar: "Apertura" es un puesto en una ficha y un torneo en el resto', () => {
    const t = crearTraductor('en', { 'puesto:Apertura': 'Fly-half', 'columna:G': 'W', 'columna:PC': 'PA' });
    assert.equal(t.traducir('Apertura', 'puesto'), 'Fly-half');
    assert.equal(t.traducir('Apertura · Club Newman', 'puesto'), 'Fly-half · Club Newman');
    assert.equal(t.traducir('Apertura'), 'Apertura');
    assert.equal(t.traducir('G', 'columna'), 'W');
    assert.equal(t.traducir('G'), 'G');
    assert.equal(t.traducir('PC'), 'PC');
});

test('reconoce la misma palabra con otras mayúsculas o sin tilde', () => {
    const t = crearTraductor('en', { Estadísticas: 'Statistics' });
    assert.equal(t.traducir('ESTADÍSTICAS'), 'STATISTICS');
    assert.equal(t.traducir('Estadisticas'), 'Statistics');
});
