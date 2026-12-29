/*
 * Los seleccionados de las uniones argentinas, para el partido rápido: los veinticinco del Campeonato Argentino. Cada uno
 * sale con los mejores de los clubes de su unión, puesto por puesto: si cambia un plantel, cambia el seleccionado. Son los
 * mismos equipos de los torneos históricos (`vintage-teams.ts`), que ahí llevan el nivel de su época. Puro.
 */
import { LEAGUES } from './leagues.ts';
import { bestTeam, BENCH, defaultTactics, findClub, makeSquad, ovr, STARTERS, teamLevel, toMatchTeam, type Club, type Player, type Sport } from './model.ts';

/** Los clubes de cada unión, según la base de G22. Con mayúscula, todos los de esa zona; sin clubes en el juego, un nivel. */
const DE: Record<string, string | number> = {
    'buenos-aires': 'Buenos Aires', cordoba: 'Córdoba',
    tucuman: 'tucuman-rugby-club natacion-y-gimnasia huirapuca tucuman-lawn-tennis los-tarcos cardenales-r-c lince-rugby-club universitario-de-tucuman jockey-club-de-tucuman aguara-guazu',
    rosario: 'duendes-r-c jockey-club-de-rosario gimnasia-y-esgrima-de-rosario old-resian-club universitario-de-rosario jockey-club-de-venado-tuerto logaritmo-rugby-club los-caranchos c-a-provincial cha-roga-r-c regatas-belgrano-san-nicolas gimnasia-y-esgrima-de-pergamino pampas-de-rufino municipal-de-marcos-juarez talleres-de-arroyo-seco casilda carcarana roldan almafuerte-de-rosario villa-constitucion totoras-juniors sportivo-rivadavia',
    cuyo: 'los-tordos-rugby-club marista-rugby-club liceo-rugby-club mendoza-rugby-club c-p-b-m teque-r-c peumayen-rugby-club universitario-de-mendoza banco-rugby-club tacuru-rugby-hockey-club belgrano-rugby-club rivadavia-rugby-club san-jorge-r-c pumai',
    'santa-fe': 'santa-fe-r-c crai crar alma-juniors universitario-de-santa-fe la-salle-jobson atletico-brown-de-san-vicente querandi san-carlos-de-santa-fe atletico-san-jorge jorge-newbery-de-galvez pucara-de-reconquista guaycurues-de-sunchales coronda ceres',
    'entre-rios': 'estudiantes-de-parana parana-rowing club-tilcara colon-de-entre-rios universitario-de-concepcion-del-uruguay camati-de-viale central-entrerriano capiba carpinchos jockey-club-de-gualeguay echague salto-grande los-espinillos gualeguay-central union-de-crespo curiyu aurora-polo nogoya deportivo-libertad',
    salta: 'universitario-de-salta jockey-club-salta tigres-r-c gimnasia-y-tiro tiro-federal-salta noa-vikingos noa-zenta noa-wayra-toro noa-cava noa-matungos noa-vallistos',
    'san-juan': 'san-juan-rugby-club universitario-de-san-juan huazihul alfiles-s-c jockey-club-san-juan pocito',
    'mar-del-plata': 'mar-del-plata-club ipr-sporting universitario-de-mar-del-plata comercial-r-c los-cardos-r-c san-ignacio-r-c club-los-50 union-del-sur pueyrredon-de-mar-del-plata bigua uncas campo-de-pato camarones villa-gesell miramar gnomos pampas-de-mar-del-plata',
    noreste: 'taraguy-r-c curne aranduroga-r-c san-patricio regatas-de-resistencia sixty-r-c abipones pay-ubre italiana-de-charata uncaus cotton union-de-machagay aguilas-de-saenz-pena chaco los-toros-del-chaco los-leones-del-chaco',
    sur: 'sociedad-sportiva-de-bahia-blanca argentino-de-bahia-blanca universitario-de-bahia-blanca santa-rosa-r-c club-el-nacional punta-alta-rugby-club cazadores-de-tres-arroyos uns puerto-belgrano coronel-suarez pringles sol-de-mayo palihue tres-arroyos',
    'alto-valle': 'marabunta-r-c neuquen-r-c roca-r-c catriel patagonia-rugby-club los-patos allen cipolletti cinco-saltos trebol',
    santiago: 'old-lions-r-c santiago-lawn-tennis-club santiago-rugby-club noa-anatuya noa-olimpico noa-unse noa-termas noa-sanavirones noa-clodomira noa-frias',
    andina: 'los-teros-r-c los-hurones los-chelcos club-riojano-amigos-del-rugby catamarca-rugby-club los-matacos noa-nevado noa-obreros-de-san-isidro noa-wiracocha noa-uturuncos noa-los-zorros noa-awkas',
    misiones: 'capri caraya centro-cazadores tacuru-de-posadas lomas-de-posadas cataratas', formosa: 'aguara caza-y-pesca chaja qompi fundacion-aborigen san-cipriano', jujuy: 'noa-suri noa-gimnasia-de-jujuy noa-san-jose noa-los-perales',
    chubut: 'trelew-r-c patoruzu-r-c bigornia-r-c puerto-madryn-r-c draig-goch-r-c cazones-r-c los-jabalies albatros-del-chubut',
    austral: 'chenque-r-c comodoro-r-c calafate-r-c deportivo-portugues universitario-de-comodoro san-jorge-r-c-ua',
    oeste: 'estudiantes-de-olavarria los-miuras pico-rugby-club kamikazes-de-colon los-indios-de-bolivar villegas onas-de-benito-juarez america-mapuche remo argentino-de-trenque-lauquen huracan-de-la-uroba yagua-pita atletico-9-de-julio el-fortin saladillo soruc tacuara azul general-belgrano marabunta-de-la-uroba zorros-de-la-uroba candeleros',
    'tierra-del-fuego': 'club-las-aguilas universitario-de-rio-grande los-gallos ushuaia-rugby-club rio-grande-rugby-hockey colegio-del-sur orcas tolhuin',
    'santa-cruz': 'maca-tobiano coseba el-calafate-rugby-hockey los-guanacos',
    'san-luis': 'chancay los-teros-de-san-luis mercedes-de-san-luis', 'lagos-del-sur': 'san-martin-de-los-andes coihues pehuenes dina-huapi',
};
/** De los diez más fuertes sale el equipo: de más abajo no entra nadie. */
const CLUBES = 10;
export const idDeUnion = (u: string) => `vint-${u}`;
/** Los anotados con nombre y apellido en una unión: son de esa, aunque jueguen la liga de otra. */
const ANOTADOS = new Set(Object.values(DE).filter((de) => typeof de === 'string' && !/^\p{Lu}/u.test(de)).flatMap((de) => (de as string).split(' ').map((id) => `ar-${id}`)));
/** Los clubes de una unión que están en el juego, del más fuerte al más flojo. */
export function clubesDe(u: string): Club[] {
    const de = DE[u]; if (typeof de !== 'string') return [];
    const ids = /^\p{Lu}/u.test(de) ? LEAGUES.rugby.filter((l) => l.zone === de && l.gender === 'm').flatMap((l) => l.clubs).filter((id) => !ANOTADOS.has(id)) : de.split(' ').map((id) => `ar-${id}`);
    return [...new Set(ids)].flatMap((id) => findClub('rugby', id) ?? []).sort((a, b) => b.level - a.level || a.id.localeCompare(b.id));
}
/** Uno por nombre, el mejor: a los clubes sin plantel cargado se les inventa la gente, y entre dos puede repetirse. */
function sinRepetir(l: Player[]): Player[] {
    const best = new Map<string, Player>(); for (const p of l) { const k = `${p.first} ${p.last}`, q = best.get(k); if (!q || ovr(p) > ovr(q)) best.set(k, p); }
    return [...best.values()];
}
let made: Club[] | null = null;
/** Los veinticinco, en rugby masculino. Se arman recién cuando alguien los pide. */
export function uniones(sport: Sport): Club[] {
    if (sport !== 'rugby') return [];
    return made ??= Object.keys(DE).map((u): Club => {
        const base = findClub('rugby', idDeUnion(u))!, tactics = defaultTactics('rugby'), all = sinRepetir(clubesDe(u).slice(0, CLUBES).flatMap((c) => toMatchTeam('rugby', c).players));
        const squad = all.length ? bestTeam('rugby', all, tactics.formation).slice(0, STARTERS.rugby + BENCH.rugby) : makeSquad('rugby', base.id, Number(DE[u]), 'm', tactics.formation);
        return { ...base, group: 'uni', level: Math.round(teamLevel('rugby', squad, tactics.formation)), tactics, squad };
    });
}
/** Contra quién arranca un seleccionado: el más parejo de los otros. */
export function otraUnion(c: Club): Club | undefined {
    if (c.group !== 'uni') return undefined;
    const gap = (q: Club) => Math.abs(q.level - c.level); return uniones('rugby').filter((q) => q.id !== c.id).sort((a, b) => gap(a) - gap(b) || a.name.localeCompare(b.name))[0];
}
