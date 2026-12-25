/*
 * El Modo carrera con el formato de otra época: qué equipos jugaban, en qué conferencias y cuántos iban a los playoffs. Los
 * del Super Rugby salen de los torneos de `vintage.ts`; los demás están escritos acá. También dice qué clubes que hoy
 * juegan en otra liga se pueden sumar a la que dejaron. Puro.
 */
import { PAST } from './past.ts';
import { vintageById } from './vintage.ts';

export interface Era { id: string; name: string; /** Cómo se llamaba el torneo, si no era como hoy. */ title?: string; how: string; teams: string[]; /** Veces que juegan todos o, con conferencias, los de la misma. */ laps: 1 | 2; cut: number; conf?: Conf }
/** Las conferencias: quién va en cada una y contra cuántos de cada una de las otras se juega. */
export interface Conf { names: string[]; of: string[][]; cross: number }
/** Las provincias de antes que hoy son una franquicia. */
const HEIR: Record<string, string> = { 'vint-northern-transvaal': 'club-bulls', 'vint-transvaal': 'club-lions', 'club-western-province': 'club-stormers', 'club-natal-sharks': 'club-sharks' };
const now = (id: string) => HEIR[id] ?? id, ids = (t: string) => t.split(' ').map((id) => `club-${id}`);
const sup = (id: string, name: string, how: string, cut: number, cross?: number): Era => {
    const v = vintageById(id)!, zones = v.shape.zones;
    return { id, name, ...(name.startsWith('Super 1') ? { title: name } : {}), how, teams: v.teams.map(now), laps: cross === undefined ? 1 : 2, cut, ...(zones && cross !== undefined ? { conf: { names: zones.map((z) => z.name), of: zones.map((z) => z.ids.map(now)), cross } } : {}) };
};
const conf = (cross: number, l: [string, string][]): Pick<Era, 'teams' | 'conf'> => ({ teams: l.flatMap(([, t]) => ids(t)), conf: { names: l.map(([q]) => q), of: l.map(([, t]) => ids(t)), cross } });
export const ERAS: Record<string, Era[]> = {
    'super-rugby': [
        sup('super-1996', 'Super 12', 'De 1996 a 2005: doce equipos, una vuelta y semifinales.', 4),
        sup('super-2006', 'Super 14', 'De 2006 a 2010: catorce equipos, una vuelta y semifinales.', 4),
        sup('super-2011', 'Super 15', 'De 2011 a 2015: una conferencia por país, ida y vuelta adentro y cuatro rivales de cada una de las otras.', 6, 4),
        sup('super-2016', 'Super 18', 'De 2016 y 2017: cuatro conferencias, con Jaguares y Sunwolves.', 8, 3),
        sup('super-2018', 'Tres conferencias', 'De 2018 y 2019: quince equipos, con Jaguares en la sudafricana.', 8, 4),
        sup('super-2022', 'Pacific con Rebels', 'De 2022 a 2024: doce equipos, sin sudafricanos ni Jaguares.', 8),
    ],
    urc: [{ id: 'pro14-2017', name: 'PRO14', title: 'PRO14', how: 'De 2017 a 2020: dos conferencias, con Cheetahs y Southern Kings en lugar de las cuatro sudafricanas de hoy.', laps: 2, cut: 6, ...conf(7, [['Conferencia A', 'glasgow-warriors munster free-state-cheetahs cardiff-rugby ospreys connacht zebre-parma'], ['Conferencia B', 'leinster scarlets edinburgh-rugby ulster benetton-treviso dragons southern-kings']]) }],
    sra: [
        { id: 'slar-2021', name: 'Superliga Americana', title: 'Superliga Americana', how: 'De 2021: seis equipos, ida y vuelta y semifinales. Con Jaguares XV, Olimpia Lions y Cafeteros.', laps: 2, cut: 4, teams: ids('jaguares-xv penarol-rugby selknam olimpia-lions cobras-brasil cafeteros-pro') },
        { id: 'sra-2023', name: 'Primer Súper Rugby Américas', how: 'De 2023: siete equipos, ida y vuelta y semifinales. Con Cobras y American Raptors.', laps: 2, cut: 4, teams: ids('pampas dogos-xv penarol-rugby selknam yacare-xv cobras-brasil american-raptors') },
    ],
    'us-mlr': [{ id: 'mlr-2022', name: 'Este y Oeste', how: 'De 2022: dos conferencias. California Legion ocupa el lugar de San Diego, y falta Atlanta.', laps: 2, cut: 6, ...conf(2, [['Este', 'new-england-free-jacks rugby-new-york toronto-arrows old-glory-dc nola-gold'], ['Oeste', 'seattle-seawolves california-legion houston-sabercats utah-warriors austin-gilgronis la-giltinis dallas-jackals']]) }],
};
export const eraOf = (league: string, id?: string): Era | undefined => (id ? ERAS[league]?.find((q) => q.id === id) : undefined);

/** Los que dejaron una liga y hoy juegan en otra: van con su nivel de ahora. */
const BACK: Record<string, Record<string, string>> = { 'super-rugby': { 'club-stormers': '1996 a 2020', 'club-bulls': '1996 a 2020', 'club-sharks': '1996 a 2020', 'club-lions': '1996 a 2020', 'club-free-state-cheetahs': '1997 y 2006 a 2017' }, urc: { 'club-free-state-cheetahs': '2017 a 2020', 'club-southern-kings': '2017 a 2020' } };
/** Los clubes históricos de una liga, con los años en que la jugaron. */
export const oldOf = (league: string): Record<string, { years: string }> => ({ ...PAST[league], ...Object.fromEntries(Object.entries(BACK[league] ?? {}).map(([id, years]) => [id, { years }])) });
/** Si esa liga deja elegir el formato y sumar equipos de antes. */
export const hasPast = (league: string) => league in PAST || league in BACK;
