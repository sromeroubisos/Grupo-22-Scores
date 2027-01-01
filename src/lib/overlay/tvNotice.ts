/**
 * El aviso que se despliega desde el marcador: título, jugador y una franja que
 * va pasando datos. Sale solo en cada tanto o tarjeta (`avisos=marcador`), o a
 * mano desde el panel con lo que se escriba.
 */
import type { OverlayEvent, OverlaySide } from './matchOverlayModel.ts';
import type { OverlayFeed } from './overlayFeedTypes.ts';
import { safeImageUrl } from './safeImage.ts';
import { sameClub, splitPlayer } from './tvShow.ts';

export const TV_NOTICES = [['zocalo', 'Abajo, en una barra'], ['marcador', 'Se despliegan desde el marcador']] as const;
export type TvNotices = (typeof TV_NOTICES)[number][0];
export const readNotices = (raw: string | null | undefined): TvNotices => TV_NOTICES.find(([id]) => id === raw)?.[0] ?? 'zocalo';

export const NOTICE_ICONS = [
  ['estrella', 'Estrella'], ['acuerdo', 'Acuerdo'], ['trofeo', 'Trofeo'], ['pelota', 'Pelota'], ['camiseta', 'Camiseta'],
  ['salud', 'Salud'], ['reloj', 'Reloj'], ['amarilla', 'Tarjeta amarilla'], ['roja', 'Tarjeta roja'],
] as const;
export type NoticeIcon = (typeof NOTICE_ICONS)[number][0];

/** Un dato de la franja. Adelante va el escudo; si no hay, el número; si no, el ícono. */
export interface NoticeFact {
  icon: NoticeIcon;
  logo: string | null;
  value: string;
  title: string;
  detail: string;
}

export const MAX_FACTS = 3;
export const FACT_MS = 3_600;
/** Lo que tarda en desplegarse, antes del primer dato. */
export const OPEN_MS = 1_200;

/** Cuánto queda al aire: lo justo para que pasen todos los datos una vez. */
export const noticeSeconds = (facts: number): number => Math.ceil((OPEN_MS + Math.max(1.5, facts) * FACT_MS) / 1000);

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');

export function readFacts(raw: unknown, max = MAX_FACTS): NoticeFact[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, max).flatMap((item) => {
    const source = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    const title = clip(source.title, 40);
    if (!title) return [];
    return [{
      icon: NOTICE_ICONS.find(([id]) => id === source.icon)?.[0] ?? 'estrella',
      logo: safeImageUrl(source.logo),
      value: clip(source.value, 5),
      title,
      detail: clip(source.detail, 50),
    }];
  });
}

const PLURAL: Record<string, string> = { try: 'Tries', goal: 'Goles', penalty_goal: 'Penales', drop_goal: 'Drops', conversion: 'Conversiones', touchdown: 'Touchdowns' };
const CARD: Record<string, NoticeIcon> = { yellow_card: 'amarilla', red_card: 'roja' };
const samePlayer = (a: string | null, b: string | null) => Boolean(a && b) && sameClub(splitPlayer(a!).name, splitPlayer(b!).name);

/**
 * Los datos de un tanto o una tarjeta. Solo lo que está cargado: cómo va el
 * partido, cuántos lleva el jugador hoy y cuánto suma en el torneo.
 */
export function eventFacts({ event, events, teams, leaders, t }: {
  event: OverlayEvent;
  events: readonly OverlayEvent[];
  teams: Record<OverlaySide, { name: string; short: string; score: number | null }>;
  leaders: OverlayFeed | null;
  t: (text: string) => string;
}): NoticeFact[] {
  const { home, away } = teams;
  const card = CARD[event.type];
  const facts: NoticeFact[] = [{
    icon: card ?? (event.type === 'substitution' ? 'camiseta' : 'pelota'), logo: null, value: '',
    title: `${home.short} ${home.score ?? 0} - ${away.score ?? 0} ${away.short}`,
    detail: [event.minute !== null ? `${event.minute}'` : null, t('Así va el partido')].filter(Boolean).join(' · '),
  }];
  const upTo = events.filter((other) => other.type === event.type && other.team === event.team && other.order <= event.order);
  const mine = upTo.filter((other) => samePlayer(other.player, event.player)).length;
  if (PLURAL[event.type] && mine > 1) facts.push({ icon: 'estrella', logo: null, value: String(mine), title: t(PLURAL[event.type]), detail: t('En el partido') });
  if (card && upTo.length > 1) facts.push({ icon: card, logo: null, value: String(upTo.length), title: t(card === 'roja' ? 'Rojas' : 'Amarillas'), detail: t('Del equipo en el partido') });
  const list = leaders?.leaders;
  const row = !card && event.team && event.type !== 'substitution'
    ? list?.rows.find((item) => samePlayer(item.name, event.player) && (!item.club || sameClub(item.club, teams[event.team!].name))) : null;
  if (row && list) facts.push({ icon: 'trofeo', logo: null, value: String(row.value), title: t(list.unit === 'pts' ? 'Puntos' : list.unit), detail: t('En el torneo') });
  return facts;
}
