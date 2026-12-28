/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
/* El almanaque del club: cada partido en su día, el detalle al costado y el tiempo que pasa solo hasta donde quieras. */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { STARTERS } from '@/features/primera/data/model';
import { antes, fechas, mes, pasarHasta, pendiente, semana, type Fecha, type Paso } from '@/features/primera/season/calendario';
import { clubOf, type Career } from '@/features/primera/season/club';
import { Arrow } from './menu';
import { Crest, TeamName } from './ui';
import s from './game.module.css';
import g from './calendario.module.css';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], COMO = { G: 'Ganaste', E: 'Empataste', P: 'Perdiste' };
const FRENO = { jefatura: 'Paramos porque la jefatura quiere hablar con vos.', promesa: 'Paramos porque a uno le prometiste partidos y quedan pocos.', decision: 'Paramos porque hay algo para decidir.', mail: 'Paramos porque te llegó un mail por un jugador que seguís.', titulo: 'Paramos porque hay algo para festejar.', plantel: 'Paramos porque falta un titular y nadie del banco lo reemplaza.', etapa: 'Terminó la primera etapa y empieza otro torneo.', fin: 'Terminó la temporada.' };
/** Cómo fue el tiempo que pasó, en una línea. */
export function resumen(p: Paso): string {
    const l = [p.pg && `${p.pg} ${p.pg === 1 ? 'ganado' : 'ganados'}`, p.pe && `${p.pe} ${p.pe === 1 ? 'empatado' : 'empatados'}`, p.pp && `${p.pp} ${p.pp === 1 ? 'perdido' : 'perdidos'}`].filter(Boolean).join(', ');
    if (!p.n && p.freno === 'decision') return 'Tenés algo para decidir antes de la próxima fecha.';
    return [p.n === 1 ? `Se jugó un partido y lo ${p.pg ? 'ganaste' : p.pe ? 'empataste' : 'perdiste'}.` : p.n ? `Se jugaron ${p.n} partidos: ${l}.` : '', p.freno ? FRENO[p.freno] : ''].filter(Boolean).join(' ') || 'No tenías partidos esos días.';
}

const mesDe = (f: Fecha) => f.dia.y * 12 + f.dia.m - 1;
export default function Calendario({ c, aviso, onTeam, onPasar }: { c: Career; /** Cómo fue el tiempo que se acaba de pasar. */ aviso?: string | null; onTeam: (id: string) => void; onPasar: (p: Paso) => void }) {
    const l = useMemo(() => [...antes(c), ...fechas(c)], [c]), hoy = l.find((f) => f.estado === 'hoy') ?? l.at(-1), grilla = useRef<HTMLDivElement>(null);
    /** El día elegido y el mes a la vista. Vacíos, siguen a la próxima fecha. */
    const [on, setOn] = useState<number | null>(null), [at, setAt] = useState<number | null>(null), sel = l.find((f) => f.i === on) ?? hoy, ym = at ?? (sel ? mesDe(sel) : 0), cual = sel?.i;
    // El día elegido queda siempre a la vista, y con el teclado el foco lo sigue.
    useEffect(() => {
        const q = grilla.current, b = q?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (!q || !b) return;
        if (q.contains(document.activeElement)) b.focus({ preventScroll: true });
        q.scrollTop = b.offsetTop - (q.clientHeight - b.offsetHeight) / 2;
    }, [cual, ym]);
    if (!sel || !hoy) return <p className={s.empty}>Todavía no hay fechas.</p>;
    const y = Math.floor(ym / 12), m = (ym % 12) + 1, de = new Map(l.filter((f) => mesDe(f) === ym).map((f) => [f.dia.d, f])), falta = !c.closed && pendiente(c);
    const club = (f: Fecha) => clubOf(c, f.rival!), ir = (f: Fecha) => { setOn(f.i); setAt(null); };
    const dice = (f: Fecha) => `${f.torneo}. ${f.rival ? `${f.local === undefined ? 'Con' : f.local ? 'De local con' : 'De visitante con'} ${club(f).name}${f.como ? `. ${COMO[f.como]} ${f.my}-${f.his}` : ''}` : f.libre === 'definir' ? 'A definir' : f.libre === 'perdido' ? 'Sin anotar' : 'Libre'}`;
    const mover = (n: number) => { const v = ym + n, q = mesDe(hoy) === v ? hoy : l.find((f) => mesDe(f) === v); if (q) ir(q); else setAt(v); };
    /** Las flechas van de fecha en fecha; arriba y abajo, al mismo día de otra semana. */
    const tecla = (e: KeyboardEvent) => {
        const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!by) return; e.preventDefault();
        const w = semana(sel.dia), mismo = e.key === 'ArrowUp' || e.key === 'ArrowDown'; let k = l.indexOf(sel) + by; while (mismo && l[k] && semana(l[k].dia) !== w) k += by;
        if (l[k]) ir(l[k]);
    };
    const pasar = (hasta: number) => { const p = pasarHasta(c, hasta, STARTERS[c.sport]); setOn(null); setAt(null); onPasar(p); };
    const topes = l.map(mesDe), titulo = `${MESES[m - 1]} ${y}`, casillas = mes(y, m), /** El aviso se va al mirar otro día. */ dicho = on === null && at === null ? aviso : null;
    // Las semanas sin fechas ocupan menos: así el mes entra entero en un celular acostado.
    const filas = Array.from({ length: casillas.length / 7 }, (_, w) => (casillas.slice(w * 7, w * 7 + 7).some((d) => d && de.has(d)) ? 'minmax(var(--fila), 5fr)' : 'minmax(var(--vacia), 2fr)')).join(' ');
    return <div className={g.cal}>
            <header className={g.mes}><button type="button" aria-label="Mes anterior" disabled={ym <= Math.min(...topes)} onClick={() => mover(-1)}><Arrow back /></button><h3 aria-live="polite">{titulo}</h3><button type="button" aria-label="Mes siguiente" disabled={ym >= Math.max(...topes)} onClick={() => mover(1)}><Arrow /></button></header>
            <div ref={grilla} className={g.grilla} style={{ gridTemplateRows: `auto ${filas}` }} role="group" aria-label={titulo} data-copas={l.some((f) => semana(f.dia) === 2) || undefined} onKeyDown={tecla}>
                {DIAS.map((d) => <abbr key={d} title={d}>{d.slice(0, 3)}</abbr>)}
                {casillas.map((d, i) => {
                    const f = d ? de.get(d) : undefined; if (!f) return <span key={i}>{d && <small>{d}</small>}</span>;
                    return <button key={i} type="button" data-como={f.como} aria-current={f.estado === 'hoy' ? 'date' : undefined} aria-pressed={f.i === sel.i} tabIndex={f.i === sel.i || mesDe(sel) !== ym ? 0 : -1} aria-label={`${d} de ${MESES[m - 1].toLowerCase()}${f.estado === 'hoy' ? ', próxima fecha' : ''}. ${dice(f)}`} onClick={() => ir(f)}>
                        <small>{d}</small>{f.como ? <b>{f.my}-{f.his}</b> : f.rival ? <Crest id={f.rival} name={club(f).name} kit={club(f).kit} size={26} /> : <u aria-hidden="true">{f.libre === 'definir' ? '?' : '–'}</u>}
                    </button>;
                })}
            </div>
        <article className={g.dia}>
            {/* Cómo salió se ve en el mes, con los colores: acá queda dicho para el que no lo ve. */}
            <p className={s.sr} role="status">{dicho}</p>
            <div aria-live="polite">
                <p>{DIAS[semana(sel.dia)]} {sel.dia.d} de {MESES[sel.dia.m - 1].toLowerCase()}</p>
                {sel.rival ? <div className={g.rival}><Crest id={sel.rival} name={club(sel).name} kit={club(sel).kit} size={44} /><span><strong><TeamName onClick={() => onTeam(sel.rival!)}>{club(sel).name}</TeamName></strong>{sel.local !== undefined && <small>{sel.local ? 'De local' : 'De visitante'}</small>}</span></div>
                    : <strong>{sel.libre === 'definir' ? 'El rival se define más adelante.' : sel.libre === 'perdido' ? 'Esta partida es de antes y no quedó anotado cómo salió.' : 'Tu club no juega ese día.'}</strong>}
                <p className={g.torneo}>{sel.torneo}</p>
            </div>
            {sel.como ? <p className={g.salio} data-como={sel.como}>{sel.my}-{sel.his}<small>{COMO[sel.como]}</small></p>
                : !c.closed && sel.estado !== 'jugada' && <button type="button" className={s.go} onClick={() => pasar(sel.i)}>{falta ? 'Ir a decidir' : 'Simular hasta acá'}</button>}
        </article>
    </div>;
}
