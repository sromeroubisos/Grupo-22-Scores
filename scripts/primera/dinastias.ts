/*
 * Juega muchas temporadas seguidas y mide cuánto duran las dinastías y cuánto se mueven las valoraciones.
 *   npx tsx scripts/primera/dinastias.ts [años] [semillas]
 */
import { LEAGUES } from '../../src/features/primera/data/leagues.ts';
import { CLUBS, findClub } from '../../src/features/primera/data/model.ts';
import { advance, levelOf, ME, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../../src/features/primera/season/club.ts';

const [years = '15', seeds = '3'] = process.argv.slice(2);
const KIT = { a: '#112233', b: '#ffffff', shorts: '#000000', pattern: 'bastones' as const };
const day = (c: Career) => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const season = (c: Career) => { for (let i = 0; i < 120 && !c.closed; i++) c = day(c); return c; };
if (process.argv[4] === 'ligas') { for (const l of LEAGUES.rugby) console.log(l.id, l.gender, l.name, '| sube a', l.up); process.exit(0); }

const run = (label: string, make: (seed: number) => Career) => {
    for (let s = 1; s <= Number(seeds); s++) {
        let c = make(s); const champs: string[] = [], ids = c.divs[0].filter((id) => id !== ME), first = new Map(ids.map((id) => [id, levelOf(c, id)])), trail = new Map<string, number[]>();
        for (let y = 0; y < Number(years); y++) {
            c = season(c); if (!c.closed) { console.log(label, 'no cerró'); break; }
            c = nextSeason(c);
            champs.push((c.history.at(-1) as unknown as { rec?: { liga?: { top?: [number, string, string][] } } })?.rec?.liga?.top?.[0]?.[2] ?? '?');
            for (const id of c.divs[0]) if (id !== ME) (trail.get(id) ?? trail.set(id, []).get(id)!).push(Math.round(levelOf(c, id)));
        }
        const now = c.divs[0].filter((id) => id !== ME), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
        const start = mean([...first.values()]), end = mean(now.map((id) => levelOf(c, id))), topNow = Math.max(...now.map((id) => levelOf(c, id)));
        const moved = ids.map((id) => levelOf(c, id) - first.get(id)!);
        const caida = [...trail.values()].map((l) => { let hi = 0, d = 0; for (const v of l) { hi = Math.max(hi, v); d = Math.max(d, hi - v); } return d; }); console.log('  clubes que bajaron 4 o más desde su mejor año:', caida.filter((v) => v >= 4).length, 'de', caida.length);
        console.log(`${label} #${s}: vos ${levelOf(c, ME).toFixed(1)} en división ${c.div} · promedio de Primera ${start.toFixed(1)} → ${end.toFixed(1)} · máximo ${Math.round(Math.max(...first.values()))} → ${Math.round(topNow)} · suben ${moved.filter((v) => v > 2).length}, bajan ${moved.filter((v) => v < -2).length} de ${ids.length}`);
        { const n = new Map<string, number>(); let best = 0, run = 0, prev = ''; for (const w of champs) { n.set(w, (n.get(w) ?? 0) + 1); run = w === prev ? run + 1 : 1; prev = w; best = Math.max(best, run); } console.log('  campeones distintos', n.size, '· racha más larga', best, '·', [...n].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w, q]) => w + ' ' + q).join(', ')); }
        if (s === 1) { for (const id of now.slice().sort((a, b) => levelOf(c, b) - levelOf(c, a)).slice(0, 4)) console.log('  ', findClub(c.sport, id)?.name ?? id, (trail.get(id) ?? []).join(' ')); }
    }
};
run('Mi Club', (seed) => newCareer({ sport: 'rugby', gender: 'm', seed, club: { id: ME, name: 'Los Teros', short: 'TER', kit: KIT, level: 40, gender: 'm', group: 'propio' } }));
for (const lg of (process.env.LIGAS ?? '').split(',').filter(Boolean)) { const l = LEAGUES.rugby.find((q) => q.id === lg)!; const club = CLUBS.rugby.find((q) => q.id === l.clubs[l.clubs.length - 1]); run(lg, (seed) => newCareer({ sport: 'rugby', gender: 'm', seed, league: lg, from: club?.id, club: club ?? { id: ME, name: 'Los Teros', short: 'TER', kit: KIT, level: 60, gender: 'm', group: 'propio' } })); }
