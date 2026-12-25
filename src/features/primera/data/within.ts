/*
 * Las regiones y los circuitos de adentro de un país: qué zonas del catálogo son de cada uno. Sirve para agrupar las
 * ligas por país, para que un circuito chico no llene la lista de torneos de los demás y para los emblemas. Puro.
 */
export const WITHIN: Record<string, string[]> = {
    Australia: ['Sídney', 'Queensland', 'Canberra', 'Perth', 'Melbourne', 'Adelaida', 'Newcastle', 'Darwin'],
    'Nueva Zelanda': ['Auckland', 'Wellington', 'Christchurch', 'North Shore', 'Waikato', 'Bay of Plenty', 'Counties Manukau', 'Dunedin', "Hawke's Bay", 'Manawatū', 'Taranaki', 'Southland', 'Northland', 'Tasman'],
    'Estados Unidos': ['Universitario D1A', 'Universitario NCR', 'Universitario D1AA', 'Clubes de Estados Unidos', 'Universitario femenino'],
    Canadá: ['Columbia Británica', 'Ontario', 'Quebec', 'Universitario de Canadá'],
    Sudáfrica: ['Universitario de Sudáfrica', 'Ciudad del Cabo', 'Pretoria', 'Johannesburgo', 'Free State', 'Eastern Province', 'Border', 'Boland'],
    Japón: ['Universitario de Japón'], Inglaterra: ['Universitario británico'], Chile: ['Centro y sur de Chile', 'Norte de Chile'], Brasil: ['Universitario de Brasil'], Colombia: ['Bogotá'],
};
const LAND = new Map(Object.entries(WITHIN).flatMap(([land, l]) => l.map((z): [string, string] => [z, land])));
/** El país de una zona. Una liga nacional ya lo lleva de nombre. */
export const landZone = (zone: string) => LAND.get(zone) ?? zone;
/** Los que se siguen desde cualquier parte: son lo más alto que hay en su país. */
const SEEN = ['Sídney', 'Queensland', 'Bogotá', 'Columbia Británica', 'Ontario'];
export const isInner = (zone: string) => LAND.has(zone) && !SEEN.includes(zone);
/** Las zonas de un país, en el orden en que se muestran. */
export const zonesOf = (land: string) => [land, ...(WITHIN[land] ?? [])];
