/* El nombre de usuario: la misma regla en la pantalla y en el servidor. */
export const limpio = (n: string) => n.normalize('NFC').trim().replace(/\s+/g, ' ');
const NOMBRE = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,14}[\p{L}\p{N}]$/u;
export const valido = (n: string) => NOMBRE.test(limpio(n));
