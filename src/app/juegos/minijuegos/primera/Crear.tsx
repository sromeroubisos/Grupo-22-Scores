/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { creados, nuevoJugador } from '@/features/primera/data/creado';
import { CLUBS, type Club, type Kit, type Sport } from '@/features/primera/data/model';
import { guiaVista, marcarGuia } from './cartel';
import { Paginas, Pasos } from './Debut';
import Face from './Face';
import { packInstalado } from './packLogos';
import { Shirt } from './Shirt';
import { Shield } from './Shield';
import type { Save } from './storage';
import { BigCrest } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import c from './crear.module.css';

export type Taller = 'jugador' | 'teams' | 'edits' | 'leagues' | 'divisions' | 'logos' | 'comunidad';
const MIA: Kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' };
/** Lo de atrás de una tarjeta: un dibujo liso, apenas más claro que ella. */
export const Fondo = ({ children }: { children: ReactNode }) => <svg className={c.fondo} viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" fill="currentColor">{children}</svg>;
const Lapiz = () => <svg viewBox="0 0 60 100"><path d="M18 8h24v62H18z" fill="#ffe14d" /><path d="M18 8h24v14H18z" fill="#ff8b7b" /><path d="M18 22h24v6H18z" fill="#f3f6f1" /><path d="M18 70h24L30 94Z" fill="#f0d3b0" /><path d="m26 86 4 8 4-8Z" fill="#14201b" /><path d="M34 28h8v42h-8z" fill="#000" opacity=".14" /></svg>;
/** Una tabla: la primera fila, en amarillo. */
export const Tabla = () => <svg className={c.dibujo} viewBox="150 14 238 166" fill="currentColor">{[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`translate(150 ${20 + i * 33})`} opacity={i ? 0.5 - i * 0.075 : 1} fill={i ? undefined : '#ffe14d'}><rect width="26" height="22" rx="4" /><rect x="36" width={118 - i * 13} height="22" rx="4" /><rect x="176" width="26" height="22" rx="4" /><rect x="212" width="26" height="22" rx="4" /></g>)}</svg>;
/** Tres escalones, con el que sube y el que baja. */
export const Escalera = () => <svg className={c.dibujo} viewBox="160 14 256 160" fill="currentColor">
    <g opacity=".16"><rect x="232" y="26" width="112" height="42" rx="6" /></g><g opacity=".11"><rect x="196" y="76" width="184" height="42" rx="6" /></g><g opacity=".07"><rect x="160" y="126" width="256" height="42" rx="6" /></g>
    <path d="M262 112V66h-15l25-32 25 32h-15v46Z" fill="#5fd38a" /><path d="M306 72v46h-15l25 32 25-32h-15V72Z" fill="#ff8b7b" />
</svg>;
const Flecha = () => <svg className={c.baja} viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#ffe14d" /><path d="M50 22v38M32 45l18 18 18-18M30 76h40" fill="none" stroke="#14201b" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** Qué se hace en cada sección, en el orden en que están. */
const GUIA: Record<Taller, { que: string; pasos: [string, string] }> = {
    jugador: { que: 'Un jugador a tu medida.', pasos: ['Elegí el nombre, el país, el puesto y la cara.', 'Ponelo en el club que quieras.'] },
    teams: { que: 'Un club desde cero.', pasos: ['Ponele nombre y diseñá la camiseta.', 'Armá el plantel, jugador por jugador.'] },
    edits: { que: 'Los clubes del juego, a tu manera.', pasos: ['Buscá el club que quieras cambiar.', 'Cambiale el nombre y los jugadores.'] },
    leagues: { que: 'Un torneo como vos quieras.', pasos: ['Elegí los clubes y el formato.', 'Marcá cuáles manejás y jugalo.'] },
    divisions: { que: 'El mapa de las competencias.', pasos: ['Editá una liga del juego o armá una división nueva.', 'Decidí cuántos suben y cuántos bajan.'] },
    logos: { que: 'Nombres, jugadores y logos, como vos quieras.', pasos: ['Agregá un archivo con todo, o muchas imágenes con el nombre de cada club.', 'Queda solo en este dispositivo.'] },
    comunidad: { que: 'Para descargar y para compartir.', pasos: ['Descargá clubes, jugadores, torneos, nombres y logos.', 'Publicá lo que armaste vos.'] },
};
const ORDEN = Object.keys(GUIA) as Taller[];

/** Todo lo que se arma a mano, en un solo lugar. La primera vez explica cada sección, y no se saltea: el que vuelve al menú antes de terminar la ve de nuevo. Cada cosa que se abre desde acá vuelve acá. */
export default function Crear({ sport, save, fav, nombre, onOpen, onBack }: { sport: Sport; save: Save; /** El club que dirigís, o tu favorito. */ fav?: Club; nombre: (id: Taller) => string; onOpen: (id: Taller) => void; onBack: () => void }) {
    const gender = sport === 'hockey' ? 'f' : 'm', clubs = CLUBS[sport].filter((q) => q.group !== 'sel' && q.gender === gender).sort((a, b) => b.level - a.level), mine = creados(save), of = mine[0]?.club ?? fav ?? clubs[0], team = save.teams[0], edit = save.edits[0] ?? fav ?? clubs[0];
    const hay = packInstalado(), logos = (hay ? clubs.filter((q) => hay.equipos[q.id]) : clubs).filter((q, i, l) => l.findIndex((x) => x.name === q.name) === i).slice(0, 8);
    const n = (l: number, one: string, many: string) => (l ? `${l} ${l === 1 ? one : many}` : null), who = mine[0]?.p ?? nuevoJugador(sport, of, sport === 'rugby' ? 'AP' : 'DL', 22);
    const [paso, setPaso] = useState(() => (guiaVista() === 'listo' ? -1 : 0)), arte = {} as Record<Taller, ReactNode>;
    const tile = (id: Taller, sub: string, art: ReactNode, alta?: boolean) => { arte[id] = art; return <button type="button" className={c.tile} data-alta={alta || undefined} onClick={() => onOpen(id)}><span className={c.art} aria-hidden="true">{art}</span><strong>{nombre(id)}</strong><span>{sub}</span></button>; };
    const todo = <section className={k.match} data-crear>
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Crear</h2></header>
        <div className={c.tiles}>
            {tile('jugador', n(mine.length, 'creado', 'creados') ?? 'Nombre, puesto, cara y club', <><Fondo>{[-60, 10, 80, 150].map((y) => <path key={y} d={`M-20 ${y + 110} 200 ${y} 420 ${y + 110} V${y + 146} L200 ${y + 36} -20 ${y + 146}Z`} opacity=".06" />)}</Fondo><span className={c.cara}><Face shot="busto" sport={sport} female={of.gender === 'f'} kit={of.kit} p={who} /></span></>)}
            {tile('teams', n(save.teams.length, 'armado', 'armados') ?? 'Camiseta y plantel', <><Fondo><path d="M-20 30h440v8H-20z" opacity=".16" />{[20, 80, 140, 200, 260, 320, 380].map((x) => <path key={x} d={`M${x - 26} 68 ${x} 42 ${x + 26} 68v150h-52Z`} opacity=".05" />)}</Fondo><span className={c.ropa}><Shirt sport={sport} kit={team?.kit ?? MIA} female={(team?.gender ?? gender) === 'f'} name={team?.name ?? 'Los Zorzales'} size={150} /></span></>)}
            {tile('edits', n(save.edits.length, 'retocado', 'retocados') ?? 'Nombres y jugadores', <><Fondo>{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 40} 0v240M0 ${i * 40}h400`} stroke="currentColor" opacity=".07" />)}</Fondo><span className={c.pieza}><BigCrest id={edit.id} name={edit.name} kit={edit.kit} /><Lapiz /></span></>)}
            {tile('leagues', n(save.leagues.filter((q) => !q.shape?.old && !q.copa).length, 'guardada', 'guardadas') ?? 'Con los equipos que quieras', <Tabla />)}
            {tile('divisions', n(save.divisions.length, 'armada', 'armadas') ?? 'Con ascensos y copas', <Escalera />)}
            {tile('logos', hay ? 'Puesto en este dispositivo' : 'Nombres, jugadores y logos', <span className={c.logos}>{logos.map((q) => <Shield key={q.id} big name={q.name} kit={q.kit} size={80} />)}</span>)}
            {tile('comunidad', 'Nombres, logos, clubes y jugadores de otros', <span className={c.mazo}>{[[-15, -26], [13, 26], [-2, 0]].map(([r, x], i) => <span key={i} style={{ '--r': `${r}deg`, '--x': `${x}%` } as CSSProperties}><Shield big name={clubs[(i + 3) % clubs.length].name} kit={clubs[(i + 3) % clubs.length].kit} size={120} /></span>)}<Flecha /></span>, true)}
        </div>
    </section>;
    const id = ORDEN[paso], last = paso === ORDEN.length - 1, fin = () => { marcarGuia('listo'); setPaso(-1); };
    if (!id) return todo;
    return <Paginas title="Qué hay en Crear" n={paso} of={ORDEN.length} side={<><span className={c.guia} aria-hidden="true"><span className={c.art}>{arte[id]}</span></span><h3>{nombre(id)}</h3><p>{GUIA[id].que}</p></>} foot={<>
        {paso > 0 && <button type="button" className={s.alt} onClick={() => setPaso(paso - 1)}>Anterior</button>}
        {last && <button type="button" className={s.alt} onClick={fin}>Ver todo Crear</button>}
        <button type="button" className={s.go} onClick={() => { if (last) { fin(); onOpen('comunidad'); } else setPaso(paso + 1); }}>{last ? 'Ir a la Comunidad' : 'Siguiente'}</button></>}>
        <Pasos modo={{ steps: GUIA[id].pasos }} /></Paginas>;
}
