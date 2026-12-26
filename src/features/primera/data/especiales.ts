/*
 * Los equipos que no juegan ninguna liga: las Leyendas, el World XV, los dos hemisferios y lo mejor de 2026. Están en el partido rápido, y las
 * Leyendas desafían al que gana el Mundial de Clubes en Mi Club. Los de hoy se arman solos con los mejores de cada puesto:
 * si cambia un plantel, cambian. No están en el catálogo, así no se meten en copas, sobres ni ligas. Puro.
 */
import { countryOf } from './names.ts';
import { LEGENDS, legendPlayer } from './legends.ts';
import { mejores, mejorPlayer, siguientes } from './mejores.ts';
import { BENCH, bestTeam, CLUBS, defaultTactics, starPlayer, STARTERS, teamLevel, type Club, type Kit, type Player, type Pos, type Sport } from './model.ts';
import { squadOf, type Known } from './squads.ts';
import { topOf } from './top.ts';

export const LEYENDAS = 'esp-leyendas', MUNDO = 'esp-mundo', NORTE = 'esp-norte', SUR = 'esp-sur', MEJORES = 'esp-mejores';
/** Los países del sur. Los demás, del norte. */
const SOUTH = new Set(['ARG', 'AUS', 'BOL', 'BRA', 'CHI', 'COK', 'FIJ', 'NAM', 'NZL', 'PAR', 'PER', 'PNG', 'RSA', 'SAM', 'SOL', 'TAH', 'TGA', 'URU', 'VAN', 'ZIM']);
interface Star extends Known { pos: Pos; land: string; n: number }
/** Los de 80 para arriba de los planteles de verdad, cada uno una vez y con su país. Primero los de la lista de los cien; entre iguales, el de la selección más fuerte. */
function stars(): Star[] {
    const all = new Map<string, Star>(), men = CLUBS.rugby.filter((c) => c.gender === 'm' && (c.group === 'sel' || c.group === 'pro'));
    for (const c of men.sort((a, b) => Number(b.group === 'sel') - Number(a.group === 'sel') || a.id.localeCompare(b.id))) for (const [pos, l] of Object.entries(squadOf(c.id) ?? {}) as [Pos, Known[]][]) for (const p of l) {
        const key = `${p.first}/${p.last.toLowerCase()}`; if (p.ovr < 80 || all.has(key)) continue;
        all.set(key, { ...p, pos, land: p.from ?? countryOf(c.id, c.group), n: topOf(c.id, p.first, p.last)?.n ?? 999 });
    }
    const strong = new Map(men.filter((c) => c.group === 'sel').map((c) => [countryOf(c.id, 'sel'), c.level])), at = (q: Star) => strong.get(q.land) ?? 0;
    return [...all.values()].sort((a, b) => a.n - b.n || b.ovr - a.ovr || at(b) - at(a) || a.last.localeCompare(b.last) || a.first.localeCompare(b.first));
}
/** Con ocho por puesto sobra para los titulares y el banco. */
const few = (l: Star[]) => { const n = new Map<Pos, number>(); return l.filter((q) => { const k = (n.get(q.pos) ?? 0) + 1; n.set(q.pos, k); return k <= 8; }); };
/** Los titulares y el banco: el mejor de cada puesto. */
const pick = (l: Player[]) => bestTeam('rugby', l, 'xv').slice(0, STARTERS.rugby + BENCH.rugby);
const team = (id: string, name: string, short: string, kit: Kit, l: Player[]): Club => { const squad = pick(l); return { id, name, short, kit, level: Math.round(teamLevel('rugby', squad, 'xv')), gender: 'm', group: 'esp', tactics: defaultTactics('rugby'), squad }; };
const kit = (a: string, b: string, shorts: string, pattern: Kit['pattern'], badge: Kit['badge']): Kit => ({ a, b, shorts, pattern, badge });
const KITS: Record<string, Kit> = {
    [LEYENDAS]: kit('#17181c', '#e0ad2e', '#17181c', 'banda', { shape: 'clasico', field: 'liso', symbol: 'corona', top: 'estrellas', tone: 'dorado', text: 'LEY' }),
    [MUNDO]: kit('#f4f4f4', '#5b2a86', '#5b2a86', 'banda', { shape: 'redondo', field: 'liso', symbol: 'rosa', top: 'nada', tone: 'invertido', text: 'XV' }),
    [NORTE]: kit('#1f4fa3', '#ffffff', '#ffffff', 'aros', { shape: 'punta', field: 'liso', symbol: 'picos', top: 'nada', tone: 'camiseta', text: 'N' }),
    [SUR]: kit('#0b6b3a', '#f4c430', '#14201b', 'aros', { shape: 'punta', field: 'liso', symbol: 'estrella', top: 'nada', tone: 'camiseta', text: 'S' }),
    [MEJORES]: kit('#0b1f4b', '#e3b02a', '#0b1f4b', 'pecho', { shape: 'hexagono', field: 'liso', symbol: 'estrella', top: 'estrellas', tone: 'dorado', text: '26' }),
};
/** El escudo y los colores, sin armar el plantel. */
export const kitDe = (id: string): Kit => KITS[id];
let made: Club[] | null = null;
/** Los cinco, en rugby masculino. Se arman recién cuando alguien los pide. */
export function especiales(sport: Sport): Club[] {
    if (sport !== 'rugby') return [];
    if (made) return made;
    const l = stars(), as = (id: string, ok: (q: Star) => boolean) => few(l.filter(ok)).map((q, i) => ({ ...starPlayer(`${id}-${i}`, q.pos, q, q.land), ...(q.land !== 'ARG' ? { from: q.land } : {}) }));
    return made = [
        team(LEYENDAS, 'Leyendas', 'LEY', KITS[LEYENDAS], LEGENDS.map((q) => legendPlayer(q))),
        team(MUNDO, 'World XV', 'WXV', KITS[MUNDO], as(MUNDO, () => true)),
        team(NORTE, 'Hemisferio Norte', 'NOR', KITS[NORTE], as(NORTE, (q) => !SOUTH.has(q.land))),
        team(SUR, 'Hemisferio Sur', 'SUR', KITS[SUR], as(SUR, (q) => SOUTH.has(q.land))),
        // El club de la carta es para Mi Club: acá todos visten la misma camiseta.
        team(MEJORES, 'Lo mejor de 2026', '26', KITS[MEJORES], [...mejores().map((q) => { const p = mejorPlayer(q); delete p.club; return p; }), ...siguientes()]),
    ];
}
export const especial = (id: string): Club | undefined => (id.startsWith('esp-') ? especiales('rugby').find((c) => c.id === id) : undefined);
const FRENTE: Record<string, string> = { [LEYENDAS]: MUNDO, [MUNDO]: LEYENDAS, [NORTE]: SUR, [SUR]: NORTE, [MEJORES]: LEYENDAS };
/** Contra quién arranca cada uno: las Leyendas con el World XV, el Norte con el Sur y lo mejor de 2026 con las Leyendas. */
export const enfrente = (id: string): Club | undefined => (FRENTE[id] ? especial(FRENTE[id]) : undefined);
