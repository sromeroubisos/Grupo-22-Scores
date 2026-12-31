/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * Los equipos de la temporada 2026: el quince ideal de los ocho torneos regionales. Cada uno tiene su carta, con quince
 * puntos más que la de siempre; cerca del tope cada punto rinde menos, así los mejores no valen todos lo mismo. Salen en
 * los sobres, rarísimos, y son las únicas especiales que se venden entre usuarios. Las cartas van fijas para que el
 * servidor sepa cuáles existen: club, inicial, apellido, puesto, edad, habilidades, techo, cara y torneo. Puro.
 */
import { claveOf, ovr, SKILL_KEYS, type Player, type Pos, type Skills } from './model.ts';

/** `vota`: cómo se llama su votación del jugador de la temporada en los Awards. */
export const TORNEOS = [{ id: 'top14', label: 'Top 14', vota: 'top14-urba' }, { id: 'centro', label: 'Top 10 del Centro', vota: 'top10-centro' }, { id: 'litoral', label: 'Litoral A', vota: 'litoral-a' }, { id: 'noa', label: 'NOA', vota: 'noa' }, { id: 'nea', label: 'NEA', vota: 'nea' }, { id: 'oeste', label: 'Copa Oro del Oeste', vota: 'copa-oro-oeste' }, { id: 'pampeano', label: 'Pampeano', vota: 'pampeano' }, { id: 'patagonico', label: 'Patagónico', vota: 'patagonico' }] as const;
export type TorneoId = (typeof TORNEOS)[number]['id'];
export interface Tot { p: Player; t: TorneoId; of: string }
const LISTA = `
ar-casi|F|Scoiano|PI|30|90,99,90,37,99,79|95|#d39b72,#33231a,1,2087082426|top14
ar-club-newman|B|Solese|HO|25|98,99,98,37,96,88|97|#b97f57,#c69a52,0,1376019465|top14
ar-club-newman|B|Bisch|PI|26|91,99,94,34,99,91|97|#f1c9a5,#33231a,2,1764692669|top14
ar-club-newman|P|Cordinal|SL|24|96,99,91,33,99,85|96|#e5b48c,#1b1512,2,4188907748|top14
ar-casi|I|Lorrague|SL|25|91,99,86,36,94,96|95|#b97f57,#8a5a2b,1,2290526868|top14
ar-hindu-club|S|Omaya|TL|20|95,94,95,44,99,93|97|#e5b48c,#231a1c,0,581757078|top14
ar-club-newman|J|De La Vaga|TL|23|89,99,92,43,99,94|96|#5f3b26,#8a5a2b,1,1009097171|top14
ar-hindu-club|N|Omaya|TL|27|89,96,94,43,99,91|95|#b97f57,#c69a52,0,547700541|top14
ar-asoc-alumni|R|Tastoni|MS|28|98,84,99,89,89,84|94|#f1c9a5,#1b1512,1,2394264108|top14
ar-club-newman|G|Gitiérrez Taboada|AP|26|89,90,99,99,91,85|96|#d39b72,#33231a,0,954118430|top14
ar-club-newman|S|Morolda|WI|22|99,93,98,89,91,96|97|#e5b48c,#231a1c,0,4282370037|top14
ar-club-newman|B|Lonfranco|CE|28|99,97,94,93,97,84|96|#e5b48c,#8a5a2b,0,3747121576|top14
ar-asoc-alumni|T|Cibilla|CE|28|99,91,94,89,99,82|95|#b97f57,#8a5a2b,0,2305246554|top14
ar-club-newman|J|Illoa|WI|31|99,99,88,94,97,88|96|#d39b72,#5a3b22,0,2072732139|top14
ar-casi|J|Okemeier|FB|24|99,94,98,88,90,91|95|#8f5d3c,#33231a,1,2445926089|top14
ar-club-la-tablada|N|Ravol Pitt|PI|31|92,99,86,32,90,90|94|#f1c9a5,#8a5a2b,2,1020065802|centro
ar-club-universitario-de-cordoba|C|Eglesias|HO|27|75,85,85,31,80,76|82|#f1c9a5,#231a1c,1,3546100162|centro
ar-tala-rugby-club|E|Ovaca|PI|24|84,99,91,35,96,80|94|#b97f57,#231a1c,0,839664121|centro
ar-club-la-tablada|F|Gitierrez Marquez|SL|28|84,94,96,35,99,94|95|#5f3b26,#5a3b22,2,2872210052|centro
ar-tala-rugby-club|L|Semes|SL|25|85,99,94,34,99,89|96|#f1c9a5,#8a5a2b,2,1023048385|centro
ar-tala-rugby-club|M|Cojal|TL|23|99,99,86,47,99,88|96|#e5b48c,#231a1c,2,1930285960|centro
ar-club-la-tablada|F|Olemanno|TL|23|94,95,90,40,99,90|95|#b97f57,#5a3b22,2,924851253|centro
ar-tala-rugby-club|F|Semondi|TL|23|99,90,96,41,99,93|96|#e5b48c,#1b1512,2,1532494805|centro
ar-tala-rugby-club|I|Déaz Centeno|MS|25|94,86,99,99,90,91|96|#8f5d3c,#8a5a2b,0,3764559417|centro
ar-club-la-tablada|E|Gimez Fernandez|AP|24|93,86,99,99,94,91|97|#e5b48c,#231a1c,2,2344539660|centro
ar-tala-rugby-club|G|Vettar|WI|27|99,93,93,87,89,86|95|#d39b72,#8a5a2b,2,404823787|centro
ar-tala-rugby-club|M|Kamber|CE|24|99,95,99,87,95,86|96|#8f5d3c,#c69a52,0,2271302319|centro
ar-club-universitario-de-cordoba|J|Costillo|CE|24|87,79,87,71,78,73|82|#e5b48c,#8a5a2b,1,2855402789|centro
ar-tala-rugby-club|A|De Vártiz|WI|20|99,85,94,82,87,89|94|#f1c9a5,#8a5a2b,1,3706188220|centro
ar-san-martin-de-villa-maria|G|Risso|FB|22|70,58,63,67,67,56|66|#b97f57,#8a5a2b,2,1628400579|centro
ar-duendes-r-c|M|Nagroni|PI|24|92,99,95,42,91,89|95|#8f5d3c,#8a5a2b,1,4009288713|litoral
ar-jockey-club-de-rosario|A|Pareira|HO|25|80,96,91,33,87,77|89|#f1c9a5,#8a5a2b,0,446815281|litoral
ar-estudiantes-de-parana|J|Flirean|PI|25|94,94,97,37,86,90|92|#f1c9a5,#33231a,2,307926791|litoral
ar-jockey-club-de-rosario|M|Lirenzini|SL|26|84,91,90,31,89,84|89|#b97f57,#c69a52,0,3447622417|litoral
ar-jockey-club-de-rosario|L|Bir|SL|25|73,97,79,31,79,74|84|#f1c9a5,#33231a,0,2855472171|litoral
ar-jockey-club-de-rosario|M|Sonti|TL|29|85,94,86,42,94,75|89|#8f5d3c,#1b1512,1,2888003986|litoral
ar-estudiantes-de-parana|F|Vellagrán|TL|24|86,91,90,42,97,90|92|#e5b48c,#5a3b22,1,3265489114|litoral
ar-duendes-r-c|I|Gondini|TL|29|93,99,96,40,93,91|95|#b97f57,#5a3b22,1,2154017767|litoral
ar-santa-fe-r-c|J|Stroda|MS|35|83,74,79,75,65,71|77|#b97f57,#231a1c,1,3550242019|litoral
ar-parana-rowing|A|Baurdin|AP|27|71,70,80,95,67,66|82|#e5b48c,#8a5a2b,1,3362299560|litoral
ar-santa-fe-r-c|S|Mandicino|WI|34|90,74,76,73,63,74|81|#f1c9a5,#231a1c,1,370022663|litoral
ar-estudiantes-de-parana|M|Coñas|CE|24|91,93,96,81,91,87|92|#d39b72,#c69a52,1,224322236|litoral
ar-santa-fe-r-c|V|Farnández|CE|28|83,88,84,71,79,72|82|#f1c9a5,#8a5a2b,2,870035705|litoral
ar-crai|M|Fouda|WI|33|80,66,75,65,67,70|75|#e5b48c,#1b1512,2,1479903736|litoral
ar-duendes-r-c|E|Biffelli|FB|23|98,81,99,96,88,85|95|#e5b48c,#8a5a2b,0,3054354094|litoral
ar-lince-rugby-club|E|Parez|PI|26|54,70,60,22,72,58|67|#e5b48c,#1b1512,0,2371644641|noa
ar-huirapuca|E|Gitierrez|HO|25|73,90,79,32,79,69|81|#f1c9a5,#c69a52,1,1750082820|noa
ar-natacion-y-gimnasia|I|Lozarte|PI|33|65,90,63,28,82,71|81|#b97f57,#1b1512,2,3027004632|noa
ar-tucuman-lawn-tennis|I|Morquieguez|SL|29|74,83,86,31,86,72|82|#e5b48c,#5a3b22,1,3418802796|noa
ar-tucuman-lawn-tennis|T|Orguello|SL|23|65,87,70,30,78,78|79|#e5b48c,#8a5a2b,2,3112982584|noa
ar-huirapuca|T|Donde|TL|20|62,95,68,27,93,73|82|#8f5d3c,#5a3b22,2,954743168|noa
ar-tucuman-rugby-club|S|Haredia|TL|24|80,86,75,41,98,84|87|#f1c9a5,#5a3b22,0,3548669058|noa
ar-tucuman-rugby-club|S|Oguilar|TL|22|89,94,89,36,94,89|92|#f1c9a5,#8a5a2b,2,3850077896|noa
ar-jockey-club-salta|E|Pragot|MS|30|64,63,73,75,65,57|69|#f1c9a5,#1b1512,1,3611466302|noa
ar-huirapuca|J|Milinuevo|AP|28|72,72,74,97,63,67|81|#d39b72,#231a1c,2,3474982024|noa
ar-tucuman-rugby-club|F|Vonni|WI|23|99,87,86,84,91,87|93|#b97f57,#c69a52,1,332673038|noa
ar-universitario-de-salta|M|Gorcia Ascarate|CE|36|62,66,72,62,75,60|68|#d39b72,#8a5a2b,1,3705234958|noa
ar-tucuman-lawn-tennis|S|Farro|CE|23|81,79,86,70,82,73|81|#d39b72,#c69a52,0,3216919041|noa
ar-cardenales-r-c|F|Obi|WI|22|87,61,67,64,62,63|75|#e5b48c,#5a3b22,1,3720310980|noa
ar-tucuman-rugby-club|S|Pfester|FB|20|93,80,92,87,84,78|89|#5f3b26,#231a1c,1,2106378102|noa
ar-marista-rugby-club|E|Ridriguez|PI|30|64,84,72,26,84,72|80|#b97f57,#8a5a2b,0,1459062451|oeste
ar-liceo-rugby-club|T|Bozan|HO|25|71,73,66,26,71,70|71|#e5b48c,#5a3b22,0,4039695276|oeste
ar-los-tordos-rugby-club|B|Solinas|PI|32|85,91,79,31,88,78|87|#b97f57,#33231a,0,3033256457|oeste
ar-marista-rugby-club|A|Sorelli|SL|21|70,92,66,26,86,78|83|#f1c9a5,#231a1c,0,3740310615|oeste
ar-marista-rugby-club|V|Gizálvez|SL|21|70,80,72,29,80,72|77|#d39b72,#5a3b22,1,3492419488|oeste
ar-mendoza-rugby-club|I|Vedal|TL|25|70,68,66,27,72,64|69|#e5b48c,#c69a52,0,174576679|oeste
ar-liceo-rugby-club|J|Rissi|TL|24|75,68,67,32,75,64|71|#f1c9a5,#33231a,0,3677718578|oeste
ar-los-tordos-rugby-club|J|Ornut|TL|21|94,96,82,35,93,73|90|#8f5d3c,#c69a52,1,3046713020|oeste
ar-marista-rugby-club|G|Pidestá|MS|23|74,67,85,76,75,80|79|#f1c9a5,#231a1c,2,474571301|oeste
ar-los-tordos-rugby-club|F|Sarpa|AP|30|84,70,87,94,85,79|88|#f1c9a5,#231a1c,1,4066972969|oeste
ar-los-tordos-rugby-club|F|Tinón|WI|27|98,91,89,91,78,83|92|#e5b48c,#33231a,0,1060650642|oeste
ar-los-tordos-rugby-club|T|Orrigoni|CE|35|84,97,94,93,93,77|91|#f1c9a5,#5a3b22,1,4099775945|oeste
ar-marista-rugby-club|A|Vedela|CE|21|89,80,79,73,81,67|81|#d39b72,#231a1c,1,3929908478|oeste
ar-mendoza-rugby-club|J|Cissutta|WI|28|72,62,69,75,67,72|70|#f1c9a5,#33231a,2,3793465180|oeste
ar-san-juan-rugby-club|E|Bottezzati|FB|22|79,61,74,79,61,68|74|#b97f57,#33231a,2,1793446709|oeste
ar-curne|M|Gimez|PI|25|63,82,64,24,74,68|75|#b97f57,#5a3b22,2,2430470977|nea
ar-aranduroga-r-c|F|Mirel|HO|25|60,80,71,28,60,53|68|#d39b72,#8a5a2b,2,1452315993|nea
ar-curne|E|Tirres|PI|27|55,88,60,26,63,70|74|#d39b72,#8a5a2b,2,958166692|nea
ar-curne|I|Bescay|SL|23|65,79,69,23,76,60|73|#d39b72,#c69a52,1,2380324626|nea
ar-aranduroga-r-c|M|Gaeco|SL|22|49,72,63,22,62,64|65|#b97f57,#231a1c,1,2199669208|nea
ar-san-patricio|R|Níñez Huel|TL|31|62,72,58,30,69,60|66|#f1c9a5,#5a3b22,2,3953294759|nea
ar-san-jose-de-paraguay|F|Boreiro|TL|31|68,64,75,28,77,74|72|#b97f57,#1b1512,0,3049094956|nea
ar-curda|L|Bretez|TL|29|60,70,52,20,64,54|62|#8f5d3c,#231a1c,1,139220580|nea
ar-taraguy-r-c|J|Omadey|MS|26|79,57,78,73,62,69|74|#d39b72,#8a5a2b,1,3134237983|nea
ar-san-jose-de-paraguay|J|Lomas|AP|28|61,53,70,90,61,60|74|#e5b48c,#1b1512,2,1190710280|nea
ar-taraguy-r-c|J|Miabe|WI|30|84,67,73,72,66,62|76|#f1c9a5,#c69a52,1,3730066560|nea
ar-san-jose-de-paraguay|T|Gizmán|CE|30|79,72,77,65,69,71|74|#d39b72,#c69a52,1,4232543898|nea
ar-curne|T|Libera|CE|24|73,72,81,62,78,54|74|#b97f57,#c69a52,1,1116243561|nea
ar-curne|G|Traiano|WI|23|80,65,67,62,77,68|74|#e5b48c,#231a1c,1,1367074831|nea
ar-taraguy-r-c|I|Miabe|FB|26|69,54,83,89,58,68|74|#d39b72,#33231a,0,959709717|nea
ar-ipr-sporting|L|Omalfitani|PI|29|67,67,58,22,78,64|69|#b97f57,#1b1512,2,909625476|pampeano
ar-mar-del-plata-club|S|Harnando|HO|25|67,78,65,24,66,56|69|#e5b48c,#33231a,2,272246812|pampeano
ar-universitario-de-mar-del-plata|B|Diarte|PI|29|53,78,57,20,63,68|69|#f1c9a5,#1b1512,0,1881766343|pampeano
ar-ipr-sporting|P|Cadarry|SL|23|67,75,70,22,65,60|69|#5f3b26,#231a1c,0,1032523504|pampeano
ar-sociedad-sportiva-de-bahia-blanca|F|Stain|SL|35|59,78,68,26,82,69|75|#e5b48c,#33231a,1,751044469|pampeano
ar-sociedad-sportiva-de-bahia-blanca|F|Contalejos|TL|28|81,72,71,30,73,78|75|#5f3b26,#c69a52,0,772356832|pampeano
ar-universitario-de-mar-del-plata|F|Borreca|TL|26|68,70,62,27,77,63|70|#f1c9a5,#c69a52,2,3762786950|pampeano
ar-mar-del-plata-club|J|Rijas|TL|31|61,77,60,28,76,57|69|#e5b48c,#5a3b22,2,604549411|pampeano
ar-san-ignacio-r-c|F|Firtte|MS|27|74,57,61,75,67,62|67|#e5b48c,#5a3b22,1,3259362972|pampeano
ar-universitario-de-mar-del-plata|B|Siler|AP|25|68,47,69,79,58,57|70|#b97f57,#231a1c,1,722091639|pampeano
ar-sociedad-sportiva-de-bahia-blanca|F|Sarrat|WI|23|89,67,62,67,71,55|76|#e5b48c,#231a1c,1,322829017|pampeano
ar-ipr-sporting|R|Obad|CE|24|72,69,67,61,72,59|69|#f1c9a5,#1b1512,2,3089598364|pampeano
ar-mar-del-plata-club|G|Racalde|CE|28|70,68,69,57,71,66|69|#e5b48c,#231a1c,1,765634991|pampeano
ar-comercial-r-c|J|Kospin|WI|22|74,64,67,54,57,58|68|#d39b72,#5a3b22,1,1752409878|pampeano
ar-mar-del-plata-club|P|Harnandez Coste|FB|25|81,56,62,64,64,57|68|#e5b48c,#c69a52,1,3195193949|pampeano
ar-comodoro-r-c|P|Vargara|PI|21|56,74,48,26,71,55|67|#f1c9a5,#5a3b22,1,2156875218|patagonico
ar-comodoro-r-c|D|Padraza|HO|35|64,65,69,26,69,56|66|#d39b72,#c69a52,0,453244295|patagonico
ar-neuquen-r-c|L|Pareyra Zanelli|PI|28|48,68,56,24,73,68|67|#b97f57,#8a5a2b,1,2730901501|patagonico
ar-calafate-r-c|E|Poez|SL|23|52,67,57,22,69,61|64|#e5b48c,#5a3b22,0,603871677|patagonico
ar-calafate-r-c|J|Mintoya|SL|29|56,65,59,21,77,58|66|#e5b48c,#231a1c,1,3151712361|patagonico
ar-calafate-r-c|J|Miretti|TL|22|61,67,58,31,78,64|68|#d39b72,#c69a52,2,3666753318|patagonico
ar-neuquen-r-c|L|Carda|TL|21|62,65,57,27,77,63|67|#e5b48c,#231a1c,2,2613964811|patagonico
ar-neuquen-r-c|C|Borroso|TL|25|70,71,56,27,70,66|68|#d39b72,#c69a52,1,4249961577|patagonico
ar-calafate-r-c|L|De La Poz|MS|26|62,59,79,58,58,59|67|#5f3b26,#33231a,2,1375378797|patagonico
ar-patoruzu-r-c|J|Cordoso|AP|26|58,45,64,75,52,54|65|#f1c9a5,#1b1512,0,234319583|patagonico
ar-chenque-r-c|M|Irtega|WI|30|75,60,63,48,54,61|67|#f1c9a5,#33231a,0,4211592355|patagonico
ar-comodoro-r-c|F|Comusso|CE|25|67,68,67,63,67,64|67|#e5b48c,#5a3b22,0,2499624499|patagonico
ar-trelew-r-c|F|Sonchez|CE|25|75,60,68,52,61,54|65|#e5b48c,#c69a52,2,4178270476|patagonico
ar-trelew-r-c|L|Vellar|WI|26|72,63,63,52,55,58|66|#e5b48c,#5a3b22,0,1973412740|patagonico
ar-marabunta-r-c|L|Cobella|FB|24|78,64,66,61,60,63|68|#f1c9a5,#c69a52,0,1584876700|patagonico`;
export const TOTS: Tot[] = LISTA.trim().split('\n').map((l) => {
    const [club, first, last, pos, age, sk, pot, look, of] = l.split('|'), n = sk.split(',').map(Number), [skin, hair, style, f] = look.split(',');
    return { t: of as TorneoId, of: TORNEOS.find((q) => q.id === of)!.label, p: { id: `tots-${club}-${first}-${last}`, first, last, pos: pos as Pos, age: Number(age), sk: Object.fromEntries(SKILL_KEYS.map((k, i) => [k, n[i]])) as unknown as Skills, pot: Number(pot), energy: 100, inj: 0, pj: 0, goals: 0, look: { skin, hair, style: Number(style) as Player['look']['style'], f: Number(f) }, club, esp: 'tots' } };
});
const BY = new Map(TOTS.map((q) => [`${q.p.club}|${claveOf(q.p)}`, q]));
/** La carta de la temporada de ese jugador en ese club, si tiene. */
export const totOf = (club: string | undefined, p: Pick<Player, 'first' | 'last'>): Tot | undefined => (club ? BY.get(`${club}|${claveOf(p)}`) : undefined);
export const TOTS_TOP = Math.max(...TOTS.map((q) => ovr(q.p)));
