import type { Sport } from '@/lib/types';

/** Fila de la tabla `sports` tal como la lee el selector. */
export type SportConfigRow = {
    id: string;
    is_visible: boolean | null;
    display_order: number | null;
};

const byOrder = (a: Sport, b: Sport) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999);

/** Lo que se pinta antes de que conteste la base, o si no contesta. */
export function defaultSports(catalog: Sport[]): Sport[] {
    return catalog
        .map((sport) => ({
            ...sport,
            isVisible: sport.isActive !== false,
            displayOrder: sport.priority,
        }))
        .sort(byOrder);
}

/** Los que se ofrecen: visibles y que no cuelgan de otro (rugby-union va adentro de rugby). */
export function selectableSports(sports: Sport[]): Sport[] {
    return sports.filter((sport) => sport.isVisible !== false && !sport.groupKey);
}

/**
 * Aplica la configuración del super admin (`/admin/super/deportes`) al catálogo.
 *
 * Una fila que NO VINO es un deporte OCULTO, no uno sin configurar: la política
 * `sports_select` solo le devuelve al visitante las filas con `is_visible = true`.
 * Caer a `isActive` cuando faltaba la fila hacía que ocultar un deporte no tuviera
 * efecto para nadie salvo los administradores, que son los únicos que ven las demás.
 *
 * Sin ningún deporte visible (respuesta vacía o mal configurada) valen los
 * estáticos: el selector nunca queda en blanco.
 */
export function mergeSportsConfig(catalog: Sport[], rows: SportConfigRow[] | null | undefined): Sport[] {
    const byId = new Map((rows ?? []).map((row) => [row.id, row]));

    const merged = catalog
        .map((sport) => {
            const row = byId.get(sport.id);
            return {
                ...sport,
                isVisible: row ? row.is_visible ?? sport.isActive !== false : false,
                displayOrder: row?.display_order ?? sport.priority,
            };
        })
        .sort(byOrder);

    return selectableSports(merged).length > 0 ? merged : defaultSports(catalog);
}
