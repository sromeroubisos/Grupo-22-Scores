/*
 * La bandera de cada selección. El juego usa códigos de tres letras (los del deporte) y los archivos
 * de `public/flags` van con los de dos. Datos puros: el test controla que no falte ninguna.
 */
const FILES = `
AFG af ALG dz AND ad ANG ao ARG ar ASA as AUS au AUT at BAH bs BAN bd BAR bb BDI bi BEL be BEN bj BER bm BFA bf BIH ba BLR by BOL bo
BOT bw BRA br BRN bh BRU bn BUL bg CAM kh CAN ca CAY ky CGO cg CHA td CHI cl CHN cn CIV ci CMR cm COD cd COK ck COL co CRC cr CRO hr
CUB cu CUW cw CYP cy CZE cz DEN dk DOM do ECU ec EGY eg ENG gb-eng ESA sv ESP es EST ee ETH et FIJ fj FIN fi FRA fr GAB ga GAM gm
GEO ge GER de GHA gh GIB gi GRE gr GUA gt GUI gn GUM gu GUY gy HKG hk HON hn HUN hu IDN id IND in IRL ie IRN ir IRQ iq ISL is ISR il
ITA it JAM jm JOR jo JPN jp KAZ kz KEN ke KGZ kg KOR kr KSA sa KUW kw LAO la LAT lv LBA ly LBN lb LBR lr LCA lc LES ls LTU lt LUX lu
MAC mo MAD mg MAR ma MAS my MDA md MEX mx MGL mn MKD mk MLI ml MLT mt MNE me MON mc MOZ mz MRI mu MTN mr MWI mw MYA mm NAM na NCA ni
NCL nc NED nl NEP np NGR ng NIG ne NIU nu NOR no NZL nz OMA om PAK pk PAN pa PAR py PER pe PHI ph PNG pg POL pl POR pt PUR pr QAT qa
ROU ro RSA za RUS ru RWA rw SAM ws SCO gb-sct SEN sn SEY sc SGP sg SKN kn SLE sl SLO si SOL sb SRB rs SRI lk SUD sd SUI ch SVG vc
SVK sk SWE se SWZ sz SYR sy TAH pf TAN tz TGA to THA th TOG tg TPE tw TTO tt TUN tn TUR tr TUV tv UAE ae UGA ug UKR ua URU uy USA us
UZB uz VAN vu VEN ve VIE vn WAL gb-wls ZAM zm ZIM zw`.trim().split(/\s+/);
const MAP = new Map(Array.from({ length: FILES.length / 2 }, (_, i): [string, string] => [FILES[i * 2], FILES[i * 2 + 1]]));

/** El archivo de la bandera de un país, o null si no la tenemos. */
export const flagOf = (code: string): string | null => (MAP.has(code) ? `/flags/${MAP.get(code)}.svg` : null);
/** La bandera de un equipo: solo las selecciones llevan. */
export const teamFlag = (id: string): string | null => (/^n(at|atf|d|c)-[a-z]{3}$/.test(id) ? flagOf(id.slice(-3).toUpperCase()) : null);
