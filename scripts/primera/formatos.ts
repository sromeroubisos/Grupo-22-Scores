/*
 * Los formatos para subir a la Comunidad: cada uno es una pirámide propia, con clubes del juego y sin tocar sus ligas.
 *   node --experimental-strip-types scripts/primera/formatos.ts <carpeta>
 * Los clubes que están en el ranking de Salida de 22 (31/12/2026) van en ese orden; los demás, detrás y por su nivel en el juego.
 */
import { writeFileSync } from 'node:fs';
import { armarBase, claseDe, leerBase } from '../../src/features/primera/data/base.ts';
import { copaDeTodos, LEAGUES, type Fmt, type OwnDivision, type SharedCup } from '../../src/features/primera/data/leagues.ts';
import { findClub, originalClub, type Club } from '../../src/features/primera/data/model.ts';
import { vintageById } from '../../src/features/primera/data/vintage.ts';

const RANKING = 'tala-rugby-club club-newman duendes-r-c hindu-club casi jockey-club-cordoba club-la-tablada los-tordos-rugby-club asoc-alumni tucuman-rugby-club estudiantes-de-parana san-isidro-club cordoba-athletic-club los-tilos marista-rugby-club natacion-y-gimnasia huirapuca jockey-club-de-rosario club-universitario-de-cordoba tucuman-lawn-tennis sociedad-sportiva-de-bahia-blanca santa-fe-r-c belgrano-athletic san-martin-de-villa-maria parana-rowing jockey-club-de-villa-maria cuba c-p-b-m taraguy-r-c gimnasia-y-esgrima-de-rosario crai curne mendoza-rugby-club san-juan-rugby-club cardenales-r-c buenos-aires-crc la-plata regatas-de-bella-vista uru-cure-rugby-club universitario-de-rosario club-palermo-bajo atletico-del-rosario mar-del-plata-club liceo-rugby-club universitario-de-tucuman old-resian-club universitario-de-mar-del-plata san-luis los-tarcos ipr-sporting san-jose universitario-de-san-juan comercial-r-c san-cirano gimnasia-y-tiro tigres-r-c aranduroga-r-c jockey-club-de-venado-tuerto jockey-club-de-tucuman neuquen-r-c teque-r-c curda universitario-de-salta jockey-club-salta marabunta-r-c san-patricio los-cardos-r-c los-teros-r-c lince-rugby-club old-lions-r-c regatas-de-resistencia los-matreros sixty-r-c san-ignacio-r-c carlos-paz-rugby-club santiago-lawn-tennis-club aguara club-champagnat universitario-de-santa-fe baguales-r-c bigua-rugby-club club-pucara huazihul tiro-federal-salta alma-juniors union-del-sur curupayti lomas-athletic club-los-50 argentino-de-bahia-blanca san-fernando alta-gracia-r-c pueyrredon universitario-de-mendoza geba catamarca-r-c hurling deportiva-francesa logaritmo-rugby-club lomas-r-c-posadas crar los-hurones comodoro-r-c calafate-r-c san-andres cordoba-rugby-club capri olivos-r-c san-albano banco-nacion los-cuervos-r-c chenque-r-c peumayen-rugby-club club-tilcara c-a-provincial roca-r-c manuel-belgrano universitario-de-la-plata trelew-r-c'.split(' ');
const REGIONES: [string, RegExp][] = [['Buenos Aires', /^ar-urba-(?!universitario)/], ['Córdoba', /^ar-centro/], ['Litoral', /^ar-litoral/], ['NOA', /^ar-noa/], ['NEA', /^ar-nea/], ['Cuyo', /^ar-oeste/], ['Pampeana', /^ar-pampeana/], ['Patagonia', /^ar-patagonia/]];
const level = (id: string) => findClub('rugby', id)?.level ?? 0, orden = (id: string) => { const i = RANKING.indexOf(id); return i >= 0 ? i : RANKING.indexOf(id.replace(/^ar-/, '')); };
const mejor = (a: string, b: string) => { const x = orden(a), y = orden(b); return x >= 0 && y >= 0 ? x - y : x >= 0 ? -1 : y >= 0 ? 1 : level(b) - level(a) || a.localeCompare(b); };
const REGION = new Map<string, string>(); for (const [n, re] of REGIONES) for (const l of LEAGUES.rugby) if (l.gender === 'm' && !l.own && re.test(l.id)) for (const id of l.clubs) if (!REGION.has(id)) REGION.set(id, n);
const TODOS = [...REGION.keys()].sort(mejor), de = (n: string, l = TODOS) => l.filter((id) => REGION.get(id) === n);

interface Div { n: string; up: number | null; clubs: string[]; swap?: number; ac?: number; fmt?: Fmt; /** Los grupos: cuántos, o quiénes. */ g?: number | string[][]; /** La copa que juega con otras divisiones, por su número. */ copa?: { name: string; con: number[]; lib?: true } }
/** En tantos grupos parejos: el primero de la lista al primero, el segundo al segundo y así, ida y vuelta. */
const grupos = (l: string[], k: number) => { const out = Array.from({ length: k }, (): string[] => []); l.forEach((id, i) => { const r = i % (k * 2); out[r < k ? r : k * 2 - 1 - r].push(id); }); return out; };
export function formato(name: string, code: string, zone: string, divs: Div[], teams: Club[] = []) {
    for (const d of divs) if (d.clubs.length > (d.g ? 40 : 30) || d.clubs.length < 4) throw new Error(`${name}, ${d.n}: ${d.clubs.length} clubes`);
    const id = (i: number) => `mia-${code}-${i}`, copa = (q: NonNullable<Div['copa']>, i: number): SharedCup => ({ ...copaDeTodos(q.name, id(i), [i, ...q.con].map((k) => ({ id: id(k), n: divs[k].clubs.length }))), ...(q.lib ? { lib: true as const } : {}) });
    const l = divs.map((d, i): OwnDivision => { const of = d.g ? (typeof d.g === 'number' ? grupos(d.clubs, d.g) : d.g) : null, fmt: Fmt = { ...d.fmt, ...(of ? { conf: { names: of.map((_, k) => `Zona ${'ABCDEFGH'[k]}`), of, cross: 0, mode: 'grupos' as const } } : {}) }; return { id: id(i), name: `${name}, ${d.n}`, zone, gender: 'm', up: d.up === null ? null : id(d.up), down: null, swap: d.up === null ? 0 : d.swap ?? 2, ...(d.ac ? { ac: d.ac } : {}), clubs: d.clubs, ...(d.copa ? { cup: copa(d.copa, i) } : {}), ...(Object.keys(fmt).length ? { fmt } : {}) }; });
    const dos = l.flatMap((d) => d.clubs); if (new Set(dos).size !== dos.length) throw new Error(`${name}: un club está dos veces`);
    const text = armarBase('rugby', name, { edits: [], teams, divisions: l }), r = leerBase(text); if (r.ok === false) throw new Error(`${name}: ${r.why}`);
    if (claseDe(r.base) !== 'formato' || JSON.stringify(r.base.divisions) !== JSON.stringify(leerBase(armarBase('rugby', name, r.base)).ok && r.base.divisions)) throw new Error(`${name}: no se lee igual`);
    return { name, code, text, divs: r.base.divisions };
}
/** Los que quedan de cada región, en sus divisiones regionales, colgadas de `up`. */
function regionales(left: string[], up: number, from: number, names = REGIONES.map(([n]) => n)): Div[] {
    const out: Div[] = [];
    for (const n of names) { let l = de(n, left), at = up, k = 1; while (l.length >= 4) { let size = l.length <= 16 ? l.length : k === 1 ? 14 : Math.min(40, l.length); if (l.length - size > 0 && l.length - size < 4) size -= 4; const c = l.slice(0, size); l = l.slice(size); out.push({ n: k === 1 ? n : `${n} ${k}`, up: at, clubs: c, swap: k === 1 ? 1 : 2, ...(c.length > 16 ? { g: Math.ceil(c.length / 10), fmt: { cut: 8 } } : {}) }); at = from + out.length - 1; k++; } }
    return out;
}
const corta = (l: string[], ...sizes: number[]) => { let at = 0; const out = sizes.map((n) => l.slice(at, (at += n))); return [...out, l.slice(at)]; };

/* ---------- el estilo de la Liga Argentina de fútbol ---------- */
function lpf() {
    const [a, b, resto] = corta(TODOS, 30, 36), ba = de('Buenos Aires', resto), inter = resto.filter((id) => REGION.get(id) !== 'Buenos Aires'), [metro, c, d, pro] = corta(ba, 22, 24, 24), [fed, tai, abajo] = corta(inter, 36, 64), NORTE = ['NEA', 'NOA', 'Córdoba', 'Litoral', 'Cuyo', 'Pampeana', 'Patagonia'], [n, sur] = corta(tai.slice().sort((x, y) => NORTE.indexOf(REGION.get(x)!) - NORTE.indexOf(REGION.get(y)!) || mejor(x, y)), 32).map((l) => l.sort(mejor));
    const divs: Div[] = [{ n: 'Primera', up: null, clubs: a, /* Con el ascenso y el Federal A, como la de fútbol. El que la gana va a la Libertadores. */ copa: { name: 'Copa Argentina', con: [1, 2, 5, 3, 4], lib: true }, fmt: { laps: 1, mas: 1, cut: 16, dos: true } }, { n: 'Primera Nacional', up: 0, clubs: b, g: 2, swap: 2, fmt: { laps: 2, cut: 8 } },
        { n: 'B Metropolitana', up: 1, clubs: metro, swap: 2, fmt: { laps: 2, cut: 8 } }, { n: 'Primera C', up: 2, clubs: c, swap: 2, fmt: { laps: 1, cut: 8 } }, { n: 'Primera D', up: 3, clubs: d, swap: 2, g: 2, fmt: { laps: 2, cut: 8 } },
        { n: 'Federal A', up: 1, clubs: fed, g: 4, swap: 2, fmt: { laps: 2, cut: 8 } }, { n: 'Interior Norte', up: 5, clubs: n, g: 4, swap: 3, fmt: { laps: 2, cut: 8 } }, { n: 'Interior Sur', up: 5, clubs: sur, g: 4, swap: 3, fmt: { laps: 2, cut: 8 } }, ...(pro.length >= 4 ? [{ n: 'Promocional', up: 4, clubs: pro, swap: 2, ...(pro.length > 16 ? { g: 2 } : {}), fmt: { cut: 8 } }] : [])];
    const N = regionales(abajo, 6, divs.length, ['Córdoba', 'Litoral', 'NOA', 'NEA']); divs.push(...N); divs.push(...regionales(abajo, 7, divs.length, ['Cuyo', 'Pampeana', 'Patagonia'])); return formato('Estilo LPF', 'lpf', 'Argentina', divs);
}
/* ---------- Apertura y Clausura nacional ---------- */
function aperturas() {
    const [a, b, c, left] = corta(TODOS, 16, 16, 32), dos: Fmt = { laps: 2, cut: 8, dos: true }, divs: Div[] = [{ n: 'Primera', up: null, clubs: a, fmt: dos }, { n: 'Segunda', up: 0, clubs: b, swap: 3, fmt: dos }, { n: 'Tercera', up: 1, clubs: c, swap: 3, g: 2, fmt: { laps: 1, cut: 8 } }];
    return formato('Apertura y Clausura', 'apecla', 'Argentina', [...divs, ...regionales(left, 2, 3)]);
}
/* ---------- la pirámide francesa ---------- */
function francesa(name: string, code: string, l: string[]) {
    const [a, b, c, d, e, left] = corta(l, 14, 16, 14, 24, 40), divs: Div[] = [{ n: 'Top 14', up: null, clubs: a, fmt: { laps: 2, cut: 6 } }, { n: 'Pro D2', up: 0, clubs: b, swap: 1, ac: 1, fmt: { laps: 2, cut: 6 } }, { n: 'Nacional', up: 1, clubs: c, swap: 1, ac: 1, fmt: { laps: 2, cut: 6 } }, { n: 'Nacional 2', up: 2, clubs: d, swap: 2, g: 2, fmt: { laps: 2, cut: 8 } }, { n: 'Federal 1', up: 3, clubs: e, swap: 4, g: 4, fmt: { laps: 2, cut: 8 } }];
    return formato(name, code, 'Argentina', [...divs, ...regionales(left, 4, 5)]);
}
/** El mejor de cada región, después el segundo de cada una y así: todas tienen los mismos lugares. */
const PAREJOS = (() => { const l = REGIONES.map(([n]) => de(n)), out: string[] = []; for (let i = 0; i < Math.max(...l.map((q) => q.length)); i++) out.push(...l.flatMap((q) => q[i] ?? []).sort(mejor)); return out; })();
/* ---------- la Premiership inglesa, con los clubes de Buenos Aires ---------- */
function inglesa() {
    const [a, b, c, d, left] = corta(de('Buenos Aires'), 10, 14, 14, 42), t = grupos(d, 3), r = grupos(left, 3), N = ['Este', 'Norte', 'Oeste'];
    return formato('Premiership inglesa', 'inglesa', 'Argentina', [{ n: 'Premiership', up: null, clubs: a, fmt: { laps: 2, cut: 4 } }, { n: 'Championship', up: 0, clubs: b, swap: 0, ac: 1, fmt: { laps: 2, cut: 6 } }, { n: 'Nacional 1', up: 1, clubs: c, swap: 1, ac: 1, fmt: { laps: 2, cut: 0 } }, ...t.map((l, i): Div => ({ n: `Nacional 2 ${N[i]}`, up: 2, clubs: l, swap: 1, fmt: { laps: 2, cut: 0 } })), ...r.map((l, i): Div => ({ n: `Regional 1 ${N[i]}`, up: 3 + i, clubs: l, swap: 2, fmt: { laps: l.length > 14 ? 1 : 2, cut: 0 } }))]);
}
/* ---------- la Liga Mundial ---------- */
function mundial() {
    const partes: [string, string[]][] = [['Europa', ['top14', 'prod2', 'prem', 'en-challenger-union', 'urc']], ['América', ['sra', 'us-mlr', 'ar-urba-top14', 'ar-centro-top10', 'ar-litoral-top10', 'ar-noa-a', 'ar-oeste-oro', 'uy-primera', 'cl-top10']], ['Oceanía, Asia y África', ['super-rugby', 'nz-npc', 'jpn-d1', 'jpn-d2', 'currie-premier', 'au-liga-escudo', 'fj-skipper-cup']]];
    const de2 = new Map<string, string>(); for (const [n, l] of partes) for (const id of l.flatMap((q) => LEAGUES.rugby.find((x) => x.id === q)!.clubs)) if (!de2.has(id)) de2.set(id, n);
    const all = [...de2.keys()].sort((a, b) => level(b) - level(a) || a.localeCompare(b)), [a, b, c, left] = corta(all, 16, 16, 16), f: Fmt = { laps: 2, cut: 8 };
    return formato('Liga Mundial', 'mundial', 'Europa', [{ n: 'Primera', up: null, clubs: a, fmt: f }, { n: 'Segunda', up: 0, clubs: b, swap: 3, fmt: f }, { n: 'Tercera', up: 1, clubs: c, swap: 3, fmt: f }, ...partes.flatMap(([n]): Div[] => { const l = left.filter((id) => de2.get(id) === n).slice(0, 40); return [{ n, up: 2, clubs: l, swap: 1, ...(l.length > 16 ? { g: Math.round(l.length / 10) || 2 } : {}), fmt: { laps: 2, cut: 8 } }]; })]);
}
/* ---------- los nacionales del Interior y de clubes, como se jugaron ---------- */
function historico(name: string, code: string, tiers: [n: string, old: string, laps: 1 | 2, cut: number][]) {
    const used = new Set<string>(), divs: Div[] = tiers.map(([n, old, laps, cut], i) => {
        const v = vintageById(old)!, z = v.shape.zones!, sirve = (id: string) => REGION.has(id) && !!originalClub('rugby', id) && !used.has(id), of = z.map((g) => g.ids.filter(sirve)), size = Math.max(...z.map((g) => g.ids.length)); of.flat().forEach((id) => used.add(id));
        // El lugar de un club que ya no juega, o que ese año también estaba más arriba, es del mejor que quede afuera.
        for (const g of of) while (g.length < size) { const id = TODOS.find((q) => !used.has(q) && (!old.startsWith('int') || REGION.get(q) !== 'Buenos Aires') && !tiers.slice(i + 1).some(([, o]) => vintageById(o)!.teams.includes(q)))!; used.add(id); g.push(id); }
        return { n, up: i ? i - 1 : null, clubs: of.flat(), g: of, swap: 4, fmt: { laps, cut } };
    });
    const inter = tiers[0][1].startsWith('int'), left = TODOS.filter((id) => !used.has(id) && (!inter || REGION.get(id) !== 'Buenos Aires'));
    return formato(name, code, 'Argentina', [...divs, ...regionales(left, divs.length - 1, divs.length)]);
}
export const FORMATOS = [lpf(), aperturas(), francesa('Francesa por ranking', 'frrank', TODOS), francesa('Francesa por regiones', 'frreg', PAREJOS), inglesa(), mundial(),
    historico('Interior 2009', 'int09', [['Interior A', 'int-2009', 1, 8], ['Interior B', 'intb-2010', 1, 8]]), historico('Interior 2015', 'int15', [['Interior A', 'int-2015', 1, 8], ['Interior B', 'intb-2013', 1, 8]]),
    historico('Interior 2018', 'int18', [['Interior A', 'int-2017', 2, 8], ['Interior B', 'intb-2018', 2, 8], ['Interior C', 'intc-2018', 1, 8]]), historico('Interior 2023', 'int23', [['Interior A', 'int-2023', 1, 6], ['Interior B', 'intb-2013', 1, 8]]),
    historico('Nacional 2008', 'nac08', [['Nacional', 'nac-2008', 1, 8], ['Nacional B', 'nacb-2017', 1, 8]]), historico('Nacional 2017', 'nac17', [['Nacional A', 'nac-2017', 2, 8], ['Nacional B', 'nacb-2017', 2, 8]])];
const out = /[\\/]formatos\.ts$/.test(process.argv[1] ?? '') ? process.argv[2] : undefined;
if (out) for (const f of FORMATOS) { writeFileSync(`${out}/${f.code}.json`, f.text); console.log(`${f.name}: ${f.divs.map((d) => `${d.name.split(', ').slice(1).join(', ')} ${d.clubs.length}${d.fmt?.conf ? `/${d.fmt.conf.of.length}` : ''}`).join(' · ')}`); }
