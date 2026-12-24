/**
 * Los planteles reales de Top 14, Premiership, URC y las selecciones, para `squads.generated.ts`.
 *   node scripts/primera/planteles-mundo.mjs <carpeta con squads.json y people.json>
 * Los nombres, puestos, nacimientos y partidos salen de las páginas de Wikipedia de cada equipo (diciembre de 2026).
 * La valoración es una estimación: el nivel de la selección o del club, movido por los partidos con su selección y la edad.
 * Después van `iniciales.mjs` y `ranking-selecciones.mjs`, que pone el nivel de las selecciones según World Rugby.
 */
import fs from 'node:fs'; import path from 'node:path';
import { CLUBS } from '../../src/features/primera/data/model.ts'; import { known } from '../../src/features/primera/data/names.ts'; import { SRA_SQUADS } from '../../src/features/primera/data/sra2027.ts';
const DIR = process.argv[2], { clubs, nats } = JSON.parse(fs.readFileSync(path.join(DIR, 'squads.json'), 'utf8')), people = JSON.parse(fs.readFileSync(path.join(DIR, 'people.json'), 'utf8'));
const ID = { 'Stade Toulousain': 'stade-toulousain', 'USA Perpignan': 'usa-perpignan', 'Stade Français Paris': 'stade-francais', 'Aviron Bayonnais': 'aviron-bayonnais', 'Castres Olympique': 'castres-olympique', 'ASM Clermont Auvergne': 'asm-clermont', 'Montpellier Hérault Rugby': 'montpellier', 'Section Paloise': 'section-paloise', 'RC Toulon': 'rc-toulon', 'Racing 92': 'racing-92', 'Stade Rochelais': 'stade-rochelais', 'Union Bordeaux Bègles': 'union-bordeaux-begles', 'Lyon OU Rugby': 'lou-rugby', 'Rugby Club Vannes': 'rc-vannes', 'Leicester Tigers': 'leicester-tigers', 'Bath Rugby': 'bath', 'Newcastle Red Bulls': 'newcastle-red-bulls', 'Northampton Saints': 'northampton-saints', 'Saracens F.C.': 'saracens', 'Bulls (rugby union)': 'bulls', 'Sharks (rugby union)': 'sharks', 'Lions (United Rugby Championship)': 'lions', Stormers: 'stormers', 'Ospreys (rugby union)': 'ospreys', 'Cardiff Rugby': 'cardiff-rugby', Scarlets: 'scarlets', 'Dragons RFC': 'dragons', 'Gloucester Rugby': 'gloucester', 'Harlequin F.C.': 'harlequins', 'Edinburgh Rugby': 'edinburgh-rugby', 'Glasgow Warriors': 'glasgow-warriors', 'Ulster Rugby': 'ulster', 'Connacht Rugby': 'connacht', 'Munster Rugby': 'munster', 'Leinster Rugby': 'leinster', 'Bristol Bears': 'bristol-bears', 'Benetton Rugby': 'benetton-treviso', 'Sale Sharks': 'sale-sharks', 'Exeter Chiefs': 'exeter-chiefs', 'Zebre Parma': 'zebre-parma' };
const LAND = { Paraguay: 'par', 'New Zealand': 'nzl', 'South Africa': 'rsa', Georgia: 'geo', Australia: 'aus', England: 'eng', Scotland: 'sco', Japan: 'jpn', Wales: 'wal', Argentina: 'arg', Ireland: 'irl', France: 'fra', Italy: 'ita', Samoa: 'sam', Fiji: 'fij', Tonga: 'tga', 'United States': 'usa', Uruguay: 'uru', Spain: 'esp', Portugal: 'por', Chile: 'chi', Namibia: 'nam', Romania: 'rou', Canada: 'can', Zimbabwe: 'zim', Netherlands: 'ned', 'Hong Kong': 'hkg', Germany: 'ger', Brazil: 'bra', Belgium: 'bel', Switzerland: 'sui', Algeria: 'alg', 'United Arab Emirates': 'uae' };
const CODE = { IRE: 'IRL', TON: 'TGA', TGA: 'TGA', ROM: 'ROU', ENGLAND: 'ENG', SUI: 'SUI', HK: 'HKG' }, code = (c) => { const q = CODE[(c ?? '').toUpperCase()] ?? (c ?? '').toUpperCase(); return known(q) ? q : ''; };
/** Los que marcan diferencia más allá de los partidos jugados. Criterio propio, se edita acá. */
const STARS = new Set('Antoine Dupont,Louis Bielle-Biarrey,Thomas Ramos,Romain Ntamack,Damian Penaud,Emmanuel Meafou,Eben Etzebeth,Pieter-Steph du Toit,Malcolm Marx,Cheslin Kolbe,Sacha Feinberg-Mngomezulu,Damian Willemse,Ox Nché,Damian de Allende,Jesse Kriel,Siya Kolisi,Ardie Savea,Will Jordan,Beauden Barrett,Scott Barrett,Cam Roigard,Damian McKenzie,Wallace Sititi,Caelan Doris,Dan Sheehan,Tadhg Beirne,Jamison Gibson-Park,James Ryan,Bundee Aki,Garry Ringrose,Joe McCarthy,Maro Itoje,Henry Pollock,Fin Smith,Ellis Genge,Ben Earl,Tommy Freeman,Immanuel Feyi-Waboso,Finn Russell,Sione Tuipulotu,Huw Jones,Duhan van der Merwe,Blair Kinghorn,Darcy Graham,Tommaso Menoncello,Ange Capuozzo,Michele Lamaro,Joseph-Aukuso Sua’ali’i,Rob Valetini,Fraser McReight,Will Skelton,Angus Bell,Juan Martín González,Santiago Carreras,Julián Montoya,Pablo Matera,Marcos Kremer,Juan Cruz Mallía,Mateo Carreras,Bautista Delguy,Jac Morgan,Semi Radradra,Josua Tuisova,Levani Botia,Davit Niniashvili,Matt Fagerson,Rodrigo Isgró'.split(','));
const NEED = { PI: 2, HO: 1, SL: 2, TL: 3, MS: 1, AP: 1, CE: 2, WI: 2, FB: 1 }, FULL = { PI: 4, HO: 2, SL: 3, TL: 4, MS: 2, AP: 2, CE: 3, WI: 2, FB: 1 }, CAP = { club: { PI: 6, HO: 3, SL: 5, TL: 7, MS: 3, AP: 3, CE: 5, WI: 4, FB: 2 }, nat: { PI: 7, HO: 4, SL: 5, TL: 7, MS: 3, AP: 3, CE: 5, WI: 5, FB: 2 } };
const NEAR = { FB: ['WI', 'AP', 'CE'], WI: ['FB', 'CE'], CE: ['WI', 'FB'], AP: ['FB', 'CE', 'MS'], MS: ['AP'], SL: ['TL'], TL: ['SL'], HO: ['PI', 'TL'], PI: ['HO', 'SL'] };
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''), tidy = (s) => s.replace(/'/g, '’').replace(/\s+/g, ' ').replace(/[/,|]/g, ' ').trim();
const MONTH = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'], NOW = Date.UTC(2027, 1, 1), ageOf = (iso) => { const t = Date.parse(iso); if (Number.isNaN(t)) return null; const a = Math.floor((NOW - t) / 31557600000); return a >= 17 && a <= 41 ? a : null; };
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, between = (s, a, b) => a + (hash(s) % (b - a + 1));
/** Lo que dice la ficha: nacimiento, partidos con una selección mayor, puntos, y cómo se parte el apellido. */
function bio(key) {
    const o = people[key]; if (!o?.c) return null;
    const c = o.c.replace(/<!--[\s\S]*?-->/g, ''); let born = null, m = /\{\{\s*birth[ -]date(?: and age)?2?\s*\|([^}]*)\}\}/i.exec(c);
    if (m) { const n = m[1].split('|').filter((q) => /^\s*\d+\s*$/.test(q)).map(Number); if (n.length >= 3) born = `${n[0]}-${String(n[1]).padStart(2, '0')}-${String(n[2]).padStart(2, '0')}`; }
    m = !born && (/\{\{\s*[Dd]ate de naissance[^|}]*\|([^}]*)\}\}/.exec(c) ?? /date de naissance\s*=\s*\{\{\s*[Dd]ate[^|}]*\|([^}]*)\}\}/.exec(c)); if (m) { const n = m[1].split('|').map((q) => q.trim()), k = MONTH.indexOf(plain(n[1] ?? '')), mo = k >= 0 ? k + 1 : Number(n[1]); if (Number(n[2]) > 1970 && mo) born = `${n[2]}-${String(mo).padStart(2, '0')}-${String(parseInt(n[0])).padStart(2, '0')}`; }
    let caps = 0; for (const q of c.matchAll(/\|\s*rep_?team(\d+)\s*=\s*([^\n]*)/gi)) { const team = q[2].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1'); if (/\b(?:[UA]|under)[- ]?\d|under|\bA\b|XV|sevens|7s|maori|barbarians|select|school|universit|saxons|emerging|wolfhounds|lions|junior|youth|pacific/i.test(team)) continue; const n = new RegExp(`\\|\\s*rep_?(?:caps|apps)${q[1]}\\s*=\\s*(\\d+)`, 'i').exec(c); caps = Math.max(caps, n ? Number(n[1]) : 0); }
    let points = 0; for (const q of c.matchAll(/\|\s*(?:rep_|super_)?points\d*\s*=\s*\(?([\d,]+)/gi)) points = Math.max(points, Number(q[1].replace(/,/g, '')));
    return { born, caps, points, sort: o.sort };
}
const kicks = (pos, b) => pos === 'AP' || ['MS', 'FB', 'CE'].includes(pos) && (b?.points ?? 0) >= 350;
/** Dónde termina el nombre y empieza el apellido. */
function split(n, sort) {
    const w = n.split(' '); if (w.length < 2) return [w[0], w[0]];
    if (sort?.includes(',')) { const want = plain(sort.split(',')[0]); for (let i = 1; i < w.length; i++) if (plain(w.slice(i).join('')) === want) return [w.slice(0, i).join(' '), w.slice(i).join(' ')]; }
    const i = w.findIndex((q, k) => k > 0 && /^(de|du|van|von|der|le|la|di|da|del|dos|ten)$/i.test(q)); return i > 0 ? [w.slice(0, i).join(' '), w.slice(i).join(' ')] : [w[0], w.slice(1).join(' ')];
}
const base = new Map(CLUBS.rugby.map((c) => [c.id, c.level])), OLD = JSON.parse(fs.existsSync('scripts/primera/fuente/niveles-antes.json') ? fs.readFileSync('scripts/primera/fuente/niveles-antes.json', 'utf8') : 'null') ?? Object.fromEntries(Object.values(ID).map((k) => [`club-${k}`, base.get(`club-${k}`)]));
fs.writeFileSync('scripts/primera/fuente/niveles-antes.json', JSON.stringify(OLD));
const top = (l, need) => Object.entries(need).flatMap(([p, n]) => l.filter((q) => q.pos === p).sort((a, b) => b.r - a.r).slice(0, n)), avg = (l) => l.reduce((s, q) => s + q.r, 0) / l.length;
/** Nadie queda sin gente en un puesto: si falta, pasa alguien que puede cubrirlo. */
function cover(l, need) { for (const [p, n] of Object.entries(need)) while (l.filter((q) => q.pos === p).length < n) { const from = NEAR[p].map((k) => l.filter((q) => q.pos === k).sort((a, b) => b.r - a.r)).find((q) => q.length > need[q[0]?.pos]); if (!from) return `${p} corto`; const q = from[need[from[0].pos]]; q.pos = p; q.r -= 1; } return ''; }
const row = (l, home, cap) => Object.keys(NEED).map((p) => l.filter((q) => q.pos === p).sort((a, b) => (a.x ?? 0) - (b.x ?? 0) || b.r - a.r).slice(0, cap[p]).map((q) => { const de = /^(.+?) ((?:de|del)(?: la| los)?)$/i.exec(q.first); return de ? { ...q, first: de[1], last: `${de[2]} ${q.last}` } : q; }).map((q) => [tidy(q.first), tidy(q.last), Math.round(Math.min(97, q.r)), q.age, q.tag ?? '', q.from && q.from !== home ? q.from : ''].join('/').replace(/\/+$/, '')).join(',')).join(';');
/** Los del Super Rugby Américas ya tienen su número: es el mismo en la selección. */
const SRA = new Map(Object.values(SRA_SQUADS).flatMap((s) => Object.values(s).flat()).map((p) => [plain(p.first + p.last), p]));
const natL = {}, one = new Map(), outN = {}, outC = {}, LV = {}, warn = [];
/** Paraguay no tiene lista publicada: va el equipo del 29/8/2026. */
const PAR = 'PI José/Mazacotte,HO Agustín/Benítez,PI Luis Enrique/Quinteros Caballero,SL Yair/Kacerosky,SL Juan Martín/Sebriano,TL Francisco/Bareiro,TL Ariel/Núñez,TL Leonardo/Segovia,MS Diego Facundo/Miño,AP Thomás/Guzmán,WI Juan/González,CE Ramiro/Amarilla,CE Gianfranco/Parodi,WI Arturo/López,FB Joaquín/Mussi,PI Jordi/Chávez,HO Sebastián/Ortíz,PI Marcello/Fretes Laterra,SL Emanuel/Cáceres,TL Carlos/Martins,MS Thiago/Fernández Bedoya,AP Patricio/Cabrera,CE Facundo/Paiva';
nats.Paraguay = PAR.split(',').map((q, i) => ({ pos: q.slice(0, 2), first: q.slice(3).split('/')[0], last: q.split('/')[1], caps: i < 15 ? 12 : 3 }));
for (const [title, l] of Object.entries(nats)) {
    if (title === 'Paraguay') for (const p of l) p.club = ''; const land = Object.keys(LAND).find((k) => title.startsWith(k)); if (!land) { warn.push(`sin país: ${title}`); continue; }
    const id = `nat-${LAND[land]}`, L = base.get(id); if (!L) { warn.push(`sin equipo: ${id}`); continue; }
    for (const p of l) {
        const two = /^(\S+) (Rodríguez|Arcos|Álvarez|Sánchez|Bonnard)$/.exec(p.first); if (two) { p.first = two[1]; p.last = `${two[2]} ${p.last}`; }
        const de = /^(.+?) ((?:de|del)(?: la| los)?)$/i.exec(p.first); if (de) { p.first = de[1]; p.last = `${de[2]} ${p.last}`; }
        const sra = SRA.get(plain(p.first + p.last)); if (sra) { p.first = sra.first; p.last = sra.last; p.age = sra.age; p.fix = sra.ovr; } p.age = ageOf(p.born ?? '') ?? sra?.age ?? between(p.first + p.last, 20, 28); const cl = OLD[`club-${ID[p.club] ?? ID[Object.keys(ID).find((k) => p.club && k.startsWith(p.club.replace(/ \(.*/, '')))]}`];
        p.star = STARS.has(tidy(`${p.first} ${p.last}`)); p.r = 4 * Math.sqrt(Math.min(1, p.caps / 60)) + (p.star ? 2.5 : 0) + (cl ? Math.min(2, Math.max(-1, (cl - 80) / 6)) : 0) - Math.max(0, p.age - 34);
        const b = bio(`en:${p.art}`); p.tag = kicks(p.pos, b) ? 'k' : p.age <= 21 ? 'j' : p.pos === 'WI' && p.star ? 't' : '';
    }
    l.short = cover(l, FULL);
    for (const p of l) p.v = p.r; let by = 0; for (let k = 0; k < 40; k++) { const m = l.reduce((s, p) => s + p.v, 0) / l.length; for (const p of l) p.r = p.fix ?? L + by + (p.v - m) * 1.15; by += L - avg(top(l, NEED)); }
    for (const p of l) { one.set(plain(p.first + p.last), { ...p, land: LAND[land].toUpperCase() }); }
    natL[id] = l;
}
for (const [title, raw] of Object.entries(clubs)) {
    const id = `club-${ID[title]}`, L = Math.round(80 + (OLD[id] - 80) * 0.6); if (!L) { warn.push(`sin club: ${title}`); continue; }
    const seen = new Set(), l = [];
    for (const q of raw) {
        const ill = /\{\{\s*ill\s*\|?\s*([^|}]+)/i.exec(q.n); if (ill) q.n = ill[1].trim();
        const b = q.art ? bio(`${q.lang}:${q.art}`) : null, n = one.get(plain(q.n)), wrong = b?.born && ageOf(b.born) === null, [first, last] = n ? [n.first, n.last] : split(q.n, b?.sort), key = plain(first + last); if (seen.has(key)) continue; seen.add(key);
        const land = code(q.c), academy = q.b > 0, age = n?.age ?? ageOf(b?.born ?? '') ?? (q.u20 || academy ? between(q.n, 18, 21) : q.art ? between(q.n, 23, 29) : between(q.n, 20, 23)), caps = wrong ? 0 : b?.caps ?? 0, real = !!(n?.born || b?.born);
        const mine = L - 5 + (age >= 24 && age <= 32 ? 1.5 : age <= 20 ? -3 : 0) + (q.art && !academy ? 1 : -1.5) + (academy ? -3 : 0) - Math.max(0, age - 34);
        const N = base.get(`nat-${land.toLowerCase()}`), cap = caps || (q.cap ? 3 : 0), intl = cap && N ? N - 9 + 10 * Math.sqrt(Math.min(1, cap / 60)) + (STARS.has(tidy(q.n)) ? 3 : 0) - Math.max(0, age - 33) : 0;
        l.push({ first, last, age, real, pos: q.pos === 'B3' ? (l.filter((k) => k.pos === 'FB').length < l.filter((k) => k.pos === 'WI').length / 2 ? 'FB' : 'WI') : q.pos, from: land, b: q.b, r: n ? Math.max(n.r, L - 5) : Math.max(mine, intl), tag: n?.tag ?? (kicks(q.pos, b) ? 'k' : age <= 21 && cap ? 'j' : '') });
    }
    // El primer plantel manda: los juveniles solo entran donde falta gente.
    for (const p of Object.keys(NEED)) while (l.filter((q) => q.pos === p && !q.b).length + l.filter((q) => q.pos === p && q.b).length > CAP.club[p] && l.some((q) => q.pos === p && q.b)) l.splice(l.findIndex((q) => q.pos === p && q.b), 1);
    const c = cover(l, FULL); if (c) warn.push(`${id}: ${c}`);
    for (const p of l) { const n = natL[`nat-${p.from.toLowerCase()}`]; if (n && !p.b && !n.some((k) => plain(k.first + k.last) === plain(p.first + p.last))) n.push({ ...p, from: '', x: 1 }); }
    LV[id] = Math.round(avg(top(l, NEED))); outC[id] = row(l, '', CAP.club); console.log(id.padEnd(30), OLD[id], '→', LV[id], `${l.length} jugadores, ${l.filter((q) => q.real).length} con nacimiento`);
}
// Detrás de la última lista van los que juegan afuera o en el Super Rugby Américas: la gente a la que se puede convocar.
const HOME = { 'club-selknam': 'chi', 'club-penarol-rugby': 'uru', /* En Yacaré hay varios argentinos: no se sabe quién puede jugar para Paraguay. */ 'club-yacare-xv': '' };
for (const [id, s] of Object.entries(SRA_SQUADS)) { const n = natL[`nat-${HOME[id] ?? 'arg'}`]; if (n) for (const [pos, k] of Object.entries(s)) for (const p of k) if (!n.some((e) => plain(e.first + e.last) === plain(p.first + p.last))) n.push({ ...p, pos, r: p.ovr, x: 1 }); }
for (const [id, l] of Object.entries(natL)) { outN[id] = row(l, id.slice(4).toUpperCase(), CAP.nat); LV[id] = base.get(id); if (l.short) warn.push(`${id}: ${l.short}`); }
const q = (o) => Object.entries(o).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `    '${k}': ${typeof v === 'number' ? v : `'${v}'`},\n`).join('');
fs.writeFileSync('src/features/primera/data/squads.generated.ts', `// ARCHIVO GENERADO por scripts/primera/planteles-mundo.mjs — no editar a mano.\n// Fuente de nombres, puestos, nacimientos y partidos: Wikipedia (CC BY-SA 4.0), diciembre de 2026. Las valoraciones son una estimación propia.\n// Por equipo, los puestos en orden (PI HO SL TL MS AP CE WI FB) separados por punto y coma: nombre/apellido/valoración/edad/marca/país si es de afuera.\nexport const WORLD_LEVELS: Record<string, number> = {\n${q(LV)}};\nexport const WORLD_SQUADS: Record<string, string> = {\n${q({ ...outC, ...outN })}};\n`);
console.log(warn.join('\n') || 'sin avisos', Object.keys(outC).length, 'clubes', Object.keys(outN).length, 'selecciones');
