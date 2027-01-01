/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import type { Conf } from '@/features/primera/data/eras';
import { COPAS, copaDeTodos, entran, GROUP_OPTIONS, leagueById, LEAGUES, partOf, PARTS, PASS_OPTIONS, TOP_OPTIONS, type ClaveCopa, type KoForm, type SharedCup } from '@/features/primera/data/leagues';
import type { Gender, Sport } from '@/features/primera/data/model';
import { koForms } from '@/features/primera/season/around';
import { comunDays, fitForm, openComun } from '@/features/primera/season/comun';
import { EmblemMark } from './emblem';
import { Solapas } from './Medida';
import { Stepper } from './menu';
import { usePaginas } from './paginas';
import { norm } from './QuickMatch';
import { at } from './StartPlan';
import s from './game.module.css';
import n from './start.module.css';
import m from './miliga.module.css';

/** Cómo se arma la tabla cuando hay conferencias. */
export const ConfMode = ({ conf, onChange }: { conf: Conf; onChange: (q: Conf) => void }) => <Stepper label="La tabla" value={conf.mode ?? ''} onChange={(v) => { const { mode: _m, ...q } = conf; void _m; onChange(v ? { ...q, mode: v as Conf['mode'] } : q); }} options={[{ id: 'grupos', label: 'Una por conferencia' }, { id: '', label: 'Una por conferencia: los punteros y los mejores' }, { id: 'general', label: 'General, solo por puntos' }]} />;

const KO: Record<KoForm | '', [string, string]> = {
    '': ['El mejor contra el peor', 'El primero juega con el último que entró, el segundo con el anteúltimo, y así.'],
    sorteo: ['Por sorteo', 'Los cruces se sortean entre los clasificados cuando termina la liga.'],
    cruce: ['Conferencias cruzadas', 'El primero de una conferencia juega con el último clasificado de la otra.'],
    conf: ['Final entre conferencias', 'Cada conferencia define su campeón y los ganadores se cruzan al final.'],
};
/** Cómo se arma el cuadro de los playoffs. */
export function KoField({ cut, conf, value, onChange }: { cut: number; conf: Conf | null; value?: KoForm | null; onChange: (q?: KoForm) => void }) {
    const l = koForms(cut, conf), on = value && l.includes(value) ? value : ''; if (l.length < 2) return null;
    return <><Stepper label="Los cruces" value={on} onChange={(v) => onChange((v || undefined) as KoForm | undefined)} options={l.map((id) => ({ id, label: KO[id][0] }))} /><p className={s.note}>{KO[on][1]}{on === 'sorteo' && cut === 6 ? ' Los dos primeros esperan en la semifinal.' : ''}</p></>;
}

/** Qué le falta a una copa para poder guardarla, o null. */
export const copaWhy = (q?: SharedCup | null) => (!q ? null : !q.name.trim() ? 'Falta el nombre de la copa' : null);

export interface Liga { id: string; zone: string; gender: Gender; clubs: string[] }
/** Elegir ligas. Para la copa en común, primero las de la misma zona; para la internacional, por región. */
function Ligas({ sport, league, world, value, onFlip }: { sport: Sport; league: Liga; world: boolean; value: string[]; onFlip: (id: string) => void }) {
    const all = LEAGUES[sport].filter((l) => l.gender === league.gender && l.id !== league.id), parts = PARTS.filter((p) => all.some((l) => partOf(l.zone) === p)), [q, setQ] = useState(''), [part, setPart] = useState<string>(parts.find((p) => p !== partOf(league.zone)) ?? parts[0]);
    const found = all.filter((l) => (q ? norm(`${l.name} ${l.zone}`).includes(norm(q)) : world ? partOf(l.zone) === part : l.zone === league.zone || value.includes(l.id) || !l.up)).sort((a, b) => (world ? Number(!!a.up) - Number(!!b.up) : Number(b.zone === league.zone) - Number(a.zone === league.zone))).slice(0, 60);
    return <div className={n.sumar}>{world && <Stepper label="Región" value={part} onChange={(v) => { setPart(v); setQ(''); }} options={parts.map((p) => ({ id: p, label: p }))} />}
        <input type="search" className={n.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar una liga o una zona" aria-label="Buscar una liga o una zona" />
        <ul className={n.teams}>{found.map((l, i) => <li key={l.id} style={at(i)}><button type="button" aria-pressed={value.includes(l.id)} onClick={() => onFlip(l.id)}><EmblemMark emblem={emblemOf({ sport, name: l.name, zone: l.zone })} size={34} /><span>{l.name}<small>{l.zone}, {l.clubs.length} clubes</small></span></button></li>)}</ul>{!found.length && <p className={s.empty}>No hay ligas con ese nombre.</p>}</div>;
}

/** Cuántos clubes entran en una copa y cuántas fechas lleva. */
export function medida(sport: Sport, league: Liga, q: SharedCup) {
    const sizes = [league, ...q.with.map((id) => leagueById(sport, id)).filter((l) => !!l)].map((l) => { const n = entran(q, l.id), all = l.clubs.length; return { id: l.id, name: 'name' in l ? l.name : '', all, n: n ? Math.min(n, all) : all }; }), total = sizes.reduce((a, x) => a + x.n, 0), f = fitForm(total, q);
    return { sizes, total, f, days: total > 3 ? comunDays(openComun(Array.from({ length: total }, (_, i) => String(i)), { groups: f.groups, pass: f.pass, laps: f.laps }), total) : 0 };
}
/** Las copas con las que se puede arrancar. `tiers`: todas las divisiones de la liga, de arriba para abajo. */
export function moldes(league: Liga, tiers: { id: string; n: number }[], pais: string): { id: string; label: string; text: string; world?: boolean; q: SharedCup }[] {
    const lib = tiers[0]?.id === league.id ? { lib: true as const } : {};
    return [...(tiers.length > 1 ? [{ id: 'todas', label: `Copa ${pais}`, text: 'Todas las divisiones de tu liga, a un solo partido.', q: { ...copaDeTodos(`Copa ${pais}`, league.id, tiers), ...lib } }] : []),
        { id: 'sola', label: 'Solo esta división', text: 'Los clubes de esta división, además de la liga.', q: { name: 'Copa de la Liga', with: [] } },
        { id: 'otras', label: 'Con otras ligas', text: 'Esta división y las ligas que elijas.', q: { name: `Copa de ${league.zone.split(',')[0]}`, with: [] } },
        { id: 'mundo', label: 'Internacional', text: 'Los mejores de las ligas del mundo que elijas.', world: true, q: { name: 'Copa Internacional', with: [], groups: 4, pass: 2, top: 4 } }];
}
/** El primer lugar libre entre las copas de una división. */
export const lugarLibre = (q: Partial<Record<ClaveCopa, unknown>>): ClaveCopa | undefined => COPAS.find((k) => !q[k]);

/** Una copa: con quiénes se juega, cuántos entran de cada liga y cómo. */
export function CopaField({ kind, sport, league, name: suya, premio, value, onChange }: { kind: ClaveCopa; sport: Sport; league: Liga; /** Cómo se llama la división. */ name?: string; /** Si el que la gana puede ir a la Libertadores. */ premio?: boolean; value: SharedCup; onChange: (q: SharedCup) => void }) {
    const [parte, setParte] = useState('copa'), [open, setOpen] = useState(false), [world, setWorld] = useState(kind === 'inter'), put = (p: Partial<SharedCup>) => { const q = { ...value, ...p }; for (const k of ['groups', 'pass', 'laps', 'top', 'lib'] as const) if (!q[k]) delete q[k]; if (q.por && !Object.keys(q.por).length) delete q.por; onChange(q); };
    const { sizes, total, f, days } = useMemo(() => medida(sport, league, value), [sport, league, value]);
    const groups = GROUP_OPTIONS.filter((g) => fitForm(total, { groups: g }).groups === g), pass = PASS_OPTIONS.filter((x) => f.groups && fitForm(total, { groups: f.groups, pass: x }).pass === x);
    const cupo = (id: string, all: number) => { const v = entran(value, id), n = v >= all ? 0 : v; return <Stepper key={id} label={id === league.id ? suya ?? 'Tu división' : leagueById(sport, id)?.name ?? ''} value={String(n)} onChange={(x) => put({ por: { ...value.por, [id]: Number(x) } })} options={[...new Set([...TOP_OPTIONS.filter((x) => x < all), n])].sort((a, b) => a - b).map((x) => ({ id: String(x), label: !x ? `Todos (${all})` : x === 1 ? 'El primero' : `Los ${x} primeros` }))} />; };
    const flip = (id: string) => { const out = value.with.includes(id), por = { ...value.por }; if (out) delete por[id]; put({ with: out ? value.with.filter((x) => x !== id) : [...value.with, id], por }); };
    if (open) return <><div className={m.barra}><Stepper label="Buscar" value={world ? 'mundo' : 'cerca'} onChange={(v) => setWorld(v === 'mundo')} options={[{ id: 'cerca', label: 'De tu país' }, { id: 'mundo', label: 'En todo el mundo' }]} /><button type="button" className={s.alt} onClick={() => setOpen(false)}>Volver a la copa</button></div><Ligas key={String(world)} sport={sport} league={league} world={world} value={value.with} onFlip={flip} /></>;
    return <><Solapas label="Qué cambiar" value={parte} onChange={setParte} options={[{ id: 'copa', label: 'La copa' }, { id: 'entran', label: 'Quiénes entran' }]} />
        {parte === 'copa' ? <div className={m.pares}>
            <label className={n.field}>Nombre de la copa<input value={value.name} maxLength={32} onChange={(e) => put({ name: e.target.value })} /></label>
            {total < 4 ? <p className={s.note}>Hacen falta 4 clubes: sumá una liga o que entren más de cada una.</p> : <>
                {groups.length > 1 && <Stepper label="Formato" value={String(f.groups)} onChange={(v) => put({ groups: Number(v), pass: Number(v) ? value.pass ?? 2 : undefined })} options={groups.map((g) => ({ id: String(g), label: g ? `${g} grupos` : 'Mata-mata' }))} />}
                {f.groups > 0 && <>{pass.length > 1 && <Stepper label="Pasan de cada grupo" value={String(f.pass)} onChange={(v) => put({ pass: Number(v) })} options={pass.map((x) => ({ id: String(x), label: String(x) }))} />}
                    {Math.ceil(total / f.groups) <= 6 && <Stepper label="En el grupo" value={String(f.laps)} onChange={(v) => put({ laps: Number(v) as 1 | 2 })} options={[{ id: '1', label: 'Una vez' }, { id: '2', label: 'Ida y vuelta' }]} />}</>}
                {premio && <Stepper label="El campeón juega" value={value.lib ? 'lib' : ''} onChange={(v) => put({ lib: v ? true : undefined })} options={[{ id: '', label: 'Nada más' }, { id: 'lib', label: 'La Libertadores' }]} />}
                <p className={s.note}>{f.groups ? `Son ${total} clubes en ${f.groups} grupos, y después es a un solo partido.` : `Son ${total} clubes, a un solo partido desde el principio.`}{` Lleva ${days} fechas.`}</p></>}
        </div> : <div className={n.form}><Cuantos l={sizes.map((q) => cupo(q.id, q.all))} />
            {sizes.some((q) => q.n < q.all) && <p className={s.note}>Entran los mejores del año anterior. El primer año tu club va invitado; después hay que clasificar por la liga.</p>}
            <div className={s.actions}><button type="button" className={s.alt} onClick={() => setOpen(true)}>{value.with.length ? 'Cambiar las ligas' : 'Sumar otras ligas'}</button></div></div>}
    </>;
}
/** Cuántos entran de cada liga: de a seis, con flechas cuando son más. */
function Cuantos({ l }: { l: ReactNode[] }) {
    const [ref, style, ver, pager] = usePaginas(l, 'cuantos', 236, 66, 10);
    return l.length <= 6 ? <ul className={m.cuantos}>{l.map((q, i) => <li key={i}>{q}</li>)}</ul> : <><div className={m.fila}><h3>Cuántos entran de cada una</h3>{pager}</div><ul ref={ref} className={m.cuantos} data-alto style={style}>{ver.map((q, i) => <li key={i}>{q}</li>)}</ul></>;
}
