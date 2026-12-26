/*
 * Los planteles de los torneos de época. Entran tres archivos armados con lo que publica Wikipedia, que no se guardan en
 * el repositorio: `vint.json` (qué equipos juega cada torneo y con qué nivel), `crudo.json` (las listas de los torneos que
 * tienen una), y `carr.json` y `fichas.json` (puesto, nacimiento y carrera de cada uno). De ahí solo salen datos: inicial,
 * apellido, puesto, edad y país.
 *   1. Con lista publicada, son los de la lista.
 *   2. Sin lista, los que por su carrera estaban ese año en ese club, en un club de esa unión o en esa selección.
 *   3. Las valoraciones son nuestras: alrededor del nivel del equipo, según partidos, edad y las leyendas del juego.
 * npx tsx scripts/primera/epoca.mts <carpeta> > src/features/primera/data/squads.epoca.generated.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { LEGENDS } from '../../src/features/primera/data/legends.ts';
import { findClub, type Pos } from '../../src/features/primera/data/model.ts';
import { countryOf } from '../../src/features/primera/data/names.ts';

const dir = process.argv[2], read = (f: string) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
type Span = [number, number | null];
type Job = [link: string, label: string, spans: Span[], games: number, type: string];
interface Life { by?: number; pos?: string; C?: Job[]; N?: Job[]; cur?: string }
interface Listed { /** Su artículo, si tiene uno. */ t: string | null; first?: string; last?: string; n?: string; pos: string; side?: string; age: number | null; caps: number; c?: boolean; /** El apellido va adelante. */ east?: boolean }
interface Cup { y: string; s: 'rugby' | 'hockey'; g: 'm' | 'f'; seven?: boolean; t: Record<string, [string, number]> }
const CUPS: Record<string, Cup> = read('vint.json'), LISTS: Record<string, Record<string, Listed[]>> = read('crudo.json'), LIVES: Record<string, Life> = read('carr.json');
const CARDS: Record<string, { pos?: string; b?: number[] | null }> = read('fichas.json');

/* ---------- los nombres de los clubes ---------- */
const memo = <T,>(f: (s: string) => T) => { const m = new Map<string, T>(); return (s: string): T => { const k = s ?? '', v = m.get(k); if (v !== undefined) return v; const n = f(k); m.set(k, n); return n; }; };
const plain = memo((s: string) => s.replace(/→/g, ' ').replace(/\{\{\s*(?:rut|ruicon|nrut7?|ru)\s*\|([^}|]*)[^}]*\}\}/gi, '$1').replace(/\[\[([^\]|]*)(\|[^\]]*)?\]\]/g, '$1').replace(/&nbsp;/g, ' ').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'`ʻ*]/g, ''));
const core = memo((s: string) => plain(s).replace(/\([^)]*\)/g, ' ').replace(/\b(rugby|football|union|club|atletico|asociacion|social|r\.?f\.?c\.?|f\.?c\.?|r\.?c\.?|de|del|la|el|los|las|the)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim());
/** Cómo figura cada uno cuando su nombre no alcanza: contra el nombre completo, y lo que no es. */
const AKA: Record<string, [RegExp, RegExp?]> = {
    'ar-san-isidro-club': [/^san isidro club|^sic$/], 'ar-casi': [/^club atletico (de )?san isidro|^casi$|^c\.a\. san isidro/], 'ar-cuba': [/universitario de buenos aires|^cuba$/],
    'ar-tucuman-rugby-club': [/^tucuman( rugby( club)?| rc)?$/], 'ar-universitario-de-tucuman': [/uni(versitario)?\b.*tucuman/], 'ar-tucuman-lawn-tennis': [/tucuman (lawn tennis|lt)/],
    'ar-atletico-del-rosario': [/^(club )?atletico del rosario|^plaza jewell|^rosario athletic/], 'ar-jockey-club-de-rosario': [/jockey club.*rosario/], 'ar-gimnasia-y-esgrima-de-rosario': [/gimnasia y esgrima.*rosario|^ger$/],
    'ar-belgrano-athletic': [/^belgrano( athletic( club)?| a\.? ?c\.?)?$/], 'ar-cordoba-athletic-club': [/^cordoba athletic/], 'ar-natacion-y-gimnasia': [/^natacion/], 'ar-lomas-athletic': [/^lomas( athletic( club)?)?$/],
    'ar-la-plata': [/^la plata( rugby( club)?| rc)?$/], 'ar-liceo-rugby-club': [/^liceo( rugby club| rc)?( \(mendoza\))?$/], 'ar-mendoza-rugby-club': [/^mendoza( rugby club| rc)?$/], 'ar-banco-nacion': [/banco (de la )?nacion/],
    'club-natal-sharks': [/^natal( sharks| rugby union)?$|^sharks( \(|$)|^kwazulu-natal$/], 'club-sharks': [/^(natal )?sharks( \(|$)/], 'club-reds': [/^queensland( reds| rugby union)?$|^reds$/], 'club-waratahs': [/^new south wales( waratahs| rugby union)?$|^(nsw )?waratahs$/],
    'club-free-state-cheetahs': [/^(free state |central )?cheetahs( \(|$)|^(orange )?free state( cheetahs)?$/], 'vint-transvaal': [/^transvaal|^(gauteng|golden) lions( |$)/, /xv/], 'vint-northern-transvaal': [/^northern transvaal|^blue bulls( |$)/, /xv/], 'club-western-province': [/^western province( |$)/, /hockey|league/],
    'club-bulls': [/^bulls( \(|$)|^blue bulls( |$)/, /xv/], 'club-stormers': [/^stormers|^western province( |$)/, /hockey|league/], 'club-cats': [/^cats( \(|$)|^lions\/cats/], 'club-lions': [/^lions( \(|$)|^golden lions( |$)/, /xv|british/],
    'club-blues': [/^(auckland )?blues( \(|$)/], 'club-stade-toulousain': [/^stade toulousain|^toulouse$|^toulousain$/], 'club-stade-francais': [/^stade francais/], 'club-castres-olympique': [/^castres/], 'club-union-bordeaux-begles': [/begles/], 'club-benetton-treviso': [/^benetton|^treviso/],
    'club-cardiff-rugby': [/^cardiff( rfc| r\.f\.c\.| blues| rugby)?$/], 'wa-swansea': [/^swansea( rfc)?$/], 'club-edinburgh-rugby': [/^edinburgh( rugby| gunners)?$/], 'club-scarlets': [/^(llanelli )?scarlets$|^llanelli( rfc)?$/], 'club-dragons': [/dragons( rfc)?$/, /catalans|st\.? george/], 'club-ospreys': [/ospreys/],
    'vint-leeds': [/^leeds (tykes|carnegie)|^yorkshire carnegie/], 'club-biarritz-olympique': [/^biarritz/], 'club-sale-sharks': [/^sale( sharks)?$/], 'club-leicester-tigers': [/^leicester( tigers)?$/], 'club-northampton-saints': [/^northampton( saints)?$/], 'club-su-agen': [/^(su |sporting union )?agen/], 'vint-borders': [/^(the )?border(s)?( reivers)?$/], 'vint-bourgoin': [/bourgoin/],
    'vint-wasps': [/^(london )?wasps( rfc)?$/], 'club-usa-perpignan': [/perpignan/], 'club-gloucester': [/^gloucester( rugby)?$/], 'it-calvisano': [/calvisano/], 'it-amatori-milano': [/milan/, /^ac /], 'vint-otago': [/^otago( |$)/, /hockey|country/], 'vint-auckland': [/^auckland( rugby( football)? union| rfu)?$/], 'vint-waikato': [/^waikato( |$)/, /hockey/], 'vint-north-harbour': [/^north harbour( |$)/],
};
/** Las uniones argentinas, por sus clubes: juegan los que ese año estaban en uno de ellos. */
const URBA = ['ar-san-isidro-club', 'ar-casi', 'ar-cuba', 'ar-club-newman', 'ar-belgrano-athletic', 'ar-la-plata', 'ar-asoc-alumni', 'ar-hindu-club', 'ar-san-cirano', 'ar-pueyrredon', 'ar-club-pucara', 'ar-olivos-r-c', 'ar-san-luis', 'ar-regatas-de-bella-vista', 'ar-los-tilos', 'ar-club-champagnat', 'ar-liceo-naval', 'ar-los-matreros', 'ar-banco-nacion', 'ar-curupayti', 'ar-san-fernando', 'ar-lomas-athletic', 'ar-manuel-belgrano', 'ar-atletico-del-rosario'];
const CORDOBA = ['ar-tala-rugby-club', 'ar-cordoba-athletic-club', 'ar-jockey-club-cordoba', 'ar-club-la-tablada', 'ar-club-palermo-bajo', 'ar-club-universitario-de-cordoba', 'ar-uru-cure-rugby-club'], ROSARIO = ['ar-duendes-r-c', 'ar-jockey-club-de-rosario', 'ar-gimnasia-y-esgrima-de-rosario', 'ar-old-resian-club', 'ar-universitario-de-rosario', 'ar-logaritmo-rugby-club'];
const TUCUMAN = ['ar-tucuman-rugby-club', 'ar-universitario-de-tucuman', 'ar-tucuman-lawn-tennis', 'ar-los-tarcos', 'ar-cardenales-r-c', 'ar-natacion-y-gimnasia', 'ar-huirapuca'], CUYO = ['ar-mendoza-rugby-club', 'ar-liceo-rugby-club', 'ar-los-tordos-rugby-club', 'ar-marista-rugby-club', 'ar-teque-r-c', 'ar-universitario-de-mendoza'], SALTA = ['ar-universitario-de-salta', 'ar-jockey-club-salta', 'ar-gimnasia-y-tiro', 'ar-tigres-r-c'];
const MDP = ['ar-mar-del-plata-club', 'ar-universitario-de-mar-del-plata', 'ar-ipr-sporting', 'ar-pueyrredon-de-mar-del-plata'], SANTAFE = ['ar-santa-fe-r-c', 'ar-crai', 'ar-universitario-de-santa-fe'], ENTRERIOS = ['ar-estudiantes-de-parana', 'ar-parana-rowing', 'ar-club-tilcara'], SANTIAGO = ['ar-santiago-lawn-tennis-club', 'ar-old-lions-r-c'];
const UNION: Record<string, string[]> = { 'vint-buenos-aires': URBA, 'vint-provincia': URBA, 'vint-cordoba': CORDOBA, 'vint-rosario': ROSARIO, 'vint-tucuman': TUCUMAN, 'vint-cuyo': CUYO, 'vint-salta': SALTA, 'vint-mar-del-plata': MDP, 'vint-santa-fe': SANTAFE, 'vint-entre-rios': ENTRERIOS, 'vint-santiago': SANTIAGO, 'vint-noa': [...TUCUMAN, ...SALTA, ...SANTIAGO], 'vint-centro': CORDOBA, 'vint-litoral': [...ROSARIO, ...SANTAFE, ...ENTRERIOS] };
/** Las selecciones, como figuran en las carreras. */
const LAND: Record<string, RegExp> = { arg: /^argentina/, aus: /^australia/, nzl: /^new zealand/, rsa: /^south africa/, sam: /^(western )?samoa/, uru: /^uruguay/, chi: /^chile/, par: /^paraguay/, ned: /^netherlands/, ger: /^(west )?germany/, ind: /^india/, bel: /^belgium/, esp: /^spain/, fra: /^france/, eng: /^england/, irl: /^ireland/, can: /^canada/, usa: /^united states/, jpn: /^japan/, kor: /^south korea/, chn: /^china/, pak: /^pakistan/, rus: /^russia/, mas: /^malaysia/, ita: /^italy/, pol: /^poland/, ken: /^kenya/, mex: /^mexico/, aut: /^austria/, sui: /^switzerland/, eng2: /^great britain/, wal: /^wales/, sco: /^scotland/, fij: /^fiji/, tga: /^tonga/, geo: /^georgia/, rou: /^romania/, nam: /^namibia/, zim: /^zimbabwe/, por: /^portugal/ };
const codeOf = (link: string) => Object.entries(LAND).find(([, q]) => q.test(plain(link)))?.[0].slice(0, 3).toUpperCase();
/** Solo la mayor: ni juveniles, ni seven, ni segundos equipos. */
const major = memo((link: string) => /national (rugby union|field hockey|hockey) team|national field hockey team/.test(plain(link)) && !/under|u-?\d|seven|women|\ba\b|xv|schoolboy|jaguars|saxons|maori|indoor|hockey5s/.test(plain(link).replace(/womens national field hockey/, 'field hockey')));
const senior = (j: Job) => major(j[0]);

/* ---------- la gente ---------- */
const ORDER: Record<string, Pos[]> = { rugby: ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'], hockey: ['AR', 'DF', 'VO', 'DL'] };
const LEAST: Record<string, Record<string, number>> = { rugby: { PI: 4, HO: 2, SL: 3, TL: 4, MS: 2, AP: 2, CE: 3, WI: 2, FB: 1 }, hockey: { AR: 2, DF: 6, VO: 4, DL: 4 } }, FIRST: Record<string, Record<string, number>> = { rugby: { PI: 2, HO: 1, SL: 2, TL: 3, MS: 1, AP: 1, CE: 2, WI: 2, FB: 1 }, hockey: { AR: 1, DF: 4, VO: 3, DL: 3 } };
const CODE: Record<string, Pos[]> = { PR: ['PI'], HK: ['HO'], LK: ['SL'], SR: ['SL'], FL: ['TL'], N8: ['TL'], BR: ['TL'], LF: ['TL'], SH: ['MS'], HB: ['MS'], FH: ['AP'], FF: ['AP'], SO: ['AP'], CE: ['CE'], WG: ['WI'], FB: ['FB'], GK: ['AR'], DF: ['DF'], MF: ['VO'], FW: ['DL'] };
/** Los puestos de una ficha escrita a mano, en el orden en que figuran. */
function places(text: string | undefined, sport: string): Pos[] {
    const t = plain((text ?? '').replace(/[–−]/g, '-')).replace(/<[^>]*>/g, ','), out: [number, Pos][] = [], put = (re: RegExp, p: Pos) => { const m = re.exec(t); if (m) out.push([m.index, p]); };
    if (sport === 'hockey') { put(/goalkeeper|\bgk\b/, 'AR'); put(/defen[cd]|full-?back|half-?back|sweeper/, 'DF'); put(/midfield|halfback/, 'VO'); put(/forward|striker|attack|wing/, 'DL'); return out.sort((a, b) => a[0] - b[0]).map((q) => q[1]); }
    put(/prop|\|pr\b/, 'PI'); put(/hooker|\|hk\b/, 'HO'); put(/\block\b|second[- ]row|\|(sr|lk)\b/, 'SL'); put(/flank|number (8|eight)|no\.? ?8|eighth|loose[- ]forward|back[- ]?row|wing[- ]forward|\|(lf|fl|n8|br)\b/, 'TL'); put(/scrum[- ]?half|\bhalf-?back|\|sh\b/, 'MS'); put(/fly[- ]?half|first five|out[- ]half|stand-?off|(?<!second )five-eighth|\|(so|fh)\b/, 'AP'); put(/cent(re|er)|second five|midfield/, 'CE'); if (/\|ce\b/.test(t)) put(/\|ce\b/, 'CE'); put(/wing(er)?(?![- ]forward)|three[- ]quarter|\|wg\b/, 'WI'); put(/full[- ]?back|\|fb\b/, 'FB'); if (/utility back/.test(t)) out.push([99, 'WI']);
    return [...new Set(out.sort((a, b) => a[0] - b[0]).map((q) => q[1]))];
}
const PILA = new Set('juan jose maria martin ignacio pablo carlos luis miguel agustin santiago tomas nicolas manuel diego facundo francisco ramiro rodrigo gonzalo felipe federico marcos matias lucas joaquin bautista cruz segundo antonio alberto eduardo enrique ricardo jorge raul hernan alejandro andres guillermo fernando mario rafael horacio gabriel esteban ines paz laura belen sol eugenia florencia noel'.split(' '));
/** Nombre y apellido de un título: los segundos nombres españoles se van. */
function split(title: string): [string, string] | null {
    const t = title.replace(/\s*\([^)]*\)/g, '').replace(/ (de la Paz|del Carmen|de los Ángeles)(?= )/, '').trim().split(/\s+/); if (t.length < 2) return null;
    let k = 1; while (k < t.length - 1 && PILA.has(plain(t[0])) && PILA.has(plain(t[k]))) k++;
    if (t.length > 2 && /^(jr\.?|sr\.?|ii+)$/i.test(t.at(-1)!)) t.pop();
    return [t[0], t.slice(k).join(' ')];
}
const full = new Map<string, [string, string]>(); for (const q of Object.values(LISTS)) for (const l of Object.values(q)) for (const p of l) if (p.t && p.first && p.last) full.set(p.t, [p.first, p.last]);
interface Man { title: string | null; /** Desde cuándo estaba ahí. */ since: number; first: string; last: string; age: number; pos: Pos[]; side?: string; caps: number; from?: string; known: boolean }
const homeOf = (q: Life | undefined, y: number) => { const l = (q?.N ?? []).filter((j) => j[4] === 'n' && senior(j)); const near = l.filter((j) => j[2].some(([a]) => a <= y + 6)); return codeOf((near.length ? near : l).sort((a, b) => b[3] - a[3])[0]?.[0] ?? ''); };
/** Los partidos que llevaba ese año: de toda la etapa, la parte que ya había jugado. */
const upTo = (j: Job, y: number) => j[2].reduce((v, [a, b]) => { const to = b ?? 2026; return y < a ? v : v + (j[3] / j[2].length) * Math.min(1, (y - a + 0.6) / (to - a + 1)); }, 0);
function man(title: string | null, y: number, sport: string, listed?: Listed): Man | null {
    const q = title ? LIVES[title] : undefined, card = title ? CARDS[title] : undefined, own = listed?.first && listed.last ? [listed.first, listed.last] : (title ? full.get(title) : undefined) ?? split(listed?.n ?? title ?? ''), name = own && [...own]; if (!name) return null;
    if (listed?.east) name.reverse();
    const born = q?.by ?? card?.b?.[0], pos = [...(listed?.pos ? CODE[listed.pos] ?? [] : []), ...places(q?.pos, sport), ...places(card?.pos, sport)], caps = Math.max(listed?.caps ?? 0, ...(q?.N ?? []).filter((j) => j[4] === 'n' && senior(j)).map((j) => upTo(j, y)), 0);
    const age = listed?.age ?? (born ? y - born : 0); if (age && (age < 16 || age > 44)) return null;
    return { title, since: 0, first: name[0], last: name[1], age: age || 26, pos: [...new Set(pos)].filter((p) => ORDER[sport].includes(p)), side: listed?.side, caps, from: homeOf(q, y), known: true };
}
/** Los que ese año estaban ahí, según su carrera. */
const inYear = (j: Job, y: number, slack = 0) => j[2].some(([a, b]) => a <= y + slack && (b ?? a) >= y - slack);
const named = new Map<string, boolean>();
/** Si ese nombre es el de ese club. */
function isClub(id: string, name: string): boolean {
    const key = `${id}|${name}`, was = named.get(key); if (was !== undefined) return was;
    const n = plain(name).trim(), aka = AKA[id], want = core(NAME.get(id) ?? ''), is = aka ? aka[0].test(n) && !aka[1]?.test(n) : want.length > 3 && core(name) === want; named.set(key, is); return is;
}
const NAME = new Map<string, string>(); for (const c of Object.values(CUPS)) for (const [id, [n]] of Object.entries(c.t)) if (!NAME.has(id)) NAME.set(id, n);
/** La gira de 1996 a Sudáfrica: el mismo plantel de los All Blacks que jugó ese Tri Nations. */
const TOUR = () => [...fs.readFileSync(path.join(dir, 'wiki/1996_New_Zealand_rugby_union_tour_of_South_Africa.txt'), 'utf8').split('==The squad==')[1].split('==See also==')[0].matchAll(/^\d+\.\s*\[\[([^\]|]+)/gm)].map((m) => m[1]);
/** Quiénes son de cada juego y qué años jugaron. */
const POOL: Record<'rm' | 'hm' | 'hf', { title: string; q: Life; years: Set<number> }[]> = { rm: [], hm: [], hf: [] };
for (const [title, q] of Object.entries(LIVES)) {
    const N = q.N ?? [], women = N.some((j) => /women/.test(plain(j[0]))), stick = N.some((j) => /hockey/.test(plain(j[0]))); if (women && !stick) continue;
    const years = new Set<number>(); for (const j of [...N, ...(q.C ?? [])]) for (const [a, b] of j[2]) for (let y = a; y <= Math.min(b ?? a, a + 40); y++) years.add(y);
    POOL[stick ? (women ? 'hf' : 'hm') : 'rm'].push({ title, q, years });
}
function deduced(cup: string, id: string): Man[] {
    const c = CUPS[cup], y = Number(c.y.slice(0, 4)); if (c.g === 'f' && c.s === 'rugby') return [];
    if (cup === 'tri-1996' && id === 'nat-nzl') return TOUR().flatMap((t) => man(t, y, c.s) ?? []);
    const pool = (c.s === 'hockey' ? (c.g === 'f' ? POOL.hf : POOL.hm) : POOL.rm).filter((q) => q.years.has(y));
    const sel = /^(nat|nc|nd)-(\w{3})$/.exec(id), clubs = UNION[id] ?? [id], out: Man[] = [];
    for (const { title, q } of pool) {
        const here = sel ? (q.N ?? []).filter((j) => j[4] === 'n' && inYear(j, y) && senior(j) && LAND[sel[2]]?.test(plain(j[0]))) : (q.C ?? []).filter((j) => /^[cps]$/.test(j[4]) && inYear(j, y) && clubs.some((id) => isClub(id, j[0]) || isClub(id, j[1])));
        if (!here.length) continue; const m = man(title, y, c.s); if (!m || !m.pos.length) continue;
        if (!sel) m.caps = m.caps * 1.5 + Math.max(...here.map((j) => upTo(j, y))) * 0.4;
        m.since = Math.max(...here.flatMap((j) => j[2].filter(([a, b]) => a <= y && (b ?? a) >= y).map(([a]) => a)));
        // Una copa europea arranca después del receso: el que se fue ese año ya no estaba.
        if (cup.startsWith('hc-') && here.every((j) => j[2].every(([a, b]) => !(a <= y && (b ?? a) > y)))) continue;
        out.push(m);
    }
    return out;
}

/* ---------- el plantel ---------- */
const LEG = new Map(LEGENDS.map((q) => [`${plain(q.first)} ${plain(q.last)}`, q]));
const legend = (m: Man) => LEG.get(`${plain(m.first)[0]} ${plain(m.last)}`);
/** Cuánto pesa cada uno en su equipo: los partidos que lleva y la edad. */
const weight = (m: Man) => Math.log2(1 + m.caps) + (m.age >= 24 && m.age <= 31 ? 1.4 : m.age >= 21 && m.age <= 33 ? 0.6 : -0.6) + (legend(m) ? 6 : 0);
/** Cada uno a un puesto: primero el suyo, y el que juega en varios va a donde falta. */
function deal(l: Man[], sport: string): Record<string, Man[]> {
    const out: Record<string, Man[]> = Object.fromEntries(ORDER[sport].map((p) => [p, []])), least = LEAST[sport], short = (p: string) => out[p].length < least[p];
    for (const m of l.filter((q) => q.pos.length)) out[m.pos[0]].push(m);
    for (const p of ORDER[sport]) while (short(p)) { const from = l.find((m) => m.pos.includes(p) && !out[p].includes(m) && ORDER[sport].some((q) => out[q].includes(m) && out[q].length > least[q])); if (!from) break; for (const q of ORDER[sport]) out[q] = out[q].filter((m) => m !== from); out[p].push(from); }
    // De los que no se sabe el puesto, se reparten entre los que faltan; el arquero nunca se adivina.
    const side = (m: Man, p: string) => !m.side || (m.side === 'F') === ['PI', 'HO', 'SL', 'TL'].includes(p);
    for (const m of l.filter((q) => !q.pos.length)) { const p = ORDER[sport].filter((q) => q !== 'AR' && side(m, q)).sort((a, b) => out[a].length / least[a] - out[b].length / least[b])[0]; if (p) out[p].push(m); }
    return out;
}
const CLEAN = (s: string) => s.replace(/\s*\([^)]*\)/g, '').replace(/[/,;"\\]/g, ' ').replace(/\s+/g, ' ').trim();
function rows(cup: string, id: string, l: Man[]): string {
    const c = CUPS[cup], lv = c.t[id][1], sport = c.s, club = findClub(sport, id), land = club ? countryOf(club.id, club.group) : 'ARG', by = deal(l, sport), first = FIRST[sport], cap = c.seven ? 12 : sport === 'hockey' ? 18 : 32;
    for (const p of ORDER[sport]) by[p].sort((a, b) => weight(b) - weight(a) || a.last.localeCompare(b.last));
    // Un equipo de treinta y pico: de los puestos donde sobran, se quedan los de más partidos.
    while (ORDER[sport].reduce((n, p) => n + by[p].length, 0) > cap) { const p = ORDER[sport].slice().sort((a, b) => by[b].length / LEAST[sport][b] - by[a].length / LEAST[sport][a])[0]; by[p].pop(); }
    const start = ORDER[sport].flatMap((p) => by[p].slice(0, first[p])), all = start.map(weight), mean = all.reduce((a, b) => a + b, 0) / (all.length || 1), sd = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / (all.length || 1)) || 1, rate = new Map<Man, number>();
    const star = (m: Man) => { const q = legend(m); return q && (sport === 'rugby') ? Math.min(98, q.ovr - (m.age < 21 ? 4 : m.age > 33 ? 5 : m.age > 31 ? 2 : 0)) : 0; };
    for (const p of ORDER[sport]) by[p].forEach((m, n) => { const v = lv + Math.max(-1.6, Math.min(1.8, (weight(m) - mean) / sd)) * 3; rate.set(m, n < first[p] ? Math.max(v, Math.min(star(m), lv + 14)) : Math.min(v, lv - 1 - (n - first[p]) * 1.3)); });
    // El equipo titular, en su nivel: lo que suman las figuras lo bajan los demás.
    const rest = start.filter((m) => !star(m)); for (let i = 0; i < 4 && rest.length; i++) { const off = (start.length * lv - start.reduce((v, m) => v + rate.get(m)!, 0)) / rest.length; for (const m of rest) rate.set(m, Math.max(lv - 9, Math.min(lv + 9, rate.get(m)! + off))); }
    const kicker = by.AP?.[0], seen = new Set<string>();
    return ORDER[sport].map((p) => by[p].map((m) => ({ m, v: Math.round(Math.max(20, Math.min(98, rate.get(m)!))) })).sort((a, b) => b.v - a.v).flatMap(({ m, v }) => {
        const key = `${CLEAN(m.first)[0]}/${CLEAN(m.last)}`; if (seen.has(key)) return []; seen.add(key);
        const tag = m === kicker || legend(m)?.kicks ? 'k' : '', from = m.from && m.from !== land && !id.startsWith('nat-') && !/^n[cd]-/.test(id) ? m.from : ''; return [`${key}/${v}/${m.age}${tag || from ? `/${tag}` : ''}${from ? `/${from}` : ''}`];
    }).join(',')).join(';');
}

const out: string[] = [], tally: string[] = []; let listed = 0, guessed = 0, none = 0, people = 0;
for (const cup of Object.keys(CUPS).sort()) {
    const c = CUPS[cup], y = Number(c.y.slice(0, 4)), l: string[] = [];
    const teams = Object.keys(c.t).map((id) => ({ id, from: LISTS[cup]?.[id], who: LISTS[cup]?.[id]?.flatMap((p) => man(p.t, y, c.s, /-(chn|kor)$/.test(id) && c.s === 'hockey' ? { ...p, east: true } : p) ?? []) ?? deduced(cup, id) }));
    // El que ese año cambió de club está en uno solo: la selección antes que la unión; en el Super Rugby y en Europa el nuevo, en los demás el que ya tenía.
    const home = new Map<string, { id: string; since: number }>(), late = /^(super|hc)-/.test(cup) ? 1 : -1;
    for (const { id, from, who } of teams) for (const m of who) if (m.title) { const was = home.get(m.title), rank = (from ? 1e6 : 0) + (id.startsWith('nat-') ? 1e5 : 0) + late * m.since; if (!was || rank > was.since) home.set(m.title, { id, since: rank }); }
    for (const { id, from, who: all } of teams) {
        const who = from ? all : all.filter((m) => !m.title || home.get(m.title)!.id === id); if (!who.length) { none++; tally.push(`${cup}\t${id}\t${c.t[id][0]}\tinventado\t0`); continue; }
        const r = rows(cup, id, who), n = r.split(/[;,]/).filter(Boolean).length; people += n; if (from) listed++; else guessed++; l.push(`        '${id}': ${JSON.stringify(r)},`); tally.push(`${cup}\t${id}\t${c.t[id][0]}\t${from ? 'lista' : 'carreras'}\t${n}`);
    }
    if (l.length) out.push(`    '${cup}': {\n${l.join('\n')}\n    },`);
}
fs.writeFileSync(path.join(dir, 'resumen.tsv'), tally.join('\n'));
console.error(`con lista ${listed}, por carrera ${guessed}, sin nadie ${none}; ${people} jugadores`);
console.log(`/* Generado por scripts/primera/epoca.mts: no se edita a mano. */\nexport const EPOCA_SQUADS: Record<string, Record<string, string>> = {\n${out.join('\n')}\n};`);
