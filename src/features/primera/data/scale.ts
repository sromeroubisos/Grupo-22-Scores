/*
 * Las dos escalas de la valoración, en rugby.
 *
 * Los clubes amateurs de América están cargados en una escala LOCAL: ahí el mejor del país tiene 89, no porque esté a la
 * par de Toulouse sino para que sus torneos salgan parejos. En todo el juego se muestra la MUNDIAL: los mejores clubes
 * argentinos en 66, la última división en 20, el Super Rugby Américas de 67 a 75 y las grandes ligas de Europa de 70 a 90.
 *
 * Los archivos de datos siguen en la local: la cuenta se hace al leer el catálogo (`model.ts`). Una carrera en una liga
 * de estas también sigue en la local por adentro (`season/club.ts`) y se traduce al mostrar. Puro.
 */
const LOW = 38, FLOOR = 20, BEST = 89, TOP = 66, STEP = (TOP - FLOOR) / (BEST - LOW);
/** De la local a la mundial. */
export const toWorld = (local: number) => FLOOR + (local - LOW) * STEP;
/** De la mundial a la local. Un profesional pasa los cien: ver `LOCAL_TOP`. */
export const toLocal = (world: number) => LOW + (world - FLOOR) / STEP;
/** Cuántos puntos de la mundial vale uno de la local. */
export const LOCAL_STEP = STEP;
/** El 99 de la mundial, en la local: hasta ahí puede llegar un jugador en una carrera de estas. */
export const LOCAL_TOP = Math.floor(toLocal(99));
/** Lo que se ve de una valoración de la local. */
export const shownLocal = (v: number) => Math.round(toWorld(v));

/** Argentina (y su femenino), Uruguay, Chile, Brasil, Paraguay, Perú, Colombia, Bolivia, Ecuador, Venezuela, México y Costa Rica. */
const AMATEUR = /^(ar|af|uy|cl|br|py|pe|co|bo|ec|ve|mx|cr)-/;
/** Si ese club está cargado en la escala local. Las franquicias y las selecciones no: van en la mundial. */
export const isAmateur = (sport: 'rugby' | 'hockey', id: string) => sport === 'rugby' && AMATEUR.test(id);
/** Los niveles con los que se simula un partido: entre dos amateurs manda la local, que es la que separa bien a sus clubes. */
export const duel = (sport: 'rugby' | 'hockey', h: string, a: string, lh: number, la: number): [number, number] => (isAmateur(sport, h) && isAmateur(sport, a) ? [toLocal(lh), toLocal(la)] : [lh, la]);
