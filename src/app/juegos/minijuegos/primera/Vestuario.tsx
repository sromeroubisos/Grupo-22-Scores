/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import { awayKit, bestShirt, CAMISETAS, dress, shirtsOf, thirdFor, type Camiseta, type Kit, type MatchTeam, type Sport } from '@/features/primera/data/model';
import { teamFlag } from '@/features/primera/data/flags';
import { Arrow, Stepper } from './menu';
import { Shirt } from './Shirt';
import { BigCrest, useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';

const CORTAS: { id: Camiseta; label: string }[] = [{ id: 'titular', label: 'La titular' }, { id: 'suplente', label: 'La suplente' }, { id: 'alternativa', label: 'La alternativa' }];
/** Cuál de las camisetas del club se está editando. Lo que se toca vuelve al club entero: la titular lleva a las otras adentro. */
export function useCamisetas(kit: Kit, onChange: (k: Kit) => void) {
    const [asked, setOn] = useState<Camiseta>('titular'), own = shirtsOf(kit), on = own.includes(asked) ? asked : 'titular', shown = dress(kit, on);
    const put = (q: Kit) => { if (on === 'titular') { onChange(q); return; } const { badge: _b, alt: _a, third: _t, ...only } = q; onChange({ ...kit, [on === 'suplente' ? 'alt' : 'third']: only }); };
    const pick = <Stepper label="Camiseta" value={on} onChange={(v) => setOn(v as Camiseta)} options={CORTAS.filter((q) => own.includes(q.id))} />;
    const extra = !kit.third ? <button type="button" className={s.alt} onClick={() => { onChange({ ...kit, third: thirdFor(kit) }); setOn('alternativa'); }}>Sumar una alternativa</button>
        : on === 'alternativa' ? <button type="button" className={s.alt} onClick={() => { const { third: _t, ...rest } = kit; onChange(rest); setOn('titular'); }}>Quitar la alternativa</button> : null;
    return { shown, put, pick, extra };
}

/** Antes de jugar: con qué camiseta salís. El rival se cambia solo si se confunden. */
export default function Vestuario({ sport, female, mine, rival, local, title, onPlay, onBack }: { sport: Sport; female: boolean; mine: MatchTeam; rival: MatchTeam; /** Jugás de local: tu camiseta va a la izquierda. */ local: boolean; title: string; onPlay: (mine: Kit, rival: Kit) => void; onBack: () => void }) {
    const own = shirtsOf(mine.kit), [on, setOn] = useState<Camiseta>(() => bestShirt(mine.kit, rival.kit)), go = useRef<HTMLButtonElement>(null);
    useBack(onBack);
    useEffect(() => { go.current?.focus({ preventScroll: true }); }, []);
    const kit = dress(mine.kit, on), other = awayKit(kit, rival.kit), turn = (by: number) => setOn(own[(own.indexOf(on) + by + own.length) % own.length]);
    const card = (t: MatchTeam, q: Kit, what: string) => <span className={k.card}><BigCrest id={t.id} name={t.name} kit={t.kit} /><Shirt sport={sport} kit={q} female={female} name={teamFlag(t.id) ? undefined : t.name} size={260} /><span><strong>{t.name}</strong><span>{what}</span></span></span>;
    const yours = <div key="vos" className={k.half} data-me>
        <button type="button" className={k.turn} aria-label="Camiseta anterior" onClick={() => turn(-1)}><Arrow back /></button>
        <button type="button" className={k.who} aria-live="polite" onClick={() => turn(1)}>{card(mine, kit, CAMISETAS.find((q) => q.id === on)!.label)}</button>
        <button type="button" className={k.turn} aria-label="Camiseta siguiente" onClick={() => turn(1)}><Arrow /></button></div>;
    const theirs = <div key="rival" className={k.half}><span /><div className={k.who}>{card(rival, other, 'Rival')}</div><span /></div>, vs = <b key="vs" aria-hidden="true">vs</b>;
    return <section className={k.match} aria-label="Elegir la camiseta">
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Elegí tu camiseta</h2><div className={k.end}><span>{title}</span></div></header>
        <div className={k.face}>{local ? [yours, vs, theirs] : [theirs, vs, yours]}</div>
        <div className={k.play}><button ref={go} type="button" className={s.go} onClick={() => onPlay(kit, other)}>Salir a la cancha</button></div>
    </section>;
}
