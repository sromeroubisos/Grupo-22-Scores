/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { armar, modelo, reposo, suelto, tocado, type Fuente, type Reposo } from '@/features/primera/match/mapas';
import { CAMBIO, configurado, configurar, elegirDibujos, guardarLectura, leer, losDibujos, todos, type Dibujos } from './joystick';
import { Sheet } from './menu';
import { Kbd } from './Kbd';
import ProbarJoystick from './ProbarJoystick';
import { Radio } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import b from './botones.module.css';

/** Qué se pide, en orden: los cuatro ejes de los sticks y después los botones, con su número estándar. */
const PASOS: [que: string, boton: number, xbox?: string, ps?: string][] = [
    ['Stick izquierdo a la derecha', -1], ['Stick izquierdo hacia abajo', -1], ['Stick derecho a la derecha', -1], ['Stick derecho hacia abajo', -1],
    ['Botón de abajo', 0, 'A', '✕'], ['Botón de la derecha', 1, 'B', '○'], ['Botón de la izquierda', 2, 'X', '□'], ['Botón de arriba', 3, 'Y', '△'],
    ['Botón de arriba, a la izquierda', 4, 'LB', 'L1'], ['Botón de arriba, a la derecha', 5, 'RB', 'R1'], ['Gatillo izquierdo', 6, 'LT', 'L2'], ['Gatillo derecho', 7, 'RT', 'R2'],
    ['Botón chico de la izquierda', 8, 'Select', 'Share'], ['Botón chico de la derecha', 9, 'Start', 'Options'],
];
interface Hecho { n: number; r: Reposo | null; sticks: (Fuente | null)[]; botones: Partial<Record<number, Fuente>>; libre: boolean }
const cero = (): Hecho => ({ n: 0, r: null, sticks: [], botones: {}, libre: false });

function Pasos({ index, onClose }: { index: number; onClose: () => void }) {
    const [n, setN] = useState(0), h = useRef<Hecho>(cero());
    const avanzar = (f: Fuente | null) => {
        const q = h.current, g = todos().find((p) => p.index === index); if (!g || q.n >= PASOS.length) return;
        const boton = PASOS[q.n][1]; if (boton < 0) q.sticks.push(f); else if (f) q.botones[boton] = f;
        q.n++; q.libre = false; setN(q.n);
        if (q.n === PASOS.length) { guardarLectura(g.id, armar(g, q.r ?? reposo(g), q.sticks, q.botones)); configurar(false); }
    };
    const seguir = useRef(avanzar); useEffect(() => { seguir.current = avanzar; });
    useEffect(() => {
        configurar(true); let raf = 0; const nace = performance.now();
        const loop = () => {
            raf = requestAnimationFrame(loop);
            const q = h.current, g = todos().find((p) => p.index === index); if (!g || q.n >= PASOS.length) return;
            // El reposo se toma con todo suelto y pasado un instante: recién ahí los gatillos dicen dónde descansan.
            if (!q.r) { if (performance.now() - nace > 400 && !g.buttons.some((p) => p.pressed)) q.r = reposo(g); return; }
            if (!q.libre) { q.libre = suelto(g, q.r); return; }
            const f = tocado(g, q.r, PASOS[q.n][1] < 0, [...q.sticks, ...Object.values(q.botones)].filter((p): p is Fuente => !!p)); if (f) seguir.current(f);
        };
        raf = requestAnimationFrame(loop);
        return () => { cancelAnimationFrame(raf); configurar(false); };
    }, [index]);
    const p = PASOS[n];
    return <Sheet title="Configurar el joystick" onClose={onClose}>
        {p ? <><p className={k.say} role="status">{p[1] < 0 ? 'Mové esto y soltalo' : 'Apretá esto y soltalo'}</p>
            <div className={b.paso}><strong>{p[0]}</strong>{p[2] && <span className={b.keys}><Kbd>{p[2]}</Kbd><Kbd>{p[3]}</Kbd></span>}<small>{`${n + 1} de ${PASOS.length}`}</small></div>
            <div className={k.ask}><button type="button" className={s.alt} onClick={() => avanzar(null)}>No lo tiene</button><button type="button" className={s.alt} disabled={!n} onClick={() => { h.current = cero(); setN(0); }}>Empezar de nuevo</button></div></>
            : <><p className={k.say} role="status">El joystick quedó configurado en este dispositivo.</p><button type="button" autoFocus className={s.go} onClick={onClose}>Listo</button></>}
    </Sheet>;
}

/** Hay uno enchufado que no conocemos: en vez de dejarlo afuera, se ofrece configurarlo. */
export function AvisoJoystick({ raro }: { raro: boolean }) {
    const [ver, setVer] = useState(true), [cual, setCual] = useState<number | null>(null);
    return <>{raro && ver && cual === null && <div className={s.raro} role="status"><span>No conocemos este joystick. Lo configurás en un minuto.</span><button type="button" onClick={() => { setCual(todos()[0]?.index ?? null); }}>Configurar</button><button type="button" onClick={() => setVer(false)}>Ahora no</button></div>}
        {cual !== null && <Pasos index={cual} onClose={() => { setCual(null); setVer(false); }} />}</>;
}

/** Se vuelve a dibujar cuando se enchufa uno, se saca o cambia lo configurado. */
export function useCambio(): number {
    const [n, setN] = useState(0);
    useEffect(() => { const f = () => setN((q) => q + 1), l = ['gamepadconnected', 'gamepaddisconnected', CAMBIO]; for (const e of l) addEventListener(e, f); return () => { for (const e of l) removeEventListener(e, f); }; }, []);
    return n;
}
/** Cuál está enchufado, con qué dibujos se ven los botones y cómo se configura. */
export function ElJoystick({ sport }: { sport: Sport }) {
    useCambio(); const [prueba, setPrueba] = useState(false), [cual, setCual] = useState<number | null>(null), l = todos();
    return <section className={b.mando} aria-label="Joystick">
        {l.length ? l.map((g) => <div key={g.index}><strong>{modelo(g.id)}</strong><span>{configurado(g.id) ? 'Configurado a mano' : leer(g) ? 'Listo para jugar' : 'Falta configurarlo'}</span>
            <button type="button" onClick={() => setCual(g.index)}>Configurar</button>{configurado(g.id) && <button type="button" onClick={() => guardarLectura(g.id, null)}>Volver al de fábrica</button>}</div>)
            : <p>Conectá un joystick de Xbox o de PlayStation y apretá un botón.</p>}
        <Radio label="Dibujos de los botones" value={losDibujos()} onChange={(v) => elegirDibujos(v as Dibujos)} options={[{ id: 'auto', label: 'Según el joystick' }, { id: 'xbox', label: 'Xbox' }, { id: 'ps', label: 'PlayStation' }]} />
        <button type="button" className={s.alt} onClick={() => setPrueba(true)}>Probar los botones</button>
        {prueba && <ProbarJoystick sport={sport} onClose={() => setPrueba(false)} />}
        {cual !== null && <Pasos index={cual} onClose={() => setCual(null)} />}
    </section>;
}
