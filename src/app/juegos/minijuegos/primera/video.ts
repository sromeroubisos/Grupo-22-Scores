/* Cámara y calidad: son del dispositivo, no de la partida, así que van en su propia clave. */
import { CAMERAS, type CamId, type Quality } from '@/features/primera/render/scene';
import type { Ritmo } from './ajuste';
import { DE_FABRICA, leerMano, type Mano } from './mano';

export type QualityPref = Quality | 'auto';
/** Los cambios en el partido: los hace el juego solo, los recomienda, o los pedís vos desde la pausa. */
export type SubsPref = 'auto' | 'avisa' | 'no';
export const SUBS: { id: SubsPref; label: string }[] = [{ id: 'avisa', label: 'Recomendarlos' }, { id: 'auto', label: 'Automáticos' }, { id: 'no', label: 'Los hago yo' }];
export interface Video { /** La máquina se acomoda a cómo va el partido. */ adapt: boolean; /** El relator: una frase cuando pasa algo. */ relato: boolean; subs: SubsPref; /** A qué velocidad va el partido mientras cargás una patada o un tiro. */ slow: number; /** Explica cada situación la primera vez. */ tips: boolean; cam: CamId; zoom: number; quality: QualityPref; /** Presenta la formación antes del partido. */ lineup: boolean; /** El estadio y los planteles que salen, antes del saque. */ entrada: boolean; /** Tamaño de los botones en pantalla. */ pad: number; /** Dónde los puso cada uno. */ mano: Mano; /** Cómo se pasa la pelota en rugby con el dedo. */ pass: PassId; /** El stick: quieto en su lugar, o donde apoyás el dedo. */ stick: StickId; /** El mapa chico. */ radar: boolean }
export type StickId = 'fijo' | 'libre';
export const STICKS: { id: StickId; label: string }[] = [{ id: 'fijo', label: 'Fijo' }, { id: 'libre', label: 'Donde apoyás el dedo' }];
export const SLOWS: { id: string; label: string }[] = [{ id: '1', label: 'No' }, { id: '0.55', label: 'Un poco' }, { id: '0.3', label: 'Mucho' }];
export type PassId = 'paleta' | 'arco' | 'gatillos' | 'stick';
export const PASSES: { id: PassId; label: string; hint: string }[] = [
    { id: 'paleta', label: 'Paleta', hint: 'Una tecla partida en dos bajo el pulgar derecho. Tocás un lado, o deslizás hacia donde va el pase.' },
    { id: 'arco', label: 'Dos flechas', hint: 'Dos flechas redondas bajo el pulgar derecho.' },
    { id: 'gatillos', label: 'A los costados', hint: 'Una flecha en cada borde, como L1 y R1. Para jugar con los índices arriba.' },
    { id: 'stick', label: 'Un botón', hint: 'El pase sale hacia donde apunta el stick.' },
];
export const PADS = [{ id: '0.88', label: 'Chicos' }, { id: '1', label: 'Normales' }, { id: '1.14', label: 'Grandes' }];
export const ZOOMS = [{ id: '0.78', label: 'Cerca' }, { id: '1', label: 'Normal' }, { id: '1.3', label: 'Lejos' }];
export const QUALITIES: { id: QualityPref; label: string; hint: string }[] = [
    { id: 'auto', label: 'Automática', hint: 'La elige según tu equipo. No cambia durante el partido.' },
    { id: 'alta', label: 'Alta', hint: 'Para PC con placa de video.' },
    { id: 'media', label: 'Media', hint: 'Para notebooks y celulares nuevos.' },
    { id: 'baja', label: 'Baja', hint: 'Para equipos viejos.' },
];
const KEY = 'g22-primera-video';

export function loadVideo(): Video {
    const base: Video = { adapt: true, relato: true, subs: 'avisa', slow: 1, tips: true, cam: matchMedia('(hover: none) and (pointer: coarse)').matches ? 'detras' : 'tv', zoom: 1, quality: 'auto', lineup: true, entrada: true, pad: 1, mano: DE_FABRICA, pass: 'paleta', stick: 'fijo', radar: !matchMedia('(pointer: coarse)').matches };
    try {
        const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Video>;
        return {
            cam: CAMERAS.some((c) => c.id === v.cam) ? v.cam! : base.cam,
            adapt: typeof v.adapt === 'boolean' ? v.adapt : base.adapt, relato: typeof v.relato === 'boolean' ? v.relato : base.relato, subs: SUBS.some((z) => z.id === v.subs) ? v.subs! : base.subs,
            slow: SLOWS.some((z) => Number(z.id) === v.slow) ? v.slow! : base.slow, tips: typeof v.tips === 'boolean' ? v.tips : base.tips,
            zoom: ZOOMS.some((z) => Number(z.id) === v.zoom) ? v.zoom! : base.zoom,
            entrada: typeof v.entrada === 'boolean' ? v.entrada : base.entrada,
            lineup: typeof v.lineup === 'boolean' ? v.lineup : base.lineup,
            pass: PASSES.some((q) => q.id === v.pass) ? v.pass! : base.pass,
            stick: STICKS.some((q) => q.id === v.stick) ? v.stick! : base.stick, radar: typeof v.radar === 'boolean' ? v.radar : base.radar,
            mano: leerMano(v.mano),
            pad: PADS.some((z) => Number(z.id) === v.pad) ? v.pad! : base.pad,
            quality: QUALITIES.some((q) => q.id === v.quality) ? v.quality! : base.quality,
        };
    } catch { return base; }
}
export function storeVideo(v: Video) {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin acceso: vale para este partido */ }
}
/** Clave nueva: la de antes guardaba bajas de un mal momento, y con eso un celular bueno arrancaba pixelado. */
const RITMO = 'g22-primera-nivel';
/** Con qué conviene dibujar en este equipo, si el partido anterior mostró que no llegaba o que le sobraba. */
export function loadRitmo(): Ritmo | null {
    try { const q = JSON.parse(localStorage.getItem(RITMO) ?? 'null') as Partial<Ritmo> | null; return q && (q.quality === 'baja' || q.quality === 'media' || q.quality === 'alta') && Number.isFinite(q.res) ? { quality: q.quality, res: q.res! } : null; } catch { return null; }
}
export function storeRitmo(a: Ritmo) { try { localStorage.setItem(RITMO, JSON.stringify({ quality: a.quality, res: a.res })); } catch { /* sin acceso: se averigua cada vez */ } }
/** Por dónde empieza la calidad automática; después se corrige midiendo. */
export function guess(coarse: boolean): Quality {
    const n = navigator as Navigator & { deviceMemory?: number }, cores = n.hardwareConcurrency || 4, mem = n.deviceMemory ?? 8;
    if (cores <= 4 && mem <= 4) return 'baja';
    return coarse || cores <= 4 || mem <= 4 ? 'media' : 'alta';
}
/** Qué cuerpos bajar en este equipo: el celular se queda con los livianos. */
export const BODY: Record<Quality, 0 | 1 | 2> = { baja: 0, media: 1, alta: 2 };
export function bodyLevel() { const q = loadVideo().quality; return BODY[q === 'auto' ? guess(matchMedia('(pointer: coarse)').matches) : q]; }
/** Sin WebGL 2 el partido no se puede dibujar: ahí volver no es abandonar. */
export const canDraw = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
