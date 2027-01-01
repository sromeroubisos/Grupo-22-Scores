/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { flagOf } from '@/features/primera/data/flags';
import { LAND_NAME, LANDS, SIDE_NAME, topOf, type Cupos, type Side } from '@/features/primera/season/cupos';
import { EURO_CODE, EURO_LAND, EURO_NAME, EURO_SIDES, EURO_TOP, euroRank, type Euro } from '@/features/primera/season/eurocopas';
import s from './game.module.css';
import m from './modes.module.css';

const SIDES: Side[] = ['lib', 'sud'];
interface Fila { id: string; name: string; flag?: string | null; me: boolean; n: { v: number; /** Lo que cambió desde el año anterior. */ d: number; top: boolean }[] }
/** Un renglón por país o liga y una columna por copa. Los nombres de las copas van arriba, una vez, con su color: en cada columna no entraban. */
function Lugares({ cols, rows, que, label }: { cols: { id: string; label: string }[]; rows: Fila[]; que: string; label: string }) {
    const half = Math.ceil(rows.length / 2);
    return <div className={m.cuposBox}><ul className={m.cuposQue} aria-hidden="true">{cols.map((k) => <li key={k.id} data-side={k.id}>{k.label}</li>)}</ul>
        <div className={m.cupos} data-three={cols.length > 2 || undefined}>{[rows.slice(0, half), rows.slice(half)].map((part, i) => <table key={i} aria-label={`${label}, parte ${i + 1} de 2`}>
            <colgroup><col />{cols.map((k) => <col key={k.id} style={{ width: cols.length > 2 ? '15%' : '22%' }} />)}</colgroup>
            <thead className={s.sr}><tr><th scope="col">{que}</th>{cols.map((k) => <th key={k.id} scope="col">{k.label}</th>)}</tr></thead>
            <tbody>{part.map((r) => <tr key={r.id} data-me={r.me || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
                <th scope="row">{r.flag && <img src={r.flag} alt="" width={25} height={18} loading="lazy" decoding="async" />}{r.name}</th>{r.n.map(({ v, d, top }, k) => <td key={cols[k].id} data-side={cols[k].id} data-top={top || undefined}>{v || '–'}{d !== 0 && <i data-up={d > 0 || undefined}>{d > 0 ? '▲' : '▼'}<span className={s.sr}>{d > 0 ? ` ${d} más que el año anterior` : ` ${-d} menos que el año anterior`}</span></i>}</td>)}
            </tr>)}</tbody>
        </table>)}</div></div>;
}
/** Cómo se reparten los lugares de las copas de América. */
export default function CuposTable({ q, land, year }: { q: Cupos; /** Tu país. */ land?: string | null; year?: number }) {
    const total = (l: string) => q.now.lib[l] * 100 + q.now.sud[l], list = LANDS.slice().sort((a, b) => total(b) - total(a));
    return <Lugares que="País" label={`Lugares de cada país${year ? ` en ${year}` : ''}`} cols={SIDES.map((k) => ({ id: k, label: SIDE_NAME[k] }))} rows={list.map((l) => ({ id: l, name: LAND_NAME[l], flag: flagOf(l), me: l === land, n: SIDES.map((k) => { const v = q.now[k][l]; return { v, d: q.was ? v - q.was[k][l] : 0, top: v === topOf(l, q) }; }) }))} />;
}
/** Cómo se mueven los lugares, en pocas líneas. */
export const CUPOS_HOW = ['Cada partido entre países se compara con lo que se esperaba. Que un chileno le gane a un argentino suma mucho; al revés, casi nada.', 'Cuentan los últimos cuatro años. El que más rinde suma un lugar y el que menos rinde lo pierde.', 'El máximo es 7 por copa. Argentina llega a 14 porque son dos regiones: Buenos Aires y el Interior.'];
export function CuposHelp({ una }: { /** Argentina juega con una sola liga, la del usuario. */ una?: boolean }) { return <ul className={m.cuposHow}>{[...CUPOS_HOW.slice(0, 2), una ? 'El máximo es 7 por copa.' : CUPOS_HOW[2]].map((t) => <li key={t}>{t}</li>)}</ul>; }
/** Los lugares de las ligas de Europa, de la mejor a la peor del ranking. */
export function EuroTable({ q, league }: { q: Euro; /** Tu liga. */ league?: string }) {
    return <Lugares que="Liga" label="Lugares de cada liga" cols={EURO_SIDES.map((k) => ({ id: k, label: EURO_NAME[k] }))} rows={euroRank(q).map((l) => { const code = EURO_CODE[l]; return { id: l, name: EURO_LAND[l], flag: code && flagOf(code), me: l === league, n: EURO_SIDES.map((k) => { const v = q.now[k][l]; return { v, d: q.was ? v - q.was[k][l] : 0, top: v === EURO_TOP[k] }; }) }; })} />;
}
export const EURO_HOW = ['Las ligas mejor ubicadas en el ranking van directo a los grupos. Las demás juegan una fase previa.', 'El que pierde la fase previa sigue en la copa de abajo.', 'Cada partido entre ligas distintas mueve el ranking. Todos los años, la que más rinde puede sumar un lugar y la que menos, perderlo.'];
export function EuroHelp() { return <ul className={m.cuposHow}>{EURO_HOW.map((t) => <li key={t}>{t}</li>)}</ul>; }
