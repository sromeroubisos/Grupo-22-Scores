/* El desafío a un amigo, del lado del navegador: tomarlo de la dirección y mandarlo. */
import { originalClub, type Sport } from '@/features/primera/data/model';
import { codificar, difDe, leerReto, type Reto } from '@/features/primera/daily/reto';
import { tr } from './idioma/tr';

const MARCA = '#reto=';
/** Espera acá aunque el juego se vuelva a armar, por ejemplo al cambiar de idioma. */
let espera: Reto | 'roto' | null = null;
/** El desafío con el que se entró, si hay. Lo saca de la dirección: al recargar no vuelve a aparecer. */
export function tomarReto(sport: Sport): Reto | 'roto' | null {
    const h = window.location.hash;
    if (h.startsWith(MARCA)) { const r = leerReto(h.slice(MARCA.length)); espera = r && r.sport === sport ? r : 'roto'; try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } catch { /* queda en la dirección */ } }
    return espera;
}
export const soltarReto = () => { espera = null; };
export const enlace = (r: Reto) => `${window.location.origin}/juegos/minijuegos/primera-${r.sport}${MARCA}${codificar(r)}`;
/** Lo manda por donde la persona elija; si el dispositivo no puede, lo copia. `no`: ninguna de las dos. */
export async function mandarReto(r: Reto): Promise<'enviado' | 'copiado' | 'cancelado' | 'no'> {
    const url = enlace(r), con = originalClub(r.sport, r.side ? r.away : r.home)?.name ?? '', d = difDe(r, r.score), s = `${r.score[r.side]}-${r.score[r.side ? 0 : 1]}`, juego = r.sport === 'rugby' ? 'Primera Rugby' : 'Primera Hockey';
    const text = tr(d > 0 ? `Gané ${s} con ${con} en ${juego}. Mejoralo si podés.` : `Hice ${s} con ${con} en ${juego}. Mejoralo si podés.`);
    if (typeof navigator.share === 'function') try { await navigator.share({ text, url }); return 'enviado'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelado'; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copiado'; } catch { return 'no'; }
}
