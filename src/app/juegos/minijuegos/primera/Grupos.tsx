/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { limpio } from '@/features/primera/daily/nombre';
import { LARGO } from '@/features/primera/daily/grupos';
import type { Sport } from '@/features/primera/data/model';
import { ponerApodo } from './desafioTiempos';
import { invitar, mandarRival, misGrupos, mover, type Grupo, type Mios } from './amigos';
import { Confirm, Sheet } from './menu';
import { guardarPerfil, leerPerfil } from './perfil';
import s from './game.module.css';
import k from './menu.module.css';
import d from './desafio.module.css';

const pts = (n: number) => n.toLocaleString('es-AR'), dif = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** Tus grupos de amigos: quién le sacó más puntos al Rival de la semana. */
export default function Grupos({ sport, week, onClose }: { sport: Sport; week: number; onClose: () => void }) {
    const [q, setQ] = useState<Mios | 'sesion' | 'cargando' | null>('cargando'), [cual, setCual] = useState(''), [suma, setSuma] = useState(false), [sale, setSale] = useState(false);
    const leer = useCallback(async () => { await mandarRival(sport); const x = await misGrupos(sport, week); setQ(x); return x; }, [sport, week]);
    useEffect(() => { let off = false; void (async () => { await mandarRival(sport); const x = await misGrupos(sport, week); if (!off) setQ(x); })(); return () => { off = true; }; }, [sport, week]);
    const l = q && typeof q === 'object' ? q.grupos : [], g = l.find((x) => x.id === cual) ?? l[0];
    /** Después de armar uno o de entrar, queda a la vista el nuevo. */
    const listo = async () => { const antes = new Set(l.map((x) => x.id)), x = await leer(); if (x && typeof x === 'object') setCual(x.grupos.find((y) => !antes.has(y.id))?.id ?? cual); setSuma(false); };
    if (sale && g) return <Confirm title={`Salir de ${g.name}`} text="Dejás de aparecer en la tabla. Podés volver con el código." yes="Salir del grupo" onYes={() => { setSale(false); void mover({ accion: 'salir', grupo: g.id }).then(leer); }} onClose={() => setSale(false)} />;
    return <Sheet wide title="Grupo de amigos" onClose={onClose}><div className={d.world}>
        {q === 'cargando' ? <p role="status">Buscando tus grupos.</p>
            : q === null ? <p role="status">Los grupos no están disponibles ahora. Lo que juegues queda guardado y se manda cuando vuelvan.</p>
                : q === 'sesion' ? <p className={d.join}>Para armar un grupo hace falta una cuenta. <Link href={`/login?returnTo=/juegos/minijuegos/primera-${sport}`}><>Entrar a tu cuenta</></Link></p>
                    : !q.apodo ? <Pide label="Tu nombre de usuario" valor={leerPerfil().nombre} max={16} boton="Guardar" onSend={async (v) => { const x = await ponerApodo(v); if (!x) { guardarPerfil({ ...leerPerfil(), nombre: limpio(v) }); await leer(); } return x; }} />
                        : !g || suma ? <>
                            <p>Compiten por los puntos contra el Rival de la semana. Cuenta tu mejor partido, y vale más con un club más chico y en una dificultad más alta.</p>
                            <Pide label="Nombre del grupo" max={16} boton="Armar un grupo" onSend={async (v) => { const x = await mover({ accion: 'crear', deporte: sport, nombre: v }); if (!x) await listo(); return x; }} />
                            <Pide label="Código que te pasaron" max={LARGO + 1} boton="Entrar" codigo onSend={async (v) => { const x = await mover({ accion: 'entrar', deporte: sport, codigo: v }); if (!x) await listo(); return x; }} />
                            {g && <button type="button" className={s.alt} onClick={() => setSuma(false)}>Volver a mis grupos</button>}
                        </> : <>
                            {l.length > 1 && <div className={k.sub} role="group" aria-label="Qué grupo">{l.map((x) => <button key={x.id} type="button" aria-current={x.id === g.id || undefined} onClick={() => setCual(x.id)}><span translate="no">{x.name}</span></button>)}</div>}
                            <Tabla key={g.id} g={g} sport={sport} />
                            <p className={d.join}><button type="button" onClick={() => setSuma(true)}>Sumar otro grupo</button> <button type="button" onClick={() => setSale(true)}>Salir de este</button></p>
                        </>}
    </div></Sheet>;
}
/** Un renglón para completar, con su botón y lo que contestó el servidor. */
function Pide({ label, valor = '', max, boton, codigo, onSend }: { label: string; valor?: string; max: number; boton: string; codigo?: boolean; onSend: (v: string) => Promise<string | null> }) {
    const [v, setV] = useState(valor), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false);
    const send = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(await onSend(v)); setBusy(false); };
    return <form className={d.join} onSubmit={send}><label>{label}<input value={v} onChange={(e) => setV(codigo ? e.target.value.toUpperCase() : e.target.value)} minLength={codigo ? LARGO : 3} maxLength={max} required autoComplete="off" autoCapitalize={codigo ? 'characters' : undefined} spellCheck={false} /></label><button type="submit" className={s.alt} disabled={busy}>{boton}</button>{error && <span role="alert">{error}</span>}</form>;
}
function Tabla({ g, sport }: { g: Grupo; sport: Sport }) {
    const [on, setOn] = useState<'semana' | 'total'>('semana'), [aviso, setAviso] = useState('');
    const rows = g.gente.map((m) => ({ ...m, v: on === 'semana' ? m.pts : m.semanas ? m.total : null })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || a.nick.localeCompare(b.nick));
    const invita = async () => { const r = await invitar(sport, g); setAviso(r === 'copiado' ? 'Copiado. Pegalo donde quieras.' : r === 'no' ? 'No se pudo copiar. Pasales el código.' : ''); };
    return <>
        <div className={d.fila}><p className={d.join}><span>Código: <b translate="no">{g.code}</b></span> <button type="submit" className={s.alt} onClick={() => void invita()}>Invitar</button>{aviso && <span role="status">{aviso}</span>}</p>
        <div className={k.sub} role="group" aria-label="Qué tabla">{([['semana', 'Esta semana'], ['total', 'General']] as const).map(([id, label]) => <button key={id} type="button" aria-current={on === id || undefined} onClick={() => setOn(id)}><span>{label}</span></button>)}</div></div>
        <table className={d.table}><thead><tr><th scope="col"><span className={s.sr}>Puesto</span></th><th scope="col">Jugador</th><th scope="col">{on === 'semana' ? 'Diferencia' : 'Semanas'}</th><th scope="col">Puntos</th></tr></thead>
            <tbody>{rows.map((m) => <tr key={m.nick} data-me={m.me || undefined}><td>{m.v === null ? '' : 1 + rows.filter((x) => (x.v ?? -1) > m.v!).length}</td><th scope="row" translate="no">{m.nick}</th><td>{on === 'total' ? m.semanas : m.dif === null ? '' : dif(m.dif)}</td><td>{m.v === null ? 'No jugó' : <b>{pts(m.v)}</b>}</td></tr>)}</tbody></table>
    </>;
}
