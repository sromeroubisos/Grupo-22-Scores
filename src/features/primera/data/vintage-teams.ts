/*
 * Los equipos que solo juegan en los torneos de época: los seleccionados de las uniones argentinas, las regiones, las
 * provincias y los clubes que ya no están. Los colores de las uniones salen de su escudo; los demás son aproximados.
 * El escudo es el que dibuja el juego. No salen en las listas de equipos. Puro.
 */
import type { Past } from './past.ts';

const t = (id: string, name: string, short: string, a: string, b: string, shorts: string, pattern = 'liso', land = 'ARG', q?: { was: number }): [string, Past] => [`vint-${id}`, { row: `vint-${id}|${name}|${short}|${a}|${b}|${shorts}|${pattern}|60|m|${land === 'ARG' ? 'club' : 'pro'}${q ? `|${q.was}` : ''}`, land, years: '' }];
export const VINTAGE_TEAMS: Record<string, Past> = Object.fromEntries([
    // Las uniones.
    t('buenos-aires', 'Buenos Aires', 'BUE', '#8f1d24', '#1f3f8f', '#14264f'),
    t('tucuman', 'Tucumán', 'TUC', '#f47b20', '#14205c', '#ffffff'),
    t('cordoba', 'Córdoba', 'CBA', '#c8202f', '#ffffff', '#ffffff'),
    t('rosario', 'Rosario', 'ROS', '#24509e', '#ffffff', '#ffffff'),
    t('cuyo', 'Cuyo', 'CUY', '#241a52', '#f2c230', '#241a52'),
    t('santa-fe', 'Santa Fe', 'SFE', '#0f57a5', '#ffffff', '#6b3a22', 'aros'),
    t('entre-rios', 'Entre Ríos', 'ERI', '#c8202f', '#2e7d3a', '#ffffff', 'aros'),
    t('mar-del-plata', 'Mar del Plata', 'MDP', '#156b45', '#1b2a5c', '#1b2a5c', 'mitades'),
    t('noreste', 'Noreste', 'NOR', '#22421e', '#f0c330', '#22421e'),
    t('san-juan', 'San Juan', 'SJU', '#3b3764', '#ffffff', '#ffffff', 'aros'),
    t('salta', 'Salta', 'SAL', '#b3151d', '#15181c', '#15181c', 'aros'),
    t('sur', 'Sur', 'SUR', '#2f8fdc', '#ffffff', '#14264f', 'aros'),
    t('alto-valle', 'Alto Valle', 'AVA', '#d4212f', '#ffffff', '#15181c', 'banda'),
    t('chubut', 'Chubut', 'CHU', '#15181c', '#ffffff', '#15181c', 'banda'),
    t('austral', 'Austral', 'AUS', '#0f8a43', '#ffffff', '#15181c'),
    t('santiago', 'Santiago del Estero', 'SGO', '#7ccdf0', '#c8202f', '#3b3764'),
    t('misiones', 'Misiones', 'MIS', '#15181c', '#f28c1e', '#15181c', 'aros'),
    t('jujuy', 'Jujuy', 'JUJ', '#6fb7e6', '#ffffff', '#14264f', 'mitades'),
    t('formosa', 'Formosa', 'FOR', '#2f8fd6', '#2e7d3a', '#ffffff', 'mitades'),
    t('oeste', 'Oeste', 'OES', '#5f6b74', '#ffffff', '#15181c', 'banda'),
    t('tierra-del-fuego', 'Tierra del Fuego', 'TDF', '#c9771e', '#4a2d16', '#4a2d16'),
    t('rio-cuarto', 'Río Cuarto', 'RCU', '#1b3f94', '#ffd400', '#ffffff'),
    t('andina', 'Andina', 'AND', '#4a3526', '#f28c1e', '#4a3526'),
    t('lagos-del-sur', 'Lagos del Sur', 'LDS', '#1f5a3c', '#ffffff', '#2f6fb5'),
    t('san-luis', 'Unión San Luis', 'USL', '#12a0c8', '#1f6b3f', '#1f6b3f', 'mitades'),
    t('santa-cruz', 'Santa Cruz', 'SCR', '#1f7fc6', '#ffffff', '#14264f', 'banda'),
    t('capital', 'Capital', 'CAP', '#8cc6ea', '#ffffff', '#ffffff', 'bastones'),
    t('provincia', 'Provincia', 'PRO', '#1b2f6e', '#ffffff', '#ffffff'),
    t('litoral', 'Litoral', 'LIT', '#24509e', '#c8202f', '#ffffff', 'aros'),
    t('norte', 'Norte', 'NTE', '#f47b20', '#ffffff', '#14205c'),
    t('valle-de-lerma', 'Valle de Lerma', 'VDL', '#b3151d', '#ffffff', '#15181c'),
    // Los clubes que jugaron un Interior, un Nacional o un regional y hoy no están en ninguna liga del juego.
    t('encarnacion', 'Encarnación Rojo', 'ENR', '#c8202f', '#ffffff', '#1b3f94', 'liso', 'PAR', { was: 3799861855 }),
    t('jockey-mdp', 'Mar del Plata Auriazul', 'MPA', '#1b3f94', '#ffd400', '#1b3f94', 'liso', 'ARG', { was: 3697671279 }),
    t('social-la-rioja', 'La Rioja Rojiazul', 'RRA', '#e40001', '#ffffff', '#15181c', 'liso', 'ARG', { was: 1008807938 }),
    t('paraiso', 'Paraíso Verde', 'PVE', '#2e7d3a', '#ffffff', '#ffffff', 'liso', 'ARG', { was: 289755883 }),
    t('tacuru', 'Posadas Negro y Oro', 'PNO', '#fdc703', '#15181c', '#15181c', 'aros', 'ARG', { was: 4052759930 }),
    t('bajo-hondo', 'Tucumán Naranja y Negro', 'TNN', '#fe7c11', '#15181c', '#15181c', 'liso', 'ARG', { was: 452340055 }),
    t('lomas-posadas', 'Posadas Naranja', 'POJ', '#fd6702', '#ffffff', '#15181c', 'liso', 'ARG', { was: 1901446505 }),
    t('pehuenes', 'Bariloche Verde', 'BAE', '#2e7d3a', '#f2c230', '#15181c', 'liso', 'ARG', { was: 295862229 }),
    t('coihues', 'Villa La Angostura Blanquinegro', 'VAB', '#6b3a22', '#ffffff', '#ffffff', 'liso', 'ARG', { was: 1811782860 }),
    // Las regiones del seven de 2011.
    t('noa', 'NOA', 'NOA', '#f47b20', '#b3151d', '#ffffff', 'mitades'),
    t('centro', 'Centro', 'CEN', '#2f8fdc', '#15181c', '#15181c'),
    t('pampeana', 'Pampeana', 'PAM', '#e2b23a', '#156b45', '#156b45'),
    t('nea', 'NEA', 'NEA', '#22421e', '#c8202f', '#ffffff', 'mitades'),
    t('patagonia', 'Patagonia', 'PAT', '#9fd3e6', '#14264f', '#14264f'),
    // Provincias de Nueva Zelanda y Sudáfrica.
    t('auckland', 'Auckland', 'AUC', '#2a62b8', '#ffffff', '#1a3a7a', 'aros', 'NZL'),
    t('otago', 'Otago', 'OTA', '#12295c', '#d8a928', '#ffffff', 'liso', 'NZL'),
    t('north-harbour', 'North Harbour', 'NHA', '#ffffff', '#8f1d2c', '#15181c', 'aros', 'NZL'),
    t('waikato', 'Waikato', 'WAI', '#c8202f', '#f2c230', '#15181c', 'aros', 'NZL'),
    t('transvaal', 'Transvaal', 'TVL', '#ffffff', '#c8102e', '#15181c', 'aros', 'RSA'),
    t('northern-transvaal', 'Northern Transvaal', 'NTV', '#6cace4', '#14284b', '#ffffff', 'liso', 'RSA'),
    // Clubes y franquicias de Europa.
    t('wasps', 'Acton', 'ACT', '#15181c', '#f2c230', '#15181c', 'liso', 'ENG', { was: 2540015 }),
    t('leeds', 'Leeds', 'LEE', '#1b3f94', '#f2c230', '#1b3f94', 'aros', 'ENG', { was: 1217383312 }),
    t('borders', 'The Borders', 'BOR', '#14264f', '#c8202f', '#14264f', 'liso', 'SCO'),
    t('bourgoin', 'Bourgoin', 'BOU', '#7cc0ea', '#7a1f2b', '#7a1f2b', 'mitades', 'FRA'),
    // Las ligas profesionales de seven, por ciudad o región.
    t('7-hyderabad', 'Hyderabad', 'HYD', '#f28c1e', '#15181c', '#15181c'), t('7-bengaluru', 'Bengaluru', 'BLR', '#c8102e', '#f2c230', '#15181c'), t('7-chennai', 'Chennai', 'CHE', '#f2c230', '#1b3f94', '#1b3f94'), t('7-delhi', 'Delhi', 'DEL', '#d4212f', '#ffffff', '#14264f'), t('7-kalinga', 'Bhubaneswar', 'BHU', '#15181c', '#f28c1e', '#15181c', 'aros'), t('7-mumbai', 'Mumbai', 'MUM', '#1b3f94', '#6cace4', '#1b3f94'),
    t('7-inglaterra', 'Seven de Inglaterra', 'ING', '#ffffff', '#c8102e', '#14264f'), t('7-celtas', 'Seven Celta', 'CEL', '#1f6b3f', '#ffffff', '#14264f', 'aros'), t('7-francia', 'Seven de Francia', 'FRA', '#1b3f94', '#ffffff', '#1b3f94'), t('7-pacifico', 'Seven del Pacífico', 'PAC', '#12a0c8', '#15181c', '#15181c'), t('7-norteamerica', 'Seven de Norteamérica', 'NAM', '#7a1f2b', '#ffffff', '#15181c'), t('7-iberoamerica', 'Seven Iberoamericano', 'IBE', '#f2c230', '#c8102e', '#c8102e'),
    t('7-minneapolis', 'Minneapolis', 'MIN', '#14284b', '#6cace4', '#14284b'), t('7-nueva-york', 'Nueva York', 'NYC', '#15181c', '#f28c1e', '#15181c'), t('7-pittsburgh', 'Pittsburgh', 'PIT', '#f2c230', '#15181c', '#15181c'), t('7-memphis', 'Memphis', 'MEM', '#4f2d7f', '#ffffff', '#4f2d7f'), t('7-austin', 'Austin', 'ATX', '#c8102e', '#ffffff', '#14284b'), t('7-salt-lake', 'Salt Lake City', 'SLC', '#1f5a3c', '#ffffff', '#1f5a3c'), t('7-san-jose', 'San José', 'SJO', '#f2c230', '#1b3f94', '#15181c', 'aros'), t('7-los-angeles', 'Los Ángeles', 'LAX', '#12a0c8', '#f28c1e', '#14284b'),
    t('celtic-warriors', 'Pontypridd', 'POT', '#1b3f94', '#15181c', '#15181c', 'liso', 'WAL', { was: 2090543936 }),
]);
