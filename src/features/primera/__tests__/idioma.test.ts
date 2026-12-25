import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { EN } from '../../../app/juegos/minijuegos/primera/idioma/en.ts';
import { junto, nth, tr, usar } from '../../../app/juegos/minijuegos/primera/idioma/tr.ts';
import { LEAGUES } from '../data/leagues.ts';
import { ERAS } from '../data/eras.ts';
import { CLUBS } from '../data/model.ts';
import { FAMILY, VINTAGE } from '../data/vintage.ts';
import { SEVENS } from '../season/sevens.ts';

const APP = 'src/app/juegos/minijuegos/primera', LIB = 'src/features/primera';
usar('en', EN, (['rugby', 'hockey'] as const).flatMap((q) => [...CLUBS[q].filter((c) => c.group !== 'sel').map((c) => c.name), ...LEAGUES[q].map((l) => l.name)]));

/** Sin textos: catálogos de nombres, el dibujo y la propia traducción. */
const SKIP = /generated|(^|[\\/])(__tests__|render|idioma)([\\/]|$)|[\\/](names|places|world|flags|squads|past|invent|leagues|regions|clubcups|continental|historia|noa|cups|emblems|badges|cupos|sra2027|vintage|vintage-teams)\.ts$/;
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => { const p = join(dir, e.name); return SKIP.test(p) ? [] : e.isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : []; });
/** Un hueco se prueba con un número y con un nombre: hay textos que solo aceptan uno de los dos. */
const FILL = ['7', 'Xeneize'], holes = (t: string, v: string) => t.replace(/\{\}/g, v);
/** Palabras que solo están en español: si quedan, falta traducir. */
const LEFT = /[¿ñ]|(?<![\p{L}’'])(el|los|las|del|que|con|para|por|una|uno|tu|tus|sus|más|año|está|son|hay|sin|desde|hasta|cuando|donde|partido|partidos|fecha|fechas|jugadores|equipo|equipos|torneo|temporada|elegí|podés|tenés|jugás)(?![\p{L}])/iu;
/** Nombres que quedan como son. */
const NAMES = /Torneo del Interior( [AB])?|Tafí del Valle|Las Leonas|Los Leones|Los Teros|Los Ceibos|Unión del Norte|Barrio Jardín|San Telmo del Sur|Club del Puerto|Los Horneros|El Molino|La Loma|Halcones del Sur|Titanes del Plata|Vientos del Sur|Toros del Litoral|Transportes del Litoral|Aguas del Valle|Molinos del Sur|Lácteos El Ombú|Mar del Plata|El Rugby Championship|Costa Oriental/g;
const spanish = (t: string) => LEFT.test(t.replace(NAMES, ''));
const fine = (t: string) => FILL.some((v) => !spanish(tr(holes(t, v))));
/** Lo que viene en pedazos se traduce como en la pantalla: junto si se puede, y si no, cada pedazo por su lado. Un hueco pegado a una mayúscula es una oración optativa. */
const together = (t: string) => FILL.some((v) => { const r = junto(holes(t.replace(/^\{\}(?=\p{Lu})/u, ''), v)); return r !== null && !spanish(r); });

interface Text { at: string; whole: string; bits?: string[] }
/** Los textos que se ven: lo escrito entre etiquetas, leído junto, y las cadenas con mayúscula, tilde o espacios. */
function texts(file: string): Text[] {
    const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), out: Text[] = [];
    const say = (n: ts.Node, whole: string, bits?: string[]) => { if (/\p{L}{3}/u.test(whole)) out.push({ at: `${file}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}`, whole, bits }); };
    const visit = (n: ts.Node) => {
        if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || (ts.isCallExpression(n) && /^console|(querySelector|closest|matches|matchMedia|getItem|setItem|removeItem|addEventListener|RegExp|hashSeed)$/.test(n.expression.getText()))) return;
        if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
            let bits: string[] = [], run = ''; const end = () => { if (bits.length) say(n, run.trim(), bits); bits = []; run = ''; };
            for (const c of n.children) {
                if (ts.isJsxText(c)) { const t = c.text.replace(/\s*\n\s*/g, ''); if (t) { run += t; if (/\p{L}/u.test(t)) bits.push(t.trim()); } }
                else if (ts.isJsxExpression(c)) { if (c.expression) run += '{}'; } else end();
            }
            end();
        }
        const t = ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map((q) => `{}${q.literal.text}`).join('') : null;
        if (t !== null && / /.test(t.trim()) && /^[\s.,·(+−]*[\p{Lu}¿{]|[áéíóúñ]/u.test(t) && !/[=;[\]<>]|^M\d|\bpx\b|\{\}:\{\}/.test(t)) say(n, t.trim());
        ts.forEachChild(n, visit);
    };
    visit(src); return out;
}

test('todo lo que se lee en pantalla tiene su versión en inglés', () => {
    const l = [APP, LIB].flatMap(files).flatMap(texts); assert.ok(l.length > 2500, `solo ${l.length} textos`);
    const bad = l.filter((q) => LEFT.test(q.whole) && !(q.bits ? together(q.whole) || q.bits.every(fine) : fine(q.whole))); assert.deepEqual([...new Set(bad.map((q) => `${q.at} ${q.whole}`))], []);
});
test('los torneos vintage y las épocas están en inglés, enteros', () => {
    const l = new Set([...VINTAGE.flatMap((v) => [v.how, `${v.name} ${v.year}`, ...(v.shape.zones ?? []).map((z) => z.name), ...(v.shape.cups ?? []).map((q) => q.name), ...(v.shape.names ?? [])]), ...Object.values(FAMILY), ...Object.values(ERAS).flat().flatMap((e) => [e.name, e.how, ...(e.conf?.names ?? [])]), ...SEVENS.flatMap((q) => [q.name, q.where])]);
    const kept = /^(Torneo del Interior|Atlanta|Champions Trophy|Super|Tri Nations|Rugby Championship|PRO14|Argentina|Australia|Seven$|Buenos Aires|Córdoba|Litoral|General Roca|Europa|Final$)/;
    assert.deepEqual([...l].filter((t) => !kept.test(t) && (tr(t) === t || (!/^Final$/.test(t) && spanish(tr(t))) || /(?<![\p{L}])(y|una?|con|de|la|sin|van|dos)(?![\p{L}])/iu.test(tr(t).replace(/Mar del Plata|La Haya|Tafí del Valle/g, '')))).map((t) => `${t} => ${tr(t)}`), []);
});
test('cada hueco del español está en el inglés', () => {
    const of = (t: string, re: RegExp) => [...new Set([...t.matchAll(re)].map((m) => m[1]))].sort().join();
    const odd = Object.entries(EN).filter(([es, en]) => !en.trim() || of(en, /\{(\d|[a-z]\w*?)o?\}/g) !== of(es, /\{(\w+?)#?\}/g)).map(([es]) => es);
    // En estos dos el primer hueco es la ene del plural, que en inglés no va.
    assert.deepEqual(odd, ['Te falta{0} {1}', 'Te sobra{0} {1}']);
});
test('los textos con huecos, los puestos y los que vienen juntos', () => {
    assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 102].map(nth), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '102nd']);
    assert.equal(tr('Una división más, debajo de Quinta.'), 'One more division, below Quinta.');
    assert.match(tr('Drop cantado. M. Gómez se para atrás para patear'), /^Drop goal called\. M\. Gómez drops back/);
    assert.equal(tr('Newman'), 'Newman'); assert.equal(tr('1.250'), '1,250');
});
