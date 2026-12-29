/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { CLUBS, findClub, toMatchTeam, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { limpio, valido } from '@/features/primera/daily/nombre';
import { AYUDAS, INTRO, marcarIntro, olvidarVistas } from './ayudas';
import { aparato, Filas } from './Botones';
import Logos from './Logos';
import MatchScreen, { arrancar, doneSteps, STEPS } from './MatchScreen';
import { Stepper } from './menu';
import { MODOS, PORTADA, type Modo } from './modos';
import { consultar, reservar } from './desafioTiempos';
import type { Lista } from './nombres';
import type { Perfil } from './perfil';
import { TeamPicker } from './QuickMatch';
import b from './botones.module.css';
import Registro from './Registro';
import { useBack } from './ui';
import s from './game.module.css';

const NONE: Club[] = [];
/** Nombre y club favorito. La primera vez no se puede saltear. */
export function PerfilForm({ sport, perfil, uid, tomado, idioma, nombres, onNombres, onSave, onBack }: { /** El complemento de nombres que está puesto. */ nombres: Lista | null; onNombres: (n: Lista | null) => boolean; sport: Sport; /** El botón para cambiar de idioma: es lo primero que ve el que entra. */ idioma: ReactNode; perfil: Perfil; /** La cuenta abierta. */ uid: string | null; /** El nombre que tenía es de otro jugador. */ tomado?: boolean; onSave: (nombre: string, club: string, de?: string) => void; onBack?: () => void }) {
    const was = perfil.club[sport] ? findClub(sport, perfil.club[sport]!) : undefined;
    const [nombre, setNombre] = useState(perfil.nombre), [club, setClub] = useState<Club | null>(was ?? null), [gender, setGender] = useState<Gender>(was?.gender ?? (sport === 'hockey' ? 'f' : 'm'));
    const [error, setError] = useState(tomado ? 'Ese nombre ya lo tiene otro jugador. Elegí otro.' : null), [busy, setBusy] = useState(false);
    // Un pack se puede cargar antes de elegir: la lista ya sale con sus nombres y sus logos. El club elegido se vuelve a leer, que pudo cambiar de nombre.
    const file = useRef<HTMLInputElement>(null), [trae, setTrae] = useState<File[] | null>(null), [puesto, setPuesto] = useState('');
    const volver = () => { setTrae(null); setClub((c) => (c && findClub(sport, c.id)) ?? null); }; useBack(trae ? volver : null);
    /** No se repite: con cuenta queda reservado. Sin cuenta se mira que esté libre. Sin señal se sigue y se resuelve después. */
    const save = async () => {
        const n = limpio(nombre); setBusy(true); setError(null);
        const r = uid ? await reservar(n) : (await consultar(n))?.libre === false ? 'tomado' : 'despues';
        setBusy(false); if (r === 'tomado') setError('Ese nombre ya lo tiene otro jugador. Elegí otro.'); else onSave(n, club!.id, r === 'ok' ? uid! : undefined);
    };
    const ok = valido(nombre), falta = !ok && !club ? 'Escribí tu nombre y elegí un club' : !ok ? 'Tu nombre va de 3 a 16 letras o números' : !club ? 'Elegí tu club favorito' : null;
    if (trae) return <Logos sport={sport} nombres={nombres} trae={trae} onNombres={onNombres} onListo={(aviso) => { setPuesto(aviso); volver(); }} onBack={volver} />;
    return <section className={s.quick}>
        <header className={s.bar}>{onBack && <button type="button" className={s.back} onClick={onBack}>Volver</button>}<h2>{onBack ? 'Tu perfil' : '¿Quién juega?'}</h2><span className={b.lang}>{!onBack && <button type="button" className={s.alt} onClick={() => file.current?.click()}>{puesto ? 'Cambiar el pack' : 'Cargar un pack de nombres y escudos'}</button>}{idioma}</span></header>
        <div className={s.setup}>
            {onBack ? <Registro /> : <><p role="status" className={s.done}>{puesto}</p><input ref={file} type="file" multiple accept="image/png,image/jpeg,image/webp,.zip,application/zip,.json,application/json" hidden onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) { setPuesto(''); setTrae(l); } }} /></>}
            <label className={b.name}>Nombre de usuario<input value={nombre} onChange={(e) => { setNombre(e.target.value); setError(null); }} aria-invalid={!!error} maxLength={16} autoComplete="nickname" enterKeyHint="done" onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />{error ? <span role="alert">{error}</span> : <span>No se repite: es uno por jugador.{!uid && <> <Link href={`/login?returnTo=/juegos/minijuegos/primera-${sport}`}>Entrá con tu cuenta</Link> para reservarlo.</>}</span>}</label>
            <Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); setClub(null); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
            <p className={s.note}>{club ? `Tu club: ${club.name}.` : 'Elegí tu club favorito en la lista.'} Se puede cambiar después.</p>
        </div>
        <TeamPicker key={gender} sport={sport} gender={gender} own={NONE} skip="sel" value={club?.id} onPick={setClub} tall />
        <div className={s.dock}><button type="button" className={s.go} disabled={!!falta || busy} onClick={() => void save()}>{busy ? 'Revisando el nombre' : falta ?? (onBack ? 'Guardar' : 'Seguir')}</button></div>
    </section>;
}

export function Paginas({ title, n, of, side, children, foot }: { title: string; n: number; of: number; side: ReactNode; children: ReactNode; foot: ReactNode }) {
    return <section className={b.intro}>
        <header><h2>{title}</h2><span>{n + 1} de {of}</span></header>
        <div key={n} className={b.page} aria-live="polite"><div>{side}</div>{children}</div>
        <footer>{foot}</footer>
    </section>;
}

/** Para qué sirve cada botón, de a una situación. Termina en la cancha. */
export function Intro({ sport, onDone, onSkip }: { sport: Sport; onDone: () => void; onSkip: () => void }) {
    const l = INTRO[sport].map((id) => AYUDAS[sport].find((a) => a.id === id)!), [i, setI] = useState(0), [device] = useState(aparato), a = l[i], last = i === l.length - 1;
    const [full] = useState(() => device === 'touch' && document.fullscreenEnabled && !document.fullscreenElement);
    const go = (turn: boolean | null) => { marcarIntro(sport); arrancar(sport, turn); onDone(); };
    return <Paginas title="Cómo se juega" n={i} of={l.length} side={<><h3>{a.title}</h3><p>{a.what}</p></>} foot={<>
        <button type="button" className={s.alt} onClick={onSkip}>Saltear el tutorial</button>
        {i > 0 && <button type="button" className={s.alt} onClick={() => setI(i - 1)}>Anterior</button>}
        {!last ? <button type="button" className={s.go} onClick={() => setI(i + 1)}>Siguiente</button>
            : full ? <><button type="button" className={s.alt} onClick={() => go(false)}>Seguir sin agrandar</button><button type="button" className={s.go} onClick={() => go(true)}>Jugar en pantalla completa</button></>
                : <button type="button" className={s.go} onClick={() => go(null)}>A la cancha</button>}</>}>
        <Filas ayuda={a} device={device} sport={sport} /></Paginas>;
}

/** El partido tutorial: las lecciones y tres minutos en serio, Argentina contra Nueva Zelanda. */
export function PartidoTutorial({ sport, lecciones, otra, onPartido, onDone, onQuit, onSkip }: { sport: Sport; /** Lo está repitiendo porque quiere. */ otra: boolean; /** Todavía no pasó por las lecciones. */ lecciones: boolean; onPartido: () => void; onDone: () => void; onQuit: () => void; onSkip: () => void }) {
    const [home, away] = useMemo(() => {
        const [arg, nzl] = (sport === 'hockey' ? ['nd-arg', 'nd-nzl'] : ['nat-arg', 'nat-nzl']).map((id) => CLUBS[sport].find((c) => c.id === id)!);
        // Para aprender, el rival va un poco por debajo.
        return [toMatchTeam(sport, arg), toMatchTeam(sport, nzl, Math.min(nzl.level, arg.level - 6))];
    }, [sport]);
    const [from] = useState(() => Math.max(0, STEPS[sport].findIndex((q) => !doneSteps(sport).includes(q[0]))));
    const base = { sport, home, away, human: 0 as const, difficulty: 'facil' as const, female: sport === 'hockey', debut: true, onSkip: otra ? undefined : onSkip, quitNote: otra ? 'Lo podés volver a jugar cuando quieras.' : 'Podés seguir después desde esta parte, o saltearlo.' };
    return lecciones ? <MatchScreen key="lecciones" {...base} guide first={from} seconds={600} seed={22} practice="Tutorial" drill="cancha" onEnd={() => { olvidarVistas(sport); onPartido(); }} onQuit={onQuit} />
        : <MatchScreen key="partido" {...base} seconds={180} seed={1987} title="Partido tutorial" onEnd={onDone} onQuit={onQuit} />;
}

export function Pasos({ modo }: { modo: Pick<Modo, 'steps'> }) { return <ol className={b.steps}>{modo.steps.map((q) => <li key={q}>{q}</li>)}</ol>; }
/** Qué tiene el juego, de a un modo. Sale al terminar el partido tutorial. */
export function Recorrido({ sport, art, onDone }: { sport: Sport; art: (id: Modo['id']) => ReactNode; onDone: () => void }) {
    const l = PORTADA.map((id) => MODOS[sport].find((q) => q.id === id)).filter((q) => q !== undefined), [i, setI] = useState(0), q = l[i], last = i === l.length - 1;
    return <Paginas title="Qué tiene el juego" n={i} of={l.length} side={<><span className={b.art} aria-hidden="true">{art(q.id)}</span><h3>{q.title}</h3><p>{q.what}</p></>} foot={<>
        {i > 0 && <button type="button" className={s.alt} onClick={() => setI(i - 1)}>Anterior</button>}
        <button type="button" className={s.go} onClick={() => (last ? onDone() : setI(i + 1))}>{last ? 'Ir al menú' : 'Siguiente'}</button></>}>
        <Pasos modo={q} /></Paginas>;
}
