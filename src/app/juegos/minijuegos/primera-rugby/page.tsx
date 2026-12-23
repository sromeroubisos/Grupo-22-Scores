import type { Metadata, Viewport } from 'next';
import PrimeraGame from '../primera/PrimeraGame';

export const metadata: Metadata = {
    title: 'Primera Rugby | G22 Scores',
    description: 'Rugby de quince en 3D: jugá los partidos, armá tu club, fichá, entrená y creá tus propias ligas.',
    // Se instala como app propia, en PC o celular, y anda sin conexión (ver public/sw.js).
    manifest: '/juegos/primera/rugby.webmanifest',
    icons: { icon: '/juegos/primera/rugby-192.png', apple: '/juegos/primera/rugby-192.png' },
    appleWebApp: { capable: true, title: 'Primera Rugby', statusBarStyle: 'black-translucent' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: 'cover' };

export default function Page() { return <PrimeraGame sport="rugby" />; }
