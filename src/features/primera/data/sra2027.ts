/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * El Super Rugby Américas de verdad: las camisetas de las siete franquicias y los planteles 2027 de las cuatro argentinas.
 *
 * Planteles: anuncio de la UAR del 22/12/2026, con los puestos que publicó Americas Rugby News.
 * Selknam, Peñarol y Yacaré no anunciaron todavía el 2027: llevan a los que más jugaron en 2026.
 * Valoraciones: `scripts/primera/sra-valoraciones.mjs`, con los minutos, tries y puntos de 2026. Las edades son estimadas, salvo las de los M20 y los más conocidos.
 * Camisetas 2027: Dogos y Tarucas (presentadas en su Instagram) y Capibaras (la de cuatro colores pasa a titular).
 * Las otras cuatro todavía no presentaron la 2027: llevan la que usaron en 2026.
 * Va aparte del catálogo generado: regenerarlo no pisa nada de esto.
 */
import type { Kit } from './model.ts';
import type { Known, RealSquad } from './squads.ts';

export const SRA_KITS: Record<string, Kit> = {
    'club-dogos-xv': {
        a: '#d8232a', b: '#ffffff', shorts: '#ffffff', pattern: 'liso', side: '#ffffff',
        alt: { a: '#17342f', b: '#ffffff', shorts: '#ffffff', pattern: 'liso' },
    },
    'club-tarucas': {
        a: '#f47a1f', b: '#16284f', shorts: '#f47a1f', pattern: 'liso', collar: '#ffffff', side: '#16284f',
        alt: { a: '#16284f', b: '#f47a1f', shorts: '#16284f', pattern: 'liso', collar: '#ffffff', cuff: '#ffffff', side: '#f47a1f' },
    },
    'club-pampas': {
        a: '#14213f', b: '#7d1f33', c: '#d9a441', shorts: '#14213f', pattern: 'franjas', collar: '#14213f', cuff: '#14213f', sock: '#7d1f33',
        alt: { a: '#f2f1ec', b: '#e4e2d9', c: '#d9a441', shorts: '#14213f', pattern: 'franjas', collar: '#f2f1ec', cuff: '#f2f1ec', sock: '#7d1f33' },
    },
    'club-capibaras-xv': {
        a: '#2f8fe0', b: '#d92b3a', c: '#1f3f9e', d: '#1f8a4c', shorts: '#ffffff', pattern: 'cuartos', collar: '#ffffff', cuff: '#ffffff', sock: '#0e1f42',
        alt: { a: '#0e192d', b: '#d92b3a', shorts: '#0e192d', pattern: 'liso', collar: '#ffffff' },
    },
    'club-penarol-rugby': {
        a: '#f2e11d', b: '#111111', shorts: '#111111', pattern: 'aros', sock: '#f2c81d',
        alt: { a: '#1a1a1c', b: '#f2e11d', shorts: '#111111', pattern: 'liso', cuff: '#1a1a1c', sock: '#f2c81d' },
    },
    'club-selknam': { a: '#17171a', b: '#d1202e', shorts: '#17171a', pattern: 'liso', collar: '#17171a', side: '#d1202e' },
    'club-yacare-xv': {
        a: '#ffffff', b: '#2430b8', shorts: '#2430b8', pattern: 'liso', collar: '#ffffff', cuff: '#ffffff', sock: '#2430b8',
        alt: { a: '#1f4fc4', b: '#ffffff', shorts: '#ffffff', pattern: 'liso', collar: '#1f4fc4', cuff: '#1f4fc4' },
    },
};

/** Parejos, con una ventaja corta según hasta dónde llegó cada uno en 2026. */
export const SRA_LEVELS: Record<string, number> = { 'club-pampas': 75, 'club-dogos-xv': 73, 'club-tarucas': 72, 'club-capibaras-xv': 72, 'club-selknam': 72, 'club-penarol-rugby': 69, 'club-yacare-xv': 67 };

/** Nombre/Apellido/valoración/edad/marca. La marca: `k` patea a los palos, `t` hace tries, `j` es promesa. Primero, los titulares. */
const list = (t: string): Known[] => t.split(',').map((q) => { const [first, last, ovr, age, tag] = q.trim().split('/'); return { first, last, ovr: Number(ovr), age: Number(age), tag: tag as Known['tag'] }; });
export const SRA_SQUADS: Record<string, RealSquad> = {
    'club-dogos-xv': {
        PI: list('E/Ovaca/76/25/J, N/Ravol Pitt/74/29, G/Farnández/70/21, F/Oguirre/67/19, L/Nossif/67/19, B/Cistantini/67/22'),
        HO: list('J/Graising Revol/76/29, T/Mintilla/71/24, R/Eglesias/70/23'),
        SL: list('E/Icampo/73/23, V/Gizálvez/73/27, L/Semes/72/26, B/Vózquez Calcaterra/68/20, S/Vargara/67/22, S/Saverine Luna/67/20'),
        TL: list('V/Cobral/73/23, G/Fessore/71/29, T/Gímez González/71/26, F/Tirre/70/18/j, S/Nayra/67/19, S/Cobello/67/20, M/Cojal/67/21, S/Comargo/67/22'),
        MS: list('N/Veola/76/24/t, L/Bozán Vélez/75/30, B/Itero/67/20, G/Lizada/67/21'),
        AP: list('J/Harnández/73/26/k, G/Ovaca/75/22/J, M/Geannantonio/67/19'),
        CE: list('F/Sónchez Valarolo/80/24, L/Gia Salim/67/19, I/De Vártiz/67/21, L/Hoschisch/67/20'),
        WI: list('F/Pieyrredón/74/29/t, L/Cepriani/74/29/t, L/Ovaca/73/24/J, A/De Vártiz/72/24, T/Selva/67/20'),
        FB: list('M/Siler/80/26/t'),
    },
    'club-pampas': {
        PI: list('L/Volle/72/20/j, N/Zinini/71/21, V/Vecente Vidal/71/21, F/Cabrón/70/19, G/Tallo/69/22, T/Dalmastro/69/19, A/Selva/69/22'),
        HO: list('F/Lisarreta/73/25, T/Ladesma Arocena/70/21, B/Cac/69/20'),
        SL: list('R/Farnández Criado/77/26, F/Sliga/76/24, B/Vaero/69/22, N/Angelhard/69/19'),
        TL: list('J/Barnasconi/76/28, N/D’Omorim/75/28, J/Panoucos/75/27, J/Sirondo/72/20/j, J/Párez Rachel/71/19, C/Minti/69/22'),
        MS: list('L/Morguery/74/28, R/Tastoni/69/22, A/Gebert/69/20'),
        AP: list('E/Ranthel/76/29/k, J/Laszczynski/75/28/k, T/Binge/69/21, B/De Corabassa/69/22'),
        CE: list('M/Isadczuk/82/29, A/Froga/76/29, S/Trevellini/69/22, T/Cibilla/69/20'),
        WI: list('S/Parnas/76/27/t, S/Morolda/75/24, J/Illoa/74/28, B/Ladesma Arocena/72/21/j, B/Queroga Miguens/72/20/j, N/Clousen/71/20'),
        FB: list('S/Cirdero/77/33, J/Doireaux/69/22'),
    },
    // Marquieguez figura como fullback en el anuncio, pero en 2026 jugó 14 partidos, 12 de titular, todos con la 4, la 5 o la 19.
    // Los forwards de Tarucas figuran a la vez como segunda y tercera línea: el reparto entre las dos es aproximado.
    // Cárdenas, Duclos, Guc y Licudis están en la lista de la UAR sin puesto publicado: no entran hasta saberlo.
    'club-tarucas': {
        PI: list('R/Novarro/71/25, F/Polazzi/70/23, B/Gorrido/70/26, B/Forías Cerioni/69/21, L/Agea/68/19, M/Patray/67/22, J/Zirita/67/19'),
        HO: list('J/Colderoni/71/22, J/Vevas Estrella/71/21, B/Solinas/67/20, J/Colliera/67/19'),
        SL: list('I/Morquieguez/73/26, A/Sorelli/72/25, T/Donde/71/25, M/Mocome/67/20, W/Ijeda/67/20'),
        TL: list('T/Sbricco/75/29, F/Cordozo/73/28, N/Porada Heit/67/22, P/Sontillán/67/21, E/Farnández/67/19'),
        MS: list('E/Mirales/72/27, E/Pragot/72/28, S/Pfester/71/27, S/Mortos/67/22'),
        AP: list('I/Carrutti/73/24/k, F/Sarpa/70/20/j'),
        CE: list('M/Irlando/75/35, P/Cill/73/23, B/Astofan/72/23, S/Farro/72/26/k, P/Pfester/70/27, S/Soleme/69/27'),
        WI: list('M/Posquini/74/26/t, T/Vonni/73/28, T/Oguilar/67/21, C/Carrutti/67/21, R/O’Girman/67/21'),
        FB: list('L/Ouad/67/21'),
    },
    'club-capibaras-xv': {
        PI: list('D/Cirrea/74/23, I/Irsetti/70/26, J/Ridríguez/69/26, R/Voldés/67/21, P/Onnunziata/67/19, J/Inorato/67/21, F/Norváez/67/20'),
        HO: list('M/Cineo/70/22, T/Bortolini/67/22, I/Dirronsoro/67/21'),
        SL: list('L/Bir/73/27, L/Cilidio/72/24, B/Banavides/71/19/j, G/Sola/67/19, B/Oguilar/67/22'),
        TL: list('I/Gondini/75/24, F/Vellagrán/73/24, B/Coñas/69/21, F/Banítez/69/23, I/Gímez/67/22, A/Geachello/67/22, A/Oltamirano/67/21, A/Gorcía/67/20, B/Domioli/67/22'),
        MS: list('A/Sigasti/74/26, I/Zobella/67/19, T/Cirnejo/67/22'),
        AP: list('I/Digliani/76/29/k, J/Boronio/72/25/k, S/Vetola/68/19, P/Ginzález Fresneda/67/22'),
        CE: list('B/Hait/72/25, G/Chasini/72/29, B/Irdiz/68/20, P/Crice/67/21, V/Farnández/67/22'),
        WI: list('F/Rissetto/76/29/t, G/Di Copua/67/20, J/Astévez/67/22, S/Mandicino/67/20'),
        FB: list('J/Fonjul/67/19'),
    },
    'club-selknam': {
        PI: list('I/Girruchaga/72/23, E/Shia/71/21, J/Corrasco/70/26, N/Oguayo/70/25, A/Padrol/67/20'),
        HO: list('A/Bahme/74/28, S/Lies/71/26, J/Dalgado/67/19'),
        SL: list('S/Padrero/72/23, B/Sóez/70/23, A/Tith/70/28, M/Schlasinger/67/21'),
        TL: list('A/Ascobar/73/24, C/Soavedra/72/29, S/Mintagner/71/25, R/Mortínez/70/22, E/Tchemino/70/22, M/Segren/69/26, A/Vellanueva/68/21'),
        MS: list('L/Barti/73/23, M/Tirrealba/72/26, J/Beanchi/67/22'),
        AP: list('R/Farnández/72/29, T/Solas/69/26, J/Rayes/68/21'),
        CE: list('M/Gorafulic/75/25/k, D/Soavedra/73/25, R/Oraya/67/25, F/Mández/67/22'),
        WI: list('N/Soab/71/28, M/Bistamante/69/24, C/Ormstrong/68/26, Á/Costro/68/23'),
        FB: list('C/Gome/72/27, L/Strobucchi/71/21'),
    },
    'club-penarol-rugby': {
        PI: list('M/Parillo/68/27, A/Eglesias/67/23, R/Peussi/67/25, F/Siárez Soto/66/23, M/Songuinetti/66/24, J/Pirro/65/22'),
        HO: list('J/Myszko/71/23, S/Párez/66/25, J/Bassio/64/21'),
        SL: list('F/Oliaga/69/26, M/Rismarino/67/28, E/Fryar/66/25, J2/Ridríguez/65/22'),
        TL: list('M/Ordao/71/29, M/Deana/70/27, L/Beanchi/70/23, M/Pinte/68/24, P/Siárez/67/21'),
        MS: list('A/Milinas/66/24, I/Omarillo/66/26, F/Lowlor/64/19'),
        AP: list('J/Farrario/72/28/k, J/Pareira/64/22'),
        CE: list('J/Olonso/70/28, A/Parillo/69/22, J/Siárez Soto/69/23, N/Flasch/67/24, M/Ocosta/66/24'),
        WI: list('I/Focciolo/69/21, T/Boca Castex/68/25, J/Thael/65/21'),
        FB: list('N/Pettaluga/65/26'),
    },
    'club-yacare-xv': {
        PI: list('L/Quenteros/66/21, G/Del Pozo/65/22, N/Tith/65/25, C/Blosco/65/26, R/Revadeneira/63/23'),
        HO: list('M/Banítez/67/22, J/Chóvez/67/27, V/Morciali/64/26'),
        SL: list('J/Dimínguez/68/27, M/Gosparotti/66/24, M/Miniagurria/64/27, L/Ginzález Las Heras/63/21'),
        TL: list('A/Níñez/68/26, J/Marnes/67/25, F/Boreiro/66/24, M/Tidaro/66/23'),
        MS: list('J/Stroda/66/26, G/Boreiro/64/27'),
        AP: list('J/Lomas/68/28/k, G/Porodi/62/19'),
        CE: list('R/Omarilla/68/25, S/Irbieta/65/27, F/Gospes/65/21, R/Boreiro/64/25'),
        WI: list('J/Ginzález/69/24, A/Lípez/68/26, F/Poiva/63/19'),
        FB: list('V/Quottrochi/66/23, F/Colello/66/26, J/Missi/64/24'),
    },
};
