/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { ACCIONES, cambiar, guardarTeclas, misTeclas, rotuloDe, sirve, teclaDe, type Accion } from './teclas';
import { Kbd } from './Kbd';
import t from './teclas.module.css';

/** Cada acción con su tecla: se toca, se aprieta la nueva y listo. Va en el tutorial y en los ajustes del partido. */
export default function CambiarTeclas({ sport, onChange }: { sport: Sport; onChange?: () => void }) {
    const [q, setQ] = useState(() => misTeclas(sport)), [pide, setPide] = useState<Accion | null>(null), [dice, setDice] = useState('');
    const nombre = (a: Accion) => ACCIONES[sport].find(([id]) => id === a)![1];
    const poner = (n: typeof q) => { guardarTeclas(sport, n); setQ(n); onChange?.(); };
    const oye = useRef<(e: KeyboardEvent) => void>(() => {});
    useEffect(() => {
        oye.current = (e) => {
            if (!pide || e.repeat) return;
            if (e.code === 'Escape') { setPide(null); setDice(''); return; }
            if (!sirve(e.code)) { setDice('Esa la usa el navegador. Probá con otra.'); return; }
            const x = cambiar(sport, q, pide, [e.code, rotuloDe(e.code, e.key)]); poner(x.cambios); setPide(null);
            setDice(x.otra ? `Se cambiaron entre ellas. ${nombre(x.otra)}: ${teclaDe(x.cambios, x.otra)[1]}` : 'Guardada.');
        };
    });
    // Mientras se espera una tecla, no le llega a nadie más: ni al partido, ni a la ventana, ni al botón marcado.
    useEffect(() => {
        if (!pide) return; const baja = (e: KeyboardEvent) => { e.preventDefault(); e.stopImmediatePropagation(); oye.current(e); }, sube = (e: KeyboardEvent) => { e.preventDefault(); e.stopImmediatePropagation(); }, fuera = () => setPide(null);
        addEventListener('keydown', baja, true); addEventListener('keyup', sube, true); addEventListener('blur', fuera);
        return () => { removeEventListener('keydown', baja, true); removeEventListener('blur', fuera); /* El soltar de esa misma tecla llega después. */ setTimeout(() => removeEventListener('keyup', sube, true), 250); };
    }, [pide]);
    return <div className={t.todo}>
        <p role="status" data-pide={!!pide || undefined}>{pide && !dice ? 'Apretá la tecla nueva. Con Esc queda como está.' : dice || 'Tocá una acción y apretá la tecla que quieras.'}</p>
        <ul>{ACCIONES[sport].map(([a, n]) => <li key={a}><button type="button" aria-pressed={pide === a} onClick={() => { setDice(''); setPide(pide === a ? null : a); }}><span>{n}</span>{pide === a ? <i>Apretá una tecla</i> : <Kbd>{teclaDe(q, a)[1]}</Kbd>}</button></li>)}</ul>
        <button type="button" className={t.volver} disabled={!Object.keys(q).length} onClick={() => { poner({}); setPide(null); setDice('Volvieron las de fábrica.'); }}>Volver a las de fábrica</button>
    </div>;
}
