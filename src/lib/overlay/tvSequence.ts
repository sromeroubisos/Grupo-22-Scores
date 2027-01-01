/**
 * Placas a pantalla completa («Ya empezamos», publicidad…) y secuencias: varias
 * pantallas seguidas, cada una unos segundos, mandadas con un solo toque.
 */
import type { TvBackdrop } from './tvMotion.ts';
import type { TvAvailable, TvScene, TvSceneId } from './tvShow.ts';

/* ─── placas ─── */

export interface TvCard {
  title: string;
  /** 0 = queda hasta que la saquen. */
  seconds: number;
  backdrop: TvBackdrop;
  /** Con los escudos de los dos clubes debajo. */
  clubs: boolean;
}

export const TV_CARDS: readonly TvCard[] = [
  { title: 'En breve arrancamos', seconds: 0, backdrop: 'ondas', clubs: true },
  { title: 'Ahora se viene', seconds: 6, backdrop: 'velocidad', clubs: true },
  { title: 'Ya empezamos', seconds: 5, backdrop: 'estadio', clubs: true },
  { title: 'Espacio publicitario', seconds: 5, backdrop: 'marca', clubs: false },
  { title: 'Fin del espacio publicitario', seconds: 5, backdrop: 'marca', clubs: false },
  { title: 'Volvemos en minutos', seconds: 0, backdrop: 'ondas', clubs: false },
  { title: 'Ya volvimos', seconds: 5, backdrop: 'rombos', clubs: true },
  { title: 'Evento terminado', seconds: 0, backdrop: 'confeti', clubs: true },
  { title: 'Gracias por acompañarnos', seconds: 0, backdrop: 'trama', clubs: false },
];

/** Cómo se dibuja un título: el de la lista trae su fondo, uno escrito a mano va con luces. */
export const cardLook = (title: string): Pick<TvCard, 'backdrop' | 'clubs'> => TV_CARDS.find((card) => card.title === title) ?? { backdrop: 'luces', clubs: true };

/* ─── secuencias ─── */

export interface TvStep {
  id: TvSceneId;
  seconds: number;
  /** Solo en las placas. */
  title: string;
}

/** Lo que puede ir adentro de una secuencia: pantallas completas que no piden escribir nada. */
export const STEP_SCENES = ['placa', 'presentacion', 'datosLocal', 'datosVisita', 'duelo', 'local', 'visita', 'canchaLocal', 'canchaVisita', 'estadisticas', 'tabla', 'goleadores', 'fecha', 'entretiempo', 'final'] as const satisfies readonly TvSceneId[];
export const MAX_STEPS = 12;

const step = (id: TvSceneId, seconds: number, title = ''): TvStep => ({ id, seconds, title });

export const TV_SEQUENCES: ReadonlyArray<{ id: string; label: string; hint: string; steps: TvStep[] }> = [
  { id: 'previa', label: 'La previa', hint: 'Ahora se viene, los equipos, sus datos, las formaciones y Ya empezamos.',
    steps: [step('placa', 5, 'Ahora se viene'), step('presentacion', 8), step('datosLocal', 8), step('datosVisita', 8), step('duelo', 10), step('local', 10), step('visita', 10), step('tabla', 10), step('placa', 5, 'Ya empezamos')] },
  { id: 'equipos', label: 'Los dos equipos', hint: 'Datos de uno, datos del otro y mano a mano.', steps: [step('datosLocal', 8), step('datosVisita', 8), step('duelo', 10)] },
  { id: 'entretiempo', label: 'Entretiempo', hint: 'Resultado, estadísticas, goleadores, otros partidos y Ya volvimos.',
    steps: [step('entretiempo', 10), step('estadisticas', 12), step('goleadores', 10), step('fecha', 10), step('placa', 5, 'Ya volvimos')] },
  { id: 'cierre', label: 'Cierre', hint: 'Final, estadísticas, tabla, otros partidos y el saludo.',
    steps: [step('final', 12), step('estadisticas', 12), step('tabla', 12), step('fecha', 10), step('placa', 8, 'Gracias por acompañarnos')] },
];

export function readSteps(raw: unknown): TvStep[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_STEPS).flatMap((item) => {
    const source = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    const id = STEP_SCENES.find((scene) => scene === source.id);
    const title = typeof source.title === 'string' ? source.title.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60) : '';
    if (!id || (id === 'placa' && !title)) return [];
    const seconds = Math.trunc(Number(source.seconds));
    return [{ id, seconds: Number.isFinite(seconds) ? Math.min(60, Math.max(3, seconds)) : 8, title: id === 'placa' ? title : '' }];
  });
}

export const stepsSeconds = (steps: readonly TvStep[]) => steps.reduce((sum, item) => sum + item.seconds, 0);

/**
 * En qué pantalla va la secuencia. Lo que no tiene datos se saltea sin dejar un
 * hueco; `null` cuando ya terminó.
 */
export function sequenceScene(scene: TvScene, available: TvAvailable, nowMs: number): TvScene | null {
  const start = Date.parse(scene.at);
  let from = start;
  for (const item of (scene.steps ?? []).filter((candidate) => available[candidate.id])) {
    const until = from + item.seconds * 1000;
    if (nowMs < until) return { ...scene, id: item.id, at: new Date(from).toISOString(), seconds: item.seconds, title: item.title, steps: undefined };
    from = until;
  }
  return null;
}
