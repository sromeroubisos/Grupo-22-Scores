import { useEffect, useState } from 'react';

/** La canción de los menús. Se calla en los partidos, con la pestaña escondida y si se la apaga. */
export const MUSIC = '/juegos/primera/sonidos/cancion.mp3';
const KEY = 'g22-primera-musica', LOUD = 0.32;
const wanted = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };

let ctx: AudioContext | null = null, vol: GainNode | null = null, on = true, inMenu = false, matches = 0, touched = false;
/** La canción sonando, si se está bajando, y por dónde iba en segundos cuando se soltó. */
let tema: AudioBufferSourceNode | null = null, bajando = false, iba = 0, desde = 0;

/** Abre la canción, si no está abierta. */
async function canta(c: AudioContext, g: GainNode) {
    if (tema || bajando) return; bajando = true;
    try {
        const r = await fetch(MUSIC); if (!r.ok) throw new Error('sin canción');
        const b = await c.decodeAudioData(await r.arrayBuffer()); if (matches) return; // empezó un partido mientras bajaba
        // El mp3 agrega un silencio mínimo en las puntas: el bucle lo salta.
        const q = c.createBufferSource(); q.buffer = b; q.loop = true; q.loopStart = 0.05; q.loopEnd = b.duration - 0.05; q.connect(g);
        iba %= b.duration - 0.1; q.start(0, 0.05 + iba); desde = c.currentTime; tema = q;
    } catch { /* Sin señal: se prueba de nuevo la próxima vez que haga falta. */ } finally { bajando = false; }
}
/** La canción abierta son diez megas: durante el partido se suelta y al volver sigue por donde iba. El audio en sí queda: en el iPhone, uno nuevo no suena hasta otro toque. */
function soltar() { if (!ctx || !tema) return; iba += ctx.currentTime - desde; tema.stop(); tema.disconnect(); tema = null; }
/** Deja la música como tiene que estar ahora. El navegador no la deja arrancar hasta el primer toque. */
function sync() {
    const play = on && inMenu && !matches && touched && !document.hidden;
    if (!ctx) { if (!play) return; try { ctx = new AudioContext(); vol = ctx.createGain(); vol.gain.value = 0; vol.connect(ctx.destination); } catch { ctx = vol = null; return; } }
    const c = ctx;
    if (play) { void canta(c, vol!); void c.resume(); vol!.gain.setTargetAtTime(LOUD, c.currentTime, 0.4); }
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
export function useQuietMusic() { useEffect(() => { matches++; sync(); soltar(); return () => { matches--; sync(); }; }, []); }
