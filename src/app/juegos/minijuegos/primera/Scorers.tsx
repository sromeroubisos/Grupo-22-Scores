/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import type { Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import type { Result } from '@/features/primera/season/league';
import { lineas, ordenar, scorers, topBy, topWork, works, type Columna, type Hecho } from '@/features/primera/season/scorers';
import { punteria } from '@/features/primera/season/cuenta';
import { IDEAL } from '@/features/primera/season/premios';
import Ideal from './Ideal';
import { Crest, Radio } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import n from './numeros.module.css';

/** Las columnas de la tabla completa: qué dato, el título corto y el largo. */
const COLS: Record<Sport, [Columna, string, string][]> = {
    rugby: [['pts', 'Pts', 'Puntos'], ['n', 'Tries', 'Tries'], ['asistencias', 'Asist.', 'Asistencias'], ['palos', 'Palos', 'A los palos: adentro de las que pateó'], ['metros', 'Metros', 'Metros ganados'], ['quiebres', 'Quiebres', 'Quiebres'], ['pases', 'Pases', 'Pases dados'], ['tackles', 'Tackles', 'Tackles'], ['errados', 'Errados', 'Tackles errados'], ['robos', 'Recup.', 'Recuperaciones'], ['perdidas', 'Pérdidas', 'Pérdidas'], ['penales', 'Penales', 'Penales cometidos'], ['in', 'Partidos', 'Partidos']],
    hockey: [['n', 'Goles', 'Goles'], ['asistencias', 'Asist.', 'Asistencias'], ['metros', 'Metros', 'Metros ganados'], ['quiebres', 'Regates', 'Regates'], ['pases', 'Pases', 'Pases dados'], ['tackles', 'Quites', 'Quites'], ['robos', 'Recup.', 'Recuperaciones'], ['perdidas', 'Pérdidas', 'Pérdidas'], ['penales', 'Faltas', 'Faltas'], ['in', 'Partidos', 'Partidos']],
};
const TOPS: Record<Sport, [Hecho, string, string][]> = {
    rugby: [['asistencias', 'Más asistencias', 'asistencias'], ['tackles', 'Más tackles', 'tackles'], ['metros', 'Más metros', 'metros'], ['quiebres', 'Más quiebres', 'quiebres'], ['robos', 'Más recuperaciones', 'recuperaciones']],
    hockey: [['asistencias', 'Más asistencias', 'asistencias'], ['robos', 'Más recuperaciones', 'recuperaciones'], ['metros', 'Más metros', 'metros'], ['quiebres', 'Más regates', 'regates'], ['pases', 'Más pases', 'pases'], ['tackles', 'Más quites', 'quites']],
};
type Ver = 'mejores' | 'todo' | 'mios' | 'ideal';

/** Las estadísticas de un torneo: los mejores en cada cosa, o una tabla con todo para ordenar por lo que se quiera. */
export default function Scorers({ sport, female, results, squad, seed, name, kit, mine, orden = [], onPlayer, children }: { /** Los clubes, del primero al último: en el equipo ideal pesa cómo le va al club. */ orden?: string[]; /** Lo que va al lado de los botones: de qué torneo son. */ children?: ReactNode; /** Abre la ficha de uno. */ onPlayer?: (team: string, id: string) => void; sport: Sport; female: boolean; results: Result[]; squad: (id: string) => MatchTeam; seed: number; name: (id: string) => string; kit: (id: string) => Kit; /** Tu equipo, para marcar a los tuyos. */ mine?: string[] }) {
    const [ver, setVer] = useState<Ver>('mejores'), [by, setBy] = useState<Columna>(COLS[sport][0][0]);
    // Rearmar los planteles es caro: solo cuando se jugó algo nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const all = useMemo(() => scorers(sport, results, squad, seed), [sport, results, seed]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const done = useMemo(() => works(sport, results, squad, seed), [sport, results, seed]);
    const juntos = useMemo(() => lineas(all, done), [all, done]);
    if (!results.length) return <p className={s.note}>Todavía no se jugó ningún partido. Los números aparecen con la primera fecha.</p>;
    const who = (q: { id: string; name: string; team: string }) => <span>{onPlayer ? <button type="button" className={m.link} onClick={() => onPlayer(q.team, q.id)}>{q.name}</button> : q.name}<small>{name(q.team)}</small></span>;
    const rows = (title: string, l: { id: string; name: string; team: string; v: number }[], unit: string) => l.length > 0 && <div key={title}><h3>{title}</h3><ol className={m.scorers}>{l.map((q, i) => <li key={`${q.team}-${q.id}`} data-me={mine?.includes(q.team) || undefined}><u>{i + 1}</u><Crest id={q.team} name={name(q.team)} kit={kit(q.team)} size={24} />{who(q)}<b aria-label={`${q.v} ${unit}`}>{q.v}</b></li>)}</ol></div>;
    const list = (title: string, k: 'pts' | 'n', unit: string) => rows(title, topBy(all, k).map((q) => ({ ...q, v: q[k] })), unit);
    const own = !!mine?.some((id) => juntos.some((q) => q.team === id)), at = ver === 'mios' && !own ? 'todo' : ver, shown = at === 'mejores' || at === 'ideal' ? [] : at === 'mios' ? ordenar(juntos.filter((q) => mine!.includes(q.team)), by, 60, true) : ordenar(juntos, by);
    return <>
        <div className={n.ver}>{children}<Radio label="Qué ver" value={at} onChange={(v) => setVer(v as Ver)} options={[{ id: 'mejores', label: female ? 'Las mejores' : 'Los mejores' }, { id: 'todo', label: 'Tabla completa' }, ...(own ? [{ id: 'mios', label: female ? 'Las tuyas' : 'Los tuyos' }] : []), { id: 'ideal', label: IDEAL[sport] }]} /></div>
        {at === 'ideal' ? <Ideal sport={sport} female={female} results={results} squad={squad} seed={seed} orden={orden} name={name} kit={kit} mine={mine} /> : at === 'mejores' ? <div className={s.cols}>{sport === 'rugby' ? <>{list('Máximos anotadores', 'pts', 'puntos')}{list('Más tries', 'n', 'tries')}</> : list(female ? 'Goleadoras' : 'Goleadores', 'n', 'goles')}{TOPS[sport].map(([k, title, unit]) => rows(title, topWork(done, k).map((q) => ({ ...q, v: q[k] })), unit))}</div>
            : <div className={n.todo} tabIndex={0} role="region" aria-label="Estadísticas por jugador"><table>
                <thead><tr><th scope="col">Jugador</th>{COLS[sport].map(([k, short, long]) => <th key={k} scope="col" aria-sort={by === k ? 'descending' : undefined}><button type="button" title={long} onClick={() => setBy(k)}>{short}</button></th>)}</tr></thead>
                <tbody>{shown.map((q, i) => <tr key={`${q.team}-${q.id}`} data-me={mine?.includes(q.team) || undefined}><th scope="row"><u>{i + 1}</u><Crest id={q.team} name={name(q.team)} kit={kit(q.team)} size={24} />{who(q)}</th>{COLS[sport].map(([k]) => <td key={k} data-on={by === k || undefined}>{k === 'palos' ? punteria(q) || '–' : q[k]}</td>)}</tr>)}</tbody>
            </table></div>}
    </>;
}
