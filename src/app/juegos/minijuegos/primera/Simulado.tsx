/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { pasar } from './paso';
import { Pelota, Planteles } from './Puntuaciones';
import type { Fila, Lado, Simulado as Datos, Uno, Varios } from './simulados';
import { tantos, type Tanto } from './tantos';
import { BigCrest, Crest, useBack } from './ui';
import s from './game.module.css';
import m from './simulado.module.css';

/** Lo que tardan los escudos en llegar, lo que dura el reloj y cuánto se separan dos tantos seguidos, en milisegundos. */
const ENTRA = 850, CORRE = 3300, CORTO = 1700, ENTRE = 120, VISTAS = 6;
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** El resultado de lo que se simuló. Un toque la completa y otro sigue. La partida ya está guardada: cerrarla antes no pierde nada. */
export default function Simulado({ q, onClose }: { q: Datos; onClose: () => void }) { return 'filas' in q ? <Resumen q={q} onClose={onClose} /> : <Partido q={q} onClose={onClose} />; }

function Marco({ foto, fin, onFin, onClose, children, dicho, otro }: { foto: CSSProperties; /** Ya se ve todo. */ fin: boolean; onFin: () => void; onClose: () => void; /** El resultado, para el lector de pantalla. */ dicho: string; /** Otro botón, cuando ya se ve todo. */ otro?: ReactNode; children: ReactNode }) {
    const go = useRef<HTMLButtonElement>(null), desde = useRef(Infinity), cerrar = () => pasar(onClose, true);
    useBack(cerrar);
    // Lo que acaba de aparecer no se pasa con un toque que venía de antes: ni el de «Simular» ni el que la completó.
    useEffect(() => { desde.current = performance.now(); go.current?.focus({ preventScroll: true }); }, [fin]);
    const toque = () => { if (performance.now() - desde.current < 450) return; if (fin) cerrar(); else onFin(); };
    // `data-franja`: el paso de una pantalla a otra no le da por hecha la entrada.
    return <section className={m.page} data-franja data-fin={fin || undefined} aria-label="Resultado" onClick={toque}>
        <div className={m.foto} style={foto} aria-hidden="true" />
        {children}
        <p className={s.sr} role="status">{fin && dicho}</p>
        <div className={m.pie}><button ref={go} type="button" className={`${fin ? s.go : s.alt} ${m.go}`}>{fin ? 'Seguir' : 'Saltear'}</button>{fin && otro}</div>
    </section>;
}

function Partido({ q, onClose }: { q: Uno; onClose: () => void }) {
    const [puntos, setPuntos] = useState<ReturnType<NonNullable<Uno['puntos']>> | null>(null);
    const [plan] = useState(() => armar(q)), [fin, setFin] = useState(false), [n, setN] = useState(0), ya = fin || plan.quieto, reloj = useRef<HTMLElement>(null), caras = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)] as const, { l, cuando, total } = plan;
    useEffect(() => {
        if (fin) return;
        if (plan.quieto) { const t = setTimeout(() => setFin(true), 0); return () => clearTimeout(t); }
        const t0 = performance.now() + ENTRA; let id = 0, van = 0;
        const paso = (t: number) => {
            const x = t - t0; let k = van; while (k < cuando.length && cuando[k] <= x) k++;
            if (reloj.current) reloj.current.textContent = `${Math.round(Math.min(1, Math.max(0, x / total)) * q.largo)}'`;
            if (k !== van) { van = k; setN(k); }
            if (x >= total + 450) setFin(true); else id = requestAnimationFrame(paso);
        };
        id = requestAnimationFrame(paso); return () => cancelAnimationFrame(id);
    }, [fin, plan, cuando, total, q.largo]);
    // El que anotó se mueve apenas.
    const [cara0, cara1] = caras;
    useEffect(() => { if (n && !fin) (l![n - 1].side ? cara1 : cara0).current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .3, 1)' }); }, [n, fin, l, cara0, cara1]);
    const van = ([0, 1] as const).map((k) => (ya ? (k ? q.r.as : q.r.hs) : (l ?? []).slice(0, n).reduce((v, t) => v + (t.side === k ? t.pts : 0), 0))), ultimo = !ya && n ? l![n - 1] : null;
    const gana = q.gana ?? (q.r.hs > q.r.as ? 0 : q.r.hs < q.r.as ? 1 : null), como = gana === null ? 'E' : q.mio === undefined ? undefined : gana === q.mio ? 'G' : 'P', parejo = gana !== null && q.r.hs === q.r.as;
    const final = como === 'G' ? 'Ganaste' : como === 'P' ? 'Perdiste' : q.mio === undefined ? (gana === null ? 'Empate' : `Ganó ${[q.h, q.a][gana].name}`) : 'Empataste';
    const my = q.mio ? q.r.as : q.r.hs, his = q.mio ? q.r.hs : q.r.as, datos = [...(parejo ? ['Se definió en el desempate'] : []), ...q.datos].slice(0, 2);
    const equipo = (k: 0 | 1, e: Lado) => <div className={m.lado} data-de={k}>
        <div ref={caras[k]} className={m.cara}><BigCrest id={e.id} name={e.name} kit={e.kit} /></div><strong>{e.name}</strong>
        {ya ? <p className={m.linea} data-final>{autores(q, k).map((t) => <span key={t}>{t}</span>)}</p> : ultimo?.side === k && <p key={n} className={m.linea}><b>{ultimo.kind}</b>{ultimo.who && <span translate="no">{ultimo.who}</span>}</p>}
    </div>;
    if (puntos) return <div className={m.puntos}><div className={m.hoja} role="dialog" aria-label="Puntuaciones"><Planteles sport={q.sport} todas={puntos} gano={gana ?? -1} home={q.h} away={q.a} propio={q.mio ?? -1} onBack={() => setPuntos(null)} /></div></div>;
    return <Marco otro={q.puntos && <button type="button" className={`${s.alt} ${m.go}`} onClick={(e) => { e.stopPropagation(); setFin(true); setPuntos(q.puntos!()); }}><Pelota sport={q.sport} />Puntuaciones</button>} foto={q.foto} fin={ya} onFin={() => setFin(true)} onClose={onClose} dicho={fin ? (q.mio === undefined ? `${final}. ${q.r.hs}-${q.r.as}.` : `${final} ${my}-${his} con ${[q.a, q.h][q.mio].name}.`) : ''}>
        <p className={m.titulo}>{q.titulo}</p>
        <div className={m.cancha}>
            {equipo(0, q.h)}
            <div className={m.centro}>
                <p className={m.tanteador} aria-hidden={!ya || undefined} translate="no">{!l && !ya ? <i>–</i> : <><b key={`h${van[0]}`}>{van[0]}</b><i>-</i><b key={`a${van[1]}`}>{van[1]}</b></>}</p>
                {ya ? <h2 className={m.final} data-como={como}>{final}</h2> : <span className={m.reloj} aria-hidden="true"><i ref={reloj} translate="no">0&apos;</i></span>}
            </div>
            {equipo(1, q.a)}
        </div>
        <div className={m.datos}>{ya && datos.map((t, i) => <p key={t} style={{ '--i': i } as CSSProperties}>{t}</p>)}</div>
    </Marco>;
}
/** Cuándo cae cada tanto. Los que caen juntos se separan un poco, así se leen. */
function armar(q: Uno): { l: Tanto[] | null; cuando: number[]; total: number; quieto: boolean } {
    const l = tantos(q.sport, q.r, q.largo, q.valor), corre = l?.length ? CORRE : CORTO; let ultimo = -ENTRE;
    const cuando = (l ?? []).map((t) => (ultimo = Math.max(ultimo + ENTRE, (t.min / q.largo) * corre)));
    return { l, cuando, total: Math.max(corre, ultimo + 200), quieto: quieto() };
}
/** Los que hicieron los tries o los goles, si quedó anotado: tres, y cuántos más. */
function autores(q: Uno, k: 0 | 1): string[] {
    const l = (q.r.sc?.[k] ?? []).filter((x) => x[2] > 0).sort((a, b) => b[2] - a[2]).map(([, name, n]) => (n > 1 ? `${name} (${n})` : name));
    return l.length > 3 ? [...l.slice(0, 2), `y ${l.length - 2} más`] : l;
}

function Resumen({ q, onClose }: { q: Varios; onClose: () => void }) {
    const [ya] = useState(quieto), [fin, setFin] = useState(ya), l = q.filas.slice(-VISTAS), antes = q.filas.length - l.length;
    useEffect(() => { if (fin) return; const t = setTimeout(() => setFin(true), 500 + l.length * 260 + 300); return () => clearTimeout(t); }, [fin, l.length]);
    const COMO = { G: 'Ganaste', E: 'Empataste', P: 'Perdiste' }, fila = (f: Fila) => f.lados.map((e, k) => <span key={e.id} className={m.club} data-de={k}><Crest id={e.id} name={e.name} kit={e.kit} size={38} /><span>{e.name}</span></span>);
    return <Marco foto={q.foto} fin={fin} onFin={() => setFin(true)} onClose={onClose} dicho={`${q.titulo}. ${q.bajada ?? ''}`}>
        <h2 className={m.titulo} data-grande>{q.titulo}</h2>
        <ul className={m.filas} data-dos={l[0]?.lados.length === 2 || undefined} data-pocas={l.length < 4 || undefined}>{l.map((f, i) => { const [a, b] = fila(f); return <li key={i} style={{ '--i': i } as CSSProperties} data-como={f.como}>{a}<b translate="no">{f.marcador}</b>{f.como && <span className={s.sr}>{COMO[f.como]}</span>}{b}</li>; })}</ul>
        <div className={m.datos}>{fin && [q.bajada, antes > 0 ? `y ${antes} más` : ''].map((t, i) => t && <p key={t} style={{ '--i': i } as CSSProperties}>{t}</p>)}</div>
    </Marco>;
}
