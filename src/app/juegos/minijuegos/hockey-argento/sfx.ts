import type { Sfx } from './engine.ts';

/*
 * Todo el sonido sale del sintetizador del navegador: no hay archivos que bajar. Los golpes son ruido
 * filtrado (madera, agua, red) y la tribuna es un ruido continuo que sube cuando el partido se pone lindo.
 */

/** Nota: frecuencia, cuándo, cuánto dura, forma, volumen y adónde se desliza. */
type Note = [freq: number, at: number, dur: number, type: OscillatorType, vol: number, to?: number];
/** Ruido: frecuencia del filtro, cuándo, cuánto dura, volumen, qué tan cerrado y cuánto tarda en subir. */
type Hiss = [freq: number, at: number, dur: number, vol: number, q: number, rise?: number];
interface Sound {
    n?: Note[];
    h?: Hiss[];
}

export type SoundName = Sfx | 'tabla' | 'golRival' | 'ovacion' | 'uh';

const WHISTLE = (at: number, dur: number): Note[] => [[2350, at, dur, 'square', 0.035], [2480, at, dur, 'sine', 0.06]];

const SOUNDS: Partial<Record<SoundName, Sound>> = {
    golpe: { h: [[2600, 0, 0.035, 0.75, 1.2], [900, 0, 0.07, 0.5, 1]], n: [[210, 0, 0.08, 'triangle', 0.4, 80]] },
    pase: { h: [[1900, 0, 0.03, 0.34, 1.4], [5200, 0.01, 0.1, 0.05, 0.6]], n: [[320, 0, 0.04, 'triangle', 0.16, 190]] },
    quite: { h: [[2200, 0, 0.03, 0.4, 2], [1500, 0.05, 0.04, 0.32, 2]], n: [[260, 0, 0.05, 'triangle', 0.18, 140]] },
    silbato: { n: [...WHISTLE(0, 0.1), ...WHISTLE(0.13, 0.2)] },
    fin: { n: [...WHISTLE(0, 0.16), ...WHISTLE(0.24, 0.16), ...WHISTLE(0.48, 0.55)] },
    tabla: { h: [[480, 0, 0.12, 0.9, 1.6], [1500, 0, 0.04, 0.4, 1]], n: [[130, 0, 0.16, 'triangle', 0.5, 70]] },
    gol: {
        h: [[900, 0, 2.6, 0.5, 0.5, 0.18], [1700, 0.05, 2.1, 0.26, 0.7, 0.25]],
        n: [[523, 0.1, 0.12, 'square', 0.055], [659, 0.22, 0.12, 'square', 0.055], [784, 0.34, 0.12, 'square', 0.055], [1047, 0.46, 0.4, 'square', 0.06]],
    },
    golRival: { h: [[420, 0, 1.3, 0.3, 0.8, 0.2]], n: [[330, 0.1, 0.18, 'square', 0.045], [262, 0.3, 0.34, 'square', 0.045]] },
    atajada: { h: [[700, 0, 0.09, 0.7, 1.1], [1100, 0.12, 0.9, 0.2, 0.6, 0.12]], n: [[170, 0, 0.1, 'triangle', 0.4, 90]] },
    palo: { h: [[3000, 0, 0.02, 0.4, 1], [560, 0.14, 0.8, 0.26, 0.8, 0.12]], n: [[1240, 0, 0.32, 'triangle', 0.26, 1190], [2310, 0, 0.18, 'sine', 0.12]] },
    ovacion: { h: [[1000, 0, 1.6, 0.26, 0.5, 0.2]] },
    uh: { h: [[520, 0, 0.8, 0.22, 0.9, 0.14]] },
    mira: { n: [[700, 0, 0.05, 'square', 0.05], [1050, 0.05, 0.05, 'square', 0.045]] },
};

const VOLUME = 0.55;

export class SoundBox {
    private ctx: AudioContext | null = null;
    private master: GainNode | null = null;
    private crowd: GainNode | null = null;
    private noise: AudioBuffer | null = null;
    private mute = false;
    private level = -1;

    get muted() {
        return this.mute;
    }
    set muted(v: boolean) {
        this.mute = v;
        if (this.ctx && this.master) this.master.gain.setTargetAtTime(v ? 0 : VOLUME, this.ctx.currentTime, 0.03);
    }

    /** Los navegadores solo dejan sonar después de un toque o una tecla. */
    unlock() {
        try {
            if (!this.ctx) this.start();
            // Después de una llamada, iPhone lo deja 'interrupted' y no 'suspended'.
            if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') void this.ctx.resume().catch(() => {});
        } catch {
            // Sin audio disponible: el juego sigue mudo.
        }
    }

    private start() {
        const ctx = new AudioContext();
        const master = ctx.createGain();
        master.gain.value = this.mute ? 0 : VOLUME;
        const squeeze = ctx.createDynamicsCompressor();
        master.connect(squeeze).connect(ctx.destination);
        const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = noise.getChannelData(0);
        // Un ruido fijo, sin sorteo: alcanza con que no se note el ciclo.
        let s = 22;
        for (let i = 0; i < data.length; i++) {
            s = (Math.imul(s, 1103515245) + 12345) >>> 0;
            data[i] = (s >>> 8) / 8388608 - 1;
        }
        const crowd = ctx.createGain();
        crowd.gain.value = 0;
        // El murmullo: dos bandas de voces y un vaivén lento.
        for (const [freq, q, vol] of [[480, 0.9, 0.7], [1150, 0.8, 0.35]]) {
            const src = ctx.createBufferSource();
            src.buffer = noise;
            src.loop = true;
            src.playbackRate.value = freq > 800 ? 0.83 : 0.61;
            const band = ctx.createBiquadFilter();
            band.type = 'bandpass';
            band.frequency.value = freq;
            band.Q.value = q;
            const g = ctx.createGain();
            g.gain.value = vol;
            const lfo = ctx.createOscillator();
            lfo.frequency.value = freq > 800 ? 0.31 : 0.19;
            const deep = ctx.createGain();
            deep.gain.value = vol * 0.3;
            lfo.connect(deep).connect(g.gain);
            lfo.start();
            src.connect(band).connect(g).connect(crowd);
            src.start();
        }
        crowd.connect(master);
        this.ctx = ctx;
        this.master = master;
        this.crowd = crowd;
        this.noise = noise;
        this.level = -1;
    }

    /** Cuánto ruido hace la tribuna, de 0 (callada) a 1. */
    mood(level: number) {
        if (!this.ctx || !this.crowd || Math.abs(level - this.level) < 0.04) return;
        this.crowd.gain.setTargetAtTime(level * 0.3, this.ctx.currentTime, level > this.level ? 0.35 : 0.9);
        this.level = level;
    }

    play(name: SoundName) {
        const { ctx, master, noise } = this;
        const sound = SOUNDS[name];
        if (!ctx || !master || !sound || this.mute || ctx.state !== 'running') return;
        for (const [freq, at, dur, type, vol, to] of sound.n ?? []) {
            const t = ctx.currentTime + at;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t);
            if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
            gain.gain.setValueAtTime(vol, t);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            osc.connect(gain).connect(master);
            osc.start(t);
            osc.stop(t + dur + 0.02);
        }
        for (const [freq, at, dur, vol, q, rise] of sound.h ?? []) {
            const t = ctx.currentTime + at;
            const src = ctx.createBufferSource();
            const band = ctx.createBiquadFilter();
            const gain = ctx.createGain();
            src.buffer = noise;
            src.loop = true;
            band.type = 'bandpass';
            band.frequency.value = freq;
            band.Q.value = q;
            gain.gain.setValueAtTime(rise ? 0.0001 : vol, t);
            if (rise) gain.gain.exponentialRampToValueAtTime(vol, t + rise);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(band).connect(gain).connect(master);
            src.start(t, (at * 7 + freq / 5000) % 1.5);
            src.stop(t + dur + 0.02);
        }
    }

    close() {
        void this.ctx?.close().catch(() => {});
        this.ctx = this.master = this.crowd = null;
        this.noise = null;
    }
}
