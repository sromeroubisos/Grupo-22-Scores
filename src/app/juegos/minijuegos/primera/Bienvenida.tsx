'use client';

import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { cartel, letras, tiempos } from './cartel';
import { tr } from './idioma/tr';
import s from './game.module.css';
import w from './bienvenida.module.css';

/** Lo que tarda la pelota en caer y las primeras luces en prenderse, antes de la primera letra. */
const ESPERA = 1350;

/* La guirnalda: tramos colgados de los palos y del borde de arriba. Cada uno: desde, hasta, cuánto cae y cuántas luces. */
type P = [number, number];
const TRAMOS: [P, P, number, number][] = [[[130, 400], [450, 400], 46, 7], [[-30, 130], [130, 66], 34, 3], [[130, 66], [450, 66], 74, 8], [[450, 66], [860, 8], 50, 8], [[860, 8], [1250, 8], 50, 8], [[1250, 8], [1640, 8], 50, 8]];
const COLOR = ['oro', 'rojo', 'verde', 'blanco'] as const, TONO = { oro: '#ffe14d', rojo: '#ff5a45', verde: '#5fd38a', blanco: '#fff6dc' };
const CABLE = TRAMOS.map(([a, b, cae]) => `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + cae * 2} ${b[0]} ${b[1]}`).join('');
const LUCES = TRAMOS.flatMap(([a, b, cae, n]) => Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n, u = 1 - t, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + cae * 2;
    return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]].map((v) => Math.round(v * 10) / 10);
})).map(([x, y], i) => ({ x, y, i, color: COLOR[i % 4] }));

/** Los palos con la guirnalda y la pelota envuelta para regalo. No se vuelve a dibujar con cada letra. */
const Escena = memo(function Escena() {
    return <svg className={w.escena} viewBox="0 0 1600 740" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
        <defs>
            {COLOR.map((c) => <radialGradient key={c} id={`luz-${c}`}><stop offset="0" stopColor={TONO[c]} stopOpacity=".6" /><stop offset="1" stopColor={TONO[c]} stopOpacity="0" /></radialGradient>)}
            <radialGradient id="noche" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(290 660) scale(900 600)"><stop offset="0" stopColor="#2f9a50" stopOpacity=".55" /><stop offset="1" stopColor="#2f9a50" stopOpacity="0" /></radialGradient>
            <linearGradient id="pasto" x2="0" y2="1"><stop stopColor="#22783c" /><stop offset="1" stopColor="#123f21" /></linearGradient>
            <radialGradient id="cuero" cx=".38" cy=".25" r=".85"><stop stopColor="#fffdf4" /><stop offset=".6" stopColor="#efe6d0" /><stop offset="1" stopColor="#b5a887" /></radialGradient>
            <clipPath id="ovalo"><ellipse rx="98" ry="61" /></clipPath>
        </defs>
        <rect width="1600" height="740" fill="url(#noche)" />
        <path d="M0 652Q800 616 1600 652V740H0Z" fill="url(#pasto)" /><path d="M0 700Q800 664 1600 700" fill="none" stroke="#f3f6f1" strokeOpacity=".5" strokeWidth="5" />
        <g fill="#f3f6f1"><rect x="123" y="60" width="14" height="590" rx="7" /><rect x="443" y="60" width="14" height="590" rx="7" /><rect x="130" y="393" width="320" height="13" /></g>
        {[130, 450].map((x) => <g key={x}><rect x={x - 25} y="508" width="50" height="146" rx="10" fill="#1f8a4c" /><rect x={x - 25} y="562" width="50" height="16" fill="#ffe14d" /></g>)}
        <path d={CABLE} fill="none" stroke="#4d6456" strokeWidth="4" />
        {LUCES.map(({ x, y, i, color }) => <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M-7 4H7C13 16 8 28 0 34C-8 28 -13 16 -7 4Z" fill="#33473b" /><rect x="-6" y="-3" width="12" height="9" rx="2" fill="#6d8576" />
            <g className={w.luz} style={{ '--i': i } as CSSProperties}><circle cy="18" r="46" fill={`url(#luz-${color})`} /><path d="M-7 4H7C13 16 8 28 0 34C-8 28 -13 16 -7 4Z" fill={TONO[color]} /></g>
        </g>)}
        <ellipse className={w.sombra} cx="290" cy="676" rx="92" ry="13" fill="#06120a" fillOpacity=".6" />
        <g transform="translate(290 612)"><g className={w.cae}><g className={w.gira}>
            <g clipPath="url(#ovalo)">
                <ellipse rx="98" ry="61" fill="url(#cuero)" />
                <path d="M-98 -4Q0 -34 98 -4M-98 6Q0 44 98 6" fill="none" stroke="#a3946f" strokeWidth="2.5" />
                <path d="M-100 -11Q0 -20 100 -11V11Q0 20 -100 11Z" fill="#d8392b" /><path d="M-15 -64Q-24 0 -15 64H15Q24 0 15 -64Z" fill="#d8392b" /><path d="M-15 -64Q-24 0 -15 64M15 -64Q24 0 15 64" fill="none" stroke="#a82418" strokeWidth="2.5" />
            </g>
            <g className={w.mono}><path d="M-4 -58Q-30 -40 -44 -16L-30 -19L-24 -6Q-10 -34 2 -54ZM4 -58Q30 -40 44 -16L30 -19L24 -6Q10 -34 -2 -54Z" fill="#b92c20" /><path d="M0 -60C-22 -104 -70 -100 -64 -74C-60 -54 -24 -52 0 -60ZM0 -60C22 -104 70 -100 64 -74C60 -54 24 -52 0 -60Z" fill="#ef4c3c" /><path d="M-8 -63C-24 -84 -50 -86 -48 -74C-46 -64 -26 -60 -8 -63ZM8 -63C24 -84 50 -86 48 -74C46 -64 26 -60 8 -63Z" fill="#a82418" /><rect x="-12" y="-73" width="24" height="24" rx="8" fill="#ff6a58" /></g>
        </g></g></g>
    </svg>;
});

interface Pieza { texto: string; /** Cuántas letras van antes. */ desde: number; href?: string }
function armar() {
    const c = cartel(new Date()); let van = 0;
    // Se traduce antes de escribirlo: letra por letra ya no se reconoce.
    const pieza = (dato: string, href?: string): Pieza => { const texto = tr(dato), p = { texto, desde: van, href }; van += texto.length; return p; };
    const saludo = c.saludo ? pieza(c.saludo) : null, titulo = pieza(c.titulo), parrafos = c.parrafos.map((p) => p.map((t) => pieza(letras(t), typeof t === 'string' ? undefined : t.href)));
    return { saludo, titulo, parrafos, sale: tiempos([...(saludo ? [saludo.texto] : []), titulo.texto, ...parrafos.map((p) => p.map((q) => q.texto).join(''))]) };
}

/** Un trozo a medio escribir. Lo que falta ya ocupa su lugar: los renglones no saltan mientras se escribe. */
function Escrito({ p: { texto, desde }, n }: { p: Pieza; n: number }) {
    const k = Math.max(0, Math.min(texto.length, n - desde));
    return <>{texto.slice(0, k)}{n >= desde && k < texto.length && <span className={w.cursor} />}{k < texto.length && <span className={w.falta}>{texto.slice(k)}</span>}</>;
}
/** El lector de pantalla recibe la frase entera, no letra por letra. */
const Leido = ({ p, n }: { p: Pieza; n: number }) => <><span className={s.sr}>{p.texto}</span><span aria-hidden="true"><Escrito p={p} n={n} /></span></>;

/** Da la bienvenida a la beta. Se escribe solo; con un toque aparece entero. */
export default function Bienvenida({ onSeguir }: { onSeguir: () => void }) {
    const [{ saludo, titulo, parrafos, sale }] = useState(armar), total = sale.length;
    const [n, setN] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? total : 0)), listo = n >= total, apurado = useRef(0);
    useEffect(() => {
        if (listo) return;
        let raf = 0, antes = 0, t = -ESPERA, k = 0;
        // Con la pestaña tapada el reloj no corre: al volver sigue desde donde estaba.
        const paso = (ahora: number) => { t += antes ? Math.min(ahora - antes, 100) : 0; antes = ahora; while (k < total && sale[k] <= t) k++; setN((q) => Math.max(q, k)); raf = requestAnimationFrame(paso); };
        raf = requestAnimationFrame(paso);
        return () => cancelAnimationFrame(raf);
    }, [listo, sale, total]);
    // También si terminó sola: el que iba a tocar «Mostrar todo» no se la saltea sin leerla.
    useEffect(() => { if (listo) apurado.current = performance.now(); }, [listo]);
    const todo = () => { if (!listo) setN(total); };
    // El que toca dos veces seguidas quería ver el texto, no pasarlo.
    const seguir = () => { if (listo && performance.now() - apurado.current > 500) onSeguir(); };
    return <section className={w.cartel} onClick={todo}>
        <Escena />
        <div className={w.texto}>
            <h2>{saludo && <strong><Leido p={saludo} n={n} /> </strong>}<span data-solo={!saludo || undefined}><Leido p={titulo} n={n} /></span></h2>
            {parrafos.map((l, i) => <p key={i}>{l.map((p) => (p.href ? <a key={p.desde} href={p.href} target="_blank" rel="noopener noreferrer" aria-label={`Instagram de Salida de 22: ${p.texto}`} tabIndex={listo ? undefined : -1} onClick={(e) => { /* A medio escribir, un toque la completa: no abre el enlace. */ if (!listo) e.preventDefault(); }}><Escrito p={p} n={n} /></a> : <Leido key={p.desde} p={p} n={n} />))}</p>)}
            <button type="button" className={listo ? s.go : s.alt} onClick={seguir}>{tr(listo ? 'Empezar' : 'Mostrar todo')}</button>
        </div>
    </section>;
}
