/*
 * El formato del Super Rugby Américas y de la MLR: los equipos que jugaron antes y se pueden volver a sumar, y
 * cuántos pueden clasificar a los playoffs. En el Super Rugby Américas están todos los que pasaron,
 * también los que después siguieron con otro nombre (Ceibos es hoy Dogos y Olimpia Lions, Yacaré). En la MLR falta San
 * Diego, que se fusionó en California Legion. Los colores son aproximados. La valoración sale de cómo le fue contra los
 * que siguen: en la Superliga de 2021 Jaguares XV hizo 50 puntos, Olimpia Lions 23, Cobras 14 y Cafeteros 5. Puro.
 */
export interface Past { /** Como en el catálogo. `was`, al final: la huella del nombre de antes (`nombres.ts`). */ row: string; land: string; /** Las temporadas que jugó. */ years: string }
const p = (id: string, name: string, short: string, a: string, b: string, shorts: string, pattern: string, level: number, land: string, years: string, q?: { was: number }): [string, Past] => [`club-${id}`, { row: `club-${id}|${name}|${short}|${a}|${b}|${shorts}|${pattern}|${level}|m|pro${q ? `|${q.was}` : ''}`, land, years }];
/** Por liga. Las que están acá dejan elegir el formato y crear una franquicia. */
export const PAST: Record<string, Record<string, Past>> = {
    sra: Object.fromEntries([
        p('cobras-brasil', 'São Paulo Auriverde', 'SPA', '#0b7a3b', '#ffd400', '#1b3f94', 'liso', 61, 'BRA', '2021 a 2026', { was: 1414908012 }),
        p('american-raptors', 'Glendale Navy', 'GLN', '#14264f', '#c8202f', '#14264f', 'banda', 60, 'USA', '2023 y 2024', { was: 602407650 }),
        p('cafeteros-pro', 'Medellín Café', 'MEC', '#f7c600', '#6b2a1a', '#6b2a1a', 'aros', 56, 'COL', '2021 y 2022', { was: 702815814 }),
        p('jaguares-xv', 'Buenos Aires Negro y Naranja', 'BAN', '#15181c', '#f28c1e', '#15181c', 'liso', 76, 'ARG', '2021 y 2022', { was: 1494706123 }),
        p('olimpia-lions', 'Asunción Blanquinegro', 'ASB', '#ffffff', '#15181c', '#15181c', 'banda', 58, 'PAR', '2020 a 2022', { was: 485085869 }),
        p('ceibos', 'Córdoba Colorado', 'COC', '#c8202f', '#ffffff', '#15181c', 'liso', 69, 'ARG', '2020', { was: 1352088300 }),
        p('corinthians', 'São Paulo Alvinegro', 'SPN', '#ffffff', '#15181c', '#15181c', 'liso', 52, 'BRA', '2020', { was: 2822702289 }),
    ]),
    // Los años son los del Super Rugby. Los sudafricanos hoy juegan en Europa: están en el catálogo con los demás clubes.
    'super-rugby': Object.fromEntries([
        p('jaguares', 'Buenos Aires Naranja', 'BUA', '#15181c', '#f26a21', '#15181c', 'liso', 84, 'ARG', '2016 a 2020', { was: 3435302159 }),
        p('sunwolves', 'Tokyo Red', 'TOR', '#d7192d', '#f47b20', '#15181c', 'banda', 68, 'JPN', '2016 a 2020', { was: 3304918201 }),
        p('melbourne-rebels', 'Melbourne Navy', 'MEN', '#14213d', '#c8102e', '#14213d', 'liso', 75, 'AUS', '2011 a 2024', { was: 37975125 }),
        p('southern-kings', 'Port Elizabeth Black', 'POL', '#15181c', '#c8102e', '#15181c', 'banda', 68, 'RSA', '2013 a 2017', { was: 205290577 }),
        p('cats', 'Johannesburg Navy', 'JON', '#1b2145', '#c8102e', '#1b2145', 'mitades', 74, 'RSA', '1998 a 2006', { was: 492426940 }),
    ]),
    'us-mlr': Object.fromEntries([
        p('utah-warriors', 'Salt Lake Black', 'SLB', '#15181c', '#c9a14a', '#15181c', 'liso', 65, 'USA', '2018 a 2025', { was: 2900963680 }),
        p('houston-sabercats', 'Houston Black', 'HOB', '#101820', '#f0b323', '#101820', 'aros', 66, 'USA', '2018 a 2025', { was: 547257093 }),
        p('nola-gold', 'New Orleans Black', 'NOB', '#d4a72c', '#1a1a1a', '#1a1a1a', 'liso', 61, 'USA', '2018 a 2025', { was: 844134313 }),
        p('miami-sharks', 'Miami Teal', 'MIT', '#0fa3b1', '#15181c', '#15181c', 'banda', 60, 'USA', '2024 y 2025', { was: 2297548922 }),
        p('anthem-rc', 'Charlotte Navy', 'CHN', '#1b2a5c', '#c8202f', '#ffffff', 'liso', 52, 'USA', '2024 a 2026', { was: 493086287 }),
        p('dallas-jackals', 'Dallas Red', 'DAR', '#b3202c', '#15181c', '#15181c', 'liso', 58, 'USA', '2022 a 2024', { was: 750285969 }),
        p('rfc-los-angeles', 'Los Angeles Blue', 'ANL', '#1d3f8f', '#f2b632', '#1d3f8f', 'liso', 62, 'USA', '2024 y 2025', { was: 57280937 }),
        p('rugby-atl', 'Atlanta Black', 'ATB', '#15181c', '#c8202f', '#15181c', 'liso', 65, 'USA', '2020 a 2023', { was: 3914062463 }),
        p('toronto-arrows', 'Toronto Blue', 'TOB', '#12325f', '#7cc0ea', '#12325f', 'aros', 60, 'CAN', '2019 a 2023', { was: 2834491828 }),
        p('rugby-new-york', 'New York Orange', 'NYO', '#f26a21', '#14264f', '#14264f', 'liso', 66, 'USA', '2019 a 2023', { was: 3761746125 }),
        p('austin-gilgronis', 'Austin Orange', 'AUO', '#15181c', '#f26a21', '#15181c', 'banda', 66, 'USA', '2018 a 2022', { was: 1117471363 }),
        p('la-giltinis', 'Los Angeles Pink', 'ANP', '#ef5fa0', '#1fb5b8', '#15181c', 'liso', 68, 'USA', '2021 y 2022', { was: 2164950077 }),
        p('colorado-raptors', 'Glendale Maroon', 'GLM', '#7a1f2b', '#c9a14a', '#15181c', 'liso', 62, 'USA', '2018 a 2020', { was: 2295245095 }),
    ]),
    // Los colores son aproximados.
    supercopa: Object.fromEntries([
        p('tel-aviv-heat', 'Tel Aviv Orange', 'TAO', '#f26a21', '#15181c', '#15181c', 'liso', 66, 'ISR', '2021 a 2023', { was: 2258146520 }),
    ]),
};
const ANTES = new Set(Object.values(PAST).flatMap((l) => Object.keys(l)));
/** Un equipo que ya no juega: solo está en los torneos de antes o si se lo suma a mano. */
export const yaNoJuega = (id: string) => id.startsWith('vint-') || ANTES.has(id);
/** El más grande que entra: con menos de siete equipos, cuatro; de siete a nueve, seis; desde diez, ocho; desde veinticuatro, dieciséis. */
export const maxCut = (teams: number) => (teams < 7 ? 4 : teams < 10 ? 6 : teams < 24 ? 8 : 16);
export const cuts = (teams: number) => [2, 4, 6, 8, 16].filter((n) => n <= maxCut(teams) && n < teams);
