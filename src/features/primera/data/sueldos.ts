/*
 * Lo que se cobra en cada liga, en dólares por año y en promedio. Publicado: Top 14 y Pro D2 (informe de la LNR y estudio
 * Nexia), Premiership, Super Rugby Pacific, Championship y MLR. Super Rugby Américas: tres contratos, de mil a tres mil
 * por mes. El resto es una estimación por el nivel de la liga. De acá sale a cuántos dólares equivale un crédito.
 */
const MEDIA: Record<string, number> = {
    top14: 280000, prem: 215000, urc: 140000, 'super-rugby': 95000, 'jpn-d1': 150000, prod2: 82000, sra: 24000, 'us-mlr': 25000,
    'en-challenger-union': 33000, 'nz-npc': 30000, 'currie-premier': 30000, 'jpn-d2': 60000, 'jpn-d3': 35000, 'kr-liga': 30000,
    'fr-nacional': 30000, 'fr-nacional-2': 14000, 'fr-nacional-2-este': 14000, 'en-nacional-1': 12000, 'za-curry-ascenso': 12000, 'wa-premier': 10000,
    'fen-premier-union': 9000, 'ffr-elite14': 8000, 'nzf-aupiki': 14000, 'auf-super': 14000, 'usf-elite': 6000,
};
/** Para una liga que no está en la tabla: por el nivel promedio de sus clubes. */
const ESCALONES: [number, number][] = [[55, 7000], [65, 12000], [75, 26000], [85, 130000], [92, 280000]];
export function mediaDe(id: string, nivel: number): number {
    if (MEDIA[id]) return MEDIA[id];
    const i = ESCALONES.findIndex(([v]) => nivel <= v); if (i === 0) return ESCALONES[0][1]; if (i < 0) return ESCALONES.at(-1)![1];
    const [a, x] = ESCALONES[i - 1], [b, y] = ESCALONES[i]; return Math.round(x * (y / x) ** ((nivel - a) / (b - a)));
}
/** En cuántas fechas se reparte el sueldo de un año. */
export const FECHAS = 24;
/** Los contratos del Super Rugby Américas, por mes. */
export const CONTRATOS_SRA = [1000, 2000, 3000] as const;
/** Lo más que paga por mes un club argentino que se hace profesional: lo mismo que el contrato más bajo del Super Rugby Américas, así no le compite. */
export const TOPE_ARG = 1000;
/** A cuántos dólares equivale un crédito donde no se pagan sueldos de verdad. */
export const AMATEUR = 60;
/** Qué parte de lo que entra en el año la ponen los patrocinadores. Francia, de la LNR; el resto, estimado. */
export const SPONSORS: Record<string, number> = { top14: 0.45, prod2: 0.48 };
/** Las selecciones que les suman un extra a los del Super Rugby Américas, y entre cuánto y cuánto cobra por mes un convocado. */
export const SELECCION: Record<string, string> = { ARG: 'Pumas', CHI: 'Cóndores', URU: 'Teros' };
export const PAGA_SELECCION = [4000, 4500] as const;
/** Sin centavos ni números raros. */
export const redondo = (v: number) => { const k = v < 1000 ? 10 : v < 10000 ? 50 : v < 100000 ? 500 : 1000; return Math.round(v / k) * k; };
