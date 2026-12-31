/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { findClub, nameOf, ovr, POS_LABEL, type Kit, type Player, type Pos } from '@/features/primera/data/model';
import { complete, countIn, fullName, lacking, LEAST, lineUp, NEED, pickBlock, poolOf, SIZE, wildcards, wildUsed, zoneById, ZONES, zonasDe, type Cand } from '@/features/primera/season/plantel';
import { TOURS } from './franquicias';
import LugarSheet, { LugarBtn } from './Lugar';
import { Stepper } from './menu';
import { at } from './StartPlan';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import n from './start.module.css';

/** El plantel de una franquicia: se elige gente de los clubes de tu región, más algunos comodines, o se arma solo. */
export default function PickSquad({ name, kit, zone: donde, cambia, rivals, go, onDone, onBack }: { name: string; kit: Kit; /** Tu región. */ zone: string; /** Se puede elegir otra acá mismo. */ cambia?: boolean; /** Los otros equipos del torneo: a los suyos no los presta nadie. */ rivals: string[]; go: string; onDone: (squad: Player[]) => void; onBack: () => void }) {
    const [zone, setZone] = useState(donde), [lugar, setLugar] = useState(false), [from, setFrom] = useState(zone), [pos, setPos] = useState<Pos | 'todos'>('todos'), [list, setList] = useState<Cand[]>([]), [mine, setMine] = useState(false), [said, setSaid] = useState('');
    const pool = useMemo(() => poolOf(from, rivals), [from, rivals]), has = new Set(list.map((q) => fullName(q.p))), wild = wildcards(zone), used = wildUsed(list, zone), left = SIZE - list.length, short = lacking(list), tuya = zoneById(zone)!, others = [...(tuya.land === 'ARG' ? [] : zonasDe(tuya.land)), ...ZONES].filter((z) => z.id !== zone);
    const home = (id: string) => { setZone(id); setFrom(id); setList(list.reduce<Cand[]>((l, q) => (pickBlock(l, q, id) ? l : [...l, q]), [])); setSaid(''); setLugar(false); };
    const tap = (q: Cand) => { if (has.has(fullName(q.p))) { setList(list.filter((x) => fullName(x.p) !== fullName(q.p))); setSaid(''); return; } const why = pickBlock(list, q, zone); if (why) { setSaid(why); return; } setList([...list, q]); setSaid(''); };
    const fill = () => { const was = list.length; setList(complete(Math.floor(Math.random() * 2 ** 31), zone, list, rivals)); setMine(true); setPos('todos'); setSaid(was ? 'Completamos el plantel.' : 'Plantel armado. Tocá a uno para cambiarlo.'); };
    const shown = (mine ? list.slice().sort((a, b) => NEED.findIndex(([p]) => p === a.p.pos) - NEED.findIndex(([p]) => p === b.p.pos) || ovr(b.p) - ovr(a.p)) : pool).filter((q) => pos === 'todos' || q.p.pos === pos).slice(0, 120);
    useBack(lugar ? null : onBack);
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Elegí tu plantel</h2></header>
        <div className={s.setup}>
            <div className={n.who}><Crest id="yo" name={name} kit={kit} size={46} /><span><strong>{name}</strong><small>{zoneById(zone)?.label}</small></span></div>
            {cambia && <LugarBtn land={tuya.land} zona={zone} lands={TOURS[0].lands} onOpen={() => setLugar(true)} />}
            <Stepper label="Buscar en" value={from} onChange={(v) => { setFrom(v); setMine(false); }} options={[{ id: zone, label: `${zoneById(zone)?.label}, tu región` }, ...others.map((z) => ({ id: z.id, label: `${z.label}, comodines` }))]} />
            <p className={n.count}><span><b>{list.length}</b> de {SIZE} elegidos</span><span><b>{used}</b> de {wild} comodines</span></p>
            {list.length > 0 && <div className={s.actions}><button type="button" className={s.alt} onClick={() => setMine(!mine)}>{mine ? 'Seguir buscando' : 'Ver los elegidos'}</button>{!short && left > 0 && <button type="button" className={s.alt} onClick={fill}>Completar el plantel</button>}</div>}
            <p className={s.note} role="status">{said || `Tocá a los que querés, o que lo arme el juego. Hacen falta ${LEAST} como mínimo y entran hasta ${SIZE}. Casi todos tienen que ser de tu región y los comodines pueden venir de cualquier lado. No están los que ya juegan en otra franquicia.`}</p>
        </div>
        <div className={s.picker} data-tall>
            <div className={n.pos} role="group" aria-label="Puestos"><button type="button" aria-pressed={pos === 'todos'} onClick={() => setPos('todos')}>Todos<small>{list.length}/{SIZE}</small></button>{NEED.map(([p, k]) => { const c = countIn(list, p); return <button key={p} type="button" aria-pressed={pos === p} data-ok={c >= k || undefined} aria-label={`${POS_LABEL[p]}: ${c}, mínimo ${k}`} onClick={() => setPos(p)}>{p}<small>{c < k ? `${c}/${k}` : c}</small></button>; })}</div>
            <ul key={`${from}-${pos}-${mine}`} className={n.people} aria-label={mine ? 'Elegidos' : 'Jugadores disponibles'}>{shown.map((q, i) => { const on = has.has(fullName(q.p)); return <li key={fullName(q.p)} style={at(i)}><button type="button" aria-pressed={on} onClick={() => tap(q)}><b>{ovr(q.p)}</b><span>{nameOf(q.p)}<small>{POS_LABEL[q.p.pos]} · {q.club ? findClub('rugby', q.club)?.name : 'Universidad'}</small></span><em>{q.p.age} años<small>{mine && q.zone !== zone ? 'Comodín' : `puede llegar a ${q.p.pot}`}</small></em></button></li>; })}</ul>
            {!shown.length && <p className={s.empty}>{mine ? 'Todavía no elegiste a nadie en ese puesto.' : 'No hay nadie en ese puesto.'}</p>}
        </div>
        <div className={s.dock}><button type="button" className={s.go} onClick={short ? fill : () => onDone(lineUp(list))}>{!short ? go : list.length ? 'Completar el plantel' : 'Que lo arme el juego'}</button></div>
        {lugar && <LugarSheet lands={TOURS[0].lands} casa={TOURS[0].casa} onPick={(_, z) => home(z)} onClose={() => setLugar(false)} />}
    </section>;
}
