/*
 * Las maneras de jugar la carrera en cada liga: la primera es siempre la de la realidad y las demás suman copas. La
 * pantalla de alta las explica y la carrera las usa para saber qué torneos se juegan. Puro.
 */
import { isOwn, leagueById, systemOf } from '../data/leagues.ts';
import type { Gender, Sport } from '../data/model.ts';
import { AUSTRALIA, circuitOf, EURO_F, jointOf, CUPS_EUROPE, EURO, FINAL, type Path } from './clubcups.ts';
import { copaLand, LAND_NAME, paisDe, SIDE_NAME } from './cupos.ts';
import { EURO_NAME, EURO_SIDES } from './eurocopas.ts';

export interface Plan { path?: Path; title: string; /** Es como en la realidad. */ real: boolean; text: string; /** Las copas que se pueden jugar además de la liga. */ cups: string[] }
const AMERICA = [SIDE_NAME.lib, SIDE_NAME.sud], EUROPE = EURO_SIDES.map((q) => EURO_NAME[q]);
const OPEN: Plan = { path: 'europa', title: 'Copas abiertas de Europa', real: false, cups: EUROPE, text: 'Clubes de 18 ligas, desde Francia hasta los Países Bajos. Los países mejor ubicados van directo a los grupos; el resto juega una fase previa, y si la perdés seguís en la copa de abajo. Cada año, los países ganan y pierden lugares según cómo les va.' };
const alone = (text: string, cups: string[] = [], real = true): Plan[] => [{ title: 'Como es hoy', real, text, cups }];

/** Cómo se puede jugar la carrera que empieza en esa liga. `pais`: el que representa una armada a mano, si ya se sabe. */
export function plansFor(sport: Sport, gender: Gender, league: string, pais?: string): Plan[] {
    const sys = systemOf(sport, league), top = sys[0]?.id ?? league;
    if (sport === 'hockey') return alone('Los dos primeros de tu liga juegan la Liga Nacional de Clubes al año siguiente.', ['Liga Nacional de Clubes']);
    if (gender === 'f') return top.startsWith('af-') ? alone('Los dos primeros de tu liga juegan el Nacional de Clubes al año siguiente.', ['Nacional de Clubes']) : !EURO_F.test(top) ? alone('La liga y sus playoffs. El título es lo máximo: no hay Mundial de Clubes ni otra copa.') : [
        { path: 'liga', title: 'Solo la liga', real: true, cups: [], text: 'La liga y sus playoffs. No hay otro torneo de clubes.' },
        { title: 'Con Copa de Europa', real: false, cups: ['Copa de Europa de Clubes'], text: 'Los dos primeros juegan al año siguiente una copa inventada contra los mejores de Inglaterra, Francia y España.' }];
    const land = sys.map((q) => copaLand(q.id)).find(Boolean);
    if (land === 'ARG') {
        const ba = top === 'ar-urba-top14', home = ba ? ['Nacional de Clubes'] : ['Torneo del Interior', 'Nacional de Clubes'];
        return [
            { path: 'pais', title: 'Clásico', real: true, cups: home, text: ba ? 'Tu liga de Buenos Aires. El campeón juega el Nacional de Clubes contra el campeón del Interior.' : 'Tu liga regional. De ahí se pasa al Torneo del Interior, y el que lo gana juega el Nacional de Clubes contra el campeón de Buenos Aires.' },
            { title: 'Clásico y copas de América', real: false, cups: [...home, ...AMERICA], text: 'Lo anterior y dos copas inventadas con clubes de doce países. Cada país tiene lugares en la Libertadores y en la Sudamericana, y los gana o los pierde según cómo le va a sus clubes.' },
            { path: 'america', title: 'Solo copas de América', real: false, cups: AMERICA, text: ba ? 'La liga, la Libertadores y la Sudamericana. No jugás el Nacional: es un calendario más corto.' : 'La liga, la Libertadores y la Sudamericana. No jugás el Interior ni el Nacional: es un calendario más corto.' }];
    }
    if (land) return [
        { path: 'liga', title: 'Solo la liga', real: true, cups: [], text: 'Tu liga y sus playoffs, sin salir del país.' },
        { title: 'Con copas de América', real: false, cups: AMERICA, text: 'Dos copas inventadas con clubes de doce países. Tu país tiene lugares en la Libertadores y en la Sudamericana, y los gana o los pierde según cómo le va a sus clubes.' }];
    // Una liga armada a mano da los lugares de su país, en vez de las del juego.
    const propio = isOwn(top) ? pais ?? paisDe(leagueById(sport, top)?.clubs ?? []) : null;
    if (propio) return [
        { title: 'Con copas de América', real: false, cups: AMERICA, text: `Los primeros de tu liga juegan al año siguiente la Libertadores o la Sudamericana, con clubes de doce países. Tu liga tiene los lugares de ${LAND_NAME[propio]}, y los gana o los pierde según cómo le va a sus clubes.` },
        { path: 'liga', title: 'Solo la liga', real: false, cups: [], text: 'Tu liga, sus playoffs y las copas que le pongas.' }];
    if (top === 'sra' || top === 'us-mlr') return [
        { title: 'Como es hoy', real: true, cups: [], text: 'Fase regular y playoffs. El título es lo máximo: no hay Mundial de Clubes ni otra copa.' },
        { path: 'final', title: 'Con Campeón de Campeones', real: false, cups: [FINAL], text: 'Lo anterior y una final inventada: el campeón del Super Rugby Américas contra el de la MLR, a un partido. Si ganás tu liga, la jugás al año siguiente.' }];
    if (CUPS_EUROPE.includes(top)) return [
        { title: 'Como es hoy', real: true, cups: ['Champions Cup', 'Challenge Cup'], text: 'Los ocho primeros juegan la Champions Cup y el resto, la Challenge Cup, contra clubes de Francia, Inglaterra y el URC.' }, OPEN];
    if (top === 'supercopa') return [{ title: 'Como es hoy', real: true, cups: ['Challenge Cup'], text: 'Los dos primeros juegan la Challenge Cup al año siguiente.' }, OPEN];
    if (EURO.test(top)) return [{ path: 'liga', title: 'Solo la liga', real: true, cups: [], text: 'Tu liga y sus playoffs. En la realidad los clubes de tu país no juegan las copas de Europa.' }, OPEN];
    const circuit = circuitOf(top);
    if (circuit) return alone(`Los clubes de todas las conferencias comparten un ranking que se mueve en cada fecha. Al terminar la liga se juega el nacional: entran los campeones y los mejores del ranking, hasta ${circuit.size}.`, [circuit.name]);
    const joint = jointOf(top);
    if (joint) return alone('El campeón y el segundo juegan la copa nacional del año que viene, contra los primeros de las otras ligas.', [joint.name]);
    if (AUSTRALIA.includes(top)) return alone('El campeón juega la final de Australia contra el campeón de la otra liga grande.', ['Final de Australia']);
    return alone('La liga y sus playoffs. El título es lo máximo: no hay Mundial de Clubes ni otra copa.');
}
