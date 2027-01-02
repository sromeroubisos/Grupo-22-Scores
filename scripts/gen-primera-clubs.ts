/*
 * Genera src/features/primera/data/clubs.generated.ts: los equipos de Primera Rugby y Primera Hockey.
 *
 * También genera leagues.generated.ts: las ligas reales, con sus ascensos, para el Modo carrera.
 *
 * Toma los catálogos que ya usan Rugby Argento y Hockey Argento (clubes reales, colores y fuerza) y los
 * congela en un renglón por equipo. El juego 3D lee solo ese archivo: ni la base ni los otros juegos.
 *
 * Primera no usa el nombre de ningún club: al final corre `primera/nombres.mts`, que pone el de su ciudad y sus colores.
 *
 *   npx tsx scripts/gen-primera-clubs.ts
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { arDivisionOf } from '../src/features/career/data/clubs2026/arSystem2026';
import { AR_CLUBS, AR_SEVEN_CLUBS, AR_SEVEN_CUPOS, AR_SEVEN_DIVISIONS, CBA_DESARROLLO_ZONES } from '../src/app/juegos/minijuegos/rugby-seven/arClubs';
import { CLUB_LEAGUES, CLUBS as PRO } from '../src/app/juegos/minijuegos/rugby-seven/clubs';
import { FEM_NATIONS, NATIONS } from '../src/app/juegos/minijuegos/rugby-seven/nations';
import { CLUBS as HOCKEY, LEAGUES as HLEAGUES, NATIONS as HNATIONS } from '../src/app/juegos/minijuegos/hockey-argento/teams';

type Src = { id: string; name: string; short: string; kit: { shirt: string; shirt2: string; shorts: string; pattern: string }; rating?: number };
/** Los que en el otro catálogo tienen el nombre de otro equipo: "Buenos Aires" a secas es el seleccionado de la unión. */
const NOMBRES: Record<string, [string, string]> = { 'ar-buenos-aires-crc': ['Buenos Aires Cricket', 'BAC'] };
const row = (t: Src, gender: 'f' | 'm', group: 'club' | 'pro' | 'sel') =>
    [t.id, (NOMBRES[t.id]?.[0] ?? t.name).replace(/\|/g, '/'), NOMBRES[t.id]?.[1] ?? t.short, t.kit.shirt, t.kit.shirt2, t.kit.shorts, t.kit.pattern, Math.round(t.rating ?? 70), gender, group].join('|');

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
/**
 * El Torneo Cordillerano (temporada 2026 en nuestra base): lo juegan los clubes del Alto Valle y de los Lagos del Sur, y sus
 * tres primeros van al Regional Patagónico. Marabunta, Neuquén y Roca ya están en el Regional; acá van los demás del
 * torneo A y del B. La fuerza sale de cómo terminaron; los colores, del escudo. Los de Dina Huapi son supuestos.
 */
const CORDILLERA = [
    'ar-san-martin-de-los-andes|San Martín de los Andes|SMA|#7a1420|#0a7a45|#f4f4f4|liso|48|m|club',
    'ar-coihues|Coihues|COH|#141414|#f4f4f4|#141414|aros|45|m|club',
    'ar-pehuenes|Pehuenes|PEH|#0a5c2f|#f4f4f4|#f4f4f4|liso|41|m|club',
    'ar-dina-huapi|Dina Huapi|DIH|#1f6fb0|#f4f4f4|#14234a|aros|40|m|club',
], CORDILLERANO = ['ar-san-martin-de-los-andes', 'ar-coihues', 'ar-patagonia-rugby-club', 'ar-catriel', 'ar-pehuenes', 'ar-los-patos', 'ar-dina-huapi'];
/**
 * Los torneos de clubes de Uruguay, Chile, Brasil y Paraguay. Participantes y orden según las tablas de 2026 en nuestra
 * base (Uruguayo de Clubes, ARUSA y Super 12); el de Paraguay no tiene tabla cargada y es aproximado. La fuerza está
 * puesta a ojo en la escala de los clubes argentinos. Los colores salen de cada escudo; el dibujo de la camiseta es supuesto.
 */
const URUGUAY = [
    'uy-old-christians|Old Christians|OCC|#002c50|#f2c414|#002c50|liso|69|m|club',
    'uy-old-boys|Old Boys & Old Girls|OBG|#d42d00|#143a6b|#143a6b|mitades|68|m|club',
    'uy-carrasco-polo|Carrasco Polo|CPC|#006ab4|#141414|#141414|mitades|66|m|club',
    'uy-los-cuervos|Los Cuervos|CUE|#141414|#f4f4f4|#141414|liso|64|m|club',
    'uy-lobos|Lobos de Punta del Este|LPE|#2d3b6a|#f2b632|#2d3b6a|aros|63|m|club',
    'uy-trebol|Trébol de Paysandú|TRE|#009138|#f4f4f4|#f4f4f4|aros|63|m|club',
    'uy-montevideo-cricket|Montevideo Cricket|MVC|#e60000|#1f4f9a|#f4f4f4|aros|62|m|club',
    'uy-champagnat|Champagnat de Montevideo|CHA|#052d4c|#f4f4f4|#f4f4f4|banda|59|m|club',
    'uy-ceibos|Ceibos|CEI|#2a462c|#c9b04a|#2a462c|liso|58|m|club',
    'uy-seminario|Club Seminario|SEM|#871828|#e8b93a|#871828|liso|55|m|club',
    'uy-psg|Pucarú Stade Gaulois|PSG|#e33028|#f4f4f4|#f4f4f4|aros|54|m|club',
    'uy-circulo-de-tenis|Círculo de Tenis|CTM|#f4f4f4|#141414|#141414|aros|52|m|club',
    'uy-lions|Lions de Montevideo|LMV|#1f3f9a|#f0b81c|#1f3f9a|aros|50|m|club',
], CHILE = [
    'cl-cobs|COBS|COB|#322952|#f4f4f4|#322952|liso|68|m|club',
    'cl-old-boys|Old Boys|OBS|#495270|#f4f4f4|#f4f4f4|aros|66|m|club',
    'cl-old-reds|Old Reds|ORE|#ed1c24|#141414|#141414|liso|64|m|club',
    'cl-prince-of-wales|Prince of Wales|PWC|#f4f4f4|#1f3f7a|#1f3f7a|liso|64|m|club',
    'cl-stade-francais|Stade Français de Chile|SFC|#1f56a8|#eb2a2e|#f4f4f4|mitades|63|m|club',
    'cl-old-johns|Old Johns|OJO|#e10019|#1d2b5c|#1d2b5c|aros|63|m|club',
    'cl-old-mackayans|Old Mackayans|OMA|#000776|#f4f4f4|#f4f4f4|cuartos|63|m|club',
    'cl-universidad-catolica|Universidad Católica|UCA|#f4f4f4|#1f5bab|#1f5bab|franjas|62|m|club',
    'cl-dobs|DOBS|DOB|#8ed3f4|#0f5a86|#0f5a86|mitades|58|m|club',
    'cl-sporting|Sporting|SPO|#141414|#f4f4f4|#f4f4f4|liso|54|m|club',
], CHILE_2 = [
    'cl-all-brads|All Brads|ALB|#215a3f|#16305a|#16305a|bastones|55|m|club',
    'cl-alumni|Alumni|ALU|#16305a|#efdd1f|#16305a|aros|55|m|club',
    'cl-old-georgians|Old Georgians|OGE|#17457a|#f9bd18|#17457a|liso|54|m|club',
    'cl-old-gabs|Old Gabs|OGA|#801740|#f2c414|#141414|liso|48|m|club',
    'cl-old-newlanders|Old Newlanders|ONE|#0e4b12|#1c3f7a|#1c3f7a|mitades|47|m|club',
    'cl-gauchos|Gauchos|GAU|#e2332b|#141414|#141414|liso|46|m|club',
    'cl-lagartos|Lagartos|LAG|#20351f|#f4f4f4|#141414|liso|46|m|club',
    'cl-tabancura|Tabancura|TAB|#65c3f3|#1c3f8a|#1c3f8a|mitades|45|m|club',
    'cl-old-locks|Old Locks|OLO|#ffac01|#141414|#141414|liso|45|m|club',
], CHILE_3 = [
    'cl-los-troncos|Los Troncos|LTR|#1f6b3f|#f4f4f4|#f4f4f4|aros|47|m|club',
    'cl-trapiales|Trapiales|TRA|#d9dc2e|#2f6b2a|#2f6b2a|liso|45|m|club',
    'cl-halcones|Halcones|HAL|#1f2f7a|#3aa63a|#141414|mitades|42|m|club',
    'cl-costa-del-sol|Costa del Sol|CDS|#28b4e0|#1f2f8a|#1f2f8a|liso|41|m|club',
    'cl-irc|IRC|IRC|#8f2433|#f0d23a|#f4f4f4|banda|40|m|club',
    'cl-lions|Lions|LIO|#1f2a5a|#f4f4f4|#1f2a5a|liso|39|m|club',
    'cl-mano|Mano Rugby|MAN|#141414|#f4f4f4|#141414|bastones|39|m|club',
    'cl-old-navy|Old Navy|ONA|#17507a|#f4f4f4|#f4f4f4|liso|38|m|club',
], BRASIL = [
    'br-farrapos|Farrapos|FAR|#14804a|#f4f4f4|#141414|aros|59|m|club',
    'br-poli|Poli|POL|#14285a|#f0c93a|#14285a|mitades|59|m|club',
    'br-jacarei|Jacareí|JAC|#12935a|#f4f4f4|#f4f4f4|liso|58|m|club',
    'br-sao-jose|São José|SJO|#1f4fa8|#f0c93a|#c8202f|liso|57|m|club',
    'br-spac|SPAC|SPA|#6f9fdc|#f4f4f4|#f4f4f4|liso|55|m|club',
    'br-charrua|Charrua|CHR|#f4f4f4|#141414|#141414|aros|54|m|club',
    'br-pasteur|Pasteur|PAC|#1c2450|#8f1f2e|#f4f4f4|bastones|52|m|club',
    'br-tornados|Tornados Indaiatuba|TOR|#ef7a1c|#f4f4f4|#141414|mitades|46|m|club',
    'br-rio-branco|Rio Branco|RBR|#14264f|#f0a52a|#14264f|liso|46|m|club',
    'br-desterro|Desterro|DES|#1f5a46|#f4f4f4|#f4f4f4|aros|46|m|club',
    'br-nova-lima|Nova Lima|NLI|#e0472a|#f0b43a|#141414|liso|42|m|club',
    'br-joaca|Joaca|JOA|#141414|#2f56a0|#141414|mitades|42|m|club',
], BRASIL_2 = [
    'br-brummers|Brummers|BRU|#141414|#2f9ad0|#141414|liso|47|m|club',
    'br-niteroi|Niterói|NIT|#141414|#d2232a|#141414|aros|47|m|club',
    'br-pe-vermelho|Pé Vermelho|PVE|#d0202a|#f4f4f4|#f4f4f4|liso|46|m|club',
    'br-leoes|Leões de Paraisópolis|LPA|#f07a1c|#141414|#141414|liso|45|m|club',
    'br-serra-gaucha|Serra Gaúcha|SGA|#8f2a22|#f4f4f4|#141414|liso|44|m|club',
    'br-rio|Rio Rugby|RIO|#f4f4f4|#1f66d0|#1f66d0|cuartos|43|m|club',
    'br-colonos|Colonos|COL|#16265a|#8a1f5a|#16265a|liso|43|m|club',
    'br-iguanas|Iguanas|IGU|#b01f2a|#5a9a2f|#141414|liso|42|m|club',
    'br-carioca|Carioca|CAR|#7a1f38|#1f3f5a|#f4f4f4|cuartos|40|m|club',
    'br-urutu|Urutu|URT|#f4f4f4|#7a1f2a|#1f8a4a|liso|40|m|club',
    'br-vitoria|Vitória|VIT|#2fb0dc|#b8323a|#f4f4f4|mitades|39|m|club',
    'br-joinville|Joinville|JOI|#1f56a8|#f4f4f4|#f0d62a|cuartos|38|m|club',
], PARAGUAY = [
    'py-asuncion|Asunción|ASU|#5a3a14|#e0a52a|#141414|aros|42|m|club',
    'py-cristo-rey|Cristo Rey|CRE|#146b34|#f4f4f4|#f4f4f4|liso|41|m|club',
    'py-santa-clara|Santa Clara|SCL|#f4f4f4|#1f7ac0|#1f7ac0|aros|40|m|club',
    'py-luque|Luque|LUQ|#f4d81c|#1f3f9a|#1f3f9a|aros|39|m|club',
    'py-presidente-hayes|Presidente Hayes|PHA|#5f2a26|#f4f4f4|#f4f4f4|liso|38|m|club',
    'py-mariano-roque-alonso|Mariano Roque Alonso|MRA|#d8232a|#141414|#141414|liso|38|m|club',
];
/** Perú, Colombia, Bolivia y México: los clubes son los de nuestro catálogo; el orden y los colores, aproximados. */
const PERU = [
    'pe-lima|Lima Rugby|LIM|#2a6f63|#f4f4f4|#141414|aros|46|m|club',
    'pe-alumni|Alumni|ALU|#23406f|#f4f4f4|#f4f4f4|liso|45|m|club',
    'pe-cruzados|Cruzados|CRU|#f4f4f4|#b0202c|#b0202c|banda|44|m|club',
    'pe-old-markhamians|Old Markhamians|OMA|#7a2230|#e0b43a|#7a2230|aros|44|m|club',
    'pe-leones-de-san-marcos|Leones de San Marcos|LSM|#7d1a2b|#f4f4f4|#f4f4f4|mitades|43|m|club',
    'pe-blues|Blues|BLU|#1f4fa8|#f4f4f4|#1f4fa8|liso|42|m|club',
    'pe-dragones|Dragones|DRA|#141414|#c8202f|#141414|bastones|42|m|club',
    'pe-navy-warriors|Navy Warriors|NAV|#14264f|#e8c04a|#14264f|aros|41|m|club',
    'pe-flaming-lions|Flaming Lions|FLI|#e8641c|#141414|#141414|liso|41|m|club',
    'pe-toros|Toros|TOR|#8a2f1c|#f4f4f4|#141414|liso|40|m|club',
    'pe-union|Unión|UNI|#4b2a6b|#f4f4f4|#f4f4f4|cuartos|40|m|club',
    'pe-zuma|Zuma|ZUM|#2f7a3a|#f0d62a|#141414|liso|39|m|club',
    'pe-mochikas|Mochikas|MOC|#c4511d|#1c2d4f|#1c2d4f|aros|39|m|club',
    'pe-sharks|Sharks|SHA|#5b7f8f|#141414|#141414|liso|38|m|club',
    'pe-piura|Piura|PIU|#f0c93a|#1f7a45|#1f7a45|mitades|38|m|club',
    'pe-sea-wolf|Sea Wolf|SEA|#2fa0b8|#14264f|#14264f|bastones|38|m|club',
    'pe-vikingos|Vikingos|VIK|#f4f4f4|#1f4fa8|#1f4fa8|aros|38|m|club',
], COLOMBIA = [
    'co-tucanes|Tucanes|TUC|#141414|#f0b42a|#141414|aros|48|m|club',
    'co-bogota|Bogotá Rugby|BOG|#c8202f|#f0d62a|#1c3f8a|liso|47|m|club',
    'co-carneros-nac|Carneros|CAR|#2f6b3a|#f4f4f4|#f4f4f4|aros|46|m|club',
    'co-cali|Cali Rugby|CAL|#b3202c|#f4f4f4|#f4f4f4|mitades|45|m|club',
    'co-gatos|Gatos|GAT|#1f7a70|#141414|#141414|liso|44|m|club',
    'co-universidad-del-valle|Universidad del Valle|UVA|#c8202f|#f4f4f4|#141414|banda|43|m|club',
    'co-barranquilla|Barranquilla|BAR|#c8202f|#f4d81c|#1f7a45|bastones|42|m|club',
    'co-lions|Lions|LIO|#e0a52a|#141414|#141414|liso|41|m|club',
    'co-buhos|Búhos|BUH|#5a3a22|#e0c48a|#5a3a22|aros|40|m|club',
    'co-pasto|Pasto|PAS|#1f56a8|#c8202f|#f4f4f4|cuartos|39|m|club',
], BOLIVIA = [
    'bo-santa-cruz|Santa Cruz|SCR|#1f8a4a|#f4f4f4|#f4f4f4|aros|44|m|club',
    'bo-jenecheru|Jenecherú|JEN|#c8202f|#f0b42a|#141414|liso|43|m|club',
    'bo-la-paz|La Paz|LPZ|#7a1a2b|#2f7a3a|#f4f4f4|mitades|42|m|club',
    'bo-universitario|Universitario|UNI|#1c3f8a|#f4f4f4|#f4f4f4|liso|41|m|club',
    'bo-supay|Supay|SUP|#141414|#c8202f|#141414|aros|40|m|club',
    'bo-aranjuez|Aranjuez|ARA|#5a2a6b|#f4f4f4|#f4f4f4|liso|39|m|club',
    'bo-tigres|Tigres|TIG|#f0a51c|#141414|#141414|bastones|39|m|club',
    'bo-yacuiba|Yacuiba|YAC|#2fa0c8|#f4f4f4|#14264f|aros|38|m|club',
], ECUADOR = [
    'ec-jibaros|Jíbaros|JIB|#1f6b3a|#f0c93a|#141414|aros|42|m|club',
    'ec-tiburones|Tiburones|TIB|#1f5fa8|#f4f4f4|#14264f|liso|41|m|club',
    'ec-carneros|Carneros de Cuenca|CDC|#8a1f2c|#f4f4f4|#141414|mitades|40|m|club',
    'ec-nomadas|Nómadas|NOM|#c8782a|#141414|#141414|aros|39|m|club',
    'ec-gladiadores|Gladiadores|GLA|#141414|#c8202f|#141414|banda|38|m|club',
    'ec-cerberos|Cerberos|CER|#4b2a6b|#f4f4f4|#141414|liso|37|m|club',
], VENEZUELA = [
    've-alcatraz|Alcatraz|ALC|#141414|#f0a51c|#141414|aros|46|m|club',
    've-ucab|UCAB|UCB|#1f7a45|#f0d62a|#f4f4f4|mitades|44|m|club',
    've-ucv|UCV|UCV|#f4f4f4|#1f4fa8|#1f4fa8|aros|43|m|club',
    've-caracas|Rugby Club Caracas|RCC|#a81f2c|#f0c93a|#141414|liso|42|m|club',
    've-crum|CRUM|CRU|#ef7a1c|#14264f|#14264f|liso|41|m|club',
    've-guerreros|Guerreros|GUE|#5a3a22|#f4f4f4|#141414|bastones|39|m|club',
    've-tigres-cabimas|Tigres de Cabimas|TCA|#f0a51c|#141414|#141414|cuartos|38|m|club',
], COSTA_RICA = [
    'cr-cadejos|Cadejos|CAD|#141414|#f4f4f4|#141414|liso|42|m|club',
    'cr-universitarios|Universitarios|UNV|#2f9fd0|#f4f4f4|#14264f|aros|41|m|club',
    'cr-stag|Stag|STA|#1f5a3a|#f0c93a|#f4f4f4|liso|39|m|club',
    'cr-wak|Wák|WAK|#8a2f1c|#f0d62a|#141414|mitades|38|m|club',
], MEXICO = [
    'mx-pumas-unam|Pumas UNAM|PUM|#14264f|#d2ac5a|#14264f|liso|48|m|club',
    'mx-wallabies|Wallabies|WAL|#1f3f8a|#2f8a4a|#f4f4f4|aros|47|m|club',
    'mx-tazmania|Tazmania|TAZ|#141414|#b0202c|#141414|liso|46|m|club',
    'mx-black-thunder|Black Thunder|BTH|#141414|#f4f4f4|#141414|aros|46|m|club',
    'mx-koalas|Koalas|KOA|#6a7480|#141414|#141414|liso|45|m|club',
    'mx-rhinos|Rhinos|RHI|#8f98a0|#7a1f38|#7a1f38|mitades|44|m|club',
    'mx-cumiyais|Cumiyais|CUM|#1f4f8a|#7fb4e0|#f4f4f4|liso|43|m|club',
    'mx-tigres-uanl|Tigres UANL|TIU|#f4b81c|#1c2f7a|#1c2f7a|bastones|43|m|club',
    'mx-templarios|Templarios|TEM|#c8202f|#f0c93a|#141414|cuartos|42|m|club',
    'mx-legion-de-cuervos|Legión de Cuervos|LCU|#141414|#b8bcc2|#141414|banda|41|m|club',
    'mx-bisontes|Bisontes|BIS|#5a3a22|#f4f4f4|#f4f4f4|liso|41|m|club',
    'mx-coyotes|Coyotes|COY|#ef7a1c|#f4f4f4|#141414|liso|40|m|club',
    'mx-axolotl|Axolotl|AXO|#d86a9c|#2a3f7a|#2a3f7a|aros|39|m|club',
    'mx-leones|Leones|LEO|#f0a51c|#141414|#141414|liso|39|m|club',
    'mx-ciudad-de-mexico|Ciudad de México|CMX|#f4f4f4|#141414|#141414|aros|38|m|club',
], CHILE_4X = [
    'cl-santo-tomas|Santo Tomás|STO|#1f6f4a|#f4f4f4|#f4f4f4|aros|40|m|club',
    'cl-vina|Viña RC|VRC|#c8202f|#1c3f8a|#f4f4f4|liso|39|m|club',
];
/** Los seis de la Supercopa Europea. */
const SUPERCUP = [
    'club-black-lion|Black Lion|BLA|#1c1c20|#b0202c|#1c1c20|liso|72|m|pro',
    'club-iberos|Iberos|IBE|#c60b1e|#ffc400|#1b2a4a|banda|68|m|pro',
    'club-lusitanos|Lusitanos|LUS|#006600|#c8102e|#c8102e|liso|67|m|pro',
    'club-lobos-de-rumania|Lobos de Rumania|LRO|#ffd100|#002b7f|#002b7f|liso|66|m|pro',
    'club-delta-xv|Delta|DEL|#f47920|#ffffff|#1f3fbf|liso|62|m|pro',
    'club-diablos-de-bruselas|Diablos de Bruselas|DBR|#e30613|#111111|#111111|liso|61|m|pro',
    'club-guerreros-de-bohemia|Guerreros de Bohemia|GBO|#c8102e|#ffffff|#11457e|aros|60|m|pro',
];
/**
 * Las ligas de afuera que ya tiene Rugby Argento: mismos clubes y colores. Se cambia el nombre por el del torneo, sin
 * patrocinador, y el nivel se lleva a la escala de este juego: el más fuerte y el más flojo de cada una.
 * [división, nombre, zona, a cuál asciende, nivel más alto, más bajo, ¿orden aproximado?, solo estos clubes]
 */
const list = (pre: string, t: string) => t.split(' ').map((q) => `${pre}-${q}`);
const ABROAD: [string, string, string, string | null, number, number, string[]?, string?][] = [
    ['fr-nacional', 'Nationale', 'Francia', 'prod2', 67, 59], ['fr-nacional-2', 'Nationale 2', 'Francia', 'fr-nacional', 58, 51], ['fr-federal-uno', 'Fédérale 1', 'Francia', 'fr-nacional-2', 50, 43],
    ['en-challenger-union', 'Championship', 'Inglaterra', 'prem', 74, 63], ['za-curry-ascenso', 'Currie Cup Primera', 'Sudáfrica', 'currie-premier', 62, 54],
    ['es-dh', 'División de Honor', 'España', null, 68, 58], ['es-elite', 'División de Honor Élite', 'España', 'es-dh', 58, 50],
    ['es-dhb', 'Honor B Norte', 'España', 'es-elite', 51, 44, list('es', 'universitario-bilbao crat-coruna belenos cormoran-santander real-oviedo-rugby gaztedi gijon-rugby-club donostia-rugby elorrio la-unica universidade-de-vigo rugby-aranda os-ingleses'), 'es-dhb-norte'],
    ['es-dhb', 'Honor B Este', 'España', 'es-elite', 51, 44, list('es', 'buc-barcelona cau-valencia akra-barbara cn-poble-nou rc-sitges el-toro ponent-mallorca vpc-andorra'), 'es-dhb-este'],
    ['es-dhb', 'Honor B Sur', 'España', 'es-elite', 50, 43, list('es', 'rugby-majadahonda cr-alcala car-sevilla car-caceres jaen-rugby soto-del-real'), 'es-dhb-sur'],
    ['es-pn-norte', 'Nacional Norte', 'España', 'es-dhb-norte', 44, 39, list('es', 'zarautz bera-bera durango uribealdea ourense lugo')],
    ['es-pn', 'Nacional Este', 'España', 'es-dhb-este', 44, 39, list('es', 'tatami murcia geieg-girona tarragona l-hospitalet gotics sant-andreu badalona'), 'es-pn-este'],
    ['es-pn', 'Nacional Sur', 'España', 'es-dhb-sur', 44, 39, list('es', 'atletico-portuense marbella malaga granada tenerife canoe arquitectura tres-cantos'), 'es-pn-sur'],
    ['pt-honra', 'División de Honor', 'Portugal', null, 62, 50], ['pt-primeira', 'Primera División', 'Portugal', 'pt-honra', 50, 43], ['pt-segunda', 'Segunda División', 'Portugal', 'pt-primeira', 43, 38],
    ['it-serie-a-elite', 'Serie A Élite', 'Italia', null, 69, 59], ['it-serie-a', 'Serie A', 'Italia', 'it-serie-a-elite', 59, 49], ['it-serie-b', 'Serie B', 'Italia', 'it-serie-a', 49, 42],
    ['ie-1a', 'División 1A', 'Irlanda', null, 70, 61], ['ie-1b', 'División 1B', 'Irlanda', 'ie-1a', 61, 53], ['ie-2a', 'División 2A', 'Irlanda', 'ie-1b', 53, 46], ['ie-2b', 'División 2B', 'Irlanda', 'ie-2a', 47, 40],
    ['wa-premier', 'Premier de Gales', 'Gales', null, 67, 57], ['wa-campeonato', 'Championship', 'Gales', 'wa-premier', 57, 49],
    ['wa-division1', 'División 1 Este', 'Gales', 'wa-campeonato', 49, 41, list('wa', 'cardiff-met cwmbran penallta llanharan rumney brynmawr abercarn treorchy'), 'wa-division1-este'],
    ['wa-division1', 'División 1 Oeste', 'Gales', 'wa-campeonato', 49, 41, list('wa', 'tata-steel bridgend-athletic maesteg-quins aberavon-quins ystradgynlais tondu kenfig-hill whitland newcastle-emlyn tenby-united'), 'wa-division1-oeste'],
    ['sc-premier', 'Premiership', 'Escocia', null, 66, 56], ['sc-nacional', 'National 1', 'Escocia', 'sc-premier', 56, 48], ['sc-nacional-2', 'National 2', 'Escocia', 'sc-nacional', 48, 40],
    ['de-liga-federal', 'Bundesliga', 'Alemania', null, 58, 48], ['de-liga-federal-2', 'Segunda Bundesliga', 'Alemania', 'de-liga-federal', 48, 41], ['de-regionalliga', 'Regionalliga', 'Alemania', 'de-liga-federal-2', 42, 38],
    ['pl-liga-extra', 'Ekstraliga', 'Polonia', null, 55, 46], ['pl-liga-uno', 'Primera Liga', 'Polonia', 'pl-liga-extra', 46, 39],
    ['ge-liga-gran10', 'Didi 10', 'Georgia', null, 68, 58], ['ge-liga-primera', 'Primera Liga', 'Georgia', 'ge-liga-gran10', 57, 49],
    ['ro-superliga', 'Liga Nacional', 'Rumania', null, 66, 56], ['ro-divizia-1', 'División Nacional', 'Rumania', 'ro-superliga', 53, 47],
    ['be-elite', 'División Élite', 'Bélgica', null, 56, 47], ['be-nacional', 'División 1', 'Bélgica', 'be-elite', 47, 41], ['be-division-2', 'División 2', 'Bélgica', 'be-nacional', 41, 38],
    ['nl-ereklasse', 'Ereklasse', 'Países Bajos', null, 56, 46], ['nl-primera', 'Primera Clase', 'Países Bajos', 'nl-ereklasse', 46, 40], ['nl-segunda-norte', 'Segunda Clase Norte', 'Países Bajos', 'nl-primera', 41, 38], ['nl-segunda-sur', 'Segunda Clase Sur', 'Países Bajos', 'nl-primera', 41, 38],
    ['cz-liga-extra', 'Extraliga', 'Chequia', null, 54, 47], ['cz-liga-primera', 'Primera Liga', 'Chequia', 'cz-liga-extra', 47, 42], ['cz-liga-segunda', 'Segunda Liga', 'Chequia', 'cz-liga-primera', 42, 39], ['cz-liga-tercera', 'Tercera Liga', 'Chequia', 'cz-liga-segunda', 40, 38],
    ['ru-liga-pro', 'Primera Liga', 'Rusia', null, 61, 52], ['ru-liga-mayor', 'Segunda Liga', 'Rusia', 'ru-liga-pro', 51, 44],
    ['au-liga-escudo', 'Liga de Sídney', 'Sídney', null, 70, 60], ['au-liga-queensland', 'Liga de Queensland', 'Queensland', null, 69, 60],
    ['cl-cuarta', 'Cuarta División', 'Chile', 'cl-tercera', 42, 38], ['co-liga-bogota', 'Liga de Bogotá', 'Bogotá', null, 45, 38],
    ['fen-premier-union', 'Premiership', 'Inglaterra', null, 76, 64], ['fen-challenger', 'Championship', 'Inglaterra', 'fen-premier-union', 60, 51], ['ffr-elite14', 'Élite 1', 'Francia', null, 75, 63], ['ffr-federal', 'Fédérale 1', 'Francia', 'ffr-elite14', 60, 51],
    ['ef-iberdrola', 'División de Honor', 'España', null, 64, 56], ['ef-dhb', 'División de Honor B', 'España', 'ef-iberdrola', 54, 46],
];
/** Las que se armaron con lo que publica cada unión. Pisan a las de arriba que tengan el mismo id. */
const world = ['ligas-mundo', 'ligas-femeninas'].map((f) => readFileSync(`scripts/primera/fuente/${f}.txt`, 'utf8')).join('\n').split(/\r?\n/).reduce<{ id: string; name: string; zone: string; up: string; top: number; low: number; group: string; table: boolean; clubs: string[][] }[]>((l, line) => {
    const q = line.split('|');
    if (q[0] === 'L') l.push({ id: q[1], name: q[2], zone: q[3], up: q[4], top: Number(q[5]), low: Number(q[6]), group: q[7], table: q[8] === 'tabla', clubs: [] });
    else if (q[0] === 'C') l[l.length - 1].clubs.push(q.slice(1));
    return l;
}, []);
/** Las femeninas llevan una f al final del prefijo. */
const WOMEN = /^[a-z]{2,3}f-|^(fen|ffr|ef)-/, sexOf = (id: string) => (WOMEN.test(id) ? 'f' as const : 'm' as const);
const worldRows = world.flatMap((l) => l.clubs.map(([id, name, short, a, b, shorts, pattern, group], i) => [id, name, short, a, b, shorts, pattern, Math.round(l.top - (i / Math.max(1, l.clubs.length - 1)) * (l.top - l.low)), sexOf(l.id), group ?? l.group].join('|')));
/** Los argentinos que juegan torneos de nuestra base y no están en Rugby Argento. `join`: se suman a una liga que ya está. */
const criolla = readFileSync('scripts/primera/fuente/ligas-argentina.txt', 'utf8').split(/\r?\n/).reduce<{ id: string; join: boolean; name: string; zone: string; up: string; table: boolean; clubs: string[][] }[]>((l, line) => {
    const q = line.split('|');
    if (q[0] === 'L') l.push({ id: q[1], join: false, name: q[2], zone: q[3], up: q[4], table: q[5] === 'tabla', clubs: [] });
    else if (q[0] === '+') l.push({ id: q[1], join: true, name: '', zone: '', up: '', table: true, clubs: [] });
    else if (q[0] === 'C') l[l.length - 1].clubs.push(q.slice(1));
    return l;
}, []);
const sexAr = (id: string) => (id.startsWith('af-') ? 'f' as const : 'm' as const);
/** Las filas, con los colores ya resueltos: «=id» es la camiseta de otro club. `had`: las que ya están. */
function criollos(g: 'f' | 'm', had: string[]): string[] {
    const rows = new Map(had.map((r) => [r.split('|')[0], r.split('|')]));
    return criolla.flatMap((l) => l.clubs).filter((q) => q.length > 1 && sexAr(q[0]) === g).map(([id, name, short, a, b, shorts, pattern, level]) => {
        const like = a.startsWith('=') ? rows.get(a.slice(1)) : undefined;
        if (a.startsWith('=') && !like) throw new Error(`${id} copia la camiseta de ${a.slice(1)}, que no está`);
        const r = [id, name, short, ...(like ? like.slice(3, 7) : [a, b, shorts, pattern]), level, g, 'club']; rows.set(id, r); return r.join('|');
    });
}
/** Los niveles corregidos a mano contra el resto del mundo (scripts/primera/top-mundial.mjs). Van acá para que volver a generar no los pise. */
const RETOCADOS: Record<string, number> = {
    'club-crusaders': 86, 'club-saitama-wild-knights': 86, 'club-chiefs': 86, 'club-toshiba-brave-lupus-tokyo': 85, 'club-blues': 85, 'club-tokyo-sungoliath': 84,
    'club-kobelco-kobe-steelers': 83, 'club-reds': 83, 'club-urayasu-d-rocks': 80, 'club-highlanders': 79, 'club-mie-honda-heat': 79, 'club-waratahs': 79,
};
/** Ya no se juega así, y los que ahora juegan en la liga de al lado. Los clubes siguen en el juego. */
const GONE = ['fr-federal-uno'], ABOARD = ['be-rc-luxembourg', 'be-rc-walferdange'];
const AR_ID = new Map(AR_CLUBS.map((c) => [c.id, c]));
/** Los de una liga de afuera, del más fuerte al más flojo, con el nivel ya puesto. */
const abroad = ABROAD.map(([id, name, zone, up, top, low, only, as]) => {
    const ids = AR_SEVEN_DIVISIONS.filter((d) => d.id === id || (id === 'es-pn' && d.id.startsWith('es-pn-'))).flatMap((d) => d.clubs), use = only ?? ids;
    for (const c of use) if (!ids.includes(c)) throw new Error(`${c} no juega ${id}`);
    const clubs = use.map((c) => AR_ID.get(c)!).sort(by), max = clubs[0].rating ?? 0, min = clubs[clubs.length - 1].rating ?? 0, g = sexOf(id);
    return { league: { id: as ?? id, name, zone, g, up, swap: 1, est: true, clubs: clubs.map((c) => c.id) } as Lg, rows: clubs.map((c) => row({ ...c, kit: { ...c.kit, pattern: c.kit.pattern ?? '' }, rating: low + ((c.rating ?? 0) - min) / Math.max(1, max - min) * (top - low) }, g, 'club')) };
});
const AR_MEN = [...AR_CLUBS.filter((c) => ['urba', 'interior'].includes(branchOf.get(c.id) ?? '')).sort(by).map((c) => row(c, 'm', 'club')), ...NOA_C, ...TUC, ...CORDILLERA];
const AR_NEW = criollos('m', AR_MEN);
const rugby = uniq([
    ...AR_MEN, ...AR_NEW, ...worldRows, ...URUGUAY, ...CHILE, ...CHILE_2, ...CHILE_3, ...BRASIL, ...BRASIL_2, ...PARAGUAY, ...PERU, ...COLOMBIA, ...BOLIVIA, ...ECUADOR, ...VENEZUELA, ...COSTA_RICA, ...MEXICO, ...CHILE_4X, ...abroad.flatMap((q) => q.rows), ...SUPERCUP,
    ...AR_CLUBS.filter((c) => branchOf.get(c.id) === 'fem').sort(by).map((c) => row(c, 'f', 'club')), ...criollos('f', [...AR_MEN, ...AR_NEW]),
    ...PRO.slice().sort(by).slice(0, 60).map((c) => row(c, 'm', 'pro')),
    ...CLUB_LEAGUES.flatMap((l) => l.teams).sort(by).map((c) => row(c, 'm', 'pro')),
    ...NATIONS.slice().sort(by).filter((c, i) => i < 24 || ROAD.includes(c.short)).map((c) => row(c, 'm', 'sel')),
    ...FEM_NATIONS.slice().sort(by).filter((c, i) => i < 16 || FEM.includes(c.short)).map((c) => row(c, 'f', 'sel')),
]).map((r) => { const q = r.split('|'); if (RETOCADOS[q[0]]) q[7] = String(RETOCADOS[q[0]]); return q.join('|'); });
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
    // El canon conoce dos clubes de la Copa de Bronce y los de Plata son los de antes: la de hoy está en ligas-argentina.txt, que se lleva a los suyos.
    if (d.id === bronce.id) return [];
    if (d.id === 'ar-oeste-plata') return [{ ...l, clubs: [...d.clubs, ...bronce.clubs] }];
    // Córdoba 2027: el Top 9 A, el Súper 8 B, al que también se sube desde el Andino, el Súper 8 C y el Desarrollo, que son dos ligas. Quiénes juegan cada una está en ligas-argentina.txt.
    if (d.id === 'ar-centro-top10') return [{ ...l, name: 'Top 9 A' }];
    if (d.id === 'ar-centro-super9b') return [{ ...l, name: 'Súper 8 B' }];
    if (d.id === 'ar-noa-andina') return [{ ...l, up: 'ar-centro-super9b', swap: 2 }];
    if (d.id === 'ar-centro-desarrollo') return CBA_DESARROLLO_ZONES.map((zone, i) => ({ ...l, id: `${d.id}-${i + 1}`, up: 'ar-centro-super8c', clubs: zone.filter((id) => id !== 'ar-cba-los-toros-de-brinkmann'), name: `Desarrollo ${i ? 'Sur y Centro' : 'Capital y Este'}` }));
    if (d.id === 'ar-noa-b') {
        const low = (id: string, name: string, up: string, rows: string[]): Lg => ({ id, name, zone: l.zone, g: 'm', up, swap: 1, est: true, clubs: rows.map((r) => r.split('|')[0]) });
        return [{ ...l, clubs: l.clubs.filter((id) => id !== 'ar-la-querencia') }, low('ar-noa-c', 'Regional del NOA C', d.id, [...NOA_C, 'ar-la-querencia']), low('ar-noa-desarrollo', 'Desarrollo de Tucumán', 'ar-noa-c', TUC)];
    }
    // El Cordillerano está entre el torneo del Alto Valle y el Regional: el que juega uno no juega el otro.
    if (d.id === 'ar-patagonia-alto-valle') return [
        { id: 'ar-patagonia-cordillerano', name: 'Torneo Cordillerano', zone: l.zone, g: 'm', up: l.up, swap: 1, clubs: CORDILLERANO },
        { ...l, up: 'ar-patagonia-cordillerano', clubs: l.clubs.filter((id) => !CORDILLERANO.includes(id)) },
    ];
    return [l];
});
const near = (id: string, name: string, zone: string, up: string | null, rows: string[], est = false): Lg => ({ id, name, zone, g: 'm', up, swap: 1, est, clubs: rows.map((r) => r.split('|')[0]) });
rugbyLeagues.push(
    near('uy-primera', 'Uruguayo de Clubes', 'Uruguay', null, URUGUAY),
    near('cl-top10', 'Top 10', 'Chile', null, CHILE), near('cl-segunda', 'Segunda División', 'Chile', 'cl-top10', CHILE_2), near('cl-tercera', 'Tercera División', 'Chile', 'cl-segunda', CHILE_3),
    near('br-super12', 'Super 12', 'Brasil', null, BRASIL), near('br-segunda', 'Super 12 Segunda', 'Brasil', 'br-super12', BRASIL_2),
    near('py-primera', 'Primera División', 'Paraguay', null, PARAGUAY, true),
    near('co-liga', 'Liga Nacional', 'Colombia', null, COLOMBIA, true), near('pe-liga', 'Metropolitano de Clubes', 'Perú', null, PERU, true), near('bo-liga', 'Liga Nacional', 'Bolivia', null, BOLIVIA, true), near('mx-liga', 'Liga Nacional', 'México', null, MEXICO, true),
    near('ec-liga', 'Torneo Nacional', 'Ecuador', null, ECUADOR, true), near('ve-liga', 'Nacional de Clubes', 'Venezuela', null, VENEZUELA, true), near('cr-liga', 'Campeonato Nacional', 'Costa Rica', null, COSTA_RICA, true),
    near('supercopa', 'Supercopa Europea', 'Europa', null, SUPERCUP),
    ...abroad.map(({ league: l }) => (l.id === 'cl-cuarta' ? { ...l, clubs: [...CHILE_4X.map((r) => r.split('|')[0]), ...l.clubs] } : l)),
);
const PRO_ZONE: Record<string, [string, string?]> = { top14: ['Francia'], prod2: ['Francia', 'top14'], prem: ['Inglaterra'], urc: ['Europa y Sudáfrica'], 'super-rugby': ['Oceanía'], 'currie-premier': ['Sudáfrica'], sra: ['Sudamérica'], 'us-mlr': ['Estados Unidos'], 'jpn-d1': ['Japón'], 'jpn-d2': ['Japón', 'jpn-d1'] };
rugbyLeagues.push(...CLUB_LEAGUES.map((l): Lg => ({ id: l.id, name: l.name, zone: PRO_ZONE[l.id][0], g: 'm', up: PRO_ZONE[l.id][1] ?? null, swap: 1, clubs: l.teams.slice().sort(by).map((t) => t.id) })));
for (const id of GONE) rugbyLeagues.splice(rugbyLeagues.findIndex((l) => l.id === id), 1);
for (const l of rugbyLeagues) l.clubs = l.clubs.filter((id) => !ABOARD.includes(id));
/** La Premiership femenina se juega de a nueve hasta que entre el décimo, recién en 2028: Bath sigue en el catálogo por las carreras ya empezadas. */
for (const l of rugbyLeagues) if (l.id === 'fen-premier-union') l.clubs = l.clubs.filter((id) => id !== 'fen-bath');
for (const w of world) if (!w.id.startsWith('-')) {
    const l: Lg = { id: w.id, name: w.name, zone: w.zone, g: sexOf(w.id), up: w.up || null, swap: 1, est: !w.table, clubs: w.clubs.map(([id]) => id) }, i = rugbyLeagues.findIndex((q) => q.id === w.id);
    if (i < 0) rugbyLeagues.push(l); else rugbyLeagues[i] = l;
}
const LEVEL = new Map(rugby.map((r) => [r.split('|')[0], Number(r.split('|')[7])]));
for (const w of criolla) {
    const ids = w.clubs.map(([id]) => id), was = rugbyLeagues.find((q) => q.id === w.id), order = (l: string[]) => l.map((id, i) => ({ id, i })).sort((a, b) => LEVEL.get(b.id)! - LEVEL.get(a.id)! || a.i - b.i).map((q) => q.id);
    // El que ya estaba en otra liga se muda.
    for (const q of rugbyLeagues) q.clubs = q.clubs.filter((id) => !ids.includes(id));
    if (w.join !== !!was) throw new Error(`${w.id}: ${was ? 'ya está, va con +' : 'no está en el catálogo'}`);
    if (was) was.clubs = order([...was.clubs, ...ids]);
    else rugbyLeagues.push({ id: w.id, name: w.name, zone: w.zone, g: sexAr(w.id), up: w.up || null, swap: 1, est: !w.table, clubs: order(ids) });
}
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
// Los nombres van al final: la sigla de cada uno depende de con quiénes juega.
execSync('npx tsx scripts/primera/nombres.mts --escribir', { stdio: 'inherit' });
console.log('ligas', rugbyLeagues.length, hockeyLeagues.length);
const count = (l: string[]) => Object.entries(l.reduce<Record<string, number>>((m, r) => { const p = r.split('|'); const k = p[8] + '-' + p[9]; m[k] = (m[k] ?? 0) + 1; return m; }, {}));
console.log('rugby', count(rugby), 'hockey', count(hockey));
