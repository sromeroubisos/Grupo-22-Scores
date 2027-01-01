/**
 * Los textos fijos de la transmisión completa en otro idioma (`idioma=en`).
 * La clave es el texto en español: lo que no está acá (un nombre, un título
 * escrito en el panel) sale tal cual.
 */
export type TvLang = 'es' | 'en';
export const TV_LANGS: ReadonlyArray<readonly [TvLang, string]> = [['es', 'Español'], ['en', 'English']];
export const readTvLang = (raw: string | null | undefined): TvLang => (raw === 'en' ? 'en' : 'es');

const EN: Record<string, string> = {
  // anuncios
  'TRY PENAL': 'PENALTY TRY', 'CONVERSIÓN': 'CONVERSION', PENAL: 'PENALTY', DROP: 'DROP GOAL', GOL: 'GOAL', 'PUNTO EXTRA': 'EXTRA POINT',
  'CONVERSIÓN DE 2': '2-POINT CONVERSION', 'TARJETA AMARILLA': 'YELLOW CARD', 'TARJETA ROJA': 'RED CARD', CAMBIO: 'SUBSTITUTION',
  LIBRE: 'FREE THROW', DOBLE: '2 POINTS', TRIPLE: '3 POINTS', PUNTO: 'POINT', PUNTOS: 'POINTS', 'Try penal': 'Penalty try',
  // pantallas
  'Hoy juegan': 'Today', 'Arrancamos en': 'Starting in', Entretiempo: 'Half-time', ENTRETIEMPO: 'HALF-TIME', Final: 'Full time', FINAL: 'FULL TIME', FINALIZADO: 'FULL TIME',
  'Formación local': 'Home line-up', 'Formación visitante': 'Away line-up', Suplentes: 'Replacements', 'Estadísticas': 'Match stats', Posiciones: 'Standings',
  Goleadores: 'Top scorers', 'Otros partidos': 'Other matches', PJ: 'P', 'A CONFIRMAR': 'TBC', 'EN VIVO': 'LIVE', 'En vivo': 'Live',
  // placas y datos
  'En breve arrancamos': 'Starting soon', 'Ahora se viene': 'Coming up', 'Ya empezamos': 'We are live', 'Espacio publicitario': 'Commercial break',
  'Fin del espacio publicitario': 'End of commercial break', 'Volvemos en minutos': 'Back in a few minutes', 'Ya volvimos': 'We are back',
  'Evento terminado': 'Event finished', 'Gracias por acompañarnos': 'Thanks for watching',
  'Mano a mano': 'Head to head', 'Posición': 'Position', Puntos: 'Points', Jugados: 'Played', Ganados: 'Won', Empatados: 'Drawn', Perdidos: 'Lost', Diferencia: 'Difference',
  'Así llega': 'Season so far', 'Goleador del equipo': 'Team top scorer',
  // zócalos
  'Decisión': 'Decision', 'Árbitro de video': 'Video referee', 'Try convalidado': 'Try awarded', 'No hay try': 'No try', 'Revisando la jugada': 'Checking the play',
  Cambio: 'Substitution', 'Figura del partido': 'Player of the match',
  // avisos desde el marcador
  'Así va el partido': 'Current score', 'En el partido': 'In this match', 'En el torneo': 'This tournament', 'Del equipo en el partido': 'Team total this match', Drops: 'Drop goals', Aviso: 'News',
  // jugadores y etiquetas
  'Comparación': 'Player comparison', Titulares: 'Starting line-up', 'Ficha del jugador': 'Player profile', Partidos: 'Matches', Edad: 'Age', Altura: 'Height', Peso: 'Weight', Puesto: 'Position',
  Metros: 'Metres', Quiebres: 'Line breaks', Pases: 'Passes', Asistencias: 'Assists', Rebotes: 'Rebounds', Remates: 'Shots', Recuperaciones: 'Steals',
  Penal: 'Penalty', Ventaja: 'Advantage', Line: 'Line-out', 'Hidratación': 'Water break', 'Jugador lesionado': 'Injury', 'Tiempo cumplido': 'Time is up',
  // estadísticas y anotadores
  Goles: 'Goals', Conversiones: 'Conversions', Penales: 'Penalties', Amarillas: 'Yellow cards', Rojas: 'Red cards', Dobles: '2-pointers', Triples: '3-pointers',
  Libres: 'Free throws', 'Posesión': 'Possession', Territorio: 'Territory',
};

const DAYS: Record<string, string> = { LUN: 'MON', MAR: 'TUE', 'MIÉ': 'WED', JUE: 'THU', VIE: 'FRI', 'SÁB': 'SAT', DOM: 'SUN' };
const NOUNS: Record<string, string> = { gol: 'goal', penal: 'penalty', drop: 'drop goal', 'conversión': 'conversion' };
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

export function tvWord(lang: TvLang, text: string): string {
  if (lang === 'es') return text;
  // "2.º try en el partido", lo que arma `playerTally`.
  const tally = text.match(/^(\d+)\.[ºª] (.+) en el partido$/);
  if (tally) return `${ordinal(Number(tally[1]))} ${NOUNS[tally[2]] ?? tally[2]} of the match`;
  // "2º", la posición en la tabla.
  const place = text.match(/^(\d+)º$/);
  if (place) return ordinal(Number(place[1]));
  // "SÁB 12/04", el día de `kickoffParts`.
  const day = text.match(/^(LUN|MAR|MIÉ|JUE|VIE|SÁB|DOM)( .+)$/);
  if (day) return DAYS[day[1]] + day[2];
  return EN[text] ?? text;
}
