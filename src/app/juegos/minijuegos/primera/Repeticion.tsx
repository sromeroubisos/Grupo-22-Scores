/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { segundos, VISTAS, type Repe } from './cinta';
import { SIDEWAYS } from './entrada';
import r from './repeticion.module.css';

/** Lo que salta la barra con las flechas y con el joystick, en cuadros: medio segundo. */
const SALTO = 15;
const hora = (cuadro: number) => `0:${String(Math.floor(segundos(cuadro + 1))).padStart(2, '0')}`;

/** Los controles de la repetición. La imagen la dibuja la pantalla del partido, con lo que se elige acá. */
export default function Repeticion({ q, joystick, onSave, onDone }: { q: Repe; joystick: boolean; /** Pasarla a video, desde donde está. Falta si el dispositivo no puede grabar. */ onSave?: () => void; onDone: () => void }) {
    const caja = useRef<HTMLDivElement>(null), barra = useRef<HTMLInputElement>(null), va = useRef<HTMLSpanElement>(null), fin = q.fin;
    const [e, setE] = useState({ anda: q.anda, lenta: q.lenta, vista: q.vista, termino: q.termino }), sola = q.sola, desde = useRef(0);
    useEffect(() => {
        // Lo que cambia en cada cuadro se escribe directo: React se entera solo de lo que dicen los botones.
        const pinta = () => {
            const b = barra.current!, v = String(Math.round(q.t)), t = hora(q.t);
            if (b.value !== v) b.value = v; b.style.setProperty('--v', `${((q.t / q.fin) * 100).toFixed(2)}%`);
            if (va.current!.textContent !== t) { va.current!.textContent = t; b.setAttribute('aria-valuetext', t); }
            setE((o) => (o.anda === q.anda && o.lenta === q.lenta && o.vista === q.vista && o.termino === q.termino ? o : { anda: q.anda, lenta: q.lenta, vista: q.vista, termino: q.termino }));
        };
        desde.current = performance.now(); q.oye(pinta); caja.current!.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); return () => q.oye(null);
    }, [q]);
    // Con el juego girado se arrastra a mano: el control del navegador mira el otro eje.
    // El que venía apretando cuando anotó no la cierra sin querer.
    const sale = () => { if (!sola || performance.now() - desde.current > 500) onDone(); };
    const girado = () => matchMedia(SIDEWAYS).matches;
    const arrastra = (ev: PointerEvent<HTMLInputElement>) => {
        if (!girado() || !ev.currentTarget.hasPointerCapture(ev.pointerId)) return;
        const c = ev.currentTarget.getBoundingClientRect(); q.lleva(((ev.clientY - c.top - 11) / (c.height - 22)) * fin);
    };
    const flechas = (ev: KeyboardEvent) => {
        const by = ev.key === 'ArrowRight' || ev.key === 'ArrowUp' ? SALTO : ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? -SALTO : 0; if (!by) return;
        ev.preventDefault(); q.lleva(q.t + by);
    };
    return <div ref={caja} className={r.todo} data-panel role="dialog" aria-modal="true" aria-label="Repetición" tabIndex={-1}>
        <h2>Repetición</h2>
        <div className={r.abajo}>
            <div className={r.barra}><button type="button" className={r.atras} aria-label="Tres segundos atrás" onClick={() => q.atras()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6v12l-8-6zM20 6v12l-8-6z" /></svg></button><span ref={va} aria-hidden="true">0:00</span>
                <input ref={barra} type="range" min={0} max={fin} step={joystick ? SALTO : 1} defaultValue={0} aria-label="Adelantar o atrasar la repetición" onKeyDown={flechas} onChange={(ev) => { if (!girado()) q.lleva(Number(ev.target.value)); }}
                    onPointerDown={(ev) => { if (!girado()) return; ev.preventDefault(); ev.currentTarget.setPointerCapture(ev.pointerId); arrastra(ev); }} onPointerMove={arrastra} />
                <span aria-hidden="true">{hora(fin)}</span></div>
            <div className={r.fila}>
                <button type="button" className={sola ? undefined : r.main} data-first={sola ? undefined : ''} onClick={() => q.sigue()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={e.termino ? 'M12 5V1L6 6l6 5V7.500a5.500 5.500 0 1 1-5.500 5.500H4a8 8 0 1 0 8-8z' : e.anda ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} /></svg>{e.termino ? 'Ver de nuevo' : e.anda ? 'Pausar' : 'Seguir'}</button>
                <button type="button" aria-pressed={e.lenta} onClick={() => q.velocidad()}>Cámara lenta</button>
                <button type="button" className={r.camara} onClick={() => q.camara()}><small>Cámara</small><b>{VISTAS.find((v) => v[0] === e.vista)![1]}</b></button>
                {onSave && <button type="button" onClick={onSave}>Guardar video</button>}
                <button type="button" className={sola ? r.main : undefined} data-first={sola ? '' : undefined} onClick={sale}>{sola ? 'Volver al partido' : 'Volver'}</button></div>
        </div>
    </div>;
}
