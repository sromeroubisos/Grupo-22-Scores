'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarPlus, X } from 'lucide-react';
import styles from './BotonCalendario.module.css';

type Props = {
    tipo: 'club' | 'torneo';
    id: string;
    className?: string;
};

/** Suscribe el fixture al calendario del teléfono: si cambia un horario, cambia solo. */
export default function BotonCalendario({ tipo, id, className }: Props) {
    const [abierto, setAbierto] = useState(false);
    const [copiado, setCopiado] = useState<'no' | 'si' | 'error'>('no');
    const boton = useRef<HTMLButtonElement>(null);
    const cerrar = useRef<HTMLButtonElement>(null);
    const caja = useRef<HTMLDivElement>(null);
    const titulo = useId();

    useEffect(() => {
        if (!abierto) return;
        const origen = boton.current;
        cerrar.current?.focus();
        const tecla = (evento: KeyboardEvent) => {
            if (evento.key === 'Escape') setAbierto(false);
            if (evento.key !== 'Tab' || !caja.current) return;
            const focos = caja.current.querySelectorAll<HTMLElement>('a[href], button');
            const primero = focos[0];
            const ultimo = focos[focos.length - 1];
            if (evento.shiftKey && document.activeElement === primero) {
                evento.preventDefault();
                ultimo.focus();
            } else if (!evento.shiftKey && document.activeElement === ultimo) {
                evento.preventDefault();
                primero.focus();
            }
        };
        document.addEventListener('keydown', tecla);
        return () => {
            document.removeEventListener('keydown', tecla);
            origen?.focus();
        };
    }, [abierto]);

    const enlaces = () => {
        const https = `${window.location.origin}/api/calendario/${tipo}/${encodeURIComponent(id)}`;
        const webcal = https.replace(/^https?:/, 'webcal:');
        return {
            https,
            webcal,
            google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
        };
    };

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(enlaces().https);
            setCopiado('si');
        } catch {
            setCopiado('error');
        }
    };

    return (
        <>
            <button
                ref={boton}
                type="button"
                className={className}
                aria-haspopup="dialog"
                onClick={() => {
                    setCopiado('no');
                    setAbierto(true);
                }}
            >
                <CalendarPlus size={16} aria-hidden="true" />
                Agendar
            </button>
            {abierto && createPortal(
                <div className={styles.fondo} onClick={() => setAbierto(false)}>
                    <div
                        ref={caja}
                        className={styles.caja}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titulo}
                        onClick={(evento) => evento.stopPropagation()}
                    >
                        <div className={styles.cabeza}>
                            <h2 id={titulo}>Agendar los partidos</h2>
                            <button ref={cerrar} type="button" className={styles.cerrar} aria-label="Cerrar" onClick={() => setAbierto(false)}>
                                <X size={18} aria-hidden="true" />
                            </button>
                        </div>
                        <p>Si cambia un horario, tu calendario se actualiza solo. Puede tardar unas horas.</p>
                        <a className={styles.opcion} href={enlaces().google} target="_blank" rel="noopener noreferrer">Google Calendar</a>
                        <a className={styles.opcion} href={enlaces().webcal}>iPhone, Mac u Outlook</a>
                        <button type="button" className={styles.opcion} onClick={copiar}>Copiar el enlace</button>
                        <p role="status" className={styles.estado}>
                            {copiado === 'si' ? 'Enlace copiado' : copiado === 'error' ? 'No se pudo copiar el enlace' : ''}
                        </p>
                    </div>
                </div>,
                document.body,
            )}
        </>
    );
}
