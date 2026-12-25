'use client';

import { useIdioma } from '@/idiomas/IdiomaProvider';
import { esIdioma, IDIOMAS, NOMBRES, type Idioma } from '@/idiomas/idiomas';
import styles from './SelectorIdioma.module.css';

const ETIQUETA: Readonly<Record<Idioma, string>> = {
    es: 'Idioma',
    en: 'Language',
    pt: 'Idioma',
    fr: 'Langue',
    it: 'Lingua',
};

/** Elegir el idioma del sitio. `cabecera` muestra sólo el código (ES, EN…); `menu` y `pie`, el nombre. */
export default function SelectorIdioma({ variante }: { variante: 'cabecera' | 'menu' | 'pie' }) {
    const { idioma, elegir } = useIdioma();
    return (
        // Los idiomas se nombran a sí mismos: esta lista no pasa por el traductor.
        <label className={`${styles.selector} ${styles[variante]}`} data-idioma-propio="">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18" />
                <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18Z" />
            </svg>
            {variante === 'cabecera'
                ? <span aria-hidden="true">{idioma.toUpperCase()}</span>
                : <span className={styles.nombre}>{ETIQUETA[idioma]}</span>}
            <select
                aria-label={ETIQUETA[idioma]}
                value={idioma}
                onChange={(e) => { if (esIdioma(e.target.value)) elegir(e.target.value); }}
            >
                {IDIOMAS.map((i) => <option key={i} value={i} lang={i}>{NOMBRES[i]}</option>)}
            </select>
        </label>
    );
}
