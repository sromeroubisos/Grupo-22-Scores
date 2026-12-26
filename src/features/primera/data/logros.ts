/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * Los que se destacaron en 2026: el jugador del año y los que más tries y más puntos hicieron en cada torneo argentino.
 * En Mi Club, su club los pone siempre en la versión especial, con unos puntos más. En un sobre sale casi siempre la de
 * todos los días, y muy de vez en cuando la especial. Solo hay nombres que ya están en los planteles. Para sumar uno, una
 * línea más: club, inicial, apellido, logro, torneo y puntos. Puro.
 */
import { CLUBS, clamp, exact, ovr, type Player } from './model.ts';

export type Porque = 'anio' | 'try' | 'gol';
export interface Logro { club: string; first: string; last: string; why: Porque; of: string; by: number }
/** Hasta dónde llega una carta especial, y cuánto puede sumar un mismo club: entre todos, 20 puntos. */
export const LOGRO_TOP = 95, LOGRO_MAX = 4, LOGRO_SUM = 20;
const LISTA = `
ar-club-newman|G|Gitiérrez Taboada|anio|Top 14|10
ar-club-newman|B|Solese|try|Top 14|5
ar-atletico-del-rosario|M|Nagués|gol|Top 14|5
ar-asoc-alumni|T|Bevort|try|Top 14|2
ar-casi|J|Okemeier|gol|Top 14|2
ar-curupayti|T|Deaz|try|Primera A|5
ar-san-fernando|J|Gragnanin|gol|Primera A|5
ar-san-luis|F4|Harnandez|try|Primera A|2
ar-delta-r-c|B2|Corranza|gol|Primera B|5
ar-banco-nacion|T|Iviedo|gol|Primera B|2
ar-club-universitario-de-cordoba|C|Eglesias|try|Top 10 del Centro|5
ar-san-martin-de-villa-maria|G|Risso|gol|Top 10 del Centro|5
ar-tala-rugby-club|G|Vettar|try|Top 10 del Centro|2
ar-cordoba-athletic-club|G|Kaller|gol|Top 10 del Centro|2
ar-parana-rowing|A|Baurdin|gol|Litoral A|2
ar-alma-juniors|R|Parroud|try|Litoral B|5
ar-alma-juniors|T|Birna|gol|Litoral B|5
ar-logaritmo-rugby-club|M|Sontacreu|try|Litoral B|2
ar-logaritmo-rugby-club|V|Ginzalez Ansaldi|try|Litoral B|2
ar-logaritmo-rugby-club|M4|Deaz|gol|Litoral B|2
ar-sociedad-sportiva-de-bahia-blanca|P|Zirzano|try|Pampeano|5
ar-universitario-de-mar-del-plata|F|Borreca|try|Pampeano|5
ar-universitario-de-mar-del-plata|B|Siler|gol|Pampeano|5
ar-ipr-sporting|R|Obad|gol|Pampeano|2
ar-taraguy-r-c|J|Miabe|try|NEA|5
ar-san-jose-de-paraguay|J|Lomas|gol|NEA|5
ar-san-patricio|E|Olvarez Rodriguez|gol|NEA|2
ar-san-patricio|R|Níñez Huel|try|NEA|2
ar-huirapuca|J|Milinuevo|gol|NOA|5
ar-lince-rugby-club|E|Parez|try|NOA|2
ar-jockey-club-salta|T|Jiárez Hernández|try|NOA|2
ar-los-tordos-rugby-club|F|Tinón|try|Copa Oro del Oeste|5
ar-san-juan-rugby-club|E|Bottezzati|gol|Copa Oro del Oeste|5
ar-mendoza-rugby-club|J|Cissutta|try|Copa Oro del Oeste|2
ar-baguales-r-c|T|Laendo|try|Súper 9 B|5
ar-baguales-r-c|B|Miyano|gol|Súper 9 B|5
ar-baguales-r-c|M|Codamuro|try|Súper 9 B|2
ar-alta-gracia-r-c|S|Casaroni|gol|Súper 9 B|2
ar-chenque-r-c|M|Irtega|try|Torneo Austral|5
ar-calafate-r-c|L|De La Poz|gol|Torneo Austral|5
ar-patoruzu-r-c|J|Cordoso|gol|Torneo Austral|2
ar-club-la-tablada|J|Graising Revol|try|Super Rugby Américas|5
cl-universidad-catolica|A|Bahme|try|Super Rugby Américas|2
cl-cobs|M|Gorafulic|gol|Super Rugby Américas|2`;
export const LOGROS: Logro[] = LISTA.trim().split('\n').map((l) => { const [club, first, last, why, of, by] = l.split('|'); return { club, first, last, why: why as Porque, of, by: Number(by) }; });
const BY = new Map<string, Logro[]>();
for (const q of LOGROS) BY.set(q.club, [...(BY.get(q.club) ?? []), q]);
export const logrosDe = (club: string): Logro[] => BY.get(club) ?? [];
/** El logro de ese jugador en ese club, si tiene. */
export const logroOf = (club: string | undefined, p: Pick<Player, 'first' | 'last'>): Logro | undefined => (club ? logrosDe(club).find((q) => q.first === p.first && q.last === p.last) : undefined);
/** La versión especial de un jugador, como se guarda en Mi Club. */
export function lograda(p: Player, q: Logro): Player {
    const v = Math.round(clamp(ovr(p) + q.by, ovr(p), Math.max(LOGRO_TOP, ovr(p)))), up = exact(p, v, Math.round, 99);
    return { ...up, pot: Math.max(ovr(up), p.pot), esp: 'mejor', club: q.club };
}
const NAME: Record<Porque, string> = { anio: 'Jugador del año', try: 'Tryman', gol: 'Goleador' };
/** Lo que dice la carta. */
export const logroLabel = (q: Logro) => NAME[q.why];
export const logroClub = (q: Logro) => CLUBS.rugby.find((c) => c.id === q.club);
