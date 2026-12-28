/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo } from 'react';
import { nameOf, ovr, POS_LABEL, type MatchTeam } from '@/features/primera/data/model';
import { cuenta, divisionName, estudio, levelOf, ME, type Career } from '@/features/primera/season/club';
import { cuentaTexto, ESTUDIO } from '@/features/primera/season/pica';
import { palmaresDe } from '@/features/primera/season/palmares';
import { saltos, titulosDe, vidaDe } from '@/features/primera/season/vida';
import { useEscala } from './escala';
import h from './historia.module.css';

/* La historia de un club desde que empezó la carrera: cómo cambió su nivel, qué ganó, cuándo subió o bajó y quiénes son sus figuras. */

const W = 320, H = 104, PAD = 22;
const enAnios = (l: number[]) => (l.length === 1 ? `Temporada ${l[0]}` : `Temporadas ${l.slice(-4).join(', ')}`);

export default function HistoriaClub({ c, id, team }: { c: Career; id: string; team: MatchTeam }) {
    const see = useEscala(), div = c.divs.findIndex((d) => d.includes(id));
    const { l, won, moves } = useMemo(() => { const l = vidaDe(c.vidas, id); return { l, won: titulosDe(palmaresDe(c), id), moves: saltos(l, div) }; }, [c, id, div]);
    const pts = [...l.filter((q) => q.n !== c.season).map((q) => ({ n: q.n, v: see(q.level) })), { n: c.season, v: see(Math.round(levelOf(c, id))) }], lo = Math.min(...pts.map((q) => q.v)) - 2, hi = Math.max(...pts.map((q) => q.v)) + 2;
    const x = (i: number) => PAD + (i * (W - PAD * 2)) / Math.max(1, pts.length - 1), y = (v: number) => H - 20 - ((v - lo) * (H - 42)) / Math.max(1, hi - lo);
    const figuras = team.players.slice().sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id)).slice(0, 3), dif = pts.at(-1)!.v - pts[0].v, last = l.at(-1);
    const pica = id === ME ? null : cuenta(c, id), sabe = id === ME ? null : estudio(c, id);
    return <div className={h.box}>
        <section><h3>Su nivel</h3>
            {pts.length > 1 ? <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={pts.map((q) => `Temporada ${q.n}: ${q.v}`).join(', ')}>
                <polyline points={pts.map((q, i) => `${x(i)},${y(q.v)}`).join(' ')} />
                {pts.map((q, i) => <g key={q.n}><circle cx={x(i)} cy={y(q.v)} r="4" />{(pts.length < 8 || i % 2 === (pts.length - 1) % 2) && <><text x={x(i)} y={y(q.v) - 9}>{q.v}</text><text x={x(i)} y={H - 3} data-n="">{q.n}</text></>}</g>)}
            </svg> : <p>Se empieza a escribir con esta temporada.</p>}
            {pts.length > 1 && <p>{dif > 0 ? `Creció ${dif} desde la temporada ${pts[0].n}.` : dif < 0 ? `Bajó ${-dif} desde la temporada ${pts[0].n}.` : `Vale lo mismo que en la temporada ${pts[0].n}.`}{!!last?.pos && last.n === c.season - 1 && ` El año pasado terminó ${last.pos}.º en ${divisionName(last.div, c)}.`}</p>}
        </section>
        <section><h3>Títulos</h3>{won.length ? <ul>{won.slice(0, 4).map((q) => <li key={q.t}><b>{q.years.length}</b><span>{q.t}<small>{enAnios(q.years)}</small></span></li>)}</ul> : <p>Todavía no ganó nada desde que empezaste.</p>}
            {moves.length > 0 && <p>{moves.slice(-3).map((q, i) => <span key={q.n}>{i > 0 && ' '}{q.sube ? `Ascendió en la temporada ${q.n}.` : `Descendió en la temporada ${q.n}.`}</span>)}</p>}
        </section>
        <section><h3>Sus figuras</h3><ul>{figuras.map((p) => <li key={p.id}><b>{see(ovr(p))}</b><span>{nameOf(p)}<small>{POS_LABEL[p.pos]} · {p.age} años</small></span></li>)}</ul></section>
        {(pica || sabe) && <p className={h.pica}>{pica && <span>{cuentaTexto(pica, team.name)}</span>}{pica && sabe && ' '}{sabe && <span>{ESTUDIO[sabe]}</span>}</p>}
    </div>;
}
