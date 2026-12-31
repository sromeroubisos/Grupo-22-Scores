/*
 * La vida del club fuera de la cancha: patrocinador, dirigencia y sus objetivos, cuerpo técnico e hinchada.
 * Los textos y los efectos son datos; `club.ts` los aplica.
 */
import type { Rng } from '../../career/engine/random.ts';
import { clamp, type Sport } from '../data/model.ts';

/* ---------- cuerpo técnico: cobra por partido, no se compra ---------- */
export type Role = 'fisico' | 'ojeador' | 'formador';
export const STAFF: { id: Role; label: string; hint: string }[] = [
    { id: 'fisico', label: 'Preparador físico', hint: 'Los titulares terminan los partidos menos cansados.' },
    { id: 'ojeador', label: 'Ojeador', hint: 'En el mercado, más nombres, mejores y también de otros países. En un club amateur, se acerca mejor gente.' },
    { id: 'formador', label: 'Entrenador de juveniles', hint: 'Los menores de 22 que juegan mejoran durante la temporada.' },
];
export const MAX_STAFF = 3;
export const NO_STAFF = (): Record<Role, number> => ({ fisico: 0, ojeador: 0, formador: 0 });
/** Lo que cobra por partido alguien de nivel `lv`, según lo que mueve la división. */
export const staffPay = (lv: number, purse: number) => Math.round(purse * [0, 0.09, 0.2, 0.34][lv]);
export const staffCost = (s: Record<Role, number>, purse: number) => STAFF.reduce((v, r) => v + staffPay(s[r.id], purse), 0);

/** El sueldo de un jugador, para verlo antes de ficharlo. */
export const wageText = (w: { plays: number; rests: number }) => `Cobra ${w.plays} créditos por partido y ${w.rests} créditos en la reserva.`;

/** De dónde trae gente el ojeador, y cómo se lee. */
export const SCOUTED: Record<Sport, Record<string, string>> = {
    rugby: { NZL: 'Nueva Zelanda', RSA: 'Sudáfrica', FIJ: 'Fiyi', AUS: 'Australia', SAM: 'Samoa', TGA: 'Tonga', ENG: 'Inglaterra', GEO: 'Georgia', FRA: 'Francia', URU: 'Uruguay', CHI: 'Chile' },
    hockey: { NED: 'Países Bajos', GER: 'Alemania', AUS: 'Australia', IND: 'India', BEL: 'Bélgica', ESP: 'España', ENG: 'Inglaterra', NZL: 'Nueva Zelanda', RSA: 'Sudáfrica', CHI: 'Chile', URU: 'Uruguay' },
};

/* ---------- patrocinador: uno por temporada ---------- */
export interface Sponsor { name: string; kind: 'fijo' | 'victoria' | 'meta'; pay: number; /** Puesto que hay que alcanzar. */ top?: number }
const BRANDS = ['Panadería La Esquina', 'Ferretería Don Aldo', 'Transportes del Litoral', 'Aguas del Valle', 'Bodega Tres Lomas', 'Óptica Central', 'Molinos del Sur', 'Farmacia San Roque', 'Turismo Cordillera', 'Imprenta Moderna', 'Lácteos El Ombú', 'Seguros Horizonte'];
export function sponsorsFor(rng: Rng, purse: number, games: number, top: number): Sponsor[] {
    const l = BRANDS.slice(), name = () => l.splice(rng.int(0, l.length - 1), 1)[0], v = purse * rng.float(0.92, 1.08);
    return [
        { name: name(), kind: 'fijo', pay: Math.round(v * 0.24) },
        { name: name(), kind: 'victoria', pay: Math.round(v * 0.36) },
        { name: name(), kind: 'meta', pay: Math.round((v * 0.34 * games) / 10) * 10, top },
    ];
}
export const sponsorText = (s: Sponsor) => (s.kind === 'fijo' ? `${s.pay} créditos por partido, pase lo que pase.` : s.kind === 'victoria' ? `${s.pay} créditos por cada victoria.` : `${s.pay} créditos si terminás entre los ${s.top} primeros.`);

/* ---------- objetivos ---------- */
/** Lo que se cuenta en la temporada para saber si se cumplieron. */
export interface Run { wins: number; cup: number; young: number; scored: number; streak: number; best: number; /** Jóvenes que mejoraron, obras hechas y obras en el estadio, en el Modo carrera. */ crecen?: number; obras?: number; estadio?: number; /** Cómo terminó: con el año cerrado. */ move?: number }
export const NEW_RUN = (): Run => ({ wins: 0, cup: 0, young: 0, scored: 0, streak: 0, best: 0 });
export interface Goal { kind: 'puesto' | 'copa' | 'juveniles' | 'racha' | 'anotar' | 'salvarse' | 'ultimo' | 'ascenso' | 'crecer' | 'obra' | 'estadio'; n: number; pay: number }
export function goalText(g: Goal, sport: Sport): string {
    switch (g.kind) {
        case 'puesto': return g.n === 1 ? 'Salir campeón' : `Terminar entre los ${g.n} primeros`;
        case 'copa': return `Pasar ${g.n} ${g.n === 1 ? 'ronda' : 'rondas'} de copa`;
        case 'juveniles': return `Poner de titular ${g.n} veces a menores de 22`;
        case 'racha': return `Ganar ${g.n} seguidos`;
        case 'salvarse': return 'No descender';
        case 'ultimo': return 'No salir último';
        case 'ascenso': return 'Ascender';
        case 'crecer': return g.n === 1 ? 'Hacer mejorar a un menor de 23' : `Hacer mejorar a ${g.n} menores de 23`;
        case 'obra': return 'Mejorar una instalación o el estadio';
        case 'estadio': return 'Empezar una obra en el estadio';
        case 'anotar': return `Hacer ${g.n} ${sport === 'rugby' ? 'tries' : 'goles'}`;
    }
}
export const goalAt = (g: Goal, r: Run, pos: number) => ({ puesto: pos, copa: r.cup, juveniles: r.young, racha: r.best, anotar: r.scored, salvarse: pos, ultimo: pos, ascenso: pos, crecer: r.crecen ?? 0, obra: r.obras ?? 0, estadio: r.estadio ?? 0 })[g.kind];
/** Los que se miden en la tabla. */
export const enTabla = (g: Goal) => g.kind === 'puesto' || g.kind === 'salvarse' || g.kind === 'ultimo' || g.kind === 'ascenso';
export const goalDone = (g: Goal, r: Run, pos: number) => (g.kind === 'ascenso' ? r.move === -1 : g.kind === 'salvarse' && r.move !== undefined ? r.move <= 0 : enTabla(g) ? pos > 0 && pos <= g.n : goalAt(g, r, pos) >= g.n);
/** `rank`: en qué puesto está el plantel propio entre los de la división, por nivel. */
export function goalsFor(rng: Rng, sport: Sport, purse: number, rank: number, games: number, /** No hay copa. */ solo = false): Goal[] {
    const pay = (k: number) => Math.round((purse * k) / 10) * 10;
    const rest: Goal[] = [
        { kind: 'copa', n: rank <= 3 ? 2 : 1, pay: pay(1.6) },
        { kind: 'juveniles', n: games * 2, pay: pay(1.4) },
        { kind: 'racha', n: rank <= 3 ? 4 : 3, pay: pay(1.5) },
        { kind: 'anotar', n: Math.round(games * (sport === 'rugby' ? 2.6 : 2) * (rank <= 4 ? 1.15 : 0.9)), pay: pay(1.4) },
    ];
    if (solo) rest.shift();
    const a = rng.int(0, rest.length - 1), one = rest.splice(a, 1)[0];
    return [{ kind: 'puesto', n: clamp(rank - 1, 1, 8), pay: pay(2.6) }, one, rng.pick(rest)];
}

/* ---------- hinchada ---------- */
/** Cuánto cambia la recaudación de local: con la gente enojada va menos público. */
export const crowd = (fans: number) => 0.6 + fans * 0.008;
export const fansWord = (f: number) => (f >= 80 ? 'Llena la cancha' : f >= 60 ? 'Contenta' : f >= 40 ? 'Acompaña' : f >= 20 ? 'Impaciente' : 'Enojada');

/* ---------- dirigencia ---------- */
/** De la confianza sale el presupuesto: con la dirigencia en contra, cada partido deja menos. */
export const budgetOf = (trust: number) => (trust >= 75 ? 1.05 : trust >= 40 ? 1 : trust >= 20 ? 0.95 : 0.9);
export const trustWord = (t: number) => (t >= 75 ? 'Te respalda' : t >= 40 ? 'Conforme' : t >= 20 ? 'Con dudas' : 'Perdió la paciencia');
export const budgetText = (t: number) => { const k = Math.round((budgetOf(t) - 1) * 100); return k > 0 ? `Pone un ${k}% más por partido.` : k < 0 ? `Recortó el presupuesto: cada partido deja un ${-k}% menos.` : 'El presupuesto es el normal.'; };
/** Cuánto cambia la confianza al cerrar el año, por objetivos cumplidos y por subir o bajar. */
export const verdict = (goals: number, move: number) => [-18, -9, 1, 9][clamp(goals, 0, 3)] + (move < 0 ? 8 : move > 0 ? -14 : 0);

/* Las decisiones viven en su archivo. */
export { chances, DILEMMAS, effectText, VOICE, type Dilemma, type Effect, type Option } from './decisions.ts';
