/*
 * Las copas de clubes: quiénes las juegan, con qué formato, cómo se entra desde cada liga y qué da ganarlas. Las usan
 * el Modo carrera (tres partidos como mucho) y el modo Copas (el torneo entero). Son las de Rugby Argento, con los
 * países nuevos. No sabe de la carrera ni de la pantalla. Puro.
 */
import { leagueById, LEAGUES } from '../data/leagues.ts';
import type { Gender, Sport } from '../data/model.ts';
import { field, openCupos, SIDE_CUP, SIDE_NAME, type Cupos, type Side } from './cupos.ts';

export interface ClubCup { id: string; name: string; hint: string; sport: Sport; gender: Gender; /** Cero: mata-mata desde el principio. */ groups: number; advance: number; thirds?: number; teams: string[]; /** Ya no se ofrece: queda para las partidas guardadas. */ old?: boolean }
/** Los `n` más fuertes de una liga, salteando los primeros `from`. */
const top = (id: string, n = 1, from = 0) => leagueById('rugby', id)?.clubs.slice(from, from + n) ?? [];
const each = (ids: string, n = 1) => ids.split(' ').flatMap((id) => top(id, n));
const inner = LEAGUES.rugby.filter((l) => !l.up && l.a + l.b > 0);
/** De cada zona, los dos primeros: los dieciséis más fuertes. */
const national = (gender: Gender) => { const l = LEAGUES.hockey.filter((q) => !q.up && q.gender === gender); return [...l.flatMap((q) => q.clubs.slice(0, 1)), ...l.flatMap((q) => q.clubs.slice(1, 2))].slice(0, 16); };
export const CLUB_CUPS: ClubCup[] = [
    { id: SIDE_CUP.lib, name: SIDE_NAME.lib, hint: '32 clubes de América en ocho grupos. Los lugares de cada país cambian todos los años.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: field(openCupos(), 'lib') },
    { id: SIDE_CUP.sud, name: SIDE_NAME.sud, hint: '32 clubes de doce países en ocho grupos. Los finalistas pasan a la Libertadores.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: field(openCupos(), 'sud') },
    { id: 'c-mundo', name: 'Mundial de Clubes', hint: '32 clubes de todo el mundo en ocho grupos. Pasan dos y siguen los octavos.', sport: 'rugby', gender: 'm', groups: 8, advance: 2, teams: [...each('ar-urba-top14 uy-primera cl-top10 br-super12'), ...each('top14 prem urc super-rugby', 4), ...top('jpn-d1', 3), ...each('currie-premier prod2 sra us-mlr', 2), ...top('jpn-d2')] },
    { id: 'c-champions', name: 'Champions Cup', hint: 'Los ocho mejores de Francia, Inglaterra y el URC. Cuatro grupos y octavos.', sport: 'rugby', gender: 'm', groups: 4, advance: 4, teams: each('top14 prem urc', 8) },
    { id: 'c-challenge', name: 'Challenge Cup', hint: 'Los que no entraron a la Champions, más Cheetahs y Black Lion.', sport: 'rugby', gender: 'm', groups: 3, advance: 2, thirds: 2, teams: [...top('top14', 20, 8), ...top('prem', 20, 8), ...top('urc', 20, 8), 'club-free-state-cheetahs', 'club-black-lion'] },
    { id: 'c-supercopa', name: 'Supercopa Europea', hint: 'Las franquicias de Georgia, España, Portugal, Rumania y tres más. Todos contra todos, semis y final.', sport: 'rugby', gender: 'm', groups: 1, advance: 4, teams: top('supercopa', 7) },
    { id: 'c-europa', name: 'Copa de Europa de Clubes', hint: 'Los campeones de las ligas de Europa que no son profesionales.', sport: 'rugby', gender: 'm', groups: 4, advance: 2, teams: [...each('es-dh it-serie-a-elite ie-1a wa-premier', 2), ...each('sc-premier pt-honra de-liga-federal pl-liga-extra ge-liga-gran10 ro-superliga be-elite nl-ereklasse')] },
    { old: true, id: 'c-america', name: 'Copa de América de Clubes', hint: 'Ocho argentinos y ocho del resto de América. Mata-mata desde octavos.', sport: 'rugby', gender: 'm', groups: 0, advance: 0, teams: [...top('ar-urba-top14', 4), ...each('ar-centro-top10 ar-litoral-top10 ar-oeste-oro ar-noa-a'), ...each('uy-primera cl-top10', 2), ...each('br-super12 co-liga pe-liga mx-liga')] },
    { old: true, id: 'c-sudamericano', name: 'Sudamericano de Clubes', hint: 'Los campeones de los ocho países, en dos grupos, semis y final.', sport: 'rugby', gender: 'm', groups: 2, advance: 2, teams: each('ar-urba-top14 uy-primera cl-top10 br-super12 py-primera co-liga pe-liga bo-liga') },
    { id: 'c-nacional', name: 'Nacional de Clubes', hint: 'Cuatro de Buenos Aires y cuatro del Interior.', sport: 'rugby', gender: 'm', groups: 2, advance: 2, teams: [...top('ar-urba-top14', 4), ...each('ar-centro-top10 ar-litoral-top10 ar-oeste-oro ar-noa-a')] },
    { id: 'c-tdi-a', name: 'Torneo del Interior A', hint: 'Los 16 mejores del Interior en cuatro grupos.', sport: 'rugby', gender: 'm', groups: 4, advance: 2, teams: inner.flatMap((l) => l.clubs.slice(0, l.a)) },
    { id: 'c-tdi-b', name: 'Torneo del Interior B', hint: 'Los 16 que siguen, en cuatro grupos.', sport: 'rugby', gender: 'm', groups: 4, advance: 2, teams: inner.flatMap((l) => l.clubs.slice(l.a, l.a + l.b)) },
    { id: 'cf-mundo', name: 'Mundial de Clubes', hint: '16 clubes de Inglaterra, Francia, España y Argentina.', sport: 'rugby', gender: 'f', groups: 4, advance: 2, teams: [...each('fen-premier-union ffr-elite14', 4), ...each('ef-iberdrola af-urba-top9', 3), ...top('af-centro', 2)] },
    { id: 'cf-europa', name: 'Copa de Europa de Clubes', hint: 'Los mejores de Inglaterra, Francia y España.', sport: 'rugby', gender: 'f', groups: 2, advance: 2, teams: [...each('fen-premier-union ffr-elite14', 3), ...top('ef-iberdrola', 2)] },
    { id: 'cf-nacional', name: 'Nacional de Clubes', hint: 'Cuatro de Buenos Aires y cuatro del Centro.', sport: 'rugby', gender: 'f', groups: 2, advance: 2, teams: each('af-urba-top9 af-centro', 4) },
    ...(['f', 'm'] as const).map((gender): ClubCup => ({ id: `ch-nacional-${gender}`, name: 'Liga Nacional de Clubes', hint: 'Los mejores de cada asociación, en cuatro grupos.', sport: 'hockey', gender, groups: 4, advance: 2, teams: national(gender) })),
];
export const clubCups = (sport: Sport, gender: Gender) => CLUB_CUPS.filter((q) => !q.old && q.sport === sport && q.gender === gender);
export const clubCup = (id: string) => CLUB_CUPS.find((q) => q.id === id);

/* ---------- en la carrera ---------- */
export const CUPS_EUROPE = ['top14', 'prem', 'urc'];
const WORLD = ['super-rugby', 'jpn-d1', 'currie-premier', 'sra', 'us-mlr'], EURO = /^(es-dh|pt-honra|it-serie-a-elite|ie-1a|wa-premier|sc-premier|de-liga-federal|pl-liga-extra|ge-liga-gran10|ro-superliga|be-elite|nl-ereklasse|cz-liga-extra|ru-liga-pro)$/;
/** Qué copa da un puesto (desde 1) en la liga más alta, sin contar la Libertadores ni la Sudamericana, que van por cupos (`placeFor`). `won`: ganó el título. `prize`: la copa que ganó ese año. */
export function cupFor(sport: Sport, league: string, pos: number, won: boolean, prize?: string): string | null {
    const l = leagueById(sport, league);
    if (!l || l.up) return null;
    if (sport === 'hockey') return won || pos <= 2 ? 'Liga Nacional de Clubes' : null;
    if (l.gender === 'f') return !won && pos > 2 ? null : l.id.startsWith('af-') ? 'Nacional de Clubes' : 'Copa de Europa de Clubes';
    if (CUPS_EUROPE.includes(l.id)) return won || pos <= 8 || prize === 'Challenge Cup' ? 'Champions Cup' : 'Challenge Cup';
    if (l.id === 'ar-urba-top14') return won ? 'Nacional de Clubes' : null;
    if (WORLD.includes(l.id)) return won ? 'Mundial de Clubes' : null;
    if (l.id === 'supercopa') return won || pos <= 2 ? 'Challenge Cup' : null;
    if (EURO.test(l.id)) return won || pos <= 2 ? 'Copa de Europa de Clubes' : null;
    if (l.id.startsWith('au-')) return won ? 'Final de Australia' : null;
    return (won ? l.a > 0 : pos <= l.a) ? 'Torneo del Interior A' : pos <= l.a + l.b ? 'Torneo del Interior B' : null;
}
/** Qué copas se juegan en una liga argentina: las del país (el Interior y el Nacional), las de América o las dos. */
export type Path = 'pais' | 'america';
const isAmerica = (name: string) => Object.values(SIDE_NAME).includes(name);
/** Lo que queda de una clasificación según lo que se eligió jugar. Sin elegir, todo. */
export const allowed = (name: string | null, path?: Path): string | null => (name && path && isAmerica(name) !== (path === 'america') && name !== 'Mundial de Clubes' ? null : name);
/** Ganar una copa clasifica a la que sigue, en el mismo año. */
const NEXT: Record<string, string> = {
    'Torneo del Interior A': 'Nacional de Clubes', 'Nacional de Clubes': SIDE_NAME.lib, [SIDE_NAME.lib]: 'Mundial de Clubes', 'Sudamericano de Clubes': 'Mundial de Clubes', 'Copa de América de Clubes': 'Mundial de Clubes',
    'Champions Cup': 'Mundial de Clubes', 'Copa de Europa de Clubes': 'Mundial de Clubes', 'Final de Australia': 'Mundial de Clubes',
};
export const cupAfter = (sport: Sport, gender: Gender, name: string): string | null => (sport === 'hockey' ? null : gender === 'f' && name === 'Nacional de Clubes' ? 'Mundial de Clubes' : NEXT[name] ?? null);
/** Contra quiénes se puede cruzar en una copa el que viene de `league`, y cuántos partidos son. */
export function cupRivals(sport: Sport, gender: Gender, league: string, name: string, cupos?: Cupos): { ids: string[]; n: number } {
    const own = leagueById(sport, league), mine = new Set(own?.clubs), land = (id: string) => id.slice(0, id.indexOf('-')), at = own ? land(own.clubs[0]) : 'ar';
    if (name === 'Final de Australia') return { ids: top(league === 'au-liga-escudo' ? 'au-liga-queensland' : 'au-liga-escudo'), n: 1 };
    const side = (['lib', 'sud'] as Side[]).find((q) => SIDE_NAME[q] === name);
    if (side && cupos) return { ids: field(cupos, side).filter((id) => !mine.has(id)), n: 3 };
    const ids = (CLUB_CUPS.find((q) => q.sport === sport && q.gender === gender && q.name === name)?.teams ?? []).filter((id) => !mine.has(id));
    // El Nacional masculino es la final: el campeón de Buenos Aires contra el del Interior.
    if (name === 'Nacional de Clubes' && gender === 'm') return { ids: league === 'ar-urba-top14' ? ids : top('ar-urba-top14', 4), n: 1 };
    if (name === 'Sudamericano de Clubes') return { ids: ids.filter((id) => land(id) !== at), n: 2 };
    if (name === 'Copa de América de Clubes') return { ids: ids.filter((id) => (land(id) === 'ar') !== (at === 'ar')), n: 3 };
    return { ids, n: 3 };
}
