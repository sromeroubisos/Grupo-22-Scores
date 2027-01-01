/* El video de una jugada. Se dibuja y se graba en el dispositivo mientras se vuelve a ver: no pasa por ningún servidor.
   Cada club va con el escudo que arma el juego. Los que alguien cargó en su dispositivo no salen nunca. */
import { sinImagen } from '@/features/primera/data/badges';
import type { Kit } from '@/features/primera/data/model';
import { drawBadge } from '@/features/primera/render/badge';
import type { CamAsk, Frame } from '@/features/primera/render/scene';
import type { Vista } from './cinta';
import { texto } from './placa';

interface Club { name: string; short: string; kit: Kit; n: number }
export interface Cartel { /** Primera Rugby o Primera Hockey. */ juego: string; a: Club; b: Club; /** Quién fue y qué hizo. */ quien: string; que: string }
/** La jugada, tal como quedó, y desde dónde se la mira. */
export interface Toma { l: Frame[]; mode: CamAsk['mode']; at: CamAsk['at']; hero: number; attack: number; cartel: Cartel; /** La repetición de la pausa: a qué velocidad y desde qué cámara. Sin esto es la jugada, con su cámara. */ repe?: { lenta: boolean; vista: Vista } }

function escudo(t: Club, rugby: boolean) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; drawBadge(cv.getContext('2d')!, sinImagen(t.name, t.kit), 96, rugby); return cv; }

const W = 1280, H = 720;
/** MP4 primero: es lo que aceptan WhatsApp e Instagram. */
const FORMATOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export function formato(sabe: (t: string) => boolean): string | null { return FORMATOS.find(sabe) ?? null; }
export const elFormato = () => (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype) ? null : formato((t) => MediaRecorder.isTypeSupported(t)));
/** Qué parte de la imagen entra, sin estirarla. */
export function recorte(w: number, h: number): [x: number, y: number, w: number, h: number] { const k = Math.min(w / W, h / H), a = W * k, b = H * k; return [(w - a) / 2, (h - b) / 2, a, b]; }

/** El que comprime el video tarda en arrancar, y mientras tanto pierde los cuadros: medido, los primeros 2 o 3 segundos. Por eso
    primero va una grabación de prueba, que se tira apenas larga algo. Sin pausa: a veces quedaba contada en la imagen y no en el sonido. */
const TOPE = 6000, MINIMO = 500, ARRANCA = 200;

export class Grabador {
    private desde = 0; private fase: 'prueba' | 'arranca' | 'va' = 'prueba';
    private cv = document.createElement('canvas'); private g: CanvasRenderingContext2D; private rec: MediaRecorder; private prueba: MediaRecorder; private largo = false; private nada!: () => void; private parts: Blob[] = []; private pista: MediaStreamTrack; private fin: Promise<Blob | null>; private mal = false; private esc: HTMLCanvasElement[];
    constructor(private c: Cartel, tipo: string, audio: MediaStreamTrack | null) {
        const rugby = c.juego !== 'Primera Hockey'; this.esc = [escudo(c.a, rugby), escudo(c.b, rugby)]; this.cv.width = W; this.cv.height = H; this.g = this.cv.getContext('2d', { alpha: false })!; this.g.imageSmoothingQuality = 'high'; this.g.fillRect(0, 0, W, H);
        const s = this.cv.captureStream(30); this.pista = s.getVideoTracks()[0]; if (audio) s.addTrack(audio);
        const o = { mimeType: tipo, videoBitsPerSecond: 8_000_000 }; this.rec = new MediaRecorder(s, o); this.prueba = new MediaRecorder(s, o); this.prueba.ondataavailable = (e) => { if (e.data.size > 20_000) this.largo = true; };
        this.rec.ondataavailable = (e) => { if (e.data.size) this.parts.push(e.data); };
        this.fin = new Promise((ok) => { this.nada = () => { this.pista.stop(); ok(null); }; this.rec.onerror = () => { this.mal = true; if (this.rec.state !== 'inactive') this.rec.stop(); else ok(null); }; this.rec.onstop = () => { this.pista.stop(); ok(!this.mal && this.parts.length ? new Blob(this.parts, { type: tipo.split(';')[0] }) : null); }; });
        document.addEventListener('visibilitychange', this.ve); this.prueba.start(250);
    }
    get comun() { return /avc1|h264/i.test(this.rec.mimeType); }
    /** Si se va a otra aplicación, la grabación espera: si no, el video queda con la imagen clavada. */
    private ve = () => { if (this.rec.state === 'inactive' || this.fase !== 'va') return; if (document.hidden) this.rec.pause(); else this.rec.resume(); };
    /** ¿Ya se puede largar la jugada? Cuando la prueba larga imagen se tira, empieza la de verdad y un instante después, la jugada. */
    lista(now: number): boolean {
        this.desde ||= now; const t = now - this.desde;
        if (this.fase === 'prueba' && ((this.largo && t > MINIMO) || t > TOPE)) { if (this.prueba.state !== 'inactive') this.prueba.stop(); this.rec.start(); this.fase = 'arranca'; this.desde = now; }
        else if (this.fase === 'arranca' && t > ARRANCA) this.fase = 'va';
        return this.fase === 'va';
    }
    /** `n`: cómo iba en ese momento, si no es como quedó. */
    cuadro(de: HTMLCanvasElement, n?: [number, number]) {
        const { g, c } = this; g.drawImage(de, ...recorte(de.width, de.height), 0, 0, W, H);
        const f = g.createLinearGradient(0, H - 190, 0, H); f.addColorStop(0, 'rgba(5,10,8,0)'); f.addColorStop(1, 'rgba(5,10,8,.88)'); g.fillStyle = f; g.fillRect(0, H - 190, W, 190);
        const lado = (x: number, t: Club, i: 0 | 1) => { g.fillStyle = '#0b1512'; g.fillRect(x, 32, 246, 60); g.fillStyle = t.kit.a; g.fillRect(x, 32, 10, 60); g.fillStyle = t.kit.b; g.fillRect(x + 10, 32, 5, 60); g.drawImage(this.esc[i], x + 23, 36, 52, 52); texto(g, t.short, x + 84, 73, 90, 32, 800, '#fff'); texto(g, String(n ? n[i] : t.n), x + 232, 74, 60, 36, 900, '#ffe14d', 'right'); };
        lado(36, c.a, 0); lado(286, c.b, 1);
        if (c.quien) texto(g, c.quien, 40, H - 74, 760, 56, 900, '#fff'); texto(g, c.que, 40, H - 32, 760, 30, 700, '#ffe14d');
        texto(g, c.juego, W - 40, H - 68, 400, 36, 900, '#fff', 'right'); texto(g, 'g22scores.com', W - 40, H - 32, 400, 26, 700, '#b9d3c4', 'right');
    }
    termina(): Promise<Blob | null> { document.removeEventListener('visibilitychange', this.ve); if (this.prueba.state !== 'inactive') this.prueba.stop(); if (this.rec.state !== 'inactive') this.rec.stop(); else if (this.fase === 'prueba') this.nada(); return this.fin; }
}
