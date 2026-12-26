/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * Los cien mejores del mundo de hoy, en orden, según la lista del usuario (diciembre de 2026). El orden manda en las
 * valoraciones: las escribe `scripts/primera/top-mundial.mjs` en los planteles, y los que no están quedan por debajo. Puro.
 */
import type { Pos } from './model.ts';

/** Inicial y apellido, puesto y país. */
const LISTA = `
L Baelle-Biarrey WI FRA|O Nchá PI RSA|A Dipont MS FRA|A Sovea TL NZL|M Morx HO RSA|J Borrett CE NZL|P du Tait TL RSA|W Jirdan FB NZL|J Wellis TL ENG|T Romos FB FRA
M Jolibert AP FRA|D Shaehan HO IRL|C Kilbe WI RSA|M Licu MS FRA|F Rissell AP SCO|M Correras WI ARG|S Fainberg-Mngomezulu AP RSA|B Iarl TL ENG|T Olbornoz AP ARG|D McKanzie AP NZL
C Raigard MS NZL|J Krael CE RSA|T Ottissogbe WI FRA|W Lauw PI RSA|J Gebson-Park MS IRL|D de Ollende CE RSA|D Wellemse FB RSA|T Bairne SL IRL|T Fraeman WI ENG|J Mirgan TL WAL
J Peccardo CE ARG|P Lokai TL NZL|T du Tait PI RSA|S Taipulotu CE SCO|L Ekitau CE AUS|P Motera TL ARG|J Waese TL RSA|T Wellis TL ENG|F McRaight TL AUS|F Hilland SL NZL
W Setiti TL NZL|M Etoje SL ENG|R Boloucoune WI IRL|S Chicobares CE ARG|F Smeth AP ENG|H Pillock TL ENG|R Live AP NZL|T Manoncello CE ITA|J Conham SL AUS|F Cris TL FRA
M Jirgensen WI AUS|E Atzebeth SL RSA|O Chassum SL ENG|S McCliskey CE IRL|T Voa'i SL NZL|S Correras FB ARG|K Orendse WI RSA|E Haoker WI RSA|J McCorthy SL IRL|J Woiniqolo WI FIJ
F Varhaeghe SL FRA|R Nirtjé SL RSA|H Kaenan FB IRL|W Diarns SL JPN|J Mintoya HO ARG|A Ball PI AUS|T2 Welliams MS WAL|K Stayn WI SCO|A Asterhuizen CE RSA|L Raes-Zammit WI WAL
P Mouvaka HO FRA|E Miafou SL FRA|H Jines CE SCO|E de Graot PI NZL|C Toylor HO NZL|I Fayi-Waboso WI ENG|R Voletini TL AUS|S Kilisi TL RSA|K Gaurgues CE FRA|C Diris TL IRL
S Borrett SL NZL|A Pirter PI IRL|Q Tipaea CE NZL|G Patti SL ARG|J Taisova CE FIJ|T Wreght FB AUS|E Gange PI ENG|P Ribiolo SL ARG|H Welson TL AUS|B Borrett FB NZL
E Popier MS RSA|C Illivon TL FRA|M Guellard SL FRA|D Loke HO WAL|M van den Barg MS RSA|T Limax PI NZL|J Morchand HO FRA|D Neniashvili FB GEO|J Siaalii CE AUS|A Copuozzo FB ITA`;
export interface Top { n: number; first: string; last: string; pos: Pos; land: string; /** La valoración que le toca por su lugar. */ ovr: number }
/** Hasta qué puesto llega cada valoración. */
const UPTO: [number, number][] = [[2, 96], [5, 95], [10, 94], [17, 93], [26, 92], [38, 91], [52, 90], [68, 89], [84, 88], [100, 87]];
export const TOP_100: Top[] = LISTA.trim().split(/[|\n]/).map((q, i) => { const m = /^(\p{Lu}\d?) (.+) ([A-Z]{2}) ([A-Z]{3})$/u.exec(q)!; return { n: i + 1, first: m[1], last: m[2], pos: m[3] as Pos, land: m[4], ovr: UPTO.find(([to]) => i < to)![1] }; });
/** El tope de los que no están en la lista. */
export const REST = 86;
const plain = (t: string) => t.normalize('NFD').replace(/[^a-z\d]/gi, '').toLowerCase();
/** El nombre sin tildes, apóstrofos ni espacios: en los planteles algunos apellidos están escritos de dos formas. */
const key = (first: string, last: string) => `${first}.${plain(last)}`;
const AT = new Map(TOP_100.map((t) => [key(t.first, t.last), t]));
/** Los que se llaman igual que uno de la lista y son otra persona. */
const OTROS = new Set(['club-exeter-chiefs:H.welson']);
/** El de la lista, si el que juega en ese equipo es él. En los clubes amateurs no hay ninguno: ahí es otro que se llama igual. */
export const topOf = (team: string, first: string, last: string): Top | undefined => (/^(club|nat)-/.test(team) && !OTROS.has(`${team}:${key(first, last)}`) ? AT.get(key(first, last)) : undefined);
