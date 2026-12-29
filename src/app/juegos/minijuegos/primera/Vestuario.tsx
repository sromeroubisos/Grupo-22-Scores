/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { awayKit, bestShirt, bestTeam, CAMISETAS, dress, nameOf, shirtsOf, slotsOf, thirdFor, type Camiseta, type Kit, type MatchTeam, type Sport } from '@/features/primera/data/model';
import { teamFlag } from '@/features/primera/data/flags';
import { Figuras, useCompu } from './Figuras';
import { fondo } from './fondo';
import { Arrow, Stepper } from './menu';
import Previa from './Previa';
import { Shirt } from './Shirt';
import { TeamBoard } from './squad';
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

/** Quiénes salen de entrada: tocar uno y después otro los cambia. Lo que se toca vale enseguida. */
function Titulares({ sport, female, team, kit, was, onTeam, onClose }: { /** Cómo estaba el equipo al llegar al partido. */ was: string[]; sport: Sport; female: boolean; team: MatchTeam; kit: Kit; onTeam: (ids: string[]) => void; onClose: () => void }) {
    const l = team.players, S = slotsOf(sport, team.tactics.formation).length, [sel, setSel] = useState<string | null>(null), i = l.findIndex((p) => p.id === sel), p = l[i];
    useBack(p ? () => setSel(null) : onClose);
    const put = (ids: string[]) => { onTeam(ids); setSel(null); };
    // Un lesionado no puede entrar de titular.
    const blocked = (j: number) => i >= 0 && j !== i && ((i < S && !!l[j].inj) || (j < S && !!p?.inj));
    const tap = (j: number) => { if (i < 0) { setSel(l[j].id); return; } if (j === i) { setSel(null); return; } const n = l.map((q) => q.id); [n[i], n[j]] = [n[j], n[i]]; put(n); };
    return <section className={k.match} aria-label="Equipo titular">
        <header><button type="button" className={s.back} onClick={onClose}>Volver</button><h2>Equipo titular</h2><div className={k.end}><button type="button" className={s.go} onClick={onClose}>Listo</button></div></header>
        <div className={k.titulares}><TeamBoard live sport={sport} formation={team.tactics.formation} squad={l} kit={kit} female={female} sel={i} onTap={tap} onClear={() => setSel(null)} blocked={blocked}>
            {p ? <p role="status">{nameOf(p)}. Tocá a otro para cambiarlos.</p> : <><button type="button" className={s.alt} onClick={() => put(bestTeam(sport, l, team.tactics.formation).map((q) => q.id))}>Armar el mejor</button>{l.some((q, j) => q.id !== was[j]) && <button type="button" className={s.alt} onClick={() => put(was)}>Volver al original</button>}</>}
        </TeamBoard></div>
    </section>;
}

/** Antes de jugar: con qué camiseta salís, quiénes juegan y cómo se juega. El rival se cambia solo si se confunden. */
export default function Vestuario({ ajustes, sport, female, mine, rival, local, title, was, onTeam, onPlay, onBack }: { ajustes?: ReactNode; /** Cómo estaba tu equipo al llegar al partido. */ was: string[]; /** El orden nuevo de tu equipo, con los titulares primero. */ onTeam: (ids: string[]) => void; sport: Sport; female: boolean; mine: MatchTeam; rival: MatchTeam; /** Jugás de local: tu camiseta va a la izquierda. */ local: boolean; title: string; onPlay: (mine: Kit, rival: Kit) => void; onBack: () => void }) {
    const own = shirtsOf(mine.kit), [on, setOn] = useState<Camiseta>(() => bestShirt(mine.kit, rival.kit)), [team, setTeam] = useState(false), go = useRef<HTMLButtonElement>(null), compu = useCompu();
    useBack(team ? null : onBack);
    useEffect(() => { if (!team) go.current?.focus({ preventScroll: true }); }, [team]);
    const cansados = mine.players.slice(0, slotsOf(sport, mine.tactics.formation).length).filter((p) => p.energy < 60).length;
    const kit = dress(mine.kit, on), other = awayKit(kit, rival.kit), turn = (by: number) => setOn(own[(own.indexOf(on) + by + own.length) % own.length]);
    const card = (t: MatchTeam, q: Kit, what: string) => <span className={k.card} data-figuras={compu || undefined}><BigCrest id={t.id} name={t.name} kit={t.kit} />{compu ? <Figuras sport={sport} female={female} kit={q} players={t.players} /> : <Shirt sport={sport} kit={q} female={female} name={teamFlag(t.id) ? undefined : t.name} size={260} />}<span><strong>{t.name}</strong><span>{what}</span></span></span>;
    const yours = <div key="vos" className={k.half} data-me>
        <button type="button" className={k.turn} aria-label="Camiseta anterior" onClick={() => turn(-1)}><Arrow back /></button>
        <button type="button" className={k.who} aria-live="polite" onClick={() => turn(1)}>{card(mine, kit, CAMISETAS.find((q) => q.id === on)!.label)}</button>
        <button type="button" className={k.turn} aria-label="Camiseta siguiente" onClick={() => turn(1)}><Arrow /></button></div>;
    const theirs = <div key="rival" className={k.half}><span /><div className={k.who}>{card(rival, other, 'Rival')}</div><span /></div>, vs = compu ? <Previa key="vs" sport={sport} teams={local ? [mine, rival] : [rival, mine]} kits={local ? [kit, other] : [other, kit]} /> : <b key="vs" aria-hidden="true">vs</b>;
    // Se juega en la cancha del local: esa es la foto.
    const lugar = fondo(sport, (local ? mine : rival).stadium);
    if (team) return <div className={`${k.foto} ${k.vest}`} style={lugar} data-lista><Titulares sport={sport} female={female} team={mine} kit={kit} was={was} onTeam={onTeam} onClose={() => setTeam(false)} /></div>;
    return <div className={`${k.foto} ${k.vest}`} style={lugar}><section className={k.match} aria-label="Antes del partido">
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Antes del partido</h2><div className={k.end}><span>{title}</span></div></header>
        <div className={k.face}>{local ? [yours, vs, theirs] : [theirs, vs, yours]}</div>
        {ajustes && <div className={k.ajustes}>{ajustes}</div>}
        <div className={k.play} data-pair><button type="button" className={s.alt} onClick={() => setTeam(true)}>Elegir titulares{cansados > 0 && <small>{cansados === 1 ? 'Hay uno cansado' : `Hay ${cansados} cansados`}</small>}</button><button ref={go} type="button" className={s.go} onClick={() => onPlay(kit, other)}>Salir a la cancha</button></div>
    </section></div>;
}
