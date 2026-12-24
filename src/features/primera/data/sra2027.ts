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
export const SRA_LEVELS: Record<string, number> = { 'club-pampas': 67, 'club-dogos-xv': 66, 'club-tarucas': 65, 'club-capibaras-xv': 65, 'club-selknam': 65, 'club-penarol-rugby': 63, 'club-yacare-xv': 62 };

/** Nombre/Apellido/valoración/edad/marca. La marca: `k` patea a los palos, `t` hace tries, `j` es promesa. Primero, los titulares. */
const list = (t: string): Known[] => t.split(',').map((q) => { const [first, last, ovr, age, tag] = q.trim().split('/'); return { first, last, ovr: Number(ovr), age: Number(age), tag: tag as Known['tag'] }; });
export const SRA_SQUADS: Record<string, RealSquad> = {
    'club-dogos-xv': {
        PI: list('E/Avaca/69/25/J, N/Revol Pitt/67/29, G/Fernández/63/21, F/Aguirre/60/19, L/Nassif/60/19, B/Costantini/60/22'),
        HO: list('J/Greising Revol/69/29, T/Montilla/64/24, R/Iglesias/63/23'),
        SL: list('E/Ocampo/66/23, V/Gozálvez/66/27, L/Simes/65/26, B/Vázquez Calcaterra/61/20, S/Vergara/60/22, S/Severine Luna/60/20'),
        TL: list('V/Cabral/66/23, G/Fissore/64/29, T/Gómez González/64/26, F/Torre/63/18/j, S/Neyra/60/19, S/Cabello/60/20, M/Cajal/60/21, S/Camargo/60/22'),
        MS: list('N/Viola/69/24/t, L/Bazán Vélez/68/30, B/Otero/60/20, G/Lozada/60/21'),
        AP: list('J/Hernández/66/26/k, G/Avaca/68/22/J, M/Giannantonio/60/19'),
        CE: list('F/Sánchez Valarolo/73/24, L/Gea Salim/60/19, I/De Vértiz/60/21, L/Haschisch/60/20'),
        WI: list('F/Pueyrredón/67/29/t, L/Cipriani/67/29/t, L/Avaca/66/24/J, A/De Vértiz/65/24, T/Silva/60/20'),
        FB: list('M/Soler/73/26/t'),
    },
    'club-pampas': {
        PI: list('L/Valle/64/20/j, N/Zunini/63/21, V/Vicente Vidal/63/21, F/Cebrón/62/19, G/Tello/61/22, T/Delmastro/61/19, A/Silva/61/22'),
        HO: list('F/Lusarreta/65/25, T/Ledesma Arocena/62/21, B/Cec/61/20'),
        SL: list('R/Fernández Criado/69/26, F/Sluga/68/24, B/Viero/61/22, N/Engelhard/61/19'),
        TL: list('J/Bernasconi/68/28, N/D’Amorim/67/28, J/Penoucos/67/27, J/Sorondo/64/20/j, J/Pérez Rachel/63/19, C/Monti/61/22'),
        MS: list('L/Marguery/66/28, R/Testoni/61/22, A/Gibert/61/20'),
        AP: list('E/Renthel/68/29/k, J/Leszczynski/67/28/k, T/Bunge/61/21, B/De Carabassa/61/22'),
        CE: list('M/Osadczuk/74/29, A/Fraga/68/29, S/Trivellini/61/22, T/Cubilla/61/20'),
        WI: list('S/Pernas/68/27/t, S/Marolda/67/24, J/Ulloa/66/28, B/Ledesma Arocena/64/21/j, B/Quiroga Miguens/64/20/j, N/Clausen/63/20'),
        FB: list('S/Cordero/69/33, J/Daireaux/61/22'),
    },
    // Marquieguez figura como fullback en el anuncio, pero en 2026 jugó 14 partidos, 12 de titular, todos con la 4, la 5 o la 19.
    // Los forwards de Tarucas figuran a la vez como segunda y tercera línea: el reparto entre las dos es aproximado.
    // Cárdenas, Duclos, Guc y Licudis están en la lista de la UAR sin puesto publicado: no entran hasta saberlo.
    'club-tarucas': {
        PI: list('R/Navarro/64/25, F/Palazzi/63/23, B/Garrido/63/26, B/Farías Cerioni/62/21, L/Egea/61/19, M/Petray/60/22, J/Zurita/60/19'),
        HO: list('J/Calderoni/64/22, J/Vivas Estrella/64/21, B/Salinas/60/20, J/Calliera/60/19'),
        SL: list('I/Marquieguez/66/26, A/Sarelli/65/25, T/Dande/64/25, M/Macome/60/20, W/Ojeda/60/20'),
        TL: list('T/Sbrocco/68/29, F/Cardozo/66/28, N/Parada Heit/60/22, P/Santillán/60/21, E/Fernández/60/19'),
        MS: list('E/Morales/65/27, E/Pregot/65/28, S/Pfister/64/27, S/Martos/60/22'),
        AP: list('I/Cerrutti/66/24/k, F/Serpa/63/20/j'),
        CE: list('M/Orlando/68/35, P/Coll/66/23, B/Estofan/65/23, S/Ferro/65/26/k, P/Pfister/63/27, S/Saleme/62/27'),
        WI: list('M/Pasquini/67/26/t, T/Vanni/66/28, T/Aguilar/60/21, C/Cerrutti/60/21, R/O’Gorman/60/21'),
        FB: list('L/Auad/60/21'),
    },
    'club-capibaras-xv': {
        PI: list('D/Correa/67/23, I/Orsetti/63/26, J/Rodríguez/62/26, R/Valdés/60/21, P/Annunziata/60/19, J/Onorato/60/21, F/Narváez/60/20'),
        HO: list('M/Cuneo/63/22, T/Bartolini/60/22, I/Dorronsoro/60/21'),
        SL: list('L/Bür/66/27, L/Colidio/65/24, B/Benavides/64/19/j, G/Sala/60/19, B/Aguilar/60/22'),
        TL: list('I/Gandini/68/24, F/Villagrán/66/24, B/Cañas/62/21, F/Benítez/62/23, I/Gómez/60/22, A/Giachello/60/22, A/Altamirano/60/21, A/García/60/20, B/Damioli/60/22'),
        MS: list('A/Sugasti/67/26, I/Zabella/60/19, T/Cornejo/60/22'),
        AP: list('I/Dogliani/69/29/k, J/Baronio/65/25/k, S/Vitola/61/19, P/González Fresneda/60/22'),
        CE: list('B/Heit/65/25, G/Chesini/65/29, B/Ordiz/61/20, P/Croce/60/21, V/Fernández/60/22'),
        WI: list('F/Rossetto/69/29/t, G/Di Capua/60/20, J/Estévez/60/22, S/Mendicino/60/20'),
        FB: list('J/Fanjul/60/19'),
    },
    'club-selknam': {
        PI: list('I/Gurruchaga/65/23, E/Shea/64/21, J/Carrasco/63/26, N/Aguayo/63/25, A/Pedrol/60/20'),
        HO: list('A/Böhme/67/28, S/Lues/64/26, J/Delgado/60/19'),
        SL: list('S/Pedrero/65/23, B/Sáez/63/23, A/Toth/63/28, M/Schlesinger/60/21'),
        TL: list('A/Escobar/66/24, C/Saavedra/65/29, S/Montagner/64/25, R/Martínez/63/22, E/Tchimino/63/22, M/Sigren/62/26, A/Villanueva/61/21'),
        MS: list('L/Berti/66/23, M/Torrealba/65/26, J/Bianchi/60/22'),
        AP: list('R/Fernández/65/29, T/Salas/62/26, J/Reyes/61/21'),
        CE: list('M/Garafulic/68/25/k, D/Saavedra/66/25, R/Araya/60/25, F/Méndez/60/22'),
        WI: list('N/Saab/64/28, M/Bustamante/62/24, C/Armstrong/61/26, Á/Castro/61/23'),
        FB: list('C/Game/65/27, L/Strabucchi/64/21'),
    },
    'club-penarol-rugby': {
        PI: list('M/Perillo/62/27, A/Iglesias/61/23, R/Piussi/61/25, F/Suárez Soto/60/23, M/Sanguinetti/60/24, J/Porro/59/22'),
        HO: list('J/Myszka/65/23, S/Pérez/60/25, J/Bessio/58/21'),
        SL: list('F/Aliaga/63/26, M/Rosmarino/61/28, E/Fryer/60/25, J2/Rodríguez/59/22'),
        TL: list('M/Ardao/65/29, M/Diana/64/27, L/Bianchi/64/23, M/Ponte/62/24, P/Suárez/61/21'),
        MS: list('A/Molinas/60/24, I/Amarillo/60/26, F/Lawlor/58/19'),
        AP: list('J/Ferrario/66/28/k, J/Pereira/58/22'),
        CE: list('J/Alonso/64/28, A/Perillo/63/22, J/Suárez Soto/63/23, N/Flesch/61/24, M/Acosta/60/24'),
        WI: list('I/Facciolo/63/21, T/Baca Castex/62/25, J/Thiel/59/21'),
        FB: list('N/Pittaluga/59/26'),
    },
    'club-yacare-xv': {
        PI: list('L/Quinteros/61/21, G/Del Pazo/60/22, N/Toth/60/25, C/Blasco/60/26, R/Rivadeneira/58/23'),
        HO: list('M/Benítez/62/22, J/Chávez/62/27, V/Marciali/59/26'),
        SL: list('J/Domínguez/63/27, M/Gasparotti/61/24, M/Muniagurria/59/27, L/González Las Heras/58/21'),
        TL: list('A/Núñez/63/26, J/Mernes/62/25, F/Bareiro/61/24, M/Todaro/61/23'),
        MS: list('J/Strada/61/26, G/Bareiro/59/27'),
        AP: list('J/Lamas/63/28/k, G/Parodi/57/19'),
        CE: list('R/Amarilla/63/25, S/Urbieta/60/27, F/Gaspes/60/21, R/Bareiro/59/25'),
        WI: list('J/González/64/24, A/López/63/26, F/Paiva/58/19'),
        FB: list('V/Quattrochi/61/23, F/Calello/61/26, J/Mussi/59/24'),
    },
};
