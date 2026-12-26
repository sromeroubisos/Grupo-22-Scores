/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, ovr, POS_LABEL, type Player } from '@/features/primera/data/model';
import { clubOf, shownIn, type Career } from '@/features/primera/season/club';
import { ASK_DAYS, canAsk, eyeBlock, eyeId, EYES, eyesOf, fichar, follow, openMail, regatear, signBlock, tantear, unfollow } from '@/features/primera/season/ojeo';
import { Confirm } from './menu';
import { Crest } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

const wait = (n: number) => (n === 1 ? 'Contestan en la próxima fecha' : `Contestan en ${n} fechas`);
/** En la ficha de un jugador de otro club: seguirlo y preguntar cuánto piden. */
export function OjeoCard({ c, club, p, onChange }: { c: Career; club: string; p: Player; onChange: (c: Career) => void }) {
    const id = eyeId(club, p), q = c.eyes?.find((x) => x.id === id), why = q ? null : eyeBlock(c, club), after = q ? c : follow(c, club, p);
    return <div className={m.ojeo}>
        <button type="button" className={s.alt} disabled={!!why} onClick={() => onChange(q ? unfollow(c, id) : after)}>{why ?? (q ? 'Dejar de ojear' : 'Ojear')}</button>
        {!why && <button type="button" className={s.go} disabled={!canAsk(c, q ?? { id, club, f: p.first, l: p.last })} onClick={() => onChange(tantear(after, id))}>{c.closed ? 'Terminó la temporada' : q?.w ? wait(q.w) : q?.no ? 'No se puede este año' : q?.ask ? `Piden ${q.ask}` : 'Preguntar el precio'}</button>}
    </div>;
}
/** Los cinco que se siguen y lo que contestó cada club. */
export default function Ojeados({ c, onChange, onTeam }: { c: Career; onChange: (c: Career) => void; onTeam: (id: string, pid?: string) => void }) {
    const l = eyesOf(c), see = shownIn(c), [on, setOn] = useState<string | null>(null), [said, setSaid] = useState(''), x = l.find((q) => q.q.id === on);
    const text = ({ q }: (typeof l)[number]) => (q.w ? wait(q.w) : q.ask ? `Piden ${q.ask} créditos. Vale ${q.till === 1 ? 'una fecha más' : `${q.till ?? ASK_DAYS} fechas`}` : q.no ?? 'Lo estás siguiendo');
    return <>
        <p className={k.top} role="status">{said || (l.length ? `Seguís a ${l.length} de ${EYES}.` : `Podés seguir hasta ${EYES} jugadores a la vez.`)}</p>
        {!l.length && <p className={s.empty}>Tocá a un jugador de cualquier club, desde una tabla o desde Otros torneos, y poné Ojear.</p>}
        <ul className={m.deals}>{l.map((q) => { const { p } = q, id = q.q.id, club = clubOf(c, q.q.club); return <li key={id} data-hot={q.q.mail || undefined}><b>{see(ovr(p))}</b>
            <span><button type="button" className={m.link} onClick={() => onTeam(q.q.club, p.id)}>{nameOf(p)}</button><small><Crest id={club.id} name={club.name} kit={club.kit} size={18} /> {club.name} · {POS_LABEL[p.pos]} · {p.age} años</small><small>{q.q.mail && <b>Mail nuevo. </b>}{text(q)}</small></span>
            <div className={m.trato}>{q.q.ask && !q.q.w ? <button type="button" className={s.go} onClick={() => { setSaid(''); setOn(id); onChange(openMail(c, id)); }}>Ver la oferta</button> : <button type="button" className={s.alt} disabled={!canAsk(c, q.q)} onClick={() => onChange(tantear(c, id))}>{c.closed ? 'Terminó la temporada' : q.q.w ? 'Esperando' : q.q.no ? 'No se puede' : 'Preguntar el precio'}</button>}<button type="button" className={s.alt} aria-label={`Dejar de ojear a ${nameOf(p)}`} onClick={() => onChange(unfollow(c, id))}>Dejar</button></div></li>; })}</ul>
        {x?.q.ask && (() => { const why = signBlock(c, x.q), name = nameOf(x.p); return <Confirm title={name} text={<>{`${clubOf(c, x.q.club).name} pide ${x.q.ask} créditos.`} {`Tenés ${c.credits} créditos.`} {x.q.cut ? 'Ya regateaste: es el último precio.' : 'Podés ofrecer menos una sola vez, pero pueden cortar la charla.'}</>} yes={why ?? `Fichar por ${x.q.ask}`} off={!!why} no={x.q.cut ? 'Ahora no' : 'Ofrecer un 15 % menos'} onNo={() => { if (!x.q.cut) { onChange(regatear(c, x.q.id)); setSaid('Mandaste la oferta. Contestan en la próxima fecha.'); } setOn(null); }} onClose={() => setOn(null)} onYes={() => { onChange(fichar(c, x.q.id)); setOn(null); setSaid(`${name} firmó con tu club. Está en la reserva.`); }} />; })()}
    </>;
}
