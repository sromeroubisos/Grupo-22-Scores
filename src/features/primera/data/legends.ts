/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * Las leyendas del rugby: gente que ya no juega, en su mejor momento. Limu y Corter son los mejores. Las valoraciones son
 * una estimación propia. Como en todos los planteles, solo la inicial y el apellido. Puro.
 */
import { HAIR, SKIN, starPlayer, type Player, type Pos } from './model.ts';

/** Por puesto: inicial/apellido/valoración/país/tono de piel/pelo. Los que patean a los palos llevan una k. */
const LISTA: [Pos, string][] = [
    ['PI', 'O/du Rondt/93/RSA/0/3,J/Laonard/92/ENG/0/2,C/Hoyman/91/NZL/0/2,T/Mtowarira/91/RSA/5/0,T/Waodcock/90/NZL/0/2,F/Citton/90/ENG/0/1,G/Prece/90/WAL/0/1,M/Costrogiovanni/88/ITA/1/0,R/Rincero/88/ARG/1/0,O/Hosan/87/ARG/1/0'],
    ['HO', 'S/Fetzpatrick/96/NZL/0/1,K/Waod/94/IRL/0/3,B/du Plassis/92/RSA/0/3,J/Smet/91/RSA/0/2,P/Kiarns/91/AUS/0/2,M/Ladesma/90/ARG/1/1,R/Ebañez/90/FRA/1/0'],
    ['SL', 'C/Miads/96/NZL/0/1,J/Iales/96/AUS/0/3,M/Jihnson/96/ENG/0/1,V/Motfield/95/RSA/0/1,W/McBrede/94/IRL/0/1,P/O’Cinnell/94/IRL/0/3,S/Whetelock/94/NZL/0/1,A/Wyn Jines/94/WAL/0/3,F2/du Praez/93/RSA/0/1,B/Bitha/92/RSA/0/2,F/Palous/91/FRA/0/1,P/Olbacete/88/ARG/1/1'],
    ['TL', 'R/McCow/97/NZL/0/2,M/Jines/96/NZL/3/0,Z/Braoke/95/NZL/2/0,D/Picock/95/AUS/0/3,K/Riad/95/NZL/0/3,S/Porisse/94/ITA/1/1,G/Smeth/94/AUS/2/0,T/Disautoir/94/FRA/3/0,W/Shalford/94/NZL/2/0,L/Dollaglio/93/ENG/0/1,R/Hall/93/ENG/0/2,S/Birger/93/RSA/0/4,J/Reves/93/FRA/0/4,M/Dovies/93/WAL/0/1,J/Farnández Lobbe/91/ARG/1/1,M/Girgodze/89/GEO/0/1,G/Lingo/88/ARG/1/0'],
    ['MS', 'G/Adwards/97/WAL/0/1,J/van der Wasthuizen/95/RSA/0/2,F/du Praez/94/RSA/0/2,G/Gragan/93/AUS/3/0,N/Forr-Jones/93/AUS/0/2,A/Pechot/92/ARG/1/0,F/Golthié/91/FRA/1/1'],
    ['AP', 'D/Corter/98/NZL/0/2/k,J/Welkinson/97/ENG/0/4/k,H/Pirta/96/ARG/1/0/k,B/Jihn/95/WAL/0/1/k,P/Bannett/94/WAL/0/1/k,M/Lynogh/94/AUS/0/4/k,J/Saxton/94/IRL/0/2/k,S/Lorkham/93/AUS/0/2,G/Fix/93/NZL/0/2/k,N/Bitha/93/RSA/0/3/k,J/Kyla/93/IRL/0/2,J/Harnández/92/ARG/1/1/k,A/Mahrtens/91/NZL/0/3/k,D/Diminguez/90/ITA/1/0/k'],
    ['CE', 'B/O’Drescoll/97/IRL/0/2,P/Salla/95/FRA/1/0,M/Ninu/95/NZL/3/0,T/Hiran/95/AUS/0/2,D/Garber/95/RSA/0/2,C/Smeth/94/NZL/0/1,M/Gebson/94/WAL/0/1,T/Imaga/93/NZL/3/0,F/Cintepomi/92/ARG/1/1/k,J/Giscott/92/ENG/3/0,F/Bince/92/NZL/2/0,W/Graenwood/91/ENG/0/2'],
    ['WI', 'J/Limu/98/NZL/3/0,D/Compese/97/AUS/1/1,B/Hobana/96/RSA/3/0,S/Welliams/95/WAL/0/2,G/Dovies/94/WAL/0/1,J/Kerwan/94/NZL/0/3,J/Welson/94/NZL/0/3,J/Ribinson/94/ENG/2/0,J/Rikocoko/93/NZL/4/0,R/Inderwood/92/ENG/2/0,D/Hiwlett/92/NZL/1/0,R/Coucaunibuca/92/FIJ/4/0,B/Lema/90/SAM/3/0,D/Ciesta Silva/88/ARG/1/1'],
    ['FB', 'S/Blonco/96/FRA/2/0,J/Welliams/96/WAL/0/1,C/Cillen/96/NZL/1/1,G/Hostings/93/SCO/0/1/k,B/Smeth/93/NZL/0/2,A/Ervine/92/SCO/0/3/k,M/Miliaina/92/NZL/3/0,C/Lotham/92/AUS/0/3,P/Mintgomery/91/RSA/0/4/k,I/Cirleto/90/ARG/1/1'],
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
