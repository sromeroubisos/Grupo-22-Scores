'use client';

import { useCallback, useEffect, useRef, useState, type AnimationEvent } from 'react';
import { BellRing, Loader2, X } from 'lucide-react';
import {
    FOLLOW_EVENT,
    enablePush,
    getPushAvailability,
    type EnableResult,
} from '@/lib/notifications/webPushClient';
import styles from './PushActivationPrompt.module.css';

const DISMISS_KEY = 'g22:push-prompt-dismissed';
const DISMISS_FOR_MS = 14 * 24 * 60 * 60 * 1000;

type Mode = 'ask' | 'install' | 'done' | 'failed';

function recentlyDismissed() {
    try {
        const raw = window.localStorage.getItem(DISMISS_KEY);
        const at = raw ? Number(raw) : 0;
        return Number.isFinite(at) && Date.now() - at < DISMISS_FOR_MS;
    } catch {
        return false;
    }
}

function rememberDismiss() {
    try {
        window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
        // Sin localStorage (modo privado): se vuelve a ofrecer la proxima vez, no pasa nada.
    }
}

const FAILURE_COPY: Record<Exclude<EnableResult, 'ok'>, string> = {
    blocked: 'Los avisos están bloqueados. Habilitalos desde los permisos del navegador.',
    'signed-out': 'Entrá a tu cuenta y probá de nuevo.',
    'not-configured': 'Los avisos del celular todavía no están disponibles.',
    error: 'No se pudo activar. Probá de nuevo en unos segundos.',
};

/**
 * Pide activar los avisos del celular en el momento en que tiene sentido: cuando
 * el usuario acaba de seguir un club o una liga. Sin ese pedido, los avisos
 * dependian de que alguien encontrara la tarjeta de /notifications (hoy 17
 * dispositivos activos contra cientos de usuarios que reciben avisos).
 */
export default function PushActivationPrompt() {
    const [mode, setMode] = useState<Mode | null>(null);
    const [followed, setFollowed] = useState<string | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    // Sale con animación: `leaving` arranca la salida y el desmontaje espera a que termine.
    const [leaving, setLeaving] = useState(false);
    // Mouse encima o foco adentro: el temporizador se congela para que se pueda leer y elegir.
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    // Cambia en cada aparición para reiniciar la barra del temporizador.
    const [run, setRun] = useState(0);
    const cardRef = useRef<HTMLDivElement | null>(null);

    const show = useCallback((next: Mode) => {
        setLeaving(false);
        setMode(next);
        setRun((n) => n + 1);
    }, []);

    useEffect(() => {
        const onFollowed = async (event: Event) => {
            if (recentlyDismissed()) return;

            const detail = (event as CustomEvent<{ name?: string }>).detail;
            const availability = await getPushAvailability();

            // Ya activos, bloqueados a mano o sin soporte: no se insiste.
            if (availability === 'subscribed' || availability === 'blocked' || availability === 'unsupported') return;

            setFollowed(detail?.name?.trim() || null);
            setFailure(null);
            show(availability === 'ios-needs-install' ? 'install' : 'ask');
        };

        window.addEventListener(FOLLOW_EVENT, onFollowed);
        return () => window.removeEventListener(FOLLOW_EVENT, onFollowed);
    }, [show]);

    // Cerrar a mano ("Ahora no", la cruz, "Entendido") es un no: no se vuelve a ofrecer por 14 días.
    // Que se vaya solo por el temporizador, en cambio, no cuenta como rechazo.
    const close = useCallback(() => {
        rememberDismiss();
        setLeaving(true);
    }, []);

    const expire = useCallback(() => setLeaving(true), []);

    const activate = useCallback(async () => {
        setBusy(true);
        const result = await enablePush();
        setBusy(false);

        if (result === 'ok') {
            show('done');
            return;
        }

        setFailure(FAILURE_COPY[result]);
        show('failed');
    }, [show]);

    const onAnimationEnd = useCallback((event: AnimationEvent<HTMLElement>) => {
        const name = event.animationName;
        // Solo cuentan la barra del temporizador y la salida de la tarjeta (no el spinner).
        if (name.includes('countdown')) expire();
        else if (name.includes('exit') && event.target === cardRef.current) {
            setLeaving(false);
            setMode(null);
        }
    }, [expire]);

    if (!mode) return null;

    const title = mode === 'done'
        ? 'Avisos activados'
        : mode === 'install'
            ? 'Recibí los resultados en el iPhone'
            : followed
                ? `Seguís a ${followed}`
                : 'Seguí los partidos en vivo';

    const body = mode === 'done'
        ? 'Te vamos a mostrar el marcador en el celular mientras se juega.'
        : mode === 'install'
            ? 'En iPhone los avisos funcionan con la app instalada: tocá Compartir y elegí "Agregar a pantalla de inicio". Después abrila desde ahí.'
            : mode === 'failed'
                ? failure
                : 'Activá los avisos y el marcador queda en tu celular, con tries y finales, aunque no tengas la app abierta.';

    return (
        <div
            role="dialog"
            aria-live="polite"
            aria-label="Activar avisos del celular"
            ref={cardRef}
            className={`${styles.card} ${leaving ? styles.leaving : ''}`}
            onAnimationEnd={onAnimationEnd}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
            }}
        >
            <span
                key={run}
                aria-hidden="true"
                className={styles.countdown}
                data-paused={hovered || focused || busy || leaving ? 'true' : undefined}
            />
            <span className={styles.icon}>
                <BellRing size={18} aria-hidden="true" />
            </span>

            <div className={styles.content}>
                <span className={styles.kicker}>
                    {mode === 'done' ? 'Listo' : mode === 'install' ? 'iPhone' : 'Avisos en vivo'}
                </span>
                <p className={styles.title}>{title}</p>
                <p className={styles.body}>{body}</p>

                {mode === 'ask' || mode === 'failed' ? (
                    <div className={styles.actions}>
                        <button
                            type="button"
                            onClick={activate}
                            disabled={busy}
                            className={styles.primary}
                        >
                            {busy ? <Loader2 size={15} className={styles.spin} aria-hidden="true" /> : null}
                            {mode === 'failed' ? 'Reintentar' : 'Activar avisos'}
                        </button>
                        <button
                            type="button"
                            onClick={close}
                            className={styles.secondary}
                        >
                            Ahora no
                        </button>
                    </div>
                ) : null}

                {mode === 'install' ? (
                    <div className={styles.actions}>
                        <button
                            type="button"
                            onClick={close}
                            className={`${styles.secondary} ${styles.neutral}`}
                        >
                            Entendido
                        </button>
                    </div>
                ) : null}
            </div>

            <button
                type="button"
                onClick={close}
                aria-label="Cerrar"
                className={styles.close}
            >
                <X size={16} aria-hidden="true" />
            </button>
        </div>
    );
}
