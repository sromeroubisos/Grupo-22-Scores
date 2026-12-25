/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { findClub, nameOf, ovr, POS_LABEL, POSITIONS, type Player } from '@/features/primera/data/model';
import { BASE_YEAR, clubOfKnown } from '@/features/primera/data/squads';
import { bestCall, callBlock, callSize, lineUp, MATCH_DAY } from '@/features/primera/season/callup';
import { callClosed, callPool, callSquad, cupClub, replaceCall, setCall, type Cup } from '@/features/primera/season/cups';
import { Sheet } from './menu';
import { Energy, TeamBoard } from './squad';
import { useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** En qué club juega hoy. De los años que vienen no se sabe. */
const clubName = (c: Cup, p: Player) => { const id = c.year === BASE_YEAR ? clubOfKnown(p.first, p.last) : undefined; return id ? findClub('rugby', id)?.name : undefined; };

/** El equipo de la selección: los 23 del partido y, desde acá, la convocatoria. */
export function NationalTeam({ c, onChange, onCall }: { c: Cup; onChange: (c: Cup) => void; onCall: () => void }) {
    const [sel, setSel] = useState<string | null>(null), l = useMemo(() => callSquad(c), [c]), i = l.findIndex((p) => p.id === sel), p = l[i];
    useBack(p ? () => setSel(null) : null);
    const blocked = (j: number) => i >= 0 && j !== i && ((i < MATCH_DAY && !!l[j].inj) || (j < MATCH_DAY && !!p?.inj));
    const tap = (j: number) => {
        if (i < 0) { setSel(l[j].id); return; }
        if (j !== i) { const n = l.slice(); [n[i], n[j]] = [n[j], n[i]]; onChange({ ...setCall(c, n.map((q) => q.id)) }); }
        setSel(null);
    };
    return <TeamBoard live sport="rugby" formation="xv" squad={l} kit={cupClub(c, c.me).kit} sel={i} onTap={tap} onClear={() => setSel(null)} blocked={blocked} day={MATCH_DAY}>
        {p ? <p role="status">{nameOf(p)}. Tocá a otro para cambiarlos.</p> : <><button type="button" className={s.alt} onClick={onCall}>Convocatoria</button><button type="button" className={s.alt} onClick={() => onChange(setCall(c, lineUp(l).map((q) => q.id)))}>Armar el mejor</button></>}
    </TeamBoard>;
}

/** La lista del torneo. Abierta, se elige entera; cerrada, solo se reemplaza a un lesionado. */
export function CallSheet({ c, onChange, onClose }: { c: Cup; onChange: (c: Cup) => void; onClose: () => void }) {
    const size = callSize(c.comp), closed = callClosed(c), pool = useMemo(() => callPool(c), [c]), now = useMemo(() => callSquad(c), [c]);
    const [ids, setIds] = useState<string[]>(() => now.map((p) => p.id)), [out, setOut] = useState<Player | null>(null);
    const gone = c.call?.gone ?? [], picked = pool.filter((p) => ids.includes(p.id)), why = callBlock(picked, size);
    const toggle = (id: string) => setIds(ids.includes(id) ? ids.filter((q) => q !== id) : [...ids, id]);
    const card = (p: Player, on: boolean, act: () => void, off = false) => <li key={p.id}><button type="button" aria-pressed={on} disabled={off} onClick={act}><b>{ovr(p)}</b><span>{nameOf(p)}<small>{[`${p.age} años`, clubName(c, p)].filter(Boolean).join(' · ')}</small></span>{p.inj ? <Energy p={p} /> : null}</button></li>;
    const groups = (l: Player[], draw: (p: Player) => ReturnType<typeof card>) => POSITIONS.rugby.map((pos) => { const q = l.filter((p) => p.pos === pos); return q.length ? <div key={pos}><h3>{POS_LABEL[pos]}{!closed && <em>{q.filter((p) => ids.includes(p.id)).length}</em>}</h3><ul>{q.map(draw)}</ul></div> : null; });
    if (closed) return <Sheet wide title={out ? `Quién entra por ${nameOf(out)}` : `Convocados: ${now.length}`} onClose={out ? () => setOut(null) : onClose}>
        <p className={s.note}>{out ? 'El que se va no vuelve en este torneo.' : now.some((p) => p.inj && !p.ban) ? 'El torneo ya empezó. Tocá a un lesionado para reemplazarlo.' : 'El torneo ya empezó: la lista se abre solo si alguien se lesiona.'}</p>
        <div className={m.call}>{out
            ? groups(pool.filter((p) => !now.some((q) => q.id === p.id) && !gone.includes(p.id)), (p) => card(p, false, () => { onChange(replaceCall(c, out.id, p.id)); setOut(null); }))
            : groups(now, (p) => card(p, false, () => setOut(p), !p.inj || !!p.ban))}</div>
    </Sheet>;
    return <Sheet wide title={`Convocatoria: ${c.title} ${c.year}`} onClose={onClose}>
        <p className={s.note}>Elegí {size}. Los clubes están obligados a cederlos. Cuando empieza el torneo, la lista se cierra.</p>
        <div className={m.call}>{groups(pool, (p) => card(p, ids.includes(p.id), () => toggle(p.id)))}</div>
        <div className={m.callEnd}><button type="button" className={s.alt} onClick={() => setIds(bestCall(pool, size))}>Los mejores</button>
            <button type="button" className={s.go} disabled={!!why} onClick={() => { const same = now.filter((p) => ids.includes(p.id)).map((p) => p.id), fresh = ids.filter((id) => !same.includes(id)); onChange(setCall(c, fresh.length ? lineUp(picked).map((p) => p.id) : same)); onClose(); }}>{why ?? `Presentar los ${size}`}</button></div>
    </Sheet>;
}
