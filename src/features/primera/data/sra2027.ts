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
        PI: list('E/Avaca/76/25/J, N/Revol Pitt/74/29, G/Fernández/70/21, F/Aguirre/67/19, L/Nassif/67/19, B/Costantini/67/22'),
        HO: list('J/Greising Revol/76/29, T/Montilla/71/24, R/Iglesias/70/23'),
        SL: list('E/Ocampo/73/23, V/Gozálvez/73/27, L/Simes/72/26, B/Vázquez Calcaterra/68/20, S/Vergara/67/22, S/Severine Luna/67/20'),
        TL: list('V/Cabral/73/23, G/Fissore/71/29, T/Gómez González/71/26, F/Torre/70/18/j, S/Neyra/67/19, S/Cabello/67/20, M/Cajal/67/21, S/Camargo/67/22'),
        MS: list('N/Viola/76/24/t, L/Bazán Vélez/75/30, B/Otero/67/20, G/Lozada/67/21'),
        AP: list('J/Hernández/73/26/k, G/Avaca/75/22/J, M/Giannantonio/67/19'),
        CE: list('F/Sánchez Valarolo/80/24, L/Gea Salim/67/19, I/De Vértiz/67/21, L/Haschisch/67/20'),
        WI: list('F/Pueyrredón/74/29/t, L/Cipriani/74/29/t, L/Avaca/73/24/J, A/De Vértiz/72/24, T/Silva/67/20'),
        FB: list('M/Soler/80/26/t'),
    },
    'club-pampas': {
        PI: list('L/Valle/72/20/j, N/Zunini/71/21, V/Vicente Vidal/71/21, F/Cebrón/70/19, G/Tello/69/22, T/Delmastro/69/19, A/Silva/69/22'),
        HO: list('F/Lusarreta/73/25, T/Ledesma Arocena/70/21, B/Cec/69/20'),
        SL: list('R/Fernández Criado/77/26, F/Sluga/76/24, B/Viero/69/22, N/Engelhard/69/19'),
        TL: list('J/Bernasconi/76/28, N/D’Amorim/75/28, J/Penoucos/75/27, J/Sorondo/72/20/j, J/Pérez Rachel/71/19, C/Monti/69/22'),
        MS: list('L/Marguery/74/28, R/Testoni/69/22, A/Gibert/69/20'),
        AP: list('E/Renthel/76/29/k, J/Leszczynski/75/28/k, T/Bunge/69/21, B/De Carabassa/69/22'),
        CE: list('M/Osadczuk/82/29, A/Fraga/76/29, S/Trivellini/69/22, T/Cubilla/69/20'),
        WI: list('S/Pernas/76/27/t, S/Marolda/75/24, J/Ulloa/74/28, B/Ledesma Arocena/72/21/j, B/Quiroga Miguens/72/20/j, N/Clausen/71/20'),
        FB: list('S/Cordero/77/33, J/Daireaux/69/22'),
    },
    // Marquieguez figura como fullback en el anuncio, pero en 2026 jugó 14 partidos, 12 de titular, todos con la 4, la 5 o la 19.
    // Los forwards de Tarucas figuran a la vez como segunda y tercera línea: el reparto entre las dos es aproximado.
    // Cárdenas, Duclos, Guc y Licudis están en la lista de la UAR sin puesto publicado: no entran hasta saberlo.
    'club-tarucas': {
        PI: list('R/Navarro/71/25, F/Palazzi/70/23, B/Garrido/70/26, B/Farías Cerioni/69/21, L/Egea/68/19, M/Petray/67/22, J/Zurita/67/19'),
        HO: list('J/Calderoni/71/22, J/Vivas Estrella/71/21, B/Salinas/67/20, J/Calliera/67/19'),
        SL: list('I/Marquieguez/73/26, A/Sarelli/72/25, T/Dande/71/25, M/Macome/67/20, W/Ojeda/67/20'),
        TL: list('T/Sbrocco/75/29, F/Cardozo/73/28, N/Parada Heit/67/22, P/Santillán/67/21, E/Fernández/67/19'),
        MS: list('E/Morales/72/27, E/Pregot/72/28, S/Pfister/71/27, S/Martos/67/22'),
        AP: list('I/Cerrutti/73/24/k, F/Serpa/70/20/j'),
        CE: list('M/Orlando/75/35, P/Coll/73/23, B/Estofan/72/23, S/Ferro/72/26/k, P/Pfister/70/27, S/Saleme/69/27'),
        WI: list('M/Pasquini/74/26/t, T/Vanni/73/28, T/Aguilar/67/21, C/Cerrutti/67/21, R/O’Gorman/67/21'),
        FB: list('L/Auad/67/21'),
    },
    'club-capibaras-xv': {
        PI: list('D/Correa/74/23, I/Orsetti/70/26, J/Rodríguez/69/26, R/Valdés/67/21, P/Annunziata/67/19, J/Onorato/67/21, F/Narváez/67/20'),
        HO: list('M/Cuneo/70/22, T/Bartolini/67/22, I/Dorronsoro/67/21'),
        SL: list('L/Bür/73/27, L/Colidio/72/24, B/Benavides/71/19/j, G/Sala/67/19, B/Aguilar/67/22'),
        TL: list('I/Gandini/75/24, F/Villagrán/73/24, B/Cañas/69/21, F/Benítez/69/23, I/Gómez/67/22, A/Giachello/67/22, A/Altamirano/67/21, A/García/67/20, B/Damioli/67/22'),
        MS: list('A/Sugasti/74/26, I/Zabella/67/19, T/Cornejo/67/22'),
        AP: list('I/Dogliani/76/29/k, J/Baronio/72/25/k, S/Vitola/68/19, P/González Fresneda/67/22'),
        CE: list('B/Heit/72/25, G/Chesini/72/29, B/Ordiz/68/20, P/Croce/67/21, V/Fernández/67/22'),
        WI: list('F/Rossetto/76/29/t, G/Di Capua/67/20, J/Estévez/67/22, S/Mendicino/67/20'),
        FB: list('J/Fanjul/67/19'),
    },
    'club-selknam': {
        PI: list('I/Gurruchaga/72/23, E/Shea/71/21, J/Carrasco/70/26, N/Aguayo/70/25, A/Pedrol/67/20'),
        HO: list('A/Böhme/74/28, S/Lues/71/26, J/Delgado/67/19'),
        SL: list('S/Pedrero/72/23, B/Sáez/70/23, A/Toth/70/28, M/Schlesinger/67/21'),
        TL: list('A/Escobar/73/24, C/Saavedra/72/29, S/Montagner/71/25, R/Martínez/70/22, E/Tchimino/70/22, M/Sigren/69/26, A/Villanueva/68/21'),
        MS: list('L/Berti/73/23, M/Torrealba/72/26, J/Bianchi/67/22'),
        AP: list('R/Fernández/72/29, T/Salas/69/26, J/Reyes/68/21'),
        CE: list('M/Garafulic/75/25/k, D/Saavedra/73/25, R/Araya/67/25, F/Méndez/67/22'),
        WI: list('N/Saab/71/28, M/Bustamante/69/24, C/Armstrong/68/26, Á/Castro/68/23'),
        FB: list('C/Game/72/27, L/Strabucchi/71/21'),
    },
    'club-penarol-rugby': {
        PI: list('M/Perillo/68/27, A/Iglesias/67/23, R/Piussi/67/25, F/Suárez Soto/66/23, M/Sanguinetti/66/24, J/Porro/65/22'),
        HO: list('J/Myszka/71/23, S/Pérez/66/25, J/Bessio/64/21'),
        SL: list('F/Aliaga/69/26, M/Rosmarino/67/28, E/Fryer/66/25, J2/Rodríguez/65/22'),
        TL: list('M/Ardao/71/29, M/Diana/70/27, L/Bianchi/70/23, M/Ponte/68/24, P/Suárez/67/21'),
        MS: list('A/Molinas/66/24, I/Amarillo/66/26, F/Lawlor/64/19'),
        AP: list('J/Ferrario/72/28/k, J/Pereira/64/22'),
        CE: list('J/Alonso/70/28, A/Perillo/69/22, J/Suárez Soto/69/23, N/Flesch/67/24, M/Acosta/66/24'),
        WI: list('I/Facciolo/69/21, T/Baca Castex/68/25, J/Thiel/65/21'),
        FB: list('N/Pittaluga/65/26'),
    },
    'club-yacare-xv': {
        PI: list('L/Quinteros/66/21, G/Del Pazo/65/22, N/Toth/65/25, C/Blasco/65/26, R/Rivadeneira/63/23'),
        HO: list('M/Benítez/67/22, J/Chávez/67/27, V/Marciali/64/26'),
        SL: list('J/Domínguez/68/27, M/Gasparotti/66/24, M/Muniagurria/64/27, L/González Las Heras/63/21'),
        TL: list('A/Núñez/68/26, J/Mernes/67/25, F/Bareiro/66/24, M/Todaro/66/23'),
        MS: list('J/Strada/66/26, G/Bareiro/64/27'),
        AP: list('J/Lamas/68/28/k, G/Parodi/62/19'),
        CE: list('R/Amarilla/68/25, S/Urbieta/65/27, F/Gaspes/65/21, R/Bareiro/64/25'),
        WI: list('J/González/69/24, A/López/68/26, F/Paiva/63/19'),
        FB: list('V/Quattrochi/66/23, F/Calello/66/26, J/Mussi/64/24'),
    },
};
