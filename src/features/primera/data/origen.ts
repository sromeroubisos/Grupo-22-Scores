/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * De qué club salió cada uno del Super Rugby Américas 2027. En Mi Club esas franquicias no existen: su gente juega en su
 * club. En el Modo carrera es al revés: el que firmó con una franquicia no juega además en su club.
 *
 * Sale de los planteles publicados en diciembre de 2026 y, para Chile, Uruguay y Paraguay, de los de principio de año.
 * Los que faltan (E/Fryar, N/Flasch, J/Thael y J2/Ridríguez, de Peñarol) no tienen un club del juego: en Mi Club no están.
 * Con `=`, cómo figura la misma persona en el plantel de su club (`squads.clubs.generated.ts`).
 */
import { ovr, starPlayer, type Player, type Pos } from './model.ts';
import { countryOf } from './names.ts';
import { SRA_SQUADS } from './sra2027.ts';
import type { Known } from './squads.ts';

export const HOME_ROWS: Record<string, string> = {
    'ar-argentino-r-c': 'T/Dalmastro,N/Clousen',
    'ar-asoc-alumni': 'S/Nayra,R/Tastoni,T/Cibilla,S/Parnas,S/Mintagner',
    'ar-atletico-del-rosario': 'F/Norváez,T/Cirnejo,S/Vetola=S/Vétola,V/Morciali',
    'ar-belgrano-athletic': 'F/Lisarreta,R/Farnández Criado,J/Panoucos,J/Sirondo,M/Gosparotti',
    'ar-buenos-aires-crc': 'N/Zinini,F/Sliga,T/Binge',
    'ar-cardenales-r-c': 'I/Carrutti,C/Carrutti',
    'ar-casi': 'V/Vecente Vidal,N/Angelhard',
    'ar-cha-roga-r-c': 'P/Crice',
    'ar-club-champagnat': 'T/Boca Castex=T/Boca,M/Miniagurria',
    'ar-club-la-tablada': 'N/Ravol Pitt=N/Ravol,J/Graising Revol=J/Graising,S/Saverine Luna,B/Itero,F/Pieyrredón,R/Voldés',
    'ar-club-newman': 'L/Morguery,S/Morolda,J/Illoa',
    'ar-club-palermo-bajo': 'F/Sónchez Valarolo=F2/Sonchez Valarolo,L/Hoschisch,L/Ginzález Las Heras',
    'ar-club-tilcara': 'L/Cepriani,F/Banítez,A/Oltamirano',
    'ar-club-universitario-de-cordoba': 'G/Farnández,F/Oguirre=F/Oguirre Gallardo,R/Eglesias,E/Icampo',
    'ar-cordoba-athletic-club': 'V/Cobral,G/Fessore,F/Tirre,S/Comargo,L/Bozán Vélez',
    'ar-crai': 'A/Milinas',
    'ar-cuba': 'A/Froga,B/Queroga Miguens',
    'ar-curda': 'G/Porodi,S/Irbieta,A/Lípez=A/Lipez,F/Poiva,J/Missi',
    'ar-delta-r-c': 'C/Minti',
    'ar-deportiva-francesa': 'J/Párez Rachel=J/Parez Rachel,E/Ranthel',
    'ar-duendes-r-c': 'L/Cilidio,I/Gondini,G/Chasini,G/Di Copua',
    'ar-estudiantes-de-parana': 'D/Cirrea,F/Vellagrán=F2/Vellagran,B/Coñas,A/Geachello,B/Hait,F/Rissetto,J/Marnes',
    'ar-gimnasia-y-esgrima-de-rosario': 'P/Onnunziata',
    'ar-hindu-club': 'N/D’Omorim,B/De Corabassa,S/Trevellini',
    'ar-huirapuca': 'B/Gorrido,T/Donde,M/Irlando',
    'ar-hurling': 'F/Gospes',
    'ar-jockey-club-cordoba': 'L/Nossif,N/Veola,L/Gia Salim',
    'ar-jockey-club-de-rosario': 'I/Irsetti,L/Bir=L/Bir,A/Sigasti,I/Digliani,J/Boronio=J2/Boronio,J/Astévez,J/Fonjul',
    'ar-jockey-club-de-tucuman': 'J/Zirita',
    'ar-jockey-club-salta': 'E/Farnández,E/Pragot,S/Mortos',
    'ar-la-plata': 'J/Barnasconi',
    'ar-liceo-rugby-club': 'J/Ridríguez=J7/Ridríguez',
    'ar-logaritmo-rugby-club': 'A/Gorcía',
    'ar-lomas-athletic': 'A/Tith=A2/Tith,N/Tith',
    'ar-los-caranchos': 'B/Irdiz',
    'ar-los-matreros': 'B/Cac',
    'ar-los-tordos-rugby-club': 'J/Vevas Estrella=J/Vevas,B/Solinas,F/Sarpa,J/Rayes',
    'ar-marista-rugby-club': 'T/Mintilla,V/Gizálvez,T/Gímez González=T2/Gímez González,J/Harnández,G/Tallo=G2/Tallo,A/Sorelli,T/Bortolini,J/Pirro',
    'ar-mendoza-rugby-club': 'B/Cistantini,L/Volle',
    'ar-old-lions-r-c': 'F/Polazzi',
    'ar-pueyrredon': 'L/Ouad',
    'ar-regatas-de-bella-vista': 'F/Cabrón=F/Cabron,S/Cirdero',
    'ar-regatas-de-resistencia': 'I/Dirronsoro',
    'ar-san-albano': 'A/Selva',
    'ar-san-cirano': 'F/Colello',
    'ar-san-isidro-club': 'T/Selva,T/Ladesma Arocena,B/Vaero,B/Ladesma Arocena,J/Doireaux',
    'ar-san-jose-de-paraguay': 'L/Quenteros=L4/Quenteros,R/Revadeneira=R2/Revadeneira,M/Banítez=M/Banitez Scribano,J/Dimínguez,A/Níñez,F/Boreiro=F2/Boreiro,G/Boreiro,J/Lomas,R/Omarilla,R/Boreiro,J/Ginzález=J/Ginzalez',
    'ar-san-juan-rugby-club': 'M/Cineo',
    'ar-san-luis': 'A/Gebert,V/Quottrochi',
    'ar-san-martin': 'J/Laszczynski',
    'ar-san-martin-de-villa-maria': 'B/Vózquez Calcaterra',
    'ar-santa-fe-r-c': 'B/Banavides=B2/Banavides,I/Gímez,V/Farnández=V/Farnandez,S/Mandicino,G/Del Pozo,J/Stroda',
    'ar-santiago-lawn-tennis-club': 'L/Agea',
    'ar-sitas': 'M/Isadczuk',
    'ar-tala-rugby-club': 'E/Ovaca,L/Semes,S/Vargara=S2/Vargara,M/Cojal,G/Ovaca,M/Geannantonio,I/De Vártiz,L/Ovaca,A/De Vártiz,M/Siler',
    'ar-tigres-r-c': 'J/Colderoni,P/Cill',
    'ar-tucuman-lawn-tennis': 'R/Novarro,J/Colliera,I/Morquieguez,N/Porada Heit,S/Farro,S/Soleme,A/Eglesias',
    'ar-tucuman-rugby-club': 'M/Patray=M2/Patray,M/Mocome,W/Ijeda,P/Sontillán=P/Sontillan,S/Pfester=S2/Pfester,B/Astofan,P/Pfester,M/Posquini,T/Oguilar=T2/Oguilar,R/O’Girman',
    'ar-universitario-de-la-plata': 'B/Domioli',
    'ar-universitario-de-rosario': 'B/Oguilar,I/Zobella,P/Ginzález Fresneda,M/Tidaro',
    'ar-universitario-de-salta': 'E/Mirales',
    'ar-universitario-de-san-juan': 'A/Padrol',
    'ar-universitario-de-santa-fe': 'J/Inorato,G/Sola',
    'ar-universitario-de-tucuman': 'B/Forías Cerioni=B/Forías,T/Sbricco,F/Cordozo,T/Vonni',
    'ar-uru-cure-rugby-club': 'S/Cobello,G/Lizada',
    'cl-alumni': 'M/Schlasinger,L/Strobucchi',
    'cl-cobs': 'S/Lies,S/Padrero,A/Ascobar,J/Beanchi,R/Farnández,T/Solas,M/Gorafulic,R/Oraya',
    'cl-dobs': 'E/Tchemino,C/Ormstrong',
    'cl-los-troncos': 'N/Oguayo',
    'cl-old-boys': 'E/Shia,B/Sóez,C/Soavedra,M/Segren,M/Tirrealba,D/Soavedra,N/Soab,M/Bistamante,Á/Costro',
    'cl-old-johns': 'I/Girruchaga,F/Mández,C/Gome',
    'cl-old-mackayans': 'A/Vellanueva',
    'cl-old-reds': 'J/Corrasco,L/Barti',
    'cl-prince-of-wales': 'R/Mortínez',
    'cl-universidad-catolica': 'A/Bahme,J/Dalgado',
    'py-cristo-rey': 'C/Blosco',
    'py-santa-clara': 'J/Chóvez',
    'uy-carrasco-polo': 'R/Peussi,I/Omarillo',
    'uy-ceibos': 'F/Oliaga',
    'uy-champagnat': 'M/Rismarino',
    'uy-circulo-de-tenis': 'I/Focciolo',
    'uy-lions': 'F/Siárez Soto',
    'uy-lobos': 'J/Farrario',
    'uy-los-cuervos': 'M/Songuinetti,S/Párez,L/Beanchi',
    'uy-montevideo-cricket': 'J/Bassio,M/Pinte,P/Siárez,J/Olonso,J/Siárez Soto',
    'uy-old-boys': 'J/Myszko,M/Ocosta',
    'uy-old-christians': 'M/Ordao,M/Deana,F/Lowlor,J/Pareira,N/Pettaluga',
    'uy-seminario': 'M/Parillo,A/Parillo',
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
