import { LEAGUES } from './leagues.ts';
import { enfrente } from './especiales.ts';
import { findClub, rawFor, type Club, type Sport } from './model.ts';
import { evenRival } from './regions.ts';
import { otraUnion } from './uniones.ts';

/*
 * Los clásicos, por id. El rival de cada uno es el de su primera aparición: Hindú y Newman se tienen entre sí, y
 * Champagnat, que viene después, tiene a Newman. El que no está en la lista no tiene un clásico que nos conste.
 */
const PARES = `
ar-casi/ar-san-isidro-club ar-hindu-club/ar-club-newman ar-asoc-alumni/ar-belgrano-athletic ar-buenos-aires-crc/ar-belgrano-athletic
ar-club-champagnat/ar-club-newman ar-cuba/ar-club-newman ar-la-plata/ar-los-tilos ar-san-luis/ar-la-plata ar-universitario-de-la-plata/ar-los-tilos
ar-hurling/ar-curupayti ar-club-pucara/ar-lomas-athletic ar-san-albano/ar-club-pucara
ar-tala-rugby-club/ar-club-la-tablada ar-jockey-club-cordoba/ar-cordoba-athletic-club ar-jockey-club-villa-maria/ar-san-martin-de-villa-maria ar-uru-cure-rugby-club/ar-aero-club-rio-iv
ar-duendes-r-c/ar-jockey-club-de-rosario ar-universitario-de-rosario/ar-duendes-r-c ar-atletico-del-rosario/ar-gimnasia-y-esgrima-de-rosario
ar-santa-fe-r-c/ar-crai ar-universitario-de-santa-fe/ar-santa-fe-r-c ar-estudiantes-de-parana/ar-parana-rowing
ar-los-tordos-rugby-club/ar-marista-rugby-club ar-mendoza-rugby-club/ar-marista-rugby-club ar-san-juan-rugby-club/ar-universitario-de-san-juan ar-jockey-club-san-juan/ar-alfiles-s-c
ar-tucuman-rugby-club/ar-tucuman-lawn-tennis ar-los-tarcos/ar-universitario-de-tucuman ar-natacion-y-gimnasia/ar-universitario-de-tucuman
ar-jockey-club-salta/ar-gimnasia-y-tiro ar-universitario-de-salta/ar-jockey-club-salta ar-tigres-r-c/ar-gimnasia-y-tiro ar-santiago-lawn-tennis-club/ar-old-lions-r-c
ar-curne/ar-regatas-de-resistencia ar-sixty-r-c/ar-regatas-de-resistencia ar-taraguy-r-c/ar-aranduroga-r-c ar-san-patricio/ar-taraguy-r-c ar-capri/ar-centro-cazadores
ar-ipr-sporting/ar-mar-del-plata-club ar-sociedad-sportiva-de-bahia-blanca/ar-argentino-de-bahia-blanca
ar-roca-r-c/ar-marabunta-r-c ar-neuquen-r-c/ar-marabunta-r-c ar-trelew-r-c/ar-patoruzu-r-c ar-puerto-madryn-r-c/ar-trelew-r-c ar-bigornia-r-c/ar-trelew-r-c ar-comodoro-r-c/ar-chenque-r-c

uy-old-christians/uy-old-boys uy-carrasco-polo/uy-old-christians cl-cobs/cl-old-boys cl-stade-francais/cl-old-boys br-sao-jose/br-jacarei br-farrapos/br-charrua br-niteroi/br-rio
club-dogos-xv/club-pampas club-penarol-rugby/club-selknam

club-aviron-bayonnais/club-biarritz-olympique club-stade-francais/club-racing-92 club-stade-toulousain/club-castres-olympique club-rc-toulon/club-stade-toulousain club-provence-rugby/club-rc-toulon
club-asm-clermont/club-ca-brive club-stade-aurillacois/club-ca-brive fr-tulle/club-ca-brive club-stade-rochelais/club-union-bordeaux-begles club-as-beziers/club-rc-narbonnais club-usa-perpignan/club-rc-narbonnais club-montpellier/club-as-beziers
club-lou-rugby/club-fc-grenoble club-oyonnax/fr-bourg-en-bresse club-section-paloise/fr-tarbes fr-lourdes/fr-tarbes club-su-agen/club-us-montauban club-us-dax/fr-mont-de-marsan club-colomiers-rugby/fr-blagnac club-rc-vannes/fr-rennes

club-leicester-tigers/club-northampton-saints club-bath/club-gloucester club-bristol-bears/club-bath club-exeter-chiefs/club-bristol-bears club-harlequins/club-saracens club-sale-sharks/club-newcastle-red-bulls
fen-harlequins/fen-saracens fen-bristol-bears/fen-gloucester-hartpury fen-bath/fen-bristol-bears fen-exeter-chiefs/fen-bristol-bears fen-leicester-tigers/fen-loughborough-lightning

club-leinster/club-munster club-ulster/club-leinster club-connacht/club-munster club-glasgow-warriors/club-edinburgh-rugby club-bulls/club-stormers club-sharks/club-stormers club-lions/club-bulls
club-ospreys/club-scarlets club-cardiff-rugby/club-dragons club-benetton-treviso/club-zebre-parma
ie-young-munster/ie-garryowen ie-shannon/ie-garryowen ie-cork-constitution/ie-dolphin ie-highfield/ie-cork-constitution ie-st-mary-s-college/ie-terenure-college ie-clontarf/ie-old-belvedere ie-lansdowne/ie-wanderers ie-dublin-university/ie-ucd ie-galwegians/ie-corinthians
wa-cardiff-rfc/wa-newport-rfc wa-neath/wa-aberavon wa-swansea/wa-llanelli-rfc wa-pontypridd/wa-merthyr wa-bridgend-ravens/wa-bridgend-athletic wa-carmarthen-quins/wa-llandovery
sc-gala/sc-melrose sc-hawick/sc-melrose sc-jed-forest/sc-hawick sc-selkirk/sc-gala sc-kelso/sc-gala sc-heriot-s/sc-watsonians sc-ayr/sc-marr sc-glasgow-hawks/sc-glasgow-high-kelvinside sc-gordonians/sc-aberdeen-grammar

it-rovigo/it-petrarca-padova it-valsugana/it-petrarca-padova it-viadana/it-calvisano it-mogliano/it-san-dona it-fiamme-oro/it-lazio it-capitolina/it-lazio it-rugby-parma/it-noceto it-colorno/it-viadana
es-vrac-valladolid/es-el-salvador es-getxo-rugby/es-bizkaia-gernika es-ampo-ordizia/es-hernani es-ue-santboiana/es-barca-rugbi es-real-ciencias-sevilla/es-car-sevilla es-les-abelles/es-cau-valencia es-valencia-rc/es-les-abelles es-real-oviedo-rugby/es-gijon-rugby-club es-bera-bera/es-donostia-rugby
pt-belenenses/pt-agronomia pt-direito/pt-cdul pt-benfica/pt-sporting pt-tecnico/pt-agronomia
de-heidelberger-rk/de-sc-neuenheim de-rg-heidelberg/de-sc-neuenheim de-tsv-handschuhsheim/de-heidelberger-rk de-hannover-78/de-drc-hannover de-berliner-rc/de-rk-03-berlin de-hamburger-rc/de-st-pauli de-sc-1880-frankfurt/de-eintracht-frankfurt
pl-arka-gdynia/pl-lechia-gdansk pl-ogniwo-sopot/pl-lechia-gdansk pl-budowlani-odz/pl-master-pharm-odz pl-legia-warszawa/pl-skra-warszawa ro-steaua-bucuresti/ro-dinamo-bucuresti
be-boitsfort/be-kituro cz-slavia-praga/cz-sparta-praga cz-tatra-smichov/cz-slavia-praga ru-krasny-yar/ru-enisey-stm

club-crusaders/club-blues club-highlanders/club-crusaders club-chiefs/club-blues club-hurricanes/club-crusaders club-reds/club-waratahs club-brumbies/club-waratahs club-fijian-drua/club-moana-pasifika
au-manly/au-warringah au-gordon/au-northern-suburbs au-randwick/au-sydney-university au-gps-brisbane/au-university-of-queensland au-bond-university/au-university-of-queensland au-brothers-brisbane/au-gps-brisbane
club-blue-bulls/club-western-province club-golden-lions/club-blue-bulls club-natal-sharks/club-western-province club-boland-kavaliers/club-western-province club-free-state-cheetahs/club-griquas
club-toshiba-brave-lupus-tokyo/club-tokyo-sungoliath club-kobelco-kobe-steelers/club-hanazono-kintetsu-liners club-redhurricanes-osaka/club-hanazono-kintetsu-liners club-toyota-verblitz/club-toyota-industries-shuttles-aichi club-yokohama-canon-eagles/club-mitsubishi-sagamihara-dynaboars

nat-eng/nat-sco nat-fra/nat-eng nat-wal/nat-eng nat-irl/nat-eng nat-ita/nat-fra nat-nzl/nat-aus nat-rsa/nat-nzl nat-arg/nat-eng nat-uru/nat-chi nat-bra/nat-par nat-col/nat-ven nat-usa/nat-can nat-jam/nat-tto
nat-sam/nat-tga nat-fij/nat-tga nat-jpn/nat-kor nat-hkg/nat-kor nat-ind/nat-pak nat-sgp/nat-mas nat-png/nat-sol nat-geo/nat-rou nat-esp/nat-por nat-bel/nat-ned nat-swe/nat-den nat-nor/nat-swe nat-ltu/nat-lat nat-est/nat-lat nat-pol/nat-cze nat-svk/nat-cze
nat-ken/nat-uga nat-nam/nat-zim nat-mar/nat-tun nat-alg/nat-mar nat-civ/nat-sen
natf-eng/natf-fra natf-nzl/natf-aus natf-can/natf-usa natf-sco/natf-eng natf-wal/natf-eng natf-irl/natf-wal natf-arg/natf-bra natf-swe/natf-den`;

/** Cada cruce de la lista, para las pruebas. */
export const CLASICOS = PARES.trim().split(/\s+/).map((q) => q.split('/') as [string, string]);
const RIVAL = new Map<string, string>(), JUNTOS = new Set<string>();
for (const [a, b] of CLASICOS) { if (!RIVAL.has(a)) RIVAL.set(a, b); if (!RIVAL.has(b)) RIVAL.set(b, a); JUNTOS.add(`${a}/${b}`).add(`${b}/${a}`); }

/** Con cuánto más entra a la cancha el rival en un clásico, en puntos de los que se ven. No se avisa en ningún lado. */
export const CLASICO_PLUS = 2;
/** El clásico que se eligió a mano al armar el club. Vale si ese club existe y es de la misma rama. */
export function elegido(sport: Sport, c?: Pick<Club, 'id' | 'gender' | 'clasico'>): Club | undefined {
    const r = c?.clasico ? findClub(sport, c.clasico) : undefined;
    return r && r.id !== c!.id && r.gender === c!.gender ? r : undefined;
}
/** El clásico rival de un equipo: el que se le eligió o, en rugby, el que le conocemos. */
export const clasicoDe = (sport: Sport, id: string): Club | undefined => elegido(sport, findClub(sport, id)) ?? (sport === 'rugby' && RIVAL.has(id) ? findClub(sport, RIVAL.get(id)!) : undefined);
export const esClasico = (sport: Sport, a: string, b: string) => (sport === 'rugby' && JUNTOS.has(`${a}/${b}`)) || elegido(sport, findClub(sport, a))?.id === b || elegido(sport, findClub(sport, b))?.id === a;
/** Contra quién arranca un equipo: su clásico; si no tiene, el más parejo de su liga; si no juega ninguna, el más parejo de su región. */
export function rivalDe(sport: Sport, c: Club): Club {
    const r = elegido(sport, c) ?? enfrente(c.id) ?? otraUnion(c) ?? clasicoDe(sport, c.id); if (r) return r;
    const gap = (q: Club) => Math.abs(rawFor(sport, q) - rawFor(sport, c));
    const mates = (LEAGUES[sport].find((l) => l.clubs.includes(c.id))?.clubs ?? []).filter((id) => id !== c.id).flatMap((id) => findClub(sport, id) ?? []);
    return mates.sort((a, b) => gap(a) - gap(b) || a.name.localeCompare(b.name))[0] ?? evenRival(sport, c);
}
