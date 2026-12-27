/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import type { Conf } from '@/features/primera/data/eras';
import { GROUP_OPTIONS, leagueById, LEAGUES, partOf, PARTS, PASS_OPTIONS, TOP_OPTIONS, type KoForm, type SharedCup } from '@/features/primera/data/leagues';
import type { Gender, Sport } from '@/features/primera/data/model';
import { koForms } from '@/features/primera/season/around';
import { comunDays, fitForm, openComun } from '@/features/primera/season/comun';
import { EmblemMark } from './emblem';
import { Sheet, Stepper } from './menu';
import { norm } from './QuickMatch';
import { at } from './StartPlan';
import s from './game.module.css';
import n from './start.module.css';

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
export const copaWhy = (q?: SharedCup | null) => (!q ? null : !q.name.trim() ? 'Falta el nombre de la copa' : !q.with.length ? 'Elegí con quién es la copa' : null);

interface Liga { id: string; zone: string; gender: Gender; clubs: string[] }
/** Elegir ligas. Para la copa en común, primero las de la misma zona; para la internacional, por región. */
function Ligas({ sport, league, world, value, onFlip }: { sport: Sport; league: Liga; world: boolean; value: string[]; onFlip: (id: string) => void }) {
    const all = LEAGUES[sport].filter((l) => l.gender === league.gender && l.id !== league.id), parts = PARTS.filter((p) => all.some((l) => partOf(l.zone) === p)), [q, setQ] = useState(''), [part, setPart] = useState<string>(parts.find((p) => p !== partOf(league.zone)) ?? parts[0]);
    const found = all.filter((l) => (q ? norm(`${l.name} ${l.zone}`).includes(norm(q)) : world ? partOf(l.zone) === part : l.zone === league.zone || value.includes(l.id) || !l.up)).sort((a, b) => (world ? Number(!!a.up) - Number(!!b.up) : Number(b.zone === league.zone) - Number(a.zone === league.zone))).slice(0, 60);
    return <div className={n.sumar}>{world && <Stepper label="Región" value={part} onChange={(v) => { setPart(v); setQ(''); }} options={parts.map((p) => ({ id: p, label: p }))} />}
        <input type="search" className={n.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar una liga o una zona" aria-label="Buscar una liga o una zona" />
        <ul className={n.teams}>{found.map((l, i) => <li key={l.id} style={at(i)}><button type="button" aria-pressed={value.includes(l.id)} onClick={() => onFlip(l.id)}><EmblemMark emblem={emblemOf({ sport, name: l.name, zone: l.zone })} size={34} /><span>{l.name}<small>{l.zone}, {l.clubs.length} clubes</small></span></button></li>)}</ul>{!found.length && <p className={s.empty}>No hay ligas con ese nombre.</p>}</div>;
}

/** Una copa entre varias ligas: con quiénes, cuántos entran de cada una y cómo se juega. */
export function CopaField({ kind, sport, league, near, from, value, onChange }: { kind: 'cup' | 'inter'; sport: Sport; league: Liga; /** Con cuál arranca elegida. */ near?: string; /** La que ya juega porque lo dice otra liga: se cambia desde esa. */ from?: { name: string; league: string } | null; value: SharedCup | null; onChange: (q: SharedCup | null) => void }) {
    const [open, setOpen] = useState(false), world = kind === 'inter', put = (p: Partial<SharedCup>) => { const q = { ...value!, ...p }; for (const k of ['groups', 'pass', 'laps', 'top'] as const) if (!q[k]) delete q[k]; onChange(q); };
    const names = value?.with.map((id) => leagueById(sport, id)?.name).filter(Boolean).join(', ') ?? '', sizes = value ? [league.clubs.length, ...value.with.map((id) => leagueById(sport, id)?.clubs.length ?? 0)] : [], total = sizes.reduce((a, x) => a + (value?.top ? Math.min(value.top, x) : x), 0);
    const f = fitForm(total, value ?? {}), days = useMemo(() => (total > 3 ? comunDays(openComun(Array.from({ length: total }, (_, i) => String(i)), { groups: f.groups, pass: f.pass, laps: f.laps }), total) : 0), [total, f.groups, f.pass, f.laps]);
    const groups = GROUP_OPTIONS.filter((g) => fitForm(total, { groups: g }).groups === g), pass = PASS_OPTIONS.filter((x) => f.groups && fitForm(total, { groups: f.groups, pass: x }).pass === x);
    return <div className={n.form}><h3>{world ? 'Copa internacional' : 'Copa en común'}</h3>
        {from ? <p className={s.note}>{`Juega la ${from.name}. Se cambia desde esa liga: ${from.league}.`}</p> : <>
            <Stepper label={world ? 'Copa con ligas de otros países' : 'Copa con otras ligas'} value={value ? 'si' : 'no'} onChange={(v) => onChange(v === 'no' ? null : world ? { name: 'Copa Internacional', with: [], groups: 4, pass: 2, top: 4 } : { name: `Copa de ${league.zone.split(',')[0]}`, with: near ? [near] : [] })} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} />
            {!value ? <p className={s.note}>{world ? 'Una copa a tu medida, con las ligas del mundo que elijas. Se juega durante el año, además de la liga.' : 'Un torneo que juegan juntos los clubes de esta división y los de otra liga, durante el año.'}</p> : <>
                <label className={n.field}>Nombre de la copa<input value={value.name} maxLength={32} onChange={(e) => put({ name: e.target.value })} /></label>
                <p className={s.note}>{value.with.length ? `La juegan los clubes de esta división y los de: ${names}.` : 'Elegí con qué ligas la comparte.'}</p>
                <div className={s.actions}><button type="button" className={s.alt} onClick={() => setOpen(true)}>Elegir ligas</button></div>
                {value.with.length > 0 && <>
                    <Stepper label="Entran de cada liga" value={String(value.top ?? 0)} onChange={(v) => put({ top: Number(v) })} options={TOP_OPTIONS.map((x) => ({ id: String(x), label: !x ? 'Todos' : x === 1 ? 'El primero' : `Los ${x} primeros` }))} />
                    {total < 4 ? <p className={s.note}>Hacen falta 4 clubes: sumá una liga o que entren más de cada una.</p> : <>
                        {groups.length > 1 && <Stepper label="Formato" value={String(f.groups)} onChange={(v) => put({ groups: Number(v), pass: Number(v) ? value.pass ?? 2 : undefined })} options={groups.map((g) => ({ id: String(g), label: g ? `${g} grupos` : 'Mata-mata' }))} />}
                        {f.groups > 0 && <>{pass.length > 1 && <Stepper label="Pasan de cada grupo" value={String(f.pass)} onChange={(v) => put({ pass: Number(v) })} options={pass.map((x) => ({ id: String(x), label: String(x) }))} />}
                            {Math.ceil(total / f.groups) <= 6 && <Stepper label="En el grupo" value={String(f.laps)} onChange={(v) => put({ laps: Number(v) as 1 | 2 })} options={[{ id: '1', label: 'Una vez' }, { id: '2', label: 'Ida y vuelta' }]} />}</>}
                        <p className={s.note}>{f.groups ? `Son ${total} clubes en ${f.groups} grupos, y después es a un solo partido.` : `Son ${total} clubes, a un solo partido desde el principio.`}{` Lleva ${days} fechas.`}{value.top ? ' El primer año tu club entra invitado. Después hay que clasificar por la liga.' : ''}</p></>}</>}
            </>}</>}
        {open && value && <Sheet wide title={world ? 'Copa internacional' : 'Copa en común'} onClose={() => setOpen(false)}><Ligas sport={sport} league={league} world={world} value={value.with} onFlip={(id) => put({ with: value.with.includes(id) ? value.with.filter((x) => x !== id) : [...value.with, id] })} /></Sheet>}
    </div>;
}
