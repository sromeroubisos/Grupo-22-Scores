/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { especiales } from '@/features/primera/data/especiales';
import { flagOf } from '@/features/primera/data/flags';
import { zoneOf } from '@/features/primera/data/leagues';
import { CLUBS, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { internacional, MUNDO, norm, paisesDe, torneos, UNIONES, type Carta } from '@/features/primera/data/paises';
import { landOf, listed } from '@/features/primera/data/regions';
import { uniones } from '@/features/primera/data/uniones';
import { EmblemMark } from './emblem';
import { Icon } from './menu';
import { usePartes } from './paso';
import { Crest, Radio, useBack } from './ui';
import s from './game.module.css';
import p from './paises.module.css';

/* Elegir equipo como quien recorre el mundo: la carta de un país, adentro sus ligas y adentro los clubes.
   Las selecciones van en la carta Internacional, y cada torneo de varios países tiene la suya, como un país más. */

const MAX = 120, SUELTOS = 'sueltos';
function Bandera({ code, h }: { code: string; h: number }) {
    // eslint-disable-next-line @next/next/no-img-element -- SVG local estático
    return <img src={flagOf(code) ?? ''} alt="" width={Math.round(h * 1.5)} height={h} style={{ height: h }} loading="lazy" decoding="async" className={s.flag} />;
}

/** Todo lo que se puede elegir en esa rama: los grupos que no son de ningún país y los países. */
function armar(sport: Sport, gender: Gender, own: Club[]) {
    const all = [...own, ...CLUBS[sport], ...especiales(sport), ...uniones(sport)].filter((c) => c.gender === gender);
    const grupos = ([['propio', 'Mis equipos'], ['esp', 'Especiales']] as const).map(([id, name]) => ({ id, name, clubs: all.filter((c) => c.group === id) })).filter((g) => g.clubs.length);
    return { all, byId: new Map(all.map((c) => [c.id, c])), mundo: internacional(gender, all), entre: torneos(sport, gender, all), paises: paisesDe(sport, gender, all), grupos };
}
/** Una carta: el dibujo, el nombre y qué hay adentro. */
function Carton({ id, on, art, name, detail, onOpen }: { id: string; /** Adentro está el equipo elegido. */ on: boolean; art: ReactNode; name: string; detail: ReactNode; onOpen: (id: string) => void }) {
    return <li><button type="button" data-id={id} data-on={on || undefined} onClick={() => onOpen(id)}><span className={p.art}>{art}</span><strong>{name}</strong><small>{detail}</small></button></li>;
}

export function PaisPicker({ sport, gender, value, own, onPick }: { sport: Sport; gender: Gender; /** El que está elegido ahora: se marca el camino hasta él. */ value: string; own: Club[]; onPick: (c: Club) => void }) {
    /** Dónde se está: `pais` es un código, o el grupo de los que no son de ninguno. */
    const [pais, setPais] = useState<string | null>(null), [carta, setCarta] = useState<string | null>(null), [liga, setLiga] = useState<string | null>(null), [q, setQ] = useState(''), [more, setMore] = useState(false);
    const view = useRef<HTMLDivElement>(null), back = useRef<HTMLButtonElement>(null), was = useRef<{ top: number; id: string }[]>([]), deep = useRef(0);
    const { all, byId, mundo, entre, paises, grupos } = useMemo(() => armar(sport, gender, own), [sport, gender, own]);
    const land = pais === MUNDO ? mundo : [...entre, ...paises].find((l) => l.code === pais), grupo = grupos.find((g) => g.id === pais);
    // Con una sola liga no hay nada que elegir: se entra derecho a los clubes.
    const sola = land && land.cartas.length + Number(!!land.sueltos.length) === 1 ? land.cartas[0]?.id ?? SUELTOS : null, abierta = sola ?? carta, c = land?.cartas.find((x) => x.id === abierta), depth = !pais ? 0 : land && !sola && carta ? 2 : 1;
    const l = c && (c.ligas.find((x) => x.id === liga) ?? c.ligas.find((x) => x.clubs.includes(value)) ?? c.ligas[0]);
    const inside: Club[] | null = grupo ? grupo.clubs : abierta === SUELTOS ? land!.sueltos : c?.clubs ?? (l ? l.clubs.flatMap((id) => byId.get(id) ?? []) : null);
    /** Adentro de un país se busca en ese país; en la primera pantalla, en todos. */
    const pool = () => (grupo ? grupo.clubs : land ? [...new Set([...land.cartas.flatMap((x) => x.clubs ?? x.ligas.flatMap((y) => y.clubs.flatMap((id) => byId.get(id) ?? []))), ...land.sueltos])] : all);
    const some = q ? pool().filter((x) => norm(`${x.name} ${zoneOf(x.id)}`).includes(norm(q))) : inside, found = some && [...some].sort(listed(sport)), list = more ? found : found?.slice(0, MAX);

    usePartes(view, depth);
    // Adelante se empieza de arriba; al volver, la lista queda donde estaba y el foco, en la carta que se había abierto.
    useLayoutEffect(() => {
        const old = deep.current, box = view.current!; deep.current = depth; if (old === depth) return;
        if (depth > old) { back.current?.focus({ preventScroll: true }); return; }
        const last = was.current[depth]; was.current.length = depth; if (!last) return;
        box.scrollTop = last.top; box.querySelector<HTMLElement>(`[data-id="${CSS.escape(last.id)}"]`)?.focus({ preventScroll: true });
    }, [depth]);
    const leave = (id: string) => { was.current[depth] = { top: view.current!.scrollTop, id }; setQ(''); setMore(false); };
    const entrar = (id: string) => { leave(id); setPais(id); setCarta(null); setLiga(null); }, abrir = (id: string) => { leave(id); setCarta(id); setLiga(null); };
    const volver = () => { setMore(false); if (q) setQ(''); else if (depth === 2) setCarta(null); else setPais(null); };
    // Atrás, Escape y el botón del joystick suben un nivel antes de cerrar la ventana.
    useBack(depth ? volver : null);
    const up = useRef(volver); useEffect(() => { up.current = volver; });
    useEffect(() => {
        if (!depth) return;
        const key = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); up.current(); };
        document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true);
    }, [depth]);

    const nombre = (x: Carta) => (x.id === UNIONES ? 'Campeonato Argentino' : x.porZona ? x.ligas[0].zone : x.ligas[0].name);
    const emblema = (x: Carta, size: number) => <EmblemMark emblem={emblemOf({ sport, name: x.ligas[0]?.name ?? 'Campeonato Argentino', zone: x.ligas[0]?.zone ?? 'Argentina' })} size={size} />;
    const tiene = (x: Carta) => (x.clubs ? x.clubs.some((y) => y.id === value) : x.ligas.some((y) => y.clubs.includes(value))), here = byId.get(value);
    const detalle = (x: Carta): ReactNode => {
        const [a, b] = x.ligas, n = x.clubs?.length ?? a.clubs.length;
        if (x.id === UNIONES) return 'Seleccionados de uniones';
        return !x.porZona ? n === 1 ? '1 club' : `${n} clubes` : x.ligas.length === 2 ? <>{a.name}{' y '}{b.name}</> : <>{a.name}{!!b && ` y ${x.ligas.length - 1} más abajo`}</>;
    };
    return <div className={`${s.picker} ${p.box}`}>
        <div className={p.head}>
            {!!depth && <><button ref={back} type="button" className={s.back} onClick={volver}>Volver</button>
                <h4>{land === mundo ? <Icon name="mundo" size={26} /> : land && entre.includes(land) ? emblema(land.cartas[0], 30) : grupo ? <Crest id={grupo.clubs[0].id} name={grupo.clubs[0].name} kit={grupo.clubs[0].kit} size={28} /> : <Bandera code={land!.code} h={22} />}<span>{grupo ? grupo.name : depth === 1 ? land!.name : c ? nombre(c) : 'Otros clubes'}</span></h4></>}
            <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setMore(false); }} placeholder="Buscar por nombre o zona" aria-label="Buscar equipo por nombre o zona" />
        </div>
        {!q && l && c.ligas.length > 1 && <div className={p.divs}><Radio label="División" value={l.id} onChange={(id) => { setLiga(id); view.current?.scrollTo(0, 0); }} options={c.ligas.map((x) => ({ id: x.id, label: x.name }))} /></div>}
        <div ref={view} className={p.view}>
            {list ? <ul key="equipos" aria-label="Equipos">{list.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === value} onClick={() => onPick(x)}><Crest id={x.id} name={x.name} kit={x.kit} size={34} /><span>{x.name}</span><b>{x.level}</b></button></li>)}</ul>
                : land ? <ul key={land.code} className={p.tiles} data-ligas aria-label="Ligas">
                    {land.cartas.map((x) => <Carton key={x.id} id={x.id} on={tiene(x)} art={emblema(x, 52)} name={nombre(x)} detail={detalle(x)} onOpen={abrir} />)}
                    {!!land.sueltos.length && <Carton id={SUELTOS} on={land.sueltos.some((x) => x.id === value)} art={<Crest id={land.sueltos[0].id} name={land.sueltos[0].name} kit={land.sueltos[0].kit} size={46} />} name="Otros clubes" detail={`${land.sueltos.length} clubes`} onOpen={abrir} />}</ul>
                    : <ul key="paises" className={p.tiles} aria-label="Países">
                        <Carton id={MUNDO} on={mundo.cartas.some(tiene)} art={<Icon name="mundo" size={46} />} name={mundo.name} detail={`${mundo.cartas[0].clubs!.length} selecciones`} onOpen={entrar} />
                        {grupos.map((g) => <Carton key={g.id} id={g.id} on={here?.group === g.id} art={<Crest id={g.clubs[0].id} name={g.clubs[0].name} kit={g.clubs[0].kit} size={46} />} name={g.name} detail={`${g.clubs.length} equipos`} onOpen={entrar} />)}
                        {/* La Argentina, los torneos de varios países y después el resto. */}
                        {[...paises.slice(0, 1), ...entre, ...paises.slice(1)].map((x) => { if (entre.includes(x)) return <Carton key={x.code} id={x.code} on={tiene(x.cartas[0])} art={emblema(x.cartas[0], 52)} name={x.name} detail={detalle(x.cartas[0])} onOpen={entrar} />; const n = x.cartas.reduce((a, y) => a + (y.ligas.length || 1), 0); return <Carton key={x.code} id={x.code} on={!!here && (here.group === 'club' || here.group === 'pro' || here.group === 'uni') && landOf(here.id) === x.code} art={<Bandera code={x.code} h={46} />} name={x.name} detail={n === 1 ? x.cartas[0].ligas[0].name : `${n} ligas`} onOpen={entrar} />; })}</ul>}
            {found && list && found.length > list.length && <button type="button" className={s.alt} onClick={() => setMore(true)}>Ver los {found.length - list.length} que faltan</button>}
            {list && !list.length && <><p className={s.empty}>No hay equipos con ese nombre ni de esa zona.</p><p className={s.empty}>En Crear podés cambiarles el nombre a los clubes.</p></>}
        </div>
    </div>;
}
