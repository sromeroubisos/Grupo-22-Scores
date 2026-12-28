/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { nameOf, POS_LABEL } from '@/features/primera/data/model';
import { clubOf, raise, riseBlock, youthNames, type Career } from '@/features/primera/season/club';
import { rompio, type Jugo } from '@/features/primera/season/jornada';
import s from './game.module.css';
import j from './jornada.module.css';

/* La Intermedia y la Preintermedia de la última fecha: cómo salieron y quién se destacó. */

/** Con coma, como se dice un puntaje. */
const nota = (n: number) => (n / 10).toFixed(1).replace('.', ',');
const hizo = (c: Career, g: number) => (c.sport === 'rugby' ? (g === 1 ? '1 try' : `${g} tries`) : g === 1 ? '1 gol' : `${g} goles`);
const figura = (c: Career, q: Jugo) => { const f = q.fig; return f && (f.sup ? c.squad : c.inf?.kids ?? []).find((p) => p.id === f.id); };
const division = (c: Career, q: Jugo) => youthNames(c).find((d) => d.id === q.d)!.label;
/** Lo que se avisa en Inicio: el que la rompió y todavía puede subir. Si no hay ninguno, el suplente que la rompió. */
export function avisoDia(c: Career): { label: string; sub: string; soft: boolean } | null {
    if (c.closed) return null;
    const l = (c.inf?.dia ?? []).filter(rompio).flatMap((q) => { const p = figura(c, q); return p ? [{ q, p, sube: !q.fig!.sup && !riseBlock(c, c.inf!.kids.find((z) => z.id === p.id)!) }] : []; }), a = l.find((z) => z.sube) ?? l.find((z) => z.q.fig!.sup); if (!a) return null;
    return { label: `${nameOf(a.p)} la rompió en la ${division(c, a.q)}`, sub: a.sube ? (c.gender === 'f' ? 'Podés subirla a Primera' : 'Podés subirlo a Primera') : 'Es suplente en Primera', soft: !a.sube };
}
/** Cómo salió la Intermedia, en un renglón corto, para cuando termina el partido de la Primera. */
export const renglonDia = (c: Career): string | undefined => { const q = c.inf?.dia?.[0]; return q && `${division(c, q)}: ${q.r[0]}-${q.r[1]}`; };

export default function Jornada({ c, onChange, onTeam }: { c: Career; onChange: (c: Career, dicho: string) => void; /** Al plantel, para ponerlo de titular. */ onTeam: () => void }) {
    return <ul className={j.dia}>{(c.inf?.dia ?? []).map((q) => {
        const p = figura(c, q), kid = q.fig && !q.fig.sup ? c.inf!.kids.find((z) => z.id === q.fig!.id) : undefined, block = kid && riseBlock(c, kid), alto = rompio(q), como = q.r[0] > q.r[1] ? 'G' : q.r[0] < q.r[1] ? 'P' : 'E';
        return <li key={q.d}>
            <h3>{division(c, q)}<small>{clubOf(c, q.rival).name}</small></h3><b data-como={como}>{q.r[0]}-{q.r[1]}</b>
            {p && q.fig && <div data-alto={alto || undefined}><u aria-label={`Puntaje ${nota(q.fig.n)}`}>{nota(q.fig.n)}</u><p><strong>{nameOf(p)}</strong><small>{[POS_LABEL[p.pos], `${p.age} años`, ...(q.fig.g ? [hizo(c, q.fig.g)] : [])].join(' · ')}</small></p>
                {alto && kid && (block ? <em>{block}</em> : <button type="button" className={s.go} onClick={() => onChange(raise(c, kid.id), `${nameOf(kid)} ya está en el plantel de Primera.`)}>Subir a Primera</button>)}
                {alto && q.fig.sup && <button type="button" className={s.alt} onClick={onTeam}>Ver el plantel</button>}</div>}
        </li>; })}</ul>;
}
