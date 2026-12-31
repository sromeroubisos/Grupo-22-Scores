/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { findClub } from '@/features/primera/data/model';
import type { Career } from '@/features/primera/season/club';
import { fate, nextGame } from '@/features/primera/season/custom';
import { homeZone, invited, openRepublica, openSeven, sevenNow, sevenPay, SEVENS, sevensFor, setSeven } from '@/features/primera/season/sevens';
import LeagueView from './LeagueView';
import { Sheet } from './menu';
import { pasar } from './paso';
import type { Prefs } from './storage';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import n from './start.module.css';

/** Cómo se llama el botón que lleva a los sevens, según cómo vienen. */
export const sevenLabel = (c: Career): string => { const q = sevenNow(c); return !q ? 'Jugar un seven' : nextGame(q.l) ? 'Seguir con el seven' : invited(c) ? 'Te llaman de la unión' : 'Ver el seven'; };
/** Los sevens de fin de temporada: elegir uno, jugarlo y, si te fue bien, ir al de la República. */
export default function SevenFin({ c, prefs, onChange, onBack }: { c: Career; prefs: Prefs; onChange: (c: Career) => void; onBack: () => void }) {
    const q = sevenNow(c), [call, setCall] = useState(false), p = { difficulty: prefs.difficulty, seconds: prefs.seven ?? 180 }, home = homeZone(c), tour = q && SEVENS.find((t) => t.zone === q.zone)!;
    useBack(onBack);
    if (q && tour) {
        const over = !!q.l.champion, end = over && fate(q.l, q.l.humans[0]), pay = over ? sevenPay(c, q.l) : 0, go = (id: string) => pasar(() => { setCall(false); onChange(openRepublica(c, id, p)); });
        return <><LeagueView key={q.l.id} l={q.l} own={[]} onBack={onBack} onChange={(l) => onChange(setSeven(c, l))}
            about={{ title: 'Cómo se juega', body: q.step === 'regional' ? <><p>Doce clubes en cuatro zonas de tres. El primero de cada zona va por la Copa de Oro, el segundo por la de Plata y el tercero por la de Bronce.</p><p>Los cuatro que llegan a la Copa de Oro van al Seven de la República con el seleccionado de una unión.</p></> : <><p>Dieciséis uniones en cuatro zonas. Según cómo salís en la tuya, jugás por el Oro, la Plata, el Bronce o la permanencia.</p><p>{q.called?.length ? `De tu club van ${q.called.join(', ')}.` : 'De tu club no convocaron a nadie: dirigís vos.'}</p></> }}
            end={<>{end && <p className={s.note}>{end === 'Campeón' ? 'Ganaste el seven' : /^(Ganaste|Perdiste)/.test(end) ? end : `Terminaste: ${end}`}. Cobraste {pay} créditos.</p>}{invited(c) && <button type="button" className={s.go} onClick={() => (tour.unions.length > 1 ? setCall(true) : go(tour.unions[0]))}>Ir al Seven de la República</button>}<button type="button" className={invited(c) ? s.alt : s.go} onClick={onBack}>Volver al club</button></>} />
            {call && <Sheet title="Te llaman de estas uniones" onClose={() => setCall(false)}><ul className={n.spots}>{tour.unions.map((id) => { const u = findClub('rugby', id)!; return <li key={id}><button type="button" onClick={() => go(id)}><Crest id={id} name={u.name} kit={u.kit} size={36} /><span><strong>{u.name}</strong></span></button></li>; })}</ul></Sheet>}</>;
    }
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Sevens de fin de temporada</h2></header>
        <p className={s.lead}>Es opcional: elegís uno y lo jugás con tu plantel. No cambia ascensos ni descensos. Da un premio y, si quedás entre los cuatro mejores, vas al Seven de la República.</p>
        <ul className={n.spots}>{sevensFor(c).map((t, i) => <li key={t.zone} style={{ '--i': i } as React.CSSProperties}><button type="button" onClick={() => pasar(() => onChange(openSeven(c, t.zone, p)))}><span><strong>{t.name}</strong><small>{t.where}{t.zone === home ? '. El de tu región' : ''}</small></span></button></li>)}</ul>
    </section>;
}
