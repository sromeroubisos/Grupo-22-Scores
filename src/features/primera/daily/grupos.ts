/* La tabla entre amigos: cuántos puntos deja el partido contra el Rival de la semana. La misma cuenta en la pantalla y en el servidor. Puro. */
import { especial } from '../data/especiales.ts';
import { originalClub, type Gender, type Sport } from '../data/model.ts';
import { difficultiesOf, type Difficulty } from '../match/core.ts';
import { rivalOf } from '../season/rival.ts';

export interface Resultado { sport: Sport; gender: Gender; week: number; /** Tu diferencia. */ dif: number; /** Lo que vale tu club, como se ve. */ nivel: number; difficulty: Difficulty }
/** Cuántos entran en un grupo y en cuántos se puede estar, por deporte. */
export const GENTE = 30, GRUPOS = 5, TOPE_DIF = 150;
const CUESTA: Record<Difficulty, number> = { facil: 0, aficionado: 25, casual: 50, normal: 80, dificil: 130, leyenda: 170, extremo: 200 };
/** Sin letras ni números que se confundan. */
export const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LARGO = 6;
export const codigo = (q: string): string | null => { const c = q.toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === LARGO && [...c].every((x) => LETRAS.includes(x)) ? c : null; };

/** Lo que llega de afuera, revisado. */
export function leerResultado(q: unknown): Resultado | null {
    const r = q as Resultado; if (!r || typeof r !== 'object' || (r.sport !== 'rugby' && r.sport !== 'hockey') || (r.gender !== 'm' && r.gender !== 'f')) return null;
    if (![r.week, r.dif, r.nivel].every(Number.isInteger) || Math.abs(r.dif) > TOPE_DIF || r.nivel < 1 || r.nivel > 99 || !difficultiesOf(r.sport).some((d) => d.id === r.difficulty)) return null;
    return { sport: r.sport, gender: r.gender, week: r.week, dif: r.dif, nivel: r.nivel, difficulty: r.difficulty };
}
/** Hasta 1000: ganar, por cuánto, en qué dificultad y con cuánta desventaja. Así compiten clubes de cualquier división. */
export function puntosRival(r: Resultado): number {
    const id = rivalOf(r.sport, r.gender, r.week), rival = (especial(id) ?? originalClub(r.sport, id))?.level ?? 80, por = Math.max(-20, Math.min(25, r.dif * (r.sport === 'hockey' ? 5 : 1)));
    if (r.dif < 0) return 160 + por * 8;
    return (r.dif ? 400 : 200) + por * 8 + CUESTA[r.difficulty] + Math.round(Math.max(0, Math.min(40, rival - r.nivel)) * 5);
}
