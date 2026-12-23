/*
 * Genera src/features/primera/data/clubs.generated.ts: los equipos de Primera Rugby y Primera Hockey.
 *
 * También genera leagues.generated.ts: las ligas reales, con sus ascensos, para el Modo carrera.
 *
 * Toma los catálogos que ya usan Rugby Argento y Hockey Argento (clubes reales, colores y fuerza) y los
 * congela en un renglón por equipo. El juego 3D lee solo ese archivo: ni la base ni los otros juegos.
 *
 *   npx tsx scripts/gen-primera-clubs.ts
 */
import { writeFileSync } from 'node:fs';
import { arDivisionOf } from '../src/features/career/data/clubs2026/arSystem2026';
import { AR_CLUBS, AR_SEVEN_CLUBS, AR_SEVEN_CUPOS, AR_SEVEN_DIVISIONS, CBA_DESARROLLO_ZONES } from '../src/app/juegos/minijuegos/rugby-seven/arClubs';
import { CLUB_LEAGUES, CLUBS as PRO } from '../src/app/juegos/minijuegos/rugby-seven/clubs';
import { FEM_NATIONS, NATIONS } from '../src/app/juegos/minijuegos/rugby-seven/nations';
import { CLUBS as HOCKEY, LEAGUES as HLEAGUES, NATIONS as HNATIONS } from '../src/app/juegos/minijuegos/hockey-argento/teams';

type Src = { id: string; name: string; short: string; kit: { shirt: string; shirt2: string; shorts: string; pattern: string }; rating?: number };
const row = (t: Src, gender: 'f' | 'm', group: 'club' | 'pro' | 'sel') =>
    [t.id, t.name.replace(/\|/g, '/'), t.short, t.kit.shirt, t.kit.shirt2, t.kit.shorts, t.kit.pattern, Math.round(t.rating ?? 70), gender, group].join('|');

const branchOf = new Map(AR_SEVEN_CLUBS.map((c) => [c.id, AR_SEVEN_DIVISIONS.find((d) => d.id === c.division)?.branch]));
const by = (a: Src, b: Src) => (b.rating ?? 0) - (a.rating ?? 0) || a.id.localeCompare(b.id);
const uniq = (rows: string[]) => { const seen = new Set<string>(); return rows.filter((r) => { const id = r.split('|')[0]; if (seen.has(id)) return false; seen.add(id); return true; }); };

/** Además de las más fuertes, las que hacen falta para el camino al Mundial y para el Mundial femenino. */
const ROAD = ['ZIM', 'NAM', 'KEN', 'ALG', 'UGA', 'CIV', 'SEN', 'ZAM', 'HKG', 'KOR', 'UAE', 'MAS', 'PAR', 'BRA', 'BEL', 'NED', 'GER', 'SUI'], FEM = ['SAM', 'NED', 'KAZ', 'HKG', 'KEN', 'ARG'];

/**
 * Lo que se juega en el NOA debajo del Regional B (temporada 2026 en nuestra base): el Regional C y el Desarrollo tucumano.
 * La Querencia ya tiene su fila en el catálogo: juega el C. No hay tabla publicada, así que la fuerza es aproximada.
 * Colores según la lista de clubes de la unión tucumana o el escudo; los de Cobras, Los Alisos y Monteros no figuran y son supuestos.
 */
const NOA_C = [
    'ar-noa-suri|Suri|SUR|#e0282c|#18234f|#18234f|liso|47|m|club',
    'ar-tuc-bajo-hondo|Bajo Hondo|BHO|#fe7c11|#141414|#141414|aros|46|m|club',
    'ar-noa-gimnasia-de-jujuy|Gimnasia de Jujuy|GEJ|#f4f4f4|#6aa8dc|#20222e|franjas|45|m|club',
    'ar-tuc-san-martin|San Martín de Tucumán|SMT|#d0202a|#f4f4f4|#f4f4f4|bastones|44|m|club',
    'ar-tuc-tafi-viejo|Tafí Viejo|TVI|#0f7a3c|#f4cf1c|#f4f4f4|aros|43|m|club',
    'ar-noa-anatuya|Añatuya|ANA|#1f9ad6|#141414|#141414|mitades|43|m|club',
], TUC = [
    'ar-tuc-corsarios|Corsarios|CRS|#141414|#f4f4f4|#141414|liso|43|m|club',
    'ar-tuc-coipu|Coipú|COI|#17a7dc|#2d1a78|#f4f4f4|aros|42|m|club',
    'ar-tuc-san-isidro-de-lules|San Isidro de Lules|LUL|#f4f4f4|#1f4fa3|#1f4fa3|aros|42|m|club',
    'ar-tuc-liceo|Liceo de Tucumán|LIT|#1f4fa3|#f4f4f4|#f4f4f4|liso|41|m|club',
    'ar-tuc-monteros|Monteros|MNT|#f07a1c|#f4f4f4|#f4f4f4|liso|40|m|club',
    'ar-tuc-los-alisos|Los Alisos|ALI|#2f6b3a|#f4f4f4|#1c1c20|banda|39|m|club',
    'ar-tuc-cobras|Cobras|CBS|#1c1c20|#2f9a4a|#1c1c20|aros|38|m|club',
];
const rugby = uniq([
    ...AR_CLUBS.filter((c) => ['urba', 'interior'].includes(branchOf.get(c.id) ?? '')).sort(by).map((c) => row(c, 'm', 'club')),
    ...NOA_C, ...TUC,
    ...AR_CLUBS.filter((c) => branchOf.get(c.id) === 'fem').sort(by).map((c) => row(c, 'f', 'club')),
    ...PRO.slice().sort(by).slice(0, 60).map((c) => row(c, 'm', 'pro')),
    ...CLUB_LEAGUES.flatMap((l) => l.teams).sort(by).map((c) => row(c, 'm', 'pro')),
    ...NATIONS.slice().sort(by).filter((c, i) => i < 24 || ROAD.includes(c.short)).map((c) => row(c, 'm', 'sel')),
    ...FEM_NATIONS.slice().sort(by).filter((c, i) => i < 16 || FEM.includes(c.short)).map((c) => row(c, 'f', 'sel')),
]);
/** Selecciones de hockey que no están en Hockey Argento: sin ellas, al Mundial de 16 irían todas y no habría nada que clasificar. */
const HROAD = [
    'nc-mas|Malasia|MAS|#f4c430|#1c1c20|#1c1c20|liso|71|m|sel',
    'nc-kor|Corea del Sur|KOR|#f4f4f4|#c8102e|#1b2848|liso|70|m|sel',
    'nc-rsa|Sudáfrica|RSA|#0f6b45|#f4c430|#f4f4f4|liso|70|m|sel',
    'nc-pak|Pakistán|PAK|#0b5a34|#f4f4f4|#f4f4f4|liso|68|m|sel',
    'nc-wal|Gales|WAL|#c8102e|#f4f4f4|#f4f4f4|liso|68|m|sel',
    'nc-can|Canadá|CAN|#c8102e|#f4f4f4|#1c1c20|mitades|64|m|sel',
    'nc-sco|Escocia|SCO|#1b2f6b|#f4f4f4|#f4f4f4|liso|64|m|sel',
    'nc-aut|Austria|AUT|#d2232a|#f4f4f4|#f4f4f4|aros|63|m|sel',
    'nc-egy|Egipto|EGY|#c8102e|#1c1c20|#1c1c20|liso|61|m|sel',
    'nc-pol|Polonia|POL|#f4f4f4|#d2232a|#d2232a|liso|60|m|sel',
    'nc-ita|Italia|ITA|#2f6fc4|#f4f4f4|#f4f4f4|liso|58|m|sel',
    'nc-bra|Brasil|BRA|#f7d417|#0f7a43|#1f4fa3|liso|50|m|sel',
    'nd-kor|Corea del Sur|KOR|#f4f4f4|#c8102e|#1b2848|liso|70|f|sel',
    'nd-rsa|Sudáfrica|RSA|#0f6b45|#f4c430|#f4f4f4|liso|69|f|sel',
    'nd-sco|Escocia|SCO|#1b2f6b|#f4f4f4|#f4f4f4|liso|68|f|sel',
    'nd-can|Canadá|CAN|#c8102e|#f4f4f4|#1c1c20|mitades|66|f|sel',
    'nd-ita|Italia|ITA|#2f6fc4|#f4f4f4|#f4f4f4|liso|65|f|sel',
    'nd-mas|Malasia|MAS|#f4c430|#1c1c20|#1c1c20|liso|62|f|sel',
    'nd-wal|Gales|WAL|#c8102e|#f4f4f4|#f4f4f4|liso|61|f|sel',
    'nd-cze|Chequia|CZE|#1f4fa3|#d2232a|#f4f4f4|mitades|58|f|sel',
    'nd-ken|Kenia|KEN|#1c1c20|#c8102e|#1c1c20|aros|55|f|sel',
    'nd-pol|Polonia|POL|#f4f4f4|#d2232a|#d2232a|liso|55|f|sel',
    'nd-kaz|Kazajistán|KAZ|#3fb5d8|#f4c430|#3fb5d8|liso|52|f|sel',
    'nd-par|Paraguay|PAR|#d2232a|#f4f4f4|#1f4fa3|bastones|50|f|sel',
];
const hockey = uniq([
    ...HOCKEY.slice().sort(by).map((c) => row(c, c.gender === 'damas' ? 'f' : 'm', 'club')),
    ...HNATIONS.slice().sort(by).map((c) => row(c, c.gender === 'damas' ? 'f' : 'm', 'sel')),
    ...HROAD,
]);

writeFileSync('src/features/primera/data/clubs.generated.ts',
`// ARCHIVO GENERADO por scripts/gen-primera-clubs.ts — no editar a mano.
// id|nombre|sigla|color|segundo color|short|dibujo|nivel|género|grupo
export const RUGBY_ROWS: string[] = ${JSON.stringify(rugby, null, 1)};
export const HOCKEY_ROWS: string[] = ${JSON.stringify(hockey, null, 1)};
`);

/* ---------- ligas ---------- */
// id|nombre|zona|género|a cuál asciende|cuántos suben|orden estimado|lugares en el Torneo del Interior A|y en el B|clubes
type Lg = { id: string; name: string; zone: string; g: 'f' | 'm'; up: string | null; swap: number; est?: boolean; a?: number; b?: number; clubs: string[] };
const lrow = (l: Lg) => [l.id, l.name, l.zone, l.g, l.up ?? '', l.up ? l.swap : 0, l.est ? 1 : 0, l.a ?? 0, l.b ?? 0, l.clubs.join(',')].join('|');
const ZONA: Record<string, string> = { urba: 'Buenos Aires', centro: 'Córdoba', litoral: 'Litoral', oeste: 'Cuyo', noa: 'Tucumán, Salta, Santiago y Jujuy', nea: 'Nordeste', pampeana: 'Pampeana', patagonia: 'Patagonia' };
const plain = (t: string) => t.replace(/ (de|del) (la URBA|Córdoba|Litoral|Oeste)$/, '').replace(/ femenin[ao] de la URBA$/, '').replace(/ \(Valle del Chubut y Austral\)$/, '');
const divs = AR_SEVEN_DIVISIONS.filter((d) => ['urba', 'interior', 'fem'].includes(d.branch)), bronce = divs.find((d) => d.id === 'ar-oeste-bronce')!;
const rugbyLeagues: Lg[] = divs.flatMap((d): Lg[] => {
    const fem = d.branch === 'fem', c = arDivisionOf(d.id), cup = AR_SEVEN_CUPOS.find((q) => q.sourceCompetitionId === d.id);
    const l: Lg = { id: d.id, name: d.region === 'oeste' && d.branch === 'interior' ? plain(d.label).replace('Copa de', 'Cuyano de') : plain(d.label), zone: d.id === 'ar-noa-andina' ? 'Catamarca y La Rioja' : d.id === 'af-centro' ? 'Córdoba' : fem ? 'Buenos Aires' : ZONA[d.region] ?? d.region, g: fem ? 'f' : 'm', up: d.promotesTo, swap: c?.promotionSlots ?? 1, a: cup?.tdiA, b: cup?.tdiB, clubs: d.clubs };
    // De la Copa de Bronce se conocen dos clubes: no alcanza para un torneo y juegan la de Plata.
    if (d.id === bronce.id) return [];
    if (d.id === 'ar-oeste-plata') return [{ ...l, clubs: [...d.clubs, ...bronce.clubs] }];
    // El Desarrollo de Córdoba son dos ligas.
    if (d.id === 'ar-centro-desarrollo') return CBA_DESARROLLO_ZONES.map((clubs, i) => ({ ...l, id: `${d.id}-${i + 1}`, name: `Desarrollo ${i ? 'Sur y Centro' : 'Capital y Este'}`, clubs }));
    if (d.id === 'ar-noa-b') {
        const low = (id: string, name: string, up: string, rows: string[]): Lg => ({ id, name, zone: l.zone, g: 'm', up, swap: 1, est: true, clubs: rows.map((r) => r.split('|')[0]) });
        return [{ ...l, clubs: l.clubs.filter((id) => id !== 'ar-la-querencia') }, low('ar-noa-c', 'Regional del NOA C', d.id, [...NOA_C, 'ar-la-querencia']), low('ar-noa-desarrollo', 'Desarrollo de Tucumán', 'ar-noa-c', TUC)];
    }
    return [l];
});
const PRO_ZONE: Record<string, [string, string?]> = { top14: ['Francia'], prod2: ['Francia', 'top14'], prem: ['Inglaterra'], urc: ['Europa y Sudáfrica'], 'super-rugby': ['Oceanía'], 'currie-premier': ['Sudáfrica'], sra: ['Sudamérica'], 'us-mlr': ['Estados Unidos'], 'jpn-d1': ['Japón'], 'jpn-d2': ['Japón', 'jpn-d1'] };
rugbyLeagues.push(...CLUB_LEAGUES.map((l): Lg => ({ id: l.id, name: l.name, zone: PRO_ZONE[l.id][0], g: 'm', up: PRO_ZONE[l.id][1] ?? null, swap: 1, clubs: l.teams.slice().sort(by).map((t) => t.id) })));
/** Donde no hay tabla publicada, el orden de fuerza es aproximado. */
const LOOSE = ['tan-d', 'oes-d', 'cen-d', 'noo-d', 'sud-d', 'sal-ba-d', 'uru-d'];
const hockeyLeagues = HLEAGUES.map((l): Lg => ({ id: l.id, name: l.name, zone: l.region, g: l.gender === 'damas' ? 'f' : 'm', up: l.up, swap: l.clubs.length >= 10 ? 2 : 1, est: LOOSE.includes(l.id) || ['Cuyo', 'NEA'].includes(l.zone ?? '') || (l.zone === 'NOA' && !l.id.startsWith('tuc')), clubs: l.clubs }));
for (const [ls, rows] of [[rugbyLeagues, rugby], [hockeyLeagues, hockey]] as const) {
    const ids = new Set(rows.map((r) => r.split('|')[0])), seen = new Set<string>();
    for (const l of ls) { if (l.up && !ls.some((q) => q.id === l.up)) throw new Error(`${l.id} asciende a ${l.up}, que no está`); for (const c of l.clubs) { if (!ids.has(c)) throw new Error(`${c} no está en el catálogo`); if (seen.has(c)) throw new Error(`${c} está en dos ligas`); seen.add(c); } }
}
writeFileSync('src/features/primera/data/leagues.generated.ts',
`// ARCHIVO GENERADO por scripts/gen-primera-clubs.ts — no editar a mano.
// id|nombre|zona|género|a cuál asciende|cuántos suben|orden estimado|lugares TDI A|lugares TDI B|clubes, del más fuerte al más flojo
export const RUGBY_LEAGUES: string[] = ${JSON.stringify(rugbyLeagues.map(lrow), null, 1)};
export const HOCKEY_LEAGUES: string[] = ${JSON.stringify(hockeyLeagues.map(lrow), null, 1)};
`);
console.log('ligas', rugbyLeagues.length, hockeyLeagues.length);
const count = (l: string[]) => Object.entries(l.reduce<Record<string, number>>((m, r) => { const p = r.split('|'); const k = p[8] + '-' + p[9]; m[k] = (m[k] ?? 0) + 1; return m; }, {}));
console.log('rugby', count(rugby), 'hockey', count(hockey));
