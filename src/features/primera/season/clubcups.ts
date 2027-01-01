/*
 * Las copas de clubes: quiénes las juegan, con qué formato, cómo se entra desde cada liga y qué da ganarlas. Las usan
 * el Modo carrera (tres partidos como mucho) y el modo Copas (el torneo entero). Son las de Rugby Argento, con los
 * países nuevos. No sabe de la carrera ni de la pantalla. Puro.
 */
import { leagueById, LEAGUES } from '../data/leagues.ts';
import type { Gender, Sport } from '../data/model.ts';
import { field, openCupos, SIDE_CUP, SIDE_NAME, type Cupos, type Side } from './cupos.ts';
import { EURO_NAME, euroField, euroSide, openEuro } from './eurocopas.ts';

export interface ClubCup { id: string; /** Quiénes la juegan: para no buscar entre veinte. */ zone?: CupZone; /** Ida y vuelta en los grupos. */ legs?: 2; name: string; hint: string; sport: Sport; gender: Gender; /** Cero: mata-mata desde el principio. */ groups: number; advance: number; thirds?: number; teams: string[]; /** Ya no se ofrece: queda para las partidas guardadas. */ old?: boolean; /** Los grupos como los armó la organización, en orden de fixture: no se sortean. */ zonas?: string[][]; /** Los cruces que se juegan antes: los que ganan entran a los grupos. */ rev?: [string, string][] }
export type CupZone = 'América' | 'Europa' | 'Oceanía' | 'De un país';
/** Los `n` más fuertes de una liga, salteando los primeros `from`. */
const top = (id: string, n = 1, from = 0) => leagueById('rugby', id)?.clubs.slice(from, from + n) ?? [];
const each = (ids: string, n = 1) => ids.split(' ').flatMap((id) => top(id, n));
const ids = (l: string) => l.split(' ').map((q) => `ar-${q}`);
/** Las dos zonas del Interior A 2027, en el orden en que las publicó la UAR: de ese orden sale el fixture. */
const TDI_A = [
    ids('tala-rugby-club estudiantes-de-parana santa-fe-r-c tucuman-rugby-club gimnasia-y-esgrima-de-rosario cordoba-athletic-club club-universitario-de-cordoba curne'),
    ids('duendes-r-c club-la-tablada jockey-club-de-rosario los-tordos-rugby-club jockey-club-cordoba crai san-martin-de-villa-maria huirapuca'),
];
/** Las cuatro reválidas del Interior B 2027, el local primero. */
const TDI_REV = [ids('neuquen-r-c universitario-de-rosario'), ids('taraguy-r-c universitario-de-tucuman'), ids('ipr-sporting liceo-rugby-club'), ids('club-palermo-bajo c-p-b-m')] as [string, string][];
/** Los otros doce del B no están publicados: son los más fuertes del Interior que quedan. */
const TDI_B = ids('marista-rugby-club natacion-y-gimnasia tucuman-lawn-tennis sociedad-sportiva-de-bahia-blanca uru-cure-rugby-club cardenales-r-c mendoza-rugby-club old-resian-club mar-del-plata-club los-tarcos universitario-de-salta carlos-paz-rugby-club');
/** De cada zona, los dos primeros: los dieciséis más fuertes. */
const national = (gender: Gender) => { const l = LEAGUES.hockey.filter((q) => !q.up && q.gender === gender); return [...l.flatMap((q) => q.clubs.slice(0, 1)), ...l.flatMap((q) => q.clubs.slice(1, 2))].slice(0, 16); };
export const CLUB_CUPS: ClubCup[] = [
    { id: SIDE_CUP.lib, zone: 'América', name: SIDE_NAME.lib, hint: '32 clubes de América en ocho grupos. Los lugares de cada país cambian todos los años.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: field(openCupos(), 'lib') },
    { id: SIDE_CUP.sud, zone: 'América', name: SIDE_NAME.sud, hint: '32 clubes de doce países en ocho grupos. Los finalistas pasan a la Libertadores.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: field(openCupos(), 'sud') },
    { id: 'c-mundo', name: 'Mundial de Clubes', hint: '32 clubes de todo el mundo en ocho grupos. Pasan dos y siguen los octavos.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: [...each('ar-urba-top14 uy-primera cl-top10 br-super12'), ...each('top14 prem urc super-rugby', 4), ...top('jpn-d1', 3), ...each('currie-premier prod2 sra us-mlr', 2), ...top('jpn-d2')] },
    { id: 'c-euro-cl', zone: 'Europa', name: EURO_NAME.cl, hint: 'Los mejores 32 clubes de 18 ligas de Europa, en ocho grupos.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: euroField(openEuro(), 'cl') },
    { id: 'c-euro-el', zone: 'Europa', name: EURO_NAME.el, hint: 'Los que siguen de cada liga de Europa. 32 clubes en ocho grupos.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: euroField(openEuro(), 'el') },
    { id: 'c-euro-co', zone: 'Europa', name: EURO_NAME.co, hint: 'La de los países que recién crecen. 32 clubes en ocho grupos.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: euroField(openEuro(), 'co') },
    { id: 'c-champions', zone: 'Europa', name: 'Champions Cup', hint: 'Los ocho mejores de Francia, Inglaterra y el URC. Cuatro grupos y octavos.', sport: 'rugby', gender: 'm', groups: 4, advance: 4, teams: each('top14 prem urc', 8) },
    { id: 'c-challenge', zone: 'Europa', name: 'Challenge Cup', hint: 'Los que no entraron a la Champions, más Bloemfontein y Tbilisi.', sport: 'rugby', gender: 'm', groups: 3, advance: 2, thirds: 2, teams: [...top('top14', 20, 8), ...top('prem', 20, 8), ...top('urc', 20, 8), 'club-free-state-cheetahs', 'club-black-lion'] },
    { id: 'c-supercopa', zone: 'Europa', name: 'Supercopa Europea', hint: 'Las franquicias de Georgia, España, Portugal, Rumania y tres más. Todos contra todos, semis y final.', sport: 'rugby', gender: 'm', groups: 1, advance: 4, teams: top('supercopa', 7) },
    { id: 'c-super-rugby', zone: 'Oceanía', name: 'Super Rugby Pacific', hint: 'Las once franquicias de Oceanía. Todos contra todos, semis y final.', sport: 'rugby', gender: 'm', groups: 1, advance: 4, teams: top('super-rugby', 11) },
    { id: 'c-currie', zone: 'De un país', name: 'Currie Cup', hint: 'Las ocho provincias de Sudáfrica. Todos contra todos, semis y final.', sport: 'rugby', gender: 'm', groups: 1, advance: 4, teams: top('currie-premier', 8) },
    { id: 'c-sra', zone: 'América', name: 'Super Rugby Américas', hint: 'Las siete franquicias de Sudamérica. Todos contra todos, semis y final.', sport: 'rugby', gender: 'm', groups: 1, advance: 4, teams: top('sra', 7) },
    { id: 'c-europa', zone: 'Europa', name: 'Copa de Europa de Clubes', hint: 'Los campeones de las ligas de Europa que no son profesionales.', sport: 'rugby', gender: 'm', groups: 4, advance: 2, teams: [...each('es-dh it-serie-a-elite ie-1a wa-premier', 2), ...each('sc-premier pt-honra de-liga-federal pl-liga-extra ge-liga-gran10 ro-superliga be-elite nl-ereklasse')] },
    { old: true, id: 'c-america', name: 'Copa de América de Clubes', hint: 'Ocho argentinos y ocho del resto de América. Mata-mata desde octavos.', sport: 'rugby', gender: 'm', groups: 0, advance: 0, teams: [...top('ar-urba-top14', 4), ...each('ar-centro-top10 ar-litoral-top10 ar-oeste-oro ar-noa-a'), ...each('uy-primera cl-top10', 2), ...each('br-super12 co-liga pe-liga mx-liga')] },
    { old: true, id: 'c-sudamericano', name: 'Sudamericano de Clubes', hint: 'Los campeones de los ocho países, en dos grupos, semis y final.', sport: 'rugby', gender: 'm', groups: 2, advance: 2, teams: each('ar-urba-top14 uy-primera cl-top10 br-super12 py-primera co-liga pe-liga bo-liga') },
    { id: 'c-nacional', zone: 'De un país', name: 'Nacional de Clubes', hint: 'Cuatro de Buenos Aires y cuatro del Interior.', sport: 'rugby', gender: 'm', groups: 2, advance: 2, teams: [...top('ar-urba-top14', 4), ...each('ar-centro-top10 ar-litoral-top10 ar-oeste-oro ar-noa-a')] },
    { id: 'c-tdi-a', zone: 'De un país', name: 'Torneo del Interior A', hint: 'Las zonas y el fixture de 2027: dos zonas de ocho, siete fechas. Pasan cuatro de cada una y siguen los cuartos.', sport: 'rugby', gender: 'm', groups: 2, advance: 4, zonas: TDI_A, teams: TDI_A.flat() },
    { id: 'c-tdi-b', zone: 'De un país', name: 'Torneo del Interior B', hint: 'Primero, las cuatro reválidas de 2027. Los que ganan se suman a otros doce, en cuatro grupos.', sport: 'rugby', gender: 'm', groups: 4, advance: 2, rev: TDI_REV, teams: [...TDI_B, ...TDI_REV.flat()] },
    { id: 'c-norte-grande', zone: 'De un país', name: 'Liga Norte Grande', hint: 'Cinco clubes de Salta y tres de Santiago del Estero, todos contra todos. No hay final: gana el que más puntos suma.', sport: 'rugby', gender: 'm', groups: 1, advance: 0, teams: ['ar-jockey-club-salta', 'ar-universitario-de-salta', 'ar-tigres-r-c', 'ar-gimnasia-y-tiro', 'ar-tiro-federal-salta', 'ar-santiago-lawn-tennis-club', 'ar-old-lions-r-c', 'ar-santiago-rugby-club'] },
    { id: 'c-cordillerano', zone: 'De un país', name: 'Torneo Cordillerano', hint: 'Siete clubes del Alto Valle y de los Lagos del Sur. Todos contra todos, semis y final. Da tres lugares en el Regional Patagónico.', sport: 'rugby', gender: 'm', groups: 1, advance: 4, teams: ['ar-marabunta-r-c', 'ar-neuquen-r-c', 'ar-roca-r-c', 'ar-san-martin-de-los-andes', 'ar-coihues', 'ar-patagonia-rugby-club', 'ar-pehuenes'] },
    { id: 'c-rey', zone: 'De un país', name: 'Copa del Rey', hint: 'Los clubes de las dos primeras divisiones de España. Seis grupos: pasan los ganadores y los dos mejores segundos.', sport: 'rugby', gender: 'm', groups: 6, advance: 1, thirds: 2, teams: [...top('es-dh', 11), ...top('es-elite', 9)] },
    { id: 'c-prem-cup', zone: 'De un país', legs: 2, name: 'Copa de la Premiership', hint: 'Los diez de la Premiership en dos grupos, ida y vuelta. Pasan dos a semifinales.', sport: 'rugby', gender: 'm', groups: 2, advance: 2, teams: top('prem', 10) },
    { id: 'c-italia', zone: 'De un país', name: 'Copa Italia', hint: 'Los diez de la Serie A Élite y los dos mejores de la Serie A. Dos grupos, semis y final.', sport: 'rugby', gender: 'm', groups: 2, advance: 2, teams: [...top('it-serie-a-elite', 10), ...top('it-serie-a', 2)] },
    { id: 'c-gales', zone: 'De un país', name: 'Copa de Gales', hint: 'Dieciséis clubes de las dos primeras divisiones. Mata-mata desde octavos.', sport: 'rugby', gender: 'm', groups: 0, advance: 0, teams: [...top('wa-premier', 10), ...top('wa-campeonato', 6)] },
    { id: 'c-escocia', zone: 'De un país', name: 'Copa de Escocia', hint: 'Dieciséis clubes de las dos primeras divisiones. Mata-mata desde octavos.', sport: 'rugby', gender: 'm', groups: 0, advance: 0, teams: [...top('sc-premier', 10), ...top('sc-nacional', 6)] },
    { id: 'c-portugal', zone: 'De un país', name: 'Copa de Portugal', hint: 'Dieciséis clubes de las dos primeras divisiones. Mata-mata desde octavos.', sport: 'rugby', gender: 'm', groups: 0, advance: 0, teams: [...top('pt-honra', 10), ...top('pt-primeira', 6)] },
    { id: 'cf-mundo', name: 'Mundial de Clubes', hint: 'Dieciséis clubes: Europa, Oceanía, Estados Unidos, Sudáfrica y Argentina.', sport: 'rugby', gender: 'f', groups: 4, advance: 2, teams: [...each('fen-premier-union ffr-elite14', 3), ...each('nzf-aupiki auf-super af-urba-top9', 2), ...each('usf-elite cef-celtic zaf-uno ef-iberdrola', 1)] },
    { id: 'cf-europa', name: 'Copa de Europa de Clubes', hint: 'Los mejores de Inglaterra, Francia y España.', sport: 'rugby', gender: 'f', groups: 2, advance: 2, teams: [...each('fen-premier-union ffr-elite14', 3), ...top('ef-iberdrola', 2)] },
    { id: 'cf-nacional', name: 'Nacional de Clubes', hint: 'Cuatro de Buenos Aires y cuatro del Centro.', sport: 'rugby', gender: 'f', groups: 2, advance: 2, teams: each('af-urba-top9 af-centro', 4) },
    ...(['f', 'm'] as const).map((gender): ClubCup => ({ id: `ch-nacional-${gender}`, name: 'Liga Nacional de Clubes', hint: 'Los mejores de cada asociación, en cuatro grupos.', sport: 'hockey', gender, groups: 4, advance: 2, teams: national(gender) })),
];
export const clubCups = (sport: Sport, gender: Gender) => CLUB_CUPS.filter((q) => !q.old && q.sport === sport && q.gender === gender);
export const clubCup = (id: string) => CLUB_CUPS.find((q) => q.id === id);

/* ---------- en la carrera ---------- */
export const CUPS_EUROPE = ['top14', 'prem', 'urc'];
/** El campeón del Super Rugby Américas contra el de la MLR, a un partido. */
export const FINAL = 'Campeón de Campeones';
/** Las dos ligas grandes: sus campeones juegan una final. */
export const AUSTRALIA = ['au-liga-escudo', 'au-liga-queensland'];
const RIVAL: Record<string, string> = { sra: 'us-mlr', 'us-mlr': 'sra' };
/** Las ligas de Europa que en la realidad no juegan copas. */
export const EURO = /^(es-dh|pt-honra|it-serie-a-elite|ie-1a|wa-premier|sc-premier|de-liga-federal|pl-liga-extra|ge-liga-gran10|ro-superliga|be-elite|nl-ereklasse|cz-liga-extra|ru-liga-pro)$/;
/** Las femeninas que la juegan. */
export const EURO_F = /^(fen|ffr|ef)-/;
/** Las que juntan a los primeros de las ligas de un mismo país, donde no hay una liga nacional arriba. Por zona. */
const JOINT: [string, string[]][] = [
    ['Nacional D1 de Clubes', ['Clubes de Estados Unidos']],
    ['Nacional Universitario', ['Universitario de Japón']], ['Nacional Universitario', ['Universitario de Canadá']],
    ['Gold Cup', ['Ciudad del Cabo', 'Pretoria', 'Johannesburgo', 'Free State', 'Eastern Province', 'Border', 'Boland']],
];
/** Los circuitos universitarios de Estados Unidos: un ranking de todo el circuito y, al terminar las ligas, un nacional (nacional.ts). `top`: cuántos muestra el ranking. */
export interface Circuit { name: string; zone: string; size: number; top: number }
const CIRCUITS: Circuit[] = [{ name: 'Nacional D1A', zone: 'Universitario D1A', size: 16, top: 25 }, { name: 'Nacional D1AA', zone: 'Universitario D1AA', size: 16, top: 25 }, { name: 'Nacional NCR', zone: 'Universitario NCR', size: 8, top: 10 }];
export function circuitOf(league: string): Circuit | undefined { const l = leagueById('rugby', league); return l && !l.up && l.gender === 'm' ? CIRCUITS.find((q) => q.zone === l.zone) : undefined; }
/** La copa nacional de una liga de esas, y sus zonas. */
export function jointOf(league: string) { const l = leagueById('rugby', league), q = l && !l.up && l.gender === 'm' ? JOINT.find(([, z]) => z.includes(l.zone)) : undefined; return q && { name: q[0], zones: q[1] }; }
/** Qué copa da un puesto (desde 1) en la liga más alta, sin contar la Libertadores ni la Sudamericana, que van por cupos (`placeFor`). `won`: ganó el título. `prize`: la copa que ganó ese año. */
export function cupFor(sport: Sport, league: string, pos: number, won: boolean, prize?: string): string | null {
    const l = leagueById(sport, league);
    if (!l || l.up) return null;
    if (sport === 'hockey') return won || pos <= 2 ? 'Liga Nacional de Clubes' : null;
    if (l.gender === 'f') return !won && pos > 2 ? null : l.id.startsWith('af-') ? 'Nacional de Clubes' : EURO_F.test(l.id) ? 'Copa de Europa de Clubes' : null;
    if (CUPS_EUROPE.includes(l.id)) return won || pos <= 8 || prize === 'Challenge Cup' ? 'Champions Cup' : 'Challenge Cup';
    if (l.id === 'ar-urba-top14') return won ? 'Nacional de Clubes' : null;
    if (l.id in RIVAL) return won ? FINAL : null;
    if (l.id === 'super-rugby' || l.id === 'jpn-d1' || l.id === 'currie-premier') return null;
    if (l.id === 'supercopa') return won || pos <= 2 ? 'Challenge Cup' : null;
    if (EURO.test(l.id)) return won || pos <= 2 ? 'Copa de Europa de Clubes' : null;
    if (AUSTRALIA.includes(l.id)) return won ? 'Final de Australia' : null;
    const joint = jointOf(l.id);
    if (joint) return won || pos <= 2 ? joint.name : null;
    return (won ? l.a > 0 : pos <= l.a) ? 'Torneo del Interior A' : pos <= l.a + l.b ? 'Torneo del Interior B' : null;
}
/**
 * Qué copas se eligió jugar. En la Argentina, las del país (el Interior y el Nacional), las de América o, sin elegir, las
 * dos. `liga`: ninguna. `europa`: las tres copas abiertas (eurocopas.ts) en lugar de las de verdad. `final`: el campeón
 * del Super Rugby Américas contra el de la MLR.
 */
export type Path = 'pais' | 'america' | 'liga' | 'europa' | 'final';
const isAmerica = (name: string) => Object.values(SIDE_NAME).includes(name);
/** Lo que queda de una clasificación según lo que se eligió jugar. Sin elegir, todo lo que no es opcional. */
export function allowed(name: string | null, path?: Path): string | null {
    if (!name || path === 'liga') return null;
    if (name === FINAL) return path === 'final' ? name : null;
    if (path === 'europa' || euroSide(name)) return path === 'europa' && euroSide(name) ? name : null;
    return path === 'pais' || path === 'america' ? (isAmerica(name) === (path === 'america') ? name : null) : name;
}
/** Ganar una copa clasifica a la que sigue, en el mismo año. */
const NEXT: Record<string, string> = { 'Torneo del Interior A': 'Nacional de Clubes', 'Nacional de Clubes': SIDE_NAME.lib };
export const cupAfter = (sport: Sport, gender: Gender, name: string): string | null => (sport === 'hockey' || gender === 'f' ? null : NEXT[name] ?? null);
/** Contra quiénes se puede cruzar en una copa el que viene de `league`, y cuántos partidos son. */
export function cupRivals(sport: Sport, gender: Gender, league: string, name: string, cupos?: Cupos): { ids: string[]; n: number } {
    const own = leagueById(sport, league), mine = new Set(own?.clubs), land = (id: string) => id.slice(0, id.indexOf('-')), at = own ? land(own.clubs[0]) : 'ar';
    if (name === 'Final de Australia') return { ids: top(league === 'au-liga-escudo' ? 'au-liga-queensland' : 'au-liga-escudo'), n: 1 };
    if (name === FINAL) return { ids: top(RIVAL[league], 3), n: 1 };
    const joint = jointOf(league);
    if (joint?.name === name) return { ids: LEAGUES.rugby.filter((l) => !l.up && l.id !== league && l.gender === 'm' && joint.zones.includes(l.zone)).flatMap((l) => l.clubs.slice(0, 3)), n: 3 };
    const side = (['lib', 'sud'] as Side[]).find((q) => SIDE_NAME[q] === name);
    if (side && cupos) return { ids: field(cupos, side).filter((id) => !mine.has(id) && !cupos.own?.ids.includes(id)), n: 3 };
    const ids = (CLUB_CUPS.find((q) => q.sport === sport && q.gender === gender && q.name === name)?.teams ?? []).filter((id) => !mine.has(id));
    // El Nacional masculino es la final: el campeón de Buenos Aires contra el del Interior.
    if (name === 'Nacional de Clubes' && gender === 'm') return { ids: league === 'ar-urba-top14' ? ids : top('ar-urba-top14', 4), n: 1 };
    if (name === 'Sudamericano de Clubes') return { ids: ids.filter((id) => land(id) !== at), n: 2 };
    if (name === 'Copa de América de Clubes') return { ids: ids.filter((id) => (land(id) === 'ar') !== (at === 'ar')), n: 3 };
    return { ids, n: 3 };
}
