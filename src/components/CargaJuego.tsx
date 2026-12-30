import s from './CargaJuego.module.css';

const ESCUDO = 'M100 6 C128 20 158 25 184 24 V104 C184 154 148 184 100 206 C52 184 16 154 16 104 V24 C42 25 72 20 100 6 Z';

/** Lo que se ve de Primera hasta que el juego está listo. Es HTML y CSS: anda desde el primer cuadro, antes de que baje el juego. */
export default function CargaJuego({ nombre }: { nombre: string }) {
    const hockey = nombre.endsWith('Hockey'), [primera, deporte] = nombre.split(' ');
    return (
        <div className={s.carga} data-deporte={hockey ? 'hockey' : 'rugby'} aria-hidden="true" translate="no">
            <svg className={s.escudo} viewBox="0 0 200 212">
                <defs>
                    <clipPath id="carga-borde"><path d={ESCUDO} /></clipPath>
                    <linearGradient id="carga-fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--claro)" /><stop offset="1" stopColor="var(--oscuro)" /></linearGradient>
                </defs>
                <g clipPath="url(#carga-borde)">
                    <rect width="200" height="212" fill="url(#carga-fondo)" />
                    <path d="M0 150 H200 V212 H0 Z" fill="#000" opacity=".2" />
                    <path d="M0 166 H200 M0 184 H200" stroke="#fff" strokeWidth="2" opacity=".22" />
                    {hockey ? <>
                        <path d="M48 150 V72 H152 V150" fill="rgba(255,255,255,.1)" stroke="#fff" strokeWidth="7" strokeLinejoin="round" />
                        <path d="M65 78 V150 M82 78 V150 M100 78 V150 M118 78 V150 M135 78 V150 M52 92 H148 M52 110 H148 M52 128 H148" stroke="#fff" strokeWidth="1.5" opacity=".4" />
                        <g className={s.bocha}><circle cx="100" cy="118" r="10" fill="#ffe14d" stroke="#14201b" strokeWidth="2.5" /></g>
                        <g className={s.palo}><path d="M150 84 L112 170 C106 184 88 184 85 171" fill="none" stroke="#14201b" strokeWidth="13" strokeLinecap="round" /><path d="M150 84 L112 170 C106 184 88 184 85 171" fill="none" stroke="#ffe14d" strokeWidth="8" strokeLinecap="round" /></g>
                    </> : <>
                        <path d="M66 152 V34 M134 152 V34 M66 100 H134" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
                        <g className={s.vuelo}><g className={s.giro}>
                            <ellipse cx="100" cy="66" rx="25" ry="15.5" fill="#ffe14d" stroke="#14201b" strokeWidth="3" />
                            <path d="M88 66 H112 M93 62 V70 M100 62 V70 M107 62 V70" stroke="#14201b" strokeWidth="2.6" strokeLinecap="round" />
                        </g></g>
                    </>}
                    <rect className={s.brillo} x="-90" y="-20" width="46" height="260" fill="#fff" opacity=".2" />
                </g>
                <path d={ESCUDO} fill="none" stroke="#14201b" strokeWidth="12" strokeLinejoin="round" />
                <path d={ESCUDO} fill="none" stroke="#ffe14d" strokeWidth="6" strokeLinejoin="round" />
            </svg>
            <p className={s.nombre}>{primera} <b>{deporte}</b></p>
            <i className={s.barra} />
        </div>
    );
}
