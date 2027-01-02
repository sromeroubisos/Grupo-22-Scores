/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { nameOf, ovr, POS_LABEL, type Player } from '@/features/primera/data/model';
import { price } from '@/features/primera/season/carta';
import { clubOf, cobra, maxYears, shownIn, type Career } from '@/features/primera/season/club';
import { hayFirma, type Terminos } from '@/features/primera/season/firma';
import { cargo, cargoCon, compra, comprar, cupoBlock, devolver, MAX_PREST, ofrecidos, pedir, prestados, prestBlock, vencen } from '@/features/primera/season/prestamos';
import Comparar from './Comparar';
import Firma from './Firma';
import { Sheet } from './menu';
import { Crest } from './ui';
import { pasesBlock, pasesTexto } from '@/features/primera/season/ventanas';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

type Change = (c: Career) => void;
/** Cuántas temporadas se pide. */
function Pedir({ c, club, p, onChange, onClose }: { c: Career; club: string; p: Player; onChange: Change; onClose: () => void }) {
    const see = shownIn(c), q = clubOf(c, club), no = prestBlock(c, club, p), [firma, setFirma] = useState(0), pide = (y: number, t?: Terminos) => { const n = pedir(c, club, p, y, t); if (n !== c) { onChange(n); onClose(); } };
    if (firma) return <Firma c={c} p={p} de={club} prestamo costo={(t) => cargoCon(p, firma, t)} onClose={() => setFirma(0)} onFirmar={(t) => pide(firma, t)} />;
    return <Sheet title={`Préstamo de ${nameOf(p)}`} onClose={onClose}><div className={s.stack}>
        <p className={s.lead}>{q.name} lo presta porque casi no juega. Vale {see(ovr(p))} y puede llegar a {see(p.pot)}.</p>
        <p className={s.note}>{cobra(c, p)} Al terminar lo devolvés o lo comprás, al precio que tenga ese día. <Comparar c={c} p={p} /></p>
        <div className={k.years}>{[1, 2].map((y) => { const v = cargo(p, y), falta = v - c.credits; return <button key={y} type="button" className={s.go} disabled={!!no || falta > 0} onClick={() => (hayFirma(c) ? setFirma(y) : pide(y))}>{y} {y === 1 ? 'temporada' : 'temporadas'}<small>{falta > 0 ? `Faltan ${falta} créditos` : `${v} créditos`}</small></button>; })}</div>
        {no && <p className={s.note}>{no}</p>}</div></Sheet>;
}
/** En la ficha de un jugador de otro club. */
export function PrestamoBtn({ c, club, p, onChange }: { c: Career; club: string; p: Player; onChange: Change }) {
    const [on, setOn] = useState(false), no = prestBlock(c, club, p);
    return <div className={m.ojeo}><button type="button" className={s.alt} disabled={!!no} onClick={() => setOn(true)}>{no ?? 'Pedirlo a préstamo'}</button>{on && <Pedir c={c} club={club} p={p} onChange={onChange} onClose={() => setOn(false)} />}</div>;
}
/** Los que tienen que volver: se compran o se devuelven. */
export function Vencen({ c, onChange }: { c: Career; onChange: Change }) {
    const see = shownIn(c), l = vencen(c), [on, setOn] = useState<string | null>(null), p = l.find((q) => q.id === on);
    if (!l.length) return null;
    return <><ul className={m.deals}>{l.map((q) => { const f = c.files[q.id].pr!, by = see(ovr(q)) - see(f.de), club = clubOf(c, f.club); return <li key={q.id} data-hot><b>{see(ovr(q))}</b>
        <span>{nameOf(q)}<small><Crest id={club.id} name={club.name} kit={club.kit} size={18} /> {club.name} · {POS_LABEL[q.pos]} · {q.age} años</small><small>{by > 0 ? `Llegó con ${see(f.de)} y sumó ${by}.` : `Llegó con ${see(f.de)}.`} {`Hoy cuesta ${price(q)} créditos.`}</small></span>
        <div className={m.trato}><button type="button" className={s.go} onClick={() => setOn(q.id)}>Comprar</button><button type="button" className={s.alt} onClick={() => onChange(devolver(c, q.id))}>Devolver</button></div></li>; })}</ul>
        {p && <Sheet title={`Comprar a ${nameOf(p)}`} onClose={() => setOn(null)}><div className={k.years}>{[1, 2, 3].filter((y) => y <= maxYears(p)).map((y) => { const v = compra(p, y), falta = v - c.credits; return <button key={y} type="button" className={s.go} disabled={falta > 0} onClick={() => { onChange(comprar(c, p.id, y)); setOn(null); }}>{y} {y === 1 ? 'temporada' : 'temporadas'}<small>{falta > 0 ? `Faltan ${falta} créditos` : `${v} créditos`}</small></button>; })}</div></Sheet>}</>;
}
/** Los que están a préstamo y los que otros clubes ofrecen. */
export default function Prestamos({ c, onChange }: { c: Career; onChange: Change }) {
    const see = shownIn(c), mios = prestados(c), fin = vencen(c), no = cupoBlock(c), l = useMemo(() => ofrecidos(c), [c]), [on, setOn] = useState<string | null>(null), x = l.find((q) => q.p.id === on);
    return <>
        <p className={k.top} role="status">{(!c.closed && pasesBlock(c) ? pasesTexto(c) : no) ?? `Tenés ${mios.length} de ${MAX_PREST} a préstamo. Son jóvenes que su club casi no usa.`}</p>
        <Vencen c={c} onChange={onChange} />
        {mios.length > fin.length && <ul className={m.people}>{mios.filter((p) => !fin.includes(p)).map((p) => { const f = c.files[p.id].pr!; return <li key={p.id}><span>{nameOf(p)}<small>{clubOf(c, f.club).name} · {POS_LABEL[p.pos]} · {f.va ? 'vuelve al empezar la próxima' : `hasta la temporada ${f.hasta}`}</small></span><b>{see(f.de) === see(ovr(p)) ? see(ovr(p)) : `${see(f.de)} → ${see(ovr(p))}`}</b></li>; })}</ul>}
        <ul className={k.shop}>{l.map(({ p, club }) => <li key={`${club}-${p.id}`}><button type="button" disabled={!!no} onClick={() => setOn(p.id)}><b>{see(ovr(p))}</b><span>{nameOf(p)}<small>{POS_LABEL[p.pos]} · {p.age} · {clubOf(c, club).name}</small></span><em data-ok={(cargo(p, 1) <= c.credits && !no) || undefined}>{`${cargo(p, 1)} créditos`}<small>{`llega a ${see(p.pot)}`}</small></em></button></li>)}</ul>
        {!no && !l.length && <p className={s.empty}>Hoy nadie ofrece jugadores. La lista cambia cada cinco fechas.</p>}
        {x && <Pedir c={c} club={x.club} p={x.p} onChange={onChange} onClose={() => setOn(null)} />}
    </>;
}
