/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type ReactNode } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { leagueById } from '@/features/primera/data/leagues';
import { findClub, nameOf, POS_LABEL, POSITIONS, type Gender } from '@/features/primera/data/model';
import { clubOf, leagueOf, ME, shownIn, type Career } from '@/features/primera/season/club';
import { MUESTRA, nombreLiga, rankingClubes, rankingJugadores, rankingLigas } from '@/features/primera/season/ranking';
import { rankingCopas } from '@/features/primera/season/ranking-copas';
import { rankingSelecciones } from '@/features/primera/season/ranking-selecciones';
import { hayVelo, valeDe } from '@/features/primera/season/velo';
import { EmblemMark } from './emblem';
import { Solapas } from './Medida';
import { Sheet } from './menu';
import { Crest } from './ui';
import s from './game.module.css';
import r from './ranking.module.css';

export type Ver = 'ligas' | 'clubes' | 'jugadores' | 'copas' | 'selecciones' | 'pases';
/** Los que se abren derecho desde el menú. */
export const RANKINGS: { id: Ver; label: string }[] = [{ id: 'ligas', label: 'Ranking de ligas' }, { id: 'clubes', label: 'Ranking de clubes' }, { id: 'jugadores', label: 'Ranking de jugadores' }, { id: 'copas', label: 'Ranking de copas' }, { id: 'selecciones', label: 'Ranking de selecciones' }];
const Mueve = ({ n }: { n: number }) => (n ? <i data-va={n > 0 ? 'sube' : 'baja'} style={{ fontStyle: 'normal', marginRight: 8 }}>{n > 0 ? `▲${n}` : `▼${-n}`}</i> : null);
const Elegir = ({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) => <label><span className={s.sr}>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select></label>;

/** Cuánto vale hoy cada liga, cada club y cada jugador del mundo, y quiénes pasaron a una liga mejor. */
export default function Ranking({ c, inicio = 'ligas', onClose, onTeam, onFichajes }: { c: Career; /** Por dónde se abre. */ inicio?: Ver; onClose: () => void; onTeam: (id: string, pid?: string) => void; /** Abre los recomendados, si se puede fichar. */ onFichajes?: () => void }) {
    const [ver, setVer] = useState<Ver>(inicio), [clase, setClase] = useState('todas'), [donde, setDonde] = useState('mundo'), [pos, setPos] = useState('todos'), [de, setDe] = useState('clubes'), [rama, setRama] = useState<Gender>(c.gender);
    const liga = (id: string) => leagueById(c.sport, id), marca = (q: { name: string; zone: string }) => <EmblemMark emblem={emblemOf({ sport: c.sport, name: q.name, zone: q.zone })} size={28} />, logo = (id: string) => { const q = liga(id); return q ? marca(q) : null; };
    const cerca = new Set([ME, ...leagueOf(c)]), club = (id: string) => { const q = clubOf(c, id); return <Crest id={id} name={q.name} kit={q.kit} size={26} />; };
    const tabla = (cabeza: ReactNode, filas: ReactNode) => <div className={r.marco} key={`${ver}-${clase}-${donde}-${pos}-${de}-${rama}`}><table><thead>{cabeza}</thead><tbody>{filas}</tbody></table></div>;
    const corte = <tr className={r.corte} aria-hidden="true"><td colSpan={5}>…</td></tr>;
    const ligas = () => tabla(<tr><th scope="col">#</th><th scope="col" /><th scope="col">Liga</th><th scope="col">Nivel</th><th scope="col">Sueldo</th><th scope="col" data-col="salen">Se fueron</th></tr>,
        rankingLigas(c).filter((q) => clase === 'todas' || q.pro === (clase === 'pro')).map((q) => <tr key={q.id} data-me={q.mia || undefined}><td>{q.pos}</td><td>{marca(q)}</td><th scope="row"><span>{q.name}</span><small>{q.zone}</small></th><td><Mueve n={q.sube} /><b>{Math.round(q.pts)}</b></td><td>{q.pro ? <>{`${q.mes} dólares`}{!!q.tope && <small>{`Tope: ${q.tope} dólares`}</small>}</> : 'Amateur'}</td><td data-col="salen">{q.salen || '–'}</td></tr>));
    const clubes = () => {
        const all = rankingClubes(c), l = donde === 'mundo' ? all.slice(0, MUESTRA) : all.filter((q) => cerca.has(q.id)), yo = all.find((q) => q.id === ME), fila = (q: (typeof all)[number]) => <tr key={q.id} data-me={q.id === ME || undefined}><td>{q.pos}</td><td>{club(q.id)}</td><th scope="row"><button type="button" onClick={() => onTeam(q.id)}>{clubOf(c, q.id).name}</button><small>{nombreLiga(c, q.id, q.liga)}</small></th><td><Mueve n={q.sube} /><b>{Math.round(q.pts)}</b></td><td data-col="salen">{q.titulos || '–'}</td></tr>;
        return tabla(<tr><th scope="col">#</th><th scope="col" /><th scope="col">Club</th><th scope="col">Puntos</th><th scope="col" data-col="salen">Títulos</th></tr>, <>{l.map(fila)}{yo && !l.includes(yo) && <>{corte}{fila(yo)}</>}</>);
    };
    const jugadores = () => {
        const all = rankingJugadores(c).filter((q) => pos === 'todos' || q.p.pos === pos), l = (donde === 'mundo' ? all : all.filter((q) => cerca.has(q.club))).slice(0, MUESTRA), yo = all.find((q) => q.club === ME), fila = (q: (typeof all)[number]) => <tr key={`${q.club}-${q.p.id}`} data-me={q.club === ME || undefined}><td>{q.pos}</td><td>{club(q.club)}</td><th scope="row"><button type="button" onClick={() => onTeam(q.club, q.p.id)}>{nameOf(q.p)}</button><small>{POS_LABEL[q.p.pos]} · {clubOf(c, q.club).name}</small></th><td data-col="salen">{q.p.age}</td><td><b>{valeDe(c, q.club, q.p, shownIn(c))}</b></td></tr>;
        return tabla(<tr><th scope="col">#</th><th scope="col" /><th scope="col">Jugador</th><th scope="col" data-col="salen">Edad</th><th scope="col">Nivel</th></tr>, <>{l.map(fila)}{yo && !l.some((q) => q.club === ME) && <>{corte}{fila(yo)}</>}</>);
    };
    const copas = () => { const l = rankingCopas(c).filter((q) => q.sel === (de === 'sel')); return tabla(<tr><th scope="col">#</th><th scope="col" /><th scope="col">Copa</th><th scope="col">Nivel</th><th scope="col">Último campeón</th></tr>, l.map((q) => <tr key={q.id} data-me={q.mia || undefined}><td>{q.pos}</td><td>{marca(q)}</td><th scope="row"><span>{q.name}</span>{q.zone && <small>{q.zone}</small>}</th><td><b>{Math.round(q.pts)}</b></td><td className={r.gano}>{q.campeon ? clubOf(c, q.campeon).name : '–'}</td></tr>)); };
    const selecciones = () => tabla(<tr><th scope="col">#</th><th scope="col" /><th scope="col">País</th><th scope="col">Puntos</th><th scope="col" data-col="salen">Títulos</th></tr>,
        rankingSelecciones(c, rama).slice(0, MUESTRA).map((q) => <tr key={q.id}><td>{q.pos}</td><td><Crest id={q.id} name={q.name} kit={findClub(c.sport, q.id)!.kit} size={26} /></td><th scope="row"><span>{q.name}</span></th><td><Mueve n={q.sube} /><b>{q.pts.toFixed(1).replace('.', ',')}</b></td><td data-col="salen">{q.titulos || '–'}</td></tr>));
    const saltos = () => { const l = c.rk?.l ?? []; return l.length ? tabla(<tr><th scope="col">Techo</th><th scope="col" /><th scope="col">Jugador</th><th scope="col">Nueva liga</th></tr>, l.map((q, i) => <tr key={i}><td><b>{q.v}</b></td><td>{logo(q.a)}</td><th scope="row"><span translate="no">{q.n}</span><small>{POS_LABEL[q.pos]} · {q.age} años · {liga(q.de)?.name ?? ''}</small></th><td>{liga(q.a)?.name ?? ''}</td></tr>)) : <p className={s.note}>Al terminar la temporada vas a ver quiénes pasaron a una liga mejor.</p>; };
    return <Sheet wide title="Rankings del mundo" onClose={onClose}><div className={r.caja}>
        <div className={r.filtros}><Solapas label="Qué ver" value={ver} onChange={(v) => setVer(v as Ver)} options={[{ id: 'ligas', label: 'Ligas' }, { id: 'clubes', label: 'Clubes' }, { id: 'jugadores', label: 'Jugadores' }, { id: 'copas', label: 'Copas' }, { id: 'selecciones', label: 'Selecciones' }, { id: 'pases', label: 'Transferencias' }]} />
            {ver === 'ligas' && <Elegir label="Qué ligas" value={clase} onChange={setClase}><option value="todas">Todas</option><option value="pro">Profesionales</option><option value="am">Amateurs</option></Elegir>}
            {ver === 'copas' && <Elegir label="Qué copas" value={de} onChange={setDe}><option value="clubes">Clubes</option><option value="sel">Selecciones</option></Elegir>}
            {ver === 'selecciones' && <Elegir label="Rama" value={rama} onChange={(v) => setRama(v as Gender)}><option value="m">Masculino</option><option value="f">Femenino</option></Elegir>}
            {(ver === 'clubes' || ver === 'jugadores') && <Elegir label="De dónde" value={donde} onChange={setDonde}><option value="mundo">El mundo</option><option value="liga">Tu liga</option></Elegir>}
            {ver === 'jugadores' && <Elegir label="Puesto" value={pos} onChange={setPos}><option value="todos">Todos</option>{POSITIONS[c.sport].map((q) => <option key={q} value={q}>{POS_LABEL[q]}</option>)}</Elegir>}</div>
        {ver === 'ligas' ? ligas() : ver === 'clubes' ? clubes() : ver === 'jugadores' ? jugadores() : ver === 'copas' ? copas() : ver === 'selecciones' ? selecciones() : saltos()}
        <div className={r.pie}><p className={s.note}>{ver === 'ligas' ? 'El sueldo es el promedio por mes. El tope es lo que puede pagar un club por año: se revisa cada tres temporadas.' : ver === 'clubes' ? 'Cuentan el nivel del plantel, la liga y los títulos de los últimos tres años.' : ver === 'jugadores' ? (hayVelo(c) ? 'De los menos conocidos hay una estimación. Ojealos para descubrirlos.' : 'Cuentan la valoración, la liga y el club.') : ver === 'copas' ? 'Cuentan los ocho mejores que juegan cada copa.' : ver === 'selecciones' ? 'Se mueve con cada partido. Ganarle a una mejor suma más, y en el Mundial, el doble.' : 'El techo es hasta dónde puede llegar cada uno.'}</p>{ver === 'jugadores' && onFichajes && <button type="button" className={s.alt} onClick={onFichajes}>Recomendados para vos</button>}</div>
    </div></Sheet>;
}
