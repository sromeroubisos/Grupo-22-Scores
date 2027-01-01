/* El cartel del que entra por primera vez: qué dice, a qué ritmo se escribe y si ya se vio. */
export type Trozo = string | { texto: string; href: string };
export interface Cartel { /** Solo en las fiestas. */ saludo: string | null; titulo: string; parrafos: Trozo[][] }

export const letras = (t: Trozo) => (typeof t === 'string' ? t : t.texto);

/** Hasta Reyes saluda por Navidad. Después queda la bienvenida sola. */
export function cartel(hoy: Date): Cartel {
    const fiestas = hoy.getMonth() === 11 || (hoy.getMonth() === 0 && hoy.getDate() <= 6);
    return {
        saludo: fiestas ? 'Feliz Navidad' : null,
        titulo: `${fiestas ? 'y bienvenido' : 'Bienvenido'} a la beta de Primera Rugby`,
        parrafos: [
            ['Un juego en desarrollo de Salida\u00a0de\u00a022 en G22 Scores, para que te diviertas con o sin conexión y sin descargar nada. Con el acceso directo de G22 Scores en tu celular lo jugás igual, tengas o no internet: abrilo una vez con señal y queda guardado.'],
            ['Es un regalo de Navidad para todos los seguidores que nos fueron fieles durante el año. Queremos que tengas lo que tanto buscamos: un juego de rugby que funcione.'],
            ['¿Un comentario, una crítica, una mano? Mandanos un mensaje al Instagram de Salida\u00a0de\u00a022: ', { texto: '@salidade.22', href: 'https://www.instagram.com/salidade.22/' }],
        ],
    };
}

const LETRA = 30, RENGLON = 420, PAUSA: Record<string, number> = { ',': 110, ':': 180, '.': 260, '?': 260 };
/** En qué milisegundo aparece cada letra. Para en la puntuación, como quien lee. */
export function tiempos(bloques: string[]): number[] {
    const out: number[] = []; let t = 0;
    for (const b of bloques) {
        // El punto de "@salidade.22" no es una pausa: solo cuenta si después viene un espacio.
        for (let i = 0; i < b.length; i++) { out.push(t); t += LETRA + (b[i + 1] === ' ' ? PAUSA[b[i]] ?? 0 : 0); }
        t += RENGLON;
    }
    return out;
}

const KEY = 'g22-primera-bienvenida';
export function saludado(): boolean { try { return !!localStorage.getItem(KEY); } catch { return false; } }
export function marcarSaludo() { try { localStorage.setItem(KEY, '1'); } catch { /* se vuelve a mostrar */ } }

/** El recorrido de Crear: si ya se avisó que existe, y si ya se vio entero. */
const GUIA = 'g22-primera-crear';
export function guiaVista(): 'aviso' | 'listo' | null { try { const v = localStorage.getItem(GUIA); return v === 'aviso' || v === 'listo' ? v : null; } catch { return null; } }
const NAVIDAD = 'g22-primera-navidad';
/** Para qué Navidad ya se avisó que hay un regalo, en este juego. */
export const navidadVista = (sport: string): number => { try { return Number(localStorage.getItem(`${NAVIDAD}-${sport}`)) || 0; } catch { return 0; } };
export function marcarNavidad(sport: string, year: number) { try { localStorage.setItem(`${NAVIDAD}-${sport}`, String(year)); } catch { /* se vuelve a mostrar */ } }
const ANIO = 'g22-primera-anio';
/** Para qué año ya se avisó del regalo de Año Nuevo, en este juego. */
export const anioVisto = (sport: string): number => { try { return Number(localStorage.getItem(`${ANIO}-${sport}`)) || 0; } catch { return 0; } };
export function marcarAnio(sport: string, year: number) { try { localStorage.setItem(`${ANIO}-${sport}`, String(year)); } catch { /* se vuelve a mostrar */ } }
export function marcarGuia(v: 'aviso' | 'listo') { try { localStorage.setItem(GUIA, v); } catch { /* se vuelve a mostrar */ } }
const EQUIPOS = 'g22-primera-tots';
/** El anuncio de los equipos de la temporada va hasta fin de enero. Las cartas y el sobre quedan. `hoy`: AAAA-MM-DD. */
export const equiposEnPie = (hoy: string) => hoy <= '2027-01-31';
/** 'aviso': ya salió la ventana. 'visto': ya entró a mirarlos. */
export function totsVisto(): 'aviso' | 'visto' | null { try { const v = localStorage.getItem(EQUIPOS); return v === 'aviso' || v === 'visto' ? v : null; } catch { return null; } }
export function marcarTots(v: 'aviso' | 'visto') { try { if (v === 'visto' || totsVisto() !== 'visto') localStorage.setItem(EQUIPOS, v); } catch { /* se vuelve a mostrar */ } }
