/*
 * Clubes inventados para llenar una división armada a mano: el nombre, los colores y de dónde es la gente. Los
 * jugadores salen de `makeSquad`, así que son genéricos: acá nunca entra gente de un club real. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { CLUBS, type Club, type Gender, type Kit, type Pattern, type Sport } from './model.ts';

const SPANISH = new Set(['ARG', 'URU', 'CHI', 'PAR', 'PER', 'COL', 'BOL', 'ECU', 'VEN', 'MEX', 'CRC', 'ESP', 'GUA', 'PAN']);
const ES = ['Los Aromos', 'Los Quebrachos', 'Los Espinillos', 'Los Algarrobos', 'Los Ñandubays', 'Los Lapachos', 'Los Benteveos', 'Los Caranchos', 'Los Chimangos', 'Los Horneros', 'Los Zorzales', 'Los Carpinchos', 'Los Guanacos', 'Los Mataderos', 'La Ribera', 'La Loma', 'El Bañado', 'El Alambrado', 'El Puente', 'La Estación', 'El Molino', 'La Cañada', 'El Mirador', 'Las Barrancas', 'La Posta', 'El Remanso', 'Las Acacias', 'Los Sauces', 'El Portón', 'La Herradura'];
const EN = ['Northside', 'Eastgate', 'Riverbank', 'Hillcrest', 'Lakeview', 'Oakwood', 'Westfield', 'Southbank', 'Stonebridge', 'Greenfield', 'Kingsway', 'Fairview', 'Old Mill', 'Harbour', 'Ironworks', 'Redwood', 'Foxhill', 'Blackthorn', 'Millbrook', 'Ashdown', 'Highgate', 'Longmeadow', 'Silverdale', 'Thornbury', 'Whitecliff', 'Brookside', 'Copperfield', 'Elmwood', 'Ravenswood', 'Summerhill'];
/** Pares que se leen bien en la camiseta y en el escudo. */
const PAIRS: [string, string][] = [['#b3202c', '#ffffff'], ['#14203a', '#ffd23f'], ['#0f5c3f', '#ffffff'], ['#5a1f2e', '#f2c14e'], ['#1f5fae', '#ffffff'], ['#111417', '#f2a541'], ['#6b2d8a', '#ffffff'], ['#0f4c5c', '#f2a541'], ['#d9541e', '#14203a'], ['#ffd23f', '#111417'], ['#4aa3d8', '#14203a'], ['#7a1220', '#9fd3f0'], ['#2f6b2f', '#ffd23f'], ['#c4c9ce', '#7a1220']];
const LOOKS: Pattern[] = ['liso', 'aros', 'bastones', 'banda', 'mitades', 'franjas', 'cuartos'];

/** Los países de habla hispana tienen nombres en castellano; el resto, en inglés. */
export const isSpanish = (land: string) => SPANISH.has(land);
/** Un club nuevo que no repite nombre con ninguno del catálogo ni con los de `taken`. */
export function inventClub(sport: Sport, gender: Gender, land: string, level: number, seed: string, taken: Iterable<string> = []): Club {
    const rng = createRng(hashSeed(`club:${sport}:${seed}`)), used = new Set([...CLUBS[sport].map((c) => c.name), ...taken]), names = isSpanish(land) ? ES : EN, free = names.filter((n) => !used.has(n));
    let name = free.length ? rng.pick(free) : ''; for (let n = 2; !name; n++) { const q = `${rng.pick(names)} ${n}`; if (!used.has(q)) name = q; }
    const [a, b] = rng.pick(PAIRS), kit: Kit = { a, b, shorts: rng.chance(0.5) ? a : '#14203a', pattern: rng.pick(LOOKS) };
    return { id: `propio-${hashSeed(`id:${sport}:${seed}`).toString(36)}`, name, short: name.replace(/^(Los|Las|La|El) /, '').replace(/[^\p{L}]/gu, '').slice(0, 3).toUpperCase(), kit, level: Math.round(level), gender, group: 'propio', land };
}
