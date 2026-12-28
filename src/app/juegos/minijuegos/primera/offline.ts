/*
 * Jugar sin conexión. El service worker del sitio (public/sw.js) tiene una caché por juego: cuando el juego abre
 * con señal se le pasa la lista de lo que usó y la guarda. Las partidas ya viven en el navegador.
 */
import { MUSIC } from './music';
import { SOUND_FILES } from './sound';
import { useCallback, useEffect, useState } from 'react';
import { CLUBS, type Sport } from '@/features/primera/data/model';
import { teamFlag } from '@/features/primera/data/flags';
import { humanFiles, loadHuman } from '@/features/primera/render/human';
import { prepara } from '@/features/primera/render/prepara';
import { midePantalla } from './ajuste';
import { bodyLevel } from './video';

export type Offline = 'no' | 'guardando' | 'listo' | 'incompleto' | 'sin-senal';
export const OFFLINE_TEXT: Record<Offline, string> = {
    no: 'Este navegador no puede guardar el juego para usarlo sin conexión.',
    guardando: 'Guardando el juego para jugar sin conexión.',
    listo: 'Listo para jugar sin conexión.',
    incompleto: 'No se guardó completo. Se reintenta la próxima vez que abras el juego con señal.',
    'sin-senal': 'Estás sin conexión. El juego anda igual.',
};
interface InstallEvent extends Event { prompt: () => Promise<void> }

export function useOffline(sport: Sport) {
    const [state, setState] = useState<Offline>('no'), [ask, setAsk] = useState<InstallEvent | null>(null);
    useEffect(() => {
        const before = (e: Event) => { e.preventDefault(); setAsk(e as InstallEvent); }, done = () => setAsk(null);
        addEventListener('beforeinstallprompt', before); addEventListener('appinstalled', done);
        return () => { removeEventListener('beforeinstallprompt', before); removeEventListener('appinstalled', done); };
    }, []);
    // Con el menú ya a la vista se compilan los programas de dibujo: así ni las fotos ni el partido traban la pantalla.
    useEffect(() => { let corta = () => {}; const t = setTimeout(() => void prepara().then(() => { corta = midePantalla(); }), 300); return () => { clearTimeout(t); corta(); }; }, []);
    useEffect(() => {
        if (!('serviceWorker' in navigator)) return;
        // Los cuerpos se bajan desde la portada: el partido arranca con todo listo y quedan guardados.
        const level = bodyLevel(), bodies = (['m', 'f'] as const).flatMap((x) => { const f = humanFiles(x, level); return [...f.bodies, f.skin]; });
        const mine = loadHuman(sport === 'hockey' ? 'f' : 'm', level).catch(() => {});
        const flags = CLUBS[sport].flatMap((c) => teamFlag(c.id) ?? []);
        // Las fotos de estadio de este deporte, las cinco: el club crece y no puede quedar sin fondo jugando sin señal.
        const fotos = [1, 2, 3, 4, 5].map((n) => `/juegos/primera/fondos/${sport}-${n}.webp`);
        const game = `primera-${sport}`, sw = navigator.serviceWorker; let alive = true, timer = 0;
        const msg = (e: MessageEvent) => { if (e.data?.type === 'g22-game-cache-done' && e.data.game === game) { clearTimeout(timer); setState(e.data.failed === 0 ? 'listo' : 'incompleto'); } };
        const send = () => {
            setState('guardando');
            sw.register('/sw.js', { scope: '/' }).catch(() => { if (alive) setState('no'); });
            // Primero lo que hace falta para jugar ahora: con mala señal, guardar el resto al mismo tiempo lo demoraba.
            void Promise.all([sw.ready, mine]).then(([r]) => {
                // Un momento para que terminen de bajar los archivos de la portada.
                timer = window.setTimeout(() => {
                    if (!alive || !r.active) return;
                    const urls = performance.getEntriesByType('resource').map((x) => x.name).filter((x) => x.startsWith(location.origin));
                    r.active.postMessage({ type: 'g22-game-cache', game, urls: [...new Set([location.pathname, `/juegos/primera/${sport}.webmanifest`, `/juegos/primera/${sport}-192.png`, ...bodies, ...SOUND_FILES, MUSIC, ...flags, ...urls, ...fotos])] });
                    timer = window.setTimeout(() => alive && setState('incompleto'), 60_000);
                }, 2500);
            });
        };
        const off = () => { clearTimeout(timer); setState('sin-senal'); };
        sw.addEventListener('message', msg); addEventListener('offline', off); addEventListener('online', send);
        if (navigator.onLine) send(); else off();
        return () => { alive = false; clearTimeout(timer); sw.removeEventListener('message', msg); removeEventListener('offline', off); removeEventListener('online', send); };
    }, [sport]);
    const install = useCallback(() => { void ask?.prompt(); setAsk(null); }, [ask]);
    return { state, install: ask ? install : null };
}
