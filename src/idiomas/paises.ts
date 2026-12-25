/** Nombres de países: salen del propio navegador, que ya los sabe en todos los idiomas. */
import type { IdiomaTraducido } from './idiomas.ts';

const REGIONES = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GG GH GI GL GM GN GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MS MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE ZA ZM ZW'.split(' ');

/** Lo que el rugby cuenta como país y el listado oficial no, y las formas en que lo escribimos acá. */
const PROPIOS: Record<string, Record<IdiomaTraducido, string>> = {
    Inglaterra: { en: 'England', pt: 'Inglaterra', fr: 'Angleterre', it: 'Inghilterra' },
    Escocia: { en: 'Scotland', pt: 'Escócia', fr: 'Écosse', it: 'Scozia' },
    Gales: { en: 'Wales', pt: 'País de Gales', fr: 'Pays de Galles', it: 'Galles' },
    'Irlanda del Norte': { en: 'Northern Ireland', pt: 'Irlanda do Norte', fr: 'Irlande du Nord', it: 'Irlanda del Nord' },
    'Países Bajos': { en: 'Netherlands', pt: 'Países Baixos', fr: 'Pays-Bas', it: 'Paesi Bassi' },
    'Corea del Sur': { en: 'South Korea', pt: 'Coreia do Sul', fr: 'Corée du Sud', it: 'Corea del Sud' },
    'Hong Kong': { en: 'Hong Kong', pt: 'Hong Kong', fr: 'Hong Kong', it: 'Hong Kong' },
    Internacional: { en: 'International', pt: 'Internacional', fr: 'International', it: 'Internazionale' },
    Mundo: { en: 'World', pt: 'Mundo', fr: 'Monde', it: 'Mondo' },
    Mundial: { en: 'World', pt: 'Mundial', fr: 'Mondial', it: 'Mondiale' },
    África: { en: 'Africa', pt: 'África', fr: 'Afrique', it: 'Africa' },
    América: { en: 'Americas', pt: 'América', fr: 'Amérique', it: 'America' },
    Sudamérica: { en: 'South America', pt: 'América do Sul', fr: 'Amérique du Sud', it: 'Sud America' },
    Suramérica: { en: 'South America', pt: 'América do Sul', fr: 'Amérique du Sud', it: 'Sud America' },
    Norteamérica: { en: 'North America', pt: 'América do Norte', fr: 'Amérique du Nord', it: 'Nord America' },
    Asia: { en: 'Asia', pt: 'Ásia', fr: 'Asie', it: 'Asia' },
    Europa: { en: 'Europe', pt: 'Europa', fr: 'Europe', it: 'Europa' },
    Oceanía: { en: 'Oceania', pt: 'Oceania', fr: 'Océanie', it: 'Oceania' },
};

export function paises(idioma: IdiomaTraducido): Map<string, string> {
    const m = new Map<string, string>();
    try {
        const desde = new Intl.DisplayNames(['es'], { type: 'region' });
        const hacia = new Intl.DisplayNames([idioma === 'pt' ? 'pt-BR' : idioma], { type: 'region' });
        for (const r of REGIONES) {
            const a = desde.of(r);
            const b = hacia.of(r);
            if (a && b && a !== r && b !== r) m.set(a, b);
        }
    } catch {
        // Navegador viejo sin DisplayNames: los países quedan en español.
    }
    for (const [es, t] of Object.entries(PROPIOS)) m.set(es, t[idioma]);
    return m;
}
