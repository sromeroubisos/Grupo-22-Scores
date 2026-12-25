/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { flagOf } from '@/features/primera/data/flags';
import { LAND_NAME, LANDS, SIDE_NAME, topOf, type Cupos, type Side } from '@/features/primera/season/cupos';
import { EURO_CODE, EURO_LAND, EURO_NAME, EURO_SIDES, EURO_TOP, euroRank, type Euro } from '@/features/primera/season/eurocopas';
import s from './game.module.css';
import m from './modes.module.css';

const SIDES: Side[] = ['lib', 'sud'];
/** Cómo se reparten los lugares: un renglón por país y una columna por copa, con lo que cambió desde el año anterior. */
export default function CuposTable({ q, land, year }: { q: Cupos; /** Tu país. */ land?: string | null; year?: number }) {
    const total = (l: string) => q.now.lib[l] * 100 + q.now.sud[l], list = LANDS.slice().sort((a, b) => total(b) - total(a)), half = Math.ceil(list.length / 2);
    const cell = (l: string, side: Side) => {
        const n = q.now[side][l], d = q.was ? n - q.was[side][l] : 0;
        return <td key={side} data-side={side} data-top={n === topOf(l) || undefined}>{n || '–'}{d !== 0 && <i data-up={d > 0 || undefined}>{d > 0 ? '▲' : '▼'}<span className={s.sr}>{d > 0 ? ` ${d} más que el año anterior` : ` ${-d} menos que el año anterior`}</span></i>}</td>;
    };
    return <div className={m.cupos}>{[list.slice(0, half), list.slice(half)].map((part, i) => <table key={i} aria-label={`Lugares de cada país${year ? ` en ${year}` : ''}, parte ${i + 1} de 2`}>
        <thead><tr><th scope="col">País</th>{SIDES.map((k) => <th key={k} scope="col" data-side={k}>{SIDE_NAME[k]}</th>)}</tr></thead>
        <tbody>{part.map((l) => <tr key={l} data-me={l === land || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
            <th scope="row"><img src={flagOf(l)!} alt="" width={25} height={18} loading="lazy" decoding="async" />{LAND_NAME[l]}</th>{SIDES.map((k) => cell(l, k))}
        </tr>)}</tbody>
    </table>)}</div>;
}
/** Cómo se mueven los lugares, en pocas líneas. */
export const CUPOS_HOW = ['Cada partido entre países se compara con lo que se esperaba. Que un chileno le gane a un argentino suma mucho; al revés, casi nada.', 'Cuentan los últimos cuatro años. El que más rinde suma un lugar y el que menos rinde lo pierde.', 'El máximo es 7 por copa. Argentina llega a 14 porque son dos regiones: Buenos Aires y el Interior.'];
export function CuposHelp() { return <ul className={m.cuposHow}>{CUPOS_HOW.map((t) => <li key={t}>{t}</li>)}</ul>; }
/** Los lugares de las ligas de Europa, de la mejor a la peor del ranking. */
export function EuroTable({ q, league }: { q: Euro; /** Tu liga. */ league?: string }) {
    const list = euroRank(q), half = Math.ceil(list.length / 2), short = { cl: 'Campeones', el: 'Europa', co: 'Conferencia' };
    return <div className={m.cupos} data-three>{[list.slice(0, half), list.slice(half)].map((part, i) => <table key={i} aria-label={`Lugares de cada liga, parte ${i + 1} de 2`}>
        <thead><tr><th scope="col">Liga</th>{EURO_SIDES.map((k) => <th key={k} scope="col" data-side={k}><abbr title={EURO_NAME[k]}>{short[k]}</abbr></th>)}</tr></thead>
        <tbody>{part.map((l) => { const code = EURO_CODE[l], flag = code && flagOf(code); return <tr key={l} data-me={l === league || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
            <th scope="row">{flag && <img src={flag} alt="" width={25} height={18} loading="lazy" decoding="async" />}{EURO_LAND[l]}</th>{EURO_SIDES.map((k) => { const n = q.now[k][l], d = q.was ? n - q.was[k][l] : 0; return <td key={k} data-side={k} data-top={n === EURO_TOP[k] || undefined}>{n || '–'}{d !== 0 && <i data-up={d > 0 || undefined}>{d > 0 ? '▲' : '▼'}<span className={s.sr}>{d > 0 ? ` ${d} más que el año anterior` : ` ${-d} menos que el año anterior`}</span></i>}</td>; })}
        </tr>; })}</tbody>
    </table>)}</div>;
}
export const EURO_HOW = ['Las ligas mejor ubicadas en el ranking van directo a los grupos. Las demás juegan una fase previa.', 'El que pierde la fase previa sigue en la copa de abajo.', 'Cada partido entre ligas distintas mueve el ranking. Todos los años, la que más rinde puede sumar un lugar y la que menos, perderlo.'];
export function EuroHelp() { return <ul className={m.cuposHow}>{EURO_HOW.map((t) => <li key={t}>{t}</li>)}</ul>; }
