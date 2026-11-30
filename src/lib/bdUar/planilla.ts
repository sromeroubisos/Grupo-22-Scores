/**
 * Lectura de una planilla de BD UAR (bd.uar.com.ar/Matches/view/<nro>) ya reducida a tablas.
 *
 * La extensión de Chrome "G22 – Sync BD UAR" lee la planilla con la sesión del usuario, SACA la columna de documento
 * antes de mandarla y postea las cuatro tablas ("Incidencias LOCAL/VISITANTE", "Miembros del equipo LOCAL/VISITANTE")
 * a /api/bd-uar/planillas. Acá se interpretan con las mismas reglas que los scripts de carga
 * (los `cargar.mjs` de scripts/uar-uniones-2026-11-29 y scripts/uar-urba-juveniles-2026-11-29), que se usaron
 * sobre ~10.000 planillas:
 *
 * - La página toma "la primera tabla después del rótulo": si un lado no tiene incidencias (o plantel) trae la tabla
 *   SIGUIENTE. Se detecta por forma (una incidencia arranca con 1T/2T, un plantel con el dorsal) y por igualdad.
 * - El 2T de la UAR viene relativo: se suma la duración del primer tiempo (35' en M15–M17 y M1/M2, 40' si no).
 * - "Ingresó" y "Se retiró" llegan por separado: se emparejan por lado, tiempo y minuto.
 * - Si los eventos no suman el marcador guardado, se cargan SOLO las formaciones (el resultado de la base no se toca).
 *
 * Módulo puro: sin base ni red, para poder testearlo.
 */

export type BdUarTab = { lab: string; rows: string[][] };

export const BD_UAR_LABELS = [
  'Incidencias LOCAL',
  'Incidencias VISITANTE',
  'Miembros del equipo LOCAL',
  'Miembros del equipo VISITANTE',
] as const;

const TIPO: Record<string, string> = {
  Try: 'try',
  'Conversión': 'conversion',
  Penal: 'penalty_goal',
  Drop: 'drop_goal',
  'Try Penal': 'penalty_try',
  'Try penal': 'penalty_try',
  Amarilla: 'card_yellow',
  Roja: 'card_red',
  Lesionado: 'injury',
};
const CONMOCION: Record<string, string> = {
  'Conmoción cerebral': 'Conmoción cerebral',
  'Posible conmoción cerebral': 'Posible conmoción cerebral',
  'Tarjeta azul': 'Tarjeta azul (protocolo de conmoción)',
};
const PUNTOS: Record<string, number> = { try: 5, conversion: 2, penalty_goal: 3, drop_goal: 3, penalty_try: 7 };
const PUESTO_POR_NUMERO: Record<number, string> = {
  1: 'Pilar', 2: 'Hooker', 3: 'Pilar', 4: 'Segunda línea', 5: 'Segunda línea',
  6: 'Tercera línea', 7: 'Tercera línea', 8: 'Tercera línea', 9: 'Medio scrum', 10: 'Apertura',
  11: 'Wing', 12: 'Centro', 13: 'Centro', 14: 'Wing', 15: 'Fullback',
};

/** "Apellido, Nombre" → "Nombre Apellido". */
export function nombreDePlanilla(s: string) {
  const [ap, ...resto] = s.split(',');
  return resto.length ? `${resto.join(',').trim()} ${ap.trim()}` : ap.trim();
}
const sinDorsal = (s: string) => s.replace(/^\d+\s*-\s*/, '').trim();

/** Duración de cada tiempo según la categoría del torneo (edad o nombre). */
export function minutosPorTiempo(categoria: string | null | undefined) {
  return /M\s?-?1[567]\b|M[12]\b|menores de 1[567]\b/i.test(categoria ?? '') ? 35 : 40;
}

/** Descarta tablas "prestadas" (ver arriba). Devuelve solo las cuatro tablas conocidas y bien formadas. */
export function sanearTablas(tabs: BdUarTab[]): BdUarTab[] {
  const conocidas = tabs.filter((t) => (BD_UAR_LABELS as readonly string[]).includes(t.lab));
  const tab = (l: string) => conocidas.find((t) => t.lab === l);
  const igual = (a?: BdUarTab, b?: BdUarTab) => Boolean(a && b && JSON.stringify(a.rows) === JSON.stringify(b.rows));
  const fuera = new Set<string>();
  if (igual(tab('Incidencias LOCAL'), tab('Incidencias VISITANTE'))) fuera.add('Incidencias LOCAL');
  if (igual(tab('Miembros del equipo LOCAL'), tab('Miembros del equipo VISITANTE'))) fuera.add('Miembros del equipo LOCAL');
  for (const t of conocidas) {
    if (t.lab.startsWith('Incidencias') && t.rows.some((r) => /^\d+$/.test(r[0] ?? ''))) fuera.add(t.lab);
    if (t.lab.startsWith('Miembros') && t.rows.some((r) => !/^\d*$/.test(r[0] ?? ''))) fuera.add(t.lab);
  }
  return conocidas.filter((t) => !fuera.has(t.lab));
}

export type FichaJugador = { number: number; name: string; role: 'starter' | 'substitute'; position: string | null };
export type FichaEvento = {
  minute: number;
  period: '1T' | '2T';
  type: string;
  team: 'home' | 'away';
  playerName: string;
  detail: string;
  order: number;
};
export type FichaBdUar = {
  lineups: { home: FichaJugador[]; away: FichaJugador[] };
  /** Vacío si los eventos no suman el marcador guardado: en ese caso va solo la formación. */
  events: FichaEvento[];
  eventosSumanMarcador: boolean;
  puntosDeEventos: { home: number; away: number };
  tries: { home: number; away: number };
  tiposSinMapear: string[];
};

/**
 * Tablas saneadas → formaciones + eventos listos para `persistMatchCenterSupplementalData`.
 * `marcador` es el resultado guardado del partido; `minutos` la duración de cada tiempo.
 */
export function armarFicha(tabsCrudas: BdUarTab[], marcador: { home: number; away: number }, minutos: number): FichaBdUar {
  const tabs = sanearTablas(tabsCrudas);
  const lado = { 'Incidencias LOCAL': 'home', 'Incidencias VISITANTE': 'away' } as const;
  const ev: Omit<FichaEvento, 'order'>[] = [];
  const tiposSinMapear: string[] = [];
  const reloj = (row: string[]) => {
    const period: '1T' | '2T' = row[0] === '2T' ? '2T' : '1T';
    const mm = Number(row[1]) || 0;
    return { minute: period === '1T' ? mm : mm + minutos, period };
  };
  for (const t of tabs) {
    const team = lado[t.lab as keyof typeof lado];
    if (!team) continue;
    // Cambios: "Ingresó" y "Se retiró" se emparejan por tiempo y minuto.
    const entran = t.rows.filter((r) => r[3] === 'Ingresó');
    const salen = t.rows.filter((r) => r[3] === 'Se retiró');
    const libres = [...entran];
    const llave = (r: string[]) => `${r[0]}|${r[1]}`;
    for (const s of salen) {
      const j = libres.findIndex((x) => llave(x) === llave(s));
      const e = j >= 0 ? libres.splice(j, 1)[0] : null;
      ev.push({ ...reloj(s), type: 'substitution', team, playerName: nombreDePlanilla(sinDorsal(s[5] ?? '')), detail: e ? `Entra: ${nombreDePlanilla(sinDorsal(e[5] ?? ''))}` : '' });
    }
    for (const e of libres) ev.push({ ...reloj(e), type: 'substitution', team, playerName: '', detail: `Entra: ${nombreDePlanilla(sinDorsal(e[5] ?? ''))}` });
    for (const row of t.rows) {
      if (row.length < 6) continue;
      const inc0 = row[3] ?? '';
      if (inc0 === 'Ingresó' || inc0 === 'Se retiró' || /walkover/i.test(inc0)) continue;
      const inc = CONMOCION[inc0] ? 'Lesionado' : inc0;
      const detalle = CONMOCION[inc0] ? [CONMOCION[inc0], row[6]].filter(Boolean).join(' · ') : (row[6] ?? '');
      const type = TIPO[inc];
      if (!type) { tiposSinMapear.push(inc); continue; }
      ev.push({ ...reloj(row), type, team, playerName: row[5] ? nombreDePlanilla(sinDorsal(row[5])) : '', detail: detalle });
    }
  }
  const puntos = { home: 0, away: 0 };
  const tries = { home: 0, away: 0 };
  for (const e of ev) {
    puntos[e.team] += PUNTOS[e.type] ?? 0;
    if (e.type === 'try' || e.type === 'penalty_try') tries[e.team] += 1;
  }
  const suman = ev.length > 0 && puntos.home === marcador.home && puntos.away === marcador.away;
  const ordenados = ev.sort((a, b) => (a.period === b.period ? a.minute - b.minute : a.period < b.period ? -1 : 1));

  const plantel = (lab: string): FichaJugador[] => {
    const filas = (tabs.find((t) => t.lab === lab)?.rows ?? []).filter((r) => r[1]);
    const jug = filas.map((r, i) => ({ numero: Number(r[0]) || i + 1, nombre: nombreDePlanilla(r[1]) }));
    const conDorsal = jug.some((j) => j.numero <= 15);
    return jug.map((j, i) => {
      const titular = conDorsal ? j.numero <= 15 : i < 15;
      return { number: j.numero, name: j.nombre, role: titular ? 'starter' : 'substitute', position: titular ? PUESTO_POR_NUMERO[j.numero] ?? null : null };
    });
  };

  return {
    lineups: { home: plantel('Miembros del equipo LOCAL'), away: plantel('Miembros del equipo VISITANTE') },
    events: suman ? ordenados.map((e, order) => ({ ...e, order })) : [],
    eventosSumanMarcador: suman,
    puntosDeEventos: puntos,
    tries: suman ? tries : { home: 0, away: 0 },
    tiposSinMapear,
  };
}
