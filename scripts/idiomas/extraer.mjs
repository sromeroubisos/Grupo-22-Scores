/**
 * Saca del código los textos en español que ve el público.
 *
 * Arranca en las pantallas públicas y sigue sus imports, así que no lista textos del panel de
 * administración ni de archivos que nadie usa. Uso:
 *
 *   node scripts/idiomas/extraer.mjs            resumen por zona
 *   node scripts/idiomas/extraer.mjs --faltan   lo que todavía no tiene traducción
 *   node scripts/idiomas/extraer.mjs --json X   todo, en un archivo
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const RAIZ = process.cwd();
const APP = path.join(RAIZ, 'src/app');
// Sin capa de idioma: paneles de gestión, transmisión, y los juegos que ya traen la suya.
const FUERA = /^(admin|club-admin|api|overlay|auth\/callback)(\/|$)/;
const JUEGOS_PROPIOS = /^juegos\/minijuegos\/(rugby-seven|carrera-rugby|hockey-argento|primera-rugby|primera-hockey)(\/|$)/;
const NO_SEGUIR = /[\\/](components[\\/]admin|lib[\\/]integrations|lib[\\/]supabase|lib[\\/]debug|scripts)[\\/]|\.generated\.|\.test\./;

function listar(dir, salida = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) listar(p, salida);
        else if (/^(page|layout|not-found|error|loading)\.tsx$/.test(e.name)) salida.push(p);
    }
    return salida;
}

function resolver(desde, spec) {
    const base = spec.startsWith('@/') ? path.join(RAIZ, 'src', spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(desde), spec) : null;
    if (!base) return null;
    for (const c of [base, `${base}.tsx`, `${base}.ts`, path.join(base, 'index.tsx'), path.join(base, 'index.ts')]) {
        if (/\.tsx?$/.test(c) && fs.existsSync(c) && fs.statSync(c).isFile()) return c;
    }
    return null;
}

const ATTR_NO = /^(className|class|href|src|id|key|type|role|name|style|d|viewBox|fill|stroke.*|xmlns|points|transform|target|rel|method|variant|size|color|htmlFor|autoComplete|inputMode|as|icon|lang|data-.*|aria-(hidden|current|controls|labelledby|describedby|live|haspopup|pressed|selected|expanded)|sport.*|slug|testId|loading|decoding|fetchPriority|crossOrigin|media|sizes|srcSet|value|defaultValue|accept|pattern|rows|cols)$/;
const LLAMADA_NO = /^(fetch|require|select|eq|neq|in|or|order|from|rpc|log|warn|error|info|debug|test|match|startsWith|endsWith|includes|indexOf|split|join|replace|replaceAll|getItem|setItem|removeItem|querySelector|querySelectorAll|getElementById|addEventListener|removeEventListener|dispatchEvent|createElement|getAttribute|setAttribute|toLocaleDateString|toLocaleTimeString|toLocaleString|localeCompare|DateTimeFormat|NumberFormat|trackEvent|track|has|get|set|delete|append|measureAsync|logRefreshFlow|logRefreshLoop|closest|matches|push|prefetch|getContext|URL|RegExp|useState|cache|unstable_cache|revalidateTag|revalidatePath|cx|clsx)$/;

/** ¿Parece un texto para leer, y no una clave, una ruta o una clase? */
export function pareceTexto(s) {
    const t = s.replace(/\{x\}/g, '').trim();
    if (t.length < 2 || !/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(t)) return false;
    if (/^(https?:|\/|#|\.|@|\$|--|data:|var\(|rgba?\(|M\d)/.test(t)) return false;
    if (/[{}<>=;]|=>|\\|::|__/.test(t)) return false;
    if (/^[a-z0-9]+([-_.:/][a-z0-9]+)+$/i.test(t)) return false;
    if (/^[a-z]+([A-Z][a-z]+)+$/.test(t)) return false;
    if (/^[a-z0-9_-]+$/.test(t) && !/[áéíóúñ]/.test(t)) return false;
    if (/^[A-Z0-9_]{2,}$/.test(t) && t.length > 5 && /_/.test(t)) return false;
    if (/^\d+(px|rem|em|vh|vw|%|s|ms)?( |$)/.test(t) && !/[a-z]{4}/i.test(t.replace(/^\S+/, ''))) return false;
    if (/\b(solid|ease|repeat|minmax|translate|cubic-bezier|px|rem|sans-serif|monospace)\b/.test(t) && !/[áéíóúñ]/.test(t)) return false;
    return true;
}
export const normal = (s) => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function textosDe(archivo) {
    const sf = ts.createSourceFile(archivo, fs.readFileSync(archivo, 'utf8'), ts.ScriptTarget.Latest, true, archivo.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const textos = new Map(); const imports = [];
    const poner = (crudo, via) => { const s = normal(crudo); if (pareceTexto(s) && !textos.has(s)) textos.set(s, via); };
    const visitar = (n, enJsx) => {
        if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n))) {
            if (n.moduleSpecifier && !n.importClause?.isTypeOnly) imports.push(n.moduleSpecifier.text);
            return;
        }
        if (ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
        if (ts.isJsxText(n)) { poner(n.text, 'jsx'); return; }
        if (ts.isJsxAttribute(n)) {
            const a = n.name.getText(sf);
            if (ATTR_NO.test(a)) { if (n.initializer && ts.isJsxExpression(n.initializer) && !/^(className|style|href|src|key|id|d)$/.test(a)) return; return; }
            if (n.initializer && ts.isStringLiteral(n.initializer)) { poner(n.initializer.text, 'attr'); return; }
        }
        if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) { imports.push(n.arguments[0].text); return; }
        if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
            const f = ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : n.expression.getText(sf);
            visitar(n.expression, false);
            for (const arg of n.arguments ?? []) {
                if (LLAMADA_NO.test(f) && (ts.isStringLiteralLike(arg) || ts.isTemplateExpression(arg))) continue;
                visitar(arg, false);
            }
            return;
        }
        if (ts.isBinaryExpression(n) && /^(===|!==|==|!=)$/.test(n.operatorToken.getText(sf))) { for (const l of [n.left, n.right]) if (!ts.isStringLiteralLike(l)) visitar(l, false); return; }
        if (ts.isCaseClause(n)) { n.statements.forEach((x) => visitar(x, false)); return; }
        if (ts.isElementAccessExpression(n)) { visitar(n.expression, false); return; }
        if (ts.isPropertyAssignment(n)) {
            const k = n.name.getText(sf).replace(/['"]/g, '');
            if (/^(className|href|src|path|url|color|bg|background|gradient|icon|slug|id|key|type|kind|font.*|border.*|transition|animation|boxShadow|transform|grid.*|display|position|method|credentials|cache|locale|timeZone)$/.test(k) && ts.isStringLiteralLike(n.initializer)) return;
            visitar(n.initializer, false); return;
        }
        if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) { poner(n.text, enJsx ? 'jsx' : 'str'); return; }
        if (ts.isTemplateExpression(n)) {
            poner(n.head.text + n.templateSpans.map((s) => `{x}${s.literal.text}`).join(''), 'tpl');
            n.templateSpans.forEach((s) => visitar(s.expression, false)); return;
        }
        ts.forEachChild(n, (c) => visitar(c, enJsx || ts.isJsxExpression(n)));
    };
    visitar(sf, false);
    return { textos, imports };
}

export function recorrer({ juegos = false } = {}) {
    const todo = new Map(); const visto = new Set(); const porArchivo = {};
    const cola = listar(APP).filter((p) => { const r = path.relative(APP, p).replace(/\\/g, '/'); return !FUERA.test(r) && !JUEGOS_PROPIOS.test(r) && (juegos || !/^juegos\/minijuegos\/./.test(r) || /^juegos\/minijuegos\/page/.test(r)); });
    while (cola.length) {
        const a = cola.pop(); if (visto.has(a) || NO_SEGUIR.test(a)) continue; visto.add(a);
        const { textos, imports } = textosDe(a);
        const rel = path.relative(RAIZ, a).replace(/\\/g, '/'); porArchivo[rel] = textos.size;
        for (const [s, via] of textos) { if (!todo.has(s)) todo.set(s, { via, en: [] }); todo.get(s).en.push(rel); }
        for (const i of imports) { const r = resolver(a, i); if (r) cola.push(r); }
    }
    return { todo, porArchivo };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
    const { todo, porArchivo } = recorrer({ juegos: process.argv.includes('--juegos') });
    const i = process.argv.indexOf('--json');
    if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify([...todo].map(([s, v]) => ({ s, via: v.via, en: v.en })), null, 0));
    const zonas = {}; for (const [a, n] of Object.entries(porArchivo)) { const z = a.split('/').slice(1, 3).join('/'); zonas[z] = (zonas[z] ?? 0) + n; }
    console.log('archivos', Object.keys(porArchivo).length, '| textos distintos', todo.size, '| letras', [...todo.keys()].reduce((x, s) => x + s.length, 0));
    console.log(Object.entries(zonas).sort((a, b) => b[1] - a[1]).slice(0, 45).map(([z, n]) => `${n} ${z}`).join('\n'));
    console.log(Object.entries(porArchivo).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([z, n]) => `   ${n} ${z}`).join('\n'));
}
