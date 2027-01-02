/*
 * CÓMO SE LLAMAN LOS JUGADORES. El juego no usa el nombre de nadie. Los inventados se leen con su inicial. En los planteles, el
 * apellido lleva una vocal cambiada y se muestra sin la inicial, que queda en los datos solo para distinguir a dos personas. Quien quiera otros nombres los pone con un
 * complemento, que vive en su dispositivo y cambia lo que se lee, no lo que se guarda. Puro.
 */
/** Inicial y apellido como están en los planteles → inicial y apellido que se leen. */
export type Apodos = Readonly<Record<string, string>>;

const OTRA: Record<string, string> = { a: 'o', e: 'a', i: 'e', o: 'i', u: 'i', y: 'i', á: 'ó', é: 'á', í: 'é', ó: 'í', ú: 'í', à: 'o', è: 'a', ê: 'a', ë: 'a', ï: 'e', î: 'e', ô: 'a', ö: 'a', ü: 'i', â: 'o', ã: 'o', ä: 'o', õ: 'a', ā: 'o', ē: 'a', ī: 'e', ō: 'a', ū: 'i' };
/** Lo que no es el apellido en sí: de Allende, van der Merwe, O'Connell, McCaw. */
const PARTICULA = /^(?:(?:[Dd]e|[Dd]el|[Dd]i|[Dd]a|[Dd]os?|[Dd]as|[Dd]u|[Ll]e|[Ll]as?|[Ll]os|[Vv]an|[Vv]on|[Dd]er|[Dd]en|[Tt]er|[Ss]t\.?|[Ss]an|[Ss]anta|[Yy]|[Ee]l|[Aa]l)\s+|[ODLNodln]['’‘ʻ`]|Mac(?=\p{Lu})|Mc)+/u;
const VOCAL = /[aeiouáéíóúàèìòùâêîôûãõäëïöüāēīōū]/iu;
/** Palabras en las que no puede terminar un apellido. */
const FEA = /^(?:put[aoi]|cabron|cabrona|cul[aoi]|pij|pit[aoe]|verg|pene|pen[ie]s|conch|cag|caca|mierd|tet[ae]|coge|forr[ao]|chot[ao]|troll?[ao]|bolud|dick|dyck|cock|bitch|shit|cunt|fuck|porn|nig|gay|sex|anal|anus|rap[ei]|slut|whor|naz[ie]|fag|twat|pedo|puss|hitl|sids?a|hell$)/;
const plana = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const palabra = (t: string, i: number) => { const from = Math.max(t.lastIndexOf(' ', i), t.lastIndexOf('-', i)) + 1; return plana(t.slice(from).split(/[ -]/)[0]); };
/** El apellido con la primera vocal que suena cambiada por otra. */
export function limar(last: string): string {
    const from = PARTICULA.exec(last)?.[0].length ?? 0;
    for (const busca of [VOCAL, /y/iu]) for (let i = from; i < last.length; i++) {
        const c = last[i], low = c.toLowerCase(), next = last[i + 1] ?? '', prev = last[i - 1]?.toLowerCase() ?? ''; if (!busca.test(c)) continue;
        // La u de "que" y "gue" no suena.
        if (low === 'u' && (prev === 'q' || (prev === 'g' && /[eiéí]/i.test(next)))) continue;
        const first = low === 'o' && VOCAL.test(next) ? 'a' : low === 'e' && next === 'a' ? 'i' : OTRA[low];
        for (const to of [first, 'a', 'o', 'e', 'i', 'u']) {
            if (!to || to === plana(c) || plana(to) === plana(next)) continue;
            const out = last.slice(0, i) + (c === low ? to : to.toUpperCase()) + last.slice(i + 1); if (!FEA.test(palabra(out, i))) return out;
        }
    }
    return last;
}

let puestos: Apodos = {};
/** Los que puso el complemento. Vacío: van los del juego. */
export const ponerApodos = (n: Apodos = {}) => { puestos = n; };
export const apodos = (): Apodos => puestos;
/** Cómo se lee uno de los planteles si hay un complemento puesto: inicial (sin número) y apellido. */
export function apodo(first: string, last: string): readonly [string, string] | undefined {
    const k = `${first}/${last}`, v = Object.hasOwn(puestos, k) ? puestos[k] : undefined; if (!v) return undefined;
    const i = v.indexOf('/'); return [v.slice(0, i), v.slice(i + 1)];
}
