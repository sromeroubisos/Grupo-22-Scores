/*
 * Los cien mejores del mundo de hoy, en orden, según la lista del usuario (diciembre de 2026). El orden manda en las
 * valoraciones: las escribe `scripts/primera/top-mundial.mjs` en los planteles, y los que no están quedan por debajo. Puro.
 */
import type { Pos } from './model.ts';

/** Inicial y apellido, puesto y país. */
const LISTA = `
L Bielle-Biarrey WI FRA|O Nché PI RSA|A Dupont MS FRA|A Savea TL NZL|M Marx HO RSA|J Barrett CE NZL|P du Toit TL RSA|W Jordan FB NZL|J Willis TL ENG|T Ramos FB FRA
M Jalibert AP FRA|D Sheehan HO IRL|C Kolbe WI RSA|M Lucu MS FRA|F Russell AP SCO|M Carreras WI ARG|S Feinberg-Mngomezulu AP RSA|B Earl TL ENG|T Albornoz AP ARG|D McKenzie AP NZL
C Roigard MS NZL|J Kriel CE RSA|T Attissogbe WI FRA|W Louw PI RSA|J Gibson-Park MS IRL|D de Allende CE RSA|D Willemse FB RSA|T Beirne SL IRL|T Freeman WI ENG|J Morgan TL WAL
J Piccardo CE ARG|P Lakai TL NZL|T du Toit PI RSA|S Tuipulotu CE SCO|L Ikitau CE AUS|P Matera TL ARG|J Wiese TL RSA|T Willis TL ENG|F McReight TL AUS|F Holland SL NZL
W Sititi TL NZL|M Itoje SL ENG|R Baloucoune WI IRL|S Chocobares CE ARG|F Smith AP ENG|H Pollock TL ENG|R Love AP NZL|T Menoncello CE ITA|J Canham SL AUS|F Cros TL FRA
M Jorgensen WI AUS|E Etzebeth SL RSA|O Chessum SL ENG|S McCloskey CE IRL|T Vaa'i SL NZL|S Carreras FB ARG|K Arendse WI RSA|E Hooker WI RSA|J McCarthy SL IRL|J Wainiqolo WI FIJ
F Verhaeghe SL FRA|R Nortjé SL RSA|H Keenan FB IRL|W Dearns SL JPN|J Montoya HO ARG|A Bell PI AUS|T2 Williams MS WAL|K Steyn WI SCO|A Esterhuizen CE RSA|L Rees-Zammit WI WAL
P Mauvaka HO FRA|E Meafou SL FRA|H Jones CE SCO|E de Groot PI NZL|C Taylor HO NZL|I Feyi-Waboso WI ENG|R Valetini TL AUS|S Kolisi TL RSA|K Gourgues CE FRA|C Doris TL IRL
S Barrett SL NZL|A Porter PI IRL|Q Tupaea CE NZL|G Petti SL ARG|J Tuisova CE FIJ|T Wright FB AUS|E Genge PI ENG|P Rubiolo SL ARG|H Wilson TL AUS|B Barrett FB NZL
E Papier MS RSA|C Ollivon TL FRA|M Guillard SL FRA|D Lake HO WAL|M van den Berg MS RSA|T Lomax PI NZL|J Marchand HO FRA|D Niniashvili FB GEO|J Suaalii CE AUS|A Capuozzo FB ITA`;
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
const OTROS = new Set(['club-exeter-chiefs:H.wilson']);
/** El de la lista, si el que juega en ese equipo es él. En los clubes amateurs no hay ninguno: ahí es otro que se llama igual. */
export const topOf = (team: string, first: string, last: string): Top | undefined => (/^(club|nat)-/.test(team) && !OTROS.has(`${team}:${key(first, last)}`) ? AT.get(key(first, last)) : undefined);
