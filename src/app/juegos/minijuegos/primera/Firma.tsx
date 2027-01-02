/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, POS_LABEL, type Player } from '@/features/primera/data/model';
import { citado, enSra, planillaDe, topeDe, type Career } from '@/features/primera/season/club';
import { acepta, base, calorDe, competencia, exige, multaDe, PARTE, pasaTope, pierdeSel, rivales, sueldos, type Rol, type Terminos } from '@/features/primera/season/firma';
import { UNIONES } from '@/features/primera/data/reglas';
import { Sheet } from './menu';
import { Dial } from './ui';
import g from './game.module.css';
import s from './negociar.module.css';

const ROL = ['Sin promesa', 'Jugar seguido', 'Ser titular'] as const, PIDE = ['No pide minutos.', 'Quiere jugar seguido.', 'Quiere ser titular.'] as const, DAN = ['de suplente', 'jugando seguido', 'de titular'] as const;
/** La firma: lo que pide el jugador, quién más lo quiere y lo que le ofrecés. En un préstamo, el que elige es su club. */
export default function Firma({ c, p, de, costo, prestamo = false, onFirmar, onClose }: { c: Career; p: Player; /** El club del que viene. */ de: string | null; /** Lo que sale, en créditos, con lo que se ofrece. */ costo: (t: Terminos) => number; prestamo?: boolean; onFirmar: (t: Terminos) => void; onClose: () => void }) {
    const l = sueldos(c, p), toca = base(c, p), [rol, setRol] = useState<Rol>(0), [i, setI] = useState(() => Math.max(0, l.findIndex((q) => (toca.mes ? q.t.mes === toca.mes : !q.t.x)))), [x, setX] = useState(1);
    const t: Terminos = { rol, ...(prestamo ? { x } : l[i].t) }, r = acepta(c, p, de, t, prestamo), otros = rivales(c, p, de), { mejores, lugares } = competencia(c, p), sel = enSra(c) ? citado(c, p) : null, multa = multaDe(c, p, t, prestamo ? costo(t) : 0), falta = costo(t) - c.credits, tope = prestamo ? null : topeDe(c), pasa = !prestamo && pasaTope(c, p, t), sinSel = UNIONES.find((q) => q.land === pierdeSel(c, p, de))?.name;
    const why = falta > 0 ? `Faltan ${falta} créditos` : pasa ? 'Pasás el tope de la liga' : r.ok ? null : r.gana ? 'Hoy prefiere al otro club' : 'Pide más para firmar';
    return <Sheet title={prestamo ? `Préstamo de ${nameOf(p)}` : `Contrato de ${nameOf(p)}`} onClose={onClose}>
        <p className={s.info}>{prestamo ? 'Su club quiere que juegue.' : PIDE[exige(c, p)]} {mejores >= lugares ? mejores === 1 ? `En tu plantel hay uno mejor de ${POS_LABEL[p.pos].toLowerCase()}.` : `En tu plantel hay ${mejores} mejores de ${POS_LABEL[p.pos].toLowerCase()}.` : 'En tu plantel sería titular.'} {!!sel && !prestamo && `Con los ${sel.nombre} cobra ${sel.usd} dólares por mes: la diferencia la paga su unión.`} {sinSel && `Si viene, ${sinSel} deja de citarlo: eso le pesa.`}</p>
        {otros.length > 0 && <ul className={s.otros} aria-label="También lo quieren">{otros.map((o) => <li key={o.club} data-gana={r.gana?.club === o.club || undefined}><span><b translate="no">{o.name}</b><small>{o.liga}</small></span><em>{!prestamo && <b>{`${o.usd} dólares por mes`}</b>}<small>{DAN[o.rol]}</small></em></li>)}</ul>}
        {prestamo && <h4 className={s.que}>Lo que pagás</h4>}
        {prestamo ? <div className={s.anios} role="radiogroup" aria-label="Lo que pagás">{[1, 1.5, 2].map((v) => <button key={v} type="button" role="radio" aria-checked={x === v} onClick={() => setX(v)}>{`${costo({ rol, x: v })} créditos`}</button>)}</div> : <>
            <div className={s.sueldo}><button type="button" aria-label="Ofrecer menos" disabled={i === 0} onClick={() => setI(Math.max(0, i - 1))}>−</button>
                <div><strong aria-live="polite">{`${l[i].usd} dólares por mes`}</strong><Dial label="Sueldo por mes" value={i} min={0} max={l.length - 1} step={1} lo="" hi="" onChange={setI} /></div>
                <button type="button" aria-label="Ofrecer más" disabled={i === l.length - 1} onClick={() => setI(Math.min(l.length - 1, i + 1))}>+</button></div>
            <p className={s.nota}>{!!tope && `El plantel cuesta ${planillaDe(c)} dólares por año y el tope de la liga es de ${tope} dólares.`} {calorDe(c, c.season + (c.closed ? 1 : 0)) > 0.1 && 'Este año pagaste de más: ahora todos piden un poco más.'}</p></>}
        <h4 className={s.que}>Lo que le prometés</h4>
        <div className={s.anios} role="radiogroup" aria-label="Lo que le prometés">{([0, 1, 2] as const).map((v) => <button key={v} type="button" role="radio" aria-checked={rol === v} onClick={() => setRol(v)}>{ROL[v]}</button>)}</div>
        <p className={s.nota}>{rol ? `Tiene que jugar el ${Math.round(PARTE[rol] * 100)}% de los partidos. Si no, a fin de año pagás ${multa} créditos de multa.` : 'Sin promesa no hay multa.'}</p>
        <div className={s.fin}><button type="button" className={g.go} disabled={!!why} onClick={() => onFirmar(t)}>{why ?? (prestamo ? 'Cerrar el préstamo' : 'Firmar')}</button><button type="button" className={g.alt} onClick={onClose}>Ahora no</button></div>
    </Sheet>;
}
