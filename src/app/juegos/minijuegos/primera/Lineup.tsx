/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FORMATIONS, leido, nameOf, SEVEN, type Kit, type MatchTeam, type Player, type Sport, esCorta, slotsOf } from '@/features/primera/data/model';
import { flagOf } from '@/features/primera/data/flags';
import { contrast } from '@/features/primera/render/figure';
import { linesOf } from '@/features/primera/data/lines';
import { countryOf } from '@/features/primera/data/names';
import Face, { ready } from './Face';
import { Crest } from './ui';
import s from './lineup.module.css';

const HOLD = 2300, BACK = 420, OPEN = 1500, CLOSE = 2600;
interface Show { sport: Sport; female: boolean; team: MatchTeam; rival: MatchTeam; /** Con qué camiseta sale `team` y con cuál `rival`. */ kits: [Kit, Kit]; title: string; onDone: () => void }
type Side = Show & { /** Pasa a la formación del otro equipo sin ver el resto de esta. */ onRival?: () => void };
/** Los dos equipos, uno después del otro: primero el tuyo y después el rival. */
export default function Lineup(p: Show) {
    const [second, setSecond] = useState(false), go = () => setSecond(true);
    return second ? <One key="rival" {...p} team={p.rival} rival={p.team} kits={[p.kits[1], p.kits[0]]} /> : <One key="tuyo" {...p} onRival={go} />;
}
/** La presentación de la formación: cada línea pasa al frente, se da vuelta y vuelve a su lugar. */
function One({ sport, female, team, rival, kits: [worn, theirs], title, onDone, onRival }: Side) {
    const F = team.tactics.formation, shape = F === SEVEN ? 'Seven' : esCorta(F) ? String(slotsOf(sport, F).length) : (FORMATIONS[sport].find((f) => f.id === F) ?? FORMATIONS[sport][0]).label, lines = linesOf(sport, F), [at, setAt] = useState(-1), [out, setOut] = useState(false), after = onRival ?? onDone, end = useRef(after), go = useRef<HTMLButtonElement>(null);
    useEffect(() => { end.current = after; });
    useEffect(() => { go.current?.focus({ preventScroll: true }); }, []);
    // -1: las fichas entran boca abajo. Después una línea por vez y, al final, el equipo entero.
    useEffect(() => {
        const wait = out ? BACK : at < 0 ? OPEN : at >= lines.length ? CLOSE : HOLD;
        const t = setTimeout(() => { if (at >= lines.length) end.current(); else if (at < 0 || out) { setOut(false); setAt(at + 1); } else setOut(true); }, wait);
        return () => clearTimeout(t);
    }, [at, out, lines.length]);
    const ask = useRef(() => {});
    const shots = (t: MatchTeam, kit: Kit) => linesOf(sport, t.tactics.formation).flatMap((l) => l.slots.flatMap((j, i) => (t.players[j] ? [{ sport, female, kit, p: t.players[j], num: l.nums[i] - 1 }] : [])));
    // Las del rival se van sacando mientras se presenta el tuyo.
    useEffect(() => { ask.current = () => ready([...shots(team, worn), ...(onRival ? shots(rival, theirs) : [])]); });
    useEffect(() => { ask.current(); }, []);
    // Lo que acaba de aparecer no se pasa con un toque que venía de antes: ni el de «Salir a la cancha» ni el que llega justo cuando cambia de línea.
    const desde = useRef(Infinity), firme = (ms = 350) => performance.now() - desde.current > ms;
    useEffect(() => { desde.current = performance.now(); }, [at]);
    const next = () => { if (!firme(at < 0 ? 700 : 350)) return; if (at >= lines.length) end.current(); else { setOut(false); setAt(at + 1); } };
    const home = countryOf(team.id, /^n(at|atf|d|c)-/.test(team.id) ? 'sel' : 'pro'), flag = (p: Player) => flagOf(p.from ?? home), line = lines[at];
    const spot = (r: number, i: number, n: number): [number, number] => [50 + (i - (n - 1) / 2) * (lines.length > 5 ? 16 : 17.5), 50 + (r - (lines.length - 1) / 2) * (92 / lines.length)];
    const who = (p: Player, num: number) => ({ sport, female, kit: worn, p, num });
    return <section className={s.show} aria-label={`Formación de ${team.name}`} style={{ '--k': worn.a, '--ink': contrast(worn.a), '--k2': worn.b, '--ink2': contrast(worn.b), '--rows': lines.length } as CSSProperties} onClick={next}>
        <div className={s.field} data-sport={sport}>
            <header className={s.head} data-long={Math.max(team.name.length, rival.name.length - 4) > 14 || undefined}><b>{team.name}</b>{!team.name.endsWith(` ${shape}`) && <i>{shape}</i>}<span>vs. {rival.name}</span></header>
            <div className={s.board} data-dim={(!!line && !out) || undefined}>{lines.map((l, r) => l.slots.map((j, i) => { const p = team.players[j], [x, y] = spot(r, i, l.slots.length); return p && <div key={j} className={s.mini} data-up={r < at || at >= lines.length || undefined} data-away={(r === at && !out) || undefined} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${r * 90 + i * 40}ms` }}>
                <Face shot="cara" {...who(p, l.nums[i] - 1)} /><b>{l.nums[i]}</b><span translate="no" data-long={leido(p)[1].length > 9 || undefined}>{leido(p)[1]}</span></div>; }))}</div>
            {line && <div className={s.front} key={at} data-out={out || undefined} data-n={line.slots.length}>{line.slots.map((j, i) => { const p = team.players[j], [x, y] = spot(at, i, line.slots.length), f = p && flag(p); return p && <article key={j} className={s.card} style={{ '--x': `${x - 50 - (i - (line.slots.length - 1) / 2) * 23}`, '--y': `${y - 50}`, animationDelay: `${i * 90}ms` } as CSSProperties}>
                <div className={s.turn} style={{ animationDelay: `${i * 90}ms` }}>
                    <div className={s.back} aria-hidden="true">{line.nums[i]}</div>
                    <div className={s.face}><i className={s.num}>{line.nums[i]}</i><Face shot="busto" {...who(p, line.nums[i] - 1)} />
                        {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
                        {f && <img src={f} alt="" width={34} height={24} loading="lazy" decoding="async" />}
                        <p><strong data-long={nameOf(p).length > 9 || undefined}>{nameOf(p)}</strong></p></div>
                </div></article>; })}</div>}
        </div>
        <aside className={s.band}><small>{title}</small><Crest id={team.id} name={team.name} kit={team.kit} size={64} /><strong key={at} role="status">{line?.name ?? (at < 0 ? 'Formación' : 'El equipo')}</strong></aside>
        {onRival && <button type="button" className={s.toRival} onClick={(e) => { e.stopPropagation(); onRival(); }}>Ver rival</button>}
        <button ref={go} type="button" className={s.skip} onClick={(e) => { e.stopPropagation(); if (at >= 0 || firme(600)) onDone(); }}>Saltear</button>
    </section>;
}
