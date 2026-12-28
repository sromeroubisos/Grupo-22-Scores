/* El video de una jugada. Se dibuja y se graba en el dispositivo mientras se vuelve a ver: no pasa por ningún servidor.
   Sin escudos, igual que las imágenes para compartir: cada club va con sus colores. */
import type { Kit } from '@/features/primera/data/model';
import type { CamAsk, Frame } from '@/features/primera/render/scene';
import { texto } from './placa';

export interface Cartel { /** Primera Rugby o Primera Hockey. */ juego: string; a: { short: string; kit: Kit; n: number }; b: { short: string; kit: Kit; n: number }; /** Quién fue y qué hizo. */ quien: string; que: string }
/** La jugada, tal como quedó, y desde dónde se la mira. */
export interface Toma { l: Frame[]; mode: CamAsk['mode']; at: CamAsk['at']; hero: number; attack: number; cartel: Cartel }

const W = 1280, H = 720;
/** MP4 primero: es lo que aceptan WhatsApp e Instagram. */
const FORMATOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export function formato(sabe: (t: string) => boolean): string | null { return FORMATOS.find(sabe) ?? null; }
export const elFormato = () => (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype) ? null : formato((t) => MediaRecorder.isTypeSupported(t)));
/** Qué parte de la imagen entra, sin estirarla. */
export function recorte(w: number, h: number): [x: number, y: number, w: number, h: number] { const k = Math.min(w / W, h / H), a = W * k, b = H * k; return [(w - a) / 2, (h - b) / 2, a, b]; }

/** Lo que tarda en arrancar el que comprime el video. Mientras tanto pierde los cuadros: medido, los primeros 2 o 3 segundos. La segunda vez ya está listo. */
const FRIO = 3200, TIBIO = 700; let espera = FRIO;

export class Grabador {
    private desde = 0; private fase: 'prueba' | 'espera' | 'va' = 'prueba';
    private cv = document.createElement('canvas'); private g: CanvasRenderingContext2D; private rec: MediaRecorder; private parts: Blob[] = []; private pista: MediaStreamTrack; private fin: Promise<Blob | null>; private mal = false;
    constructor(private c: Cartel, tipo: string, audio: MediaStreamTrack | null) {
        this.cv.width = W; this.cv.height = H; this.g = this.cv.getContext('2d', { alpha: false })!; this.g.fillRect(0, 0, W, H);
        const s = this.cv.captureStream(30); this.pista = s.getVideoTracks()[0]; if (audio) s.addTrack(audio);
        this.rec = new MediaRecorder(s, { mimeType: tipo, videoBitsPerSecond: 6_000_000 });
        this.rec.ondataavailable = (e) => { if (e.data.size) this.parts.push(e.data); };
        this.fin = new Promise((ok) => { this.rec.onerror = () => { this.mal = true; if (this.rec.state !== 'inactive') this.rec.stop(); else ok(null); }; this.rec.onstop = () => { this.pista.stop(); ok(!this.mal && this.parts.length ? new Blob(this.parts, { type: tipo.split(';')[0] }) : null); }; });
        document.addEventListener('visibilitychange', this.ve); this.rec.start();
    }
    get comun() { return /avc1|h264/i.test(this.rec.mimeType); }
    /** Si se va a otra aplicación, la grabación espera: si no, el video queda con la imagen clavada. */
    private ve = () => { if (this.rec.state === 'inactive' || this.fase !== 'va') return; if (document.hidden) this.rec.pause(); else this.rec.resume(); };
    /** ¿Ya se puede largar la jugada? Graba un instante para que arranque, espera en pausa y sigue. */
    lista(now: number): boolean {
        this.desde ||= now; const t = now - this.desde;
        if (this.fase === 'prueba' && t > 150) { this.rec.pause(); this.fase = 'espera'; }
        else if (this.fase === 'espera' && t > espera) { this.rec.resume(); this.fase = 'va'; espera = TIBIO; }
        return this.fase === 'va';
    }
    cuadro(de: HTMLCanvasElement) {
        const { g, c } = this; g.drawImage(de, ...recorte(de.width, de.height), 0, 0, W, H);
        const f = g.createLinearGradient(0, H - 190, 0, H); f.addColorStop(0, 'rgba(5,10,8,0)'); f.addColorStop(1, 'rgba(5,10,8,.88)'); g.fillStyle = f; g.fillRect(0, H - 190, W, 190);
        const lado = (x: number, t: Cartel['a']) => { g.fillStyle = '#0b1512'; g.fillRect(x, 32, 190, 60); g.fillStyle = t.kit.a; g.fillRect(x, 32, 10, 60); g.fillStyle = t.kit.b; g.fillRect(x + 10, 32, 5, 60); texto(g, t.short, x + 28, 73, 90, 32, 800, '#fff'); texto(g, String(t.n), x + 176, 74, 60, 36, 900, '#ffe14d', 'right'); };
        lado(36, c.a); lado(230, c.b);
        if (c.quien) texto(g, c.quien, 40, H - 74, 760, 56, 900, '#fff'); texto(g, c.que, 40, H - 32, 760, 30, 700, '#ffe14d');
        texto(g, c.juego, W - 40, H - 68, 400, 36, 900, '#fff', 'right'); texto(g, 'g22scores.com', W - 40, H - 32, 400, 26, 700, '#b9d3c4', 'right');
    }
    termina(): Promise<Blob | null> { document.removeEventListener('visibilitychange', this.ve); if (this.rec.state !== 'inactive') this.rec.stop(); return this.fin; }
}
