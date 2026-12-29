/*
 * La Liga Mundial de Clubes: una división arriba de la Primera de todas las regiones de Mi Club. Baja uno solo, a la Primera
 * de su región, y lo reemplaza el que gana un mata-mata entre los campeones de cada región. El Mundial de Clubes, la copa,
 * se sigue jugando aparte. Puro.
 */
export const LIGA_MUNDIAL = 'Liga Mundial de Clubes', REPECHAJE = 'Copa de Campeones de Región', PLAZAS = 10, /** Los primeros de la Liga Mundial juegan el Mundial de Clubes del año siguiente. */ AL_MUNDIAL = 4;
/** Cuántos clubes pone cada región al fundarla: uno cada una y, los que faltan, de a uno en el orden en que vienen. */
export function reparto(regiones: number, plazas = PLAZAS): number[] {
    return Array.from({ length: regiones }, (_, i) => Math.floor(plazas / regiones) + Number(i < plazas % regiones));
}
/** Lo que vale cada puesto, del mejor al último, contra el mejor (`a`) y el del medio (`b`) de una Primera: todos juegan como para salir campeones en su región. */
export const escala = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, k) => Math.min(92, a + 2 - ((a + 2 - b) * k) / Math.max(1, n - 1)));
/**
 * Uno se va de una pirámide a la Liga Mundial, otro vuelve, o las dos cosas. Los demás se corren un lugar para que ninguna
 * división cambie de largo. Nadie se corre dos veces: baja uno que ya estaba en esa división, y el club propio no se toca.
 * `era`: las divisiones del año que terminó. `puesto`: cómo terminó cada uno, contando desde arriba de todo. `libre`: quién entra por abajo.
 */
export function encajar(divs: string[][], era: string[][], q: { sale?: string; vuelve?: string; puesto: (id: string) => number; libre: () => string | undefined; quieto: string }): { divs: string[][]; /** El que bajó de Primera para hacerle lugar al que vuelve. */ baja?: string } {
    const out = divs.map((d) => d.slice()), largo = divs.map((d) => d.length); let baja: string | undefined;
    if (q.sale) { const i = out.findIndex((d) => d.includes(q.sale!)); if (i >= 0) out[i] = out[i].filter((id) => id !== q.sale); }
    // El que vuelve va primero: así entra a la copa continental.
    if (q.vuelve) out[0] = [q.vuelve, ...out[0]];
    out.forEach((d, i) => {
        while (d.length > largo[i]) {
            const l = d.filter((id) => id !== q.quieto && id !== q.vuelve), viejos = l.filter((id) => era[i]?.includes(id)), peor = (viejos.length ? viejos : l).sort((a, b) => q.puesto(b) - q.puesto(a) || a.localeCompare(b))[0];
            d.splice(d.indexOf(peor), 1); if (!i) baja = peor; if (out[i + 1]) out[i + 1].unshift(peor);
        }
        while (d.length < largo[i]) {
            const next = out[i + 1], sube = next ? next.filter((id) => id !== q.quieto).sort((a, b) => q.puesto(a) - q.puesto(b) || a.localeCompare(b))[0] : q.libre();
            if (!sube) break;
            if (next) next.splice(next.indexOf(sube), 1); d.push(sube);
        }
    });
    return { divs: out, ...(baja ? { baja } : {}) };
}
