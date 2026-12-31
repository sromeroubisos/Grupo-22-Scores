/* Juega dos temporadas de cada formato desde la primera y desde la última división: node --experimental-strip-types scripts/primera/probar-formatos.ts <código> */
import { applyDivisions } from '../../src/features/primera/data/leagues.ts';
import { findClub } from '../../src/features/primera/data/model.ts';
import { fechas } from '../../src/features/primera/season/calendario.ts';
import { advance, newCareer, nextMatch, nextSeason, others, simulateMine, type Career } from '../../src/features/primera/season/club.ts';
import { FORMATOS } from './formatos.ts';
const paso = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
for (const f of FORMATOS.filter((q) => !process.argv[2] || process.argv.slice(2).includes(q.code))) for (const d of [f.divs[0], f.divs.at(-1)!]) {
    applyDivisions('rugby', f.divs); const club = d.clubs[1], sizes = f.divs.map((x) => x.clubs.length).join(), t = Date.now(), log: string[] = [];
    let c = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', club)!, from: club, league: d.id, seed: 5, short: false, draft: false } as Parameters<typeof newCareer>[0]);
    for (let y = 0; y < 2; y++) {
        const n = c.cal.length; fechas(c); let i = 0; for (; i < 160 && !c.closed; i++) c = paso(c); if (!c.closed) { log.push('NO CIERRA'); break; }
        fechas(c); const was = c.divs, sin = others(c, true).filter((q) => !q.champion).length, end = c.closed; c = nextSeason(c); const now = c.divs.map((x) => x.length).join(), move = c.divs.map((x, k) => x.filter((id) => !was[k].includes(id)).length).join('/');
        log.push(`${n} fechas, puesto ${end.pos}, ${end.cup || 'sin copa'}, entran ${move}${sin ? `, ${sin} SIN CAMPEÓN` : ''}${now !== sizes ? ` TAMAÑOS ${now}` : ''}${new Set(c.divs.flat()).size !== c.divs.flat().length ? ' REPETIDOS' : ''}`);
    }
    console.log(`${f.name} · ${d.name.split(', ').slice(1).join(', ')} (${Date.now() - t} ms)\n   ${log.join('\n   ')}`);
}
