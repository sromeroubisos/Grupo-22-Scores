/**
 * Los idiomas del sitio y cómo se elige con cuál arranca.
 *
 * Salen de las visitas reales (dic 2026): 97% de países de habla hispana y después, en orden,
 * inglés, portugués, francés e italiano.
 *
 * El idioma se resuelve en el NAVEGADOR: el servidor manda siempre la misma página en español, así
 * que hay una sola versión en caché y nada se vuelve más lento para la mayoría.
 */

export const IDIOMAS = ['es', 'en', 'pt', 'fr', 'it'] as const;
export type Idioma = (typeof IDIOMAS)[number];
export type IdiomaTraducido = Exclude<Idioma, 'es'>;

export const IDIOMA_BASE: Idioma = 'es';

/** Cada idioma se nombra en su propio idioma: un selector nunca traduce sus opciones. */
export const NOMBRES: Readonly<Record<Idioma, string>> = {
    es: 'Español',
    en: 'English',
    pt: 'Português',
    fr: 'Français',
    it: 'Italiano',
};

export const CLAVE = 'g22-idioma';
/** Avisa a los juegos con idioma propio que la persona lo cambió desde el sitio. */
export const EVENTO_IDIOMA = 'g22-idioma-cambio';
/** Los juegos que tienen solo español e inglés: siguen al del sitio. */
const CLAVES_JUEGOS = ['g22-seven-lang', 'g22-carrera-rugby-lang'] as const;
/** Primera Rugby y Primera Hockey hablan todos los del sitio (y alguno más): van en el mismo. */
const CLAVE_PRIMERA = 'g22-primera-idioma';

export function esIdioma(v: unknown): v is Idioma {
    return typeof v === 'string' && (IDIOMAS as readonly string[]).includes(v);
}

export function leerGuardado(): Idioma | null {
    try {
        const v = window.localStorage.getItem(CLAVE);
        return esIdioma(v) ? v : null;
    } catch {
        return null; // Sin acceso (modo privado): se detecta de nuevo.
    }
}

export function guardar(idioma: Idioma): void {
    try {
        window.localStorage.setItem(CLAVE, idioma);
        for (const k of CLAVES_JUEGOS) window.localStorage.setItem(k, idioma === 'es' ? 'es' : 'en');
        window.localStorage.setItem(CLAVE_PRIMERA, idioma);
    } catch {
        // Sin localStorage: vale para esta visita.
    }
}

/**
 * Los buscadores leen la página con un navegador en inglés. Si se les cambiara el idioma, Google
 * guardaría en inglés un sitio que buscan en español.
 */
const ROBOTS = /bot\b|crawl|spider|slurp|lighthouse|facebookexternalhit|whatsapp|telegram|preview|headless.*prerender|google-inspectiontool|mediapartners/i;

const ZONAS_HISPANAS = new RegExp(
    '^(America/(Argentina/.+|Buenos_Aires|Catamarca|Cordoba|Jujuy|Mendoza|Rosario|Santiago|Punta_Arenas|Coyhaique|Montevideo|Asuncion|La_Paz|Lima|Bogota|Caracas|Guayaquil|Panama|Costa_Rica|Managua|Tegucigalpa|El_Salvador|Guatemala|Havana|Santo_Domingo|Puerto_Rico|Mexico_City|Monterrey|Merida|Cancun|Chihuahua|Hermosillo|Tijuana|Mazatlan|Matamoros|Ojinaga|Ciudad_Juarez|Bahia_Banderas)|Europe/Madrid|Atlantic/Canary|Africa/(Ceuta|Malabo)|Pacific/(Easter|Galapagos))$',
);

export interface Navegador {
    idiomas: readonly string[];
    zona: string | null;
    agente: string;
}

/**
 * Idioma para quien nunca eligió.
 *
 * La zona horaria manda sobre el idioma del teléfono: en Argentina es común tenerlo en inglés, y esa
 * persona viene a leer en español. Lo contrario —pasarle el sitio al inglés sin pedirlo— es peor.
 */
export function detectar({ idiomas, zona, agente }: Navegador): Idioma {
    if (ROBOTS.test(agente)) return IDIOMA_BASE;
    if (zona && ZONAS_HISPANAS.test(zona)) return IDIOMA_BASE;
    for (const tag of idiomas) {
        const base = String(tag).toLowerCase().split('-')[0];
        if (esIdioma(base)) return base;
        // El catalán, el gallego y el euskera viven en países donde se lee español.
        if (base === 'ca' || base === 'gl' || base === 'eu') return 'es';
    }
    // Alemán, neerlandés, japonés…: no lo hablamos todavía, y el inglés les sirve más que el español.
    return idiomas.length > 0 ? 'en' : IDIOMA_BASE;
}

export function idiomaInicial(): Idioma {
    const guardado = leerGuardado();
    if (guardado) return guardado;
    let zona: string | null = null;
    try {
        zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
    } catch {
        // Navegador sin zona horaria: decide el idioma.
    }
    return detectar({ idiomas: navigator.languages ?? [navigator.language], zona, agente: navigator.userAgent });
}

/** Pantallas de trabajo (paneles, transmisión): quedan en español. */
export function rutaSinTraducir(pathname: string | null): boolean {
    return /^\/(admin|club-admin|overlay|exportar)(\/|$)/.test(pathname ?? '');
}
