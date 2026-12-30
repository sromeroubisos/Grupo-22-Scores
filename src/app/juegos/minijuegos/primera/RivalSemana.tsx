/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type CSSProperties } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { alinear, clubOf, derbyOf, levelOf, ME, shownIn, type Career } from '@/features/primera/season/club';
import { winnerOf } from '@/features/primera/season/league';
import { endRival, prizeBlock, rivalBlock, rivalId, RACHA, rachaDe, rachaPaga, rivalLeft, rivalPending, rivalPicks, rivalPitch, rivalSeed, rivalStrength, rivalTally, takeRival } from '@/features/primera/season/rival';
import { Escala } from './escala';
import Grupos from './Grupos';
import { anotarRival } from './amigos';
import MatchScreen from './MatchScreen';
import { PlayerCard } from './PackOpening';
import { pasar } from './paso';
import type { Prefs } from './storage';
import { BigCrest, toResult, useBack } from './ui';
import s from './game.module.css';
import i from './iconos.module.css';

const TITLE = 'Rival de la semana';
/** El rival de la semana: quién es, el partido y, si le ganaste, cuál de los tres se suma. `week`: la de hoy, fija mientras la pantalla está abierta. */
export default function RivalSemana({ c, week, prefs, onChange, onBack }: { c: Career; week: number; prefs: Prefs; onChange: (c: Career) => void; onBack: () => void }) {
    const [playing, setPlaying] = useState(false), [tries, setTries] = useState(0), [last, setLast] = useState<{ r: [number, number]; won: boolean } | null>(null), [on, setOn] = useState(''), [amigos, setAmigos] = useState(false), [suma, setSuma] = useState(0), see = shownIn(c), id = rivalId(c, week);
    useBack(playing || amigos ? null : onBack);
    if (playing) {
        const { home, away, see: eye } = rivalPitch(c, week), out = () => { setTries(tries + 1); setPlaying(false); };
        // `manual`: hay que jugarlo entero, sin simular lo que falta.
        return <Escala see={eye}><MatchScreen manual clasico={derbyOf(c) === id} onTeam={(q) => onChange(alinear(c, q))} sport={c.sport} home={home} away={away} human={0} difficulty={prefs.difficulty} seconds={prefs.seconds} seed={rivalSeed(c, week, tries)} knockout female={c.gender === 'f'} title={TITLE} emblem={emblemOf({ sport: c.sport, name: TITLE })} quitNote="Si te vas no perdés nada: lo podés jugar de nuevo cuando quieras." onEnd={(r) => pasar(() => { const q = toResult(c.sport, ME, id, r, true); out(); setSuma(anotarRival({ sport: c.sport, gender: c.gender, week, dif: q.hs - q.as, nivel: Math.round(see(levelOf(c, ME))), difficulty: prefs.difficulty })); setLast({ r: [q.hs, q.as], won: winnerOf(q) === ME }); onChange(endRival(c, week, q)); }, true)} onQuit={() => pasar(out, true)} /></Escala>;
    }
    const bar = <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{TITLE}</h2><button type="button" className={`${s.alt} ${i.grupo}`} onClick={() => setAmigos(true)}>Grupo de amigos</button></header>;
    if (rivalPending(c)) {
        const picks = rivalPicks(c), p = picks.find((q) => q.id === on) ?? picks[0], full = rivalBlock(c), riv = c.riv!;
        return <section className={i.page}>
            {bar}
            <p className={i.lead} role="status">Le ganaste {riv.r[0]}-{riv.r[1]} a {riv.vs}. Elegí a uno para tu club.</p>
            <div className={i.cards} role="radiogroup" aria-label="Los jugadores que podés sumar">{picks.map((q, n) => <button key={q.id} type="button" role="radio" aria-checked={q.id === p.id} aria-label={`${nameOf(q)}, ${POS_LABEL[q.pos]}, ${see(ovr(q))}`} style={{ '--i': n } as CSSProperties} onClick={() => setOn(q.id)}><PlayerCard c={c} p={q} /></button>)}</div>
            <div className={i.foot}><button type="button" className={s.go} disabled={!!full} onClick={() => onChange(takeRival(c, p.id))}>{full ?? `Que firme ${nameOf(p)}`}</button></div>
        </section>;
    }
    const foe = clubOf(c, id), why = prizeBlock(c, week), left = rivalLeft(c), got = last?.won && c.riv?.week === week ? c.riv.got : undefined, racha = rachaDe(c, week), [caidos, hay] = rivalTally(c), falta = RACHA - (racha % RACHA);
    const side = (who: string, name: string, kit: typeof foe.kit, v: number) => <div className={i.side}><BigCrest id={who} name={name} kit={kit} /><strong>{name}</strong><span>{see(v)}</span></div>;
    return <section className={i.page}>
        {bar}
        <div className={i.face}>{side(ME, c.you.name, c.you.kit, levelOf(c, ME))}{last ? <div className={i.mid}><b>{last.r[0]}-{last.r[1]}</b></div> : <b aria-hidden="true">vs</b>}{side(id, foe.name, foe.kit, rivalStrength(c, week))}</div>
        <div className={i.lead}>
            {last && <p role="status">{last.won ? 'Ganaste.' : 'Esta vez no se pudo.'}{got && ` ${got} está en la reserva.`} {`Sumaste ${suma} puntos para tu grupo.`}</p>}
            {why ? <p>{`${why}.`} {'Lo podés jugar por gusto.'}</p> : <p>Si le ganás, elegís a uno de tres jugadores para tu club. {!last && (left > 1 ? `Quedan ${left} premios en la temporada.` : 'Queda un premio en la temporada.')}</p>}
            <p>{rachaPaga(c, week) ? <strong>{`${racha} semanas seguidas: ganaste un sobre.`}</strong> : racha ? (falta === 1 ? `Llevás ${racha} semanas seguidas. Con una más ganás un sobre.` : `Semanas seguidas: ${racha}. Con ${falta} más ganás un sobre.`) : `Ganale ${RACHA} semanas seguidas y te llevás un sobre.`}{caidos > 0 && ` Le ganaste a ${caidos} de los ${hay} rivales.`}</p>
        </div>
        <div className={i.foot}><button type="button" className={s.go} onClick={() => pasar(() => { setLast(null); setPlaying(true); })}>{last ? 'Jugar de nuevo' : 'Jugar'}</button></div>
        {amigos && <Grupos sport={c.sport} week={week} onClose={() => setAmigos(false)} />}
    </section>;
}
