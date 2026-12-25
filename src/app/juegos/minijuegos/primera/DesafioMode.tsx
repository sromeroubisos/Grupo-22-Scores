/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { armar, cumple, desafioDe, fechaLarga, historia, objetivo, puntos } from '@/features/primera/daily/desafio';
import { anotar, leer, mandar, ponerApodo, tiempos, type Fila, type Tabla } from './desafioTiempos';
import MatchScreen, { type Late } from './MatchScreen';
import { Arrow, Sheet } from './menu';
import { pasar } from './paso';
import { today } from './storage';
import { BigCrest } from './ui';
import s from './game.module.css';
import g from './match.module.css';
import { limpio } from '@/features/primera/daily/nombre';
import { guardarPerfil, leerPerfil } from './perfil';
import k from './menu.module.css';
import d from './desafio.module.css';

/** Hasta cuántos días para atrás se pueden jugar. */
const ATRAS = 6;
const correr = (dia: string, by: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const seg = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
const pts = (n: number) => n.toLocaleString('es-AR');
const dif = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** El desafío del día: los últimos minutos de un partido real. Hay que darlo vuelta rápido, por mucho, y aguantarlo hasta el final. */
export default function DesafioMode({ onBack }: { onBack: () => void }) {
    const { user } = useAuth(), uid = user?.id ?? null;
    const [hoy] = useState(today), [atras, setAtras] = useState(0), dia = correr(hoy, -atras);
    const [try_, setTry] = useState(0), [mios, setMios] = useState(tiempos), [open, setOpen] = useState(false), [tabla, setTabla] = useState<Tabla | null>(null), [state, setState] = useState<'cargando' | 'lista' | 'no'>('cargando');
    const [q, partido] = useMemo(() => { const x = desafioDe(dia)!; return [x, armar(x)] as const; }, [dia]);
    const refresh = useCallback(async () => {
        if (uid) await mandar();
        const t = await leer(hoy); setTabla(t); setState(t ? 'lista' : 'no'); setMios(tiempos());
    }, [hoy, uid]);
    useEffect(() => { void refresh(); }, [refresh]);
    /** Lo que dejó el partido, con sus puntos. */
    const cuenta = useCallback((r: Late) => { const x = { dif: r.score[q.vos] - r.score[q.vos ? 0 : 1], ms: Math.round(r.first * 1000), arriba: Math.round(r.held * 1000) }; return { ...x, ok: cumple(q, x.dif), pts: r.first < 0 ? 0 : puntos(q, x) }; }, [q]);
    const end = useCallback((r: Late) => { const x = cuenta(r); if (x.pts > 0) { setMios(anotar(dia, { dif: x.dif, ms: x.ms, arriba: x.arriba }, x.pts, atras === 0)); void refresh(); } }, [cuenta, dia, atras, refresh]);
    const yo = q.vos ? q.away : q.home, best = mios[dia], mine = tabla?.hoy.find((f) => f.me);

    if (try_) return <MatchScreen key={try_} sport="rugby" home={partido.home} away={partido.away} human={q.vos} difficulty={partido.opt.difficulty} seconds={partido.opt.seconds} seed={partido.opt.seed} start={partido.opt.start} title="Desafío del día" female={false}
        quitNote="El desafío queda sin cumplir. Podés volver a intentarlo las veces que quieras." onLate={end}
        latePanel={(r) => { const x = cuenta(r); return <><h2>{x.ok ? 'Desafío cumplido' : x.pts ? 'Se te escapó' : 'Esta vez no se dio'}</h2>
            {x.pts > 0 && <p className={d.won}><b>{pts(x.pts)}</b> puntos</p>}
            <p>{x.ok ? `Lo lograste a los ${seg(x.ms)} y ${x.dif ? `ganaste por ${x.dif}` : 'terminó empatado'}.` : x.pts ? `Aguantaste ${seg(x.arriba)}. Hay que llegar así al final.` : historia(q)}</p>
            {x.ok && <p>{historia(q)}</p>}
            <div className={g.row}><button type="button" data-main data-first onClick={() => setTry(try_ + 1)}>{x.ok ? 'Sumar más' : 'Probar de nuevo'}</button><button type="button" onClick={() => pasar(() => { setTry(0); if (x.pts && atras === 0) setOpen(true); }, true)}>{x.pts && atras === 0 ? 'Ver la tabla' : 'Salir'}</button></div></>; }}
        onEnd={() => pasar(() => setTry(0), true)} onQuit={() => pasar(() => setTry(0), true)} />;

    return <section className={`${k.match} ${d.day}`}>
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Desafío del día</h2><button type="button" className={`${s.alt} ${d.board}`} onClick={() => setOpen(true)}>Tabla mundial</button></header>
        <div className={d.card}>
            <p className={d.what}><strong>{q.torneo}</strong><span>{fechaLarga(q.fecha)}</span></p>
            <div className={d.face}>{([q.home, q.away] as const).map((c, i) => <div key={c.id} data-me={q.vos === i || undefined}><BigCrest id={c.id} name={c.name} kit={c.kit} /><strong>{c.name}</strong>{q.vos === i && <small>Jugás con este</small>}</div>)}
                <p className={d.score} aria-label={`Minuto ${q.minuto}. ${q.home.name} ${q.marcador[0]}, ${q.away.name} ${q.marcador[1]}`}><b>{q.marcador[0]} - {q.marcador[1]}</b><span>Minuto {q.minuto}</span></p></div>
            <p className={d.goal}>{objetivo(q)}</p>
        </div>
        <div className={d.days}><button type="button" aria-label="Día anterior" disabled={atras >= ATRAS} onClick={() => setAtras(atras + 1)}><Arrow back /></button>
            <p aria-live="polite"><strong>{atras === 0 ? 'Hoy' : atras === 1 ? 'Ayer' : `Hace ${atras} días`}</strong><span>{best ? `Tu mejor: ${pts(best.pts)} puntos${cumple(q, best.dif) ? `, ${best.dif ? `por ${best.dif}` : 'empatado'}` : ', sin cumplirlo'}${atras === 0 && mine ? `. Vas ${mine.pos}.º` : ''}` : atras ? 'No suma a la tabla mundial' : 'Suma lo rápido que lo logres y por cuánto ganes'}</span></p>
            <button type="button" aria-label="Día siguiente" disabled={atras === 0} onClick={() => setAtras(atras - 1)}><Arrow /></button></div>
        <div className={k.play}><button type="button" className={s.go} onClick={() => pasar(() => setTry(Date.now()))}>Jugar con {yo.name}</button></div>
        {open && <Sheet wide title="Tabla mundial" onClose={() => setOpen(false)}><Mundial tabla={tabla} state={state} signed={!!uid} pending={!!mios[hoy]?.sin} onNick={refresh} /></Sheet>}
    </section>;
}

function Mundial({ tabla, state, signed, pending, onNick }: { tabla: Tabla | null; state: 'cargando' | 'lista' | 'no'; signed: boolean; pending: boolean; onNick: () => Promise<void> }) {
    const [on, setOn] = useState<'hoy' | 'total'>('hoy'), [edit, setEdit] = useState(false), [nick, setNick] = useState(() => leerPerfil().nombre), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false);
    const send = async (e: FormEvent) => { e.preventDefault(); setBusy(true); const x = await ponerApodo(nick); setError(x); if (!x) { guardarPerfil({ ...leerPerfil(), nombre: limpio(nick) }); await onNick(); setEdit(false); } setBusy(false); };
    if (state === 'cargando') return <p role="status">Buscando la tabla.</p>;
    if (!tabla) return <p role="status">La tabla mundial no está disponible ahora. {pending ? 'Tu resultado quedó guardado y se manda cuando vuelva.' : 'Podés jugar igual.'}</p>;
    const rows: Fila[] = tabla[on];
    return <div className={d.world}>
        {!signed ? <p className={d.join}>Para aparecer en la tabla hace falta una cuenta. <Link href="/login?returnTo=/juegos/minijuegos/primera-rugby"><>Entrar a tu cuenta</></Link></p>
            : !tabla.apodo || edit ? <form className={d.join} onSubmit={send}><label>Tu nombre de usuario<input value={nick} onChange={(e) => setNick(e.target.value)} minLength={3} maxLength={16} required autoComplete="off" /></label><button type="submit" className={s.alt} disabled={busy}>Guardar</button>{error && <span role="alert">{error}</span>}</form>
                : <p className={d.join}>Jugás como <b>{tabla.apodo}</b> <button type="button" onClick={() => { setNick(tabla.apodo!); setEdit(true); }}>Cambiar</button></p>}
        <div className={k.sub} role="group" aria-label="Qué tabla">{([['hoy', 'Hoy'], ['total', 'General']] as const).map(([id, label]) => <button key={id} type="button" aria-current={on === id || undefined} onClick={() => setOn(id)}><span>{label}</span></button>)}</div>
        {rows.length ? <table className={d.table}><thead><tr><th scope="col"><span className={s.sr}>Puesto</span></th><th scope="col">Jugador</th>{on === 'hoy' && <th scope="col">Diferencia</th>}<th scope="col">{on === 'hoy' ? 'Tiempo' : 'Días'}</th><th scope="col">Puntos</th></tr></thead>
            <tbody>{rows.map((f) => <tr key={f.pos} data-me={f.me || undefined}><td>{f.pos}</td><th scope="row">{f.nick}</th>{on === 'hoy' && <td>{typeof f.margin === 'number' ? dif(f.margin) : ''}</td>}<td>{on === 'hoy' ? seg(f.ms) : f.days}</td><td><b>{pts(f.points)}</b></td></tr>)}</tbody></table>
            : <p>{on === 'hoy' ? 'Hoy todavía no lo logró nadie.' : 'Todavía no hay puntos.'}</p>}
    </div>;
}
