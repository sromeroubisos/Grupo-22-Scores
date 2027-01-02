/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, POS_LABEL, type Player } from '@/features/primera/data/model';
import { clubOf, maxYears, shownIn, type Career } from '@/features/primera/season/club';
import { ASK_DAYS, canAsk, eyeBlock, eyeId, EYES, eyesOf, fichar, follow, openMail, regatear, signBlock, tantear, tratoOjo, unfollow } from '@/features/primera/season/ojeo';
import { valeDe } from '@/features/primera/season/velo';
import { hayFirma, type Terminos } from '@/features/primera/season/firma';
import { conAnios } from '@/features/primera/season/trato';
import Firma from './Firma';
import Negociar from './Negociar';
import { Crest } from './ui';
import { pasesBlock, pasesTexto } from '@/features/primera/season/ventanas';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

const wait = (n: number) => (n === 1 ? 'Contestan en la próxima fecha' : `Contestan en ${n} fechas`);
const informe = (n: number) => (n === 1 ? 'El informe llega en la próxima fecha' : `El informe llega en ${n} fechas`);
/** En la ficha de un jugador de otro club: seguirlo y preguntar cuánto piden. */
export function OjeoCard({ c, club, p, onChange }: { c: Career; club: string; p: Player; onChange: (c: Career) => void }) {
    const id = eyeId(club, p), q = c.eyes?.find((x) => x.id === id), why = q ? null : eyeBlock(c, club), after = q ? c : follow(c, club, p);
    return <div className={m.ojeo}>{!!q?.d && <small>{informe(q.d)}</small>}
        <button type="button" className={s.alt} disabled={!!why} onClick={() => onChange(q ? unfollow(c, id) : after)}>{why ?? (q ? 'Dejar de ojear' : 'Ojear')}</button>
        {!why && <button type="button" className={s.go} disabled={!canAsk(c, q ?? { id, club, f: p.first, l: p.last })} onClick={() => onChange(tantear(after, id))}>{c.closed ? 'Terminó la temporada' : q?.w ? wait(q.w) : q?.no ? 'No se puede este año' : q?.ask ? `Piden ${q.ask} créditos` : 'Preguntar el precio'}</button>}
    </div>;
}
/** Los cinco que se siguen y lo que contestó cada club. */
export default function Ojeados({ c, onChange, onTeam }: { c: Career; onChange: (c: Career) => void; onTeam: (id: string, pid?: string) => void }) {
    const l = eyesOf(c), see = shownIn(c), [on, setOn] = useState<string | null>(null), [said, setSaid] = useState(''), [firma, setFirma] = useState(0), x = l.find((q) => q.q.id === on);
    const ficha = (y: number, t?: Terminos) => { const n = x ? fichar(c, x.q.id, y, t) : c; if (!x || n === c) return; onChange(n); setFirma(0); setOn(null); setSaid(`${nameOf(x.p)} firmó con tu club. Está en la reserva.`); };
    const text = ({ q }: (typeof l)[number]) => (q.w ? wait(q.w) : q.ask ? `Piden ${q.ask} créditos. Vale ${q.till === 1 ? 'una fecha más' : `${q.till ?? ASK_DAYS} fechas`}` : q.no ?? 'Lo estás siguiendo');
    return <>
        <p className={k.top} role="status">{said || (pasesBlock(c) && l.length ? <>{pasesTexto(c)} {'Los precios te esperan hasta que abra.'}</> : l.length ? `Seguís a ${l.length} de ${EYES}.` : `Podés seguir hasta ${EYES} jugadores a la vez.`)}</p>
        {!l.length && <p className={s.empty}>Tocá a un jugador de cualquier club, desde una tabla o desde Otros torneos, y poné Ojear.</p>}
        <ul className={m.deals} data-rango="">{l.map((q) => { const { p } = q, id = q.q.id, club = clubOf(c, q.q.club); return <li key={id} data-hot={q.q.mail || undefined}><b>{valeDe(c, q.q.club, p, see)}</b>
            <span><button type="button" className={m.link} onClick={() => onTeam(q.q.club, p.id)}>{nameOf(p)}</button><small><Crest id={club.id} name={club.name} kit={club.kit} size={18} /> {club.name} · {POS_LABEL[p.pos]} · {p.age} años</small><small>{q.q.mail && <b>Mail nuevo. </b>}{text(q)}</small>{!!q.q.d && <small>{informe(q.q.d)}</small>}</span>
            <div className={m.trato}>{q.q.ask && !q.q.w ? <button type="button" className={s.go} onClick={() => { setSaid(''); setOn(id); onChange(openMail(c, id)); }}>Ver la oferta</button> : <button type="button" className={s.alt} disabled={!canAsk(c, q.q)} onClick={() => onChange(tantear(c, id))}>{c.closed ? 'Terminó la temporada' : q.q.w ? 'Esperando' : q.q.no ? 'No se puede' : 'Preguntar el precio'}</button>}<button type="button" className={s.alt} aria-label={`Dejar de ojear a ${nameOf(p)}`} onClick={() => onChange(unfollow(c, id))}>Dejar</button></div></li>; })}</ul>
        {x?.q.ask && !x.q.w && <Negociar title={nameOf(x.p)} lado="compra" t={tratoOjo(x.q)} anios={maxYears(x.p)} creditos={c.credits} traba={signBlock({ ...c, credits: Infinity }, x.q)} info={<>{clubOf(c, x.q.club).name}. {`Tenés ${c.credits} créditos.`}</>}
            onProponer={(v) => { const n = regatear(c, x.q.id, v); onChange(n); if (!n.eyes?.find((q) => q.id === x.q.id)?.ask) { setOn(null); setSaid(`Cortaron la charla por ${nameOf(x.p)}.`); } }} onClose={() => setOn(null)}
            onCerrar={(y) => (hayFirma(c) ? setFirma(y) : ficha(y))} />}
        {x?.q.ask && !x.q.w && firma > 0 && <Firma c={c} p={x.p} de={x.q.club} costo={() => conAnios(x.q.ask!, firma)} onClose={() => setFirma(0)} onFirmar={(t) => ficha(firma, t)} />}
    </>;
}
