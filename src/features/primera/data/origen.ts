/*
 * De qué club salió cada uno del Super Rugby Américas 2027. En Mi Club esas franquicias no existen: su gente juega en su
 * club. En el Modo carrera es al revés: el que firmó con una franquicia no juega además en su club.
 *
 * Sale de los planteles publicados en diciembre de 2026 y, para Chile, Uruguay y Paraguay, de los de principio de año.
 * Los que faltan (E/Fryer, N/Flesch, J/Thiel y J2/Rodríguez, de Peñarol) no tienen un club del juego: en Mi Club no están.
 * Con `=`, cómo figura la misma persona en el plantel de su club (`squads.clubs.generated.ts`).
 */
import { ovr, starPlayer, type Player, type Pos } from './model.ts';
import { countryOf } from './names.ts';
import { SRA_SQUADS } from './sra2027.ts';
import type { Known } from './squads.ts';

export const HOME_ROWS: Record<string, string> = {
    'ar-argentino-r-c': 'T/Delmastro,N/Clausen',
    'ar-asoc-alumni': 'S/Neyra,R/Testoni,T/Cubilla,S/Pernas,S/Montagner',
    'ar-atletico-del-rosario': 'F/Narváez,T/Cornejo,S/Vitola=S/Vítola,V/Marciali',
    'ar-belgrano-athletic': 'F/Lusarreta,R/Fernández Criado,J/Penoucos,J/Sorondo,M/Gasparotti',
    'ar-buenos-aires-crc': 'N/Zunini,F/Sluga,T/Bunge',
    'ar-cardenales-r-c': 'I/Cerrutti,C/Cerrutti',
    'ar-casi': 'V/Vicente Vidal,N/Engelhard',
    'ar-cha-roga-r-c': 'P/Croce',
    'ar-club-champagnat': 'T/Baca Castex=T/Baca,M/Muniagurria',
    'ar-club-la-tablada': 'N/Revol Pitt=N/Revol,J/Greising Revol=J/Greising,S/Severine Luna,B/Otero,F/Pueyrredón,R/Valdés',
    'ar-club-newman': 'L/Marguery,S/Marolda,J/Ulloa',
    'ar-club-palermo-bajo': 'F/Sánchez Valarolo=F2/Sanchez Valarolo,L/Haschisch,L/González Las Heras',
    'ar-club-tilcara': 'L/Cipriani,F/Benítez,A/Altamirano',
    'ar-club-universitario-de-cordoba': 'G/Fernández,F/Aguirre=F/Aguirre Gallardo,R/Iglesias,E/Ocampo',
    'ar-cordoba-athletic-club': 'V/Cabral,G/Fissore,F/Torre,S/Camargo,L/Bazán Vélez',
    'ar-crai': 'A/Molinas',
    'ar-cuba': 'A/Fraga,B/Quiroga Miguens',
    'ar-curda': 'G/Parodi,S/Urbieta,A/López=A/Lopez,F/Paiva,J/Mussi',
    'ar-delta-r-c': 'C/Monti',
    'ar-deportiva-francesa': 'J/Pérez Rachel=J/Perez Rachel,E/Renthel',
    'ar-duendes-r-c': 'L/Colidio,I/Gandini,G/Chesini,G/Di Capua',
    'ar-estudiantes-de-parana': 'D/Correa,F/Villagrán=F2/Villagran,B/Cañas,A/Giachello,B/Heit,F/Rossetto,J/Mernes',
    'ar-gimnasia-y-esgrima-de-rosario': 'P/Annunziata',
    'ar-hindu-club': 'N/D’Amorim,B/De Carabassa,S/Trivellini',
    'ar-huirapuca': 'B/Garrido,T/Dande,M/Orlando',
    'ar-hurling': 'F/Gaspes',
    'ar-jockey-club-cordoba': 'L/Nassif,N/Viola,L/Gea Salim',
    'ar-jockey-club-de-rosario': 'I/Orsetti,L/Bür=L/Bur,A/Sugasti,I/Dogliani,J/Baronio=J2/Baronio,J/Estévez,J/Fanjul',
    'ar-jockey-club-de-tucuman': 'J/Zurita',
    'ar-jockey-club-salta': 'E/Fernández,E/Pregot,S/Martos',
    'ar-la-plata': 'J/Bernasconi',
    'ar-liceo-rugby-club': 'J/Rodríguez=J7/Rodríguez',
    'ar-logaritmo-rugby-club': 'A/García',
    'ar-lomas-athletic': 'A/Toth=A2/Toth,N/Toth',
    'ar-los-caranchos': 'B/Ordiz',
    'ar-los-matreros': 'B/Cec',
    'ar-los-tordos-rugby-club': 'J/Vivas Estrella=J/Vivas,B/Salinas,F/Serpa,J/Reyes',
    'ar-marista-rugby-club': 'T/Montilla,V/Gozálvez,T/Gómez González=T2/Gómez González,J/Hernández,G/Tello=G2/Tello,A/Sarelli,T/Bartolini,J/Porro',
    'ar-mendoza-rugby-club': 'B/Costantini,L/Valle',
    'ar-old-lions-r-c': 'F/Palazzi',
    'ar-pueyrredon': 'L/Auad',
    'ar-regatas-de-bella-vista': 'F/Cebrón=F/Cebron,S/Cordero',
    'ar-regatas-de-resistencia': 'I/Dorronsoro',
    'ar-san-albano': 'A/Silva',
    'ar-san-cirano': 'F/Calello',
    'ar-san-isidro-club': 'T/Silva,T/Ledesma Arocena,B/Viero,B/Ledesma Arocena,J/Daireaux',
    'ar-san-jose-de-paraguay': 'L/Quinteros=L4/Quinteros,R/Rivadeneira=R2/Rivadeneira,M/Benítez=M/Benitez Scribano,J/Domínguez,A/Núñez,F/Bareiro=F2/Bareiro,G/Bareiro,J/Lamas,R/Amarilla,R/Bareiro,J/González=J/Gonzalez',
    'ar-san-juan-rugby-club': 'M/Cuneo',
    'ar-san-luis': 'A/Gibert,V/Quattrochi',
    'ar-san-martin': 'J/Leszczynski',
    'ar-san-martin-de-villa-maria': 'B/Vázquez Calcaterra',
    'ar-santa-fe-r-c': 'B/Benavides=B2/Benavides,I/Gómez,V/Fernández=V/Fernandez,S/Mendicino,G/Del Pazo,J/Strada',
    'ar-santiago-lawn-tennis-club': 'L/Egea',
    'ar-sitas': 'M/Osadczuk',
    'ar-tala-rugby-club': 'E/Avaca,L/Simes,S/Vergara=S2/Vergara,M/Cajal,G/Avaca,M/Giannantonio,I/De Vértiz,L/Avaca,A/De Vértiz,M/Soler',
    'ar-tigres-r-c': 'J/Calderoni,P/Coll',
    'ar-tucuman-lawn-tennis': 'R/Navarro,J/Calliera,I/Marquieguez,N/Parada Heit,S/Ferro,S/Saleme,A/Iglesias',
    'ar-tucuman-rugby-club': 'M/Petray=M2/Petray,M/Macome,W/Ojeda,P/Santillán=P/Santillan,S/Pfister=S2/Pfister,B/Estofan,P/Pfister,M/Pasquini,T/Aguilar=T2/Aguilar,R/O’Gorman',
    'ar-universitario-de-la-plata': 'B/Damioli',
    'ar-universitario-de-rosario': 'B/Aguilar,I/Zabella,P/González Fresneda,M/Todaro',
    'ar-universitario-de-salta': 'E/Morales',
    'ar-universitario-de-san-juan': 'A/Pedrol',
    'ar-universitario-de-santa-fe': 'J/Onorato,G/Sala',
    'ar-universitario-de-tucuman': 'B/Farías Cerioni=B/Farías,T/Sbrocco,F/Cardozo,T/Vanni',
    'ar-uru-cure-rugby-club': 'S/Cabello,G/Lozada',
    'cl-alumni': 'M/Schlesinger,L/Strabucchi',
    'cl-cobs': 'S/Lues,S/Pedrero,A/Escobar,J/Bianchi,R/Fernández,T/Salas,M/Garafulic,R/Araya',
    'cl-dobs': 'E/Tchimino,C/Armstrong',
    'cl-los-troncos': 'N/Aguayo',
    'cl-old-boys': 'E/Shea,B/Sáez,C/Saavedra,M/Sigren,M/Torrealba,D/Saavedra,N/Saab,M/Bustamante,Á/Castro',
    'cl-old-johns': 'I/Gurruchaga,F/Méndez,C/Game',
    'cl-old-mackayans': 'A/Villanueva',
    'cl-old-reds': 'J/Carrasco,L/Berti',
    'cl-prince-of-wales': 'R/Martínez',
    'cl-universidad-catolica': 'A/Böhme,J/Delgado',
    'py-cristo-rey': 'C/Blasco',
    'py-santa-clara': 'J/Chávez',
    'uy-carrasco-polo': 'R/Piussi,I/Amarillo',
    'uy-ceibos': 'F/Aliaga',
    'uy-champagnat': 'M/Rosmarino',
    'uy-circulo-de-tenis': 'I/Facciolo',
    'uy-lions': 'F/Suárez Soto',
    'uy-lobos': 'J/Ferrario',
    'uy-los-cuervos': 'M/Sanguinetti,S/Pérez,L/Bianchi',
    'uy-montevideo-cricket': 'J/Bessio,M/Ponte,P/Suárez,J/Alonso,J/Suárez Soto',
    'uy-old-boys': 'J/Myszka,M/Acosta',
    'uy-old-christians': 'M/Ardao,M/Diana,F/Lawlor,J/Pereira,N/Pittaluga',
    'uy-seminario': 'M/Perillo,A/Perillo',
};

/** Uno de los de una franquicia. `key`: como está escrito en ella; `was`: como figura en su club, si es distinto. */
export interface Pro { key: string; was?: string; first: string; last: string; home: string; from: string; pos: Pos; q: Known }
const split = (t: string): [string, string] => [t.slice(0, t.indexOf('/')), t.slice(t.indexOf('/') + 1)], keyOf = (t: string) => split(t).join(' ');
let byClub: Map<string, Pro[]> | null = null; const byName = new Map<string, Pro>();
function read(): Map<string, Pro[]> {
    if (byClub) return byClub;
    const at = new Map<string, { from: string; pos: Pos; q: Known }>();
    for (const [from, squad] of Object.entries(SRA_SQUADS)) for (const [pos, l] of Object.entries(squad)) for (const q of l) at.set(`${q.first} ${q.last}`, { from, pos: pos as Pos, q });
    byClub = new Map();
    for (const [home, row] of Object.entries(HOME_ROWS)) byClub.set(home, row.split(',').flatMap((t) => {
        const [me, was] = t.split('='), key = keyOf(me), x = at.get(key); if (!x) return [];
        const [first, last] = split(me), p: Pro = { key, ...(was ? { was: keyOf(was) } : {}), first, last, home, ...x }; byName.set(key, p); return [p];
    }).sort((a, b) => b.q.ovr - a.q.ovr || a.key.localeCompare(b.key)));
    return byClub;
}
/** Los siete equipos del Super Rugby Américas. */
export const isFranchise = (id: string) => Object.hasOwn(SRA_SQUADS, id);
/** Los de ese club que firmaron con una franquicia, del mejor al peor. */
export const prosOf = (club: string): Pro[] => read().get(club) ?? [];
/** Toda la gente de una franquicia que tiene un club del juego. */
export const prosIn = (franchise: string): Pro[] => [...read().values()].flat().filter((p) => p.from === franchise).sort((a, b) => a.key.localeCompare(b.key));
/** El club de uno de los de esa franquicia, o nada si no se sabe. */
export const homeOf = (franchise: string, name: string): string | undefined => { read(); const p = byName.get(name); return p?.from === franchise ? p.home : undefined; };
const names = new Map<string, Set<string>>();
/** Cómo se llaman en su club los que están en una franquicia: en una carrera, ahí no juegan. */
export function awayFrom(club: string): Set<string> | undefined {
    const l = prosOf(club); if (!l.length) return undefined;
    if (!names.has(club)) names.set(club, new Set(l.flatMap((p) => (p.was ? [p.key, p.was] : [p.key]))));
    return names.get(club);
}
const full = (p: Pick<Player, 'first' | 'last'>) => `${p.first} ${p.last}`;
/**
 * Un club de Mi Club, con los suyos de la franquicia. El que ya figuraba en el plantel queda donde está; el que no, entra
 * por el titular más flojo de su puesto y juega como el mejor de ahí: la fuerza del club es la de siempre.
 */
export function withPros(club: string, players: Player[], starters: number, /** Los que no le dejan su lugar a nadie. */ keep: string[] = []): Player[] {
    const l = prosOf(club); if (!l.length) return players;
    const out = players.map((p) => { const q = l.find((x) => x.was === full(p)); return q ? { ...p, first: q.first, last: q.last } : p; });
    const here = new Set(out.map(full)), busy = new Set([...l.map((q) => q.key), ...keep]);
    for (const q of l) {
        if (here.has(q.key)) continue;
        const spots = out.map((p, i) => ({ p, i })).filter(({ p }) => p.pos === q.pos && !busy.has(full(p))).sort((a, b) => Number(a.i >= starters) - Number(b.i >= starters) || ovr(a.p) - ovr(b.p) || a.i - b.i);
        if (!spots.length) continue;
        const { p, i } = spots[0], best = out.filter((x) => x.pos === q.pos).reduce((a, b) => (ovr(b) > ovr(a) ? b : a)), me = starPlayer(p.id, q.pos, q.q, countryOf(club, 'club'));
        const next: Player = { ...p, first: q.first, last: q.last, age: q.q.age, sk: { ...best.sk }, pot: Math.max(ovr(best), best.pot), look: me.look };
        if (me.from) next.from = me.from; else delete next.from;
        out[i] = next; here.add(q.key);
    }
    return out;
}
/** Las cartas que salen de una franquicia: cada uno con la valoración que tiene en ella y el club del que salió. */
export const proCards = (franchise: string): Player[] => prosIn(franchise).map((q, i) => { const land = q.q.from ?? countryOf(q.home, 'club'), p = starPlayer(`${franchise}-c${i}`, q.pos, q.q, land); if (land === 'ARG') delete p.from; else p.from = land; return { ...p, club: q.home }; });
