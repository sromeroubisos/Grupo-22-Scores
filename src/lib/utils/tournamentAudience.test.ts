import test from 'node:test';
import assert from 'node:assert/strict';

import {
    AUDIENCE_LABELS,
    isDualAudienceTournament,
    matchesTournamentAudience,
    resolveTournamentAudience, isInternationalYouthRugby } from './tournamentAudience.ts';

/**
 * La regla del segmento, escrita como se lee en pantalla.
 *
 * La pestaña no es "Juveniles" a secas: es "Juveniles/Reserva", y adentro entran
 * dos cosas distintas —los menores y los segundos equipos— por dos caminos
 * distintos. Lo que estos casos fijan es el ORDEN en que se miran las pistas,
 * que es donde estaba el agujero: la portada resuelve un partido sólo por el
 * nombre del torneo, sin grado ni categoría a mano.
 */

test('un torneo de menores cae solo en juveniles/reserva, sin cargarlo a mano', () => {
    // El caso de la captura: así llega el nombre desde el feed de partidos.
    assert.equal(
        resolveTournamentAudience({ name: 'URBA: Menores de 15 - Segunda Rueda - Fase Regular' }),
        'juveniles',
    );
    assert.equal(resolveTournamentAudience({ name: 'Menores de 19' }), 'juveniles');
    assert.equal(resolveTournamentAudience({ ageGrade: 'M15' }), 'juveniles');
    assert.equal(resolveTournamentAudience({ ageGrade: 'U20' }), 'juveniles');
});

test('la reserva entra por las tres grafías, venga de donde venga', () => {
    for (const grado of ['Intermedia', 'Preintermedia', 'Pre Intermedia', 'Pre-Intermedia', 'Reserva']) {
        assert.equal(
            resolveTournamentAudience({ subcategory: grado }),
            'juveniles',
            `subcategory ${grado}`,
        );
        assert.equal(
            resolveTournamentAudience({ name: `Top 14 - ${grado}` }),
            'juveniles',
            `nombre ${grado}`,
        );
    }

    // El super admin también puede decirlo como grado de edad.
    assert.equal(resolveTournamentAudience({ ageGrade: 'Reserva' }), 'juveniles');
});

test('la reserva le gana al age_grade, que dice mayores con razón', () => {
    // Son adultos: `age_grade` no miente. Pero el equipo que juega la Intermedia
    // del Top 14 no es el primero del club, y la portada es del primero.
    assert.equal(
        resolveTournamentAudience({ ageGrade: 'mayores', subcategory: 'Intermedia' }),
        'juveniles',
    );
    assert.equal(
        resolveTournamentAudience({ ageGrade: 'Mayores (Adults)', name: 'PRIMERA A - Intermedia' }),
        'juveniles',
    );
});

test('el grado que carga el super admin le gana al nombre', () => {
    // Éste es el "a menos que lo especifique el super admin": el nombre dice
    // menores, el grado dice mayores, y manda el grado.
    assert.equal(
        resolveTournamentAudience({ ageGrade: 'Mayores (Adults)', name: 'Copa Menores de Veteranos' }),
        'mayores',
    );

    // Y al revés: un nombre de mayores marcado como juvenil se va igual.
    assert.equal(
        resolveTournamentAudience({ ageGrade: 'Juveniles', name: 'Primera División' }),
        'juveniles',
    );
    assert.equal(resolveTournamentAudience({ isYouth: true, name: 'Top 14' }), 'juveniles');
});

test('la portada de mayores no se lleva puesto lo que no reconoce', () => {
    // Sin ninguna pista, un torneo sigue entrando en la portada: es lo que
    // permite que el filtro de la home no borre partidos de la API que llegan
    // sin catálogo.
    assert.equal(resolveTournamentAudience({ name: 'Champions Cup' }), 'mayores');
    assert.equal(resolveTournamentAudience({}), 'mayores');

    assert.equal(resolveTournamentAudience({ name: 'Top 14' }), 'mayores');
    assert.equal(resolveTournamentAudience({ name: 'URBA Top 12 - Superior' }), 'mayores');
    assert.equal(resolveTournamentAudience({ ageGrade: 'mayores' }), 'mayores');
});

test('el rótulo de la pestaña nombra las dos cosas que hay adentro', () => {
    assert.equal(AUDIENCE_LABELS.mayores, 'Mayores');
    assert.equal(AUDIENCE_LABELS.juveniles, 'Juveniles/Reserva');
});

/**
 * La puerta de los dos segmentos.
 *
 * `resolveTournamentAudience` sigue contestando *qué es* el torneo —y el
 * Argentino Juvenil es de juveniles, eso no cambia—: lo que se agrega es *dónde
 * se muestra*, que es otra pregunta y por eso es otra función. Los casos fijan
 * las dos mitades: que el torneo entre en las dos pestañas, y que nadie más se
 * cuele por el camino nuevo.
 */
test('el Argentino Juvenil entra en las dos pestañas sin dejar de ser juvenil', () => {
    const torneo = { name: 'Campeonato Argentino Juvenil M17 - Zona Campeonato' };

    // Lo que ES no cambia: el grado sigue mandándolo a juveniles.
    assert.equal(resolveTournamentAudience(torneo), 'juveniles');
    assert.equal(resolveTournamentAudience({ ageGrade: 'M17' }), 'juveniles');

    // Lo que cambia es DÓNDE se muestra.
    assert.equal(isDualAudienceTournament(torneo), true);
    assert.equal(matchesTournamentAudience(torneo, 'juveniles'), true);
    assert.equal(matchesTournamentAudience(torneo, 'mayores'), true);

    // Por las tres vías con las que llega el nombre, porque cada pantalla tiene
    // una distinta a mano.
    assert.equal(isDualAudienceTournament({ displayName: 'Campeonato Argentino Juvenil M18' }), true);
    assert.equal(isDualAudienceTournament({ originalName: 'Campeonato Argentino Juvenil M17 - Zona Ascenso' }), true);
});

test('el Nacional de Clubes Campeones M17 entra en las dos pestañas sin dejar de ser juvenil', () => {
    const torneo = { name: 'Torneo Nacional de Clubes Campeones M17' };

    assert.equal(resolveTournamentAudience({ ...torneo, ageGrade: 'M17' }), 'juveniles');
    assert.equal(isDualAudienceTournament(torneo), true);
    assert.equal(matchesTournamentAudience(torneo, 'mayores'), true);
    assert.equal(matchesTournamentAudience(torneo, 'juveniles'), true);

    // Un torneo de clubes M17 cualquiera sigue solo en juveniles.
    assert.equal(isDualAudienceTournament({ name: 'Torneo Cordobés M17 "A"' }), false);
    assert.equal(isDualAudienceTournament({ name: 'Campeones de Clubes M17 Regional' }), false);
});

test('los Argentinos de Seleccionados de hockey entran en las dos pestañas sin dejar de ser juveniles', () => {
    // Como los escribe el importador de la CAH (singular y plural) y como los
    // dice la gente ("de Selecciones"). Son Sub 14/16/19 —siguen siendo
    // juveniles— pero son selecciones provinciales, y van a la portada.
    for (const nombre of [
        'Campeonatos Argentinos de Seleccionados Sub 16 A Damas',
        'Campeonato Argentino de Seleccionados Sub 19 Caballeros',
        'Campeonatos Argentinos de Seleccionados Promocionales Sub 14 Damas',
        'Campeonato Argentino de Selecciones Sub 19 Damas',
    ]) {
        assert.equal(resolveTournamentAudience({ name: nombre }), 'juveniles', nombre);
        assert.equal(isDualAudienceTournament({ name: nombre }), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'mayores'), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'juveniles'), true, nombre);
    }

    // El Argentino de CLUBES de la misma confederación no es de selecciones:
    // sigue sólo en su pestaña.
    assert.equal(isDualAudienceTournament({ name: 'Campeonato Argentino de Clubes Sub 16 A Caballeros' }), false);
});

test('el U18 y el U20 Championship de Rugby Europe entran en las dos pestañas; el resto de Rugby Europe, en la suya', () => {
    for (const nombre of ['Rugby Europe U18 Championship', 'Rugby Europe U20 Championship', 'Rugby Europe U-18 Championship']) {
        assert.equal(resolveTournamentAudience({ name: nombre }), 'juveniles', nombre);
        assert.equal(isDualAudienceTournament({ name: nombre }), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'mayores'), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'juveniles'), true, nombre);
    }

    // Las de mayores siguen en la suya, y un torneo juvenil de clubes tampoco pasa a las dos.
    for (const nombre of ["Rugby Europe Men's Trophy", 'Rugby Europe Super Cup', "Rugby Europe Women's Conference"]) {
        assert.equal(isDualAudienceTournament({ name: nombre }), false, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'juveniles'), false, nombre);
    }
    assert.equal(isDualAudienceTournament({ name: 'Torneo Beto Jofré M16' }), false);
});

test('el M16 Desarrollo de seleccionados entra en las dos pestañas y los Desarrollo de clubes no', () => {
    for (const nombre of [
        'M16 Desarrollo Norte',
        'M16 Desarrollo Sur',
        'Torneo Nacional Desarrollo M16 - Copa de Oro',
        'Torneo Nacional Desarrollo M16 - Copa de Plata',
    ]) {
        assert.equal(isDualAudienceTournament({ name: nombre }), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'mayores'), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'juveniles'), true, nombre);
    }

    // Nombres reales de la URBA: M16 y "Desarrollo" en el mismo nombre, pero son
    // de clubes y siguen sólo en juveniles.
    for (const nombre of [
        'URBA: Juveniles - Segunda rueda - M 16 - Grupo I - Desarrollo',
        'URBA: Juveniles - Segunda Rueda - M16 - Grupo l - Desarrollo',
        'URBA: Menores de 16 - Segunda Rueda - G1 Desarrollo',
        'URBA: Desarrollo - Superior',
    ]) {
        assert.equal(isDualAudienceTournament({ name: nombre }), false, nombre);
    }
});

test('el amistoso de seleccionados entra en las dos pestañas y el de un club no', () => {
    // El feed nombra al amistoso con su round_label (ver /api/matches).
    for (const nombre of [
        'Amistoso de seleccionados M19 · Academia Italiana 2026',
        'Amistosos internacionales de seleccionados M20',
        'Amistoso Internacional',
    ]) {
        assert.equal(isDualAudienceTournament({ name: nombre }), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'mayores'), true, nombre);
        assert.equal(matchesTournamentAudience({ name: nombre }, 'juveniles'), true, nombre);
    }

    // El de pretemporada de un club sigue en mayores; el de una M19 de club, en
    // juveniles. Ninguno de los dos va a las dos.
    assert.equal(isDualAudienceTournament({ name: 'Amistoso internacional · 2026' }), false);
    assert.equal(isDualAudienceTournament({ name: 'Amistoso de pretemporada · 2026/27' }), false);
    assert.equal(matchesTournamentAudience({ name: 'Amistoso de pretemporada · 2026/27' }, 'mayores'), true);
    assert.equal(isDualAudienceTournament({ name: 'Amistoso M19 · Hindú vs CASI' }), false);
    assert.equal(matchesTournamentAudience({ name: 'Amistoso M19 · Hindú vs CASI' }, 'mayores'), false);
    assert.equal(matchesTournamentAudience({ name: 'Amistoso M19 · Hindú vs CASI' }, 'juveniles'), true);
});

test('la puerta no se lleva puesto ningún otro torneo', () => {
    // El resto de los juveniles sigue sólo en su pestaña: si esto se rompe, la
    // portada se llena de M15 y el segmento deja de servir para nada.
    for (const nombre of [
        'URBA: Menores de 15 - Segunda Rueda - Fase Regular',
        'Juveniles - Primera rueda - M16 - Grupo II',
        'Top 14 - Intermedia',
        'Campeonato Argentino de Mayores',
    ]) {
        assert.equal(isDualAudienceTournament({ name: nombre }), false, nombre);
    }

    assert.equal(matchesTournamentAudience({ name: 'Menores de 19' }, 'mayores'), false);
    assert.equal(matchesTournamentAudience({ name: 'Menores de 19' }, 'juveniles'), true);
    assert.equal(matchesTournamentAudience({ name: 'Top 14' }, 'mayores'), true);
    assert.equal(matchesTournamentAudience({ name: 'Top 14' }, 'juveniles'), false);
});

test('"all" deja pasar todo: es el selector de ligas sin pestañas', () => {
    // Mayores, juveniles, reserva y un torneo dual entran juntos; cada unión los
    // separa por dentro (Competiciones / Reserva / Juveniles).
    assert.equal(matchesTournamentAudience({ name: 'Top 14' }, 'all'), true);
    assert.equal(matchesTournamentAudience({ name: 'Menores de 19' }, 'all'), true);
    assert.equal(matchesTournamentAudience({ name: 'URBA: Top 14 - Intermedia', subcategory: 'Intermedia' }, 'all'), true);
    assert.equal(matchesTournamentAudience({ name: 'Campeonato Argentino Juvenil M17' }, 'all'), true);
});

test('el Seven del Fin del Mundo (masculino, M17 y femenino) va en los dos segmentos', () => {
    for (const name of ['Seven del Fin del Mundo', 'Seven del Fin del Mundo M17', 'Seven del Fin del Mundo (Femenino)']) {
        assert.equal(matchesTournamentAudience({ name }, 'mayores'), true, name);
        assert.equal(matchesTournamentAudience({ name }, 'juveniles'), true, name);
    }
});

test('todos los internacionales juveniles de selecciones van en los dos segmentos', () => {
    const adentro = [
        'Asia Rugby M19', 'Asia Rugby U18 Boys Sevens', 'Asia Rugby U20 Women\'s Sevens',
        'U20 Six Nations', 'Seis Naciones M20', 'Rugby Championship U20 2025', 'U20 Rugby Championship',
        'World Rugby U20 Championship', 'World Championship U20', 'Junior World Championship', 'U20 Trophy',
        'International Series U20', 'U20 Challenger', 'Rugby Europe U18 Championship', 'Trofeo Barthés M20',
        'Sudamericano M18 Asunción', 'Sudamericano M20', 'Global Youth Sevens Auckland M18', 'Global Youth Sevens Auckland M18 (Femenino)',
    ];
    for (const name of adentro) {
        assert.equal(isInternationalYouthRugby(name), true, name);
        assert.equal(matchesTournamentAudience({ name }, 'mayores'), true, name);
        assert.equal(matchesTournamentAudience({ name }, 'juveniles'), true, name);
    }
    // Clubes, otros deportes y torneos mayores: cada uno en lo suyo.
    const afuera = [
        'SWEDEN: SuperElit U20', 'WORLD: WCH U20 IA', 'WORLD: World Championship U17', 'ITF MEN - SINGLES: M15 Madrid (Spain), clay',
        'FRANCE: Espoirs U21', 'Torneo M17 COPA TREBOL (Mar del Plata)', 'Asia Rugby Division 1', 'M19 URBA Grupo 1',
    ];
    for (const name of afuera) assert.equal(isInternationalYouthRugby(name), false, name);
    assert.equal(matchesTournamentAudience({ name: 'M19 URBA Grupo 1' }, 'mayores'), false);
});
