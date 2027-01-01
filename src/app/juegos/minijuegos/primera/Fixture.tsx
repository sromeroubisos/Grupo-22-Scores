/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Kit } from '@/features/primera/data/model';
import type { Result } from '@/features/primera/season/league';
import { Stepper } from './menu';
import { Crest, letra, TeamName } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** El fixture entero, fecha por fecha: lo jugado con su resultado y lo que falta. `results` va en el mismo orden que `rounds`. */
export default function Fixture({ rounds, results, now, mine, name, kit, onTeam, etapas }: { /** Cómo se llama cada fecha, en un circuito. */ etapas?: string[]; /** Abre la ficha de un equipo. */ onTeam?: (id: string) => void; kit: (id: string) => Kit; rounds: [string, string][][]; results: Result[]; /** La fecha que viene. */ now: number; /** Tu equipo: suma la lista de sus partidos. */ mine?: string; name: (id: string) => string }) {
    const [at, setAt] = useState(() => Math.max(0, Math.min(now, rounds.length - 1)));
    const from: number[] = []; let n = 0; for (const r of rounds) { from.push(n); n += r.length; }
    const played = (r: number, i: number) => { const q = results[from[r] + i], g = rounds[r][i]; return q && q.h === g[0] && q.a === g[1] ? q : null; };
    const round = rounds[at] ?? [];
    return <>
        {mine && <div><h3>Tus partidos</h3><ol className={m.mine}>{rounds.map((l, r) => {
            const i = l.findIndex((g) => g.includes(mine)), g = l[i], q = g && played(r, i), home = g?.[0] === mine, my = q ? (home ? q.hs : q.as) : 0, his = q ? (home ? q.as : q.hs) : 0, w = my > his ? 'G' : my < his ? 'P' : 'E';
            return <li key={r}><button type="button" aria-pressed={r === at} data-next={r === now || undefined} onClick={() => setAt(r)}><u>{r + 1}</u><span>{g ? <>{name(home ? g[1] : g[0])}<small>{home ? 'Local' : 'Visitante'}</small></> : l.length ? 'Fecha libre' : 'A definir'}</span>
                {q ? <><b>{my}-{his}</b><i data-w={w} aria-label={{ G: 'Ganado', E: 'Empatado', P: 'Perdido' }[w]} translate="no">{letra(w)}</i></> : r === now && g ? <em>Próximo</em> : null}</button></li>;
        })}</ol></div>}
        <div><Stepper label={etapas ? 'Etapa' : 'Fecha'} value={String(at)} onChange={(v) => setAt(Number(v))} options={rounds.map((_, r) => ({ id: String(r), label: etapas?.[r] ?? `${r + 1} de ${rounds.length}` }))} />
            {!round.length && rounds.length > 0 && <p className={s.note}>Los partidos se conocen cuando termina la primera rueda.</p>}
            <ul className={s.results}>{round.map(([h, a], i) => { const q = played(at, i); return <li key={`${h}-${a}`} data-mine={mine && (h === mine || a === mine) || undefined}><span data-win={(q && q.hs > q.as) || undefined}><Crest id={h} name={name(h)} kit={kit(h)} size={22} /> <TeamName onClick={onTeam && (() => onTeam(h))}>{name(h)}</TeamName></span><b>{q ? `${q.hs}-${q.as}` : 'vs'}</b><span data-win={(q && q.as > q.hs) || undefined}><Crest id={a} name={name(a)} kit={kit(a)} size={22} /> <TeamName onClick={onTeam && (() => onTeam(a))}>{name(a)}</TeamName></span></li>; })}</ul></div>
    </>;
}
