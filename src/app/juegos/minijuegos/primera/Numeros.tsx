/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { MatchTeam } from '@/features/primera/data/model';
import type { Match } from '@/features/primera/match/core';
import type { Career } from '@/features/primera/season/club';
import { DATOS, destacados, leer, punteria, ROTULO } from '@/features/primera/season/cuenta';
import { Puntajes } from './Clima';
import { Crest, Radio } from './ui';
import s from './game.module.css';
import n from './numeros.module.css';

const miles = (v: number) => v.toLocaleString('es-AR');

/** Qué se ve en la ficha: las habilidades para entrenar o lo que lleva hecho. */
export const Solapas = ({ value, onChange, gestion }: { /** Con la parte de lo que se le puede hacer: nombre, álbum, venta. */ gestion?: boolean; value: string; onChange: (v: string) => void }) => <div className={n.solapas}><Radio label="Qué ver" value={value} onChange={onChange} options={[{ id: 'juego', label: 'Juego' }, { id: 'numeros', label: 'Estadísticas' }, ...(gestion ? [{ id: 'gestion', label: 'Gestión' }] : [])]} /></div>;

/** Lo que hizo uno del plantel en la cancha: este año y desde que está en el club. Lo que nunca hizo no ocupa un renglón. */
export function Numeros({ c, id }: { c: Career; id: string }) {
    const b = c.files[id], year = leer(b?.yr), all = leer(b?.st), L = ROTULO[c.sport];
    if (!all) return <><Puntajes l={b?.ul} /><p className={s.note}>Todavía no tiene números. Se suman en los partidos que jugás: los simulados no cuentan.</p></>;
    // En su primer año los dos números dirían lo mismo.
    const hoy = year ?? all, dos = !!year && year.n !== all.n, casillas: [string, string, string][] = [['Partidos', miles(hoy.n), miles(all.n)], ...(all.tiros > 0 ? [['A los palos', punteria(hoy) || '–', punteria(all) || '–'] as [string, string, string]] : []), ...DATOS.filter((k) => all[k] > 0 && k !== 'palos' && k !== 'tiros').map((k): [string, string, string] => [L[k], miles(hoy[k]), miles(all[k])])];
    return <><Puntajes l={b?.ul} /><h4 className={n.cuando}>{year ? 'Este año' : 'En el club'}<small>Los partidos simulados no suman.</small></h4>
        <dl className={n.datos}>{casillas.map(([t, v, total]) => <div key={t}><dt>{t}</dt><dd>{v}{dos && <small>{`En el club: ${total}`}</small>}</dd></div>)}</dl></>;
}

/** Al terminar un partido, el mejor en cada cosa, de cualquiera de los dos equipos. */
export function Destacados({ home, away, m }: { home: MatchTeam; away: MatchTeam; m: Match }) {
    const l = destacados(m.sport, m.planilla, [m.teams[0].players, m.teams[1].players]);
    if (!l.length) return null;
    return <ul className={n.mejores} aria-label="Destacados">{l.map((q) => { const t = q.side ? away : home; return <li key={q.k}><small>{q.label}</small><span><Crest id={t.id} name={t.name} kit={t.kit} size={18} /><b translate="no">{q.name}</b><em>{miles(q.n)}</em></span></li>; })}</ul>;
}
