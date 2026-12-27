/*
 * El Modo carrera con el formato de otra época: qué equipos jugaban, en qué conferencias y cuántos iban a los playoffs. Los
 * del Super Rugby salen de los torneos de `vintage.ts`; los demás están escritos acá. También dice qué clubes que hoy
 * juegan en otra liga se pueden sumar a la que dejaron. Puro.
 */
import { PAST } from './past.ts';
import { vintageById } from './vintage.ts';

export interface Era { id: string; /** Los años en que se jugó así. */ years: string; /** Cómo se llamaba el torneo, si no era como hoy. */ title?: string; /** Lo que ese formato tenía de distinto y no se ve en los equipos ni en el corte. */ how?: string; teams: string[]; /** Veces que juegan todos o, con conferencias, los de la misma. */ laps: 1 | 2; cut: number; conf?: Conf }
/** Cómo se lo nombra al elegirlo: primero los años. */
export const eraName = (e: Pick<Era, 'years' | 'title'>) => (e.title ? `${e.years} · ${e.title}` : e.years);
/** Las conferencias: quién va en cada una y contra cuántos de cada una de las otras se juega. */
export interface Conf { names: string[]; of: string[][]; cross: number; /** Cómo se ordena: `general`, una sola tabla por puntos; `grupos`, una tabla por conferencia. Si falta, la general con los punteros de cada una arriba. */ mode?: 'general' | 'grupos' }
/** Las provincias de antes que hoy son una franquicia. */
const HEIR: Record<string, string> = { 'vint-northern-transvaal': 'club-bulls', 'vint-transvaal': 'club-lions', 'club-western-province': 'club-stormers', 'club-natal-sharks': 'club-sharks' };
const now = (id: string) => HEIR[id] ?? id, ids = (t: string) => t.split(' ').map((id) => (/^(za|ru|ge)-/.test(id) ? id : `club-${id}`));
const sup = (id: string, years: string, cut: number, cross?: number, title?: string): Era => {
    const v = vintageById(id)!, zones = v.shape.zones;
    return { id, years, ...(title ? { title } : {}), teams: v.teams.map(now), laps: cross === undefined ? 1 : 2, cut, ...(zones && cross !== undefined ? { conf: { names: zones.map((z) => z.name), of: zones.map((z) => z.ids.map(now)), cross } } : {}) };
};
const conf = (cross: number, l: [string, string][]): Pick<Era, 'teams' | 'conf'> => ({ teams: l.flatMap(([, t]) => ids(t)), conf: { names: l.map(([q]) => q), of: l.map(([, t]) => ids(t)), cross } });
const table = (id: string, years: string, laps: 1 | 2, cut: number, teams: string, title?: string, how?: string): Era => ({ id, years, ...(title ? { title } : {}), ...(how ? { how } : {}), laps, cut, teams: ids(teams) });
const groups = (id: string, years: string, cut: number, cross: number, l: [string, string][], title?: string, how?: string): Era => ({ id, years, ...(title ? { title } : {}), ...(how ? { how } : {}), laps: 2, cut, ...conf(cross, l) });
const A = 'Conferencia A', B = 'Conferencia B', CURRIE = 'blue-bulls golden-lions natal-sharks western-province free-state-cheetahs griquas';
/** De lo más nuevo a lo más viejo. */
export const ERAS: Record<string, Era[]> = {
    'super-rugby': [
        table('super-2027', '2027', 2, 6, 'crusaders chiefs hurricanes blues highlanders brumbies reds waratahs western-force fijian-drua'),
        sup('super-2022', '2022 a 2024', 8),
        table('super-aotearoa', '2020', 2, 0, 'crusaders blues hurricanes chiefs highlanders', 'Super Rugby Aotearoa'),
        table('super-au', '2020', 2, 4, 'brumbies reds waratahs melbourne-rebels western-force', 'Super Rugby AU'),
        sup('super-2018', '2018 y 2019', 8, 4),
        sup('super-2016', '2016 y 2017', 8, 3, 'Super 18'),
        sup('super-2011', '2011 a 2015', 6, 4, 'Super 15'),
        sup('super-2006', '2006 a 2010', 4, undefined, 'Super 14'),
        sup('super-1996', '1996 a 2005', 4, undefined, 'Super 12'),
    ],
    urc: [
        groups('pro14-2020', '2020-21', 2, 6, [[A, 'leinster ulster ospreys dragons glasgow-warriors zebre-parma'], [B, 'munster connacht scarlets cardiff-rugby edinburgh-rugby benetton-treviso']], 'PRO14'),
        groups('pro14-2017', '2017 a 2020', 6, 7, [[A, 'glasgow-warriors munster free-state-cheetahs cardiff-rugby ospreys connacht zebre-parma'], [B, 'leinster scarlets edinburgh-rugby ulster benetton-treviso dragons southern-kings']], 'PRO14'),
        table('pro12-2012', '2012 a 2017', 2, 4, 'leinster munster ulster connacht ospreys scarlets cardiff-rugby dragons glasgow-warriors edinburgh-rugby benetton-treviso zebre-parma', 'PRO12'),
        table('celtic-2009', '2009-10', 2, 4, 'leinster munster ulster connacht ospreys scarlets cardiff-rugby dragons glasgow-warriors edinburgh-rugby', 'Celtic League'),
    ],
    sra: [
        table('sra-2026', '2026', 2, 4, 'pampas dogos-xv capibaras-xv tarucas penarol-rugby selknam yacare-xv cobras-brasil'),
        table('sra-2025', '2025', 2, 4, 'pampas dogos-xv tarucas penarol-rugby selknam yacare-xv cobras-brasil'),
        table('sra-2023', '2023 y 2024', 2, 4, 'pampas dogos-xv penarol-rugby selknam yacare-xv cobras-brasil american-raptors'),
        table('slar-2021', '2021 y 2022', 2, 4, 'jaguares-xv penarol-rugby selknam olimpia-lions cobras-brasil cafeteros-pro', 'Superliga Americana'),
        table('slar-2020', '2020', 2, 4, 'ceibos penarol-rugby selknam olimpia-lions corinthians', 'Superliga Americana', 'Se suspendió después de dos fechas y no hubo campeón.'),
    ],
    // San Diego se fusionó en California Legion, que ocupa su lugar en todas.
    'us-mlr': [
        groups('mlr-2025', '2025', 8, 5, [['Este', 'new-england-free-jacks nola-gold chicago-hounds old-glory-dc miami-sharks anthem-rc'], ['Oeste', 'houston-sabercats seattle-seawolves california-legion utah-warriors rfc-los-angeles']]),
        groups('mlr-2024', '2024', 8, 6, [['Este', 'new-england-free-jacks nola-gold chicago-hounds old-glory-dc miami-sharks anthem-rc'], ['Oeste', 'houston-sabercats seattle-seawolves california-legion dallas-jackals utah-warriors rfc-los-angeles']]),
        groups('mlr-2023', '2023', 6, 6, [['Este', 'new-england-free-jacks rugby-new-york old-glory-dc nola-gold rugby-atl toronto-arrows'], ['Oeste', 'california-legion seattle-seawolves houston-sabercats utah-warriors chicago-hounds dallas-jackals']]),
        groups('mlr-2022', '2022', 6, 5, [['Este', 'new-england-free-jacks rugby-new-york toronto-arrows old-glory-dc nola-gold rugby-atl'], ['Oeste', 'seattle-seawolves california-legion houston-sabercats utah-warriors austin-gilgronis la-giltinis dallas-jackals']]),
        groups('mlr-2021', '2021', 4, 6, [['Este', 'new-england-free-jacks nola-gold old-glory-dc rugby-atl rugby-new-york toronto-arrows'], ['Oeste', 'austin-gilgronis houston-sabercats la-giltinis california-legion seattle-seawolves utah-warriors']]),
        table('mlr-2019', '2019', 2, 4, 'austin-gilgronis colorado-raptors houston-sabercats nola-gold california-legion seattle-seawolves utah-warriors rugby-new-york toronto-arrows'),
        table('mlr-2018', '2018', 2, 4, 'austin-gilgronis colorado-raptors houston-sabercats nola-gold california-legion seattle-seawolves utah-warriors'),
    ],
    'currie-premier': [
        table('currie-2023', '2023 y 2024', 2, 4, `${CURRIE} pumas za-griffons`),
        table('currie-2017', '2017 a 2022', 2, 4, `${CURRIE} pumas`),
        table('currie-2016', '2016', 1, 4, `${CURRIE} pumas boland-kavaliers za-eastern-province-elephants`),
        groups('currie-2014', '2014 y 2015', 4, 4, [[A, 'blue-bulls golden-lions western-province za-eastern-province-elephants'], [B, 'free-state-cheetahs natal-sharks griquas pumas']]),
        table('currie-2012', '2012 y 2013', 2, 4, CURRIE),
        table('currie-2010', '2010 y 2011', 2, 4, `${CURRIE} pumas za-leopards`),
        table('currie-2009', '2009', 2, 4, `${CURRIE} boland-kavaliers za-leopards`),
        table('currie-2007', '2007 y 2008', 2, 4, `${CURRIE} boland-kavaliers za-falcons`),
        table('currie-2006', '2006', 2, 4, `${CURRIE} pumas za-falcons`),
        table('currie-2003', '2003 y 2004', 2, 4, `${CURRIE} pumas za-swd-eagles`),
        table('currie-1997', '1997 a 1999', 1, 4, `${CURRIE} pumas boland-kavaliers za-swd-eagles za-border-bulldogs za-eastern-province-elephants za-falcons za-griffons za-leopards`),
    ],
    supercopa: [
        table('supercopa-2026', '2026', 2, 0, 'lusitanos lobos-de-rumania delta-xv diablos-de-bruselas guerreros-de-bohemia'),
        table('supercopa-2025', '2025-26', 2, 4, 'iberos lusitanos lobos-de-rumania delta-xv diablos-de-bruselas guerreros-de-bohemia'),
        groups('supercopa-2024', '2024', 2, 0, [[A, 'black-lion lusitanos iberos'], [B, 'delta-xv lobos-de-rumania diablos-de-bruselas guerreros-de-bohemia']]),
        groups('supercopa-2023', '2023', 4, 0, [[A, 'black-lion tel-aviv-heat iberos lusitanos'], [B, 'lobos-de-rumania diablos-de-bruselas delta-xv guerreros-de-bohemia']], undefined, 'Ese año fue a una sola rueda.'),
        groups('supercopa-2022', '2022', 4, 0, [['Este', 'black-lion tel-aviv-heat ge-batumi lobos-de-rumania'], ['Oeste', 'lusitanos iberos diablos-de-bruselas delta-xv']]),
        groups('supercopa-2021', '2021-22', 4, 0, [['Este', 'black-lion tel-aviv-heat ru-enisey-stm ru-lokomotiv-penza'], ['Oeste', 'lusitanos iberos diablos-de-bruselas delta-xv']]),
    ],
};
export const eraOf = (league: string, id?: string): Era | undefined => (id ? ERAS[league]?.find((q) => q.id === id) : undefined);

/** Los que dejaron una liga y hoy juegan en otra: van con su nivel de ahora. */
const BACK: Record<string, Record<string, string>> = { 'super-rugby': { 'club-stormers': '1996 a 2020', 'club-bulls': '1996 a 2020', 'club-sharks': '1996 a 2020', 'club-lions': '1996 a 2020', 'club-free-state-cheetahs': '1997 y 2006 a 2017' }, urc: { 'club-free-state-cheetahs': '2017 a 2020', 'club-southern-kings': '2017 a 2020' },
    'currie-premier': { 'za-eastern-province-elephants': '1997 a 2016', 'za-griffons': '1997 a 2024', 'za-leopards': '1997 a 2011', 'za-falcons': '1997 a 2008', 'za-border-bulldogs': '1997 a 2005', 'za-swd-eagles': '1997 a 2004' },
    supercopa: { 'ru-enisey-stm': '2021', 'ru-lokomotiv-penza': '2021', 'ge-batumi': '2022' } };
/** Los clubes históricos de una liga, con los años en que la jugaron. */
export const oldOf = (league: string): Record<string, { years: string }> => ({ ...PAST[league], ...Object.fromEntries(Object.entries(BACK[league] ?? {}).map(([id, years]) => [id, { years }])) });
/** Si esa liga deja elegir el formato y sumar equipos de antes. */
export const hasPast = (league: string) => league in PAST || league in BACK;
