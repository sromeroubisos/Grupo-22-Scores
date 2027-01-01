/*
 * Las ligas de clubes puestas a la par entre países, en rugby masculino. Los datos de cada país se cargaron por separado
 * y los mejores clubes argentinos quedaban por debajo de la liga de Georgia y de la de Rumania.
 *
 * Es una estimación, no una medición: esos clubes no se enfrentan. Lo que se tuvo en cuenta: los clubes argentinos forman
 * a los jugadores de cuatro franquicias y de los Pumas; en Georgia y Rumania lo fuerte está en la selección y en la
 * franquicia, que van aparte y no se tocan; y España queda a la par de Buenos Aires, porque suma extranjeros.
 *
 * Mi Club no lo usa: ahí cada región vale lo mismo (`season/parejo.ts`). Puro.
 */
/** Cuánto sube un club argentino, en la escala local: nada hasta 60, más cuanto más fuerte, y otra vez nada en 89, que es el tope: ningún club amateur alcanza a una franquicia del Super Rugby Américas. */
const SUBE = { from: 60, per: 0.25, top: 89, back: 0.45 };
/** Cuánto bajan todos los clubes de esos países. */
const BAJAN: Record<string, number> = { ge: 5, ro: 4 };
/** Lo que se le suma al nivel con el que está cargado. */
export function ajuste(id: string, raw: number): number {
    const land = id.slice(0, id.indexOf('-'));
    if (land === 'ar') return Math.round(Math.max(0, Math.min((raw - SUBE.from) * SUBE.per, (SUBE.top - raw) * SUBE.back)));
    return Object.hasOwn(BAJAN, land) ? -BAJAN[land] : 0;
}
