/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { clubOf, shownIn, type Career } from '@/features/primera/season/club';
import { eyeBlock, eyeId, follow, tantear } from '@/features/primera/season/ojeo';
import { recomendados, type Recomendado } from '@/features/primera/season/ranking';
import { conocido, valeDe } from '@/features/primera/season/velo';
import { Crest } from './ui';
import { pasesBlock, pasesTexto } from '@/features/primera/season/ventanas';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

/** A quién conviene ir a buscar hoy, según el ranking de jugadores y lo que le falta al plantel. El que tiene club se negocia con su club; el libre firma directo. */
export default function Recomendados({ c, onChange, onTeam, onLibre, onOjeados }: { c: Career; onChange: (c: Career) => void; onTeam: (id: string, pid?: string) => void; /** Abre la mesa con un agente libre. */ onLibre: (id: string) => void; onOjeados: () => void }) {
    const [dicho, setDicho] = useState(''), l = recomendados(c), see = shownIn(c);
    const negociar = (q: Recomendado & { club: string }) => { onChange(tantear(follow(c, q.club, q.p), eyeId(q.club, q.p))); setDicho(`Le escribiste a ${clubOf(c, q.club).name} por ${nameOf(q.p)}. La respuesta llega a Ojeados.`); };
    return <>
        <p className={k.top} role="status">{c.closed ? 'Terminó la temporada.' : dicho || (pasesBlock(c) && <>{pasesTexto(c)} {'Podés ir preguntando precios.'}</>) || `Tenés ${c.credits} créditos. A los que tienen club, hay que negociarlos con su club.`}</p>
        {!!c.eyes?.length && <button type="button" className={s.alt} style={{ marginBottom: 10 }} onClick={onOjeados}>Ver los que estás negociando</button>}
        {!l.length && !c.closed && <p className={s.empty}>Hoy no hay nadie que mejore tu plantel.</p>}
        <ul className={m.deals} data-rango="">{l.map((q) => { const id = q.club, club = id ? clubOf(c, id) : null, why = id ? eyeBlock(c, id) : null; return <li key={`${id ?? 'libre'}-${q.p.id}`}><b>{id ? valeDe(c, id, q.p, see) : see(ovr(q.p))}</b>
            <span>{id ? <button type="button" className={m.link} onClick={() => onTeam(id, q.p.id)}>{nameOf(q.p)}</button> : <span translate="no">{nameOf(q.p)}</span>}
                <small>{club ? <><Crest id={club.id} name={club.name} kit={club.kit} size={18} /> {club.name}</> : 'Agente libre'} · {POS_LABEL[q.p.pos]} · {q.p.age} años</small>
                <small>{id && !conocido(c, id, q.p) ? (q.joven ? 'Dicen que tiene mucho futuro.' : 'Podría servirle a tu plantel.') : q.mejora >= 1 ? `Mejora ${q.mejora} a tu titular.` : q.joven ? `Puede llegar a ${see(q.p.pot)}.` : 'Mejora tu banco.'} {q.alcanza ? `Cerca de ${q.cuesta} créditos.` : `Cerca de ${q.cuesta} créditos: hoy no te alcanza.`}</small></span>
            <div className={m.trato}>{id ? <button type="button" className={s.alt} disabled={!!why} onClick={() => negociar({ ...q, club: id })}>{why ?? 'Negociar con el club'}</button> : <button type="button" className={s.go} onClick={() => onLibre(q.p.id)}>Ofrecerle contrato</button>}</div></li>; })}</ul>
    </>;
}
