import type { Metadata, Viewport } from 'next';
import PrimeraGame from '../primera/PrimeraGame';

export const metadata: Metadata = {
    title: 'Primera Hockey | G22 Scores',
    description: 'Hockey sobre césped en 3D, damas y caballeros: jugá los partidos, armá tu club, fichá, entrená y creá tus propias ligas.',
    // Se instala como app propia, en PC o celular, y anda sin conexión (ver public/sw.js).
    manifest: '/juegos/primera/hockey.webmanifest',
    icons: { icon: '/juegos/primera/hockey-192.png', apple: '/juegos/primera/hockey-192.png' },
    appleWebApp: { capable: true, title: 'Primera Hockey', statusBarStyle: 'black-translucent' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: 'cover' };

export default function Page() { return <PrimeraGame sport="hockey" />; }
