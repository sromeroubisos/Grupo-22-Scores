/*
 * Las ligas locales de todo el país. Datos puros: los clubes de cada una van del más fuerte al más flojo.
 * El orden sale de la última tabla o de los últimos resultados que se encontraron; donde no hay, es aproximado.
 * Los niveles son nuestros. Los colores que no están en COLORS los arma el juego a partir del nombre.
 */
export const ZONES = ['Buenos Aires', 'Centro', 'Litoral', 'Cuyo', 'NOA', 'NEA', 'Patagonia'] as const;
export type Zone = (typeof ZONES)[number];

export interface LocalLeague {
    id: string;
    zone: Zone;
    region: string;
    name: string;
    gender: 'damas' | 'caballeros';
    level: number;
    up?: string;
    down?: string;
    top: number;
    low: number;
    clubs: string;
}

/** Color principal, para los clubes de los que se conoce. */
export const COLORS: Record<string, string> = {
    Talleres: '#1b2848', 'Carlos Paz': '#0e7a46', 'Jockey Villa María': '#036d03', 'Sporting Alta Gracia': '#1f4fa0', Belgrano: '#7cc6ec',
    'Los Tordos': '#1f3a8a', Murialdo: '#f0c419', 'Regatas Andino': '#1f4fa0', 'Maristas de San Rafael': '#0e7a46', Alemán: '#f4f4f4', Vistalba: '#0e7a46', 'Santiago Lawn Tennis': '#c8102e',
    'Boca Unidos': '#f0c419', 'San Patricio': '#c8102e', 'San Juan Rugby': '#00a365', 'Gimnasia y Tiro': '#1faee2', 'Universitario de Salta': '#00a235', 'Jockey de Salta': '#ff0101', Tigres: '#0a0a0a',
    'Old Lions': '#0000fb', 'Independiente de Neuquén': '#c8102e', 'Los Pehuenes': '#0e7a46',
    'Universitario de Bahía Blanca': '#f4f4f4', 'El Nacional': '#7cc6ec', Pacífico: '#0e7a46', 'Argentino de Bahía Blanca': '#1f4fa0', Palihue: '#0e7a46', 'Sporting de Punta Alta': '#c8102e', CRAR: '#0e7a46',
    'Atlético Franck': '#c8102e', Unión: '#c8102e', 'Talleres de Paraná': '#c8102e', 'Estudiantes de Paraná': '#f0c419', Tilcara: '#0e7a46', Capibá: '#f0c419', CASI: '#1b2848', SIC: '#1f4fa0', Ferro: '#0e7a46',
    Banfield: '#0e7a46', Lanús: '#a3122a', Vélez: '#1f4fa0', 'Boca Juniors': '#1f3a8a', Colón: '#c8102e', Hurling: '#332462',
    'El Quilla': '#1f4fa0', 'Newell’s': '#f42121', 'Rosario Central': '#144178',
};

export const LOCAL: LocalLeague[] = [
    { id: 'cba-b-d', zone: 'Centro', region: 'Córdoba', name: 'Damas B', gender: 'damas', level: 2, up: 'cba-d', down: 'cba-c-d', top: 61, low: 50, clubs: 'Talleres|Carlos Paz|Jockey Villa María|San Martín de Villa María|Córdoba Athletic Negro|El Carmen|Córdoba Rugby|La Tablada Rojo|La Salle Blanco|Antártida Argentina|Córdoba Athletic Rojo' },
    { id: 'cba-c-d', zone: 'Centro', region: 'Córdoba', name: 'Damas C', gender: 'damas', level: 3, up: 'cba-b-d', down: 'cba-d-d', top: 53, low: 44, clubs: 'Alta Gracia Rugby|Alianza Jesús María|Palermo Bajo B|Tala Blanco|Universitario Blanco|Calera|Unión de Oncativo|Barrio Parque Verde|La Tablada Azulgrana|Carlos Paz B' },
    { id: 'cba-d-d', zone: 'Centro', region: 'Córdoba', name: 'Damas D', gender: 'damas', level: 4, up: 'cba-c-d', down: 'cba-e-d', top: 47, low: 40, clubs: 'Belgrano|Sporting Alta Gracia|Las Verdes|Jockey Club Blanco|Barrio Parque Blanco|La Salle Celeste|Palermo Bajo C|La Tablada Azul|Talleres Blanco|Tala Blanco y Negro' },
    { id: 'lit-d-d', zone: 'Litoral', region: 'Litoral', name: 'Litoral D', gender: 'damas', level: 4, up: 'lit-c-d', top: 47, low: 40, clubs: 'Gimnasia y Esgrima de Pergamino|Almafuerte|Alumni|Newell’s B|CGR|Provincial D|Provincial C|GER C|Cosmopolita|Talleres de Rosario|Old Resian C|Belgrano de Rosario' },
    { id: 'lit-c', zone: 'Litoral', region: 'Litoral', name: 'Amistad', gender: 'caballeros', level: 1, top: 66, low: 44, clubs: 'Jockey Club Rosario B|GER B|Newell’s|Universitario Rosario B|Provincial|Sirio Libanés de Pergamino|Rosario Central|Regatas de San Nicolás|Fisherton|ADEO|Gimnasia y Esgrima de Pergamino|Old Resian' },
    { id: 'mdp-3-d', zone: 'Buenos Aires', region: 'Mar del Plata', name: 'Top Nivel 3', gender: 'damas', level: 3, up: 'mdp-b-d', top: 52, low: 42, clubs: 'River de Mar del Plata|Sporting B|Unión del Sur B|MDQ 06|IDRA B|Comercial|CET Pinamar|Banco Provincia MdP B|Libertad|Pueyrredón' },
    { id: 'pat-b-d', zone: 'Patagonia', region: 'Patagonia', name: 'Patagónico B', gender: 'damas', level: 2, up: 'pat-d', down: 'pat-c-d', top: 59, low: 48, clubs: 'Adefu|Chenque|Calafate|Panteras|Colegio del Sur|Vuriclub|Andino|Náutico Rada Tilly' },
    { id: 'pat-c-d', zone: 'Patagonia', region: 'Patagonia', name: 'Patagónico C', gender: 'damas', level: 3, up: 'pat-b-d', top: 51, low: 43, clubs: 'Eventos del Sur|Independiente de Esquel|Municipal Bariloche|Ushuaia Rugby B|Estudiantes|Las Águilas|Santa Lucía Golf' },
    { id: 'mza-d', zone: 'Cuyo', region: 'Mendoza', name: 'Damas A', gender: 'damas', level: 1, top: 80, low: 58, clubs: 'Los Tordos|Marista|Murialdo|Banco Mendoza|Regatas Andino|Maristas de San Rafael|Teqüe|Universidad de Cuyo|Obras|Alemán|Liceo|Vistalba|Peumayén|Tacurú de Mendoza' },
    { id: 'mza-c', zone: 'Cuyo', region: 'Mendoza', name: 'Caballeros', gender: 'caballeros', level: 1, top: 74, low: 58, clubs: 'Alemán|Murialdo|Vistalba|Banco Mendoza|Regatas Andino|Banco Nación de Mendoza|Obras|Universidad de San Juan' },
    { id: 'sju-d', zone: 'Cuyo', region: 'San Juan', name: 'Primera A', gender: 'damas', level: 1, top: 75, low: 54, clubs: 'San Juan Rugby|Universidad de San Juan|Universitario de San Juan|Lomas de Rivadavia|UVT|Richet y Zapata|Huazihul|Alfiles' },
    { id: 'slu-d', zone: 'Cuyo', region: 'San Luis', name: 'Provincial', gender: 'damas', level: 1, top: 62, low: 50, clubs: 'GEPU|Los Caldenes|Aviador|La Torre|Juventud Unida|La Fraternidad' },
    { id: 'slu-c', zone: 'Cuyo', region: 'San Luis', name: 'Provincial', gender: 'caballeros', level: 1, top: 60, low: 46, clubs: 'San Vicente|Aviador|Almafuerte de San Luis|La Toma|Los Caldenes|GEPU|Las Águilas de San Luis' },
    { id: 'rio-d', zone: 'Cuyo', region: 'La Rioja', name: 'Oficial', gender: 'damas', level: 1, top: 60, low: 44, clubs: 'Social de La Rioja|DARD|Independiente de La Rioja|UNLaR|Polideportivo Vargas|Jockey de Chilecito|Riachuelo|Chamical' },
    { id: 'rio-c', zone: 'Cuyo', region: 'La Rioja', name: 'Oficial', gender: 'caballeros', level: 1, top: 56, low: 46, clubs: 'Social de La Rioja|Polideportivo Vargas|UNLaR|Unión de La Rioja' },
    { id: 'sal-d', zone: 'NOA', region: 'Salta', name: 'Primera', gender: 'damas', level: 1, top: 75, low: 56, clubs: 'Popeye|Universitario de Salta|Jockey de Salta|Gimnasia y Tiro|Tigres|Sirio Libanesa|Los Cachorros' },
    { id: 'sal-c', zone: 'NOA', region: 'Salta', name: 'Primera', gender: 'caballeros', level: 1, top: 74, low: 64, clubs: 'Popeye|Gimnasia y Tiro|Los Cachorros|Jockey de Salta' },
    { id: 'juj-d', zone: 'NOA', region: 'Jujuy', name: 'Primera', gender: 'damas', level: 1, top: 66, low: 50, clubs: 'Jujuy Hockey|La Esperanza Golf|Suri|Gimnasia de Jujuy|San Pedro|Olimpo de Jujuy|Atlético Ledesma' },
    { id: 'juj-c', zone: 'NOA', region: 'Jujuy', name: 'Primera', gender: 'caballeros', level: 1, top: 63, low: 48, clubs: 'Jujuy Hockey|San Pedro|Olimpo de Jujuy|Gimnasia de Jujuy|La Esperanza Golf|Atlético Ledesma|23 de Agosto' },
    { id: 'sgo-d', zone: 'NOA', region: 'Santiago del Estero', name: 'Primera', gender: 'damas', level: 1, top: 70, low: 48, clubs: 'Old Lions|Santiago Lawn Tennis|Mishqui Mayu|Santiago Rugby|Lomas del Golf|Hockey Social|Athenas|Estrella Roja|SEHC|Amaupcn|Sanidad|Loreto' },
    { id: 'sgo-c', zone: 'NOA', region: 'Santiago del Estero', name: 'Primera', gender: 'caballeros', level: 1, top: 66, low: 46, clubs: 'Old Lions|Santiago Lawn Tennis|Mishqui Mayu|Santiago Rugby|Casa del Docente|Estrella Roja|Hockey Social|Lomas del Golf|SEHC|Amaupcn|Roma|ATSA' },
    { id: 'cat-d', zone: 'NOA', region: 'Catamarca', name: 'Campeonato', gender: 'damas', level: 1, down: 'cat-b-d', top: 65, low: 52, clubs: 'Deportivo Moro|Poli 250|Catamarca Rugby|Tesorieri|Los Teros|UNCA|Villa Cubas|Villa Dolores' },
    { id: 'cat-b-d', zone: 'NOA', region: 'Catamarca', name: 'Ascenso', gender: 'damas', level: 2, up: 'cat-d', top: 54, low: 41, clubs: 'San Martín de Catamarca|Defensores del Norte|Defensores de Esquiú|Sarmiento de Catamarca|Poli 250 B|Muni|Movimiento Evita|Los Teros Negro|Moro Verde|Interior Catamarca|UNCA B|Obreros' },
    { id: 'cat-c', zone: 'NOA', region: 'Catamarca', name: 'Primera', gender: 'caballeros', level: 1, top: 66, low: 52, clubs: 'Villa Cubas|Muni|UNCA|Deportivo Moro|Obreros' },
    { id: 'cha-d', zone: 'NEA', region: 'Chaco', name: 'Primera A', gender: 'damas', level: 1, top: 68, low: 53, clubs: 'Regatas Resistencia|CURNE|Sarmiento de Resistencia|CUNE|Estudiantes de Resistencia|San Fernando de Resistencia|Sixty|Banco del Chaco|Zapallar' },
    { id: 'cor-d', zone: 'NEA', region: 'Corrientes', name: 'Primera', gender: 'damas', level: 1, top: 64, low: 54, clubs: 'Jaguareté|Boca Unidos|Aranduroga|Taraguy|San Patricio' },
    { id: 'mis-d', zone: 'NEA', region: 'Misiones', name: 'Oficial', gender: 'damas', level: 1, top: 63, low: 54, clubs: 'CAPRI|Centro de Cazadores|Guaraní Antonio Franco|Tacurú' },
    { id: 'nea-c', zone: 'NEA', region: 'Chaco y Corrientes', name: 'Regional', gender: 'caballeros', level: 1, top: 65, low: 50, clubs: 'San Fernando de Resistencia|Regatas Resistencia|Corrientes Hockey|Taraguy|Don Orione' },
    { id: 'alv-d', zone: 'Patagonia', region: 'Alto Valle, Río Negro y Neuquén', name: 'Integración', gender: 'damas', level: 1, top: 72, low: 56, clubs: 'Independiente de Neuquén|Los Perales|Alta Barda|Marabunta|Roca Rugby|Neuquén Rugby|San Jorge|Cipolletti|Regina' },
    { id: 'alv-c', zone: 'Patagonia', region: 'Alto Valle, Río Negro y Neuquén', name: 'Integración', gender: 'caballeros', level: 1, top: 71, low: 48, clubs: 'San Jorge|Los Perales|Marabunta|Alta Barda|Neuquén Rugby|Independiente de Neuquén|Chos Malal|Integración Deportiva|Limay|Círculo Italiano|Roca Rugby|Universitarios del Comahue|Huincul|Tiro Federal de Zapala|Bicicross' },
    { id: 'nqn-d', zone: 'Patagonia', region: 'Neuquén', name: 'Neuquino', gender: 'damas', level: 1, top: 64, low: 48, clubs: 'Limay|Universitarios del Comahue|Chos Malal|Bancarios|Conejos|Senillosa' },
    { id: 'vie-d', zone: 'Patagonia', region: 'Viedma y Patagones, Río Negro', name: 'Comarca', gender: 'damas', level: 1, top: 60, low: 52, clubs: 'ADCP|Villa Congreso|Deportivo Viedma|Jorge Newbery' },
    { id: 'vie-c', zone: 'Patagonia', region: 'Viedma y Patagones, Río Negro', name: 'Comarca', gender: 'caballeros', level: 1, top: 58, low: 48, clubs: 'ADCP|Deportivo Viedma|Jorge Newbery|Municipalidad de Viedma|Villa Congreso' },
    { id: 'brc-d', zone: 'Patagonia', region: 'Bariloche, Río Negro', name: 'Liga A', gender: 'damas', level: 1, down: 'brc-b-d', top: 66, low: 52, clubs: 'Los Pehuenes|San Esteban|Hualas Patagónico|Estudiantes Unidos|Eventos del Sur|Municipal Bariloche|Vuriclub|Independiente de Esquel' },
    { id: 'brc-b-d', zone: 'Patagonia', region: 'Bariloche, Río Negro', name: 'Liga B', gender: 'damas', level: 2, up: 'brc-d', top: 54, low: 42, clubs: 'Cordillerano|San Esteban La Vieja Guardia|Huemules|El Bolsón|Williches|Lácar|Municipal Bariloche B|San Esteban B|New Lawn|Patagon|Huemules B' },
    { id: 'brc-c', zone: 'Patagonia', region: 'Bariloche, Río Negro', name: 'Clausura', gender: 'caballeros', level: 1, top: 63, low: 46, clubs: 'San Esteban|El Bolsón|Hualas Patagónico|Williches|Municipal Bariloche B|Municipal Bariloche|Patagon|Huemules|Cordillerano' },
    { id: 'chu-d', zone: 'Patagonia', region: 'Valle del Chubut', name: 'Oficial', gender: 'damas', level: 1, top: 68, low: 53, clubs: 'Puerto Madryn Rugby|Patoruzú|Empleados de Comercio|Bigornia|Germinal|Trelew Rugby|Draig Goch|Deportivo Madryn' },
    { id: 'chu-c', zone: 'Patagonia', region: 'Valle del Chubut', name: 'Oficial', gender: 'caballeros', level: 1, top: 66, low: 53, clubs: 'Germinal|Bigornia|Draig Goch|Trelew Rugby|Puerto Madryn Rugby|Empleados de Comercio' },
    { id: 'com-d', zone: 'Patagonia', region: 'Comodoro Rivadavia', name: 'Anual', gender: 'damas', level: 1, top: 65, low: 53, clubs: 'Calafate|Chenque|Deportivo Portugués|Náutico Rada Tilly|Comodoro Rugby|Santa Lucía' },
    { id: 'scr-d', zone: 'Patagonia', region: 'Santa Cruz', name: 'Santacruceña', gender: 'damas', level: 1, top: 69, low: 56, clubs: 'Hispano Americano|Deportivo Chaltén|Boxing Club|El Calafate|Punta Arenas' },
    { id: 'scn-d', zone: 'Patagonia', region: 'Santa Cruz Norte', name: 'Liga de Pista', gender: 'damas', level: 1, top: 61, low: 50, clubs: 'Lagartos|Cauquén Azul|Andino|San Jorge de Santa Cruz|Amigos|Cauquén Negro' },
    { id: 'scn-c', zone: 'Patagonia', region: 'Santa Cruz Norte', name: 'Liga de Pista', gender: 'caballeros', level: 1, top: 70, low: 50, clubs: 'Andino|Cauquén|Lagartos|Barrio Sur|Amigos|Panteras' },
    { id: 'tdf-d', zone: 'Patagonia', region: 'Tierra del Fuego', name: 'Provincial', gender: 'damas', level: 1, top: 70, low: 50, clubs: 'Ushuaia Rugby|Adefu|Panteras|Colegio del Sur Verde|Las Águilas|Colegio del Sur Azul|Los Ñires' },
    { id: 'lpa-d', zone: 'Patagonia', region: 'La Pampa', name: 'Liga A', gender: 'damas', level: 1, down: 'lpa-b-d', top: 67, low: 53, clubs: 'Estudiantes de Santa Rosa|Sportivo Independiente|Pico|La Barranca|La Barranca B|Santa Rosa Rugby|Ferro de Pico|Estudiantes de Santa Rosa B' },
    { id: 'lpa-b-d', zone: 'Patagonia', region: 'La Pampa', name: 'Liga B', gender: 'damas', level: 2, up: 'lpa-d', top: 54, low: 44, clubs: 'Estudiantil|Sportivo Independiente B|Nelson Page|Agrario Argentino|Santa Rosa Rugby B|Sportivo Realicó' },
    { id: 'lpa-c', zone: 'Patagonia', region: 'La Pampa', name: 'Primera', gender: 'caballeros', level: 1, top: 62, low: 50, clubs: 'Sportivo Independiente|La Barranca|Estudiantes de Santa Rosa|Ferro de Pico|Pico' },
    { id: 'met-b-d', zone: 'Buenos Aires', region: 'Buenos Aires', name: 'Metropolitano B', gender: 'damas', level: 2, up: 'met-d', down: 'met-c1-d', top: 74, low: 62, clubs: 'Quilmes|Regatas Bella Vista|Liceo Naval|Ferro|Tristán Suárez|Buenos Aires Cricket|GEBA B|SIC|Hurling|San Cirano|Hacoaj|Ducilo|San Martín|Vélez' },
    { id: 'met-c1-d', zone: 'Buenos Aires', region: 'Buenos Aires', name: 'Metropolitano C1', gender: 'damas', level: 3, up: 'met-b-d', down: 'met-c2-d', top: 66, low: 54, clubs: 'CASI|Mariano Moreno|Pucará|Universitario de La Plata|Puerto Nizuc|Banco Hipotecario|Macabi|Lanús|Banco Ciudad|Banfield|Monte Grande|Ciudad de Buenos Aires B|CISSAB|Hindú' },
    { id: 'met-c2-d', zone: 'Buenos Aires', region: 'Buenos Aires', name: 'Metropolitano C2', gender: 'damas', level: 4, up: 'met-c1-d', top: 58, low: 46, clubs: 'Andersen|Champagnat|SAG|San Luis|CUBA|Santa Bárbara B|Centro Naval|San Fernando B|Banade|Camioneros|SAG Lomas de Zamora|GEBA C|Municipalidad de Vicente López|Ciudad de Buenos Aires C' },
    { id: 'met-b-c', zone: 'Buenos Aires', region: 'Buenos Aires', name: 'Metropolitano B', gender: 'caballeros', level: 2, up: 'met-c', down: 'met-p-c', top: 68, low: 57, clubs: 'San Fernando B|Vélez|Banade|AACF Quilmes|Banfield|Quilmes High School|GEBA B|Ferro|Lanús|Puerto Nizuc' },
    { id: 'met-p-c', zone: 'Buenos Aires', region: 'Buenos Aires', name: 'B, Copa de Plata', gender: 'caballeros', level: 3, up: 'met-b-c', down: 'met-c-c', top: 60, low: 49, clubs: 'SITAS|Berazategui|SAG Lomas de Zamora|Santa Bárbara B|Banco Provincia B|Quilmes B|Martín Güemes|Cerro Pilar|Luján Rugby|Florencio Varela|Estudiantes de La Plata|Campana' },
    { id: 'met-c-c', zone: 'Buenos Aires', region: 'Buenos Aires', name: 'Metropolitano C', gender: 'caballeros', level: 4, up: 'met-p-c', top: 53, low: 43, clubs: 'San Fernando C|Boca Juniors|Ducilo B|Quilmes High School B|Gimnasia de La Plata|AACF Quilmes B|Ferro B|GEBA C|Mitre B|Tristán Suárez' },
    { id: 'bah-d', zone: 'Buenos Aires', region: 'Bahía Blanca', name: 'Copa de Oro', gender: 'damas', level: 1, down: 'bah-b-d', top: 75, low: 58, clubs: 'Monte Hermoso|Universitario de Bahía Blanca|El Nacional|Pacífico|Argentino de Bahía Blanca|Sociedad Sportiva|Villa Mitre de Bahía Blanca|Puerto Belgrano' },
    { id: 'bah-b-d', zone: 'Buenos Aires', region: 'Bahía Blanca', name: 'Copa de Plata', gender: 'damas', level: 2, up: 'bah-d', top: 59, low: 45, clubs: 'Independiente de Bahía Blanca|Universitario de Bahía Blanca C|El Nacional B|Tiro Federal|Sociedad Sportiva B|Pacífico B|Universitario de Bahía Blanca B|Palihue|Sporting de Punta Alta|Unión de Bahía Blanca|Puerto Belgrano B' },
    { id: 'bah-c', zone: 'Buenos Aires', region: 'Bahía Blanca', name: 'Clausura', gender: 'caballeros', level: 1, top: 69, low: 55, clubs: 'Universitario de Bahía Blanca|Pacífico|El Nacional|Puerto Belgrano|Palihue|Argentino de Bahía Blanca' },
    { id: 'tan-d', zone: 'Buenos Aires', region: 'Tandil y Azul', name: 'Primera', gender: 'damas', level: 1, top: 71, low: 52, clubs: 'Independiente de Tandil|Uncas|Los Cincuenta|Los Cardos|Remo de Azul|Municipal de Azul|Lilán' },
    { id: 'oes-d', zone: 'Buenos Aires', region: 'Oeste bonaerense', name: 'Primera', gender: 'damas', level: 1, top: 66, low: 50, clubs: 'Los Miuras|Gimnasia y Esgrima de Pergamino|Viajantes|Argentino de Pergamino|Porteño|Sirio Libanés de Pergamino|Náutico|Ricardo Gutiérrez|Racing' },
    { id: 'cen-d', zone: 'Buenos Aires', region: 'Centro bonaerense', name: 'Primera', gender: 'damas', level: 1, top: 62, low: 45, clubs: 'Atlético 9 de Julio|Bragado|Club Social|Saladillo|Huracán|El Linqueño|Rivadavia|San Martín del Centro|Sarmiento|25 de Mayo|Ciudad de Bolívar' },
    { id: 'noo-d', zone: 'Buenos Aires', region: 'Noroeste bonaerense', name: 'Primera', gender: 'damas', level: 1, top: 60, low: 46, clubs: 'Atlético Pellegrini|Argentino del Noroeste|Atlético Rivadavia|Barrio Norte|Atlético Villegas|Santa María|Estudiantes del Noroeste|Municipal Daireaux' },
    { id: 'sud-d', zone: 'Buenos Aires', region: 'Sudoeste bonaerense', name: 'Primera', gender: 'damas', level: 1, top: 61, low: 45, clubs: 'Blanco y Negro|Coronel Suárez|Sarmiento del Sudoeste|Leandro N. Alem|Independiente del Sudoeste|Peñarol|Huanguelén|Deportivo Sarmiento|Boca del Sudoeste|Alumni del Sudoeste' },
    { id: 'sal-ba-d', zone: 'Buenos Aires', region: 'Cuenca del Salado', name: 'Primera', gender: 'damas', level: 1, top: 56, low: 47, clubs: 'General Belgrano|Lobos Athletic|Roque Pérez|Municipal de Monte' },
    { id: 'sfe-d', zone: 'Litoral', region: 'Santa Fe', name: 'Campeonato', gender: 'damas', level: 1, down: 'sfe-b-d', top: 74, low: 58, clubs: 'El Quilla|Banco Provincial|CRAI|La Salle de Santa Fe|Santa Fe Rugby|El Quilla Amarillo|Universitario de Santa Fe|Colón de San Justo' },
    { id: 'sfe-b-d', zone: 'Litoral', region: 'Santa Fe', name: 'Ascenso', gender: 'damas', level: 2, up: 'sfe-d', top: 59, low: 46, clubs: 'Alma Juniors|Argentino de San Carlos|CRAR|Atlético Franck|CRAI Blanco|Colón|Santa Fe Rugby B|Unión|Santa Fe Rugby C|El Quilla Blanco' },
    { id: 'par-d', zone: 'Litoral', region: 'Paraná, Entre Ríos', name: 'Campeonato', gender: 'damas', level: 1, down: 'par-b-d', top: 70, low: 57, clubs: 'Paraná Rowing|Estudiantes de Paraná|Talleres de Paraná|Tilcara|Paracao|Capibá' },
    { id: 'par-b-d', zone: 'Litoral', region: 'Paraná, Entre Ríos', name: 'Ascenso', gender: 'damas', level: 2, up: 'par-d', top: 57, low: 45, clubs: 'Unión Agrarios Cerrito|Estudiantes de Paraná Amarillo|Estudiantes de Paraná Blanco|Talleres de Paraná Blanco|Echagüe|La Paz|Paraná Rowing Blanco|Paracao Amarillo' },
    { id: 'dor-c', zone: 'Litoral', region: 'Santa Fe y Paraná', name: 'Dos Orillas A', gender: 'caballeros', level: 1, down: 'dor-b-c', top: 73, low: 62, clubs: 'El Quilla|Paraná Rowing|Talleres de Paraná|La Salle de Santa Fe|Estudiantes de Paraná' },
    { id: 'dor-b-c', zone: 'Litoral', region: 'Santa Fe y Paraná', name: 'Dos Orillas B', gender: 'caballeros', level: 2, up: 'dor-c', top: 60, low: 47, clubs: 'Paracao|Talleres de Paraná B|Alma Juniors|La Paz|Universitario de Santa Fe|Rafaela|Antártida Argentina|Paraná Rowing Blanco' },
    { id: 'uru-d', zone: 'Litoral', region: 'Costa del Uruguay, Entre Ríos', name: 'Primera', gender: 'damas', level: 1, top: 61, low: 47, clubs: 'Hípico Concordia|Hípico de Concepción|Regatas Uruguay|Salto Grande|Profesionales|Golf Paysandú|Achirense|Recreativo San Jorge' },
    { id: 'raf-d', zone: 'Litoral', region: 'Rafaela y zona', name: 'Primera', gender: 'damas', level: 1, top: 60, low: 47, clubs: 'CRAR|9 de Julio de Rafaela|Alma Juniors|Sarmiento de Rafaela|Charabones|Adelante|Almafuerte de Rafaela' },
    { id: 'ven-d', zone: 'Litoral', region: 'Venado Tuerto', name: 'Unión del Centro', gender: 'damas', level: 1, top: 60, low: 49, clubs: 'Sportsman|Jockey de Venado Tuerto|Ben Hur|Nueva Era|CEF 54' },
    { id: 'cba-e-d', zone: 'Centro', region: 'Córdoba', name: 'Damas E', gender: 'damas', level: 5, up: 'cba-d-d', top: 43, low: 38, clubs: 'San Francisco|Urú Curé B|9 de Julio de Río Tercero|Gigantes de Pilar|Independiente de Oliva|Jockey de Río Cuarto|Jockey Villa María B|Lion|Palermo Bajo D|Racing de Córdoba|Río Ceballos|Universidad Siglo 21' },
];
