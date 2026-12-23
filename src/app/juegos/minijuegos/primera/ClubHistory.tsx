'use client';

import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { careerOf, clubOf, derbyOf, divisionName, localName, trophies, type Career } from '@/features/primera/season/club';
import { isIdol, loyalty, type Cup, type Legend } from '@/features/primera/season/legacy';
import { Trophy } from './CupWon';
import s from './game.module.css';
import m from './modes.module.css';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const WHY: Record<Legend['why'], string> = { retiro: 'Se retiró', venta: 'Se fue vendido', libre: 'Se fue libre' };
const CUPS: { kind: Cup; label: string }[] = [{ kind: 'continental', label: 'Liga Continental' }, { kind: 'campeones', label: 'Torneos extra' }, { kind: 'liga', label: 'Ligas' }, { kind: 'copa', label: 'Copas' }];

/** La memoria del club: vitrina, ídolos, goleadores, clásico y temporadas. Casi todo sale de lo jugado. */
export default function ClubHistory({ c }: { c: Career }) {
    const what = c.sport === 'rugby' ? ['try', 'tries'] : ['gol', 'goles'], won = trophies(c), derby = derbyOf(c), h = derby ? c.h2h[derby] : null;
    const all = [...c.squad.map((p) => ({ id: p.id, name: nameOf(p), pos: p.pos, here: true, ...careerOf(c, p) })), ...c.legends.map((l) => ({ id: l.id, name: l.name, pos: l.pos, here: false, yrs: l.yrs, pj: l.pj, g: l.g }))];
    const top = all.filter((p) => p.g > 0).sort((a, b) => b.g - a.g || a.pj - b.pj || a.id.localeCompare(b.id)).slice(0, 10), most = all.filter((p) => p.pj > 0).sort((a, b) => b.pj - a.pj || a.id.localeCompare(b.id)).slice(0, 5);
    const idols = [...all.filter((p) => p.here && isIdol(p)).map((p) => ({ ...p, note: 'Sigue en el club' })), ...c.legends.filter((l) => l.idol).map((l) => ({ ...l, here: false, note: `${WHY[l.why]} en la temporada ${l.to}` }))];
    return <div className={s.cols}>
        <div className={s.stack}>
            <div><h3>Vitrina</h3>{won.length ? <ul className={m.shelf}>{CUPS.map((q) => { const l = won.filter((t) => t.kind === q.kind); return l.length > 0 && <li key={q.kind}><Trophy kit={c.you.kit} size={64} /><strong>{l.length}</strong><span>{q.label}<small>{l.length > 6 ? `La última, en la temporada ${l.at(-1)!.n}` : `Temporada ${l.map((t) => t.n).join(', ')}`}</small></span></li>; })}</ul> : <p className={s.lead}>Todavía está vacía. La primera copa va a tener lugar de sobra.</p>}</div>
            <div><h3>Ídolos</h3>{idols.length ? <ul className={m.people}>{idols.map((p) => <li key={p.id}><span>{p.name}<small>{POS_LABEL[p.pos]} · {p.note}</small></span><b>{plural(p.yrs, 'temporada', 'temporadas')} · {plural(p.pj, 'partido', 'partidos')} · {plural(p.g, what[0], what[1])}</b></li>)}</ul> : <p className={s.lead}>Ídolo es el que juega seis temporadas y ciento diez partidos en el club. Renovarles a los de siempre es el camino.</p>}</div>
            {derby && h && <div><h3>El clásico</h3><p className={s.lead}>{clubOf(c, derby).name}. {plural(h[0], 'ganado', 'ganados')}, {plural(h[1], 'empatado', 'empatados')} y {plural(h[2], 'perdido', 'perdidos')}. Pesa en la hinchada más que cualquier otro partido.</p></div>}
        </div>
        <div className={s.stack}>
            {top.length > 0 && <div><h3>{c.sport === 'rugby' ? 'Tryman histórico' : 'Goleo histórico'}</h3><ol className={m.people}>{top.map((p) => <li key={p.id}><span>{p.name}<small>{POS_LABEL[p.pos]}{p.here ? '' : ' · ya no está'}</small></span><b>{plural(p.g, what[0], what[1])}</b></li>)}</ol></div>}
            {most.length > 0 && <div><h3>Más partidos</h3><ol className={m.people}>{most.map((p) => <li key={p.id}><span>{p.name}<small>{POS_LABEL[p.pos]}{p.here ? '' : ' · ya no está'}</small></span><b>{p.pj}</b></li>)}</ol></div>}
            {c.ex.length > 0 && <div><h3>Juegan en otro club</h3><ul className={m.people}>{[...c.ex].reverse().map((q) => <li key={q.p.id}><span>{nameOf(q.p)}<small>{clubOf(c, q.club).name} · se fue en la temporada {q.season}</small></span><b>{ovr(q.p)}</b></li>)}</ul></div>}
            {c.history.length > 0 && <div><h3>Temporadas</h3><ul className={m.people}>{[...c.history].reverse().map((q) => <li key={q.n}><span>Temporada {q.n}: {q.pos}º en {divisionName(q.div, c)}<small>{q.pre && `${divisionName(q.pre.div, c)}: ${q.pre.cup === 'Campeón' ? 'campeón' : `${q.pre.pos}º`} · `}{c.real ? (q.cup === 'No jugó' ? 'Sin playoffs' : `Playoffs: ${q.cup.toLowerCase()}`) : `Copa Nacional: ${q.cup.toLowerCase()}`}{q.local && ` · ${localName(c, q.div)}: ${q.local.toLowerCase()}`}{q.cups?.map((t) => ` · ${t}: campeón`)}{q.champs && ` · ${q.extra ?? 'Copa de Campeones'}: ${q.champs.toLowerCase()}`}{q.goals !== undefined && ` · Objetivos: ${q.goals} de 3`}{q.top && ` · Más ${what[1]}: ${q.top.name}, ${q.top.g}`}{q.star && ` · Figura: ${q.star}`}</small></span></li>)}</ul></div>}
        </div>
    </div>;
}
/** Lo que un jugador lleva en el club, en una línea. */
export function tenure(c: Career, id: string): string {
    const p = c.squad.find((q) => q.id === id)!, b = c.files[id], t = careerOf(c, p), up = loyalty(b), left = (b?.end ?? c.season) - c.season;
    return [`En el club: ${plural(t.pj, 'partido', 'partidos')} y ${t.g} ${t.g === 1 ? (c.sport === 'rugby' ? 'try' : 'gol') : c.sport === 'rugby' ? 'tries' : 'goles'} en ${plural(t.yrs + (c.closed ? 0 : 1), 'temporada', 'temporadas')}.`, left <= 0 ? 'El contrato vence este año.' : `Contrato hasta la temporada ${b.end}.`, up ? `Arraigo: rinde +${up} en la cancha.` : '', b?.sour ? 'Tiene ganas de irse: rinde sin arraigo y pide más para renovar.' : ''].filter(Boolean).join(' ');
}
