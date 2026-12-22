import type { Metadata, Viewport } from 'next';
import HockeyGame from './HockeyGame';

export const metadata: Metadata = {
    title: 'Hockey Argento | G22 Scores',
    description: 'Hockey sobre césped en pixel art con clubes y ligas de Argentina: Metropolitano, Córdoba, Litoral, Tucumán, Mar del Plata y Patagonia, damas y caballeros. Más Mundial y Pro League.',
};

/** Pantalla fija mientras se juega: sin zoom por doble toque. */
export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    viewportFit: 'cover',
};

export default function HockeyArgentoPage() {
    // El único <h1> es el título del juego y vive en HockeyGame.
    return <HockeyGame />;
}
