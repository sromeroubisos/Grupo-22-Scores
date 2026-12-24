import { findCountryRecord } from '../data/countries.ts';

/** Slug del torneo que junta los amistosos internacionales. */
export const INTERNATIONAL_FRIENDLY_SLUG = 'amistoso-internacional';

/**
 * Un amistoso es internacional cuando los dos países se conocen y son
 * distintos. Un club sin país (o con uno que el catálogo no reconoce) no
 * alcanza para decidirlo: ese partido queda suelto, como siempre.
 */
export function isInternationalFriendly(
    homeCountry: string | null | undefined,
    awayCountry: string | null | undefined,
): boolean {
    const home = findCountryRecord(null, homeCountry)?.id;
    const away = findCountryRecord(null, awayCountry)?.id;
    return Boolean(home && away && home !== away);
}
