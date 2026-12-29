'use client';

import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MobileBottomNav, { BOTTOM_NAV_HIDDEN_PREFIXES } from '@/components/MobileBottomNav';
import WorldCupTicker from '@/components/WorldCupTicker';
import ProdeWorldCupBanner from '@/components/ProdeWorldCupBanner';
import PreferencesGate from '@/components/PreferencesGate';
import { SportProvider } from '@/context/SportContext';
import { useAuth } from '@/context/AuthContext';
import { hasCompletedLocalOnboarding, readLocalPreferences } from '@/lib/localPreferences';
import { setOnboardingStorageStatus } from '@/lib/onboardingStatus';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { juegoEnPantalla } from '@/lib/juegoEnPantalla';
import styles from './ConditionalLayout.module.css';

interface ConditionalLayoutProps {
    children: React.ReactNode;
}

export default function ConditionalLayout({ children }: ConditionalLayoutProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { user, isAuthenticated, isLoading, refreshOnboardingStatus } = useAuth();
    // Evita repetir el pedido si el efecto corre de nuevo mientras responde el servidor.
    const completingFromDevice = useRef<string | null>(null);
    const isManagementPage = pathname?.startsWith('/admin');
    const isOnboardingPage = pathname?.startsWith('/onboarding');
    const isClubAdminPage = pathname?.startsWith('/club-admin');
    // Overlay de transmisión: lo abre OBS/vMix, nunca se lo manda al onboarding.
    const isOverlayPage = pathname?.startsWith('/overlay') ?? false;
    // Pantalla full-screen del Prode Mundial: trae su propio fondo y bottom nav,
    // así que va sin el chrome global (header/ticker/nav/footer).
    const isProdeFullScreen = pathname === '/prode/mundial';
    /**
     * Carrera de Rugby: la pantalla de juego entra ENTERA en el viewport y no
     * scrollea. Conserva el header (la navegación del sitio sigue disponible)
     * pero va sin footer ni nav inferior: son 246 px de pie institucional y 78
     * de barra fija que, debajo de un juego, sólo empujan la decisión fuera de
     * pantalla. No es full-screen como el Prode Mundial — es una rama propia
     * porque el header se queda.
     */
    const isFullHeightGame = pathname?.startsWith('/juegos/minijuegos/carrera-rugby') ?? false;
    /**
     * La barra inferior NO se dibuja en esta ruta, así que el pie que la reserva
     * tampoco corresponde.
     *
     * `.mainContent` reserva `--mobile-nav-height` abajo de 900 px para que la
     * barra no tape el final del contenido. La barra decide en su propio archivo
     * dónde no aparecer (`BOTTOM_NAV_HIDDEN_PREFIXES`) y la reserva no se
     * enteraba: en El Capitán eran 74 px de nada al final de cada pantalla —el
     * 9% del lienzo de un teléfono— y era todo lo que separaba a la pantalla de
     * juego de no scrollear.
     */
    const sinBarraInferior = BOTTOM_NAV_HIDDEN_PREFIXES.some((prefix) => pathname?.startsWith(prefix)) ?? false;
    /**
     * Los juegos se ocupan de su propio idioma (Rugby Seven y Carrera tienen inglés; el resto está en
     * español): si el sitio tradujera los botones sueltos, la pantalla quedaría mezclada.
     */
    const idiomaPropio = /^\/juegos\/minijuegos\/./.test(pathname ?? '') ? '' : undefined;
    const primera = juegoEnPantalla(pathname);
    const returnTo = pathname || '/';

    useEffect(() => {
        if (isLoading) return;

        if (isManagementPage && !isAuthenticated) {
            router.push('/login');
            return;
        }

        // Redirect to onboarding if authenticated but onboarding not completed
        if (
            isAuthenticated &&
            user &&
            user.onboardingCompleted === false &&
            !isOnboardingPage &&
            !isOverlayPage
        ) {
            // Se pregunta UNA vez: quien ya pasó por el asistente en este dispositivo (o lo salteó)
            // y después se registra no lo repite. Se marca completo en su cuenta; los favoritos que
            // eligió suben solos (favoritesStore) y el deporte se guarda acá.
            if (hasCompletedLocalOnboarding()) {
                if (completingFromDevice.current === user.id) return;
                completingFromDevice.current = user.id;
                const local = readLocalPreferences();
                void fetch('/api/onboarding/preferences', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify(local.skipped ? { skipped: true } : { skipped: false, sportIds: local.sportIds }),
                })
                    .then(async (response) => {
                        if (!response.ok) throw new Error(`HTTP ${response.status}`);
                        setOnboardingStorageStatus(user.id, { skipped: local.skipped });
                        await refreshOnboardingStatus();
                    })
                    .catch(() => {
                        // Si no se pudo guardar, vale el recorrido normal: nunca se pierde el onboarding.
                        completingFromDevice.current = null;
                        router.push(`/onboarding/preferences?returnTo=${encodeURIComponent(returnTo)}`);
                    });
                return;
            }
            router.push(`/onboarding/preferences?returnTo=${encodeURIComponent(returnTo)}`);
        }
    }, [isLoading, isManagementPage, isAuthenticated, user, isOnboardingPage, isOverlayPage, returnTo, router, refreshOnboardingStatus]);

    // Overlay de transmisión (OBS, vMix): lo dibuja un programa de streaming
    // encima del video, así que va sin NADA del sitio — ni header, ni barra,
    // ni asistentes que aparezcan solos en plena transmisión.
    if (isOverlayPage) {
        return <>{children}</>;
    }

    // Primera ocupa toda la pantalla y no se ve hasta leer la partida: lo que hay detrás es lo que se
    // muestra mientras carga. Con el encabezado y el pie del sitio parecía que se abría la portada.
    if (primera) {
        return (
            <SportProvider>
                <div className={styles.primera} data-juego={primera} data-idioma-propio="">
                    <p aria-hidden="true" translate="no">{primera}</p>
                    {children}
                </div>
            </SportProvider>
        );
    }

    // Onboarding pages get a blank layout (no header/footer/nav)
    if (isOnboardingPage || isProdeFullScreen) {
        return (
            <SportProvider>
                {children}
            </SportProvider>
        );
    }

    if (isManagementPage) {
        return (
            <SportProvider>
                <Header />
                {children}
            </SportProvider>
        );
    }

    if (isClubAdminPage) {
        return (
            <SportProvider>
                <Header />
                <WorldCupTicker />
                <div className={styles.layoutContainer}>
                    <main className={styles.mainContent}>{children}</main>
                </div>
                <MobileBottomNav />
            </SportProvider>
        );
    }

    if (isFullHeightGame) {
        return (
            <SportProvider>
                <Header />
                {/* `data-full-height` es el gancho para que globals.css le dé
                    alto REAL a html y body SÓLO en esta ruta. Sin eso el shell
                    hereda `min-height: 100vh` del body, que dentro de un root
                    con `zoom: 0.7` resuelve al viewport SIN zoom y deja el
                    contenedor un 30% corto. */}
                <main className={styles.gameContent} data-full-height="" data-idioma-propio={idiomaPropio}>{children}</main>
            </SportProvider>
        );
    }

    return (
        <SportProvider>
            <Header />
            <WorldCupTicker />
            <div className={styles.layoutContainer}>
                {/* Sidebar removed as per user request to move it to page level */}
                <main className={styles.mainContent} data-sin-barra={sinBarraInferior ? '' : undefined} data-idioma-propio={idiomaPropio}>
                    {children}
                </main>
            </div>
            <Footer />
            <MobileBottomNav />
            <ProdeWorldCupBanner />
            {/* Primera visita sin cuenta: asistente de preferencias (deporte,
                competiciones, clubes). Solo en `/` y una vez por dispositivo; el
                componente decide por sí mismo. */}
            <PreferencesGate />
        </SportProvider>
    );
}
