/*
 * En el Modo carrera la plata se lee en dólares. Las cuentas del juego y las partidas guardadas siguen en créditos: acá se
 * cambia recién al dibujar, después de traducir, así vale para lo de antes y en todos los idiomas. Cuánto vale un crédito
 * depende de la liga (`season/club.ts`, `porCredito`). Lo que ya viene en dólares solo se escribe bien. Mi Club sigue en
 * créditos, que son los del mercado entre usuarios.
 */
export const POR_CREDITO = 100;
const NUM = '(?<![\\d.,])([+−-]?)(\\d{1,3}(?:[.,’\\u202f]\\d{3})+|\\d+)[ \\u00a0]?';
const RE = new RegExp(`${NUM}(créditos?|credits?|crédits?|crediti|credito|クレジット|积分|金币|dólares|dollars|dollari|Dollar|ドル|美元)`, 'giu'), USD = /^(d|ドル|美元)/i;
let si = false, vale = POR_CREDITO;
/** Lo pone el Modo carrera al dibujarse. `k`: cuántos dólares es un crédito. */
export const enDolares = (v: boolean, k = POR_CREDITO) => { si = v; vale = k; };
export const conDolares = () => si;
/** Tres cifras, que alcanzan para leer. Cien dólares por crédito es la cuenta de siempre: esa no se toca. */
const limpio = (v: number) => { if (vale === POR_CREDITO || v < 1000) return Math.round(v); const k = 10 ** (Math.floor(Math.log10(v)) - 2); return Math.round(v / k) * k; };
const letra = (v: number, miles: string) => (v >= 1e6 ? `${String(Math.round(v / 1e4) / 100).replace('.', miles === '.' || miles === ' ' || miles === '\u202f' ? ',' : '.')}\u00a0M` : String(v).replace(/\B(?=(\d{3})+$)/g, miles));
/** «280 créditos» pasa a «USD 28.000». */
export const plata = (t: string, miles = '.') => (/\d/.test(t) ? t.replace(RE, (todo, s: string, n: string, u: string) => { const v = Number(n.replace(/\D/g, '')), d = USD.test(u); return !d && !si ? todo : `${s === '-' ? '−' : s}USD\u00a0${letra(d ? v : limpio(v * vale), miles)}`; }) : t);
