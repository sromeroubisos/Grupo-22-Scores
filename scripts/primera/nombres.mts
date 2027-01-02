/*
 * LOS NOMBRES DEL JUEGO: le cambia el nombre a cada club de verdad por el de su ciudad y sus colores, como hacen los juegos
 * que no tienen la licencia. La lista está en `fuente/nombres.txt`. Escribe el catálogo y los que ya no juegan.
 *
 *   npx tsx scripts/primera/nombres.mts            muestra lo que cambiaría
 *   npx tsx scripts/primera/nombres.mts --escribir lo aplica
 *   npx tsx scripts/primera/nombres.mts --complemento=<carpeta>
 *                                                  arma los archivos que ponen los nombres de verdad. Solo sale de un
 *                                                  catálogo sin cambiar, y no va al repo ni al juego: es de quien lo baja
 *
 * Se puede correr las veces que haga falta: a los que ya cambió no los toca. En su renglón queda un número que sale del
 * nombre de antes: con eso una partida guardada reconoce a su club, sin que el nombre viaje en el juego.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashSeed } from '../../src/features/career/engine/random.ts';
import { LEAGUES } from '../../src/features/primera/data/leagues.ts';
import { CLUBS, type Kit } from '../../src/features/primera/data/model.ts';
import { PAST } from '../../src/features/primera/data/past.ts';
import { HOCKEY_ROWS, RUGBY_ROWS } from '../../src/features/primera/data/clubs.generated.ts';

/* ---------- la lista ---------- */
type Lang = 'es' | 'en' | 'fr' | 'it' | 'pt' | 'de' | 'nl';
interface Zona { lang: Lang; /** Alcanza con la ciudad si no la usa otro. */ solo: boolean; a: Map<string, string> }
export function leer(txt = readFileSync(new URL('./fuente/nombres.txt', import.meta.url), 'utf8')): Map<string, Zona> {
    const zonas = new Map<string, Zona>(); let z!: Zona;
    for (const l of txt.split('\n').map((q) => q.trim())) {
        if (!l || l.startsWith('#')) continue;
        if (l.startsWith('[')) {
            const w = l.slice(1, -1).split(' '), solo = w.at(-1) === 'solo'; if (solo) w.pop();
            z = { lang: w.pop() as Lang, solo, a: new Map() }; for (const k of w) { if (zonas.has(k)) throw Error(`Zona repetida: ${k}`); zonas.set(k, z); }
            continue;
        }
        for (const e of l.split(';').map((q) => q.trim()).filter(Boolean)) {
            const k = e.indexOf('>'); if (k < 1) throw Error(`No se entiende: ${e}`);
            const de = e.slice(0, k), was = z.a.get(de); if (was && was !== e.slice(k + 1)) throw Error(`Dos veces: ${de}`);
            z.a.set(de, e.slice(k + 1));
        }
    }
    return zonas;
}

/* ---------- los colores ---------- */
const TONOS = ['negro', 'blanco', 'gris', 'rojo', 'bordo', 'naranja', 'amarillo', 'verde', 'celeste', 'azul', 'violeta', 'rosa', 'marron'] as const;
type Tono = typeof TONOS[number];
export function tono(hex: string): Tono {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2, s = max ? d / max : 0;
    const h = !d ? 0 : max === r ? ((g - b) / d * 60 + 360) % 360 : max === g ? (b - r) / d * 60 + 120 : (r - g) / d * 60 + 240;
    if (max < 0.17 || (d < 0.06 && l < 0.3)) return 'negro';
    if (s < 0.14) return l > 0.8 ? 'blanco' : l < 0.25 ? 'negro' : 'gris';
    if (h < 14 || h >= 335) return h >= 300 && h < 350 && l > 0.55 ? 'rosa' : max < 0.64 ? 'bordo' : 'rojo';
    if (h < 40) return max < 0.55 ? 'marron' : 'naranja';
    if (h < 68) return max < 0.45 ? 'marron' : 'amarillo';
    if (h < 172) return 'verde';
    if (h < 262) return l > 0.56 || (h < 206 && l > 0.42) ? 'celeste' : 'azul';
    return h < 300 ? 'violeta' : l > 0.55 ? 'rosa' : 'bordo';
}
const UNO: Record<Lang, string[]> = {
    es: ['Negro', 'Blanco', 'Gris', 'Rojo', 'Bordó', 'Naranja', 'Amarillo', 'Verde', 'Celeste', 'Azul', 'Violeta', 'Rosa', 'Marrón'],
    en: ['Black', 'White', 'Silver', 'Red', 'Maroon', 'Orange', 'Gold', 'Green', 'Sky', 'Blue', 'Purple', 'Pink', 'Brown'],
    fr: ['Noir', 'Blanc', 'Gris', 'Rouge', 'Grenat', 'Orange', 'Jaune', 'Vert', 'Ciel', 'Bleu', 'Violet', 'Rose', 'Marron'],
    it: ['Nero', 'Bianco', 'Grigio', 'Rosso', 'Granata', 'Arancio', 'Giallo', 'Verde', 'Celeste', 'Blu', 'Viola', 'Rosa', 'Marrone'],
    pt: ['Preto', 'Branco', 'Cinza', 'Vermelho', 'Grená', 'Laranja', 'Amarelo', 'Verde', 'Celeste', 'Azul', 'Roxo', 'Rosa', 'Marrom'],
    de: ['Schwarz', 'Weiß', 'Grau', 'Rot', 'Bordeaux', 'Orange', 'Gelb', 'Grün', 'Hellblau', 'Blau', 'Lila', 'Rosa', 'Braun'],
    nl: ['Zwart', 'Wit', 'Grijs', 'Rood', 'Bordeaux', 'Oranje', 'Geel', 'Groen', 'Lichtblauw', 'Blauw', 'Paars', 'Roze', 'Bruin'],
};
const DOS: Partial<Record<Lang, Record<string, string>>> = {
    es: { 'negro+blanco': 'Blanquinegro', 'negro+rojo': 'Rojinegro', 'negro+verde': 'Verdinegro', 'negro+amarillo': 'Aurinegro', 'blanco+rojo': 'Albirrojo', 'blanco+verde': 'Albiverde', 'blanco+azul': 'Albiazul', 'blanco+celeste': 'Albiceleste', 'rojo+azul': 'Rojiazul', 'bordo+azul': 'Azulgrana', 'amarillo+azul': 'Auriazul', 'rojo+verde': 'Rojiverde', 'amarillo+verde': 'Verdeoro', 'verde+azul': 'Verdiazul', 'rojo+amarillo': 'Aurirrojo', 'rojo+celeste': 'Rojiceleste', 'amarillo+celeste': 'Auriceleste', 'verde+celeste': 'Verdiceleste', 'blanco+naranja': 'Albinaranja', 'blanco+violeta': 'Albivioleta' },
    it: { 'negro+blanco': 'Bianconero', 'negro+rojo': 'Rossonero', 'negro+verde': 'Neroverde', 'negro+amarillo': 'Giallonero', 'blanco+rojo': 'Biancorosso', 'blanco+verde': 'Biancoverde', 'blanco+azul': 'Biancoblu', 'blanco+celeste': 'Biancoceleste', 'rojo+azul': 'Rossoblu', 'amarillo+azul': 'Gialloblu', 'rojo+verde': 'Rossoverde', 'amarillo+verde': 'Gialloverde', 'rojo+amarillo': 'Giallorosso' },
    pt: { 'negro+blanco': 'Alvinegro', 'negro+rojo': 'Rubro-Negro', 'negro+verde': 'Verde-Negro', 'negro+amarillo': 'Aurinegro', 'blanco+rojo': 'Alvirrubro', 'blanco+verde': 'Alviverde', 'blanco+azul': 'Alviazul', 'blanco+celeste': 'Alviceleste', 'rojo+azul': 'Rubro-Anil', 'amarillo+azul': 'Auriazul', 'rojo+verde': 'Rubro-Verde', 'amarillo+verde': 'Auriverde', 'rojo+amarillo': 'Rubro-Áureo' },
};
/** El mismo color dicho de otra manera, para cuando el común ya lo tiene otro del mismo lugar. */
const OTRO: Partial<Record<Lang, string[]>> = {
    es: ['Carbón', 'Perla', 'Plata', 'Colorado', 'Granate', 'Fuego', 'Dorado', 'Esmeralda', 'Cielo', 'Marino', 'Lila', 'Fucsia', 'Tierra'],
    en: ['Coal', 'Ivory', 'Steel', 'Crimson', 'Burgundy', 'Copper', 'Amber', 'Emerald', 'Azure', 'Navy', 'Violet', 'Rose', 'Bronze'],
    fr: ['Charbon', 'Ivoire', 'Argent', 'Écarlate', 'Bordeaux', 'Cuivre', 'Or', 'Émeraude', 'Azur', 'Marine', 'Lilas', 'Fuchsia', 'Bronze'],
};
const Y: Record<Lang, string> = { es: ' y ', en: ' & ', fr: ' et ', it: ' e ', pt: ' e ', de: '-', nl: '-' };
/** Los nombres posibles para una camiseta, del que mejor la cuenta al que menos. */
function colores(kit: Kit, lang: Lang): string[] {
    const a = TONOS.indexOf(tono(kit.a)), b = TONOS.indexOf(tono(kit.b)), w = UNO[lang], par = DOS[lang]?.[[a, b].sort((x, y) => x - y).map((q) => TONOS[q]).join('+')];
    const mas = [a, b].flatMap((q) => OTRO[lang]?.[q] ?? []); if (a === b) return [w[a], ...mas.slice(0, 1)];
    const los = `${w[a]}${Y[lang]}${w[b]}`;
    // La blanca lisa dice poco: ahí el que la cuenta es el otro color.
    return kit.pattern === 'liso' && TONOS[a] !== 'blanco' ? [w[a], par ?? los, los, `${w[b]}${Y[lang]}${w[a]}`, ...mas] : [par ?? los, w[a], los, `${w[b]}${Y[lang]}${w[a]}`, ...mas];
}
const LADOS: Record<Lang, string[]> = { es: ['Norte', 'Sur', 'Este', 'Oeste', 'Centro'], en: ['North', 'South', 'East', 'West', 'Central'], fr: ['Nord', 'Sud', 'Est', 'Ouest', 'Centre'], it: ['Nord', 'Sud', 'Est', 'Ovest', 'Centro'], pt: ['Norte', 'Sul', 'Leste', 'Oeste', 'Centro'], de: ['Nord', 'Süd', 'Ost', 'West', 'Mitte'], nl: ['Noord', 'Zuid', 'Oost', 'West', 'Centrum'] };

/* ---------- el nombre nuevo ---------- */
export const sigla = (n: string) => {
    const w = n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-zŁł0-9 -]/g, '').split(/[ -]+/).filter((q) => q && !/^(de|del|la|las|los|el|y|et|e|the|of|do|da)$/i.test(q)), up = (s: string) => s.toUpperCase().replace(/Ł/g, 'L');
    return up(w.length > 2 ? w.slice(0, 2).map((q) => q[0]).join('') + w.at(-1)![0] : w.length === 2 ? w[0].slice(0, 2) + w[1][0] : (w[0] ?? n).slice(0, 3));
};
/** Las siglas posibles de un nombre, de la que mejor lo cuenta a la que menos. */
function candidatas(n: string): string[] {
    const w = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/gi, 'L').toUpperCase().replace(/[^A-Z0-9 -]/g, '').split(/[ -]+/).filter((q) => q && !/^(DE|DEL|LA|LAS|LOS|EL|Y|ET|E|THE|OF|DO|DA)$/.test(q)), out = [sigla(n)]; if (!w.length) return out;
    const b = w.length > 1 && /^(B|C|D|II)$/.test(w.at(-1)!) ? w.pop()![0] : '', a = w[0], z = w.length > 1 ? w.at(-1)! : '', dos = /^(ALBI|ALVI|AURI|BLANQUI|ROJI|VERDI|CELESTI|BIANCO|ROSSO|GIALLO|NERO|AZUL|RUBRO)(?=[A-Z])/.exec(z)?.[0].length ?? 0;
    if (b) { if (z) { if (dos) out.push(a[0] + z[dos] + b); for (const q of z) out.push(a[0] + q + b); } for (const q of a.slice(1)) out.push(a[0] + q + b); }
    else if (z) {
        if (w.length > 2) out.push(a[0] + w[1][0] + (dos ? z[dos] : z[0]), a[0] + w.at(-2)![0] + z[0]);
        if (dos) out.push(a[0] + z[0] + z[dos]);
        for (const q of z.slice(1)) out.push((a.length > 1 ? a.slice(0, 2) : a[0] + a[0]) + q); for (const q of z.slice(1)) out.push(a[0] + z[0] + q);
    }
    if (!b) for (let i = 1; i < a.length; i++) for (let j = i + 1; j < a.length; j++) out.push(a[0] + a[i] + a[j]);
    for (let k = 2; k < 10; k++) out.push(`${a.slice(0, 2)}${k}`);
    return [...new Set(out)].filter((q) => q.length === 3 && !FEAS.has(q) || q === out[0]);
}
const FEAS = new Set(['ANO', 'CUL', 'PUT', 'PIS', 'CAC', 'SEX', 'ASS', 'FUK', 'KKK', 'TET', 'PAJ', 'NAZ', 'CUM', 'FAG']);
/** La sigla de cada uno: en una misma liga no se repite, y si se puede tampoco en el país. Los que no cambiaron conservan la suya. */
export function siglas(filas: { id: string; name: string; short: string; cambio: boolean }[], ligas: string[][]): Map<string, string> {
    // Los que se llaman igual en el mismo país llevan la misma.
    const pais = (id: string) => { const p = id.split('-')[0]; return PAIS[p] ?? p; }, clave = (q: { id: string; name: string }) => `${pais(q.id)}|${q.name}`, de = new Map(filas.map((q) => [q.id, clave(q)])), junto = new Map<string, Set<string>>(), tiene = new Map<string, string>(), usadas = new Set<string>();
    for (const l of ligas) { const ks = l.flatMap((id) => de.get(id) ?? []); for (const k of ks) { const s = junto.get(k) ?? new Set(); for (const q of ks) if (q !== k) s.add(q); junto.set(k, s); } }
    const pone = (k: string, v: string) => { tiene.set(k, v); usadas.add(`${k.split('|')[0]}|${v}`); };
    for (const q of filas) if (!q.cambio && !tiene.has(clave(q))) pone(clave(q), q.short);
    for (const q of filas) {
        const k = clave(q); if (tiene.has(k)) continue;
        const cerca = new Set([...(junto.get(k) ?? [])].map((x) => tiene.get(x))), l = candidatas(q.name).filter((c) => !cerca.has(c)); if (!l.length) throw Error(`Sin sigla para ${q.name}`);
        pone(k, l.slice(0, 8).find((c) => !usadas.has(`${k.split('|')[0]}|${c}`)) ?? l[0]);
    }
    return new Map(filas.filter((q) => q.cambio).map((q) => [q.id, tiene.get(clave(q))!]));
}
/** Los del mismo país comparten lista: los de mujeres llevan el nombre del club, y los de hockey argentinos, el del de rugby. */
const PAIS: Record<string, string> = { af: 'ar', auf: 'au', nzf: 'nz', usf: 'us', zaf: 'za', itf: 'it', ief: 'ie', brf: 'br', clf: 'cl', fen: 'en', ffr: 'fr', ef: 'es', scf: 'sc', waf: 'wa', nlf: 'nl', bef: 'be', def: 'de', sef: 'se', chf: 'ch', ptf: 'pt', plf: 'pl', czf: 'cz', dkf: 'dk', nof: 'no', ruf: 'ru', jpf: 'jp', hkf: 'hk', aef: 'ae', caf: 'ca', ugf: 'ug', mgf: 'mg', c: 'ar', d: 'ar', club: 'pro', vint: 'ar' };
/** Las ligas de mujeres donde juegan las franquicias. */
const FRANQUICIAS = new Set(['auf', 'nzf', 'cef', 'zaf', 'itf', 'fen', 'ffr']);
const SOBRA = / (B|C|D|II|Blanco y Negro|Azulgrana|Blanco|Blanca|Rojo|Azul|Negro|Amarillo|Verde|Celeste|Gris|Bordó|Naranja)$/;

/** Se llama igual que un club de la lista, pero es una región. */
const REGIONES = new Set(['vint-patagonia']);

export interface Cambio { id: string; antes: string; name: string; short: string }
/** `rows`: los renglones con el nombre de verdad. Devuelve solo los que cambian. */
export function cambios(rows: string[], kitOf: (id: string) => Kit | undefined, zonas = leer()): { l: Cambio[]; sinUsar: string[] } {
    const usados = new Set<string>(), hechos = new Map<string, string>(), tocados = new Set<string>(), out: Cambio[] = [];
    const filas = rows.map((r) => { const [id, name, , a, b, shorts, pattern, , gender, group, was] = r.split('|'), pre = id.split('-')[0]; return { id, name, group, was, pre, juega: `${/^[cd]$/.test(pre) ? 'h' : 'r'}${gender}`, pais: PAIS[pre] ?? pre, kit: kitOf(id) ?? ({ a, b, shorts, pattern: pattern || 'liso' } as Kit) }; }).filter((q) => q.group !== 'sel');
    // Primero la lista de su zona, después la del país, y al final la de los profesionales: ahí están los de mujeres de las franquicias.
    const buscar = (f: { id: string; pre: string; pais: string }, name: string) => {
        for (const k of [`${f.pre}+`, /^[cd]$/.test(f.pre) ? f.id.split('-')[1] : f.pre, f.pais, ...(FRANQUICIAS.has(f.pre) ? ['pro'] : []), ...(f.pre === 'vint' ? ['en'] : [])]) {
            const z = zonas.get(k); let a = z?.a.get(name); if (!z || a === undefined) continue;
            tocados.add(`${k}>${name}`); let de = name, en = z;
            for (let n = 0; a.startsWith('@'); n++) { de = a.slice(1); const y = [z, zonas.get(f.pais), zonas.get('pro')].find((q) => q?.a.has(de) && (q !== z || q.a.get(de) !== a)); if (!y || n > 3) throw Error(`${name}: no está ${de}`); a = y.a.get(de)!; en = y; }
            return { de, a, z: en };
        }
        return null;
    };
    // Un nombre que busca color no repite ninguno del país. Uno que va tal cual puede repetir el de otro deporte o el de las mujeres: es el del mismo lugar.
    const libre = (pais: string, n: string) => !usados.has(`${pais}|${n}`), tomar = (pais: string, n: string, juega = '') => { usados.add(`${pais}|${n}`); usados.add(`${pais}|${n}|${juega}`); return n; };
    const plan = filas.map((f) => {
        if (f.was || REGIONES.has(f.id)) return { f, x: null, sufijo: '' };
        const x = buscar(f, f.id) ?? buscar(f, f.name); if (x) return { f, x, sufijo: '' };
        const m = SOBRA.exec(f.name), y = m && buscar(f, f.name.slice(0, m.index)); return { f, x: y || null, sufijo: y ? m![1] : '' };
    });
    for (const { f, x } of plan) if (!x) tomar(f.pais, f.name, f.juega);
    // Los que van tal cual eligen antes que los que buscan color; en cada vuelta, los titulares antes que los B.
    const vueltas = [plan.filter((p) => p.x?.a.endsWith('=') && !p.sufijo), plan.filter((p) => p.x && !p.x.a.endsWith('=') && !p.sufijo), plan.filter((p) => p.x && p.sufijo)];
    vueltas.forEach((v, vuelta) => { for (const { f, x, sufijo } of v) {
        const { de, a, z } = x!, clave = `${f.pais}|${a}|${de}`, exacto = a.endsWith('='), base = exacto ? a.slice(0, -1) : a; let n = hechos.get(clave);
        if (!n) {
            const c = colores(f.kit, z.lang), posibles = exacto ? [base] : [...(z.solo ? [base] : []), ...c.map((q) => `${base} ${q}`), ...c.slice(0, 2).flatMap((q) => LADOS[z.lang].map((l) => `${base} ${q} ${l}`))];
            n = posibles.find((q) => (exacto ? !usados.has(`${f.pais}|${q}|${f.juega}`) : libre(f.pais, q))); if (!n) throw Error(`No queda nombre para ${f.name} (${f.id}): ${posibles.join(', ')}`);
            hechos.set(clave, tomar(f.pais, n, f.juega));
        }
        if (vuelta === 2) { const s = `${clave}|${sufijo}`; n = hechos.get(s) ?? [...(/^(B|C|D|II)$/.test(sufijo) ? [`${n} ${sufijo}`] : [`${base} ${sufijo}`]), `${n} B`, `${n} C`, `${n} D`].find((q) => libre(f.pais, q))!; hechos.set(s, tomar(f.pais, n)); }
        out.push({ id: f.id, antes: f.name, name: n, short: sigla(n) });
    } });
    const de = (z: Zona) => [...zonas].filter(([, q]) => q === z).map(([k]) => k), sinUsar = [...new Set(zonas.values())].flatMap((z) => [...z.a.keys()].filter((q) => !de(z).some((k) => tocados.has(`${k}>${q}`))).map((q) => `${de(z)[0]}>${q}`));
    return { l: out, sinUsar };
}
/** El renglón con el nombre nuevo y, al final, el número del de antes. */
export const renglon = (r: string, c: Cambio | undefined) => { if (!c) return r; const f = r.split('|'); f[1] = c.name; f[2] = c.short; return [...f.slice(0, 10), hashSeed(c.antes)].join('|'); };

/* ---------- aplicarlo ---------- */
if (process.argv[1]?.replace(/\\/g, '/').endsWith('primera/nombres.mts')) {
    const D = new URL('../../src/features/primera/data/', import.meta.url), lee = (f: string) => readFileSync(new URL(f, D), 'utf8');
    const FIN = lee('past.ts').includes('\r\n') ? '\r\n' : '\n';
    // Los que ya no juegan están escritos a mano, cada uno en su línea.
    const VIEJO = /^(\s+)([pt])\('([^']+)', '([^']+)', '([^']+)'(.*)$/, viejos = ['past.ts', 'vintage-teams.ts'].flatMap((f) => lee(f).split(/\r?\n/).flatMap((l) => { const m = VIEJO.exec(l); if (!m) return []; const h = [...m[6].matchAll(/'(#[0-9a-f]{6}|[a-z]+)'/g)].map((q) => q[1]); return [{ f, id: `${m[2] === 'p' ? 'club' : 'vint'}-${m[3]}`, row: `${m[2] === 'p' ? 'club' : 'vint'}-${m[3]}|${m[4]}|${m[5]}|${h[0]}|${h[1]}|${h[2]}|${/^[a-z]+$/.test(h[3] ?? '') ? h[3] : 'liso'}|0|m|club|${/ was: \d+/.test(l) ? 1 : ''}` }]; }));
    const kits = new Map([...CLUBS.rugby, ...CLUBS.hockey].map((c) => [c.id, c.kit])), rows = [...RUGBY_ROWS, ...HOCKEY_ROWS], { l, sinUsar } = cambios([...rows, ...viejos.map((q) => q.row)], (id) => kits.get(id)), de = new Map(l.map((c) => [c.id, c]));
    const carpeta = process.argv.find((q) => q.startsWith('--complemento='))?.slice(14);
    if (carpeta) {
        const corta = new Map([...rows, ...viejos.map((q) => q.row)].map((r) => [r.slice(0, r.indexOf('|')), r.split('|')[2]]));
        for (const sport of ['rugby', 'hockey'] as const) {
            const mios = l.filter((c) => /^[cd]-/.test(c.id) === (sport === 'hockey')); if (!mios.length) throw Error('El catálogo ya está cambiado: de acá no salen los nombres de antes.');
            writeFileSync(join(carpeta, `nombres-reales-${sport}.json`), JSON.stringify({ formato: 'g22-primera-base', version: 1, nombre: 'Nombres reales', sport, nombres: Object.fromEntries(mios.map((c) => [c.id, [c.antes, corta.get(c.id)]])) }));
            console.log(sport, mios.length);
        }
    } else if (process.argv.includes('--escribir')) {
        const listo = [...rows, ...viejos.map((q) => q.row)].map((r) => renglon(r, de.get(r.slice(0, r.indexOf('|')))).split('|')), g = lee('clubs.generated.ts'); let k = 0;
        // La sigla se rehace para todos los que cambiaron, también los de antes: depende de con quiénes juega cada uno.
        const corta = siglas(listo.map((f) => ({ id: f[0], name: f[1], short: f[2], cambio: !!f[10] })), [...LEAGUES.rugby.map((q) => [...q.clubs, ...Object.keys(PAST[q.id] ?? {})]), ...LEAGUES.hockey.map((q) => q.clubs)]);
        const con = (r: string) => { const f = r.split('|'); f[2] = corta.get(f[0]) ?? f[2]; return f.join('|'); };
        writeFileSync(new URL('clubs.generated.ts', D), g.replace(/^(\s*)(['"`])([a-z]+-[^|'"`]*\|.*)\2,(?=\r?$)/gm, (_, s, q, r) => { const c = de.get(r.slice(0, r.indexOf('|'))); if (c) k++; return `${s}${q}${con(renglon(r.replace(/\\'/g, "'"), c)).replace(/'/g, q === "'" ? "\\'" : "'")}${q},`; }));
        for (const f of ['past.ts', 'vintage-teams.ts']) writeFileSync(new URL(f, D), lee(f).split(/\r?\n/).map((x) => {
            const m = VIEJO.exec(x); if (!m) return x; const id = `${m[2] === 'p' ? 'club' : 'vint'}-${m[3]}`, c = de.get(id), s = corta.get(id); if (!s) return x;
            // `p` y `t` reciben la huella al final. `t` tiene dos opcionales antes: si faltan, se escriben.
            const fin = m[6].replace(/\),?$/, ''), faltan = m[2] === 't' ? ["'liso'", "'ARG'"].slice(Math.max(0, (fin.match(/, '/g) ?? []).length - 3)) : [];
            return `${m[1]}${m[2]}('${m[3]}', '${c?.name ?? m[4]}', '${s}'${c ? `${[fin, ...faltan].join(', ')}, { was: ${hashSeed(c.antes)} }),` : m[6]}`;
        }).join(FIN));
        console.log(`${k} renglones del catálogo y ${l.filter((c) => viejos.some((v) => v.id === c.id)).length} de los que ya no juegan.`);
    } else for (const c of l) console.log(`${c.id}|${c.antes}|${c.name}|${c.short}`);
    if (sinUsar.length) console.error(`Sin usar (${sinUsar.length}): ${sinUsar.join('; ')}`);
}
