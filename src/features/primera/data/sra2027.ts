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
        PI: list('Enzo/Avaca/69/25/J, Nicolás/Revol Pitt/67/29, Galo/Fernández/63/21, Francisco/Aguirre/60/19, Leandro/Nassif/60/19, Benjamín/Costantini/60/22'),
        HO: list('Juan/Greising Revol/69/29, Tomás/Montilla/64/24, Ramiro/Iglesias/63/23'),
        SL: list('Enzo/Ocampo/66/23, Valentín/Gozálvez/66/27, Lautaro/Simes/65/26, Benjamín/Vázquez Calcaterra/61/20, Santiago/Vergara/60/22, Samuel/Severine Luna/60/20'),
        TL: list('Valentín/Cabral/66/23, Genaro/Fissore/64/29, Tomás/Gómez González/64/26, Federico/Torre/63/18/j, Santiago/Neyra/60/19, Santiago/Cabello/60/20, Mateo/Cajal/60/21, Simón/Camargo/60/22'),
        MS: list('Nicolás/Viola/69/24/t, Lautaro/Bazán Vélez/68/30, Bautista/Otero/60/20, Gonzalo/Lozada/60/21'),
        AP: list('Julián/Hernández/66/26/k, Giuliano/Avaca/68/22/J, Manuel/Giannantonio/60/19'),
        CE: list('Faustino/Sánchez Valarolo/73/24, Leonardo/Gea Salim/60/19, Ignacio/De Vértiz/60/21, León/Haschisch/60/20'),
        WI: list('Facundo/Pueyrredón/67/29/t, Lautaro/Cipriani/67/29/t, Luciano/Avaca/66/24/J, Agustín/De Vértiz/65/24, Timoteo/Silva/60/20'),
        FB: list('Mateo/Soler/73/26/t'),
    },
    'club-pampas': {
        PI: list('Laureano/Valle/64/20/j, Nahuel/Zunini/63/21, Valentín/Vicente Vidal/63/21, Fabrizio/Cebrón/62/19, Germán/Tello/61/22, Tobías/Delmastro/61/19, Agustín/Silva/61/22'),
        HO: list('Francisco/Lusarreta/65/25, Tadeo/Ledesma Arocena/62/21, Boris/Cec/61/20'),
        SL: list('Rodrigo/Fernández Criado/69/26, Francisco/Sluga/68/24, Bautista/Viero/61/22, Nicolás/Engelhard/61/19'),
        TL: list('Juan Pedro/Bernasconi/68/28, Nicolás/D’Amorim/67/28, Juan/Penoucos/67/27, Jerónimo/Sorondo/64/20/j, Juan Cruz/Pérez Rachel/63/19, Ciro/Monti/61/22'),
        MS: list('Lucas/Marguery/66/28, Rocco/Testoni/61/22, Agustín/Gibert/61/20'),
        AP: list('Estanislao/Renthel/68/29/k, Julián/Leszczynski/67/28/k, Tomás/Bunge/61/21, Blas/De Carabassa/61/22'),
        CE: list('Matías/Osadczuk/74/29, Agustín/Fraga/68/29, Santino/Trivellini/61/22, Tomás/Cubilla/61/20'),
        WI: list('Santiago/Pernas/68/27/t, Santiago/Marolda/67/24, Jerónimo/Ulloa/66/28, Benjamín/Ledesma Arocena/64/21/j, Bautista/Quiroga Miguens/64/20/j, Nahuel/Clausen/63/20'),
        FB: list('Santiago/Cordero/69/33, Joaquín/Daireaux/61/22'),
    },
    // Marquieguez figura como fullback en el anuncio, pero en 2026 jugó 14 partidos, 12 de titular, todos con la 4, la 5 o la 19.
    // Los forwards de Tarucas figuran a la vez como segunda y tercera línea: el reparto entre las dos es aproximado.
    // Cárdenas, Duclos, Guc y Licudis están en la lista de la UAR sin puesto publicado: no entran hasta saberlo.
    'club-tarucas': {
        PI: list('Rodrigo/Navarro/64/25, Francisco/Palazzi/63/23, Benjamín/Garrido/63/26, Benjamín/Farías Cerioni/62/21, Lorenzo/Egea/61/19, Marcelo/Petray/60/22, Juan Pablo/Zurita/60/19'),
        HO: list('José/Calderoni/64/22, Juan Manuel/Vivas Estrella/64/21, Bautista/Salinas/60/20, Juan Cruz/Calliera/60/19'),
        SL: list('Ignacio/Marquieguez/66/26, Agustín/Sarelli/65/25, Tomás/Dande/64/25, Mateo/Macome/60/20, Walter/Ojeda/60/20'),
        TL: list('Thiago/Sbrocco/68/29, Facundo/Cardozo/66/28, Nicolás/Parada Heit/60/22, Prudencio/Santillán/60/21, Ezequiel/Fernández/60/19'),
        MS: list('Eliseo/Morales/65/27, Estanislao/Pregot/65/28, Simón/Pfister/64/27, Santiago/Martos/60/22'),
        AP: list('Ignacio/Cerrutti/66/24/k, Federico/Serpa/63/20/j'),
        CE: list('Matías/Orlando/68/35, Pedro/Coll/66/23, Bautista/Estofan/65/23, Stefano/Ferro/65/26/k, Pablo/Pfister/63/27, Santiago/Saleme/62/27'),
        WI: list('Mateo/Pasquini/67/26/t, Tomás/Vanni/66/28, Tobías/Aguilar/60/21, Cipriano/Cerrutti/60/21, Rafael/O’Gorman/60/21'),
        FB: list('Lucio/Auad/60/21'),
    },
    'club-capibaras-xv': {
        PI: list('Diego/Correa/67/23, Ignacio/Orsetti/63/26, Juan/Rodríguez/62/26, Ramiro/Valdés/60/21, Pedro/Annunziata/60/19, Jorge/Onorato/60/21, Federico/Narváez/60/20'),
        HO: list('Manuel/Cuneo/63/22, Tomás/Bartolini/60/22, Ignacio/Dorronsoro/60/21'),
        SL: list('Lucas/Bür/66/27, Lorenzo/Colidio/65/24, Bautista/Benavides/64/19/j, Gabriel/Sala/60/19, Benicio/Aguilar/60/22'),
        TL: list('Ignacio/Gandini/68/24, Felipe/Villagrán/66/24, Basilio/Cañas/62/21, Franco/Benítez/62/23, Ignacio/Gómez/60/22, Augusto/Giachello/60/22, Agustín/Altamirano/60/21, Agustín/García/60/20, Bautista/Damioli/60/22'),
        MS: list('Alejo/Sugasti/67/26, Ignacio/Zabella/60/19, Tomás/Cornejo/60/22'),
        AP: list('Ignacio/Dogliani/69/29/k, Juan Bautista/Baronio/65/25/k, Santiago/Vitola/61/19, Pedro/González Fresneda/60/22'),
        CE: list('Bruno/Heit/65/25, Guido/Chesini/65/29, Benjamín/Ordiz/61/20, Pietro/Croce/60/21, Valentín/Fernández/60/22'),
        WI: list('Franco/Rossetto/69/29/t, Gino/Di Capua/60/20, Juan/Estévez/60/22, Santiago/Mendicino/60/20'),
        FB: list('Joaquín/Fanjul/60/19'),
    },
    'club-selknam': {
        PI: list('Iñaki/Gurruchaga/65/23, Emilio/Shea/64/21, Javier/Carrasco/63/26, Norman/Aguayo/63/25, Alan/Pedrol/60/20'),
        HO: list('Augusto/Böhme/67/28, Salvador/Lues/64/26, Jorge/Delgado/60/19'),
        SL: list('Santiago/Pedrero/65/23, Bruno/Sáez/63/23, Agustín/Toth/63/28, Maximiliano/Schlesinger/60/21'),
        TL: list('Alfonso/Escobar/66/24, Clemente/Saavedra/65/29, Santiago/Montagner/64/25, Raimundo/Martínez/63/22, Ernesto/Tchimino/63/22, Martín/Sigren/62/26, Augusto/Villanueva/61/21'),
        MS: list('Lucas/Berti/66/23, Marcelo/Torrealba/65/26, Juan Sebastián/Bianchi/60/22'),
        AP: list('Rodrigo/Fernández/65/29, Tomás/Salas/62/26, Juan Cruz/Reyes/61/21'),
        CE: list('Matías/Garafulic/68/25/k, Domingo/Saavedra/66/25, Rodrigo/Araya/60/25, Felipe/Méndez/60/22'),
        WI: list('Nicolás/Saab/64/28, Manuel/Bustamante/62/24, Clemente/Armstrong/61/26, Álvaro/Castro/61/23'),
        FB: list('Cristóbal/Game/65/27, Luca/Strabucchi/64/21'),
    },
    'club-penarol-rugby': {
        PI: list('Mateo/Perillo/62/27, Agustín/Iglesias/61/23, Reinaldo/Piussi/61/25, Francisco/Suárez Soto/60/23, Mateo/Sanguinetti/60/24, Jesús/Porro/59/22'),
        HO: list('Joaquín/Myszka/65/23, Sebastián/Pérez/60/25, Juan Francisco/Bessio/58/21'),
        SL: list('Felipe/Aliaga/63/26, Manuel/Rosmarino/61/28, Ethan/Fryer/60/25, José Ignacio/Rodríguez/59/22'),
        TL: list('Manuel/Ardao/65/29, Manuel/Diana/64/27, Lucas/Bianchi/64/23, Manuel/Ponte/62/24, Pedro/Suárez/61/21'),
        MS: list('Alejandro/Molinas/60/24, Icaro/Amarillo/60/26, Francisco/Lawlor/58/19'),
        AP: list('Justo/Ferrario/66/28/k, Juan Francisco/Pereira/58/22'),
        CE: list('Juan Manuel/Alonso/64/28, Alfonso/Perillo/63/22, Joaquín/Suárez Soto/63/23, Noah/Flesch/61/24, Mateo/Acosta/60/24'),
        WI: list('Ignacio/Facciolo/63/21, Tomás/Baca Castex/62/25, James/Thiel/59/21'),
        FB: list('Nicolás/Pittaluga/59/26'),
    },
    'club-yacare-xv': {
        PI: list('Luis/Quinteros/61/21, Gonzalo/Del Pazo/60/22, Nicolás/Toth/60/25, Camilo/Blasco/60/26, Rodolfo/Rivadeneira/58/23'),
        HO: list('Matías/Benítez/62/22, Jordi/Chávez/62/27, Valentino/Marciali/59/26'),
        SL: list('Joaquín/Domínguez/63/27, Mateo/Gasparotti/61/24, Matías/Muniagurria/59/27, Lautaro/González Las Heras/58/21'),
        TL: list('Ariel/Núñez/63/26, Juan Bautista/Mernes/62/25, Francisco/Bareiro/61/24, Manuel/Todaro/61/23'),
        MS: list('Juan Cruz/Strada/61/26, Gonzalo/Bareiro/59/27'),
        AP: list('Joaquín/Lamas/63/28/k, Gianfranco/Parodi/57/19'),
        CE: list('Ramiro/Amarilla/63/25, Sebastián/Urbieta/60/27, Francisco/Gaspes/60/21, Rafael/Bareiro/59/25'),
        WI: list('Juan Daniel/González/64/24, Arturo/López/63/26, Facundo/Paiva/58/19'),
        FB: list('Valentino/Quattrochi/61/23, Francisco/Calello/61/26, Joaquín/Mussi/59/24'),
    },
};
