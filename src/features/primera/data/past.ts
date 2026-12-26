/*
 * El formato del Super Rugby Américas y de la MLR: los equipos que jugaron antes y se pueden volver a sumar, y
 * cuántos pueden clasificar a los playoffs. En el Super Rugby Américas están todos los que pasaron,
 * también los que después siguieron con otro nombre (Ceibos es hoy Dogos y Olimpia Lions, Yacaré). En la MLR falta San
 * Diego, que se fusionó en California Legion. Los colores son aproximados. La valoración sale de cómo le fue contra los
 * que siguen: en la Superliga de 2021 Jaguares XV hizo 50 puntos, Olimpia Lions 23, Cobras 14 y Cafeteros 5. Puro.
 */
export interface Past { row: string; land: string; /** Las temporadas que jugó. */ years: string }
const p = (id: string, name: string, short: string, a: string, b: string, shorts: string, pattern: string, level: number, land: string, years: string): [string, Past] => [`club-${id}`, { row: `club-${id}|${name}|${short}|${a}|${b}|${shorts}|${pattern}|${level}|m|pro`, land, years }];
/** Por liga. Las que están acá dejan elegir el formato y crear una franquicia. */
export const PAST: Record<string, Record<string, Past>> = {
    sra: Object.fromEntries([
        p('cobras-brasil', 'Cobras Brasil', 'COB', '#0b7a3b', '#ffd400', '#1b3f94', 'liso', 61, 'BRA', '2021 a 2026'),
        p('american-raptors', 'American Raptors', 'RAP', '#14264f', '#c8202f', '#14264f', 'banda', 60, 'USA', '2023 y 2024'),
        p('cafeteros-pro', 'Cafeteros Pro', 'CAF', '#f7c600', '#6b2a1a', '#6b2a1a', 'aros', 56, 'COL', '2021 y 2022'),
        p('jaguares-xv', 'Jaguares XV', 'JAG', '#15181c', '#f28c1e', '#15181c', 'liso', 76, 'ARG', '2021 y 2022'),
        p('olimpia-lions', 'Olimpia Lions', 'OLI', '#ffffff', '#15181c', '#15181c', 'banda', 58, 'PAR', '2020 a 2022'),
        p('ceibos', 'Ceibos', 'CEI', '#c8202f', '#ffffff', '#15181c', 'liso', 69, 'ARG', '2020'),
        p('corinthians', 'Corinthians', 'COR', '#ffffff', '#15181c', '#15181c', 'liso', 52, 'BRA', '2020'),
    ]),
    // Los años son los del Super Rugby. Los sudafricanos hoy juegan en Europa: están en el catálogo con los demás clubes.
    'super-rugby': Object.fromEntries([
        p('jaguares', 'Jaguares', 'JAG', '#15181c', '#f26a21', '#15181c', 'liso', 84, 'ARG', '2016 a 2020'),
        p('sunwolves', 'Sunwolves', 'SUN', '#d7192d', '#f47b20', '#15181c', 'banda', 68, 'JPN', '2016 a 2020'),
        p('melbourne-rebels', 'Melbourne Rebels', 'REB', '#14213d', '#c8102e', '#14213d', 'liso', 75, 'AUS', '2011 a 2024'),
        p('southern-kings', 'Southern Kings', 'KIN', '#15181c', '#c8102e', '#15181c', 'banda', 68, 'RSA', '2013 a 2017'),
        p('cats', 'Cats', 'CAT', '#1b2145', '#c8102e', '#1b2145', 'mitades', 74, 'RSA', '1998 a 2006'),
    ]),
    'us-mlr': Object.fromEntries([
        p('utah-warriors', 'Utah Warriors', 'UTA', '#15181c', '#c9a14a', '#15181c', 'liso', 65, 'USA', '2018 a 2025'),
        p('houston-sabercats', 'Houston SaberCats', 'HOU', '#101820', '#f0b323', '#101820', 'aros', 66, 'USA', '2018 a 2025'),
        p('nola-gold', 'NOLA Gold', 'NOL', '#d4a72c', '#1a1a1a', '#1a1a1a', 'liso', 61, 'USA', '2018 a 2025'),
        p('miami-sharks', 'Miami Sharks', 'MIA', '#0fa3b1', '#15181c', '#15181c', 'banda', 60, 'USA', '2024 y 2025'),
        p('anthem-rc', 'Anthem RC', 'ANT', '#1b2a5c', '#c8202f', '#ffffff', 'liso', 52, 'USA', '2024 a 2026'),
        p('dallas-jackals', 'Dallas Jackals', 'DAL', '#b3202c', '#15181c', '#15181c', 'liso', 58, 'USA', '2022 a 2024'),
        p('rfc-los-angeles', 'RFC Los Angeles', 'RLA', '#1d3f8f', '#f2b632', '#1d3f8f', 'liso', 62, 'USA', '2024 y 2025'),
        p('rugby-atl', 'Rugby ATL', 'ATL', '#15181c', '#c8202f', '#15181c', 'liso', 65, 'USA', '2020 a 2023'),
        p('toronto-arrows', 'Toronto Arrows', 'TOR', '#12325f', '#7cc0ea', '#12325f', 'aros', 60, 'CAN', '2019 a 2023'),
        p('rugby-new-york', 'Rugby New York', 'NYR', '#f26a21', '#14264f', '#14264f', 'liso', 66, 'USA', '2019 a 2023'),
        p('austin-gilgronis', 'Austin Gilgronis', 'AUS', '#15181c', '#f26a21', '#15181c', 'banda', 66, 'USA', '2018 a 2022'),
        p('la-giltinis', 'LA Giltinis', 'LAG', '#ef5fa0', '#1fb5b8', '#15181c', 'liso', 68, 'USA', '2021 y 2022'),
        p('colorado-raptors', 'Colorado Raptors', 'COL', '#7a1f2b', '#c9a14a', '#15181c', 'liso', 62, 'USA', '2018 a 2020'),
    ]),
    // Los colores son aproximados.
    supercopa: Object.fromEntries([
        p('tel-aviv-heat', 'Tel Aviv Heat', 'TAH', '#f26a21', '#15181c', '#15181c', 'liso', 66, 'ISR', '2021 a 2023'),
    ]),
};
const ANTES = new Set(Object.values(PAST).flatMap((l) => Object.keys(l)));
/** Un equipo que ya no juega: solo está en los torneos de antes o si se lo suma a mano. */
export const yaNoJuega = (id: string) => id.startsWith('vint-') || ANTES.has(id);
/** El más grande que entra: con menos de siete equipos, cuatro; de siete a nueve, seis; desde diez, ocho. */
export const maxCut = (teams: number) => (teams < 7 ? 4 : teams < 10 ? 6 : 8);
export const cuts = (teams: number) => [2, 4, 6, 8].filter((n) => n <= maxCut(teams) && n < teams);
