import { known } from '@/features/primera/data/names';
import type { Part } from '@/features/primera/data/leagues';

/** Un torneo de franquicias al que se puede sumar una nueva: de qué países puede ser y qué nombres sugiere. */
export interface Tour { id: string; label: string; lands: { id: string; label: string }[]; names: string[]; /** El plantel se elige por región, con gente de los clubes. En los demás son jugadores inventados. */ picks?: boolean }
const LAND: Record<string, string> = {
    ARG: 'Argentina', URU: 'Uruguay', CHI: 'Chile', PAR: 'Paraguay', BRA: 'Brasil', PER: 'Perú', COL: 'Colombia', USA: 'Estados Unidos', CAN: 'Canadá',
    NZL: 'Nueva Zelanda', AUS: 'Australia', FIJ: 'Fiyi', SAM: 'Samoa', TGA: 'Tonga', JPN: 'Japón', RSA: 'Sudáfrica', NAM: 'Namibia', ZIM: 'Zimbabue', KEN: 'Kenia',
    ESP: 'España', POR: 'Portugal', GEO: 'Georgia', ROU: 'Rumania', BEL: 'Bélgica', NED: 'Países Bajos', GER: 'Alemania', SUI: 'Suiza', CZE: 'Chequia', POL: 'Polonia', IRL: 'Irlanda', WAL: 'Gales', SCO: 'Escocia', ITA: 'Italia',
};
const lands = (...t: string[]) => t.filter(known).map((id) => ({ id, label: LAND[id] }));
export const TOURS: Tour[] = [
    { id: 'sra', label: 'Super Rugby Américas', picks: true, lands: lands('ARG', 'URU', 'CHI', 'PAR', 'BRA', 'PER', 'COL', 'USA', 'CAN'), names: ['Halcones del Sur', 'Centinelas XV', 'Titanes del Plata', 'Guanacos XV', 'Vientos del Sur', 'Toros del Litoral', 'Zorros XV'] },
    { id: 'super-rugby', label: 'Super Rugby Pacific', lands: lands('NZL', 'AUS', 'FIJ', 'SAM', 'TGA', 'JPN', 'ARG', 'RSA'), names: ['Tasman Albatross', 'Coral Stingrays', 'Southern Petrels', 'Pacific Outriggers', 'Darwin Crocs', 'Kimberley Dingoes'] },
    { id: 'currie-premier', label: 'Currie Cup', lands: lands('RSA', 'NAM', 'ZIM', 'KEN'), names: ['Kalahari Meerkats', 'Karoo Rhinos', 'Drakensberg Vultures', 'Limpopo Hippos', 'Garden Route Otters', 'Namib Oryx'] },
    { id: 'supercopa', label: 'Supercopa Europea', lands: lands('ESP', 'POR', 'GEO', 'ROU', 'BEL', 'NED', 'GER', 'SUI', 'CZE', 'POL'), names: ['Pirineos XV', 'Danube Storks', 'Carpathian Bears', 'Baltic Bisons', 'Alpine Ibex', 'Rhine Herons'] },
    { id: 'urc', label: 'URC', lands: lands('IRL', 'WAL', 'SCO', 'ITA', 'RSA'), names: ['Atlantic Puffins', 'Highland Ravens', 'Celtic Stags', 'Dolomiti Wolves', 'Cape Penguins'] },
    { id: 'us-mlr', label: 'Major League Rugby', lands: lands('USA', 'CAN', 'ARG'), names: ['Denver Bisons', 'Portland Pines', 'Phoenix Scorpions', 'Detroit Anvils', 'Tampa Herons', 'Montreal Lynx'] },
];
export const tourOf = (id?: string) => TOURS.find((t) => t.id === id);
/** El torneo que se ofrece primero en cada parte del mundo. */
export const FRANCHISE: Record<Part, string> = { Argentina: 'sra', Sudamérica: 'sra', Norteamérica: 'us-mlr', Europa: 'supercopa', Oceanía: 'super-rugby', África: 'currie-premier', Asia: 'super-rugby' };
