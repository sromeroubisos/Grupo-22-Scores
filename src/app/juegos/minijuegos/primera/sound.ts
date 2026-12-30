import type { Sfx } from '@/features/primera/match/core';

/** Sonido del partido: hinchada, silbato y golpes grabados (public/juegos/primera/sonidos). Lo que no cargó suena sintetizado. */
export interface Sound { start(): void; play(s: Sfx, /** Con cuánta fuerza, de 0 a 1. Solo cambia los golpes. */ v?: number): void; crowd(/** Cuánto se oye la tribuna, de 0 a 1. Por debajo de 0 se va callando. */ v: number, clasico?: boolean): void; mute(on: boolean): void; /** Lo que se está oyendo, para el video de la jugada. `null` si todavía no hay sonido. */ pista(): { track: MediaStreamTrack; soltar(): void } | null; stop(): void }

const DIR = '/juegos/primera/sonidos/', NAMES = ['cancha', 'aliento', 'aplauso', 'festejo', 'festejo2', 'uh', 'uh2', 'silbato', 'final', 'golpe1', 'golpe2', 'golpe3', 'caida1', 'patada1', 'patada2', 'patada3', 'palo1', 'palo2', 'palo3'];
export const SOUND_FILES = NAMES.map((n) => `${DIR}${n}.mp3`);
const KEY = 'g22-primera-mudo';
/** Si se silenció, sigue así en el próximo partido. */
export const wasMuted = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const keepMuted = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* vale solo por este partido */ } };

// Los archivos se bajan una vez y quedan para todos los partidos. Si uno falla, se vuelve a pedir en el próximo.
const raw = new Map<string, Promise<ArrayBuffer | null>>();
const fetchRaw = (n: string) => {
    let p = raw.get(n);
    if (!p) { p = fetch(`${DIR}${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then((b) => { if (!b) raw.delete(n); return b; }); raw.set(n, p); }
    return p;
};

export function createSound(): Sound {
    let ctx: AudioContext | null = null, out: GainNode, bed: GainNode, noise: AudioBuffer, muted = false, chant = 0;
    const clips = new Map<string, AudioBuffer>();
    const start = () => {
        if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return; }
        try { ctx = new AudioContext(); } catch { return; }
        const c = ctx;
        out = c.createGain(); out.gain.value = muted ? 0 : 0.6; out.connect(c.destination);
        noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0, l = 0; i < d.length; i++) { l = l * 0.9 + (Math.random() * 2 - 1) * 0.1; d[i] = l * 3; }
        bed = c.createGain(); bed.gain.value = 0.12; bed.connect(out);
        chant = c.currentTime + 12;
        for (const n of NAMES) void fetchRaw(n).then((b) => (b && ctx === c ? c.decodeAudioData(b.slice(0)) : null)).then((b) => {
            if (!b || ctx !== c) return;
            clips.set(n, b);
            // La tribuna de fondo, en bucle. Se salta el silencio que el mp3 agrega en las puntas.
            if (n === 'cancha') { const q = c.createBufferSource(); q.buffer = b; q.loop = true; q.loopStart = 0.06; q.loopEnd = b.duration - 0.06; q.connect(bed); q.start(0, 0.06 + Math.random() * 20); }
        }).catch(() => {});
    };
    /** Toca un archivo; `false` si todavía no está. Con `vary`, cada golpe suena un poco distinto. */
    const clip = (names: string[], v: number, vary = 0, delay = 0) => {
        const c = ctx!, b = clips.get(names[Math.floor(Math.random() * names.length)]);
        if (!b) return false;
        const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; q.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary; g.gain.value = v;
        q.connect(g).connect(out); q.start(c.currentTime + delay); return true;
    };
    const tone = (type: OscillatorType, f0: number, f1: number, t: number, v: number, delay = 0) => {
        const c = ctx!, o = c.createOscillator(), g = c.createGain(), at = c.currentTime + delay;
        o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + t);
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + t);
        o.connect(g).connect(out); o.start(at); o.stop(at + t + 0.02);
    };
    const hiss = (freq: number, t: number, v: number, rise = 0.01) => {
        const c = ctx!, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), at = c.currentTime;
        n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + t);
        n.connect(f).connect(g).connect(out); n.start(at, Math.random()); n.stop(at + t + 0.05);
    };
    const whistle = (t: number, delay = 0) => { tone('square', 2350, 2300, t, 0.05, delay); tone('sine', 2820, 2780, t, 0.08, delay); };
    return {
        start,
        play(s, v = 0.5) {
            if (!ctx || muted) return;
            if (s === 'whistle') { if (!clip(['silbato'], 0.45)) whistle(0.32); }
            else if (s === 'long') { if (!clip(['final'], 0.45)) { whistle(0.3); whistle(0.3, 0.4); whistle(0.8, 0.8); } clip(['aplauso'], 0.45); }
            else if (s === 'kick') { tone('sine', 170, 55, 0.16, 0.45); if (!clip(['patada1', 'patada2', 'patada3'], 0.7, 0.06)) hiss(900, 0.07, 0.3); }
            else if (s === 'hit') {
                // Cuanto más fuerte, más grave y más lleno; y los dos cuerpos caen un instante después.
                tone('sine', 128 - v * 34, 36, 0.16 + v * 0.14, 0.26 + v * 0.5); if (!clip(['golpe1', 'golpe2', 'golpe3'], 0.42 + v * 0.62, 0.1)) hiss(380, 0.16, 0.3 + v * 0.6);
                if (v > 0.45) { hiss(210, 0.09, v * 0.9, 0.004); clip(['caida1'], v * 0.6, 0.12, 0.2); }
            }
            else if (s === 'pass') hiss(1500, 0.09, 0.12);
            else if (s === 'wood') { if (!clip(['palo1', 'palo2', 'palo3'], 0.6, 0.08)) { tone('triangle', 900, 420, 0.06, 0.3); hiss(2400, 0.04, 0.2); } }
            else if (s === 'roar') { if (!clip(['festejo', 'festejo2'], 0.95)) { hiss(700, 3.4, 1.5, 0.25); hiss(1300, 2.4, 0.7, 0.3); } chant = ctx.currentTime + 14; }
            else if (s === 'ooh') { if (!clip(['uh', 'uh2'], 0.5, 0.03)) hiss(480, 1.1, 0.7, 0.2); }
            else if (s === 'horn') { tone('sawtooth', 220, 218, 0.9, 0.12); tone('sawtooth', 277, 275, 0.9, 0.1); } else if (s === 'post') { tone('triangle', 1250, 1180, 0.5, 0.35); }
        },
        crowd(v, clasico) {
            if (!ctx) return;
            bed.gain.setTargetAtTime(Math.max(0.015, 0.3 + v * 0.7), ctx.currentTime, 0.3);
            // Callada, no arranca un canto. En un clásico alienta más seguido y más fuerte.
            if (v < 0) { chant = Math.max(chant, ctx.currentTime + 5); return; }
            if (!muted && ctx.currentTime > chant) { clip(['aliento'], clasico ? 0.6 : 0.4); chant = ctx.currentTime + (clasico ? 16 : 35) + Math.random() * (clasico ? 14 : 30); }
        },
        mute(on) { muted = on; if (ctx) out.gain.value = on ? 0 : 0.6; },
        pista() { if (!ctx) return null; try { const d = ctx.createMediaStreamDestination(), o = out; o.connect(d); return { track: d.stream.getAudioTracks()[0], soltar: () => { try { o.disconnect(d); } catch { /* ya se cerró */ } } }; } catch { return null; } },
        stop() { void ctx?.close(); ctx = null; },
    };
}
