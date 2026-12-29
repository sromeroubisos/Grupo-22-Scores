/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { nameOf, ovr, SKILL_KEYS, skillLabel, type Kit, type Player, type Sport, type Tactics } from '@/features/primera/data/model';
import type { Result } from '@/features/primera/season/league';
import { useEscala } from './escala';
import { defensaDe } from '@/features/primera/match/defensas';
import Face from './Face';
import Puesto from './Puesto';
import { Crest, letra } from './ui';
import g from './star.module.css';

/* Los paneles de Mi Club: la figura en grande, los últimos partidos y cómo se ve la táctica. */

const WIDE = '(min-width: 1100px) and (min-height: 600px)';
/** Hay lugar para paneles de más. En el celular no: ahí queda lo justo. */
export const useWide = () => useSyncExternalStore((on) => { const q = matchMedia(WIDE); q.addEventListener('change', on); return () => q.removeEventListener('change', on); }, () => matchMedia(WIDE).matches, () => false);

/** Un jugador en grande, con los colores del club atrás. `title` va arriba del nombre; sin él no se repite el nombre. */
export function StarCard({ sport, female, kit, p, title, children }: { sport: Sport; female: boolean; kit: Kit; p: Player; title?: string; children?: ReactNode }) {
    const see = useEscala(), v = see(ovr(p)), best = SKILL_KEYS.slice().sort((a, b) => p.sk[b] - p.sk[a]).slice(0, 3);
    return <article className={g.star} data-title={title ? true : undefined}>
        <svg viewBox="0 0 400 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="M262 0H400V200H196Z" fill={kit.b} /><path d="M244 0H262L196 200H178Z" fill={kit.a} /></svg>
        <span className={g.photo}><Face shot="busto" sport={sport} female={female} kit={kit} p={p} /></span>
        <div className={g.who}>{title && <><small>{title}</small><strong>{nameOf(p)}</strong></>}<span><Puesto p={p} /> · {p.age} años</span>{children}</div>
        <b className={g.rate} aria-label={`Valoración ${v}`}>{v}</b>
        {title && <dl>{best.map((q) => <div key={q}><dt>{skillLabel(sport, p.pos, q)}</dt><dd>{see(p.sk[q])}</dd></div>)}</dl>}
    </article>;
}

/** Los últimos partidos de un equipo, del más nuevo al más viejo. */
export function LastGames({ me, results, name, kit, onAll }: { me: string; results: Result[]; name: (id: string) => string; kit: (id: string) => Kit; onAll: () => void }) {
    const l = results.filter((r) => r.h === me || r.a === me).slice(-4).reverse(); if (!l.length) return null;
    const team = (id: string) => <span data-me={id === me || undefined}><Crest id={id} name={name(id)} kit={kit(id)} size={26} /><em>{name(id)}</em></span>;
    return <button type="button" className={g.last} onClick={onAll}><strong>Últimos partidos<em>Ver todo</em></strong>
        {l.map((r, i) => { const my = r.h === me ? r.hs : r.as, his = r.h === me ? r.as : r.hs, w = my > his ? 'G' : my < his ? 'P' : 'E'; return <span key={i} className={g.game}><i data-w={w} translate="no">{letra(w)}</i>{team(r.h)}<b>{r.hs}-{r.as}</b>{team(r.a)}</span>; })}</button>;
}

/** Qué hace el equipo con la táctica elegida: con la pelota y sin ella. */
export function TacticView({ sport, t, kit }: { sport: Sport; t: Tactics; kit: Kit }) {
    const wide = 5 + t.ancho * 6, runs = 1 + Math.round(t.ritmo * 2), kick = 24 + t.pie * 74, up = 4 + t.presion * 34;
    // Con la pelota: cuánto se abren, cuántos corren y hasta dónde llega el pase largo o la patada.
    const att = [-3, -2, -1, 1, 2, 3].map((i) => ({ x: 50 - Math.abs(i) * 6, y: 41 + i * wide }));
    // Sin la pelota: a qué altura se para cada uno y quién espera atrás.
    const def = sport === 'rugby' ? defensaDe(t) : 'pareja', linea = { pareja: [12, 26, 40, 54, 68], deslizada: [10, 22, 34, 46, 58, 70], cerrada: [24, 32, 40, 48, 60], fondo: [19, 33, 47, 61] }[def], atras = def === 'fondo' ? [16, 64] : [], baja = def === 'deslizada' ? 5 : 0;
    const field = <><rect width="160" height="80" rx="4" fill="var(--turf)" /><path d="M80 0V80M20 0V80M140 0V80" stroke="#fff" strokeOpacity=".3" strokeWidth="1" /></>;
    return <div className={g.tactic}>
        <figure><svg viewBox="0 0 160 80" role="img" aria-label="El equipo con la pelota">{field}
            {t.pie > 0.05 && <path d={`M52 41Q${52 + kick / 2} ${29 - t.pie * 26} ${52 + kick} 41`} fill="none" stroke="#ffe14d" strokeWidth="1.8" strokeDasharray="4 3" strokeLinecap="round" />}
            {att.map((q, i) => <g key={i}>{Math.abs(i - 2.5) < runs && <path d={`M${q.x + 6} ${q.y}h${7 + t.ritmo * 13}m-4-3l4 3l-4 3`} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}<circle cx={q.x} cy={q.y} r="4" fill={kit.a} stroke="#fff" strokeWidth="1.2" /></g>)}
            <ellipse cx="52" cy="41" rx={sport === 'rugby' ? 3.6 : 2.4} ry="2.4" fill="#ffe14d" /></svg><figcaption>Con la pelota</figcaption></figure>
        <figure><svg viewBox="0 0 160 80" role="img" aria-label="El equipo cuando defiende">{field}
            {[12, 26, 40, 54, 68].map((y) => <circle key={y} cx="108" cy={y} r="4" fill="#0c1410" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />)}{atras.map((y) => <circle key={y} cx="24" cy={y} r="4" fill={kit.a} stroke="#fff" strokeWidth="1.2" />)}{linea.map((y) => <g key={y}><path d={`M56 ${y}l${up} ${baja}m-4-3l4 3l-4 3`} fill="none" stroke="#ffe14d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="50" cy={y} r="4" fill={kit.a} stroke="#fff" strokeWidth="1.2" /></g>)}</svg><figcaption>Sin la pelota</figcaption></figure>
    </div>;
}
