import { useEffect, useState } from 'react';

/** La canción de los menús. Se calla en los partidos, con la pestaña escondida y si se la apaga. */
export const MUSIC = '/juegos/primera/sonidos/cancion.mp3';
const KEY = 'g22-primera-musica', LOUD = 0.32;
const wanted = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };

let ctx: AudioContext | null = null, vol: GainNode | null = null, on = true, inMenu = false, matches = 0, touched = false;

async function begin() {
    try {
        const c = new AudioContext(), g = c.createGain(); ctx = c; vol = g; g.gain.value = 0; g.connect(c.destination);
        const r = await fetch(MUSIC); if (!r.ok) throw new Error('sin canción');
        const b = await c.decodeAudioData(await r.arrayBuffer()), q = c.createBufferSource();
        // El mp3 agrega un silencio mínimo en las puntas: el bucle lo salta.
        q.buffer = b; q.loop = true; q.loopStart = 0.05; q.loopEnd = b.duration - 0.05; q.connect(g); q.start(0, 0.05); sync();
    } catch { void ctx?.close(); ctx = vol = null; }
}
/** Deja la música como tiene que estar ahora. El navegador no la deja arrancar hasta el primer toque. */
function sync() {
    const play = on && inMenu && !matches && touched && !document.hidden;
    if (!ctx) { if (play) void begin(); return; }
    const c = ctx;
    if (play) { void c.resume(); vol!.gain.setTargetAtTime(LOUD, c.currentTime, 0.4); }
    else { vol!.gain.setTargetAtTime(0, c.currentTime, 0.08); setTimeout(() => { if (ctx === c && (!on || !inMenu || matches || document.hidden)) void c.suspend(); }, 400); }
}

/** En la pantalla principal del juego: devuelve si está prendida y cómo cambiarla. */
export function useMusic(): [boolean, () => void] {
    const [is, set] = useState(true);
    useEffect(() => {
        on = wanted(); set(on); inMenu = true;
        const first = () => { if (!touched) { touched = true; sync(); } };
        addEventListener('pointerdown', first); addEventListener('keydown', first); document.addEventListener('visibilitychange', sync); sync();
        return () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first); document.removeEventListener('visibilitychange', sync); inMenu = false; sync(); };
    }, []);
    return [is, () => { on = !on; set(on); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* vale solo por esta vez */ } sync(); }];
}
/** Mientras hay un partido en pantalla, silencio. */
export function useQuietMusic() { useEffect(() => { matches++; sync(); return () => { matches--; sync(); }; }, []); }
