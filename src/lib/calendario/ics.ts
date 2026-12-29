// Arma el calendario (RFC 5545) al que se suscribe el hincha. Puro: recibe los
// partidos ya filtrados y devuelve texto, así se prueba sin base.

export type PartidoCalendario = {
    id: string;
    inicio: string;
    actualizado?: string | null;
    estado?: string | null;
    local: string;
    visitante: string;
    torneo?: string | null;
    fecha?: string | null;
    sede?: string | null;
    notas?: string | null;
    deporte?: string | null;
    url: string;
};

const ZONA = 'America/Argentina/Buenos_Aires';

const DURACION_MIN: Record<string, number> = { rugby: 100, 'field-hockey': 90, football: 115 };

const CANCELADOS = new Set(['cancelled', 'canceled']);
const EN_DUDA: Record<string, string> = { postponed: 'Postergado', suspended: 'Suspendido' };

function escapar(texto: string): string {
    return texto
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r\n|\r|\n/g, '\\n');
}

/** Las líneas van de a 75 octetos como máximo, sin partir una letra con tilde. */
export function plegar(linea: string): string {
    const codificador = new TextEncoder();
    const partes: string[] = [];
    let actual = '';
    let octetos = 0;
    for (const letra of linea) {
        const peso = codificador.encode(letra).length;
        if (octetos + peso > 75) {
            partes.push(actual);
            actual = ' ';
            octetos = 1;
        }
        actual += letra;
        octetos += peso;
    }
    partes.push(actual);
    return partes.join('\r\n');
}

function marcaUtc(fecha: Date): string {
    return fecha.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function diaLocal(fecha: Date): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(fecha).replace(/-/g, '');
}

function diaSiguiente(dia: string): string {
    const base = Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(4, 6)) - 1, Number(dia.slice(6, 8)) + 1);
    return new Date(base).toISOString().slice(0, 10).replace(/-/g, '');
}

/** Los conectores guardan una hora de relleno y lo dicen en la nota. */
export function sinHorario(notas?: string | null): boolean {
    return /horario a confirmar|sin horario|hora a confirmar/i.test(notas ?? '');
}

/** Con el día también de relleno, el partido no se agenda hasta que lo confirmen. */
export function sinFecha(notas?: string | null): boolean {
    return /fecha (y (hora|horario) )?a confirmar/i.test(notas ?? '');
}

function evento(partido: PartidoCalendario, ahora: Date): string[] {
    const inicio = new Date(partido.inicio);
    if (Number.isNaN(inicio.getTime()) || sinFecha(partido.notas)) return [];

    const estado = (partido.estado ?? '').toLowerCase();
    const cancelado = CANCELADOS.has(estado);
    const prefijo = cancelado ? 'Cancelado' : EN_DUDA[estado];
    const titulo = `${partido.local} vs. ${partido.visitante}`;
    const todoElDia = sinHorario(partido.notas);
    const actualizado = partido.actualizado ? new Date(partido.actualizado) : null;

    const lineas = [
        'BEGIN:VEVENT',
        `UID:partido-${partido.id}@g22scores.com`,
        `DTSTAMP:${marcaUtc(ahora)}`,
    ];
    if (actualizado && !Number.isNaN(actualizado.getTime())) {
        lineas.push(`LAST-MODIFIED:${marcaUtc(actualizado)}`);
    }
    if (todoElDia) {
        const dia = diaLocal(inicio);
        lineas.push(`DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${diaSiguiente(dia)}`);
    } else {
        const minutos = DURACION_MIN[partido.deporte ?? ''] ?? 100;
        lineas.push(`DTSTART:${marcaUtc(inicio)}`, `DTEND:${marcaUtc(new Date(inicio.getTime() + minutos * 60000))}`);
    }
    lineas.push(`SUMMARY:${escapar(prefijo ? `${prefijo}: ${titulo}` : titulo)}`);
    if (partido.sede) lineas.push(`LOCATION:${escapar(partido.sede)}`);
    const detalle = [
        [partido.torneo, partido.fecha].filter(Boolean).join(' · '),
        todoElDia ? 'Horario a confirmar' : '',
        partido.url,
    ].filter(Boolean).join('\n');
    lineas.push(
        `DESCRIPTION:${escapar(detalle)}`,
        `URL:${partido.url}`,
        `STATUS:${cancelado ? 'CANCELLED' : prefijo || todoElDia ? 'TENTATIVE' : 'CONFIRMED'}`,
        // Un partido en la agenda no marca al hincha como ocupado.
        'TRANSP:TRANSPARENT',
        'END:VEVENT',
    );
    return lineas;
}

export function armarCalendario(nombre: string, partidos: PartidoCalendario[], ahora: Date): string {
    const lineas = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//G22 Scores//Fixture//ES',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        `X-WR-CALNAME:${escapar(nombre)}`,
        `X-WR-TIMEZONE:${ZONA}`,
        'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
        'X-PUBLISHED-TTL:PT6H',
        ...partidos.flatMap((partido) => evento(partido, ahora)),
        'END:VCALENDAR',
    ];
    return lineas.map(plegar).join('\r\n') + '\r\n';
}
