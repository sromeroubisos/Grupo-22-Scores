/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type CSSProperties } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { LEYENDAS } from '@/features/primera/data/especiales';
import { LEGENDS } from '@/features/primera/data/legends';
import { ovr, POS_LABEL, type Player, nameOf, claveOf } from '@/features/primera/data/model';
import { alinear, clubOf, facing, levelOf, ME, onPitch, shownIn, type Career } from '@/features/primera/season/club';
import { endIcons, iconBlock, iconPicks, ICONS_CUP, iconsNow, iconsReady, simulateIcons, startIcons, takeIcon } from '@/features/primera/season/iconos';
import { Trophy } from './CupWon';
import { Escala } from './escala';
import MatchScreen from './MatchScreen';
import { useSinTerminar, type Guardado } from './guardado';
import { Sheet } from './menu';
import { landTeam, PlayerCard } from './PackOpening';
import { pasar } from './paso';
import type { Prefs } from './storage';
import Simulado from './Simulado';
import { deClub, type Uno } from './simulados';
import { BigCrest, Flag, toResult, useBack } from './ui';
import { canDraw } from './video';
import s from './game.module.css';
import i from './iconos.module.css';

/** El campeón del mundo contra las Leyendas: el partido y, si lo ganaste, cuál de las tres firma. */
export default function IconFin({ c, prefs, onChange, onBack }: { c: Career; prefs: Prefs; onChange: (c: Career) => void; onBack: () => void }) {
    const [playing, setPlaying] = useState(false), now = iconsNow(c), picks = iconPicks(c), [on, setOn] = useState(''), see = shownIn(c), [simulada, setSimulada] = useState<Uno | null>(null);
    /** El partido que se cortó porque se cerró la página: se sigue desde ahí. */
    const [retoma, setRetoma] = useState<Guardado | undefined>(), clave = `${c.season}:${c.rng}`;
    const deja = useSinTerminar(!!now?.live && !now.r, playing, 'leyendas', clave, (q) => { setRetoma(q.copia ? q : undefined); setPlaying(true); }, () => onChange(endIcons(c, null)));
    useBack(playing ? null : onBack);
    if (playing && iconsReady(c)) {
        const { home, away, see: eye } = onPitch(c, ME, LEYENDAS);
        return <Escala see={eye}><MatchScreen lugar={{ modo: 'leyendas', clave, como: 'juega' }} retoma={retoma} sport="rugby" home={home} away={away} human={0} difficulty={prefs.difficulty} seconds={prefs.seconds} seed={(c.rng ^ 0x1e9e) >>> 0} knockout female={false} title={ICONS_CUP} torneo="copa" emblem={emblemOf({ sport: 'rugby', name: ICONS_CUP })} quitNote="Si te vas, el partido se da por perdido. Se juega una sola vez por título." onTeam={(q) => onChange(alinear(c, q))} onStart={() => { if (canDraw()) onChange(startIcons(c)); }} onEnd={(r) => pasar(() => { setPlaying(false); onChange(endIcons(c, toResult('rugby', ME, LEYENDAS, r, true))); }, true)} onQuit={() => pasar(() => { deja(); setPlaying(false); }, true)} /></Escala>;
    }
    if (simulada) return <Simulado q={simulada} onClose={() => setSimulada(null)} />;
    const p = picks.find((q) => q.id === on) ?? picks[0], full = iconBlock(c), legends = clubOf(c, LEYENDAS), bar = <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Partido de las Leyendas</h2></header>;
    if (now?.r && now.won && p) return <section className={i.page}>
        {bar}
        <p className={i.lead} role="status">Les ganaste {now.r[0]}-{now.r[1]}. Una de estas tres firma para tu club.</p>
        <div className={i.cards} role="radiogroup" aria-label="Las leyendas que podés sumar">{picks.map((q, n) => <button key={q.id} type="button" role="radio" aria-checked={q.id === p.id} aria-label={`${nameOf(q)}, ${POS_LABEL[q.pos]}, ${see(ovr(q))}`} style={{ '--i': n } as CSSProperties} onClick={() => setOn(q.id)}><PlayerCard c={c} p={q} /></button>)}</div>
        <div className={i.foot}><button type="button" className={s.go} disabled={!!full} onClick={() => onChange(takeIcon(c, p.id))}>{full ?? `Que firme ${nameOf(p)}`}</button></div>
    </section>;
    const side = (id: string, name: string, kit: typeof legends.kit, v?: number) => <div className={i.side}><BigCrest id={id} name={name} kit={kit} /><strong>{name}</strong>{v !== undefined && <span>{see(v)}</span>}</div>;
    if (now?.r) return <section className={i.page}>
        {bar}
        <div className={i.face}>{side(ME, c.you.name, c.you.kit)}<div className={i.mid}>{now.won && <Trophy kit={c.you.kit} size={84} />}<b>{now.r[0]}-{now.r[1]}</b></div>{side(LEYENDAS, legends.name, legends.kit)}</div>
        <div className={i.lead}><p role="status">{now.won ? 'Le ganaste a las Leyendas.' : 'Ganaron las Leyendas.'}{!!now.pay && ` Cobraste ${now.pay} créditos.`}</p>{now.got && <p>{now.got} firmó para tu club. Está en la reserva.</p>}</div>
        <div className={i.foot}><button type="button" className={s.go} onClick={onBack}>Volver al club</button></div>
    </section>;
    return <section className={i.page}>
        {bar}
        <div className={i.face}>{side(ME, c.you.name, c.you.kit, levelOf(c, ME))}<b aria-hidden="true">vs</b>{side(LEYENDAS, legends.name, legends.kit, facing(c, LEYENDAS))}</div>
        <p className={i.lead}>Sos el campeón del mundo y las Leyendas te desafían. Es un solo partido: si lo ganás, una de ellas firma para tu club.</p>
        <div className={i.foot}><button type="button" className={s.go} onClick={() => pasar(() => { setPlaying(true); })}>Jugar</button><button type="button" className={s.alt} onClick={() => pasar(() => { const n = simulateIcons(c), r = n.ico?.r; onChange(n); if (r) setSimulada(deClub(c, n, { h: ME, a: LEYENDAS, hs: r[0], as: r[1], w: n.ico!.won ? 0 : 1 }, ICONS_CUP, false)); })}>Simular</button></div>
    </section>;
}

/** Todas las leyendas, de la mejor a la última, y cuáles ya están en tu club. */
export function LegendList({ c, onClose }: { c: Pick<Career, 'squad'>; onClose: () => void }) {
    const mine = legendsIn(c), l = LEGENDS.slice().sort((a, b) => b.ovr - a.ovr || a.last.localeCompare(b.last));
    return <Sheet wide title="Leyendas del rugby" onClose={onClose}><ul className={i.list}>{l.map((q) => { const land = landTeam({ from: q.land }), got = mine.has(claveOf(q)); return <li key={q.id} data-me={got || undefined}><b>{q.ovr}</b>{land && <Flag id={land.id} h={20} />}<span><strong translate="no">{claveOf(q)}</strong><small>{POS_LABEL[q.pos]}{got ? ' · En tu club' : ''}</small></span></li>; })}</ul></Sheet>;
}
export const legendsIn = (c: Pick<Career, 'squad'>): Set<string> => new Set(c.squad.filter((p: Player) => p.leg).map(claveOf));
