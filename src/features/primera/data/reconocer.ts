/*
 * DE QUÉ CLUB ES UNA IMAGEN, por cómo se llama el archivo. Sirve el nombre que el club tiene puesto, el del catálogo o su id.
 * No adivina: si dos clubes pueden ser, no es de ninguno y lo elige la persona. Puro.
 */
/** Lo que no distingue a un club de otro. */
const SOBRA = new Set(['logo', 'logos', 'escudo', 'crest', 'badge', 'shield', 'hd', 'png', 'copia', 'copy', 'club', 'rugby', 'hockey', 'rc', 'rfc', 'hc', 'de', 'del', 'la', 'el', 'los', 'las', 'the', 'of']);
const palabras = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’.]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const corta = (l: string[]) => l.filter((q) => !SOBRA.has(q)).join(' ');
/** El nombre del archivo sin la carpeta, la terminación, las medidas ni el "(1)" de las copias. */
const limpio = (file: string) => (file.split(/[\\/]/).pop() ?? '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/\(\d+\)\s*$/, '').replace(/\d{2,4}\s*(x|px)\s*\d{0,4}/gi, ' ');

/** `clubs`: los del juego, con todos los nombres que valen para cada uno. `pais`: donde juega. Devuelve los ids: los que se llaman igual en el mismo país (el masculino y el femenino) comparten logo. */
export function reconocedor(clubs: readonly { id: string; name: string; pais?: string; otros?: readonly string[] }[]): (file: string) => string[] | null {
    const ids = new Map<string, string[]>(), justo = new Map<string, Set<string>>(), medio = new Map<string, Set<string>>();
    const sumar = (m: Map<string, Set<string>>, key: string, name: string) => { if (key) m.set(key, (m.get(key) ?? new Set()).add(name)); };
    for (const c of clubs) {
        const uno = `${c.name}|${c.pais ?? ''}`;
        ids.set(uno, [...(ids.get(uno) ?? []), c.id]);
        for (const t of [c.name, ...(c.otros ?? []), c.id, c.id.replace(/^[a-z]{2,3}-/, '')]) { const l = palabras(t); sumar(justo, l.join(' '), uno); sumar(medio, corta(l), uno); }
    }
    return (file) => {
        const l = palabras(limpio(file));
        for (const q of [justo.get(l.join(' ')), medio.get(corta(l))]) if (q?.size === 1) return ids.get([...q][0])!; else if (q) return null;
        return null;
    };
}
