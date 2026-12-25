/*
 * Las leyendas del rugby: gente que ya no juega, en su mejor momento. Lomu y Carter son los mejores. Las valoraciones son
 * una estimación propia. Como en todos los planteles, solo la inicial y el apellido. Puro.
 */
import { HAIR, SKIN, starPlayer, type Player, type Pos } from './model.ts';

/** Por puesto: inicial/apellido/valoración/país/tono de piel/pelo. Los que patean a los palos llevan una k. */
const LISTA: [Pos, string][] = [
    ['PI', 'O/du Randt/93/RSA/0/3,J/Leonard/92/ENG/0/2,C/Hayman/91/NZL/0/2,T/Mtawarira/91/RSA/5/0,T/Woodcock/90/NZL/0/2,F/Cotton/90/ENG/0/1,G/Price/90/WAL/0/1,M/Castrogiovanni/88/ITA/1/0,R/Roncero/88/ARG/1/0,O/Hasan/87/ARG/1/0'],
    ['HO', 'S/Fitzpatrick/96/NZL/0/1,K/Wood/94/IRL/0/3,B/du Plessis/92/RSA/0/3,J/Smit/91/RSA/0/2,P/Kearns/91/AUS/0/2,M/Ledesma/90/ARG/1/1,R/Ibañez/90/FRA/1/0'],
    ['SL', 'C/Meads/96/NZL/0/1,J/Eales/96/AUS/0/3,M/Johnson/96/ENG/0/1,V/Matfield/95/RSA/0/1,W/McBride/94/IRL/0/1,P/O’Connell/94/IRL/0/3,S/Whitelock/94/NZL/0/1,A/Wyn Jones/94/WAL/0/3,F2/du Preez/93/RSA/0/1,B/Botha/92/RSA/0/2,F/Pelous/91/FRA/0/1,P/Albacete/88/ARG/1/1'],
    ['TL', 'R/McCaw/97/NZL/0/2,M/Jones/96/NZL/3/0,Z/Brooke/95/NZL/2/0,D/Pocock/95/AUS/0/3,K/Read/95/NZL/0/3,S/Parisse/94/ITA/1/1,G/Smith/94/AUS/2/0,T/Dusautoir/94/FRA/3/0,W/Shelford/94/NZL/2/0,L/Dallaglio/93/ENG/0/1,R/Hill/93/ENG/0/2,S/Burger/93/RSA/0/4,J/Rives/93/FRA/0/4,M/Davies/93/WAL/0/1,J/Fernández Lobbe/91/ARG/1/1,M/Gorgodze/89/GEO/0/1,G/Longo/88/ARG/1/0'],
    ['MS', 'G/Edwards/97/WAL/0/1,J/van der Westhuizen/95/RSA/0/2,F/du Preez/94/RSA/0/2,G/Gregan/93/AUS/3/0,N/Farr-Jones/93/AUS/0/2,A/Pichot/92/ARG/1/0,F/Galthié/91/FRA/1/1'],
    ['AP', 'D/Carter/98/NZL/0/2/k,J/Wilkinson/97/ENG/0/4/k,H/Porta/96/ARG/1/0/k,B/John/95/WAL/0/1/k,P/Bennett/94/WAL/0/1/k,M/Lynagh/94/AUS/0/4/k,J/Sexton/94/IRL/0/2/k,S/Larkham/93/AUS/0/2,G/Fox/93/NZL/0/2/k,N/Botha/93/RSA/0/3/k,J/Kyle/93/IRL/0/2,J/Hernández/92/ARG/1/1/k,A/Mehrtens/91/NZL/0/3/k,D/Dominguez/90/ITA/1/0/k'],
    ['CE', 'B/O’Driscoll/97/IRL/0/2,P/Sella/95/FRA/1/0,M/Nonu/95/NZL/3/0,T/Horan/95/AUS/0/2,D/Gerber/95/RSA/0/2,C/Smith/94/NZL/0/1,M/Gibson/94/WAL/0/1,T/Umaga/93/NZL/3/0,F/Contepomi/92/ARG/1/1/k,J/Guscott/92/ENG/3/0,F/Bunce/92/NZL/2/0,W/Greenwood/91/ENG/0/2'],
    ['WI', 'J/Lomu/98/NZL/3/0,D/Campese/97/AUS/1/1,B/Habana/96/RSA/3/0,S/Williams/95/WAL/0/2,G/Davies/94/WAL/0/1,J/Kirwan/94/NZL/0/3,J/Wilson/94/NZL/0/3,J/Robinson/94/ENG/2/0,J/Rokocoko/93/NZL/4/0,R/Underwood/92/ENG/2/0,D/Howlett/92/NZL/1/0,R/Caucaunibuca/92/FIJ/4/0,B/Lima/90/SAM/3/0,D/Cuesta Silva/88/ARG/1/1'],
    ['FB', 'S/Blanco/96/FRA/2/0,J/Williams/96/WAL/0/1,C/Cullen/96/NZL/1/1,G/Hastings/93/SCO/0/1/k,B/Smith/93/NZL/0/2,A/Irvine/92/SCO/0/3/k,M/Muliaina/92/NZL/3/0,C/Latham/92/AUS/0/3,P/Montgomery/91/RSA/0/4/k,I/Corleto/90/ARG/1/1'],
];
/** Una leyenda. `id` sale del nombre: es siempre el mismo. */
export interface Legend { id: string; first: string; last: string; pos: Pos; ovr: number; land: string; skin: string; hair: string; kicks: boolean }
export const LEGENDS: Legend[] = LISTA.flatMap(([pos, row]) => row.split(',').map((q): Legend => {
    const [first, last, v, land, skin, hair, k] = q.split('/');
    return { id: `leg-${pos}-${first}-${last}`.toLowerCase().normalize('NFD').replace(/[^a-z\d-]/g, ''), first, last, pos, ovr: Number(v), land, skin: SKIN[Number(skin)], hair: HAIR[Number(hair)], kicks: k === 'k' };
}));
/** Al que se puede fichar, en la escala mundial. Llega con 28 años: el resto de la carrera la hace en tu club. */
export function legendPlayer(q: Legend, id = q.id): Player {
    const p = starPlayer(id, q.pos, { first: q.first, last: q.last, ovr: q.ovr, age: 28, ...(q.kicks ? { tag: 'k' } : {}) }, q.land);
    return { ...p, look: { ...p.look, skin: q.skin, hair: q.hair }, leg: 1, ...(q.land !== 'ARG' ? { from: q.land } : {}) };
}
/** Las que no están en esa lista de nombres. */
export const legendsLeft = (has: (first: string, last: string) => boolean): Legend[] => LEGENDS.filter((q) => !has(q.first, q.last));
