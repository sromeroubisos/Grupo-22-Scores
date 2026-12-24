/*
 * Todas las selecciones que no salen de los otros juegos: el resto de las uniones del mundo.
 * código|nombre|camiseta|segundo color|short|dibujo|rugby m|rugby f|hockey m|hockey f  (nivel; vacío = no compite)
 * Los niveles son una estimación propia para el juego, no un dato oficial. Datos puros.
 * En rugby masculino, las que están en el ranking de World Rugby toman su nivel de `WORLD_LEVELS` (scripts/primera/ranking-selecciones.mjs) y no de acá.
 */
const B = '#1c1c20', W = '#f4f4f4', R = '#c8102e', N = '#1b2848', G = '#0b6b3a', Y = '#f4c430', S = '#6fb7e6', O = '#ef7d1a';
const T = (s: string) => s.replace(/@([BWRNGYSO])/g, (_, k: string) => ({ B, W, R, N, G, Y, S, O } as Record<string, string>)[k]);
export const WORLD: string[] = T(`
RUS|Rusia|@R|@W|@N|liso|56|58|64|62
UKR|Ucrania|#2f6fc4|@Y|#2f6fc4|mitades|48|44|60|56
POL|Polonia|@W|@R|@R|liso|52|50||
CZE|Chequia|#1f4fa3|@R|@W|mitades|61|52|57|
SWE|Suecia|@Y|#1f5fa8|#1f5fa8|liso|48|64|52|42
DEN|Dinamarca|@R|@W|@W|liso|42|44|46|40
NOR|Noruega|@R|@N|@N|banda|38|38|34|
FIN|Finlandia|@W|#1f4fa3|#1f4fa3|banda|38|48|40|36
LTU|Lituania|@Y|@G|@G|aros|44|38|50|55
LAT|Letonia|#8a1f2d|@W|@W|banda|43|36||
EST|Estonia|#3f8fd0|@B|@B|liso|32|||
CRO|Croacia|@R|@W|#1f4fa3|mitades|46|40|53|46
SRB|Serbia|@R|#1f4fa3|@W|liso|40|34|44|38
SLO|Eslovenia|@W|#1f7f5c|#1f4fa3|banda|40|34|46|42
SVK|Eslovaquia|@W|#1f4fa3|#1f4fa3|banda|34||48|47
BIH|Bosnia y Herzegovina|#1f4fa3|@Y|#1f4fa3|liso|38|32||
MNE|Montenegro|@R|@Y|@R|liso|30|||
MKD|Macedonia del Norte|@R|@Y|@R|bastones|30|||
BUL|Bulgaria|@W|@G|@G|banda|40|32|42|40
HUN|Hungría|@R|@G|@W|banda|42|38|46|44
MDA|Moldavia|#1f4fa3|@Y|@R|liso|41|||
BLR|Bielorrusia|@R|@G|@W|liso|34||56|63
AUT|Austria|@R|@W|@W|aros|41|42||60
LUX|Luxemburgo|#e2342d|#49b0e0|@W|aros|42|36|42|40
MLT|Malta|@R|@W|@R|mitades|44||47|38
ISR|Israel|@W|#1f4fa3|#1f4fa3|aros|44|36||
CYP|Chipre|@W|@O|@W|liso|40||38|
GRE|Grecia|#1f6fc0|@W|@W|aros|36||44|36
TUR|Turquía|@R|@W|@W|liso|36|38|50|57
AND|Andorra|#1f4fa3|@Y|@R|bastones|38|||
MON|Mónaco|@W|@R|@R|mitades|36|||
ISL|Islandia|#1f4fa3|@R|#1f4fa3|banda|28|||
GIB|Gibraltar|@R|@W|@W|liso|||46|40
MAD|Madagascar|@W|@G|@R|banda|50|60||
MAR|Marruecos|@R|@G|@R|liso|52|44|44|38
TUN|Túnez|@R|@W|@W|liso|51|50|40|34
NGR|Nigeria|@G|@W|@G|liso|46|42|52|56
GHA|Ghana|@Y|@G|@R|banda|46|44|56|60
CMR|Camerún|@G|@Y|@R|liso|43|56|42|38
BOT|Botsuana|@S|@B|@B|banda|42|42|38|40
SWZ|Esuatini|#3a5fcd|@Y|@R|banda|36||32|34
LES|Lesoto|#1f4fa3|@G|@W|liso|32|32||
TAN|Tanzania|#2f9e4a|@B|#1f8fd0|banda|34|32|40|38
RWA|Ruanda|#1f9fd8|@Y|@G|liso|36|34|32|
BDI|Burundi|@R|@W|@G|banda|34|32||
MLI|Malí|@Y|@G|@R|bastones|38|36||
BFA|Burkina Faso|@R|@G|@G|mitades|37|42||
TOG|Togo|@G|@Y|@R|aros|36|32||
BEN|Benín|@Y|@G|@R|liso|36|32||
NIG|Níger|@O|@W|@G|liso|32|||
MTN|Mauritania|@G|@Y|@G|liso|31|||
COD|RD del Congo|#1f8fe0|@R|#1f8fe0|banda|40|36|30|
CGO|Congo|@R|@G|@Y|banda|34|32||
GAB|Gabón|@Y|@G|#2f6fc4|liso|36|34||
CHA|Chad|#1f3f8f|@Y|@R|liso|32|||
GUI|Guinea|@R|@Y|@G|liso|34|32||
GAM|Gambia|@R|#1f4fa3|@G|banda|30|||
SLE|Sierra Leona|#4fb84f|@W|#2f8fd0|aros|29|||
LBR|Liberia|@R|@W|#1f4fa3|aros|29|||
MRI|Mauricio|@R|@Y|@N|aros|40|36|36|34
SEY|Seychelles|@R|#1f6fc0|@W|banda|28||30|
MOZ|Mozambique|@R|@Y|@B|banda|32||34|34
ANG|Angola|@R|@B|@B|mitades|32||30|
ETH|Etiopía|@G|@Y|@R|liso|28|||
LBA|Libia|@B|@G|@R|banda|32|||
EGY|Egipto|@R|@B|@B|liso|38|36||44
SUD|Sudán|@R|@W|@B|aros|28|||
COL|Colombia|@Y|#1f3f8f|@R|liso|48|62|40|42
VEN|Venezuela|#7a1f35|@Y|#7a1f35|liso|43|46|44|46
PER|Perú|@W|@R|@W|banda|42|46|48|52
MEX|México|#0f6b45|@W|@W|liso|45|46|57|58
ECU|Ecuador|@Y|#1f4fa3|#1f4fa3|liso|34|34|38|40
BOL|Bolivia|@G|@W|@W|liso|32|32|38|40
CRC|Costa Rica|@R|#1f4fa3|#1f4fa3|liso|42|38|38|40
GUA|Guatemala|@S|@W|@W|mitades|42|38|44|46
PAN|Panamá|@R|@W|#1f4fa3|liso|36|32|36|38
ESA|El Salvador|#1f4fa3|@W|@W|liso|35|32|34|
HON|Honduras|@W|#2f8fd0|@W|liso|32||34|
NCA|Nicaragua|#2f8fd0|@W|#2f8fd0|aros|31|||
DOM|República Dominicana|#1f3f8f|@R|@W|mitades|34|32|42|44
CUB|Cuba|@R|@W|#1f4fa3|liso|34||54|54
PUR|Puerto Rico|@R|@W|#1f4fa3|aros|34|32|46|45
JAM|Jamaica|@Y|@G|@B|banda|46|48|48|50
TTO|Trinidad y Tobago|@R|@B|@B|banda|48|50|58|54
BAR|Barbados|#1f4fa3|@Y|@Y|bastones|42|38|50|52
GUY|Guyana|@G|@Y|@R|banda|44|40|50|52
BER|Bermudas|@R|@W|#1f4fa3|liso|46|38|42|42
CAY|Islas Caimán|@N|@W|@W|liso|44|42||36
BAH|Bahamas|#1fa5b8|@Y|@B|liso|38|34|36|38
SVG|San Vicente y las Granadinas|#1f5fb0|@Y|@G|bastones|34|32||
LCA|Santa Lucía|@S|@Y|@B|liso|33|||
CUW|Curazao|#1f3f9f|@Y|@W|liso|33|||
SRI|Sri Lanka|@G|@Y|@G|liso|52|46|52|50
PHI|Filipinas|#1f4fa3|@R|@Y|mitades|52|46|38|38
SGP|Singapur|@R|@W|@W|liso|48|48|54|56
THA|Tailandia|#28327a|@R|@W|aros|46|54|52|62
TPE|China Taipéi|#1f4fa3|@W|@W|liso|46|44|50|56
CHN|China|@R|@Y|@R|liso|48|||
IND|India|#4aa3df|@O|@N|liso|44|50||
PAK|Pakistán|#0b5a34|@W|@W|liso|44|38||40
QAT|Catar|#7a1f3d|@W|@W|liso|43|34|44|
KSA|Arabia Saudita|@W|@G|@G|liso|36||38|
IRN|Irán|@W|@G|@R|aros|44|38|54|52
LBN|Líbano|@R|@G|@W|liso|44|||
JOR|Jordania|@R|@W|@B|liso|38|32||
SYR|Siria|@G|@W|@B|liso|30|||
IRQ|Irak|@W|@G|@B|liso|30||36|
KUW|Kuwait|#1f6fc0|@W|@W|liso|32||36|
BRN|Baréin|@R|@W|@R|mitades|34|||
OMA|Omán|@R|@G|@W|liso|32||64|50
KAZ|Kazajistán|#3fb5d8|@Y|#3fb5d8|liso|48||54|
UZB|Uzbekistán|#1f9fc8|@W|@G|aros|42|36|54|50
KGZ|Kirguistán|@R|@Y|@R|liso|36|34|30|
MGL|Mongolia|@R|#1f4fa3|@Y|bastones|36|34||
IDN|Indonesia|@R|@W|@W|liso|40|38|52|54
LAO|Laos|#1f3f9f|@R|@W|aros|36|42||
CAM|Camboya|#1f3f9f|@R|@R|liso|34||38|38
VIE|Vietnam|@R|@Y|@R|liso|30||36|36
MYA|Myanmar|@Y|@G|@R|aros|30||44|38
BRU|Brunéi|@Y|@B|@B|banda|34||38|38
MAC|Macao|@G|@W|@G|liso|32||38|36
NEP|Nepal|@R|#1f3f9f|#1f3f9f|liso|34|34|40|40
BAN|Bangladés|#0b6b4a|@R|@W|liso|36|32|63|46
AFG|Afganistán|@B|@R|@G|bastones|30||36|
KOR|Corea del Sur|@W|@R|@N|liso||46||
UAE|Emiratos Árabes|@W|@R|@G|liso||42||
MAS|Malasia|@Y|@B|@B|aros||44||
PNG|Papúa Nueva Guinea|@R|@B|@Y|mitades|48|54|48|50
SOL|Islas Salomón|#1f6fc0|@G|@Y|banda|42|42|38|38
VAN|Vanuatu|@G|@R|@B|banda|38|36|46|44
COK|Islas Cook|#1f7f5c|@W|@W|liso|48|46||
NIU|Niue|@Y|#1f4fa3|@B|liso|40|36||
TAH|Tahití|@R|@W|@W|aros|40|36|36|34
ASA|Samoa Americana|#1f3f7a|@R|@W|liso|40|40||
TUV|Tuvalu|@S|@Y|@N|liso|34||32|
NCL|Nueva Caledonia|#1f6fc0|@R|@G|aros|38|34|38|38
GUM|Guam|#1f3f7a|@R|@W|liso|42|40||
FIJ|Fiyi|@W|@B|@B|liso|||56|58
SAM|Samoa|#1f3f9f|@W|@W|liso|||46|48
TGA|Tonga|@R|@W|@W|liso|||44|44
GEO|Georgia|#8a1f2d|@W|@W|liso||44|40|
ROU|Rumania|@Y|#1f4fa3|#1f4fa3|liso||50|42|40
POR|Portugal|@R|@G|@G|liso||58|58|48
BEL|Bélgica|@R|@Y|@B|liso||56||
GER|Alemania|@W|@B|@B|liso||58||
SUI|Suiza|@R|@W|@W|liso||48|60|56
URU|Uruguay|@S|@B|@B|liso||48||
CHI|Chile|@R|@N|@N|liso||46||
PAR|Paraguay|@R|@W|#1f4fa3|bastones||48|46|
BRA|Brasil|#f7d417|#0f7a43|#1f4fa3|liso||||52
ZIM|Zimbabue|@G|@Y|@G|aros||48|46|50
NAM|Namibia|#1f4fa3|@R|@W|banda||46|48|54
ZAM|Zambia|#1f8f4a|@O|@B|liso||44|42|50
UGA|Uganda|@B|@Y|@R|aros||54|44|44
SEN|Senegal|@W|@G|@G|liso||44||
CIV|Costa de Marfil|@O|@W|@G|liso||46||
ALG|Argelia|@W|@G|@G|liso||42|34|
KEN|Kenia|@B|@R|@B|aros|||52|
HKG|Hong Kong China|@R|@W|@W|liso|||54|56
MWI|Malaui|@R|@B|@G|banda|30||34|40
SKN|San Cristóbal y Nieves|@G|@R|@B|banda|29|||
`).trim().split('\n');

/** Las filas del catálogo para las que faltan. `have` son los ids que ya existen. */
export function worldRows(sport: 'rugby' | 'hockey', have: Set<string>): string[] {
    const cols = sport === 'rugby' ? [['nat-', 6, 'm'], ['natf-', 7, 'f']] as const : [['nc-', 8, 'm'], ['nd-', 9, 'f']] as const;
    return WORLD.flatMap((r) => {
        const q = r.split('|');
        return cols.flatMap(([pre, i, g]) => { const id = pre + q[0].toLowerCase(); return q[i] && !have.has(id) ? [`${id}|${q[1]}|${q[0]}|${q[2]}|${q[3]}|${q[4]}|${q[5]}|${q[i]}|${g}|sel`] : []; });
    });
}
