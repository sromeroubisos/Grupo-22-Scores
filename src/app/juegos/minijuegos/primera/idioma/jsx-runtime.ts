/*
 * El `jsx` de React con un paso antes: los textos salen en el idioma de la pantalla. Lo usa cada .tsx del juego con
 * `@jsxImportSource`. En español no hace nada. Solo mira etiquetas de verdad (`p`, `button`): lo que se le pasa a un
 * componente se traduce cuando llega a una.
 */
import { Fragment, jsx as jsx0, jsxs as jsxs0 } from 'react/jsx-runtime';
import { conDolares, plata } from './moneda';
import { hayApodos, idioma, junto, milesDe, tr } from './tr';

const di = (t: string) => plata(tr(t), milesDe()), dicho = (t: string | null) => (t === null ? null : plata(t, milesDe()));

export { Fragment };
export type { JSX } from 'react/jsx-runtime';

const ATTRS = ['aria-label', 'aria-valuetext', 'aria-description', 'title', 'placeholder', 'alt', 'label'] as const;
const text = (v: unknown): v is string | number => typeof v === 'string' || typeof v === 'number';

/** Lo que quedó partido y no está entero en el diccionario: cada tramo entre puntos medios se lee por su cuenta ("Wing · ", 19, " años"). */
function tramos(run: readonly string[]): string {
    const l: string[][] = [[]];
    for (const q of run) q.split(' · ').forEach((w, i) => { if (i) l.push([]); l[l.length - 1].push(w); });
    return l.map((q) => (q.length > 1 ? dicho(junto(q.join(''))) ?? (conDolares() || hayApodos() ? plata(q.map(tr).join(''), milesDe()) : q.map(tr).join('')) : di(q[0]))).join(' · ');
}
/** Los textos seguidos se leen juntos ("Faltan ", 3, " días"). Quedan en el lugar del primero, para no mover a los demás. */
function kids(list: readonly unknown[]): unknown[] {
    const out = list.slice();
    for (let i = 0; i < out.length; i++) {
        if (!text(out[i])) continue;
        let j = i + 1; while (j < out.length && (text(out[j]) || out[j] == null || typeof out[j] === 'boolean')) j++;
        const run = out.slice(i, j).filter(text).map(String);
        if (run.length > 1) { const all = run.join(''); out[i] = dicho(junto(all)) ?? tramos(run); for (let k = i + 1; k < j; k++) out[k] = null; } else out[i] = di(run[0]);
        i = j - 1;
    }
    return out;
}
export function traducir(type: unknown, props: Record<string, unknown>): Record<string, unknown> {
    if ((idioma() === 'es' && !conDolares() && !hayApodos()) || (typeof type !== 'string' && type !== Fragment) || props.translate === 'no') return props;
    const c = props.children; let out = props;
    if (text(c)) out = { ...out, children: di(String(c)) }; else if (Array.isArray(c) && c.some(text)) out = { ...out, children: kids(c) };
    for (const k of ATTRS) if (typeof props[k] === 'string') { if (out === props) out = { ...props }; out[k] = di(props[k] as string); }
    return out;
}
export const jsx: typeof jsx0 = (type, props, key) => jsx0(type, traducir(type, props as Record<string, unknown>), key);
export const jsxs: typeof jsxs0 = (type, props, key) => jsxs0(type, traducir(type, props as Record<string, unknown>), key);
