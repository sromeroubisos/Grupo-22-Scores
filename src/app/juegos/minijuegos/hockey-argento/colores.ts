/*
 * Las camisetas de los clubes. Cada una: camiseta, segundo color, short o pollera y, si no es lisa, el dibujo.
 *
 * FOTO sale de camisetas vistas en fotos (Instagram de los clubes y notas de prensa). CLUB sale del escudo o de
 * los colores del club: el dibujo puede no ser exacto. De los de SIN_DATO no se encontró nada: visten colores
 * inventados. Los tonos están llevados a la paleta del juego.
 */
import type { Kit, Pattern } from '../rugby-seven/sprites.ts';
import { hash, seeded } from './random.ts';

const PALETTE: Record<string, string> = {
    blanco: '#f4f4f4', negro: '#1c1c20', gris: '#8a8f98', marino: '#1b2848', azul: '#1f4fa0', francia: '#1f45c0', celeste: '#7cc6ec', turquesa: '#2fa3cf', petroleo: '#1f6f80', verde: '#0e8a46', ingles: '#0b5138', rojo: '#c8102e', bordo: '#7a1f2e', naranja: '#ef7d1a', amarillo: '#f0c419', marron: '#4a2f1d', violeta: '#4a2f8a', rosa: '#d94f92',
};

/** Con `Club@Región` cuando hay dos clubes con el mismo nombre. */
const FOTO: Record<string, string> = {
    '23 de Agosto': 'rosa negro violeta bastones', '25 de Mayo': 'marino verde marino', '9 de Julio de Rafaela': 'rojo blanco blanco bastones',
    'AACF Quilmes': 'rojo negro negro', Achirense: 'verde blanco negro bastones', Adefu: 'negro naranja negro bastones',
    Adelante: 'rojo blanco blanco', ADEO: 'marino rojo marino bastones', 'Agrario Argentino': 'rojo blanco blanco',
    'Alianza Jesús María': 'azul verde azul bastones', 'Almafuerte de San Luis': 'marino rosa negro', 'Alta Barda': 'ingles amarillo ingles',
    Amaupcn: 'marino naranja naranja', Andersen: 'rojo azul rojo', Andino: 'petroleo marino blanco',
    'Argentino de San Carlos': 'celeste blanco marino bastones', Athenas: 'turquesa blanco turquesa',
    'Atlético 9 de Julio': 'rojo blanco negro bastones', 'Atlético Franck': 'blanco rojo negro banda', 'Atlético Ledesma': 'rojo blanco blanco',
    'Atlético Pellegrini': 'rojo blanco blanco bastones', 'Atlético Rivadavia': 'rojo blanco rojo aros', Aviador: 'marino rojo marino',
    Bancario: 'blanco celeste marino banda', 'Banco Ciudad': 'negro blanco negro bastones', 'Banco Nación de Mendoza': 'azul blanco azul',
    'Banco Provincia': 'blanco rojo blanco banda', 'Barrio Norte': 'blanco verde negro', Berazategui: 'naranja marino marino',
    'Blanco y Negro': 'blanco negro negro bastones', 'Boca Juniors': 'marino amarillo marino banda', 'Boxing Club': 'verde blanco negro aros',
    Bragado: 'rojo marino marino', 'Buenos Aires Cricket': 'marino rojo marino', Calera: 'marino blanco marino', Camioneros: 'blanco verde blanco',
    Cardenales: 'rojo amarillo negro aros', 'Casa del Docente': 'celeste blanco negro aros', CASI: 'negro blanco blanco aros',
    Cauquén: 'francia negro negro', 'CEF 54': 'blanco rojo negro aros', 'Cerro Pilar': 'bordo blanco blanco', 'CET Pinamar': 'naranja marino marino',
    Charabones: 'ingles blanco marino aros', 'Chos Malal': 'blanco rojo blanco bastones', Cipolletti: 'blanco negro negro bastones',
    CISSAB: 'marino naranja marino', 'Ciudad de Bolívar': 'celeste blanco blanco aros', 'Club Italiano': 'rojo blanco blanco',
    'Club Social': 'blanco verde blanco aros', Colón: 'rojo negro negro bastones', 'Colón de San Justo': 'rojo blanco negro bastones',
    'Coronel Suárez': 'marino rojo marino', 'Corrientes Hockey': 'rojo blanco blanco banda', 'Círculo Italiano': 'bordo blanco negro',
    'Córdoba Athletic': 'rojo negro negro cuartos', DARD: 'bordo blanco blanco', 'Defensores de Esquiú': 'rojo negro negro bastones',
    'Defensores del Norte': 'blanco verde verde banda', 'Deportivo Chaltén': 'negro blanco negro', 'Deportivo Madryn': 'negro amarillo negro aros',
    'Deportivo Moro': 'verde blanco verde aros', 'Deportivo Viedma': 'rojo violeta negro bastones', 'El Bolsón': 'francia marino negro',
    'El Calafate': 'marino verde negro aros', 'El Linqueño': 'azul blanco blanco bastones', 'Estrella Roja': 'azul blanco azul',
    Estudiantes: 'rojo blanco negro bastones', 'Estudiantes de La Plata': 'rojo blanco negro bastones',
    'Estudiantes de Resistencia': 'azul rojo azul', 'Estudiantes de Santa Rosa': 'celeste marino negro aros',
    'Estudiantes del Noroeste': 'negro blanco negro bastones', 'Estudiantes Unidos': 'rojo blanco negro bastones', Estudiantil: 'rojo azul marino',
    'Ferro de Pico': 'verde blanco blanco aros', Fisherton: 'blanco bordo bordo aros', 'Florencio Varela': 'blanco marino marino',
    'General Belgrano': 'celeste blanco negro', GEPU: 'amarillo negro negro bastones', 'Gimnasia de La Plata': 'blanco marino marino banda',
    'Golf Paysandú': 'verde blanco blanco', 'Guaraní Antonio Franco': 'blanco rojo negro banda', Hacoaj: 'marino celeste marino',
    'Hispano Americano': 'turquesa marino negro', 'Hualas Patagónico': 'blanco rojo negro aros', Huemules: 'bordo naranja negro',
    Huincul: 'blanco verde francia aros', Huirapuca: 'rojo verde blanco aros', Huracán: 'amarillo azul azul',
    'Hípico Concordia': 'marino blanco marino', IDRA: 'naranja marino marino', 'Independiente de Bahía Blanca': 'rojo marino marino',
    'Independiente de Esquel': 'blanco rojo negro bastones', 'Independiente de Neuquén': 'rojo blanco rojo bastones',
    'Independiente de Tandil': 'rojo negro negro bastones', 'Independiente del Sudoeste': 'rojo verde negro bastones',
    Jaguareté: 'blanco negro marino aros', 'Jockey Club de Rosario': 'blanco ingles negro aros', 'Jockey Club Rosario': 'blanco ingles negro aros',
    'Jockey de Chilecito': 'rojo negro negro', 'Jockey de Rosario': 'blanco ingles negro aros', 'Jockey de Tucumán': 'bordo celeste blanco',
    'Jockey@Tucumán': 'bordo celeste blanco', 'Jorge Newbery': 'turquesa blanco negro', 'Juventud Unida': 'violeta amarillo violeta bastones',
    'La Barranca': 'blanco francia francia', 'La Esperanza Golf': 'blanco verde negro', 'La Salle': 'marino celeste marino aros',
    'La Salle de Santa Fe': 'marino blanco marino', 'La Toma': 'blanco rosa negro', 'La Torre': 'rojo negro negro', Lagartos: 'naranja negro negro',
    'Las Verdes': 'ingles blanco ingles', 'Lawn Tennis': 'blanco azul marino aros', 'Leandro N. Alem': 'celeste marino marino',
    Libertad: 'blanco rojo rojo bastones', Lilán: 'azul rojo marino bastones', Limay: 'negro rojo negro',
    'Lobos Athletic': 'rojo negro negro bastones', 'Lomas de Rivadavia': 'negro rojo negro', 'Los Caranchos': 'marino blanco marino aros',
    'Los Cincuenta': 'blanco violeta marino aros', 'Los Perales': 'marino amarillo negro', 'Los Ñires': 'marino rosa marino',
    Macabi: 'celeste marino marino', 'Maristas de San Rafael': 'ingles blanco ingles', 'Mishqui Mayu': 'francia celeste francia',
    Monteros: 'azul naranja negro', Moro: 'verde blanco verde aros', Muni: 'negro rojo negro', 'Municipal Bariloche': 'blanco amarillo amarillo',
    'Municipal Daireaux': 'marino celeste marino', 'Municipal de Azul': 'marino blanco marino', 'Municipal de Monte': 'blanco negro negro',
    Murialdo: 'amarillo azul azul', Natación: 'blanco negro blanco banda', 'Natación y Gimnasia': 'blanco negro blanco banda',
    Náutico: 'marino celeste marino', 'Náutico MdP': 'marino blanco marino', 'Náutico Rada Tilly': 'negro amarillo negro',
    Obreros: 'azul rojo negro bastones', 'Palermo Bajo': 'bordo amarillo blanco aros', Panteras: 'negro rosa negro', Paracao: 'amarillo azul francia',
    'Pato Balcarce': 'negro naranja negro', Peñarol: 'azul rojo azul bastones', 'Poli 250': 'negro gris negro',
    'Polideportivo Vargas': 'marino blanco marino aros', 'Puerto Belgrano': 'celeste marino marino aros', 'Puerto Nizuc': 'violeta blanco negro',
    'Quilmes High School': 'ingles amarillo ingles', Racing: 'celeste blanco marino bastones', 'Racing de Córdoba': 'celeste blanco negro bastones',
    Rafaela: 'celeste blanco marino bastones', 'Recreativo San Jorge': 'marino amarillo marino', 'Regatas Uruguay': 'blanco celeste negro',
    'Remo de Azul': 'marino celeste marino', 'Ricardo Gutiérrez': 'blanco azul marino aros', Rivadavia: 'rojo blanco negro bastones',
    'River de Mar del Plata': 'blanco rojo negro banda', 'Roque Pérez': 'marino blanco blanco bastones', 'Río Ceballos': 'amarillo marino marino',
    'Saint Catherine’s': 'rojo marino marino', Saladillo: 'blanco azul azul', 'San Esteban': 'turquesa violeta marino',
    'San Fernando@Buenos Aires': 'marino verde marino', 'San Jorge': 'celeste negro negro', 'San Jorge de Santa Cruz': 'negro blanco negro aros',
    'San Lorenzo': 'marino rojo marino bastones', 'San Martín de Catamarca': 'verde blanco blanco bastones',
    'San Martín del Centro': 'celeste marino marino', 'San Martín@Tucumán': 'rojo blanco rojo bastones', 'San Pedro': 'turquesa blanco blanco',
    'Santa Bárbara': 'blanco verde negro aros', 'Santa Lucía': 'ingles negro negro', 'Santa Lucía Golf': 'verde negro negro',
    'Santa María': 'bordo blanco blanco', Sarmiento: 'ingles blanco negro', 'Sarmiento de Catamarca': 'violeta blanco violeta bastones',
    'Sarmiento de Rafaela': 'negro amarillo negro bastones', 'Sarmiento de Resistencia': 'rojo amarillo negro bastones',
    'Sarmiento del Sudoeste': 'marino blanco marino bastones', SEHC: 'negro rosa negro', Senillosa: 'francia blanco negro',
    SIC: 'blanco azul negro aros', 'Sirio Libanesa': 'blanco ingles negro aros', 'Sirio Libanés de Pergamino': 'blanco rojo rojo',
    'Sporting de Punta Alta': 'rojo negro negro bastones', 'Sportivo Independiente': 'rojo marino marino', Susanense: 'rojo blanco blanco',
    'Talleres de Paraná': 'rojo blanco blanco', 'Talleres de Rosario': 'marino amarillo marino', 'Talleres MdP': 'rojo amarillo negro bastones',
    Tarcos: 'rojo blanco blanco', Tesorieri: 'azul rojo marino', 'Tiro Federal de Zapala': 'turquesa violeta negro',
    Trinity: 'blanco marino marino banda', 'Tristán Suárez': 'marino blanco marino', UNCA: 'francia marino marino',
    'Universitario de Córdoba': 'blanco rojo rojo', 'Universitario de La Plata': 'negro blanco negro',
    'Universitario de Rosario': 'azul negro negro aros', 'Universitario MdP': 'marino celeste marino aros',
    'Universitario Rosario': 'azul negro negro aros', 'Universitario@Córdoba': 'rojo blanco negro', 'Universitario@Litoral': 'azul negro negro aros',
    Unión: 'rojo blanco azul bastones', 'Unión Casildense': 'azul rojo azul bastones', 'Unión de La Rioja': 'blanco violeta violeta',
    UNLaR: 'turquesa marino marino', 'Urú Curé': 'marino gris marino cuartos', Viajantes: 'marino rosa marino',
    'Villa Congreso': 'rojo francia negro', 'Villa Dolores': 'rojo negro negro', 'Villa Gesell': 'blanco marino marino',
    'Villa Mitre': 'marino amarillo marino', 'Villa Mitre de Bahía Blanca': 'verde blanco negro bastones', Vuriclub: 'naranja blanco marino',
    Vélez: 'blanco azul blanco',
};

const CLUB: Record<string, string> = {
    '9 de Julio de Río Tercero': 'turquesa blanco blanco banda', ADCP: 'verde azul verde', 'Aguará Guazú': 'marino rojo marino',
    'Albert Einstein': 'azul blanco blanco', Alemán: 'blanco negro negro', Alfiles: 'negro blanco negro aros',
    'Alma Juniors': 'celeste blanco blanco', Almafuerte: 'negro rojo negro', 'Alta Gracia Rugby': 'naranja negro negro aros',
    Alumni: 'rojo blanco blanco bastones', 'Alumni del Sudoeste': 'rojo negro negro', Amigos: 'turquesa negro negro',
    'Antártida Argentina': 'azul blanco azul', Aranduroga: 'negro blanco negro aros', 'Argentino de Bahía Blanca': 'azul blanco azul',
    'Argentino de Pergamino': 'celeste blanco blanco bastones', 'Argentino del Noroeste': 'azul blanco blanco', Arquitectura: 'rojo negro negro aros',
    'Atlético del Rosario': 'bordo celeste blanco aros', 'Atlético Tucumán': 'celeste blanco negro bastones', Banade: 'rojo amarillo negro',
    'Banco Hipotecario': 'azul amarillo azul', 'Banco Mendoza': 'verde blanco negro', 'Banco Nación': 'azul celeste blanco bastones',
    'Banco Provincia MdP': 'rojo blanco negro bastones', 'Banco Provincial': 'azul blanco azul', Banfield: 'verde blanco blanco bastones',
    'Barrio Parque': 'verde blanco verde', Belgrano: 'celeste blanco negro', 'Belgrano Athletic': 'marron amarillo marron aros',
    'Belgrano de Rosario': 'celeste blanco blanco', Bigornia: 'naranja negro negro aros', Biguá: 'marino blanco rojo aros',
    'Boca del Sudoeste': 'marino amarillo marino banda', 'Boca Unidos': 'amarillo rojo rojo bastones', Calafate: 'celeste negro negro bastones',
    Campana: 'marino amarillo marino', Capibá: 'amarillo marron marron', CAPRI: 'rojo amarillo azul', Carcarañá: 'rojo negro negro bastones',
    'Carlos Paz': 'azul blanco azul', 'Catamarca Rugby': 'negro amarillo negro', Central: 'azul amarillo azul bastones',
    'Centro de Cazadores': 'azul rojo azul aros', 'Centro Naval': 'marino blanco blanco', CGR: 'azul rojo azul',
    Champagnat: 'marino blanco blanco banda', Chenque: 'celeste blanco blanco', Ciudad: 'celeste blanco marino',
    'Ciudad de Buenos Aires': 'celeste blanco marino', Coipú: 'violeta celeste violeta', 'Colegio del Sur': 'azul verde azul',
    Comercial: 'celeste blanco blanco', 'Comodoro Rugby': 'azul rojo blanco', CRAI: 'azul celeste marino aros', CRAR: 'verde blanco blanco',
    CUBA: 'azul negro negro', CUNE: 'azul negro negro', CURNE: 'amarillo rojo negro', 'Córdoba Rugby': 'azul blanco blanco',
    'Del Valle Necochea': 'azul rojo azul bastones', 'Deportivo Portugués': 'rojo verde verde bastones', 'Deportivo Sarmiento': 'verde rojo verde',
    'Don Orione': 'amarillo azul azul', 'Draig Goch': 'rojo blanco blanco', Ducilo: 'azul blanco rojo', Duendes: 'verde negro negro',
    Echagüe: 'celeste negro negro', 'El Carmen': 'celeste blanco celeste bastones', 'El Nacional': 'celeste blanco blanco',
    'El Quilla': 'azul blanco azul', 'Empleados de Comercio': 'francia blanco blanco', 'Estudiantes de Paraná': 'negro blanco blanco bastones',
    Ferro: 'verde blanco blanco', GEBA: 'celeste blanco marino aros', GER: 'azul amarillo marino bastones', Germinal: 'verde blanco blanco bastones',
    'Gigantes de Pilar': 'verde blanco blanco', 'Gimnasia de Jujuy': 'celeste blanco blanco bastones',
    'Gimnasia y Esgrima de Pergamino': 'azul amarillo azul', 'Gimnasia y Tiro': 'celeste blanco blanco bastones',
    Hindú: 'celeste amarillo blanco aros', Huanguelén: 'verde blanco blanco bastones', Huazihul: 'rojo negro negro bastones',
    Hurling: 'verde violeta violeta', 'Independiente de Oliva': 'marino blanco marino', 'Jockey Club': 'rojo blanco blanco aros',
    'Jockey Club Córdoba': 'rojo blanco blanco aros', 'Jockey de Río Cuarto': 'naranja negro negro', 'Jockey de Salta': 'rojo blanco blanco',
    'Jockey de Venado Tuerto': 'amarillo rojo azul', 'Jockey Villa María': 'verde blanco blanco', 'La Paz': 'rojo verde rojo',
    'La Querencia': 'azul verde blanco', 'La Tablada': 'azul rojo azul aros', Lanús: 'bordo blanco blanco', 'Las Águilas': 'negro blanco negro',
    Liceo: 'negro celeste negro bastones', 'Liceo Naval': 'celeste blanco marino aros', Lince: 'rojo gris gris', Logaritmo: 'bordo blanco marino',
    Lomas: 'ingles amarillo ingles aros', 'Lomas Athletic': 'ingles amarillo ingles aros', 'Lomas del Golf': 'negro blanco blanco',
    'Los Cachorros': 'azul rojo azul', 'Los Caldenes': 'verde celeste verde', 'Los Cardos': 'verde blanco blanco', 'Los Miuras': 'rojo negro negro',
    'Los Pehuenes': 'verde blanco verde', 'Los Teros': 'negro blanco negro', 'Los Tordos': 'marino rojo blanco aros',
    'Luján Rugby': 'celeste azul blanco', Lácar: 'rojo blanco blanco', 'Mar del Plata Club': 'verde marron marron',
    Marabunta: 'verde blanco blanco aros', 'Mariano Moreno': 'rojo blanco blanco banda', Marista: 'blanco rojo marino banda',
    'Martín Güemes': 'ingles amarillo ingles', 'MDQ 06': 'marino rojo marino', Mitre: 'azul blanco azul', 'Monte Grande': 'rojo negro negro aros',
    'Monte Hermoso': 'rojo blanco rojo bastones', 'Municipal@Litoral': 'negro blanco negro aros',
    'Municipalidad de Vicente López': 'verde blanco rojo', 'Municipalidad de Viedma': 'rojo negro negro', 'Nelson Page': 'verde blanco blanco',
    'Neuquén Rugby': 'azul blanco blanco', 'New Lawn': 'francia blanco blanco', 'Newell’s': 'rojo negro negro bastones',
    'Nueva Era': 'rojo blanco blanco', Obras: 'blanco rojo rojo banda', 'Old Lions': 'azul rojo blanco aros', 'Old Resian': 'rojo blanco marino aros',
    'Olimpo de Jujuy': 'bordo negro negro', Olivos: 'naranja negro negro aros', 'Once Unidos': 'verde blanco blanco', Pacífico: 'verde blanco negro',
    Palihue: 'verde blanco blanco', 'Paraná Rowing': 'marino celeste marino', Patoruzú: 'amarillo negro negro aros',
    Peumayén: 'negro blanco negro aros', Pico: 'rojo negro negro aros', Popeye: 'bordo blanco negro', Porteño: 'celeste blanco blanco bastones',
    Profesionales: 'turquesa gris turquesa', Provincial: 'rojo blanco blanco', Pucará: 'rojo azul azul aros',
    'Puerto Madryn Rugby': 'azul rojo blanco aros', Pueyrredón: 'azul blanco azul', Quilmes: 'blanco marino marino', Regatas: 'marino naranja marino',
    'Regatas Andino': 'marino blanco marino', 'Regatas Bella Vista': 'amarillo azul azul aros', 'Regatas de San Nicolás': 'marino naranja marino',
    'Regatas Resistencia': 'rojo blanco blanco banda', Regina: 'azul marino marino', Riachuelo: 'francia blanco francia',
    'Richet y Zapata': 'violeta blanco blanco', 'River Plate': 'blanco rojo negro banda', 'Roca Rugby': 'rojo marino marino',
    'Rosario Central': 'azul amarillo azul bastones', Rowing: 'marino celeste blanco', SAG: 'blanco rojo negro',
    'SAG Lomas de Zamora': 'rojo negro negro', 'Salto Grande': 'azul blanco azul', 'San Cirano': 'azul verde azul bastones',
    'San Esteban La Vieja Guardia': 'turquesa violeta marino', 'San Fernando de Resistencia': 'rojo negro negro bastones',
    'San Francisco': 'verde blanco azul', 'San Juan Rugby': 'verde celeste blanco', 'San Luis': 'marino rojo marino bastones',
    'San Martín de Villa María': 'rojo blanco negro', 'San Martín@Buenos Aires': 'verde blanco marino bastones',
    'San Patricio': 'rojo negro negro bastones', 'Santa Fe Rugby': 'marino rojo blanco', 'Santa Rosa Rugby': 'bordo amarillo bordo',
    'Santiago Lawn Tennis': 'rojo blanco blanco bastones', 'Santiago Rugby': 'negro naranja negro', SITAS: 'blanco rojo negro',
    Sixty: 'celeste blanco azul aros', 'Social de La Rioja': 'rojo azul azul bastones', 'Sociedad Sportiva': 'violeta blanco violeta',
    Somisa: 'azul blanco blanco', Sporting: 'negro blanco negro', 'Sporting Alta Gracia': 'verde blanco blanco',
    Sportivo: 'verde rojo blanco bastones', 'Sportivo Realicó': 'rojo negro negro', Sportsman: 'marino blanco blanco', Suri: 'rojo marino marino',
    Tacurú: 'naranja verde negro', 'Tacurú de Mendoza': 'azul amarillo azul', Tala: 'blanco negro negro aros',
    Talleres: 'marino blanco marino bastones', Taraguy: 'negro verde negro', Teqüe: 'azul rojo blanco', Tigres: 'negro rojo blanco aros',
    Tilcara: 'verde amarillo negro', 'Tiro Federal': 'violeta amarillo violeta bastones', 'Trelew Rugby': 'azul blanco blanco',
    'Tucumán Rugby': 'verde negro blanco aros', Uncas: 'amarillo negro negro aros', 'Universidad de Cuyo': 'azul blanco azul',
    'Universidad de Río Cuarto': 'celeste negro negro', 'Universidad de San Juan': 'celeste amarillo celeste',
    'Universidad Siglo 21': 'verde blanco blanco', 'Universitario de Bahía Blanca': 'blanco rojo rojo',
    'Universitario de Salta': 'verde blanco blanco', 'Universitario de San Juan': 'negro blanco negro',
    'Universitario de Santa Fe': 'negro blanco negro', 'Universitario@Tucumán': 'azul blanco azul',
    'Universitarios del Comahue': 'turquesa negro negro', 'Unión Agrarios Cerrito': 'verde blanco blanco bastones',
    'Unión de Oncativo': 'bordo blanco blanco', 'Unión del Sur': 'azul blanco azul banda', 'Ushuaia Rugby': 'azul rojo azul',
    UVT: 'azul rojo azul bastones', 'Villa Cubas': 'rojo blanco rojo bastones', Vistalba: 'ingles naranja ingles', Williches: 'petroleo negro negro',
    Zapallar: 'negro blanco blanco bastones',
};

export const SIN_DATO = [
    'ATSA', 'Almafuerte de Rafaela', 'Atlético Villegas', 'Bancarios', 'Banco del Chaco', 'Barrio Sur', 'Ben Hur', 'Bicicross', 'Chamical', 'Conejos',
    'Cordillerano', 'Cosmopolita', 'Eventos del Sur', 'Hockey Social', 'Hípico de Concepción', 'Independiente de La Rioja', 'Integración Deportiva',
    'Interior Catamarca', 'Jujuy Hockey', 'La Fraternidad', 'Las Águilas de San Luis', 'Lion', 'Loreto', 'Movimiento Evita', 'Municipal', 'Patagon',
    'Punta Arenas', 'Roma', 'San Vicente', 'Sanidad', 'Unión de Bahía Blanca',
];

const INVENTED = ['rojo blanco blanco', 'azul blanco blanco', 'verde blanco blanco', 'marino celeste marino', 'celeste blanco marino', 'naranja negro negro', 'violeta blanco violeta', 'bordo blanco blanco'];
const SUFFIX = / (?:[B-E]|(Rojo|Azul|Azulgrana|Verde|Blanco|Negro|Celeste|Amarillo|Gris))$/;

const lookup = (name: string, region: string) => FOTO[`${name}@${region}`] ?? CLUB[`${name}@${region}`] ?? FOTO[name] ?? CLUB[name];

/** La camiseta de un club. El segundo equipo usa la del primero, salvo que se llame por un color: ahí manda ese color. */
export function kitOfClub(name: string, region: string): Kit {
    const own = lookup(name, region); // «Remo de Azul» se llama así: no es el equipo azul de nadie
    const tone = own ? undefined : SUFFIX.exec(name)?.[1]?.toLowerCase();
    const base = name.replace(SUFFIX, '');
    const known = own ?? lookup(base, region) ?? INVENTED[Math.floor(seeded(hash(`${base}|colores`))() * INVENTED.length)];
    const [first, other, shorts, drawing = 'liso'] = known.split(' ');
    let [shirt, second, pattern] = [first, other, drawing];
    if (tone && tone !== 'azulgrana' && tone !== shirt) [shirt, second, pattern] = [tone, shirt, 'liso'];
    return { shirt: PALETTE[shirt], shirt2: PALETTE[second], shorts: PALETTE[shorts], socks: PALETTE[shirt], pattern: pattern as Pattern };
}
