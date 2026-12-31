/*
 * En el Modo carrera la plata se lee en dólares. Las cuentas del juego y las partidas guardadas siguen en créditos: acá se
 * cambia recién al dibujar, después de traducir, así vale para lo de antes y en todos los idiomas. Mi Club sigue en créditos,
 * que son los del mercado entre usuarios.
 */
export const POR_CREDITO = 100;
const RE = /(?<![\d.,])([+−-]?)(\d{1,3}(?:[.,’\u202f]\d{3})+|\d+)[ \u00a0]?(?:créditos?|credits?|crédits?|crediti|credito|クレジット|积分|金币)/giu;
let si = false;
/** Lo pone el Modo carrera al dibujarse. */
export const enDolares = (v: boolean) => { si = v; };
export const conDolares = () => si;
/** «280 créditos» pasa a «USD 28.000». */
export const plata = (t: string, miles = '.') => (si && /\d/.test(t) ? t.replace(RE, (_, s: string, n: string) => `${s === '-' ? '−' : s}USD\u00a0${String(Number(n.replace(/\D/g, '')) * POR_CREDITO).replace(/\B(?=(\d{3})+$)/g, miles)}`) : t);
