/*
 * Las regiones y los circuitos de adentro de un país: qué zonas del catálogo son de cada uno. Sirve para agrupar las
 * ligas por país, para que un circuito chico no llene la lista de torneos de los demás y para los emblemas. Puro.
 */
export const WITHIN: Record<string, string[]> = {
    Australia: ['Sídney', 'Queensland', 'Canberra', 'Perth', 'Melbourne', 'Adelaida', 'Newcastle', 'Darwin', 'Far North Queensland', 'Sunshine Coast', 'Tasmania', 'Central West', 'South West', 'Tamworth', 'New England', 'Central Coast', 'Riverina', 'Mid North Coast', 'Illawarra'],
    'Nueva Zelanda': ['Auckland', 'Wellington', 'Christchurch', 'North Shore', 'Waikato', 'Bay of Plenty', 'Counties Manukau', 'Dunedin', "Hawke's Bay", 'Manawatū', 'Taranaki', 'Southland', 'Northland', 'Tasman', 'Whanganui', 'King Country', 'Wairarapa', 'Horowhenua-Kapiti', 'Thames Valley', 'Poverty Bay', 'East Coast', 'Mid Canterbury', 'South Canterbury', 'North Otago', 'West Coast', 'Central Otago', 'South Otago', 'Eastern Bay of Plenty'],
    'Estados Unidos': ['Universitario D1A', 'Universitario NCR', 'Universitario D1AA', 'Clubes de Estados Unidos', 'Universitario femenino'],
    Canadá: ['Columbia Británica', 'Ontario', 'Quebec', 'Universitario de Canadá', 'Alberta', 'Praderas', 'Nueva Escocia'],
    Sudáfrica: ['Universitario de Sudáfrica', 'Ciudad del Cabo', 'Pretoria', 'Johannesburgo', 'Free State', 'Eastern Province', 'Border', 'Boland', 'Paarl', 'Norte de Sudáfrica'],
    Japón: ['Universitario de Japón', 'Este de Japón', 'Oeste de Japón', 'Kyushu'], Inglaterra: ['Universitario británico'], Chile: ['Centro y sur de Chile', 'Norte de Chile'], Brasil: ['Universitario de Brasil'], Colombia: ['Bogotá'],
};
const LAND = new Map(Object.entries(WITHIN).flatMap(([land, l]) => l.map((z): [string, string] => [z, land])));
/** El país de una zona. Una liga nacional ya lo lleva de nombre. */
export const landZone = (zone: string) => LAND.get(zone) ?? zone;
/** Los que se siguen desde cualquier parte: son lo más alto que hay en su país. */
const SEEN = ['Sídney', 'Queensland', 'Bogotá', 'Columbia Británica', 'Ontario'];
export const isInner = (zone: string) => LAND.has(zone) && !SEEN.includes(zone);
/** Las zonas de un país, en el orden en que se muestran. */
export const zonesOf = (land: string) => [land, ...(WITHIN[land] ?? [])];
