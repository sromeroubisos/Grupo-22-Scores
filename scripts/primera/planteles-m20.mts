/*
 * LOS PLANTELES M20 de 2026, del Mundial, el Challenger y la Copa de África, según los datos públicos de World Rugby.
 * Quedan la inicial y el apellido con una vocal cambiada, como los mayores. Los que todavía no cumplieron 18 no entran.
 * Las valoraciones son una estimación propia: el nivel de cada selección y cuánto jugó cada uno.
 *
 *   npx tsx scripts/primera/planteles-m20.mts --hoy=2026-12-28 [--originales=<carpeta fuera del repo>]
 *        `--originales` guarda además la copia sin cambiar, para armar un complemento.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { limar } from '../../src/features/primera/data/apellidos.ts';
import { youthLevel } from '../../src/features/primera/season/m20.ts';

const arg = (k: string) => process.argv.find((q) => q.startsWith(`--${k}=`))?.slice(k.length + 3);
const hoy = arg('hoy'); if (!hoy) throw Error('Falta --hoy=AAAA-MM-DD');
const mayor = `${Number(hoy.slice(0, 4)) - 18}${hoy.slice(4)}`, B = 'https://api.wr-rims-prod.pulselive.com/rugby/v3', OUT = fileURLToPath(new URL('../../src/features/primera/data/squads.m20.generated.ts', import.meta.url));
const EVENTOS = ['38ce0914-8dab-4f48-98d1-9ee81c54611d', 'a7379dc9-cd9c-4d39-b173-dc279c38b4a1', 'b9275613-f808-4656-95a7-865a037ea810'];
const PAIS: Record<string, string> = { 'South Africa': 'RSA', 'New Zealand': 'NZL', Argentina: 'ARG', France: 'FRA', Australia: 'AUS', England: 'ENG', Italy: 'ITA', Wales: 'WAL', Georgia: 'GEO', Scotland: 'SCO', Ireland: 'IRL', Spain: 'ESP', Fiji: 'FIJ', USA: 'USA', Japan: 'JPN', Uruguay: 'URU', Belgium: 'BEL', Brazil: 'BRA', Canada: 'CAN', Chile: 'CHI', 'Hong Kong China': 'HKG', Namibia: 'NAM', Portugal: 'POR', Romania: 'ROU', Kenya: 'KEN', Zimbabwe: 'ZIM', Tunisia: 'TUN' };
const ROWS = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'], TITULARES = [2, 1, 2, 3, 1, 1, 2, 2, 1];
/** Cada número de camiseta, en qué fila va. Los del 22 y el 23 varían según el partido: valen poco. */
const FILA: Record<number, number> = { 1: 0, 2: 1, 3: 0, 4: 2, 5: 2, 6: 3, 7: 3, 8: 3, 9: 4, 10: 5, 11: 7, 12: 6, 13: 6, 14: 7, 15: 8, 16: 1, 17: 0, 18: 0, 19: 2, 20: 3, 21: 4, 22: 6, 23: 7 };
interface P { id: string; dob?: { label?: string }; name: { first: { known: string }; last: { known: string } } }
interface Lista { player: { id: string }; number: string }
interface Tanto { playerId?: string; type: string }
const get = async (p: string) => { for (let i = 0; ; i++) try { const r = await fetch(B + p); if (!r.ok) throw Error(`${r.status} ${p}`); return await r.json(); } catch (e) { if (i > 2) throw e; } };

const veces = new Map<string, number[]>(), palos = new Map<string, number>(), tries = new Map<string, number>(), gente = new Map<string, P[]>();
for (const e of EVENTOS) {
    const [sq, sc] = await Promise.all([get(`/event/${e}/squads`), get(`/event/${e}/schedule`)]);
    for (const t of sq.squads) { const c = PAIS[t.team.name.replace(' U20', '')]; if (c && !gente.has(c) && t.players.length) gente.set(c, t.players.map((x: { player: P }) => x.player)); }
    for (let i = 0; i < sc.matches.length; i += 6) for (const m of await Promise.all(sc.matches.slice(i, i + 6).map((q: { matchId: string }) => get(`/match/${q.matchId}/summary`)))) for (const t of m.teams) {
        for (const x of (t.teamList?.list ?? []) as Lista[]) { const n = Number(x.number), l = veces.get(x.player.id) ?? ROWS.map(() => 0); if (n in FILA) l[FILA[n]] += n <= 15 ? 3 : n <= 21 ? 1 : 0.4; veces.set(x.player.id, l); }
        for (const x of (Object.values(t.scoring ?? {}).filter(Array.isArray).flat()) as Tanto[]) { const to = x.type === 'T' ? tries : /^(C2|P)/.test(x.type) ? palos : null; if (to && x.playerId) to.set(x.playerId, (to.get(x.playerId) ?? 0) + 1); }
    }
}
const limpio = (t: string) => t.trim().replace(/[/,;`:"\\]/g, '').replace(/['‘ʻ]/g, '’').replace(/\s+/g, ' ');
const escribir = (como: (l: string) => string) => {
    const usado = new Map<string, string>(), out: string[] = [];
    for (const c of [...gente.keys()].sort()) {
        const rows: { p: P; v: number }[][] = ROWS.map(() => []), l = gente.get(c)!.filter((p) => p.dob?.label && p.dob.label <= mayor && veces.has(p.id)), pateador = [...l].sort((a, b) => (palos.get(b.id) ?? 0) - (palos.get(a.id) ?? 0) || a.id.localeCompare(b.id))[0];
        for (const p of l) { const v = veces.get(p.id)!, i = v.indexOf(Math.max(...v)); rows[i].push({ p, v: v.reduce((a, b) => a + b) }); }
        // Donde faltan titulares va el que más jugó ahí, si a su puesto le sobra gente.
        ROWS.forEach((_, i) => { while (rows[i].length < TITULARES[i]) {
            const from = rows.flatMap((r, k) => (k !== i && r.length > TITULARES[k] ? r.map((q) => ({ q, k, n: veces.get(q.p.id)![i] })) : [])).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.q.p.id.localeCompare(b.q.p.id))[0];
            if (!from) break; rows[from.k] = rows[from.k].filter((q) => q !== from.q); rows[i].push(from.q);
        } });
        const base = youthLevel(c), tope = Math.max(...rows.flat().map((q) => q.v)), tit = rows.flatMap((r, i) => { r.sort((a, b) => b.v - a.v || a.p.id.localeCompare(b.p.id)); return r.slice(0, TITULARES[i]); }), vale = (v: number) => (v / tope) * 7, media = tit.reduce((a, q) => a + vale(q.v), 0) / tit.length;
        out.push(`    ${c}: "${rows.map((r) => r.map(({ p, v }) => {
            const last = como(limpio(p.name.last.known)), ini = limpio(p.name.first.known)[0].toUpperCase(); let first = ini;
            // La inicial con número se decide con los dos nombres, para que valga igual en la copia sin cambiar.
            for (let n = 2; (usado.get(`${first}/${limar(limpio(p.name.last.known))}`) ?? p.id) !== p.id; n++) first = `${ini}${n}`;
            usado.set(`${first}/${limar(limpio(p.name.last.known))}`, p.id);
            const edad = Number(hoy.slice(0, 4)) - Number(p.dob!.label!.slice(0, 4)), tag = p === pateador && (palos.get(p.id) ?? 0) > 2 ? 'k' : (tries.get(p.id) ?? 0) > 2 ? 't' : '';
            return `${first}/${last}/${Math.round(base + vale(v) - media)}/${edad}${tag ? `/${tag}` : ''}`;
        }).join(',')).join(';')}",`);
    }
    return `// ARCHIVO GENERADO por scripts/primera/planteles-m20.mts — no editar a mano.\n// Fuente de nombres, puestos y edades: World Rugby, torneos M20 de 2026. Las valoraciones son una estimación propia.\n// Por selección, los puestos en orden (PI HO SL TL MS AP CE WI FB) separados por punto y coma: inicial/apellido/valoración/edad en 2026/marca.\nexport const M20_SQUADS: Record<string, string> = {\n${out.join('\n')}\n};\n`;
};
writeFileSync(OUT, `/* Apellidos cambiados: scripts/primera/jugadores.mts */\n${escribir(limar)}`);
const de = arg('originales'); if (de) { if (!existsSync(de)) throw Error(`No está ${de}`); writeFileSync(join(de, 'squads.m20.generated.ts'), escribir((l) => l)); }
console.log(gente.size, 'selecciones', readFileSync(OUT, 'utf8').length, 'bytes');
