import { known } from '@/features/primera/data/names';
import { nombreDePais } from '@/features/primera/data/paises';
import { ZONES } from '@/features/primera/season/plantel';
import { mundo } from '@/features/primera/season/zonas';
import { leagueById, LEAGUES, torneoDe, type Part } from '@/features/primera/data/leagues';

/** Un torneo de franquicias al que se puede sumar una nueva: de qué países puede ser y qué nombres sugiere. */
export interface Tour { id: string; label: string; lands: { id: string; label: string }[]; /** Los países de siempre del torneo. */ casa: string[]; names: string[]; /** El plantel se elige por región, con gente de los clubes. En los demás son jugadores inventados. */ picks?: boolean }
/** Todos los países de los que puede ser una franquicia. */
const TODOS = [...new Set([...ZONES.map((z) => z.land), ...mundo().map((z) => z.land)])];
const nombre = (id: string) => ({ id, label: nombreDePais(id) });
/** Los de siempre de ese torneo primero y después todos los demás: cada uno arma el que quiere. */
const lands = (...t: string[]) => ({ casa: t.filter(known), lands: [...t.filter(known), ...TODOS.filter((q) => !t.includes(q)).sort((x, y) => nombreDePais(x).localeCompare(nombreDePais(y), 'es'))].map(nombre) });
export const TOURS: Tour[] = [
    { id: 'sra', label: 'Super Rugby Américas', picks: true, ...lands('ARG', 'URU', 'CHI', 'PAR', 'BRA', 'PER', 'COL', 'USA', 'CAN'), names: ['Halcones del Sur', 'Centinelas XV', 'Titanes del Plata', 'Guanacos XV', 'Vientos del Sur', 'Toros del Litoral', 'Zorros XV'] },
    { id: 'super-rugby', label: 'Super Rugby Pacific', ...lands('NZL', 'AUS', 'FIJ', 'SAM', 'TGA', 'JPN', 'ARG', 'RSA'), names: ['Tasman Albatross', 'Coral Stingrays', 'Southern Petrels', 'Pacific Outriggers', 'Darwin Crocs', 'Kimberley Dingoes'] },
    { id: 'currie-premier', label: 'Currie Cup', ...lands('RSA', 'NAM', 'ZIM', 'KEN'), names: ['Kalahari Meerkats', 'Karoo Rhinos', 'Drakensberg Vultures', 'Limpopo Hippos', 'Garden Route Otters', 'Namib Oryx'] },
    { id: 'supercopa', label: 'Supercopa Europea', ...lands('ESP', 'POR', 'GEO', 'ROU', 'BEL', 'NED', 'GER', 'SUI', 'CZE', 'POL'), names: ['Pirineos XV', 'Danube Storks', 'Carpathian Bears', 'Baltic Bisons', 'Alpine Ibex', 'Rhine Herons'] },
    { id: 'urc', label: 'URC', ...lands('IRL', 'WAL', 'SCO', 'ITA', 'RSA'), names: ['Atlantic Puffins', 'Highland Ravens', 'Celtic Stags', 'Dolomiti Wolves', 'Cape Penguins'] },
    { id: 'us-mlr', label: 'Major League Rugby', ...lands('USA', 'CAN', 'ARG'), names: ['Denver Bisons', 'Portland Pines', 'Phoenix Scorpions', 'Detroit Anvils', 'Tampa Herons', 'Montreal Lynx'] },
];
/** Ese torneo. Uno a medida es como el del que sale, con su nombre. */
export const tourOf = (id?: string): Tour | undefined => { const de = id && torneoDe(id), t = TOURS.find((q) => q.id === de); return t && de !== id ? { ...t, id: id!, label: leagueById('rugby', id!)!.name.split(', ')[0] } : t; };
/** Los del juego y los que se armaron a medida. */
export const torneos = (): Tour[] => [...TOURS, ...LEAGUES.rugby.filter((l) => l.fran && !l.up).map((l) => tourOf(l.id)!)];
/** El torneo que se ofrece primero en cada parte del mundo. */
export const FRANCHISE: Record<Part, string> = { Argentina: 'sra', Sudamérica: 'sra', Norteamérica: 'us-mlr', Europa: 'supercopa', Oceanía: 'super-rugby', África: 'currie-premier', Asia: 'super-rugby' };
