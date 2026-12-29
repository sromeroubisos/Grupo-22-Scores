const JUEGOS: Record<string, string> = {
    '/juegos/minijuegos/primera-rugby': 'Primera Rugby',
    '/juegos/minijuegos/primera-hockey': 'Primera Hockey',
};

/** El nombre del juego que ocupa toda la pantalla en esa ruta, sin nada del sitio alrededor. */
export const juegoEnPantalla = (pathname: string | null): string | null => JUEGOS[(pathname ?? '').replace(/\/$/, '')] ?? null;
