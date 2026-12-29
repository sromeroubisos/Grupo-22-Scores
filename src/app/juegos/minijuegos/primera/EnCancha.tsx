/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, type Kit, type Sport } from '@/features/primera/data/model';
import type { Match, Side } from '@/features/primera/match/core';
import { fondo } from './fondo';
import { TeamBoard } from './squad';
import s from './game.module.css';
import k from './menu.module.css';
import e from './encancha.module.css';

/** Los cambios con el partido parado: el equipo sobre la cancha, cada uno con su carta. Dos de adentro se cambian el puesto; uno de adentro y otro del banco es un cambio. */
export default function EnCancha({ m, side, sport, female, kit, onDone, onChange }: { m: Match; side: Side; sport: Sport; female: boolean; kit: Kit; onDone: () => void; onChange: () => void }) {
    const S = m.slots(side).length, team = m.teams[side], pl = team.players, l = pl.slice(0, S + (sport === 'rugby' && S > 7 ? 8 : 5)), [sel, setSel] = useState(-1), [dice, setDice] = useState('');
    const left = sport === 'rugby' ? (S > 7 ? 8 : 5) - m.subs[side] : null, p = l[sel], fuera = (i: number) => (i < S ? m.serving(side, i) : !m.canEnter(l[i]) || left === 0), arco = (i: number) => i < S && m.slots(side)[i].pos === 'AR';
    // Dos suplentes no se cambian entre sí, y al arco no va uno de la cancha.
    const blocked = (i: number) => i !== sel && (fuera(i) || (sel >= S && i >= S) || (sel >= 0 && sel < S && i < S && (arco(sel) || arco(i))));
    const tap = (i: number) => {
        if (sel < 0) { setSel(i); setDice(''); return; } if (i === sel) { setSel(-1); return; }
        const [a, b] = sel < i ? [sel, i] : [i, sel], x = nameOf(l[a]), y = nameOf(l[b]), ok = b < S ? m.swap(side, a, b) : m.substitute(side, a, b);
        if (ok) { setDice(b < S ? `${x} y ${y} cambiaron de puesto.` : `Entra ${y} por ${x}.`); onChange(); } setSel(-1);
    };
    return <div className={`${e.encima} ${k.foto} ${k.vest}`} style={fondo(sport, m.teams[0].stadium)} data-lista data-panel role="dialog" aria-modal="true" aria-label="Cambios" tabIndex={-1}><section className={k.match}>
        <header><h2>Cambios</h2>{left !== null && <p className={e.quedan}>Te quedan {left}</p>}<div className={k.end}><button type="button" className={s.go} data-first onClick={onDone}>Listo</button></div></header>
        <div className={k.titulares}><TeamBoard live cartas={{ sport, gender: female ? 'f' : 'm', you: { kit } }} sport={sport} formation={team.tactics.formation} squad={l.map((q) => ({ ...q, energy: Math.round(m.fuelOf(q) * 100), inj: q.inj || (m.injured.has(q.id) ? 1 : 0) }))} kit={kit} female={female} sel={sel} onTap={tap} onClear={() => setSel(-1)} blocked={blocked}>
            <p role="status">{p ? (sel < S ? `${nameOf(p)}. Tocá a otro de la cancha o a un suplente.` : `${nameOf(p)}. Tocá por quién entra.`) : dice || 'Tocá a dos: en la cancha cambian de puesto, con un suplente es un cambio.'}</p>
        </TeamBoard></div>
    </section></div>;
}
