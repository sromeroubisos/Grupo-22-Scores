/**
 * Las fuentes oficiales, por clave. Cada una se corre aparte: si una federacion
 * cambia su pagina o se cae, las demas siguen escribiendo.
 */

import { fetchBelgium } from './belgium.ts';
import { fetchCzech } from './czech.ts';
import { fetchFrance } from './france.ts';
import { fetchFranceXiii } from './franceXiii.ts';
import { fetchGeorgia } from './georgia.ts';
import { fetchGermany } from './germany.ts';
import { fetchItaly } from './italy.ts';
import { fetchNetherlands } from './netherlands.ts';
import { fetchPoland } from './poland.ts';
import { fetchRomania } from './romania.ts';
import { fetchScotland } from './scotland.ts';
import { fetchWales } from './wales.ts';
import type { Fetcher, OfficialLeagueResult } from './common.ts';

export const OFFICIAL_SOURCES: Record<string, (get: Fetcher, nowMs: number) => Promise<OfficialLeagueResult>> = {
    gales: fetchWales,
    escocia: fetchScotland,
    alemania: fetchGermany,
    rumania: fetchRomania,
    georgia: fetchGeorgia,
    'paises-bajos': fetchNetherlands,
    belgica: fetchBelgium,
    chequia: fetchCzech,
    italia: fetchItaly,
    francia: fetchFrance,
    'francia-xiii': fetchFranceXiii,
    polonia: fetchPoland,
};
