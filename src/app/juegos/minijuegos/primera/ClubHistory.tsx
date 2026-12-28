/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { careerOf, clubOf, conContrato, contiName, derbyOf, shownIn, trophies, type Career } from '@/features/primera/season/club';
import { isIdol, loyalty, type Cup, type Legend } from '@/features/primera/season/legacy';
import { conComa } from '@/features/primera/season/clima';
import Album from './Album';
import { Trophy } from './CupWon';
import { Radio } from './ui';
import { YearList } from './Years';
import a from './album.module.css';
import s from './game.module.css';
import m from './modes.module.css';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const WHY: Record<Legend['why'], string> = { retiro: 'Se retiró', venta: 'Se fue vendido', libre: 'Se fue libre' };
const cupsFor = (c: Career): { kind: Cup; label: string }[] => [{ kind: 'continental', label: contiName(c) }, { kind: 'campeones', label: c.real ? 'Torneos extra' : 'Mundial de Clubes' }, { kind: 'liga', label: 'Ligas' }, { kind: 'copa', label: 'Copas' }];

/** La memoria del club: vitrina, ídolos, goleadores, clásico y temporadas. Casi todo sale de lo jugado. */
export default function ClubHistory({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const [ver, setVer] = useState('historia');
    const what = c.sport === 'rugby' ? ['try', 'tries'] : ['gol', 'goles'], won = trophies(c), derby = derbyOf(c), h = derby ? c.h2h[derby] ?? [0, 0, 0] : null;
    const all = [...c.squad.map((p) => ({ id: p.id, name: nameOf(p), pos: p.pos, here: true, ...careerOf(c, p) })), ...c.legends.map((l) => ({ id: l.id, name: l.name, pos: l.pos, here: false, yrs: l.yrs, pj: l.pj, g: l.g }))];
    const top = all.filter((p) => p.g > 0).sort((a, b) => b.g - a.g || a.pj - b.pj || a.id.localeCompare(b.id)).slice(0, 10), most = all.filter((p) => p.pj > 0).sort((a, b) => b.pj - a.pj || a.id.localeCompare(b.id)).slice(0, 5);
    const idols = [...all.filter((p) => p.here && isIdol(p)).map((p) => ({ ...p, note: 'Sigue en el club' })), ...c.legends.filter((l) => l.idol).map((l) => ({ ...l, here: false, note: `${WHY[l.why]} en la temporada ${l.to}` }))];
    const r = c.rec, rugby = c.sport === 'rugby', en = (n: number) => `Temporada ${n}`, contra = (q: { q?: string; s: number }) => `${q.q} · temporada ${q.s}`;
    const marcas: [string, string, string, 'verde' | 'rojo' | 'oro' | 'azul'][] = [
        ...(r?.racha ? [['Ganados al hilo', String(r.racha.n), en(r.racha.s), 'verde'] as const] : []), ...(r?.inv ? [['Sin perder', String(r.inv.n), en(r.inv.s), 'verde'] as const] : []),
        ...(r?.golpe ? [['Mayor diferencia', r.golpe.r!, contra(r.golpe), 'azul'] as const] : []), ...(r?.caida ? [['Peor derrota', r.caida.r!, contra(r.caida), 'rojo'] as const] : []),
        ...(r?.mejor ? [['Mejor partido de uno', conComa(r.mejor.n), `${r.mejor.q} contra ${r.mejor.v}`, 'oro'] as const] : []), ...(r?.anio ? [[rugby ? 'Más tries en un año' : 'Más goles en un año', String(r.anio.n), contra(r.anio), 'oro'] as const] : []),
        ...(top[0] ? [[rugby ? 'Más tries en el club' : 'Más goles en el club', String(top[0].g), top[0].name, 'oro'] as const] : []), ...(most[0] ? [['Más partidos en el club', String(most[0].pj), most[0].name, 'azul'] as const] : []),
    ].map((q) => [...q]);
    return <><div className={a.ver}><Radio label="Qué ver" value={ver} onChange={setVer} options={[{ id: 'historia', label: 'Historia' }, { id: 'records', label: 'Récords' }, { id: 'album', label: 'Álbum' }]} /></div>
        {ver === 'album' ? <Album c={c} onChange={onChange} /> : ver === 'records' ? (marcas.length ? <><ul className={a.pared} aria-label="Récords">{marcas.map(([t, v, sub, de]) => <li key={t} data-c={de}><small>{t}</small><strong translate="no">{v}</strong><span>{sub}</span></li>)}</ul>
            <div className={s.cols}>
            {top.length > 0 && <div><h3>{c.sport === 'rugby' ? 'Tryman histórico' : 'Goleo histórico'}</h3><ol className={m.people}>{top.map((p) => <li key={p.id}><span>{p.name}<small>{POS_LABEL[p.pos]}{p.here ? '' : ' · ya no está'}</small></span><b>{plural(p.g, what[0], what[1])}</b></li>)}</ol></div>}
            {most.length > 0 && <div><h3>Más partidos</h3><ol className={m.people}>{most.map((p) => <li key={p.id}><span>{p.name}<small>{POS_LABEL[p.pos]}{p.here ? '' : ' · ya no está'}</small></span><b>{p.pj}</b></li>)}</ol></div>}
            </div></> : <p className={s.lead}>Los récords aparecen con el primer partido.</p>) : <div className={s.cols}>
        <div className={s.stack}>
            <div><h3>Vitrina</h3>{won.length ? <ul className={m.shelf}>{cupsFor(c).map((q) => { const l = won.filter((t) => t.kind === q.kind); return l.length > 0 && <li key={q.kind}><Trophy kit={c.you.kit} size={64} /><strong>{l.length}</strong><span>{q.label}<small>{l.length > 6 ? `La última, en la temporada ${l.at(-1)!.n}` : `Temporada ${l.map((t) => t.n).join(', ')}`}</small></span></li>; })}</ul> : <p className={s.lead}>Todavía está vacía. La primera copa va a tener lugar de sobra.</p>}</div>
            <div><h3>Ídolos</h3>{idols.length ? <ul className={m.people}>{idols.map((p) => <li key={p.id}><span>{p.name}<small>{POS_LABEL[p.pos]} · {p.note}</small></span><b>{plural(p.yrs, 'temporada', 'temporadas')} · {plural(p.pj, 'partido', 'partidos')} · {plural(p.g, what[0], what[1])}</b></li>)}</ul> : <p className={s.lead}>Ídolo es el que juega seis temporadas y ciento diez partidos en el club. Renovarles a los de siempre es el camino.</p>}</div>
            {derby && h && <div><h3>El clásico</h3><p className={s.lead}>{clubOf(c, derby).name}. {plural(h[0], 'ganado', 'ganados')}, {plural(h[1], 'empatado', 'empatados')} y {plural(h[2], 'perdido', 'perdidos')}. Pesa en la hinchada más que cualquier otro partido.</p></div>}
        </div>
        <div className={s.stack}>
            {c.ex.length > 0 && <div><h3>Juegan en otro club</h3><ul className={m.people}>{[...c.ex].reverse().map((q) => <li key={q.p.id}><span>{nameOf(q.p)}<small>{clubOf(c, q.club).name} · se fue en la temporada {q.season}</small></span><b>{shownIn(c)(ovr(q.p))}</b></li>)}</ul></div>}
            {(c.history.length > 0 || c.closed) && <div><h3>Temporadas</h3><YearList c={c} /></div>}
        </div>
    </div>}</>;
}
/** Lo que un jugador lleva en el club, en una línea. */
export function tenure(c: Career, id: string): string {
    const p = c.squad.find((q) => q.id === id)!, b = c.files[id], t = careerOf(c, p), up = loyalty(b), left = (b?.end ?? c.season) - c.season;
    return [`En el club: ${plural(t.pj, 'partido', 'partidos')} y ${t.g} ${t.g === 1 ? (c.sport === 'rugby' ? 'try' : 'gol') : c.sport === 'rugby' ? 'tries' : 'goles'} en ${plural(t.yrs + (c.closed ? 0 : 1), 'temporada', 'temporadas')}.`, !conContrato(c) ? '' : left <= 0 ? 'El contrato vence este año.' : `Contrato hasta la temporada ${b.end}.`, up ? `Arraigo: rinde +${up} en la cancha.` : '', b?.sour ? 'Tiene ganas de irse: rinde sin arraigo y pide más para renovar.' : ''].filter(Boolean).join(' ');
}
