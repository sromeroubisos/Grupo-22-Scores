/*
 * Cómo se juega cada liga en la realidad, en la temporada que arranca. El catálogo lo genera un script y no sabe de
 * formatos: lo que no está acá se juega ida y vuelta, con cuatro en los playoffs de la más alta y ascenso por tabla en
 * las demás. Sale de los reglamentos y las páginas de cada torneo, revisados en diciembre de 2026. Puro.
 */
import type { Conf } from './eras.ts';

export interface Regla {
    laps?: 1 | 2; cut?: number;
    /** Partidos de más por club después de las ruedas enteras, o de menos si no llegan a jugar todos contra todos. */ mas?: number;
    /** Los que siguen en una segunda rueda, con los puntos que traen. */ top?: number;
    /** Cómo se sube donde hay playoffs. Si falta, por los playoffs. `tabla`: los playoffs son solo por el título. `directo`: el primero sube y además los juega. `espera`: el primero es campeón y sube, y los que siguen juegan por el otro lugar. */ sube?: 'tabla' | 'directo' | 'espera';
    /** Cuántos suben sin jugar un partido de acceso, si no es lo del catálogo. */ swap?: number;
    /** Cuántos juegan un partido de acceso contra los que siguen a los que bajan directo. */ ac?: number; /** La cancha es del de abajo. */ abajo?: true;
    conf?: Conf; ko?: 'cruce'; /** Cruza los playoffs con otra liga. */ cruce?: { with: string; n: number };
}
const zonas = (cross: number, l: [string, string][]): Conf => ({ names: l.map(([n]) => n), of: l.map(([, ids]) => ids.split(' ')), cross, mode: 'grupos' });
/** El campeón sube, y del segundo al quinto juegan por el otro lugar. */
const URBA: Regla = { cut: 4, sube: 'espera' };
/** Una rueda y gana la tabla. */
const UNA: Regla = { laps: 1, cut: 0 };

export const FORMATOS: Record<string, Regla> = {
    /* ---------- Argentina ---------- */
    'ar-urba-primera-a': URBA, 'ar-urba-primera-b': URBA, 'ar-urba-primera-c': URBA, 'ar-urba-segunda': URBA, 'ar-urba-tercera': URBA,
    'ar-litoral-segunda': { laps: 1, top: 6, cut: 4 }, 'ar-litoral-entre-rios': { laps: 1, cut: 4 },
    // La reubicación es un cuadrangular por dos plazas: acá son dos partidos.
    'ar-oeste-plata': { cut: 4, sube: 'tabla', swap: 0, ac: 2 }, 'ar-oeste-bronce': { cut: 4, sube: 'tabla', swap: 0, ac: 2 }, 'ar-pampeana-b': { laps: 1, top: 4, swap: 0, ac: 2 },
    'ar-nea-a': { laps: 1, top: 8, cut: 4 }, 'ar-patagonia-regional': { laps: 1, cut: 4 }, 'ar-patagonia-austral': { laps: 1, cut: 4 },
    'met-d': { cut: 6 }, 'met-c': { cut: 6 }, 'met-b-d': { ac: 1 }, 'met-b-c': { ac: 1 }, 'mza-d': { laps: 1, cut: 8 },
    /* ---------- América ---------- */
    'uy-primera': { laps: 1, top: 7, cut: 4 }, 'cl-segunda': { cut: 4, sube: 'directo', ac: 1 }, 'cl-tercera': { cut: 4, sube: 'directo', ac: 1 }, 'cl-cuarta': { cut: 4 }, 'cl-tir-segunda': { ac: 1 },
    'cl-tir-centro-sur': { laps: 2, cut: 6, conf: zonas(0, [['Norte', 'cl-nomades cl-curico-rc cl-toros-biobio cl-ufro'], ['Sur', 'cl-austral cl-potros cl-traukos cl-los-lobos cl-rucamanque']]) },
    'br-super12': { laps: 2, cut: 6, conf: zonas(0, [['Grupo A', 'br-farrapos br-charrua br-joaca br-desterro'], ['Grupo B', 'br-poli br-sao-jose br-tornados br-rio-branco'], ['Grupo C', 'br-jacarei br-spac br-pasteur br-nova-lima']]) },
    sra: { cut: 6 }, 'us-mlr': { laps: 2, mas: 2, cut: 2 }, 'usf-elite': { cut: 2 }, 'us-arp': { cut: 2 }, 'us-d1a-rocky-mountain': UNA, 'us-d1a-rugby-east': UNA, 'us-ncr-liberty': UNA, 'us-club-d1-red-river': { laps: 2, cut: 2 }, 'us-club-d1-midwest': { cut: 8 }, 'ca-bc-premier': { cut: 6 },
    /* ---------- Europa ---------- */
    top14: { cut: 6 }, prod2: { cut: 6, ac: 1, abajo: true }, 'fr-nacional': { cut: 6, ac: 1, abajo: true }, 'fr-nacional-2': { cruce: { with: 'fr-nacional-2-este', n: 4 } },
    'fr-federal-1a': { cut: 6 }, 'fr-federal-1b': { cut: 6 }, 'fr-federal-1c': { cut: 6 }, 'fr-federal-1d': { cut: 6 }, 'ffr-federal': { cut: 4 },
    urc: { laps: 1, mas: 3, cut: 8 }, 'en-challenger-union': { cut: 6 }, 'en-nacional-1': { ac: 1 }, 'en-bucs-super': { cut: 8 }, 'fen-challenger': { cut: 4 },
    'ie-1b': { ac: 1 }, 'ie-2a': { ac: 1 }, 'ie-2b': { cruce: { with: 'ie-2c', n: 1 } }, 'wa-premier': { cut: 8 },
    'es-elite': { cut: 4 }, 'es-dhb-norte': { cut: 4 }, 'es-dhb-este': { cut: 4 }, 'es-dhb-sur': { cut: 4 }, 'ef-dhb': { cut: 4 }, 'pt-honra': { laps: 1, mas: 4, cut: 4 }, 'pt-primeira': { cut: 4 }, 'pt-segunda': { cut: 6 }, 'it-serie-a': { cut: 4 },
    'de-liga-federal': { cut: 2 }, 'de-liga-federal-2': { cut: 2, ac: 1 }, 'ch-nlb': { cut: 4 }, 'pl-liga-extra': { laps: 1, top: 6, cut: 4 }, 'pl-liga-uno': { cut: 2 }, 'cz-liga-primera': { laps: 2, swap: 0, ac: 2 }, 'nl-primera': { swap: 0, ac: 2 }, 'be-elite': { cut: 6 }, 'be-nacional': { swap: 0, ac: 1 },
    'ge-liga-gran10': { cut: 6 }, 'ge-liga-primera': { ac: 1 }, 'ro-divizia-1': { laps: 2, cut: 0 }, supercopa: UNA, 'dk-dm': { laps: 1, mas: 2, cut: 2 }, 'hu-extraliga': { laps: 2, cut: 2 }, 'ua-superliga': { laps: 2, cut: 2 }, 'hr-prva-liga': { cut: 2 }, 'rs-superliga': { laps: 2, cut: 2 }, 'il-nacional': { laps: 1, top: 4, cut: 2 },
    'se-allsvenskan': { laps: 2, cut: 4, ko: 'cruce', conf: zonas(0, [['Norte', 'se-enkoping se-stockholm-exiles se-hammarby se-erikslunds se-uppsala se-iksu'], ['Sur', 'se-malmo se-lugi-lions se-spartacus se-pingvin se-vanersborg se-goteborg']]) },
    /* ---------- Oceanía ---------- */
    'super-rugby': { laps: 1, mas: 4, cut: 6 }, 'nz-npc': { laps: 1, mas: -3, cut: 8 }, 'nz-heartland': { laps: 1, mas: -3, cut: 4 }, 'nz-auckland-premier': { laps: 1, cut: 6 }, 'nz-wellington-premier': { laps: 1, cut: 4 }, 'nzf-aupiki': { laps: 2, cut: 2 },
    'au-liga-escudo': { laps: 1, mas: 7, cut: 6 }, 'au-melbourne-dewar': { laps: 1, cut: 4 }, 'au-darwin-premier': { laps: 2, cut: 4 }, 'auf-super': { laps: 2, cut: 4 }, 'fj-skipper-cup': { cut: 8 },
    /* ---------- África ---------- */
    'currie-premier': { laps: 1, cut: 4 }, 'za-curry-ascenso': { cut: 4 }, 'za-varsity-cup': { laps: 1, cut: 4 }, 'za-varsity-shield': { laps: 1, cut: 4, sube: 'tabla', ac: 1 }, 'za-wp-clubes': UNA, 'zaf-uno': { laps: 1, cut: 2 },
    'ke-kenya-cup': { laps: 1, cut: 6 }, 'ke-championship': { laps: 1, cut: 6, swap: 2 }, 'ug-premiership': { cut: 8 }, 'mg-top12': { laps: 1, cut: 6 },
    /* ---------- Asia ---------- */
    'jpn-d1': { laps: 1, mas: 7, cut: 6 }, 'jpn-d2': { swap: 0, ac: 2 }, 'jpn-d3': { swap: 0, ac: 2 }, 'jp-uni-taikosen': UNA, 'jp-uni-kanto': UNA, 'jp-uni-kansai': UNA, 'hk-premiership': { laps: 2, mas: 5, cut: 4 }, 'lk-interclub': { laps: 1, top: 4, cut: 2 },
};
