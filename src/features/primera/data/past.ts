/*
 * El formato del Super Rugby Américas y de la MLR: los equipos que jugaron antes y se pueden volver a sumar, y
 * cuántos pueden clasificar a los playoffs. No están los que hoy siguen con otro nombre (Ceibos es Dogos, Olimpia
 * Lions es Yacaré, San Diego se fusionó en California Legion). Los colores y las valoraciones son aproximados. Puro.
 */
export interface Past { row: string; land: string; /** Las temporadas que jugó. */ years: string }
const p = (id: string, name: string, short: string, a: string, b: string, shorts: string, pattern: string, level: number, land: string, years: string): [string, Past] => [`club-${id}`, { row: `club-${id}|${name}|${short}|${a}|${b}|${shorts}|${pattern}|${level}|m|pro`, land, years }];
/** Por liga. Las que están acá dejan elegir el formato y crear una franquicia. */
export const PAST: Record<string, Record<string, Past>> = {
    sra: Object.fromEntries([
        p('cobras-brasil', 'Cobras Brasil', 'COB', '#0b7a3b', '#ffd400', '#1b3f94', 'liso', 62, 'BRA', '2021 a 2026'),
        p('american-raptors', 'American Raptors', 'RAP', '#14264f', '#c8202f', '#14264f', 'banda', 62, 'USA', '2023 y 2024'),
        p('cafeteros-pro', 'Cafeteros Pro', 'CAF', '#f7c600', '#6b2a1a', '#6b2a1a', 'aros', 60, 'COL', '2021 y 2022'),
        p('jaguares-xv', 'Jaguares XV', 'JAG', '#15181c', '#f28c1e', '#15181c', 'liso', 67, 'ARG', '2021 y 2022'),
    ]),
    'us-mlr': Object.fromEntries([
        p('utah-warriors', 'Utah Warriors', 'UTA', '#15181c', '#c9a14a', '#15181c', 'liso', 70, 'USA', '2018 a 2025'),
        p('houston-sabercats', 'Houston SaberCats', 'HOU', '#101820', '#f0b323', '#101820', 'aros', 71, 'USA', '2018 a 2025'),
        p('nola-gold', 'NOLA Gold', 'NOL', '#d4a72c', '#1a1a1a', '#1a1a1a', 'liso', 69, 'USA', '2018 a 2025'),
        p('miami-sharks', 'Miami Sharks', 'MIA', '#0fa3b1', '#15181c', '#15181c', 'banda', 68, 'USA', '2024 y 2025'),
        p('anthem-rc', 'Anthem RC', 'ANT', '#1b2a5c', '#c8202f', '#ffffff', 'liso', 62, 'USA', '2024 a 2026'),
        p('dallas-jackals', 'Dallas Jackals', 'DAL', '#b3202c', '#15181c', '#15181c', 'liso', 67, 'USA', '2022 a 2024'),
        p('toronto-arrows', 'Toronto Arrows', 'TOR', '#12325f', '#7cc0ea', '#12325f', 'aros', 67, 'CAN', '2019 a 2023'),
        p('rugby-new-york', 'Rugby New York', 'NYR', '#f26a21', '#14264f', '#14264f', 'liso', 70, 'USA', '2019 a 2023'),
        p('austin-gilgronis', 'Austin Gilgronis', 'AUS', '#15181c', '#f26a21', '#15181c', 'banda', 69, 'USA', '2018 a 2022'),
        p('la-giltinis', 'LA Giltinis', 'LAG', '#ef5fa0', '#1fb5b8', '#15181c', 'liso', 71, 'USA', '2021 y 2022'),
        p('colorado-raptors', 'Colorado Raptors', 'COL', '#7a1f2b', '#c9a14a', '#15181c', 'liso', 67, 'USA', '2018 a 2020'),
    ]),
};
/** El más grande que entra: con menos de siete equipos, cuatro; de siete a nueve, seis; desde diez, ocho. */
export const maxCut = (teams: number) => (teams < 7 ? 4 : teams < 10 ? 6 : 8);
export const cuts = (teams: number) => [2, 4, 6, 8].filter((n) => n <= maxCut(teams) && n < teams);
