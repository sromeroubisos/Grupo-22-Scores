/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { rearrange, FORMATIONS, leido, ovr, POS_LABEL, STARTERS, type Kit, type Player, type Sport } from '@/features/primera/data/model';
import { useEscala } from './escala';
import { Carta } from './PackOpening';
import q from './quince.module.css';

export interface Titular { /** El número de camiseta. */ n: number; name: string; sub: string; /** La valoración, como se muestra. */ v?: number; mio?: boolean; p?: Player; kit: Kit }
/** Un equipo entero: la lista del 1 al 15 y tres en grande. Se toca a uno y pasa al medio. */
export default function Quince({ sport, female, l, banco = [] }: { sport: Sport; female: boolean; l: Titular[]; /** Los suplentes, con su número. */ banco?: string[] }) {
    const orden = l.filter((x) => x.p).sort((a, b) => (b.v ?? 0) - (a.v ?? 0) || a.n - b.n), [elegido, setElegido] = useState<string>(), uno = orden.find((x) => x.p!.id === elegido) ?? orden[0], otros = orden.filter((x) => x !== uno).slice(0, 2), tres = uno ? [otros[0], uno, otros[1]].filter(Boolean) : [];
    return <div className={q.marco}><div className={q.quince}>
        <ol className={q.lista}>{l.map((x) => <li key={x.n}><button type="button" disabled={!x.p} aria-pressed={!!x.p && x === uno} data-mio={x.mio || undefined} onClick={() => setElegido(x.p!.id)}><i>{x.n}</i><span><b translate="no">{x.name}</b><small>{x.sub}</small></span>{x.v !== undefined && <u>{x.v}</u>}</button></li>)}</ol>
        <div className={q.tres} aria-hidden="true">{tres.map((x) => <span key={x.p!.id} data-uno={x === uno || undefined}><Carta p={x.p!} c={{ sport, gender: female ? 'f' : 'm', you: { kit: x.kit } }} w="var(--c)" /></span>)}</div>
        {banco.length > 0 && <p className={q.banco}><b>Suplentes</b><span translate="no">{banco.join(' · ')}</span></p>}
    </div></div>;
}
/** El equipo que se armaría hoy con un plantel: los mejores en su puesto y el banco. */
export function Formacion({ sport, female, plantel, kit }: { sport: Sport; female: boolean; plantel: Player[]; kit: Kit }) {
    const see = useEscala(), S = STARTERS[sport], l = rearrange(sport, plantel, FORMATIONS[sport][0].id);
    return <Quince sport={sport} female={female} l={l.slice(0, S).map((p, i) => ({ n: i + 1, name: leido(p)[1], sub: POS_LABEL[p.pos], v: see(ovr(p)), p, kit }))} banco={l.slice(S, S + 8).map((p, i) => `${S + 1 + i} ${leido(p)[1]}`)} />;
}
